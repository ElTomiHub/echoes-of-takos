// Registers the offline worker and offers the browser's own install prompt.
(() => {
  const root = document.documentElement;
  const base = new URL('../', document.currentScript.src);
  if ('serviceWorker' in navigator && base.protocol !== 'file:') {
    addEventListener('load', () => navigator.serviceWorker.register(new URL('service-worker.js', base), { scope: base.pathname }).catch(() => {}));
  }
  let prompt;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    root.dataset.installable = '';
  });
  addEventListener('appinstalled', () => {
    prompt = undefined;
    delete root.dataset.installable;
  });
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-install-app]') || !prompt) return;
    prompt.prompt();
    prompt = undefined;
    delete root.dataset.installable;
  });
})();
