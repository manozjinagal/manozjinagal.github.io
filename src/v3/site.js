// Shared behaviour for every page: menu, light/dark switch, data helpers.

const root = document.documentElement;
root.classList.add('js');

const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/></svg>';

function isDark() {
  const set = root.dataset.theme;
  if (set) return set === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function initChrome() {
  const themeBtn = document.querySelector('.theme-btn');
  if (themeBtn) {
    const paint = () => {
      const dark = isDark();
      themeBtn.innerHTML = dark ? sun : moon;
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#FAF9F6');
    };
    paint();
    themeBtn.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch {}
      paint();
    });
  }

  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.nav');
  if (menuBtn && nav) {
    const set = open => {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuBtn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }
  initReveal();
}

// Fade sections in as they scroll into view. Skipped when motion is reduced.
export function initReveal(scope = document) {
  const els = scope.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(el => el.classList.add('in')); return;
  }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach(el => io.observe(el));
}

export function formatDate(d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const date = new Date(d);
  return isNaN(date) ? d : date.toLocaleDateString('en-GB', opts);
}

export function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Turn camera filenames like "20251121 134117" into "21 Nov 2025"
const nameCase = s => s.split(/[-_ ]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

export function photoTitle(p) {
  const file = (p.file || '').replace(/\.\w+$/, '');
  const m = /^(\d{4})(\d{2})(\d{2})[ _]\d{6}/.exec(p.title || '');
  if (m) return formatDate(`${m[1]}-${m[2]}-${m[3]}`);
  const unsplash = /^(.+?)-[A-Za-z0-9_-]{11}-unsplash$/.exec(file);
  if (unsplash) return `Photo by ${nameCase(unsplash[1])} on Unsplash`;
  const pexels = /^pexels-(.+?)(-\d+)+$/.exec(file);
  if (pexels) return pexels[1] === 'pixabay' ? 'Photo from Pixabay' : `Photo by ${nameCase(pexels[1].replace(/-?\d+$/, ''))} on Pexels`;
  if (/^(file[ _]0{4}|screenshot)/i.test(p.title || '')) return 'Untitled';
  const t = (p.title || '')
    .replace(/\b(unsplash|pexels|wallpaperflare\.com|GettyImages)\b/gi, '')
    .replace(/\b\d{4,}(x\d{3,})?\b/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^wp\d+\s*/i, '')
    .trim();
  return t.length > 2 ? t : 'Untitled';
}

export function loadPhotos() {
  return fetch('public/photos/photos.json')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(data => data.categories.flatMap(cat =>
      cat.photos.map(p => ({ ...p, category: cat.id, categoryName: cat.name }))));
}

export function loadPosts() {
  return fetch('public/blog/blog.json')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(data => [...data.posts].sort((a, b) => (a.date < b.date ? 1 : -1)));
}
