import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- 基本設定 ---------- */
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8d7560');
scene.fog = new THREE.Fog('#8d7560', 11, 26);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
camera.position.set(0.85, 5.55, 5.75);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.28, 0.12);
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 13;
controls.maxPolarAngle = 1.48;

/* ---------- 乱数・ノイズ・補助関数 ---------- */
let seed = 20240222;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash3 = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const row = (b, c) => lerp(hash3(i, b, c), hash3(i + 1, b, c), u);
  return lerp(
    lerp(row(j, k), row(j + 1, k), v),
    lerp(row(j, k + 1), row(j + 1, k + 1), v), w);
};
const fbm = (p, f) =>
  noise(p.x * f + 9, p.y * f + 5, p.z * f + 3) * 0.65 +
  noise(p.x * f * 2.3, p.y * f * 2.3 + 7, p.z * f * 2.3) * 0.35;

/* 格子状のパラメトリック曲面 */
function grid(nu, nv, fn, { wrapU = false, wrapV = false, flip = false } = {}) {
  const rows = wrapU ? nu : nu + 1, cols = wrapV ? nv : nv + 1;
  const pos = [], idx = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) pos.push(...fn(i / nu, j / nv, i, j));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const i1 = (i + 1) % rows, j1 = (j + 1) % cols;
      const a = i * cols + j, b = i * cols + j1, c = i1 * cols + j, d = i1 * cols + j1;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* 太さが変化するチューブ */
function taperTube(points, n, m, radius) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, n, 1, m, false);
  const p = g.attributes.position, q = g.attributes.normal;
  const c = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c);
    const r = radius(i / n);
    for (let j = 0; j <= m; j++) {
      const k = i * (m + 1) + j;
      p.setXYZ(k, c.x + q.getX(k) * r, c.y + q.getY(k) * r, c.z + q.getZ(k) * r);
    }
  }
  g.deleteAttribute('uv');
  return g;
}

