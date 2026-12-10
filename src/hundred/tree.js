// tree.js — demo 5 of « One Question per Hundred » (movement 6 · The tree), lockilabs/locki-io#17.
// The grown tree of lockilabs/locki-io#15, its fourth way, ported from the lab: projects as boughs, an
// agent's reach into a project as a twig, the helper as the leaf; a leaning trunk laid down ring by ring,
// a root flare, knots, branch collars, boughs that wander and droop, bark with plates, cracks, moss and
// lichen, leaf cards with veins, spots, a dry edge, a bite. All painted in code and seeded: no asset,
// no randomness, and nothing added to the record — still one leaf per helper.
// Stop THE TRUNK: one ring per root-law commit. Stop THE BOUGHS: one per project, where the trunk stood
// when it was born. Stop THE LEAVES: one twig and one leaf per helper.
// Stop THE WEEK, the finish: the board becomes the sky of « The Realm in Motion » — the camera steps
// back, the projects appear as stars, and the eight days replay in two minutes: each commit a beam from
// a star to the tree's heart, the heart beating with the hour, the strip below the week's pulse.
// Data: scripts/build-hundred-tree.py and counts.json — counts and order only, no name, no message.
// The hour of a commit is measured; which star it leaves and which leaf it lights are dealt from the seed.

import * as THREE from 'three';
import tree from './tree.json';
import counts from './counts.json';
import { fmt, seeded } from './lang.js';

const C = { night: 0x120f2b, floor: 0x1d1a3d,
  star: 0xf2efff, beam: 0x7fe7ff, heart: 0xd9a441 };
const STOPS = ['trunk', 'boughs', 'leaves', 'week'];
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TH = 7.4;                // the trunk's height, in scene units
const REPLAY_SECONDS = 120;    // the whole week, in two minutes
const BEAM_SECONDS = 1.1;      // a commit's flight from its star to the heart

const week = counts.week, H = week.hours.length, nWeek = week.hours.reduce((a, b) => a + b, 0), maxHour = Math.max(...week.hours);
const nLeaves = tree.boughs.reduce((n, b) => n + b.twigs.length, 0);
const nCommits = tree.boughs.reduce((n, b) => n + b.twigs.reduce((x, t) => x + t[1], 0), 0);
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const dayShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dayAt = (d) => new Date(Date.parse(week.start + 'T00:00:00Z') + d * 86400000);

const TEXT = {
  trunk: (n) => `The trunk · ${n}`, boughs: (n) => `The boughs · ${n}`, leaves: (n) => `The leaves · ${n}`, week: (n) => `The week · ${n}`,
  cap: {
    trunk: (f) => `The trunk is laid down ring by ring, never stretched: ${f.num(tree.rings.length)} rings, one for each commit to the root law. A ring is wide when the realm was busy.`,
    boughs: (f) => `${f.num(tree.boughs.length)} boughs, one per project, the oldest lowest. A bough is as long as the work it carries.`,
    leaves: (f) => `${f.num(nLeaves)} leaves, one per helper an agent keeps in a project. A twig is as long as its helper's commits: ${f.num(nCommits)} in all.`,
    week: (f) => `The week, replayed in two minutes: ${f.num(nWeek)} commits, hour by hour. Each one travels from its project, a star, to the tree; the heart beats with the hour.`,
  },
  note: 'Bark, moss and leaves are painted in code. Nothing is added to the record: one leaf per helper, no name drawn. Drag to turn the tree.',
  cut: (n) => `${n} rings`,
  noteWeek: 'The hour of a commit is measured; which star it leaves and which leaf it lights are drawn, not recorded. Drag to turn the sky.',
  play: 'Play', pause: 'Pause', again: 'Play again', of: (f) => `commits of ${f.num(nWeek)}`,
  strip: "The week's pulse: commits per hour. Click, or use the arrow keys, to move in time.",
  alt: {
    trunk: (f) => `A leaning tree trunk in rough bark, wider at the foot; beside it a cut section showing its ${f.num(tree.rings.length)} rings.`,
    boughs: (f) => `The bark trunk with ${f.num(tree.boughs.length)} boughs around it, the lowest the longest-lived.`,
    leaves: (f) => `The tree complete: ${f.num(tree.boughs.length)} boughs carrying ${f.num(nLeaves)} twigs, each ending in one green leaf.`,
    week: (f) => `The tree at the centre of a night sky, ${week.stars.length} stars around it. Over eight days replayed in two minutes, ${f.num(nWeek)} points of light travel from the stars to a beating heart in the trunk.`,
  },
};

