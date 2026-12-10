// tree.js — demo 5 of « One Question per Hundred » (movement 6 · The tree), lockilabs/locki-io#17.
// A FIRST VERSION, in the pieces of the other four boards; the tree of lockilabs/locki-io#15
// (bark, leaves, the ruled way) replaces it when that issue is ruled.
// Stop THE TRUNK: one ring per root-law commit, laid from the foot up. Stop THE BOUGHS: one per
// project, the oldest lowest, its length from its commits. Stop THE LEAVES: one twig and one leaf
// per helper, the twig's length from that helper's commits.
// Stop THE WEEK, the finish: the board becomes the sky of « The Realm in Motion » — the camera
// steps back, the projects appear as stars, and the eight days replay in two minutes: each commit
// a beam from a star to the tree's heart, the heart beating with the hour, the strip below the
// week's pulse (click it, or use the arrow keys, to move in time).
// Counts only (scripts/build-hundred-tree.py, counts.json): no name, no message. The hour of a
// commit is measured; which star it leaves and which leaf it lights are drawn from the seed.

import * as THREE from 'three';
import tree from './tree.json';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = { night: 0x120f2b, ringA: 0x7c86a6, ringB: 0x5d6680, bough: 0x8f98b5, twig: 0x8f98b5, leaf: 0xe8e2d0, floor: 0x1d1a3d,
  star: 0xf2efff, beam: 0x7fe7ff, heart: 0xd9a441 };
const STOPS = ['trunk', 'boughs', 'leaves', 'week'];
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TH = 7;                  // the trunk's height, in scene units
const REPLAY_SECONDS = 120;    // the whole week, in two minutes
const BEAM_SECONDS = 1.1;      // a commit's flight from its star to the heart

const week = counts.week, H = week.hours.length, nWeek = week.hours.reduce((a, b) => a + b, 0), maxHour = Math.max(...week.hours);
const nLeaves = tree.boughs.reduce((n, b) => n + b.length, 0);
const nCommits = tree.boughs.reduce((n, b) => n + b.reduce((x, y) => x + y, 0), 0);
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const dayShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dayAt = (d) => new Date(Date.parse(week.start + 'T00:00:00Z') + d * 86400000);

const TEXT = {
  trunk: (n) => `The trunk · ${n}`, boughs: (n) => `The boughs · ${n}`, leaves: (n) => `The leaves · ${n}`, week: (n) => `The week · ${n}`,
  cap: {
    trunk: (f) => `The trunk is laid ring by ring: ${f.num(tree.rings)} rings, one for each commit to the root law.`,
    boughs: (f) => `${f.num(tree.boughs.length)} boughs, one per project, the oldest lowest. A bough is as long as the work it carries.`,
    leaves: (f) => `${f.num(nLeaves)} leaves, one per helper an agent keeps in a project. A twig is as long as its helper's commits: ${f.num(nCommits)} in all.`,
    week: (f) => `The week, replayed in two minutes: ${f.num(nWeek)} commits, hour by hour. Each one travels from its project, a star, to the tree; the heart beats with the hour.`,
  },
  note: 'Counts only: no name is drawn. A first version; the grown tree follows. Drag to turn the tree.',
  noteWeek: 'The hour of a commit is measured; which star it leaves and which leaf it lights are drawn, not recorded. Drag to turn the sky.',
  play: 'Play', pause: 'Pause', again: 'Play again', of: (f) => `commits of ${f.num(nWeek)}`,
  strip: "The week's pulse: commits per hour. Click, or use the arrow keys, to move in time.",
  alt: {
    trunk: (f) => `A tree trunk built of ${f.num(tree.rings)} stacked rings, wider at the foot.`,
    boughs: (f) => `The ringed trunk with ${f.num(tree.boughs.length)} boughs around it, the lowest the longest-lived.`,
    leaves: (f) => `The tree complete: ${f.num(tree.boughs.length)} boughs carrying ${f.num(nLeaves)} twigs, each ending in a pale leaf.`,
    week: (f) => `The tree at the centre of a night sky, ${week.stars.length} stars around it. Over eight days replayed in two minutes, ${f.num(nWeek)} points of light travel from the stars to a beating heart in the trunk.`,
  },
};

const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);