/* 頂点カラー */
function paint(g, fn) {
  const p = g.attributes.position, arr = new Float32Array(p.count * 3);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    fn(v, c, i);
    c.toArray(arr, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const solid = (hex) => {
  const base = new THREE.Color(hex);
  return (p, c) => c.copy(base);
};

/* ---------- 距離関数とメッシュ化（Surface Nets） ---------- */
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
const cap = (x, y, z, a, b) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - lerp(a[3], b[3], t);
};

function polygonize(sdf, lo, hi, h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1);
  const st = [1, n[0], n[0] * n[1]];
  const total = st[2] * n[2];
  const val = new Float32Array(total), vid = new Int32Array(total).fill(-1);
  let o = 0;
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        val[o++] = sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);

  const edges = [];
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 3; b++) if (!(a & (1 << b))) edges.push([a, a | (1 << b)]);

  const pos = [], nor = [], idx = [];
  const e = 0.006;
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const c = i + j * st[1] + k * st[2];
        const at = (q) => val[c + (q & 1) + ((q >> 1) & 1) * st[1] + ((q >> 2) & 1) * st[2]];
        let neg = 0;
        for (let q = 0; q < 8; q++) if (at(q) < 0) neg++;
        if (neg === 0 || neg === 8) continue;
        let x = 0, y = 0, z = 0, m = 0;
        for (const [a, b] of edges) {
          const va = at(a), vb = at(b);
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          x += lerp(a & 1, b & 1, t);
          y += lerp((a >> 1) & 1, (b >> 1) & 1, t);
          z += lerp((a >> 2) & 1, (b >> 2) & 1, t);
          m++;
        }
        x = lo[0] + (i + x / m) * h;
        y = lo[1] + (j + y / m) * h;
        z = lo[2] + (k + z / m) * h;
        const gx = sdf(x + e, y, z) - sdf(x - e, y, z);
        const gy = sdf(x, y + e, z) - sdf(x, y - e, z);
        const gz = sdf(x, y, z + e) - sdf(x, y, z - e);
        const l = Math.hypot(gx, gy, gz) || 1;
        vid[c] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(gx / l, gy / l, gz / l);
      }

  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++) {
        const c = [i, j, k], s = i + j * st[1] + k * st[2];
        for (let a = 0; a < 3; a++) {
          const b = (a + 1) % 3, d = (a + 2) % 3;
          if (c[a] + 1 >= n[a] || c[b] === 0 || c[d] === 0) continue;
          const inside = val[s] < 0;
          if (inside === val[s + st[a]] < 0) continue;
          const A = vid[s - st[b] - st[d]], B = vid[s - st[d]], C = vid[s], D = vid[s - st[b]];
          if (A < 0 || B < 0 || C < 0 || D < 0) continue;
          if (inside) idx.push(A, B, C, A, C, D);
          else idx.push(A, C, B, A, D, C);
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/* ---------- 毛の生成（1本＝細い三角形1枚） ---------- */
function makeFur(geo, count, { color, flow, len, width = 0.007, lift = 0.45, mask }) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  const tris = I.count / 3, cum = new Float32Array(tris);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < tris; i++) {
    a.fromBufferAttribute(P, I.getX(i * 3));
    b.fromBufferAttribute(P, I.getX(i * 3 + 1)).sub(a);
    c.fromBufferAttribute(P, I.getX(i * 3 + 2)).sub(a);
    sum += b.cross(c).length();
    cum[i] = sum;
  }
  const pos = new Float32Array(count * 9), nor = new Float32Array(count * 9);
  const col = new Float32Array(count * 9);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3();
  const s = new THREE.Vector3(), q = new THREE.Color();
  let k = 0;
  for (let h = 0; h < count; h++) {
    const r = rnd() * sum;
    let lo = 0, hi = tris - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    p.set(0, 0, 0);
    n.set(0, 0, 0);
    [1 - u - v, u, v].forEach((w, j) => {
      const id = I.getX(lo * 3 + j);
      p.addScaledVector(a.fromBufferAttribute(P, id), w);
      n.addScaledVector(a.fromBufferAttribute(N, id), w);
    });
    n.normalize();
    if (mask && !mask(p)) continue;
    flow(p, d);
    d.addScaledVector(n, -d.dot(n));
    if (d.lengthSq() < 1e-8) d.set(rnd() - 0.5, 0, rnd() - 0.5);
    d.normalize().addScaledVector(n, lift * (0.7 + rnd() * 0.6));
    d.x += (rnd() - 0.5) * 0.45;
    d.y += (rnd() - 0.5) * 0.45;
    d.z += (rnd() - 0.5) * 0.45;
    d.normalize();
    s.crossVectors(d, n).normalize().multiplyScalar(width * (0.6 + rnd() * 0.8));
    const L = len(p) * (0.65 + rnd() * 0.7);
    color(p, q);
    const g = 0.88 + rnd() * 0.24;
    n.x += (rnd() - 0.5) * 0.35;
    n.y += (rnd() - 0.5) * 0.35;
    n.z += (rnd() - 0.5) * 0.35;
    n.normalize();
    const o = k * 9;
    pos.set([
      p.x - s.x, p.y - s.y, p.z - s.z,
      p.x + s.x, p.y + s.y, p.z + s.z,
      p.x + d.x * L, p.y + d.y * L, p.z + d.z * L], o);
    for (let j = 0; j < 3; j++) {
      const m = g * (j === 2 ? 1.1 : 0.72);
      nor.set([n.x, n.y, n.z], o + j * 3);
      col.set([q.r * m, q.g * m, q.b * m], o + j * 3);
    }
    k++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, k * 9), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, k * 9), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col.slice(0, k * 9), 3));
  return g;
}

/* ---------- 猫：胴体の形 ---------- */
const spine = [
  [-0.62, 0.56, 0.58, 0.42], [-1.1, 0.6, 0.25, 0.53], [-1.05, 0.64, -0.35, 0.6],
  [-0.6, 0.68, -0.86, 0.64], [0.1, 0.7, -1.04, 0.66], [0.72, 0.68, -0.75, 0.67],
  [1.05, 0.64, -0.1, 0.65], [0.95, 0.52, 0.48, 0.5]];
const spineCurve = new THREE.CatmullRomCurve3(spine.map((s) => new THREE.Vector3(s[0], s[1], s[2])));
const spinePts = Array.from({ length: 23 }, (_, i) => {
  const t = i / 22, f = t * (spine.length - 1), j = Math.min(Math.floor(f), spine.length - 2);
  const p = spineCurve.getPoint(t);
  return [p.x, p.y, p.z, lerp(spine[j][3], spine[j + 1][3], sstep(0, 1, f - j))];
});
const legs = [
  { a: [1.1, 0.22, 0.88, 0.2], b: [0.62, 0.18, 1.15, 0.145] },
  { a: [-0.6, 0.25, 0.72, 0.19], b: [0.17, 0.24, 1.2, 0.14] }];
