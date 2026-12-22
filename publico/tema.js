(function () {
  var tema = null;
  try { tema = localStorage.getItem('tema'); } catch { /* sin almacenamiento */ }
  document.documentElement.dataset.theme = tema || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
