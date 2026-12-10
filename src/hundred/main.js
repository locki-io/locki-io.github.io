// main.js — the demos of « One Question per Hundred » (lockilabs/locki-io#17).
// One page, one entry per demo: ?demo=asked … ; ?embed hides all but the demo (the article
// frames each one beside its paragraph); ?stop=<a demo's stop>; ?still = final frame.

import './hundred.css';
import { mountAsked } from './asked.js';
import { mountShown } from './shown.js';
import { mountLasts } from './lasts.js';
import { mountDoor } from './door.js';
import { mountTree } from './tree.js';

// The five claims, in the article's order. A demo not yet built has no mount.
const DEMOS = [
  { id: 'asked', mount: mountAsked, en: '2 · Asked' },
  { id: 'shown', mount: mountShown, en: '3 · Shown' },
  { id: 'lasts', mount: mountLasts, en: '4 · What lasts' },
  { id: 'door', mount: mountDoor, en: '5 · The door' },
  { id: 'tree', mount: mountTree, en: '6 · The tree' },
];

const q = new URLSearchParams(location.search);
const embed = q.has('embed');
const want = DEMOS.find((d) => d.id === q.get('demo') && d.mount) || DEMOS[0];

document.body.classList.toggle('embed', embed);

const nav = document.getElementById('demos');
nav.innerHTML = DEMOS.map((d) => d.mount
  ? `<a href="?demo=${d.id}" ${d === want ? 'aria-current="page"' : ''}>${d.en}</a>`
  : `<span class="todo">${d.en}</span>`).join('');

// In the article each demo sits in a frame beside its paragraph: it starts when the reader reaches it,
// not when the page loads (the tree's two-minute week would be over before anyone scrolled to it).
const host = document.getElementById('demo');
const start = () => want.mount(host, { stop: q.get('stop') || undefined, still: q.has('still') });
if (embed && !q.has('still') && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
  }, { threshold: 0.35 });
  io.observe(host);
} else start();