for (const l of legs) {
  const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], m = Math.hypot(dx, dz);
  const ux = dx / m, uz = dz / m;
  l.toes = [-1.5, -0.5, 0.5, 1.5].map((i) => {
    const f = 0.115 - Math.abs(i) * 0.018;
    return [l.b[0] + ux * f - uz * i * 0.064, 0.17, l.b[2] + uz * f + ux * i * 0.064];
  });
}
function bodySdf(x, y, z) {
  let d = 1e9;
  for (let i = 0; i < spinePts.length - 1; i++)
    d = Math.min(d, cap(x, y, z, spinePts[i], spinePts[i + 1]));
  d = smin(d, ell(x, y, z, 0, 0.34, -0.1, 0.82, 0.44, 0.72), 0.25);
  d = smin(d, ell(x, y, z, 0.83, 0.52, 0.36, 0.55, 0.5, 0.58), 0.09);
  d = smin(d, ell(x, y, z, -1.02, 0.56, 0.36, 0.5, 0.5, 0.5), 0.12);
  for (const l of legs) {
    let q = cap(x, y, z, l.a, l.b);
    if (q < 0.4)
      for (const t of l.toes) q = smin(q, ell(x, y, z, t[0], t[1], t[2], 0.06, 0.075, 0.06), 0.025);
    d = smin(d, q, 0.06);
  }
  return d;
}

/* ---------- 猫：頭の形（+Z が顔の正面） ---------- */
function headSdf(x, y, z) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 0.05, -0.05, 0.47, 0.42, 0.46);
  d = smin(d, ell(ax, y, z, 0.2, -0.1, 0.13, 0.27, 0.23, 0.25), 0.12);
  d = smin(d, cap(x, y, z, [0, 0.13, 0.31, 0.1], [0, -0.03, 0.46, 0.068]), 0.12);
  d = smin(d, ell(ax, y, z, 0.2, 0.045, 0.29, 0.12, 0.09, 0.115), 0.05);
  d = smin(d, ell(x, y, z, 0, -0.21, 0.34, 0.11, 0.09, 0.12), 0.06);
  d = smin(d, ell(ax, y, z, 0.082, -0.125, 0.41, 0.108, 0.088, 0.115), 0.04);
  return d;
}
const project = (x, y, out = 0) => {
  let z = 0.9;
  for (let i = 0; i < 90; i++) z -= headSdf(x, y, z) * 0.8;
  return new THREE.Vector3(x, y, z + out);
};

const headM = new THREE.Matrix4().compose(
  new THREE.Vector3(-0.32, 0.67, 0.98),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, 0.32, 0.2, 'YXZ')),
  new THREE.Vector3(1, 1, 1));
const headInv = headM.clone().invert();

/* ---------- 猫：しっぽ ---------- */
const tailPts = [
  [1.0, 0.42, 0.55], [1.4, 0.27, 0.86], [1.16, 0.2, 1.29], [0.66, 0.19, 1.58],
  [0.05, 0.19, 1.7], [-0.5, 0.2, 1.62], [-0.95, 0.24, 1.36], [-1.24, 0.3, 1.02],
].map((p) => new THREE.Vector3(...p));
const tailTip = tailPts.at(-1);
const tailGeo = taperTube(tailPts, 90, 16, (t) =>
  lerp(0.18, 0.125, t) * Math.sqrt(Math.max(0, 1 - Math.pow(sstep(0.9, 1, t), 2))) + 0.001);
const tailSamples = new THREE.CatmullRomCurve3(tailPts).getSpacedPoints(36);
const tailDist = (p) => {
  let m = 1e9;
  for (const q of tailSamples) m = Math.min(m, q.distanceToSquared(p));
  return Math.sqrt(m) - 0.17;
};

