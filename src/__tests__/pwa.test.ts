import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SW_PATH = path.resolve(__dirname, '../../public/sw.js');

interface MockFetchEvent {
  request: {
    method: string;
    url: string;
    mode: string;
  };
  respondWith: ReturnType<typeof vi.fn>;
  waitUntil: ReturnType<typeof vi.fn>;
}

interface MockResponse {
  ok: boolean;
  status: number;
  type: string;
  body?: string;
  clone: () => MockResponse;
}

function makeResponse(
  status: number,
  type = 'basic',
  body = 'ok',
): MockResponse {
  const res: MockResponse = {
    ok: status >= 200 && status < 300,
    status,
    type,
    body,
    clone: () => makeResponse(status, type, body),
  };
  return res;
}

function loadServiceWorker(options?: {
  initialCaches?: Record<string, Map<string, MockResponse>>;
  fetchImpl?: ReturnType<typeof vi.fn>;
}) {
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const store = new Map<string, Map<string, MockResponse>>(
    Object.entries(options?.initialCaches ?? {}),
  );

  const cachesMock = {
    open: vi.fn(async (name: string) => {
      let bucket = store.get(name);
      if (!bucket) {
        bucket = new Map();
        store.set(name, bucket);
      }
      return {
        addAll: vi.fn(async (urls: string[]) => {
          for (const url of urls) {
            bucket!.set(url, makeResponse(200, 'basic', `cached:${url}`));
          }
        }),
        put: vi.fn(async (req: { url: string } | string, res: MockResponse) => {
          const key = typeof req === 'string' ? req : req.url;
          bucket!.set(key, res);
        }),
      };
    }),
    keys: vi.fn(async () => Array.from(store.keys())),
    delete: vi.fn(async (name: string) => store.delete(name)),
    match: vi.fn(async (req: { url: string } | string) => {
      const key = typeof req === 'string' ? req : req.url;
      for (const bucket of store.values()) {
        if (bucket.has(key)) return bucket.get(key);
        try {
          const pathname = new URL(key, 'https://wallxerp.com').pathname;
          if (bucket.has(pathname)) return bucket.get(pathname);
        } catch {
          // ignore relative key
        }
      }
      return undefined;
    }),
  };

  const fetchMock =
    options?.fetchImpl ?? vi.fn(async () => makeResponse(200, 'basic', 'net'));

  const selfObj: Record<string, unknown> = {
    location: { origin: 'https://wallxerp.com' },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
    addEventListener: vi.fn((type: string, cb: (event: unknown) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(cb);
      listeners.set(type, list);
    }),
  };

  const sandbox = {
    self: selfObj,
    caches: cachesMock,
    fetch: fetchMock,
    URL,
    Promise,
    Response: {
      error: () => makeResponse(0, 'error', 'network-error'),
    },
  };

  const code = fs.readFileSync(SW_PATH, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: 'sw.js' });

  return {
    listeners,
    store,
    cachesMock,
    fetchMock,
    selfObj,
    async dispatchLifecycle(type: 'install' | 'activate') {
      const promises: Promise<unknown>[] = [];
      for (const cb of listeners.get(type) ?? []) {
        cb({
          waitUntil: (p: Promise<unknown>) => {
            promises.push(p);
          },
        });
      }
      await Promise.all(promises);
    },
    async dispatchFetch(request: { method?: string; url: string; mode?: string }) {
      const waitUntilPromises: Promise<unknown>[] = [];
      const event: MockFetchEvent = {
        request: {
          method: request.method ?? 'GET',
          url: request.url,
          mode: request.mode ?? 'cors',
        },
        respondWith: vi.fn(),
        waitUntil: vi.fn((p: Promise<unknown>) => {
          waitUntilPromises.push(p);
        }),
      };
      for (const cb of listeners.get('fetch') ?? []) {
        cb(event);
      }
      const responded = event.respondWith.mock.calls.length > 0;
      const response = responded
        ? await (event.respondWith.mock.calls[0][0] as Promise<MockResponse>)
        : undefined;
      await Promise.all(waitUntilPromises);
      return { responded, response, event };
    },
  };
}

