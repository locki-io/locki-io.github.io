// tree.js — demo 5 of « One Question per Hundred » (movement 6 · The tree), lockilabs/locki-io#17.
// A FIRST VERSION, in the pieces of the other four boards; the tree of lockilabs/locki-io#15
// (bark, leaves, the ruled way) replaces it when that issue is ruled.
// Stop THE TRUNK: one ring per root-law commit, laid from the foot up. Stop THE BOUGHS: one per
// project, the oldest lowest, its length from its commits. Stop THE LEAVES: one twig and one leaf
// per helper, the twig's length from that helper's commits.
// Counts only (scripts/build-hundred-tree.py): no name, no date. Drag to turn the tree.

import * as THREE from 'three';
import tree from './tree.json';
import { fmt } from './lang.js';

const C = { night: 0x120f2b, ringA: 0x7c86a6, ringB: 0x5d6680, bough: 0x8f98b5, twig: 0x8f98b5, leaf: 0xe8e2d0, floor: 0x1d1a3d };
const STOPS = ['trunk', 'boughs', 'leaves'];
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TH = 7;   // the trunk's height, in scene units

const nLeaves = tree.boughs.reduce((n, b) => n + b.length, 0);
const nCommits = tree.boughs.reduce((n, b) => n + b.reduce((x, y) => x + y, 0), 0);

const TEXT = {
  trunk: (n) => `The trunk · ${n}`, boughs: (n) => `The boughs · ${n}`, leaves: (n) => `The leaves · ${n}`,
  cap: {
    trunk: (f) => `The trunk is laid ring by ring: ${f.num(tree.rings)} rings, one for each commit to the root law.`,
    boughs: (f) => `${f.num(tree.boughs.length)} boughs, one per project, the oldest lowest. A bough is as long as the work it carries.`,
    leaves: (f) => `${f.num(nLeaves)} leaves, one per helper an agent keeps in a project. A twig is as long as its helper's commits: ${f.num(nCommits)} in all.`,
  },
  note: 'Counts only: no name and no date is drawn. A first version; the grown tree follows.',
  hint: 'Drag to turn the tree.',
  alt: {
    trunk: (f) => `A tree trunk built of ${f.num(tree.rings)} stacked rings, wider at the foot.`,
    boughs: (f) => `The ringed trunk with ${f.num(tree.boughs.length)} boughs around it, the lowest the longest-lived.`,
    leaves: (f) => `The tree complete: ${f.num(tree.boughs.length)} boughs carrying ${f.num(nLeaves)} twigs, each ending in a pale leaf.`,
  },
};

const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
const easeOut = (t) => 1 - (1 - t) ** 3;