/* ---------- 三毛の模様 ---------- */
const WHITE = new THREE.Color('#f6eee2'), ORANGE = new THREE.Color('#d47c32');
const RUST = new THREE.Color('#a9531d'), BLACK = new THREE.Color('#2b2523');
const PINK = new THREE.Color('#d99589');
const orange = (p, c, wave) =>
  c.copy(ORANGE).lerp(RUST, 0.55 * sstep(0.35, 0.9, Math.sin(wave + fbm(p, 3) * 5) * 0.5 + 0.5));

const patches = [
  [-1.0, 1.0, -0.5, 0.62, 1], [-1.2, 0.9, 0.42, 0.44, 0],
  [0.02, 1.3, -1.15, 0.55, 0], [0.95, 1.1, -0.7, 0.55, 1],
  [1.25, 0.8, 0.22, 0.68, 0], [-0.35, 0.6, -1.5, 0.32, 1]];
const tmp = new THREE.Vector3();
const contact = (p) => {
  const d = Math.min(headSdf(...tmp.copy(p).applyMatrix4(headInv).toArray()), tailDist(p));
  return lerp(0.42, 1, sstep(0, 0.28, d)) * lerp(0.6, 1, sstep(0, 0.4, p.y));
};
function bodyColor(p, c) {
  const nn = (fbm(p, 2.2) - 0.5) * 0.95;
  c.copy(WHITE);
  for (const [x, y, z, r, black] of patches)
    if (Math.hypot(p.x - x, p.y - y, p.z - z) / r + nn < 1) {
      if (black) c.copy(BLACK);
      else orange(p, c, Math.atan2(p.z, p.x) * 17);
      break;
    }
  c.multiplyScalar(contact(p));
}
function headColor(p, c) {
  const nn = (fbm(p, 6) - 0.5) * 0.12;
  c.copy(WHITE);
  if (p.x < 0) {
    if (-p.x + nn > 0.035 + Math.max(0, 0.2 - p.y) * 0.62) orange(p, c, p.x * 38);
  } else if (p.y + nn > 0.18 - (p.x - 0.1) * 0.25 && p.x + nn > 0.035) c.copy(BLACK);
}
function tailColor(p, c) {
  const a = Math.atan2(p.z, p.x) + (fbm(p, 4) - 0.5) * 0.35;
  if (a < 0.85 || (a > 1.35 && a < 1.8) || a > 2.25) c.copy(BLACK);
  else orange(p, c, a * 26);
  c.multiplyScalar(lerp(0.55, 1, sstep(0.02, 0.25, p.y)));
}

/* ---------- 猫：メッシュ、目、鼻、口、ひげ ---------- */
const bodyGeo = polygonize(bodySdf, [-1.85, -0.12, -1.9], [1.9, 1.5, 1.5], 0.035);
const headGeo = polygonize(headSdf, [-0.56, -0.44, -0.58], [0.56, 0.54, 0.62], 0.022);
const furParts = [], skinParts = [], details = [];
const eyePts = [], mouthPts = [];

for (const s of [-1, 1]) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 6 - 1;
    pts.push(project(s * (0.205 + 0.1 * t), 0.05 + 0.028 * t - 0.042 * (1 - t * t), 0.009));
  }
  eyePts.push(...pts);
  details.push(paint(
    taperTube(pts, 28, 7, (t) => 0.004 + 0.011 * Math.sqrt(Math.sin(Math.PI * t) + 1e-6)),
    solid('#1c100c')));

  const lip = [[0, -0.088], [0, -0.125], [0.04, -0.168], [0.1, -0.178], [0.155, -0.15]]
    .map(([x, y]) => project(s * x, y, 0.005));
  mouthPts.push(...new THREE.CatmullRomCurve3(lip).getPoints(14));
  details.push(paint(
    taperTube(lip, 26, 6, (t) => lerp(0.0085, 0.003, t)), solid('#5b332b')));

  for (let i = 0; i < 6; i++) {
    const row = i % 3, back = i > 2 ? 1 : 0;
    const root = project(s * (0.1 + back * 0.035), -0.095 - row * 0.028, -0.004);
    const dy = 0.07 - row * 0.065 + back * 0.02;
    const L = 0.6 + rnd() * 0.12;
    const at = (x, y, z) => root.clone().add(new THREE.Vector3(s * x, y, z));
    details.push(paint(
      taperTube([root, at(L * 0.4, dy, 0.09), at(L * 0.75, dy * 1.4, 0.05), at(L, dy * 1.2 - 0.05, -0.04)],
        18, 5, (t) => lerp(0.0052, 0.0012, t)), solid('#fffaf0')));
  }
  for (let i = 0; i < 2; i++) {
    const root = project(s * (0.17 + i * 0.045), 0.17, -0.004);
    const at = (x, y, z) => root.clone().add(new THREE.Vector3(s * x, y, z));
    details.push(paint(
      taperTube([root, at(0.05, 0.12, 0.09), at(0.14 + i * 0.04, 0.24, 0.09)],
        12, 5, (t) => lerp(0.004, 0.001, t)), solid('#fffaf0')));
  }
}

