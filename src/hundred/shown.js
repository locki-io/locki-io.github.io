// shown.js — demo 2 of « One Question per Hundred » (movement 3 · Shown), lockilabs/locki-io#17.
// The same hundred as demo 1, the gold mark in the same place (the same seed, the same first draw).
// Stop ASKED: one gold — the harness asked about once. Stop SHOWN: about fifteen marks turn into
// cyan squares — fifteen times in a hundred calls the thread stopped and handed the turn back to
// show its work. Gold ring, cyan square, slate dot: shape and lightness carry the meaning, not hue.
// Owed: the slider over the eight days needs hand-backs by day, which the source does not give.

import * as THREE from 'three';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = { night: 0x120f2b, slate: 0x5d6680, gold: 0xd9a441, cyan: 0x5fd3e6 };

const TEXT = {
  en: {
    asked: 'Asked · 1', shown: 'Shown · 15',
    capAsked: (f, s, a) => `In a hundred calls, the operator was asked about once (${a.per100.toLocaleString('en')}).`,
    capShown: (f, s) => `In the same hundred, the thread stopped about fifteen times to show its work and hand the turn back: ${f.num(s.handbacks)} times in ${f.num(s.calls)} calls, ${s.per100.toLocaleString('en')} in 100.`,
    legendAsk: 'asked', legendShow: 'handed back, to show', legendRun: 'ran on',
    altAsked: 'A grid of a hundred marks, one of them gold: in a hundred calls, the operator was asked about once.',
    altShown: 'The same hundred marks: one gold, and fifteen cyan squares — the times the thread stopped to show its work.',
  },
  fr: {
    asked: 'Demandé · 1', shown: 'Montré · 15',
    capAsked: (f, s, a) => `Sur cent appels, on a demandé à l'opérateur environ une fois (${a.per100.toLocaleString('fr')}).`,
    capShown: (f, s) => `Dans la même centaine, le fil s'est arrêté une quinzaine de fois pour montrer son travail et rendre la main : ${f.num(s.handbacks)} fois en ${f.num(s.calls)} appels, ${s.per100.toLocaleString('fr')} sur 100.`,
    legendAsk: 'demandé', legendShow: 'la main rendue, pour montrer', legendRun: 'a continué',
    altAsked: "Une grille de cent marques, dont une en or : sur cent appels, on a demandé à l'opérateur environ une fois.",
    altShown: "Les mêmes cent marques : une en or, et quinze carrés cyan — les fois où le fil s'est arrêté pour montrer son travail.",
  },
};