const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);

const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function makeBark() {
  const W = 512, H = 256;                          // x runs ALONG the limb, y AROUND it (a tube's own u and v)
  const vn = (x, y, px, py) => {                   // value noise, tileable with period px × py
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => rnd((((a % px) + px) % px) + (((b % py) + py) % py) * 57.3 + px * 13.1);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  };
  const hgt = new Float32Array(W * H), moss = new Float32Array(W * H), lich = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const n = vn(u * 4, v * 8, 4, 8) * 0.55 + vn(u * 8, v * 16, 8, 16) * 0.3 + vn(u * 32, v * 32, 32, 32) * 0.15;
    const ridge = Math.pow(Math.abs(Math.sin(Math.PI * (v * 7 + n * 1.5))), 0.55);        // seven plates around, wandering
    const crack = Math.max(0, vn(u * 10, v * 6, 10, 6) - 0.7) / 0.3;                        // short cross-cracks breaking the plates
    hgt[y * W + x] = Math.max(0, ridge * 0.62 + n * 0.38 - crack * 0.3);
    moss[y * W + x] = Math.max(0, vn(u * 3, v * 3, 3, 3) - 0.55) / 0.45;                     // moss in broad patches
    lich[y * W + x] = Math.max(0, vn(u * 14 + 3, v * 14, 14, 14) - 0.8) / 0.2;               // lichen in small pale spots
  }
  const mk = (fill) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); fill(im.data); g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const dark = [38, 30, 24], lite = [150, 128, 104], green = [74, 104, 52], pale = [176, 182, 160];
  const map = mk((d) => { for (let i = 0; i < W * H; i++) {
    const h = hgt[i], m = moss[i] * h * 0.75, l = lich[i] * 0.6;
    for (let k = 0; k < 3; k++) { let c = dark[k] + (lite[k] - dark[k]) * h; c += (green[k] - c) * m; c += (pale[k] - c) * l; d[i * 4 + k] = c; }
    d[i * 4 + 3] = 255; } });
  map.colorSpace = THREE.SRGBColorSpace;
  const at = (x, y) => hgt[(((y % H) + H) % H) * W + (((x % W) + W) % W)];
  const normalMap = mk((d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * 3.2, dy = (at(x, y - 1) - at(x, y + 1)) * 3.2, il = 1 / Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    d[i] = (dx * il * 0.5 + 0.5) * 255; d[i + 1] = (dy * il * 0.5 + 0.5) * 255; d[i + 2] = (il * 0.5 + 0.5) * 255; d[i + 3] = 255; } });
  const roughnessMap = mk((d) => { for (let i = 0; i < W * H; i++) { const r = (0.72 + 0.28 * (1 - hgt[i]) - moss[i] * 0.1) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = r; d[i * 4 + 3] = 255; } });
  return { map, normalMap, roughnessMap };
}

