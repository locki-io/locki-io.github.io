// asked.js — demo 1 of « One Question per Hundred » (movement 2 · Asked), lockilabs/locki-io#17.
// Two stops. A HUNDRED: a hundred calls, one gold: the operator asked about once.
// THE WEEK: all 8,205 calls, one column per UTC day, bottom-aligned so the heights compare;
// gold marks are the day's asks. The day counts are measured; where an ask falls inside
// its day is drawn by a seeded generator, and the caption says so.
//
// The operator's eyes: gold against slate differs by lightness, and a gold mark also wears
// a ring and is larger: meaning never rides on hue alone.
// Reduced motion (or ?still): the final frame, no growth.

import * as THREE from 'three';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = {
  night: 0x120f2b,  // the hall behind every scene
  slate: 0x5d6680,  // a call that ran without asking
  gold: 0xd9a441,   // mead: the operator was asked
};

const TEXT = {
  en: {
    hundred: 'A hundred calls', week: 'The whole week',
    capHundred: (f, a) => `In a hundred calls, the agent stopped to ask the operator about once: ${a.per100.toLocaleString('en')} in 100.`,
    capWeek: (f, a) => `${f.num(a.asked)} asks in ${f.num(a.calls)} calls, ${f.day(a.span[0])} – ${f.day(a.span[1])}. None in the first four days, then every one of them.`,
    note: 'Each column is a day. The counts are measured; where an ask falls inside its day is drawn, not recorded.',
    legendAsk: 'the operator was asked', legendRun: 'ran without asking',
    alt: (f, a) => `A grid of marks. ${f.num(a.calls)} tool calls over eight days, ${f.num(a.asked)} of them gold: the times the operator was asked. ` +
      a.days.map((d) => `${f.day(d.day)}: ${f.num(d.asked)} in ${f.num(d.calls)}`).join('; ') + '.',
    altHundred: 'A grid of a hundred marks, one of them gold: in a hundred calls, the operator was asked about once.',
  },
  fr: {
    hundred: 'Cent appels', week: 'Toute la semaine',
    capHundred: (f, a) => `Sur cent appels, l'agent s'est arrêté pour demander à l'opérateur environ une fois : ${a.per100.toLocaleString('fr')} sur 100.`,
    capWeek: (f, a) => `${f.num(a.asked)} demandes en ${f.num(a.calls)} appels, du ${f.day(a.span[0])} au ${f.day(a.span[1])}. Aucune les quatre premiers jours, puis toutes.`,
    note: "Chaque colonne est un jour. Les comptes sont mesurés ; la place d'une demande dans sa journée est dessinée, pas relevée.",
    legendAsk: "on a demandé à l'opérateur", legendRun: 'exécuté sans demander',
    alt: (f, a) => `Une grille de marques. ${f.num(a.calls)} appels d'outils sur huit jours, dont ${f.num(a.asked)} en or : les fois où l'on a demandé à l'opérateur. ` +
      a.days.map((d) => `${f.day(d.day)} : ${f.num(d.asked)} sur ${f.num(d.calls)}`).join(' ; ') + '.',
    altHundred: "Une grille de cent marques, dont une en or : sur cent appels, on a demandé à l'opérateur environ une fois.",
  },
};

const COLS = 20;   // marks per row inside a day's column
const GAP = 4;     // empty units between two days
const MIN_APART = 3; // grid units between two gold marks in a day (a ring spans about 2.2)

// Layouts in world units, one mark per unit. Each returns marks in reveal order: {x, y, gold}.
function layoutHundred(rand) {
  const goldAt = Math.floor(rand() * 100);
  const marks = [];
  for (let i = 0; i < 100; i++) marks.push({ x: i % 10, y: 9 - Math.floor(i / 10), gold: i === goldAt });
  return { marks, w: 10, h: 10, cols: [] };
}

function layoutWeek(rand, a) {
  const marks = [], cols = [];
  let x0 = 0, h = 0;
  for (const d of a.days) {
    // seeded, and spaced: two gold marks never touch, so every ask can be counted by eye
    const gold = new Set(), at = [];
    while (gold.size < d.asked) {
      const i = Math.floor(rand() * d.calls), gx = i % COLS, gy = Math.floor(i / COLS);
      if (at.some(([x, y]) => Math.max(Math.abs(x - gx), Math.abs(y - gy)) < MIN_APART)) continue;
      gold.add(i); at.push([gx, gy]);
    }
    for (let i = 0; i < d.calls; i++) marks.push({ x: x0 + (i % COLS), y: Math.floor(i / COLS), gold: gold.has(i) });
    cols.push({ day: d, cx: x0 + (COLS - 1) / 2 });
    h = Math.max(h, Math.ceil(d.calls / COLS));
    x0 += COLS + GAP;
  }
  return { marks, w: x0 - GAP, h, cols };
}

