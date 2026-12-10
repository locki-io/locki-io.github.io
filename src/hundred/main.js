// main.js — the demos of « One Question per Hundred » (lockilabs/locki-io#17).
// One page, one entry per demo: ?demo=asked … ; ?embed hides all but the demo (the article
// frames each one beside its paragraph); ?lang=fr|en; ?stop=<a demo's stop>; ?still = final frame.

import './hundred.css';
import { pageLang } from './lang.js';
import { mountAsked } from './asked.js';
import { mountShown } from './shown.js';

// The five claims, in the article's order. A demo not yet built has no mount.
const DEMOS = [
  { id: 'asked', mount: mountAsked, en: '2 · Asked', fr: '2 · Demandé' },
  { id: 'shown', mount: mountShown, en: '3 · Shown', fr: '3 · Montré' },
  { id: 'lasts', en: '4 · What lasts', fr: '4 · Ce qui dure' },
  { id: 'door', en: '5 · The door', fr: '5 · La porte' },
  { id: 'tree', en: '6 · The tree', fr: "6 · L'arbre" },
];

const q = new URLSearchParams(location.search);
const lang = pageLang();
const embed = q.has('embed');
const want = DEMOS.find((d) => d.id === q.get('demo') && d.mount) || DEMOS[0];

document.documentElement.lang = lang;
document.body.classList.toggle('embed', embed);

const nav = document.getElementById('demos');
nav.innerHTML = DEMOS.map((d) => d.mount
  ? `<a href="?demo=${d.id}&lang=${lang}" ${d === want ? 'aria-current="page"' : ''}>${d[lang]}</a>`
  : `<span class="todo">${d[lang]}</span>`).join('');

want.mount(document.getElementById('demo'), { lang, stop: q.get('stop') || undefined, still: q.has('still') });