const noseP = project(0, -0.04, -0.01);
const nose = new THREE.SphereGeometry(1, 24, 18);
nose.deleteAttribute('uv');
{
  const p = nose.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i,
      p.getX(i) * 0.06 * lerp(0.35, 1.05, sstep(-1, 0.6, y)) + noseP.x,
      y * 0.043 + noseP.y, p.getZ(i) * 0.033 + noseP.z);
  }
  nose.computeVertexNormals();
}
details.push(paint(nose, solid('#c77268')));
for (const s of [-1, 1]) {
  const g = new THREE.SphereGeometry(1, 12, 8);
  g.deleteAttribute('uv');
  g.scale(0.012, 0.007, 0.008);
  g.rotateZ(s * 0.5);
  g.translate(s * 0.026, noseP.y - 0.012, noseP.z + 0.025);
  details.push(paint(g, solid('#4a211e')));
}

/* 耳：外側と内側が閉じた薄い殻 */
const earMatrix = (s) => new THREE.Matrix4().compose(
  new THREE.Vector3(s * 0.265, 0.27, -0.03),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, s * 0.35, -s * 0.3)),
  new THREE.Vector3(1, 1, 1));
for (const s of [-1, 1]) {
  const nv = 28, half = nv / 2;
  const ear = grid(18, nv, (v, _, i, j) => {
    const outer = j < half;
    const u = outer ? -1 + (2 * j) / half : 1 - (2 * (j - half)) / half;
    const a = 0.205 * Math.pow(Math.max(0, 1 - v), 0.7) * (1 + 0.3 * v) + 0.005;
    const f = u * 1.2;
    return [
      (a * Math.sin(f)) / Math.sin(1.2) * (outer ? 1 : 0.94), v * 0.46,
      -a * 0.75 * (Math.cos(f) - Math.cos(1.2)) - 0.035 * v +
        (outer ? 0 : 0.032 * (1 - u * u) * (1 - 0.6 * v))];
  }, { wrapV: true, flip: true });
  const part = (wantOuter) => {
    const g = ear.clone(), out = [];
    for (let i = 0; i < ear.index.count; i++)
      if (((Math.floor(i / 6) % nv) < half) === wantOuter) out.push(ear.index.getX(i));
    g.setIndex(out);
    return g;
  };
  const outerCol = (p, c) => (s < 0 ? orange(p, c, p.y * 22) : c.copy(BLACK));
  const M = earMatrix(s);
  const up = (p, d) => d.set(-p.x * 0.6, 1, 0);
  const furO = makeFur(part(true), 5200, {
    color: outerCol, flow: up, len: () => 0.045, width: 0.0055, lift: 0.3 });
  const furI = makeFur(part(false), 420, {
    color: (p, c) => c.copy(WHITE), flow: up,
    len: (p) => 0.13 * (1 - p.y * 1.4), width: 0.0035, lift: 0.6,
    mask: (p) => p.y < 0.3 });
  furParts.push(furO.applyMatrix4(M), furI.applyMatrix4(M));
  paint(ear, (p, c, i) => (i % nv <= half ? outerCol(p, c) : c.copy(PINK)));
  skinParts.push(ear.applyMatrix4(M));
}

