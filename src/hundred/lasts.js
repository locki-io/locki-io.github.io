// lasts.js — demo 3 of « One Question per Hundred » (movement 4 · What lasts), lockilabs/locki-io#17.
// The same board as demo 1: one column per UTC day. Stop THE WORK: every tool call of the week,
// 8,537 slate dots. Stop WHAT LASTS: the calls fall away, the commits stay — each commit token
// drops to the floor of its day and becomes a brick; the board zooms to the stacks, and the
// stacks are the week's pulse (128 on Monday, 95 on Friday). About five in a hundred lasts.
// Counts by day are measured; which call of its day became a commit is drawn, not recorded.
// Bricks are pale and long, dots slate and round: shape and lightness, never hue.

import * as THREE from 'three';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = { night: 0x120f2b, slate: 0x5d6680, bone: 0xe8e2d0 };
const COLS = 20, GAP = 4;          // the board of demo 1: twenty marks a row, four units between days
const PER_ROW = 4, BRICK = [4.6, 0.8];   // a stack: four bricks a row, each spanning five units

const TEXT = {
  en: {
    work: 'The work', lasts: 'What lasts',
    capWork: (f, l) => `${f.num(l.calls)} tool calls in eight days, one column per day.`,
    capLasts: (f, l) => `${f.num(l.commits)} commits stayed: about five in a hundred calls. Two peaks, Monday and Friday.`,
    note: 'Counts by day are measured; which call of its day became a commit is drawn, not recorded.',
    legendCall: 'a tool call', legendCommit: 'a commit, what lasts',
    alt: (f, l, which) => (which === 'lasts'
      ? `Eight stacks of bricks, one per day: ${l.days.map((d) => `${f.day(d.day)} ${f.num(d.commits)}`).join(', ')} commits, ${f.num(l.commits)} in all.`
      : `Eight columns of dots, one per day: ${l.days.map((d) => `${f.day(d.day)} ${f.num(d.calls)}`).join(', ')} tool calls, ${f.num(l.calls)} in all.`),
  },
};

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

