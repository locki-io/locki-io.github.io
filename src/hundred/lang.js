// lang.js — the demos speak the page's language.
// Order: ?lang= on the frame's URL · the embedding page's <html lang> (same origin) · this page's · English.

export function pageLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q) return q.slice(0, 2).toLowerCase() === 'fr' ? 'fr' : 'en';
  let l = '';
  try { if (window.parent !== window) l = window.parent.document.documentElement.lang; } catch { /* another origin: no reading */ }
  l = l || document.documentElement.lang || 'en';
  return l.slice(0, 2).toLowerCase() === 'fr' ? 'fr' : 'en';
}

// Numbers and dates in the page's own manner (8,205 · 8 205; Dec 4 · 4 déc.)
export function fmt(lang) {
  const loc = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const n = new Intl.NumberFormat(loc);
  const d = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return { num: (x) => n.format(x), day: (iso) => d.format(new Date(iso + 'T00:00:00Z')) };
}

// mulberry32 — a small seeded generator: the same marks on every load
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