const minDist = (list, p) => {
  let m = 1e9;
  for (const q of list) m = Math.min(m, q.distanceToSquared(p));
  return Math.sqrt(m);
};
furParts.push(makeFur(headGeo, 48000, {
  color: headColor,
  flow: (p, d) => d.set(p.x, p.y + 0.02, p.z - 0.58),
  width: 0.0052,
  lift: 0.32,
  len: (p) => {
    const near = p.z > 0.2 ? sstep(0.02, 0.12, minDist(eyePts, p)) : 1;
    const ruff = 0.05 * sstep(0.26, 0.42, Math.abs(p.x)) * sstep(0.1, -0.1, p.y);
    return lerp(0.018, lerp(0.075, 0.026, sstep(0, 0.45, p.z)) + ruff, near);
  },
  mask: (p) => {
    if (p.z < 0.2) return true;
    if (Math.hypot((p.x - noseP.x) / 0.066, (p.y - noseP.y) / 0.048) < 1) return false;
    return minDist(eyePts, p) > 0.019 && minDist(mouthPts, p) > 0.012;
  } }));
skinParts.push(paint(headGeo, headColor));

const headSkin = mergeGeometries(skinParts).applyMatrix4(headM);
const headFur = mergeGeometries(furParts).applyMatrix4(headM);
const detailGeo = mergeGeometries(details).applyMatrix4(headM);

const along = (p, d) => d.set(-p.z, -0.35 * Math.hypot(p.x, p.z), p.x);
const bodyFur = makeFur(bodyGeo, 105000, {
  color: bodyColor, flow: along, width: 0.0075, lift: 0.4,
  len: (p) => (p.z > 0.95 && p.y < 0.45 ? 0.04 : 0.115),
  mask: (p) => p.y > 0.01 &&
    headSdf(...tmp.copy(p).applyMatrix4(headInv).toArray()) > -0.02 });
paint(bodyGeo, bodyColor);
const tailFur = makeFur(tailGeo, 24000, {
  color: tailColor, flow: (p, d) => d.set(-p.z, 0, p.x),
  width: 0.007, lift: 0.5, len: () => 0.125 });
paint(tailGeo, tailColor);

/* ---------- 寝息・耳・しっぽの変形シェーダー ---------- */
const earWorld = headM.clone().multiply(earMatrix(1));
const shared = {
  uBreath: { value: 0 }, uHeadLift: { value: 0 }, uEar: { value: 0 }, uTailLift: { value: 0 },
  uHead: { value: new THREE.Vector3().setFromMatrixPosition(headM) },
  uEarP: { value: new THREE.Vector3().setFromMatrixPosition(earWorld) },
  uEarA: { value: new THREE.Vector3(0, 1, 0).transformDirection(earWorld) },
  uEarD: { value: new THREE.Vector3(1, 0, -0.5).normalize().transformDirection(earWorld) },
  uTip: { value: tailTip },
};
const deformGLSL = /* glsl */`
uniform float uBreath, uHeadLift, uEar, uTailLift, uIsTail;
uniform vec3 uHead, uEarP, uEarA, uEarD, uTip;
vec3 catDeform(vec3 p) {
  vec3 o = p;
  if (uIsTail > .5) {
    float w = 1. - smoothstep(.05, .85, distance(p, uTip));
    return o + vec3(-.02, .15, .05) * w * w * uTailLift;
  }
  vec3 q = (p - vec3(.05, .5, -.6)) / vec3(1.5, 1.1, 1.05);
  float w = exp(-dot(q, q) * 1.3) * smoothstep(0., .6, p.y);
  o += vec3(p.x * .45, .9, p.z * .55) * w * uBreath * .075;
  o.y += (1. - smoothstep(.35, .95, distance(p, uHead))) * uHeadLift * .018;
  vec3 r = p - uEarP;
  float a = dot(r, uEarA);
  float h = clamp(a / .45, 0., 1.1);
  o += uEarD * h * h * uEar * .1 * (1. - smoothstep(.2, .32, length(r - uEarA * a)));
  return o;
}
`;
function catMaterial(mat, { tail = false, fur = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, { uIsTail: { value: tail ? 1 : 0 } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + deformGLSL)
      .replace('#include <begin_vertex>', 'vec3 transformed = catDeform(position);');
    // 毛は裏面でも法線を反転させず、体表と同じ陰影にする
    if (fur)
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  mat.customProgramCacheKey = () => 'cat-' + fur;
  return mat;
}
const cat = new THREE.Group();
scene.add(cat);
function addCat(geo, opt = {}, params = {}) {
  const mesh = new THREE.Mesh(geo, catMaterial(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: opt.fur ? 0.78 : 0.9,
    side: opt.fur ? THREE.DoubleSide : THREE.FrontSide, ...params }), opt));
  mesh.receiveShadow = true;
  if (!opt.fur) {
    mesh.castShadow = true;
    mesh.customDepthMaterial = catMaterial(
      new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { tail: opt.tail });
  }
  cat.add(mesh);
  return mesh;
}
addCat(bodyGeo);
addCat(headSkin);
addCat(tailGeo, { tail: true });
addCat(bodyFur, { fur: true });
addCat(headFur, { fur: true });
addCat(tailFur, { fur: true, tail: true });
addCat(detailGeo, {}, { roughness: 0.42 }).castShadow = false;

