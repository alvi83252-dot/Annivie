/** Registers the generated service worker in production so the app works offline. */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  const base = import.meta.env.BASE_URL || '/';
  const url = `${base}sw.js`;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(url, { scope: base })
      .then((registration) => {
        // Check for a fresh build when the app comes back to the foreground.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);
  });
}
