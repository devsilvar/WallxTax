import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = 'pwa-install-dismissed-at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }
  return false;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const win = window as Window & { MSStream?: unknown };
  if (/iPad|iPhone|iPod/.test(ua) && !win.MSStream) return true;
  // iPadOS 13+ identifies as Macintosh with touch points
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function saveDismissal(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted/private browsing
  }
}

export default function InstallPwaBanner() {
  const isPwaEnabled = import.meta.env.VITE_ENABLE_PWA === 'true';
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isStandaloneMode());
  const [dismissed, setDismissed] = useState<boolean>(() => isDismissedRecently());
  const [isIos] = useState<boolean>(() => isIosDevice());
  const [isPrompting, setIsPrompting] = useState(false);

  useEffect(() => {
    if (!isPwaEnabled || installed || dismissed) return;

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        setInstalled(true);
        setDeferredPrompt(null);
      }
    };
    mediaQuery?.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      mediaQuery?.removeEventListener?.('change', onDisplayModeChange);
    };
  }, [isPwaEnabled, installed, dismissed]);

  const handleDismiss = () => {
    saveDismissal();
    setDismissed(true);
    setDeferredPrompt(null);
  };

  // iOS Safari's bottom toolbar (and iOS 26's floating bottom controls)
  // overlay fixed-bottom elements, hiding the banner. Track the visual
  // viewport and expose the overlap as a CSS var so the banner sits above it.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const gap = Math.max(0, Math.round(window.innerHeight - vv.height));
      document.documentElement.style.setProperty('--pwa-banner-gap', `${gap}px`);
    };
    update();
    vv.addEventListener('resize', update);
    return () => vv.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (!isPwaEnabled || installed || dismissed || (!deferredPrompt && !isIos)) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        saveDismissal();
        setDismissed(true);
        setDeferredPrompt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPwaEnabled, installed, dismissed, deferredPrompt, isIos]);

  if (!isPwaEnabled || installed || dismissed) return null;
  if (!deferredPrompt && !isIos) return null;

  const handleInstall = async () => {
    if (!deferredPrompt || isPrompting) return;
    setIsPrompting(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      } else {
        saveDismissal();
        setDismissed(true);
      }
    } catch {
      // Prompt failed or cancelled by browser
    } finally {
      setDeferredPrompt(null);
      setIsPrompting(false);
    }
  };

  return (
    <aside
      role="region"
      aria-label="Install WallXERP app"
      className="pwa-banner-offset fixed bottom-[calc(1rem_+_var(--pwa-banner-gap,0px)_+_env(safe-area-inset-bottom,0px))] left-4 right-4 z-40 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm rounded-2xl border border-violet-200 bg-white p-4 shadow-xl ring-1 ring-black/5"
    >
      <div className="flex items-start gap-3">
        <img
          src="/icon-192.png"
          alt="WallXERP"
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-xl border border-violet-100 bg-[#faf5ff] object-contain p-1"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Install WallXERP
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Add to your home screen for faster launch and offline access.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {deferredPrompt ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleInstall}
                disabled={isPrompting}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {isPrompting ? 'Installing...' : 'Install'}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                Not now
              </button>
            </div>
          ) : (
            <div className="mt-3 rounded-xl bg-[#faf5ff] px-3 py-2.5 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Share className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden="true" />
                <span>
                  1. Tap <strong>Share</strong> in your browser bar
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <PlusSquare className="h-3.5 w-3.5 shrink-0 text-violet-600" aria-hidden="true" />
                <span>
                  2. Select <strong>Add to Home Screen</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
