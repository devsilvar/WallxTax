/**
 * Frontend Entry Point - WallXERP by WallX
 * Deployment verification: Last updated 2026-08-31
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './i18n';
import App from './App.tsx';

// Automatically reload once per session when a new deployment invalidates cached chunks
window.addEventListener('vite:preloadError', (event) => {
  console.warn(
    'New deployment detected or chunk failed to load. Reloading page...',
    event,
  );
  try {
    if (sessionStorage.getItem('chunk-reload')) return;
    sessionStorage.setItem('chunk-reload', '1');
  } catch {
    // sessionStorage unavailable (e.g., restricted/private mode) — skip reload to avoid loop
    return;
  }
  window.location.reload();
});

// Clear once the app has booted healthy, so a later bad deploy can still self-heal
setTimeout(() => {
  try {
    sessionStorage.removeItem('chunk-reload');
  } catch {
    // Ignore storage errors in restricted environments
  }
}, 10_000);

const PWA_ENABLED = import.meta.env.VITE_ENABLE_PWA === 'true';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  if (PWA_ENABLED) {
    try {
      localStorage.removeItem('pwa-teardown-done');
    } catch {
      // localStorage unavailable (private mode)
    }
    const registerSW = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    };
    if (document.readyState === 'complete') {
      registerSW();
    } else {
      window.addEventListener('load', registerSW);
    }
  } else {
    // Kill switch: "off" must remove a worker that was installed while "on",
    // otherwise the feature can never actually be turned off for existing users.
    try {
      if (!localStorage.getItem('pwa-teardown-done')) {
        navigator.serviceWorker
          .getRegistrations()
          .then((rs) => Promise.all(rs.map((r) => r.unregister())))
          .then(() =>
            'caches' in window ? caches.keys() : Promise.resolve([] as string[]),
          )
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .then(() => localStorage.setItem('pwa-teardown-done', '1'))
          .catch(() => {});
      }
    } catch {
      // localStorage unavailable (private mode) — nothing to tear down either.
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
