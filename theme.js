(function () {
  const STORAGE_KEY = 'roledrill_studio_theme';
  const VALID = ['cobalt', 'emerald', 'ember', 'amethyst', 'crimson', 'graphite'];

  function applyTheme(name) {
    const chosen = VALID.includes(name) ? name : 'cobalt';
    document.documentElement.setAttribute('data-theme', chosen);
    try { localStorage.setItem(STORAGE_KEY, chosen); } catch (_) {}
    document.querySelectorAll('.swatch-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.theme === chosen ? 'true' : 'false');
    });
  }

  let initial = 'cobalt';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID.includes(saved)) initial = saved;
  } catch (_) {}
  document.documentElement.setAttribute('data-theme', initial);

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(initial);
    document.querySelectorAll('.swatch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.dataset.theme);
      });
    });
  });
})();
