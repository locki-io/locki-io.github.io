// lang.js — the games speak English, whatever the page around them (the operator's word, 2026-12-10).

// Numbers and dates in English (8,205 · 4 Dec)
export function fmt() {
  const loc = 'en-GB';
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