export function mountAsked(root, { lang = 'en', stop = 'hundred', still = false } = {}) {
  const T = TEXT[lang], f = fmt(lang), a = counts.asked;
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-asked');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="hundred">${T.hundred}</button>
      <button type="button" data-stop="week">${T.week} · ${f.num(a.calls)}</button>
    </div>
    <div class="demo-figure" role="img">
      <canvas></canvas>
      <div class="demo-labels" aria-hidden="true"></div>
    </div>
    <p class="demo-legend" aria-hidden="true">
      <span class="mk mk-gold"></span>${T.legendAsk}
      <span class="mk mk-slate"></span>${T.legendRun}
    </p>
    <p class="demo-caption" aria-live="polite"></p>
    <p class="demo-note"></p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const labels = root.querySelector('.demo-labels');
  const caption = root.querySelector('.demo-caption');
  const note = root.querySelector('.demo-note');
  const buttons = [...root.querySelectorAll('[data-stop]')];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable, for stills
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

  const disc = new THREE.CircleGeometry(0.5, 16);
  const ring = new THREE.RingGeometry(0.62, 0.8, 32);
  const matSlate = new THREE.MeshBasicMaterial({ color: C.slate });
  const matGold = new THREE.MeshBasicMaterial({ color: C.gold });

  let layout, meshSlate, meshGold, meshRing, slateIdx, goldIdx, t0 = 0, dur = 1, raf = 0, current = '';
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();

  function clear() {
    for (const m of [meshSlate, meshGold, meshRing]) if (m) { scene.remove(m); m.dispose(); }
  }

  function build(which) {
    clear();
    const rand = seeded(counts.seed);
    layout = which === 'week' ? layoutWeek(rand, a) : layoutHundred(rand);
    const big = which === 'week' ? 2.4 : 0.83;  // a gold mark among 8,205 must still be seen
    slateIdx = []; goldIdx = [];
    layout.marks.forEach((m, i) => (m.gold ? goldIdx : slateIdx).push(i));
    meshSlate = new THREE.InstancedMesh(disc, matSlate, slateIdx.length);
    meshGold = new THREE.InstancedMesh(disc, matGold, Math.max(goldIdx.length, 1));
    meshRing = new THREE.InstancedMesh(ring, matGold, Math.max(goldIdx.length, 1));
    meshGold.count = meshRing.count = goldIdx.length;
    meshGold.renderOrder = meshRing.renderOrder = 1;
    meshGold.userData.big = meshRing.userData.big = big;
    meshSlate.userData.size = which === 'week' ? 0.8 : 0.7;
    scene.add(meshSlate, meshGold, meshRing);
    dur = which === 'week' ? 4.0 : 1.6;
    fit();
    drawLabels(which);
  }

  // grow(p): marks whose reveal order is below p are placed, the edge one popping in
  function grow(p) {
    const n = layout.marks.length;
    const put = (mesh, idx, size) => {
      idx.forEach((mi, k) => {
        const m = layout.marks[mi];
        const e = Math.min(Math.max(p * n - mi, 0), 1);
        const sc = size * (e < 1 ? e * (1.25 - 0.25 * e) : 1);
        mesh.setMatrixAt(k, m4.compose(v.set(m.x, m.y, m.gold ? 0.1 : 0), q, s.set(sc, sc, 1)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    put(meshSlate, slateIdx, meshSlate.userData.size);
    put(meshGold, goldIdx, meshGold.userData.big * 0.9);
    put(meshRing, goldIdx, meshRing.userData.big * 0.9);
  }

  function fit() {
    const w = figure.clientWidth || 600, h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
    const pad = 2, padBottom = layout.cols.length ? 0.16 : 0.04;   // room under the columns for the day labels
    const bw = layout.w + pad * 2, bh = layout.h + pad * 2;
    const scale = Math.max(bw / w, bh / (h * (1 - padBottom)));
    const halfW = (w * scale) / 2, halfH = (h * scale) / 2;
    const cx = (layout.w - 1) / 2, cy = (layout.h - 1) / 2 - (h * scale * padBottom) / 2;
    Object.assign(camera, { left: cx - halfW, right: cx + halfW, top: cy + halfH, bottom: cy - halfH });
    camera.updateProjectionMatrix();
    placeLabels();
  }

  function drawLabels(which) {
    labels.innerHTML = layout.cols.map((c) =>
      `<div class="day"><b>${f.day(c.day.day)}</b><span>${c.day.asked ? `<i class="mk mk-gold"></i>${f.num(c.day.asked)}` : '0'} / ${f.num(c.day.calls)}</span></div>`).join('');
    figure.setAttribute('aria-label', which === 'week' ? T.alt(f, a) : T.altHundred);
  }

  function placeLabels() {
    const w = figure.clientWidth, h = figure.clientHeight;
    [...labels.children].forEach((el, i) => {
      v.set(layout.cols[i].cx, -1.2, 0).project(camera);
      el.style.left = `${((v.x + 1) / 2) * w}px`;
      el.style.top = `${((1 - v.y) / 2) * h}px`;
    });
  }

  function frame(now) {
    const p = reduce ? 1 : Math.min((now - t0) / 1000 / dur, 1);
    grow(p);
    renderer.render(scene, camera);
    raf = p < 1 ? requestAnimationFrame(frame) : 0;
  }

  function show(which) {
    if (which === current) return;
    current = which;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stop === which)));
    caption.textContent = which === 'week' ? T.capWeek(f, a) : T.capHundred(f, a);
    note.textContent = which === 'week' ? T.note : '';
    build(which);
    cancelAnimationFrame(raf);
    t0 = performance.now();
    frame(t0);   // the first frame now: a hidden tab or an off-screen frame runs no rAF
  }

  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.stop)));
  const ro = new ResizeObserver(() => { if (layout) { fit(); if (!raf) renderer.render(scene, camera); } });
  ro.observe(figure);
  show(stop === 'week' ? 'week' : 'hundred');

  return {
    show,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); clear(); disc.dispose(); ring.dispose(); renderer.dispose(); },
  };
}