export function mountShown(root, { lang = 'en', stop = 'shown', still = false } = {}) {
  const T = TEXT[lang], f = fmt(lang), s = counts.shown, a = counts.asked;
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-shown');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="asked">${T.asked}</button>
      <button type="button" data-stop="shown">${T.shown}</button>
    </div>
    <div class="demo-figure" role="img"><canvas></canvas></div>
    <p class="demo-legend" aria-hidden="true">
      <span class="mk mk-gold"></span>${T.legendAsk}
      <span class="mk mk-cyan"></span>${T.legendShow}
      <span class="mk mk-slate"></span>${T.legendRun}
    </p>
    <p class="demo-caption" aria-live="polite"></p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const caption = root.querySelector('.demo-caption');
  const buttons = [...root.querySelectorAll('[data-stop]')];

  // the hundred: the gold where demo 1 put it, then fifteen hand-backs drawn from the same stream
  const rand = seeded(counts.seed);
  const goldAt = Math.floor(rand() * 100);
  const cyan = new Set();
  while (cyan.size < Math.floor(s.per100)) { const i = Math.floor(rand() * 100); if (i !== goldAt) cyan.add(i); }
  const pos = (i) => [i % 10, 9 - Math.floor(i / 10)];
  const slateIdx = [...Array(100).keys()].filter((i) => i !== goldAt && !cyan.has(i));
  const cyanIdx = [...cyan].sort((x, y) => x - y);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable, for stills
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const disc = new THREE.CircleGeometry(0.5, 16);
  const square = new THREE.PlaneGeometry(0.78, 0.78);
  const ring = new THREE.RingGeometry(0.62, 0.8, 32);
  const mats = {
    slate: new THREE.MeshBasicMaterial({ color: C.slate }),
    gold: new THREE.MeshBasicMaterial({ color: C.gold }),
    cyan: new THREE.MeshBasicMaterial({ color: C.cyan }),
  };
  const meshSlate = new THREE.InstancedMesh(disc, mats.slate, slateIdx.length + cyanIdx.length);
  const meshCyan = new THREE.InstancedMesh(square, mats.cyan, cyanIdx.length);
  const meshGold = new THREE.Mesh(disc, mats.gold);
  const meshRing = new THREE.Mesh(ring, mats.gold);
  meshCyan.renderOrder = meshGold.renderOrder = meshRing.renderOrder = 1;
  scene.add(meshSlate, meshCyan, meshGold, meshRing);
  const [gx, gy] = pos(goldAt);
  meshGold.position.set(gx, gy, 0.1); meshGold.scale.setScalar(0.75);
  meshRing.position.set(gx, gy, 0.1); meshRing.scale.setScalar(0.75);   // the ring stays clear of its neighbours

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  slateIdx.forEach((i, k) => { const [x, y] = pos(i); meshSlate.setMatrixAt(k, m4.compose(v.set(x, y, 0), q, sc.set(0.7, 0.7, 1))); });

  // p in 0..1: each hand-back in turn shrinks its slate dot away and grows its cyan square
  function turn(p) {
    const n = cyanIdx.length;
    cyanIdx.forEach((i, k) => {
      const [x, y] = pos(i);
      const e = Math.min(Math.max(p * n - k, 0), 1);
      const grow = e * (1.2 - 0.2 * e);
      meshSlate.setMatrixAt(slateIdx.length + k, m4.compose(v.set(x, y, 0), q, sc.set(0.7 * (1 - e), 0.7 * (1 - e), 1)));
      meshCyan.setMatrixAt(k, m4.compose(v.set(x, y, 0.05), q, sc.setScalar(Math.max(grow, 1e-4))));
    });
    meshSlate.instanceMatrix.needsUpdate = meshCyan.instanceMatrix.needsUpdate = true;
  }

  function fit() {
    const w = figure.clientWidth || 600, h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
    const scale = Math.max(14 / w, 14 / h);
    Object.assign(camera, { left: 4.5 - (w * scale) / 2, right: 4.5 + (w * scale) / 2, top: 4.5 + (h * scale) / 2, bottom: 4.5 - (h * scale) / 2 });
    camera.updateProjectionMatrix();
  }

  let p = 0, target = 0, last = 0, raf = 0, current = '';
  const DUR = 2.2;   // seconds for fifteen hand-backs to arrive
  function frame(now) {
    const dt = last ? (now - last) / 1000 : 0; last = now;
    p = reduce ? target : target > p ? Math.min(p + dt / DUR, target) : Math.max(p - (dt / DUR) * 3, target);
    turn(p);
    renderer.render(scene, camera);
    raf = p !== target ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = 0; frame(performance.now()); } }   // the first frame now: a hidden tab runs no rAF

  function show(which) {
    if (which === current) return;
    current = which;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stop === which)));
    caption.textContent = which === 'shown' ? T.capShown(f, s) : T.capAsked(f, s, a);
    figure.setAttribute('aria-label', which === 'shown' ? T.altShown : T.altAsked);
    target = which === 'shown' ? 1 : 0;
    kick();
  }

  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.stop)));
  const ro = new ResizeObserver(() => { fit(); turn(p); renderer.render(scene, camera); });
  ro.observe(figure);
  fit(); turn(0);
  show(stop === 'asked' ? 'asked' : 'shown');

  return {
    show,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); [disc, square, ring].forEach((g) => g.dispose()); },
  };
}