export function mountTree(root, { stop = 'leaves', still = false } = {}) {
  const f = fmt();
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-tree');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="trunk">${TEXT.trunk(f.num(tree.rings))}</button>
      <button type="button" data-stop="boughs">${TEXT.boughs(tree.boughs.length)}</button>
      <button type="button" data-stop="leaves">${TEXT.leaves(nLeaves)}</button>
    </div>
    <div class="demo-figure" role="img"><canvas></canvas></div>
    <p class="demo-caption" aria-live="polite"></p>
    <p class="demo-note">${TEXT.note} ${TEXT.hint}</p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const caption = root.querySelector('.demo-caption');
  const buttons = [...root.querySelectorAll('[data-stop]')];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x2a2550, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-4, 9, 6); scene.add(sun);   // the key light from the top-left
  const turn = new THREE.Group(); scene.add(turn);

  // unit pieces: a cylinder standing on its base, so a piece grows from where it is attached
  const unit = (top) => new THREE.CylinderGeometry(top, 1, 1, 14).translate(0, 0.5, 0);
  const geo = { ring: unit(1), bough: unit(0.35), twig: unit(0.5), leaf: new THREE.OctahedronGeometry(1, 0), floor: new THREE.CircleGeometry(4.4, 48) };
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const nB = tree.boughs.length;
  const mRing = new THREE.InstancedMesh(geo.ring, lam(0xffffff), tree.rings);
  const mBough = new THREE.InstancedMesh(geo.bough, lam(C.bough), nB);
  const mTwig = new THREE.InstancedMesh(geo.twig, lam(C.twig), nLeaves);
  const mLeaf = new THREE.InstancedMesh(geo.leaf, lam(C.leaf), nLeaves);
  const floor = new THREE.Mesh(geo.floor, new THREE.MeshBasicMaterial({ color: C.floor }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01;
  turn.add(floor, mRing, mBough, mTwig, mLeaf);

  // the plan of the tree, fixed: every placement comes from an index or a count, nothing is random
  const Y = new THREE.Vector3(0, 1, 0);
  const ringH = TH / tree.rings, ringR = (i) => 0.11 + 0.5 * (1 - i / tree.rings) ** 1.4;
  const col = new THREE.Color();
  for (let i = 0; i < tree.rings; i++) mRing.setColorAt(i, col.set(i % 2 ? C.ringB : C.ringA));
  const maxB = Math.max(...tree.boughs.map((b) => b.reduce((x, y) => x + y, 0)));
  const maxT = Math.max(...tree.boughs.flat());
  const boughs = [], twigs = [];
  tree.boughs.forEach((hs, k) => {
    const fr = nB > 1 ? k / (nB - 1) : 0, az = k * GOLDEN + 0.4;
    const dir = new THREE.Vector3(Math.cos(az), 0.35 + 0.75 * fr, Math.sin(az)).normalize();   // low boughs reach out, high boughs reach up
    const y = 1.5 + (TH - 2.3) * fr;
    const len = (1.5 + 2.6 * Math.sqrt(hs.reduce((x, z) => x + z, 0) / maxB)) * (1 - 0.3 * fr);
    const rad = 0.07 + 0.1 * Math.sqrt(hs.length / 19) * (1 - 0.4 * fr);
    const base = new THREE.Vector3(0, y, 0);
    boughs.push({ base, q: new THREE.Quaternion().setFromUnitVectors(Y, dir), len, rad });
    const side = new THREE.Vector3().crossVectors(dir, Y).normalize();
    hs.forEach((c, j) => {
      const t = 0.3 + 0.68 * (j + 1) / (hs.length + 0.5);
      const at = base.clone().addScaledVector(dir, len * t);
      const a = j * GOLDEN;                                                                   // twigs wind around their bough
      const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(new THREE.Vector3().crossVectors(side, dir), Math.sin(a));
      const td = out.multiplyScalar(0.8).addScaledVector(dir, 0.35).addScaledVector(Y, 0.45).normalize();
      const tl = 0.32 + 0.75 * Math.sqrt(c / maxT);
      twigs.push({ at, td, q: new THREE.Quaternion().setFromUnitVectors(Y, td), len: tl, k, j, n: hs.length });
    });
  });

  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const tiny = (x) => Math.max(x, 1e-4);

  // p in 0..3: 0 bare ground · 1 the trunk · 2 the boughs · 3 the leaves
  function place(p) {
    const a = clamp01(p), b = clamp01(p - 1), c = clamp01(p - 2);
    for (let i = 0; i < tree.rings; i++) {
      const e = easeOut(clamp01(a * (tree.rings * 0.25 + 1) - i * 0.25));
      const r = ringR(i) * e;
      mRing.setMatrixAt(i, m4.compose(v.set(0, i * ringH, 0), q0, s.set(tiny(r), ringH * 0.8, tiny(r))));
    }
    boughs.forEach((g, k) => {
      const e = easeOut(clamp01(b * (nB * 0.3 + 1) - k * 0.3));
      mBough.setMatrixAt(k, m4.compose(g.base, g.q, s.set(tiny(g.rad * e), tiny(g.len * e), tiny(g.rad * e))));
    });
    twigs.forEach((t, i) => {
      const e = easeOut(clamp01(c * 2.2 - (t.k / nB) * 0.8 - (t.j / t.n) * 0.4));
      mTwig.setMatrixAt(i, m4.compose(t.at, t.q, s.set(tiny(0.028 * e), tiny(t.len * e), tiny(0.028 * e))));
      const l = 0.13 * easeOut(clamp01(e * 2 - 1));
      mLeaf.setMatrixAt(i, m4.compose(v.copy(t.at).addScaledVector(t.td, t.len * e + 0.1), t.q, s.set(tiny(l), tiny(l * 1.7), tiny(l * 0.45))));
    });
    for (const m of [mRing, mBough, mTwig, mLeaf]) m.instanceMatrix.needsUpdate = true;
  }

  function fit() {
    const w = figure.clientWidth || 600, h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dist = 15.5 * Math.max(1, 0.75 / camera.aspect);   // a narrow frame steps back
    camera.position.set(0, 6.2, dist); camera.lookAt(0, 3.5, 0);
    camera.updateProjectionMatrix();
  }

  let p = 0, target = 0, last = 0, raf = 0, current = '', angle = 0.5, dragging = false, px = 0;
  const DUR = 2.6;        // seconds per stop
  const SPIN = 0.12;      // radians per second, at rest
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    p = reduce ? target : target > p ? Math.min(p + dt / DUR, target) : Math.max(p - (dt / DUR) * 3, target);
    if (!reduce && !dragging) angle += SPIN * dt;
    turn.rotation.y = angle;
    place(p);
    renderer.render(scene, camera);
    raf = reduce && p === target && !dragging ? 0 : requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; frame(performance.now()); } }   // the first frame now: a hidden tab runs no rAF

  function show(which) {
    if (which === current || !STOPS.includes(which)) return;
    current = which;
    buttons.forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.stop === which)));
    caption.textContent = TEXT.cap[which](f);
    figure.setAttribute('aria-label', TEXT.alt[which](f));
    target = STOPS.indexOf(which) + 1;
    kick();
  }

  buttons.forEach((bt) => bt.addEventListener('click', () => show(bt.dataset.stop)));
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); kick(); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) { angle += (e.clientX - px) * 0.01; px = e.clientX; } });
  const drop = () => { dragging = false; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  const ro = new ResizeObserver(() => { fit(); place(p); renderer.render(scene, camera); });
  ro.observe(figure);
  fit(); place(0);
  show(STOPS.includes(stop) ? stop : 'leaves');

  return {
    show,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); Object.values(geo).forEach((g) => g.dispose()); },
  };
}
