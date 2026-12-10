// door.js — demo 4 of « One Question per Hundred » (movement 5 · The door), lockilabs/locki-io#17.
// A hundred pieces again. Stop A HUNDRED: every call a solid piece. Stop HIDDEN: about 45 fade to
// a faint ring — work that left no trace to open afterwards — while 6 become bricks, the calls that
// changed a file in a repository (demo 3's brick). Stop INTERPRETER: 13 of the hidden take a
// square frame — a script run through an interpreter.
// Solid dot, faint ring, square frame, pale brick: shape and lightness, never hue.
// Which piece is which is drawn from the seed; the shares are measured.

import * as THREE from 'three';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = { night: 0x120f2b, slate: 0x5d6680, ghost: 0x3d4462, ink: 0xe8e6f0, bone: 0xe8e2d0 };
const STOPS = ['hundred', 'hidden', 'interpreter'];

const TEXT = {
  hundred: 'A hundred calls', hidden: (n) => `Hidden · ${n}`, interpreter: (n) => `Interpreter · ${n}`,
  cap: {
    hundred: () => 'A hundred tool calls, as the week ran them.',
    hidden: (f, d) => `About ${Math.round(d.per100.hidden)} left no trace to open afterwards: work done in temporary files, or in scripts never saved (${f.num(d.hidden)} of ${f.num(d.calls)} calls, ${d.per100.hidden} in 100). About ${Math.round(d.per100.repository)} changed a file in a repository.`,
    interpreter: (f, d) => `${Math.round(d.per100.interpreter)} of the hidden ran a script through an interpreter: ${f.num(d.interpreter)} calls, ${d.per100.interpreter} in 100.`,
  },
  note: '« Hidden » means no trace to open afterwards, not unwatchable live. The shares are measured; which piece is which is drawn, not recorded.',
  legendRun: 'a call', legendHidden: 'hidden', legendInterp: 'through an interpreter', legendRepo: 'changed a repository file',
  alt: {
    hundred: () => 'A grid of a hundred solid marks: a hundred tool calls.',
    hidden: (d) => `The same hundred marks: ${Math.round(d.per100.hidden)} have faded to faint rings, the hidden work; ${Math.round(d.per100.repository)} are pale bricks, the calls that changed a file in a repository.`,
    interpreter: (d) => `The same hundred marks: of the ${Math.round(d.per100.hidden)} faint rings, ${Math.round(d.per100.interpreter)} now wear a square frame, the scripts run through an interpreter.`,
  },
};

const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

