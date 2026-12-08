(() => {
  const key = 'takos-theme';
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const media = matchMedia('(prefers-color-scheme: dark)');
  const preference = value => ['sun', 'moon'].includes(value) ? value : 'auto';
  let transitionFrame;

  function apply(value) {
    const choice = preference(value);
    const theme = choice === 'auto' ? (media.matches ? 'moon' : 'sun') : choice;
    if (theme !== root.dataset.theme) {
      root.dataset.themeChanging = '';
      cancelAnimationFrame(transitionFrame);
      transitionFrame = requestAnimationFrame(() => {
        transitionFrame = requestAnimationFrame(() => { delete root.dataset.themeChanging; });
      });
    }
    root.dataset.theme = theme;
    root.dataset.themePreference = choice;
    meta.content = meta.dataset[theme];
    for (const select of document.querySelectorAll('[data-theme-choice]')) select.value = choice;
    for (const toggle of document.querySelectorAll('[data-theme-toggle]')) {
      toggle.setAttribute('aria-pressed', String(theme === 'moon'));
    }
  }

  function choose(value) {
    let choice = preference(value);
    try { localStorage.setItem(key, choice); } catch { choice = 'auto'; }
    apply(choice);
  }

  document.addEventListener('change', event => {
    if (event.target.matches('[data-theme-choice]')) choose(event.target.value);
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-theme-toggle]')) choose(root.dataset.theme === 'moon' ? 'sun' : 'moon');
  });
  media.addEventListener('change', () => {
    if (root.dataset.themePreference === 'auto') apply('auto');
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
})();