/* ---------- 編みかご ---------- */
const TAU = Math.PI * 2, STAKES = 48, ROWS = 13;
const rimY = (a) => 0.5 - 0.12 * Math.sin(a);
const wallR = (f) => 1.93 + 0.3 * f + 0.08 * Math.sin(Math.PI * f);
const wallY = (a, f) => -0.58 + f * (rimY(a) + 0.58);
const reed = new THREE.Color('#c08a4e'), reedDark = new THREE.Color('#85522a');
const reedPaint = (g, tone) => paint(g, (p, c) => {
  const a = Math.atan2(p.z, p.x);
  c.copy(reedDark).lerp(reed, clamp01(tone + (noise(a * 7 + 40, p.y * 28 + 9, tone * 50) - 0.5) * 0.7));
});
const basketParts = [];
for (let r = 0; r < ROWS; r++) {
  const f = ((r + 0.5) / ROWS) * 0.97;
  basketParts.push(reedPaint(grid(384, 8, (u, v) => {
    const a = u * TAU, b = v * TAU;
    const R = wallR(f) + 0.048 * Math.cos((STAKES / 2) * a + r * Math.PI) + 0.036 * Math.cos(b);
    return [R * Math.cos(a), wallY(a, f) + 0.045 * Math.sin(b), R * Math.sin(a)];
  }, { wrapU: true, wrapV: true }), 0.55 + rnd() * 0.35));
}
for (let i = 0; i < STAKES; i++) {
  const a = (i / STAKES) * TAU;
  const pts = Array.from({ length: 6 }, (_, k) => {
    const f = k / 5;
    return new THREE.Vector3(wallR(f) * Math.cos(a), wallY(a, f), wallR(f) * Math.sin(a));
  });
  basketParts.push(reedPaint(taperTube(pts, 10, 7, () => 0.031), 0.45 + rnd() * 0.3));
}
const braid = (R0, y0, amp, thick, twist) => {
  for (let m = 0; m < 3; m++)
    basketParts.push(reedPaint(grid(600, 8, (u, v) => {
      const a = u * TAU, b = v * TAU, w = twist * a + (m * TAU) / 3;
      const R = R0 + amp * Math.cos(w) + thick * Math.cos(b);
      return [R * Math.cos(a), y0(a) + amp * Math.sin(w) + thick * Math.sin(b), R * Math.sin(a)];
    }, { wrapU: true, wrapV: true }), 0.6 + m * 0.12));
};
braid(wallR(1), (a) => rimY(a) + 0.02, 0.055, 0.052, 27);
braid(wallR(0) + 0.02, () => -0.55, 0.035, 0.04, 30);
const basket = new THREE.Mesh(mergeGeometries(basketParts),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
basket.castShadow = basket.receiveShadow = true;
scene.add(basket);

const liner = new THREE.Mesh(
  grid(96, 6, (u, v) => {
    const a = u * TAU, f = v * 0.93, R = wallR(f) - 0.055;
    return [R * Math.cos(a), wallY(a, f), R * Math.sin(a)];
  }, { wrapU: true, flip: true }),
  new THREE.MeshStandardMaterial({ color: '#4b3020', roughness: 1, side: THREE.DoubleSide }));
liner.castShadow = liner.receiveShadow = true;
scene.add(liner);

/* ---------- 起毛クッション（猫との距離から接地陰影を計算） ---------- */
const cushionGeo = grid(64, 180, (u, v) => {
  const a = v * TAU, r = 0.001 + u * 2.1;
  const wrinkle = (noise(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + 20, r * 1.5) - 0.5) * 0.12;
  const y = -0.025 + 0.3 * sstep(1.68, 2.0, r) - 0.1 * sstep(2.0, 2.1, r) +
    wrinkle * sstep(1.4, 1.95, r);
  return [r * Math.cos(a), y, r * Math.sin(a)];
}, { wrapV: true });
const cloth = new THREE.Color('#7f9a93');
const cushionColor = (p, c) => {
  const d = Math.min(bodySdf(p.x, p.y, p.z), tailDist(p));
  c.copy(cloth).multiplyScalar(lerp(0.22, 1, sstep(-0.02, 0.32, d)) * (0.88 + 0.24 * fbm(p, 9)));
};
const fleeceGeo = makeFur(cushionGeo, 42000, {
  color: cushionColor, width: 0.009, lift: 1.1, len: () => 0.045,
  flow: (p, d) => d.set(Math.sin(p.z * 23), 0, Math.cos(p.x * 21)),
  mask: (p) => bodySdf(p.x, p.y, p.z) > -0.03 });
paint(cushionGeo, cushionColor);
const cushion = new THREE.Mesh(cushionGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
cushion.receiveShadow = true;
const fleeceMat = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 1, side: THREE.DoubleSide });
fleeceMat.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
    'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
};
fleeceMat.customProgramCacheKey = () => 'fleece';
const fleece = new THREE.Mesh(fleeceGeo, fleeceMat);
fleece.receiveShadow = true;
scene.add(cushion, fleece);