export function mountDoor(root, { stop = 'interpreter', still = false } = {}) {
  const f = fmt(), d = counts.door;
  const nHidden = Math.round(d.per100.hidden), nInterp = Math.round(d.per100.interpreter), nRepo = Math.round(d.per100.repository);
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-door');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="hundred">${TEXT.hundred}</button>
      <button type="button" data-stop="hidden">${TEXT.hidden(nHidden)}</button>
      <button type="button" data-stop="interpreter">${TEXT.interpreter(nInterp)}</button>
    </div>
    <div class="demo-figure" role="img"><canvas></canvas></div>
    <p class="demo-legend" aria-hidden="true">
      <span class="mk mk-slate first"></span>${TEXT.legendRun}
      <span class="mk mk-ghost"></span>${TEXT.legendHidden}
      <span class="mk mk-frame"></span>${TEXT.legendInterp}
      <span class="mk mk-brick"></span>${TEXT.legendRepo}
    </p>
    <p class="demo-caption" aria-live="polite"></p>
    <p class="demo-note">${TEXT.note}</p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const caption = root.querySelector('.demo-caption');
  const buttons = [...root.querySelectorAll('[data-stop]')];

  // deal the hundred: a seeded shuffle, the first 45 hidden (13 of them interpreter), the next 6 repository
  const rand = seeded(counts.seed + 4);
  const deck = [...Array(100).keys()];
  for (let i = 99; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hidden = deck.slice(0, nHidden), interp = hidden.slice(0, nInterp), repo = deck.slice(nHidden, nHidden + nRepo);
  const role = new Map();
  hidden.forEach((i, k) => role.set(i, { kind: 'hidden', k, interp: k < nInterp }));
  repo.forEach((i, k) => role.set(i, { kind: 'repo', k }));
  const pos = (i) => [i % 10, 9 - Math.floor(i / 10)];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const geo = {
    disc: new THREE.CircleGeometry(0.5, 20),
    ring: new THREE.RingGeometry(0.36, 0.5, 28),
    frame: new THREE.RingGeometry(0.5, 0.66, 4, 1, Math.PI / 4),   // four segments, turned: a square frame
    plane: new THREE.PlaneGeometry(1, 1),
  };
  const mat = (c) => new THREE.MeshBasicMaterial({ color: c });
  const mDisc = new THREE.InstancedMesh(geo.disc, mat(C.slate), 100);
  const mRing = new THREE.InstancedMesh(geo.ring, mat(C.ghost), nHidden);
  const mFrame = new THREE.InstancedMesh(geo.frame, mat(C.ink), nInterp);
  const mBrick = new THREE.InstancedMesh(geo.plane, mat(C.bone), nRepo);
  mFrame.renderOrder = mBrick.renderOrder = 1;
  scene.add(mDisc, mRing, mFrame, mBrick);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const put = (mesh, k, x, y, sx, sy = sx) => mesh.setMatrixAt(k, m4.compose(v.set(x, y, 0), q, s.set(Math.max(sx, 1e-4), Math.max(sy, 1e-4), 1)));

  // p in 0..2: 0 a hundred · 1 hidden · 2 interpreter; pieces turn one after another
  function place(p) {
    const a = clamp01(p), b = clamp01(p - 1);
    for (let i = 0; i < 100; i++) {
      const [x, y] = pos(i), r = role.get(i);
      let disc = 0.7;
      if (r?.kind === 'hidden') {
        const e = clamp01(a * (nHidden * 0.4 + 1) - r.k * 0.4);
        disc = 0.7 * (1 - e);
        const fr = r.interp ? clamp01(b * (nInterp * 0.5 + 1) - r.k * 0.5) : 0;
        put(mRing, r.k, x, y, 0.8 * e * (1 - 0.35 * fr));
        if (r.interp) put(mFrame, r.k, x, y, 0.92 * fr * (1.15 - 0.15 * fr));
      } else if (r?.kind === 'repo') {
        const e = clamp01((a - 0.5) * 2 * (1 + nRepo * 0.2) - r.k * 0.2);   // every brick whole by the end of the stop
        disc = 0.7 * (1 - e);
        put(mBrick, r.k, x, y, 0.92 * e, 0.42 * e);
      }
      put(mDisc, i, x, y, disc);
    }
    for (const m of [mDisc, mRing, mFrame, mBrick]) m.instanceMatrix.needsUpdate = true;
  }

  function fit() {
    const w = figure.clientWidth || 600, h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
    const scale = Math.max(14 / w, 14 / h);
    Object.assign(camera, { left: 4.5 - (w * scale) / 2, right: 4.5 + (w * scale) / 2, top: 4.5 + (h * scale) / 2, bottom: 4.5 - (h * scale) / 2 });
    camera.updateProjectionMatrix();
  }

  let p = 0, target = 0, last = 0, raf = 0, current = '';
  const DUR = 2.4;   // seconds per stop
  function frame(now) {
    const dt = last ? (now - last) / 1000 : 0; last = now;
    p = reduce ? target : target > p ? Math.min(p + dt / DUR, target) : Math.max(p - (dt / DUR) * 3, target);
    place(p);
    renderer.render(scene, camera);
    raf = p !== target ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = 0; frame(performance.now()); } }   // the first frame now: a hidden tab runs no rAF

  function show(which) {
    if (which === current || !STOPS.includes(which)) return;
    current = which;
    buttons.forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.stop === which)));
    caption.textContent = TEXT.cap[which](f, d);
    figure.setAttribute('aria-label', TEXT.alt[which](d));
    target = STOPS.indexOf(which);
    kick();
  }

  buttons.forEach((bt) => bt.addEventListener('click', () => show(bt.dataset.stop)));
  const ro = new ResizeObserver(() => { fit(); place(p); renderer.render(scene, camera); });
  ro.observe(figure);
  fit(); place(0);
  show(STOPS.includes(stop) ? stop : 'interpreter');

  return {
    show,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); Object.values(geo).forEach((g) => g.dispose()); },
  };
}