describe('Service Worker (public/sw.js)', () => {
  it('precaches shell and icons without /index.html on install, and claims clients while deleting stale caches on activate', async () => {
    const staleBucket = new Map<string, MockResponse>([
      ['/old.js', makeResponse(200)],
    ]);
    const sw = loadServiceWorker({
      initialCaches: { 'wallxerp-static-v0': staleBucket },
    });

    await sw.dispatchLifecycle('install');
    const v1Bucket = sw.store.get('wallxerp-static-v1');
    expect(v1Bucket).toBeDefined();
    expect(v1Bucket!.has('/')).toBe(true);
    expect(v1Bucket!.has('/index.html')).toBe(false);
    expect(v1Bucket!.has('/manifest.json')).toBe(true);
    expect(v1Bucket!.has('/icon-192.png')).toBe(true);
    expect(v1Bucket!.has('/icon-512.png')).toBe(true);
    expect(v1Bucket!.has('/icon-maskable-512.png')).toBe(true);
    expect(v1Bucket!.has('/apple-touch-icon.png')).toBe(true);
    expect(sw.selfObj.skipWaiting).toHaveBeenCalledTimes(1);

    await sw.dispatchLifecycle('activate');
    expect(sw.store.has('wallxerp-static-v0')).toBe(false);
    expect(sw.store.has('wallxerp-static-v1')).toBe(true);
    expect(
      (sw.selfObj.clients as { claim: ReturnType<typeof vi.fn> }).claim,
    ).toHaveBeenCalledTimes(1);
  });

  it('bypasses non-GET requests and both same-origin and cross-origin /api requests', async () => {
    const sw = loadServiceWorker();

    const postRes = await sw.dispatchFetch({
      method: 'POST',
      url: 'https://wallxerp.com/assets/app.js',
    });
    expect(postRes.responded).toBe(false);

    const sameOriginApi = await sw.dispatchFetch({
      url: 'https://wallxerp.com/api/v1/events/stream?ticket=abc',
    });
    expect(sameOriginApi.responded).toBe(false);

    const crossOriginApi = await sw.dispatchFetch({
      url: 'https://paymaytax-api-production.up.railway.app/api/v1/sales',
    });
    expect(crossOriginApi.responded).toBe(false);

    const apiNavigation = await sw.dispatchFetch({
      url: 'https://wallxerp.com/api/v1/auth/callback',
      mode: 'navigate',
    });
    expect(apiNavigation.responded).toBe(false);
  });

  it('uses network-first for navigations and falls back to cached "/" on !res.ok or network error', async () => {
    const shell = makeResponse(200, 'basic', '<html>shell</html>');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeResponse(200, 'basic', '<html>fresh</html>'))
      .mockResolvedValueOnce(makeResponse(404, 'basic', 'not found'))
      .mockRejectedValueOnce(new Error('offline'));

    const sw = loadServiceWorker({
      initialCaches: {
        'wallxerp-static-v1': new Map([['/', shell]]),
      },
      fetchImpl: fetchMock,
    });

    const okNav = await sw.dispatchFetch({
      url: 'https://wallxerp.com/dashboard',
      mode: 'navigate',
    });
    expect(okNav.responded).toBe(true);
    expect(okNav.response?.body).toBe('<html>fresh</html>');

    const notOkNav = await sw.dispatchFetch({
      url: 'https://wallxerp.com/missing-route',
      mode: 'navigate',
    });
    expect(notOkNav.responded).toBe(true);
    expect(notOkNav.response?.body).toBe('<html>shell</html>');

    const offlineNav = await sw.dispatchFetch({
      url: 'https://wallxerp.com/sales',
      mode: 'navigate',
    });
    expect(offlineNav.responded).toBe(true);
    expect(offlineNav.response?.body).toBe('<html>shell</html>');
  });

  it('caches only same-origin static assets (200 basic) and skips cross-origin, non-asset paths, and 206 responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeResponse(200, 'basic', 'js-bundle'))
      .mockResolvedValueOnce(makeResponse(206, 'basic', 'partial-range'))
      .mockResolvedValueOnce(makeResponse(200, 'cors', 'cors-res'));

    const sw = loadServiceWorker({ fetchImpl: fetchMock });

    const assetMiss = await sw.dispatchFetch({
      url: 'https://wallxerp.com/assets/index-abc123.js',
    });
    expect(assetMiss.responded).toBe(true);
    expect(assetMiss.response?.body).toBe('js-bundle');
    expect(
      sw.store
        .get('wallxerp-static-v1')
        ?.has('https://wallxerp.com/assets/index-abc123.js'),
    ).toBe(true);

    // Second request hits cache without calling fetch again
    const assetHit = await sw.dispatchFetch({
      url: 'https://wallxerp.com/assets/index-abc123.js',
    });
    expect(assetHit.response?.body).toBe('js-bundle');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 206 partial response is returned but never stored
    await sw.dispatchFetch({
      url: 'https://wallxerp.com/images/hero.jpg',
    });
    expect(
      sw.store
        .get('wallxerp-static-v1')
        ?.has('https://wallxerp.com/images/hero.jpg'),
    ).toBe(false);

    // Non-basic response is never stored
    await sw.dispatchFetch({
      url: 'https://wallxerp.com/images-optimized/logo-64.webp',
    });
    expect(
      sw.store
        .get('wallxerp-static-v1')
        ?.has('https://wallxerp.com/images-optimized/logo-64.webp'),
    ).toBe(false);

    // Cross-origin and non-asset same-origin paths are bypassed
    const crossAsset = await sw.dispatchFetch({
      url: 'https://cdn.example.com/assets/vendor.js',
    });
    expect(crossAsset.responded).toBe(false);

    const robots = await sw.dispatchFetch({
      url: 'https://wallxerp.com/robots.txt',
    });
    expect(robots.responded).toBe(false);
  });
});