// one continuous limb along a curve: tapered by radAt(t), lumpy, with knots; u along (scaled so the bark keeps its grain), v around
function limb(curve, segs, rs, radAt, seed, knots = 0) {
  const fr = curve.computeFrenetFrames(segs, false), pos = [], uv = [], idx = [], P = new THREE.Vector3();
  const len = curve.getLength(), r0 = Math.max(0.02, radAt(0.3)), ks = Array.from({ length: knots }, (_, k) => ({ t: 0.18 + 0.6 * rnd(seed + k * 9.1), a: rnd(seed + k * 4.7) * Math.PI * 2 }));
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = radAt(t), N = fr.normals[i], B = fr.binormals[i]; curve.getPointAt(t, P);
    for (let j = 0; j <= rs; j++) {
      const a = (j % rs) / rs * Math.PI * 2;
      let w = 1 + 0.11 * Math.sin(a * 2 + seed) + 0.06 * Math.sin(a * 5 + t * 9 + seed * 2.3) + 0.05 * Math.sin(t * 23 + seed * 1.7);
      ks.forEach((k) => { let da = Math.abs(a - k.a); da = Math.min(da, Math.PI * 2 - da); w += 0.26 * Math.exp(-(((t - k.t) / 0.07) ** 2)) * Math.exp(-((da / 0.8) ** 2)); });
      const c = Math.cos(a) * r * w, s = Math.sin(a) * r * w;
      pos.push(P.x + c * N.x + s * B.x, P.y + c * N.y + s * B.y, P.z + c * N.z + s * B.z);
      uv.push(t * len / (4 * Math.PI * r0), j / rs);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// a leaf card: the outline is in the texture's alpha, the card is folded on its midrib and curled; blemishes are seeded
function makeLeafTex(seed) {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const path = () => { g.beginPath(); g.moveTo(W / 2, H - 4); g.bezierCurveTo(W * (0.98 + 0.08 * rnd(seed)), H * 0.72, W * 0.9, H * 0.22, W / 2, 4); g.bezierCurveTo(W * 0.1, H * 0.22, W * (0.02 - 0.08 * rnd(seed + 1)), H * 0.72, W / 2, H - 4); g.closePath(); };
  path(); const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#2f7a3c'); gr.addColorStop(0.6, '#4fae5c'); gr.addColorStop(1, '#8fd98a'); g.fillStyle = gr; g.fill();
  g.save(); path(); g.clip();
  g.strokeStyle = 'rgba(214,244,190,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, 6); g.stroke();
  g.lineWidth = 1.3; g.strokeStyle = 'rgba(214,244,190,.45)';
  for (let k = 1; k < 8; k++) { const y = H - k * H / 8.5; [-1, 1].forEach((sd) => { g.beginPath(); g.moveTo(W / 2, y); g.quadraticCurveTo(W / 2 + sd * W * 0.25, y - 14, W / 2 + sd * W * 0.5, y - 38); g.stroke(); }); }
  for (let k = 0; k < 7; k++) {                    // blemishes: brown spots, one dry edge
    const x = W * (0.18 + 0.64 * rnd(seed + k * 3.1)), y = H * (0.12 + 0.76 * rnd(seed + k * 5.3)), r = 2 + 7 * rnd(seed + k * 7.7);
    g.fillStyle = `rgba(${96 + 40 * rnd(seed + k)},${78 + 20 * rnd(seed + k * 2)},38,${0.25 + 0.35 * rnd(seed + k * 11)})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const ed = g.createRadialGradient(W * (rnd(seed + 20) > 0.5 ? 0.95 : 0.05), H * (0.2 + 0.5 * rnd(seed + 21)), 2, W / 2, H / 2, W * 0.75); ed.addColorStop(0, 'rgba(150,128,52,.55)'); ed.addColorStop(0.5, 'rgba(150,128,52,0)'); g.fillStyle = ed; g.fillRect(0, 0, W, H);
  g.restore();
  if (rnd(seed + 30) > 0.45) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(W * (rnd(seed + 31) > 0.5 ? 0.86 : 0.14), H * (0.3 + 0.4 * rnd(seed + 32)), 9 + 9 * rnd(seed + 33), 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over'; }   // a bite out of the edge
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function makeLeafGeo() {
  const g = new THREE.PlaneGeometry(0.46, 0.92, 6, 8); g.translate(0, 0.46, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * 0.42 - 0.16 * Math.sin(Math.PI * y / 0.92) + 0.09 * (y / 0.92) ** 2); }   // folded on the midrib, arched, tip curled
  g.computeVertexNormals(); return g;
}


export function mountTree(root, { stop = 'week', still = false } = {}) {
  const f = fmt();
  const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  root.classList.add('demo', 'demo-tree');
  root.innerHTML = `
    <div class="demo-controls" role="group">
      <button type="button" data-stop="trunk">${TEXT.trunk(f.num(tree.rings.length))}</button>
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2e241b, 1.1));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2); sun.position.set(-5, 9, 7); scene.add(sun);   // the key light from the top-left
  const turn = new THREE.Group(); scene.add(turn);
  const geo = { floor: new THREE.CircleGeometry(4.4, 48), ball: new THREE.SphereGeometry(1, 16, 12) };
  const floorMat = new THREE.MeshBasicMaterial({ color: C.floor, transparent: true, toneMapped: false });
  const floor = new THREE.Mesh(geo.floor, floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; turn.add(floor);

  // ── the grown tree, the fourth way of lockilabs/locki-io#15: bark, limbs and leaves painted in code, no asset ──
  const bark = makeBark();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: bark.map, normalMap: bark.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: bark.roughnessMap, roughness: 1, metalness: 0 });
  const leafTex = [11, 23, 37, 51].map(makeLeafTex), tints = [0xffffff, 0xe6ffd2, 0xd2ecb8, 0xf4f0c0];
  const leafMats = leafTex.flatMap((map, a) => tints.map((color, b) => new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, emissive: 0x2c6a2c, emissiveMap: map, emissiveIntensity: 0.22 + 0.05 * ((a + b) % 3) })));   // the emissive stands in for light through the blade
  const leafGeo = makeLeafGeo();

  // the trunk leans a little; its body is laid down ring by ring (below)
  const lean = (y) => new THREE.Vector3(0.2 * Math.sin(y * 0.5 + 0.6) * (y / TH) + 0.03 * Math.sin(y * 1.6), y, 0.14 * Math.sin(y * 0.42 + 2.1) * (y / TH));
  const nB = tree.boughs.length, NR = tree.rings.length;
  const sumOf = (b) => b.twigs.reduce((x, t) => x + t[1], 0);
  const maxP = Math.max(...tree.boughs.map(sumOf)), maxH = Math.max(...tree.boughs.flatMap((b) => b.twigs.map((t) => t[1]))), maxN = Math.max(...tree.boughs.map((b) => b.twigs.length));
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  let leafN = 0;
  const twigs = [];   // every helper, in order: its group, its leaf, its size, and how lit it is this week
  const boughs = tree.boughs.map((b, k) => {
    const fr = nB > 1 ? k / (nB - 1) : 0, az = k * GOLDEN + 0.4, sd = k * 17.3 + 1, n = b.twigs.length;
    const dir = new THREE.Vector3(Math.cos(az), 0.3 + 0.6 * fr, Math.sin(az)).normalize();   // low boughs reach out, high boughs reach up
    const L = 2.4 + 3.0 * Math.sqrt(sumOf(b) / maxP) * (1 - 0.25 * fr), rad = (0.07 + 0.09 * Math.sqrt(n / maxN)) * (1 - 0.35 * fr);
    const pts = Array.from({ length: 6 }, (_, q) => { const u = q / 5;                      // it wanders, rises, then its own weight bends it
      return new THREE.Vector3(L * u, 0.55 * Math.sin(Math.PI * u * 0.85) - (1 - fr) * 0.5 * u * u * (L / 5) + (q ? (rnd(sd + q) - 0.5) * 0.3 : 0), q ? (rnd(sd + q * 3.7) - 0.5) * 0.42 : 0); });
    const curve = new THREE.CatmullRomCurve3(pts);
    const grp = new THREE.Group(); grp.quaternion.setFromUnitVectors(X, dir); turn.add(grp);
    grp.add(new THREE.Mesh(limb(curve, 30, 10, (t) => (rad * (1 - 0.86 * t) + rad * 0.3 * Math.exp(-t * 14)) * Math.min(1, 0.2 + t / 0.05), sd, 1 + (n > 4 ? 1 : 0)), barkMat));   // the swelling at t = 0 is the branch collar
    const inv = grp.quaternion.clone().invert();
    b.twigs.forEach(([agent, commits], j) => {
      const at = curve.getPointAt(0.26 + 0.72 * (j + 1) / (n + 0.5)), ts = sd + j * 5.9;
      const a = agent * GOLDEN, w = agent < 0 ? Y.clone() : new THREE.Vector3(Math.cos(a), 0.55, Math.sin(a)).addScaledVector(dir, 0.3).normalize();   // an agent keeps one compass angle on every bough
      const g = new THREE.Group(); g.position.copy(at); g.quaternion.copy(inv).multiply(new THREE.Quaternion().setFromUnitVectors(Y, w)); grp.add(g);
      const len = 0.45 + 0.85 * Math.sqrt(commits / maxH), r = 0.032, bx = (rnd(ts) - 0.5) * 0.4 * len, bz = (rnd(ts + 1) - 0.5) * 0.4 * len;
      const tc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(bx, len * 0.55, bz), new THREE.Vector3(bx * 0.6, len, bz * 0.6));
      g.add(new THREE.Mesh(limb(tc, 8, 6, (t) => r * (1 - 0.7 * t), ts), barkMat));
      const leaf = new THREE.Mesh(leafGeo, leafMats[leafN++ % leafMats.length]); leaf.position.copy(tc.getPoint(1));
      leaf.quaternion.setFromUnitVectors(Y, tc.getTangent(1).normalize()); leaf.rotateY(rnd(ts + 2) * Math.PI * 2); leaf.rotateX(0.35 + 0.7 * rnd(ts + 3)); g.add(leaf);   // each hangs its own way
      twigs.push({ g, leaf, size: 0.8 + 0.5 * Math.sqrt(commits / maxH) + 0.2 * (rnd(ts + 4) - 0.5), k, j, n, lit: 0 });
    });
    return { grp, rad };
  });

  // ring growth: the trunk is laid down, never stretched. One ring = one root-law commit. A ring covers the whole trunk
  // standing when it is laid, so the base carries every ring and the tip only the last: the taper is the record. The girth
  // at the base follows the pipe rule (a trunk's section = the sum of the sections it feeds), read from the boughs.
  const tipAt = (j) => TH * Math.max(0.12, j / NR), RT = 0.03;
  const Rb = 1.15 * Math.sqrt(boughs.reduce((q, o) => q + o.rad * o.rad, 0)), ringW = tree.rings.map((x) => x * Rb);
  const radius = (y, n) => { let r = RT; for (let j = 0; j < n; j++) { const hi = tipAt(j + 1); r += ringW[j] * Math.min(1, Math.max(0, (hi - y) / Math.max(0.3, hi - tipAt(j)))); } return r; };
  const SEG = 56, RS = 20, tpos = new THREE.Float32BufferAttribute(new Float32Array((SEG + 1) * (RS + 1) * 3), 3), tuv = new THREE.Float32BufferAttribute(new Float32Array((SEG + 1) * (RS + 1) * 2), 2), tidx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RS; j++) { const a = i * (RS + 1) + j, b = a + RS + 1; tidx.push(a, b, a + 1, b, b + 1, a + 1); }
  const tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', tpos); tgeo.setAttribute('uv', tuv); tgeo.setIndex(tidx);
  const trunk = new THREE.Mesh(tgeo, barkMat); trunk.frustumCulled = false; turn.add(trunk);
  const knots = [1.7, 3.1, 4.6].map((y, k) => ({ y, a: rnd(k * 4.7 + 2) * Math.PI * 2 }));   // where a limb was lost: fixed heights, they do not travel
  let laid = -1, tipY = 0;
  function growTrunk(n) {
    if (n === laid) return; laid = n;
    trunk.visible = n > 0; tipY = n > 0 ? tipAt(n) : 0;
    const r0 = radius(0, n);
    for (let i = 0; i <= SEG; i++) {
      const y = tipY * i / SEG, c = lean(y), r = radius(y, n) + 0.6 * r0 * Math.exp(-y * 2.6);   // the root flare
      for (let j = 0; j <= RS; j++) {
        const a = (j % RS) / RS * Math.PI * 2;
        let w = 1 + 0.09 * Math.sin(a * 2 + 3.3) + 0.05 * Math.sin(a * 5 + y * 1.3) + 0.035 * Math.sin(y * 3.1);
        knots.forEach((kn) => { let da = Math.abs(a - kn.a); da = Math.min(da, Math.PI * 2 - da); w += 0.3 * Math.exp(-(((y - kn.y) / 0.22) ** 2)) * Math.exp(-((da / 0.8) ** 2)); });
        const q = i * (RS + 1) + j; tpos.setXYZ(q, c.x + Math.cos(a) * r * w, y, c.z + Math.sin(a) * r * w); tuv.setXY(q, y / 1.9, 2 * j / RS);   // the bark keeps its grain as the trunk rises
      }
    }
    tpos.needsUpdate = true; tuv.needsUpdate = true; tgeo.computeVertexNormals();
    circ.forEach((c, j) => { c.style.display = j < n ? '' : 'none'; }); cutCap.textContent = TEXT.cut(n);
  }
  // a bough stays at the height the tip had reached when its project was born (a branch does not ride up a trunk)
  const yRaw = []; tree.boughs.forEach((b, k) => yRaw.push(Math.max(1.2, 0.9 * tipAt(b.at), k ? yRaw[k - 1] + 0.5 : 0)));
  const cap = TH * 0.9, yk = yRaw.map((y) => (yRaw[nB - 1] > cap ? yRaw[0] + (y - yRaw[0]) * (cap - yRaw[0]) / (yRaw[nB - 1] - yRaw[0]) : y));
  // the cut: the rings as a section, so the count can be read
  const NS = 'http://www.w3.org/2000/svg', cut = document.createElementNS(NS, 'svg'); cut.setAttribute('viewBox', '-52 -52 104 104'); cut.setAttribute('class', 'tree-cut'); cut.setAttribute('aria-hidden', 'true'); figure.appendChild(cut);
  let acc = RT; const circ = ringW.map((w, j) => { acc += w; const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', (acc / (Rb + RT) * 48).toFixed(2)); c.setAttribute('fill', j % 2 ? '#c9a878' : '#b38d5e'); c.setAttribute('stroke', '#4a3826'); c.setAttribute('stroke-width', '0.5'); return c; });
  circ.slice().reverse().forEach((c) => cut.appendChild(c));
  const cutCap = document.createElement('div'); cutCap.className = 'tree-cutcap'; cutCap.setAttribute('aria-hidden', 'true'); figure.appendChild(cutCap);

  // ── the sky of the week: far stars, the projects as a constellation, the heart, the beams ──
  const rand = seeded(counts.seed + 5);
  const far = [];
  for (let i = 0; i < 700; i++) { const z = 2 * rand() - 1, a = 6.283 * rand(), r = Math.sqrt(1 - z * z), d = 90 + 120 * rand(); far.push(r * Math.cos(a) * d, z * d, r * Math.sin(a) * d); }
  const farGeo = new THREE.BufferGeometry(); farGeo.setAttribute('position', new THREE.Float32BufferAttribute(far, 3));
  const farMat = new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, color: 0x8890c0, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(farGeo, farMat));
  const HEART = lean(2.3);
  const heart = new THREE.Mesh(geo.ball, new THREE.MeshBasicMaterial({ color: C.heart, depthTest: false, transparent: true, toneMapped: false })); heart.position.copy(HEART); heart.renderOrder = 3; turn.add(heart);
  const halo = new THREE.Mesh(geo.ball, new THREE.MeshBasicMaterial({ color: C.heart, depthTest: false, transparent: true, opacity: 0.22, toneMapped: false })); halo.position.copy(HEART); halo.renderOrder = 2; turn.add(halo);
  const starMat = new THREE.MeshBasicMaterial({ color: C.star, transparent: true, toneMapped: false });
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
  const beamMat = new THREE.MeshBasicMaterial({ color: C.beam, transparent: true, toneMapped: false });
  const pool = [], beams = [];

  // p in 0..4: 0 bare ground · 1 the trunk · 2 the boughs · 3 the leaves · 4 the sky of the week
  function place(p) {
    const a = clamp01(p), b = clamp01(p - 1), c = clamp01(p - 2);
    growTrunk(Math.round(NR * a));
    boughs.forEach((o, k) => {
      const e = easeOut(clamp01(b * (nB * 0.3 + 1) - k * 0.3));
      const y = Math.min(yk[k], tipY * 0.94), at = lean(y);
      o.grp.visible = e > 0; o.grp.position.set(at.x, y, at.z); o.grp.scale.setScalar(Math.max(e, 1e-4));
    });
    twigs.forEach((t) => {
      const e = easeOut(clamp01(c * 2.2 - (t.k / nB) * 0.8 - (t.j / t.n) * 0.4));
      t.g.visible = e > 0; t.g.scale.setScalar(Math.max(e, 1e-4));
      t.leaf.scale.setScalar(t.size * (1 + 0.7 * t.lit));                                       // a leaf swells when a commit lights it
    });
  }

  const tiny = (x) => Math.max(x, 1e-4);
  // z in 0..1: the transformation from the board to the sky
  let aspect = 1;
  function sky(z, beat, act) {
    const e = smooth(z);
    const dist = (19.5 + 7 * e) * Math.max(1, 0.75 / aspect);   // a narrow frame steps back
    camera.position.set(0, 6.6 + 1.3 * e, dist); camera.lookAt(0, 4.3, 0);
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
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); Object.values(geo).forEach((g) => g.dispose()); farGeo.dispose(); tgeo.dispose(); leafGeo.dispose(); },
  };
}