export function mountLasts(root, { stop = 'lasts', still = false } = {}) {
  const T = TEXT.en, f = fmt(), l = counts.lasts;
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-lasts');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="work">${T.work} · ${f.num(l.calls)}</button>
      <button type="button" data-stop="lasts">${T.lasts} · ${f.num(l.commits)}</button>
    </div>
    <div class="demo-figure" role="img"><canvas></canvas><div class="demo-labels" aria-hidden="true"></div></div>
    <p class="demo-legend" aria-hidden="true">
      <span class="mk mk-slate"></span>${T.legendCall}
      <span class="mk mk-brick"></span>${T.legendCommit}
    </p>
    <p class="demo-caption" aria-live="polite"></p>
    <p class="demo-note">${T.note}</p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const labels = root.querySelector('.demo-labels');
  const caption = root.querySelector('.demo-caption');
  const buttons = [...root.querySelectorAll('[data-stop]')];

  // the board: calls in columns (demo 1's layout); commits drawn from their day, seeded
  const rand = seeded(counts.seed + 3);
  const dots = [], bricks = [], cols = [];
  let x0 = 0, hWork = 0, hLasts = 0;
  for (const d of l.days) {
    const kept = new Set();
    while (kept.size < d.commits) kept.add(Math.floor(rand() * d.calls));
    const order = [...kept].sort((a, b) => a - b);
    for (let i = 0; i < d.calls; i++) {
      const at = [x0 + (i % COLS), Math.floor(i / COLS)];
      if (!kept.has(i)) dots.push({ at, out: rand() });
    }
    order.forEach((i, k) => bricks.push({
      from: [x0 + (i % COLS), Math.floor(i / COLS)],
      to: [x0 + (k % PER_ROW) * (COLS / PER_ROW) + (COLS / PER_ROW - 1) / 2, Math.floor(k / PER_ROW)],
      delay: rand() * 0.25,
    }));
    cols.push({ day: d, cx: x0 + (COLS - 1) / 2 });
    hWork = Math.max(hWork, Math.ceil(d.calls / COLS));
    hLasts = Math.max(hLasts, Math.ceil(d.commits / PER_ROW));
    x0 += COLS + GAP;
  }
  const W = x0 - GAP;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const disc = new THREE.CircleGeometry(0.5, 12);
  const plane = new THREE.PlaneGeometry(1, 1);
  const meshDots = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: C.slate }), dots.length);
  const meshBricks = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ color: C.bone }), bricks.length);
  meshBricks.renderOrder = 1;
  scene.add(meshDots, meshBricks);

  labels.innerHTML = cols.map((c) =>
    `<div class="day"><b>${f.day(c.day.day)}</b><span class="n-work">${f.num(c.day.calls)}</span><span class="n-lasts">${f.num(c.day.commits)}</span></div>`).join('');

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let w = 600, h = 360;

  // p in 0..1: 0 is the work, 1 is what lasts
  function place(p) {
    const fade = ease(clamp01(p / 0.45));                       // the calls fall away first
    dots.forEach((d, k) => {
      const e = clamp01(fade * 1.6 - d.out * 0.6);
      const sc = 0.8 * (1 - e);
      meshDots.setMatrixAt(k, m4.compose(v.set(d.at[0], d.at[1] - e * 2, 0), q, s.set(Math.max(sc, 1e-4), Math.max(sc, 1e-4), 1)));
    });
    meshDots.instanceMatrix.needsUpdate = true;
    bricks.forEach((b, k) => {
      const e = ease(clamp01((p - 0.3 - b.delay) / 0.45));       // then each commit drops to its stack
      const x = b.from[0] + (b.to[0] - b.from[0]) * e, y = b.from[1] + (b.to[1] - b.from[1]) * e;
      const bw = 0.9 + (BRICK[0] - 0.9) * e, bh = 0.9 + (BRICK[1] - 0.9) * e;
      meshBricks.setMatrixAt(k, m4.compose(v.set(x, y, 0.05), q, s.set(bw, bh, 1)));
    });
    meshBricks.instanceMatrix.needsUpdate = true;
    // the board zooms from the work's height to the stacks'
    const z = ease(clamp01((p - 0.35) / 0.65));
    const bh = hWork + (hLasts - hWork) * z;
    const pad = 2, under = 0.16;
    const scale = Math.max((W + pad * 2) / w, (bh + pad * 2) / (h * (1 - under)));
    const cx = (W - 1) / 2, cy = (bh - 1) / 2 - (h * scale * under) / 2;
    Object.assign(camera, { left: cx - (w * scale) / 2, right: cx + (w * scale) / 2, top: cy + (h * scale) / 2, bottom: cy - (h * scale) / 2 });
    camera.updateProjectionMatrix();
    [...labels.children].forEach((el, i) => {
      v.set(cols[i].cx, -1.2, 0).project(camera);
      el.style.left = `${((v.x + 1) / 2) * w}px`;
      el.style.top = `${((1 - v.y) / 2) * h}px`;
    });
    labels.dataset.stop = p > 0.5 ? 'lasts' : 'work';
  }

  function resize() {
    w = figure.clientWidth || 600; h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
  }

  let p = 0, target = 0, last = 0, raf = 0, current = '';
  const DUR = 3.2;
  function frame(now) {
    const dt = last ? (now - last) / 1000 : 0; last = now;
    p = reduce ? target : target > p ? Math.min(p + dt / DUR, target) : Math.max(p - (dt / DUR) * 2, target);
    place(p);
    renderer.render(scene, camera);
    raf = p !== target ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = 0; frame(performance.now()); } }   // the first frame now: a hidden tab runs no rAF

  function show(which) {
    if (which === current) return;
    current = which;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stop === which)));
    caption.textContent = which === 'lasts' ? T.capLasts(f, l) : T.capWork(f, l);
    figure.setAttribute('aria-label', T.alt(f, l, which));
    target = which === 'lasts' ? 1 : 0;
    kick();
  }

  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.stop)));
  const ro = new ResizeObserver(() => { resize(); place(p); renderer.render(scene, camera); });
  ro.observe(figure);
  resize(); place(0);
  // on load the board shows the work, then plays what lasts (unless asked to open on the work)
  show('work');
  if (stop !== 'work') show('lasts');

  return {
    show,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); disc.dispose(); plane.dispose(); },
  };
}