export function mountTree(root, { stop = 'week', still = false } = {}) {
  const f = fmt();
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-tree');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="trunk">${TEXT.trunk(f.num(tree.rings))}</button>
      <button type="button" data-stop="boughs">${TEXT.boughs(tree.boughs.length)}</button>
      <button type="button" data-stop="leaves">${TEXT.leaves(nLeaves)}</button>
      <button type="button" data-stop="week">${TEXT.week(f.num(nWeek))}</button>
    </div>
    <div class="demo-figure" role="img"><canvas></canvas>
      <div class="week-now" aria-hidden="true"><b></b><span></span></div>
      <div class="week-tally" aria-hidden="true"><b>0</b><span>${TEXT.of(f)}</span></div>
    </div>
    <div class="week-bar">
      <button type="button" class="week-play">${TEXT.play}</button>
      <div class="week-strip" tabindex="0" role="slider" aria-label="${TEXT.strip}" aria-valuemin="0" aria-valuemax="${H}" aria-valuenow="0"><svg></svg></div>
    </div>
    <p class="demo-caption" aria-live="polite"></p>
    <p class="demo-note"></p>`;
  const figure = root.querySelector('.demo-figure');
  const canvas = root.querySelector('canvas');
  const caption = root.querySelector('.demo-caption'), note = root.querySelector('.demo-note');
  const buttons = [...root.querySelectorAll('[data-stop]')];
  const nowDay = root.querySelector('.week-now b'), nowHour = root.querySelector('.week-now span'), tally = root.querySelector('.week-tally b');
  const playBtn = root.querySelector('.week-play'), strip = root.querySelector('.week-strip'), svg = strip.querySelector('svg');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });   // ?still keeps the frame readable
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(C.night, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x2a2550, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-4, 9, 6); scene.add(sun);   // the key light from the top-left
  const turn = new THREE.Group(); scene.add(turn);

  // unit pieces: a cylinder standing on its base, so a piece grows from where it is attached
  const unit = (top) => new THREE.CylinderGeometry(top, 1, 1, 14).translate(0, 0.5, 0);
  const geo = { ring: unit(1), bough: unit(0.35), twig: unit(0.5), leaf: new THREE.OctahedronGeometry(1, 0), floor: new THREE.CircleGeometry(4.4, 48), ball: new THREE.SphereGeometry(1, 16, 12) };
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const nB = tree.boughs.length;
  const mRing = new THREE.InstancedMesh(geo.ring, lam(0xffffff), tree.rings);
  const mBough = new THREE.InstancedMesh(geo.bough, lam(C.bough), nB);
  const mTwig = new THREE.InstancedMesh(geo.twig, lam(C.twig), nLeaves);
  const mLeaf = new THREE.InstancedMesh(geo.leaf, lam(C.leaf), nLeaves);
  const floorMat = new THREE.MeshBasicMaterial({ color: C.floor, transparent: true });
  const floor = new THREE.Mesh(geo.floor, floorMat);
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
      twigs.push({ at, td, q: new THREE.Quaternion().setFromUnitVectors(Y, td), len: tl, k, j, n: hs.length, lit: 0 });
    });
  });

  // ── the sky of the week: far stars, the projects as a constellation, the heart, the beams ──
  const rand = seeded(counts.seed + 5);
  const far = [];
  for (let i = 0; i < 700; i++) { const z = 2 * rand() - 1, a = 6.283 * rand(), r = Math.sqrt(1 - z * z), d = 90 + 120 * rand(); far.push(r * Math.cos(a) * d, z * d, r * Math.sin(a) * d); }
  const farGeo = new THREE.BufferGeometry(); farGeo.setAttribute('position', new THREE.Float32BufferAttribute(far, 3));
  const farMat = new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, color: 0x8890c0, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(farGeo, farMat));
  const HEART = new THREE.Vector3(0, 2.3, 0);
  const heart = new THREE.Mesh(geo.ball, new THREE.MeshBasicMaterial({ color: C.heart, depthTest: false, transparent: true })); heart.position.copy(HEART); heart.renderOrder = 3; turn.add(heart);
  const halo = new THREE.Mesh(geo.ball, new THREE.MeshBasicMaterial({ color: C.heart, depthTest: false, transparent: true, opacity: 0.22 })); halo.position.copy(HEART); halo.renderOrder = 2; turn.add(halo);
  const starMat = new THREE.MeshBasicMaterial({ color: C.star, transparent: true });
  const stars = week.stars.map((n, i) => {
    const a = (i / week.stars.length) * 6.283 + 0.4, r = 7.2 + ((i * 11) % 7) * 0.45, y = 0.8 + ((i * 5) % 13) * 0.5;
    const m = new THREE.Mesh(geo.ball, starMat); m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); turn.add(m);
    return { m, base: 0.06 + 0.035 * Math.cbrt(n), flash: 0 };
  });
  // every commit of the week: its hour is measured; its minute, its star and its leaf are dealt from the seed
  const totalStars = week.stars.reduce((a, b) => a + b, 0);
  const events = [];
  week.hours.forEach((n, h) => { for (let i = 0; i < n; i++) {
    let pick = rand() * totalStars, s = 0; while (s < week.stars.length - 1 && pick >= week.stars[s]) { pick -= week.stars[s]; s++; }
    events.push({ t: h + (i + rand()) / n, star: s, leaf: Math.floor(rand() * nLeaves) });
  } });
  events.sort((a, b) => a.t - b.t);
  const beamMat = new THREE.MeshBasicMaterial({ color: C.beam, transparent: true });
  const pool = [], beams = [];

  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const tiny = (x) => Math.max(x, 1e-4);

  // p in 0..4: 0 bare ground · 1 the trunk · 2 the boughs · 3 the leaves · 4 the sky of the week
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
      const l = 0.13 * easeOut(clamp01(e * 2 - 1)) * (1 + 1.1 * t.lit);                        // a leaf swells when a commit lights it
      mLeaf.setMatrixAt(i, m4.compose(v.copy(t.at).addScaledVector(t.td, t.len * e + 0.1), t.q, s.set(tiny(l), tiny(l * 1.7), tiny(l * 0.45))));
    });
    for (const m of [mRing, mBough, mTwig, mLeaf]) m.instanceMatrix.needsUpdate = true;
  }

  // z in 0..1: the transformation from the board to the sky
  let aspect = 1;
  function sky(z, beat, act) {
    const e = smooth(z);
    const dist = (15.5 + 8 * e) * Math.max(1, 0.75 / aspect);   // a narrow frame steps back
    camera.position.set(0, 6.2 + 1.3 * e, dist); camera.lookAt(0, 3.5, 0);
    floorMat.opacity = 1 - e; floor.visible = e < 1;
    farMat.opacity = 0.7 * e;
    starMat.opacity = e;
    stars.forEach((st) => { st.m.scale.setScalar(tiny(st.base * e * (1 + 0.9 * st.flash))); });
    const hs = e * (0.2 + (0.05 + 0.09 * Math.min(1, act / 30)) * beat);
    heart.scale.setScalar(tiny(hs)); halo.scale.setScalar(tiny(hs * (1.9 + 0.8 * beat) + e * act * 0.004));
    heart.visible = halo.visible = e > 0;
  }

  function fit() {
    const w = figure.clientWidth || 600, h = figure.clientHeight || 360;
    renderer.setSize(w, h, false);
    aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix();
  }

  // ── the week's clock ──
  let t = 0, playing = false, emitted = 0, act = 0, phase = 0;
  function readout() {
    const d = Math.min(7, Math.floor(t / 24)), hh = t >= H ? 24 : Math.floor(t % 24);
    nowDay.textContent = dayFmt.format(dayAt(d)); nowHour.textContent = `${String(hh).padStart(2, '0')}:00 UTC`;
    tally.textContent = f.num(emitted); strip.setAttribute('aria-valuenow', String(Math.round(t)));
  }
  function drawStrip() {
    const W = svg.clientWidth || 600, Hh = svg.clientHeight || 56, bw = W / H; let out = '';
    for (let d = 0; d < 8; d++) { const x = d * 24 * bw; out += `<line x1="${x}" x2="${x}" y1="0" y2="${Hh}" stroke="#2c2a55"/>`; if (W > 420) out += `<text x="${x + 4}" y="12" fill="#a29fb8" font-size="11">${dayShort.format(dayAt(d))}</text>`; }
    week.hours.forEach((n, i) => { if (!n) return; const hgt = (n / maxHour) * (Hh - 18); out += `<rect x="${i * bw}" y="${Hh - hgt}" width="${Math.max(1, bw - 0.6)}" height="${hgt}" fill="${i < t ? '#7fe7ff' : '#3d4462'}"/>`; });
    out += `<line x1="${t * bw}" x2="${t * bw}" y1="0" y2="${Hh}" stroke="#d9a441" stroke-width="2"/>`;
    svg.innerHTML = out;
  }
  function seek(nt) {
    t = Math.max(0, Math.min(H, nt));
    emitted = events.findIndex((ev) => ev.t > t); if (emitted < 0) emitted = events.length;
    beams.forEach((bm) => { turn.remove(bm.m); pool.push(bm.m); }); beams.length = 0;
    twigs.forEach((tw) => { tw.lit = 0; });
    readout(); drawStrip(); kick();
  }
  function setPlaying(on) {
    if (on && t >= H) seek(0);
    playing = on; playBtn.textContent = on ? TEXT.pause : t >= H ? TEXT.again : TEXT.play;
    kick();
  }
  function fire(ev) {
    const m = pool.pop() || new THREE.Mesh(geo.ball, beamMat); m.scale.setScalar(0.09); turn.add(m);
    beams.push({ m, from: stars[ev.star].m.position, k: 0, leaf: ev.leaf }); stars[ev.star].flash = 1;
  }

  let p = 0, target = 0, last = 0, raf = 0, current = '', angle = 0.5, dragging = false, px = 0, stripTick = 0;
  const DUR = 2.6;        // seconds per stop
  const SPIN = 0.12;      // radians per second, at rest
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    p = reduce ? target : target > p ? Math.min(p + dt / DUR, target) : Math.max(p - (dt / DUR) * 3, target);
    const z = clamp01(p - 3);
    if (!reduce && !dragging) angle += SPIN * (1 - 0.6 * z) * dt;
    turn.rotation.y = angle;

    if (playing && z >= 1) {
      t = Math.min(H, t + dt * (H / REPLAY_SECONDS));
      while (emitted < events.length && events[emitted].t <= t) { fire(events[emitted]); emitted++; }
      if (t >= H) setPlaying(false);
      readout();
      if (now - stripTick > 120) { stripTick = now; drawStrip(); }
    }
    // the heartbeat: the last three hours set its rate and its strength
    let a3 = 0; for (let k = Math.max(0, Math.floor(t) - 2); k <= Math.min(H - 1, Math.floor(t)); k++) a3 += week.hours[k];
    act += (a3 - act) * Math.min(1, dt * 2);
    phase += dt * (0.7 + Math.min(2.3, act * 0.06));
    const beat = reduce ? 0.5 : Math.max(0, Math.sin(phase * 6.283)) ** 12;
    for (let i = beams.length - 1; i >= 0; i--) {
      const bm = beams[i]; bm.k += dt / BEAM_SECONDS; const k = Math.min(1, bm.k);
      bm.m.position.lerpVectors(bm.from, HEART, smooth(k));
      if (k >= 1) { twigs[bm.leaf].lit = 1; turn.remove(bm.m); pool.push(bm.m); beams.splice(i, 1); }
    }
    twigs.forEach((tw) => { tw.lit = Math.max(0, tw.lit - dt * 0.9); });
    stars.forEach((st) => { st.flash = Math.max(0, st.flash - dt * 1.2); });

    place(p); sky(z, beat, act);
    renderer.render(scene, camera);
    const idle = reduce && p === target && !dragging && !playing && !beams.length;
    raf = idle ? 0 : requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; frame(performance.now()); } }   // the first frame now: a hidden tab runs no rAF

  function show(which) {
    if (which === current || !STOPS.includes(which)) return;
    current = which;
    root.dataset.stop = which;
    buttons.forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.stop === which)));
    caption.textContent = TEXT.cap[which](f);
    note.textContent = which === 'week' ? TEXT.noteWeek : TEXT.note;
    figure.setAttribute('aria-label', TEXT.alt[which](f));
    target = STOPS.indexOf(which) + 1;
    if (which === 'week') { if (reduce) { playing = false; seek(H); playBtn.textContent = TEXT.again; } else { seek(0); setPlaying(true); } drawStrip(); }
    else if (playing) setPlaying(false);
    kick();
  }

  buttons.forEach((bt) => bt.addEventListener('click', () => show(bt.dataset.stop)));
  playBtn.addEventListener('click', () => setPlaying(!playing));
  strip.addEventListener('click', (e) => { const r = svg.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * H); });
  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { seek(t + (e.shiftKey ? 24 : 1)); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { seek(t - (e.shiftKey ? 24 : 1)); e.preventDefault(); }
    if (e.key === ' ') { setPlaying(!playing); e.preventDefault(); }
  });
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); kick(); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) { angle += (e.clientX - px) * 0.01; px = e.clientX; } });
  const drop = () => { dragging = false; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  const ro = new ResizeObserver(() => { fit(); drawStrip(); place(p); sky(clamp01(p - 3), 0.5, act); renderer.render(scene, camera); });
  ro.observe(figure);
  fit(); place(0); readout();
  show(STOPS.includes(stop) ? stop : 'week');

  return {
    show, seek,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); Object.values(geo).forEach((g) => g.dispose()); farGeo.dispose(); },
  };
}
