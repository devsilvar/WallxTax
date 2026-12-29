import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import InstallPwaBanner from '../InstallPwaBanner';

interface MockInstallEvent extends Event {
  prompt: ReturnType<typeof vi.fn>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function createBeforeInstallPromptEvent(
  outcome: 'accepted' | 'dismissed' = 'accepted',
): MockInstallEvent {
  const ev = new Event('beforeinstallprompt', { cancelable: true }) as MockInstallEvent;
  ev.prompt = vi.fn(async () => undefined);
  ev.userChoice = Promise.resolve({ outcome, platform: 'web' });
  return ev;
}

describe('InstallPwaBanner', () => {
  const originalUserAgent = navigator.userAgent;
  const originalMaxTouchPoints = navigator.maxTouchPoints;
  const originalMatchMedia = window.matchMedia;

  function setBrowserEnv(opts: {
    userAgent?: string;
    maxTouchPoints?: number;
    standaloneMedia?: boolean;
    iosStandalone?: boolean;
  }) {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value:
        opts.userAgent ??
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
    });
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: opts.maxTouchPoints ?? 0,
    });
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: opts.iosStandalone ?? false,
    });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches:
          query === '(display-mode: standalone)' ? Boolean(opts.standaloneMedia) : false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }

  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_ENABLE_PWA', 'true');
    setBrowserEnv({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: originalUserAgent,
    });
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: originalMaxTouchPoints,
    });
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('renders nothing and ignores events when VITE_ENABLE_PWA is false', () => {
    vi.stubEnv('VITE_ENABLE_PWA', 'false');
    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
    });

    const { container } = render(<InstallPwaBanner />);
    expect(container.firstChild).toBeNull();

    const ev = createBeforeInstallPromptEvent('accepted');
    act(() => {
      window.dispatchEvent(ev);
    });
    expect(ev.defaultPrevented).toBe(false);
    expect(screen.queryByRole('region', { name: /install wallxerp/i })).toBeNull();
  });

  it('shows one-tap Install button on Android/Chrome when beforeinstallprompt fires and installs cleanly', async () => {
    render(<InstallPwaBanner />);
    expect(screen.queryByRole('region')).toBeNull();

    const ev = createBeforeInstallPromptEvent('accepted');
    act(() => {
      window.dispatchEvent(ev);
    });

    expect(ev.defaultPrevented).toBe(true);
    const installBtn = screen.getByRole('button', { name: /^install$/i });
    expect(installBtn).toBeInTheDocument();

    fireEvent.click(installBtn);
    await waitFor(() => {
      expect(ev.prompt).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByRole('region')).toBeNull();
    });
  });

  it('persists dismissal for 7 days when user dismisses via Not now, Escape, or declined prompt', async () => {
    const { unmount } = render(<InstallPwaBanner />);
    const ev = createBeforeInstallPromptEvent('dismissed');
    act(() => {
      window.dispatchEvent(ev);
    });

    fireEvent.click(screen.getByRole('button', { name: /not now/i }));
    expect(screen.queryByRole('region')).toBeNull();
    expect(localStorage.getItem('pwa-install-dismissed-at')).not.toBeNull();

    unmount();

    // Still hidden on remount within 7 days even on iOS
    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
    });
    render(<InstallPwaBanner />);
    expect(screen.queryByRole('region')).toBeNull();

    // Expired dismissal (> 7 days) allows prompt again
    localStorage.setItem(
      'pwa-install-dismissed-at',
      String(Date.now() - 8 * 24 * 60 * 60 * 1000),
    );
    render(<InstallPwaBanner />);
    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument();

    // Escape key dismisses
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('shows Share -> Add to Home Screen instructions on iPhone and iPadOS touch devices, not desktop macOS', () => {
    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1',
    });
    const { unmount } = render(<InstallPwaBanner />);
    expect(screen.getByText(/tap/i)).toBeInTheDocument();
    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^install$/i })).toBeNull();
    unmount();

    // iPadOS desktop UA with touch points
    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
      maxTouchPoints: 5,
    });
    const ipad = render(<InstallPwaBanner />);
    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument();
    ipad.unmount();

    // Real desktop macOS (0 touch points) stays hidden
    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
      maxTouchPoints: 0,
    });
    render(<InstallPwaBanner />);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('tracks the visual-viewport gap so the banner clears the iOS Safari bottom toolbar', () => {
 const listeners: Record<string, ((...args: never[]) => void)[]> = {
 resize: [],
 };
 const vv = {
 height: 700,
 addEventListener: vi.fn((type: string, fn: (...args: never[]) => void) => {
 listeners[type]?.push(fn);
 }),
 removeEventListener: vi.fn(),
 };
 Object.defineProperty(window, 'visualViewport', {
 configurable: true,
 value: vv,
 });
 Object.defineProperty(window, 'innerHeight', { configurable: true, value: 780 });

 setBrowserEnv({
 userAgent:
 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1',
 });
 render(<InstallPwaBanner />);
 expect(
 document.documentElement.style.getPropertyValue('--pwa-banner-gap'),
 ).toBe('80px');

 // Toolbar collapses on scroll → gap shrinks to 0
 vv.height = 780;
 act(() => {
 listeners.resize.forEach((fn) => fn());
 });
 expect(
 document.documentElement.style.getPropertyValue('--pwa-banner-gap'),
 ).toBe('0px');

 delete (window as unknown as Record<string, unknown>).visualViewport;
 delete (window as unknown as Record<string, unknown>).innerHeight;
});

it('stays hidden when already installed (standalone mode, iOS standalone, or appinstalled event)', () => {
    setBrowserEnv({ standaloneMedia: true });
    const standalone = render(<InstallPwaBanner />);
    expect(standalone.container.firstChild).toBeNull();
    standalone.unmount();

    setBrowserEnv({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1',
      iosStandalone: true,
    });
    const iosApp = render(<InstallPwaBanner />);
    expect(iosApp.container.firstChild).toBeNull();
    iosApp.unmount();

    // Hides dynamically when appinstalled fires
    setBrowserEnv({});
    render(<InstallPwaBanner />);
    act(() => {
      window.dispatchEvent(createBeforeInstallPromptEvent('accepted'));
    });
    expect(screen.getByRole('region')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByRole('region')).toBeNull();
  });
});