describe('main.tsx PWA registration, kill switch, and preload guard', () => {
  const originalLocation = window.location;
  const originalAddEventListener = window.addEventListener.bind(window);
  let trackedListeners: Array<{ type: string; listener: EventListenerOrEventListenerObject }> = [];
  let reloadMock: ReturnType<typeof vi.fn>;
  let registerMock: ReturnType<typeof vi.fn>;
  let getRegistrationsMock: ReturnType<typeof vi.fn>;
  let cachesKeysMock: ReturnType<typeof vi.fn>;
  let cachesDeleteMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    sessionStorage.clear();
    localStorage.clear();
    document.body.innerHTML = '<div id="root"></div>';
    trackedListeners = [];
    vi.spyOn(window, 'addEventListener').mockImplementation(
      (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
        trackedListeners.push({ type, listener });
        originalAddEventListener(type, listener, options);
      },
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload: reloadMock },
    });

    registerMock = vi.fn(async () => ({ unregister: vi.fn() }));
    getRegistrationsMock = vi.fn(async () => []);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: registerMock,
        getRegistrations: getRegistrationsMock,
      },
    });

    cachesKeysMock = vi.fn(async () => []);
    cachesDeleteMock = vi.fn(async () => true);
    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: {
        keys: cachesKeysMock,
        delete: cachesDeleteMock,
      },
    });

    vi.doMock('react-dom/client', () => ({
      createRoot: () => ({ render: vi.fn() }),
    }));
    vi.doMock('../App.tsx', () => ({ default: () => null }));
    vi.doMock('../index.css', () => ({}));
    vi.doMock('../i18n', () => ({}));
  });

  afterEach(() => {
    for (const { type, listener } of trackedListeners) {
      window.removeEventListener(type, listener);
    }
    trackedListeners = [];
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('registers /sw.js in PROD when VITE_ENABLE_PWA=true and clears teardown sentinel', async () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_ENABLE_PWA', 'true');
    localStorage.setItem('pwa-teardown-done', '1');

    await import('../main.tsx');
    window.dispatchEvent(new Event('load'));

    expect(localStorage.getItem('pwa-teardown-done')).toBeNull();
    expect(registerMock).toHaveBeenCalledWith('/sw.js');
    expect(getRegistrationsMock).not.toHaveBeenCalled();
  });

  it('actively unregisters SW and deletes caches once in PROD when VITE_ENABLE_PWA is false', async () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_ENABLE_PWA', 'false');

    const unregisterA = vi.fn(async () => true);
    const unregisterB = vi.fn(async () => true);
    getRegistrationsMock.mockResolvedValue([
      { unregister: unregisterA },
      { unregister: unregisterB },
    ]);
    cachesKeysMock.mockResolvedValue(['wallxerp-static-v1', 'other-cache']);

    await import('../main.tsx');
    await vi.waitFor(() => {
      expect(localStorage.getItem('pwa-teardown-done')).toBe('1');
    });

    expect(registerMock).not.toHaveBeenCalled();
    expect(unregisterA).toHaveBeenCalledTimes(1);
    expect(unregisterB).toHaveBeenCalledTimes(1);
    expect(cachesDeleteMock).toHaveBeenCalledWith('wallxerp-static-v1');
    expect(cachesDeleteMock).toHaveBeenCalledWith('other-cache');

    // Second load with sentinel present does not enumerate registrations again
    vi.resetModules();
    getRegistrationsMock.mockClear();
    await import('../main.tsx');
    expect(getRegistrationsMock).not.toHaveBeenCalled();
  });

  it('neither registers nor tears down when PROD is false (dev mode)', async () => {
    vi.stubEnv('PROD', false);
    vi.stubEnv('VITE_ENABLE_PWA', 'true');

    await import('../main.tsx');
    window.dispatchEvent(new Event('load'));

    expect(registerMock).not.toHaveBeenCalled();
    expect(getRegistrationsMock).not.toHaveBeenCalled();

    vi.resetModules();
    vi.stubEnv('VITE_ENABLE_PWA', 'false');
    await import('../main.tsx');
    expect(getRegistrationsMock).not.toHaveBeenCalled();
  });

  it('guards vite:preloadError to once per session and clears the guard after 10s', async () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_ENABLE_PWA', 'true');

    await import('../main.tsx');

    window.dispatchEvent(new Event('vite:preloadError'));
    window.dispatchEvent(new Event('vite:preloadError'));
    expect(reloadMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('chunk-reload')).toBe('1');

    // After 10 seconds of healthy boot, guard clears so a later deploy can self-heal
    vi.advanceTimersByTime(10_000);
    expect(sessionStorage.getItem('chunk-reload')).toBeNull();

    window.dispatchEvent(new Event('vite:preloadError'));
    expect(reloadMock).toHaveBeenCalledTimes(2);
  });

  it('handles storage errors gracefully without throwing or looping', async () => {
    vi.stubEnv('PROD', true);
    vi.stubEnv('VITE_ENABLE_PWA', 'false');

    const origGetItem = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    await expect(import('../main.tsx')).resolves.toBeDefined();
    expect(getRegistrationsMock).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('vite:preloadError'));
    expect(reloadMock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10_000);
    expect(origGetItem).toBeDefined();
  });
});
