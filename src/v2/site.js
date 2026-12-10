// Shared behaviour for the Form MJ-1500 design.

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Small-screen menu
export function initNav() {
  const btn = document.querySelector('.mast-toggle');
  const nav = document.querySelector('.mast-nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = 'Menu';
  }));
}

// The one load moment: hero fields fill in as if typed, one after another.
export async function fillFields(root = document) {
  const fields = [...root.querySelectorAll('.f-v[data-fill]')];
  const scope = root.querySelector('.filling');
  if (reduceMotion || !fields.length) { scope?.classList.remove('filling'); return; }

  const texts = fields.map(el => el.textContent);
  fields.forEach(el => { el.textContent = ''; });
  await wait(350);

  for (let i = 0; i < fields.length; i++) {
    const el = fields[i], text = texts[i];
    el.classList.add('typing');
    const step = Math.max(8, Math.min(26, 520 / text.length));
    for (let c = 1; c <= text.length; c++) {
      el.textContent = text.slice(0, c);
      await wait(step);
    }
    el.classList.remove('typing');
    el.style.visibility = 'visible';
  }
  scope?.classList.remove('filling');
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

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