/* ---------- 木の床（木目と接地影は数式で描画） ---------- */
const floorMat = new THREE.MeshStandardMaterial({ color: '#9a6a43', roughness: 0.6 });
floorMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
    .replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vW;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x),
                   mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
      }`)
    .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      float id = floor(vW.z / .85), fz = fract(vW.z / .85);
      float xo = vW.x + h2(vec2(id, 3.)) * 7.;
      float jid = floor(xo / 4.5), fx = fract(xo / 4.5);
      float tone = .8 + .32 * h2(vec2(id, jid));
      float grain = n2(vec2(xo * 1.2, vW.z * 26. + id * 9.)) * .6 + n2(vec2(xo * 4., vW.z * 70.)) * .4;
      float gap = smoothstep(0., .014, fz) * smoothstep(0., .014, 1. - fz) * smoothstep(0., .003, fx);
      diffuseColor.rgb *= tone * (.7 + .45 * grain) * mix(.3, 1., gap);
      diffuseColor.rgb *= mix(.25, 1., smoothstep(1.8, 2.8, length(vW.xz)));`);
};
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.64;
floor.receiveShadow = true;
scene.add(floor);

/* ---------- 照明 ---------- */
scene.add(new THREE.HemisphereLight('#fff0dc', '#6a4c38', 0.75));
const key = new THREE.DirectionalLight('#ffe2bd', 2.9);
key.position.set(-4, 6.2, 3.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 15 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.035;
key.shadow.radius = 4;
const rim = new THREE.DirectionalLight('#bcd2ff', 0.9);
rim.position.set(4, 3.5, -5);
scene.add(key, rim);

/* ---------- リサイズ ---------- */
function resize() {
  const w = innerWidth, h = Math.max(1, innerHeight);
  camera.aspect = w / h;
  // 縦長画面でも横幅が切れないように画角を広げる
  const half = Math.tan(THREE.MathUtils.degToRad(16)) / Math.min(1, camera.aspect);
  camera.fov = THREE.MathUtils.radToDeg(Math.atan(half)) * 2;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
}
addEventListener('resize', resize);
resize();

/* ---------- アニメーション ---------- */
const breathe = (t) => {
  const x = (((t / 3.9) % 1) + 1) % 1;
  return x < 0.4 ? sstep(0, 0.4, x) : 1 - sstep(0.4, 0.92, x);
};
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  shared.uBreath.value = breathe(t) * (0.92 + 0.08 * Math.sin(t * 0.31));
  shared.uHeadLift.value = breathe(t - 0.25);

  const e = (t % 11) - 4;
  shared.uEar.value = e > 0 && e < 1.4 ? Math.sin(e * 21) * Math.exp(-e * 3.6) : 0;

  const w = (t % 15) - 8;
  shared.uTailLift.value = w > 0 && w < 3.2 ? Math.sin((Math.PI * w) / 3.2) ** 2 : 0;

  controls.update();
  renderer.render(scene, camera);
});
