// Apply the stored theme before first paint (avoids a flash). Kept as a separate file so the page needs no inline script (see the CSP in vite.config.ts).
try {
  var s = JSON.parse(localStorage.getItem('fitr-settings') || '{}').state || {};
  var t = s.theme || 'system';
  var d = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  document.documentElement.dataset.theme = d;
} catch (e) {}
