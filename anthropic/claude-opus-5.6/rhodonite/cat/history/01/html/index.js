import Rn from "rhodonite";

/* ───────── 数学ヘルパー ───────── */
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const perpendicular = (n) => norm(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));

let seed = 20240607;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/* ───────── 配色と配置 ───────── */
const COLOR = {
  base: [0.94, 0.60, 0.27], stripe: [0.74, 0.36, 0.13], light: [0.98, 0.77, 0.50],
  white: [0.99, 0.96, 0.90], pink: [0.95, 0.62, 0.58], dark: [0.16, 0.09, 0.07],
};
const EYE = [0.265, 2.07, 0.845];
const EYE_R = 0.2;
const YARN = [-1.08, 0.36, 0.84];
const YARN_R = 0.36;
const KEY_EULER = [-0.75, -0.55, 0];
const TO_LIGHT = norm([-0.3825, 0.6816, 0.6238]);

/* ───────── 子猫の形状（なめらかに融合する距離関数） ───────── */
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a, b, k) => -smin(-a, -b, k);

function ell(x, y, z, a, b, c) {
  const px = x / a, py = y / b, pz = z / c;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / a, qy = py / b, qz = pz / c;
  return (k0 * (k0 - 1)) / Math.max(Math.sqrt(qx * qx + qy * qy + qz * qz), 1e-6);
}

function capsule(x, y, z, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  capsule.t = t;
  const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - mix(ra, rb, t);
}

function catmull(points, perSegment) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, n - 1)]];
    for (let s = 0; s < perSegment; s++) {
      const t = s / perSegment;
      out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t
        + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
        + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  out.push(points[n - 1]);
  return out;
}

const TAIL = catmull([
  [0, 0.28, -0.72], [0.55, 0.18, -0.98], [1.05, 0.15, -0.75],
  [1.3, 0.15, -0.2], [1.3, 0.19, 0.28], [1.13, 0.42, 0.56],
], 4);
const tailHit = { t: 0, segment: 0 };

function tailSdf(x, y, z) {
  if (y > 0.95) return y - 0.62;
  let best = 1e9;
  const n = TAIL.length - 1;
  for (let i = 0; i < n; i++) {
    const d = capsule(x, y, z, TAIL[i], TAIL[i + 1], mix(0.15, 0.105, i / n), mix(0.15, 0.105, (i + 1) / n));
    if (d < best) {
      best = d;
      tailHit.t = (i + capsule.t) / n;
      tailHit.segment = i;
    }
  }
  return best;
}

// 前面をくぼませた耳。outer はくり抜く前の外形。
const ear = { outer: 1, shape: 1 };
const EAR_H = 0.63;
function earSdf(a, y, z) {
  const qx = a - 0.42, qy = y - 2.46, qz = z - 0.28;
  const s = Math.sin(0.3), c = Math.cos(0.3);
  const ly = qx * s + qy * c, x0 = qx * c - qy * s;
  const s2 = Math.sin(0.25), c2 = Math.cos(0.25);
  const lx = x0 * c2 - qz * s2, lz = qz * c2 + x0 * s2;
  const w = 0.3 * Math.pow(1 - clamp(ly / EAR_H), 0.85) + 0.03;
  const outer = Math.max((Math.hypot(lx, lz / 0.42) - w) * 0.55, ly - EAR_H, -ly - 0.15);
  const scoop = (Math.hypot(lx, (lz - 0.42 * w) / 0.42) - (w - 0.055)) * 0.55;
  ear.outer = outer;
  ear.shape = smax(outer, -scoop, 0.02);
  return ear.shape;
}

const LEG_TOP = [0.25, 1.0, 0.34], LEG_BOTTOM = [0.21, 0.2, 0.58];
const TOES = [-0.09, 0, 0.09];

function catSdf(x, y, z) {
  const a = Math.abs(x);
  let d = ell(x, y - 0.62, z + 0.28, 0.66, 0.6, 0.66);
  d = smin(d, ell(x, y - 1.08, z - 0.1, 0.47, 0.66, 0.44), 0.25);
  d = smin(d, ell(a - 0.5, y - 0.42, z - 0.02, 0.27, 0.41, 0.46), 0.1);
  d = smin(d, ell(a - 0.56, y - 0.12, z - 0.46, 0.16, 0.12, 0.27), 0.08);
  d = smin(d, capsule(a, y, z, LEG_TOP, LEG_BOTTOM, 0.19, 0.135), 0.12);
  d = smin(d, ell(a - 0.21, y - 0.125, z - 0.68, 0.165, 0.125, 0.22), 0.06);
  if (y < 0.4) {
    for (const o of TOES) {
      const back = Math.abs(o) * 0.4;
      d = smin(d, Math.hypot(a - 0.21 - o, y - 0.085, z - 0.855 + back) - 0.064, 0.03);
      d = smin(d, Math.hypot(a - 0.56 - o, y - 0.08, z - 0.685 + back) - 0.06, 0.03);
    }
  }
  if (y < 1.1) {
    d = Math.min(d, 1.35 - y);
  } else {
    let h = ell(x, y - 2.05, z - 0.35, 0.78, 0.68, 0.66);
    h = smin(h, ell(a - 0.36, y - 1.88, z - 0.62, 0.34, 0.28, 0.3), 0.15);
    h = smin(h, ell(x, y - 1.98, z - 0.92, 0.13, 0.16, 0.17), 0.1);
    h = smin(h, Math.hypot(a - 0.12, y - 1.82, z - 0.98) - 0.16, 0.07);
    h = smin(h, Math.hypot(x, y - 1.7, z - 0.93) - 0.11, 0.06);
    if (y > 2.15) h = smin(h, earSdf(a, y, z), 0.08);
    d = smin(d, h, 0.14);
    d = smax(d, EYE_R + 0.005 - Math.hypot(a - EYE[0], y - EYE[1], z - EYE[2]), 0.015);
  }
  return smin(d, tailSdf(x, y, z), 0.1);
}

const objectsSdf = (x, y, z) =>
  Math.min(catSdf(x, y, z), Math.hypot(x - YARN[0], y - YARN[1], z - YARN[2]) - YARN_R - 0.02);

function gradient(x, y, z) {
  const e = 0.006;
  const g = [
    catSdf(x + e, y, z) - catSdf(x - e, y, z),
    catSdf(x, y + e, z) - catSdf(x, y - e, z),
    catSdf(x, y, z + e) - catSdf(x, y, z - e),
  ];
  return { n: norm(g), length: Math.max(Math.hypot(g[0], g[1], g[2]) / (2 * e), 0.2) };
}

// 正面から見た表面の z 座標。顔の部品を表面に沿わせるために使う。
function frontZ(x, y) {
  let z = 1.6;
  for (let i = 0; i < 120 && z > -1; i++) {
    const d = catSdf(x, y, z);
    if (d < 0.002) break;
    z -= Math.max(d * 0.7, 0.002);
  }
  return z;
}

/* ───────── 陰影の焼き込み：環境遮蔽 + 柔らかい影 ───────── */
function bakeTone(p, n) {
  let occlusion = 0, weight = 0.5;
  for (let i = 1; i <= 5; i++) {
    const h = i * 0.055;
    const q = add(p, n, h);
    occlusion += Math.max(0, h - Math.min(objectsSdf(q[0], q[1], q[2]), Math.max(q[1], 0))) * weight * 4;
    weight *= 0.7;
  }
  const ao = clamp(1 - occlusion * 0.8);
  const facing = ss(0, 0.3, dot(n, TO_LIGHT));
  let shadow = 1;
  if (facing > 0) {
    const o = add(p, n, 0.025);
    let t = 0.05;
    for (let i = 0; i < 30 && t < 3.6; i++) {
      const q = add(o, TO_LIGHT, t);
      const d = objectsSdf(q[0], q[1], q[2]);
      shadow = Math.min(shadow, (7 * d) / t);
      if (shadow < 0.01) break;
      t += clamp(d, 0.035, 0.3);
    }
  }
  shadow = mix(1, ss(0, 1, clamp(shadow)), facing);
  return clamp(ao * mix(0.55, 1, shadow));
}

/* ───────── 毛色：正の値になった最初の層を採用 ───────── */
const FUR_LAYERS = ["dark", "pink", "white", "stripe", "light"];
const collarY = (angle) => 1.42 - 0.1 * Math.cos(angle);

function furFields(x, y, z) {
  const a = Math.abs(x);
  if (tailSdf(x, y, z) < 0.035 && tailHit.t > 0.12) {
    const t = tailHit.t;
    return [-1, -1, -1, Math.max(Math.cos(TAU * t * 7) - 0.05, (t - 0.94) * 12), -1];
  }
  const eyeD = Math.hypot(a - EYE[0], y - EYE[1], z - EYE[2]);
  earSdf(a, y, z);
  const outer = ear.outer;

  const rim = (0.222 - eyeD) * 10;
  const pink = y > 2.45 ? (-outer - 0.014) * 12 : -1;

  const chestWidth = 0.15 + 0.2 * ss(0.5, 1.1, y);
  const ripple = 0.025 * Math.sin(y * 24) + 0.012 * Math.sin(y * 41);
  const chest = Math.min(chestWidth + ripple - a, y - 0.25, 1.64 - y, z - 0.3) * 4;
  const muzzle = Math.min(1 - (x / 0.3) ** 2 - ((y - 1.79) / 0.18) ** 2, (z - 0.72) * 5);
  const blaze = Math.min((0.12 * (2.42 - y) - a) * 12, (y - 1.8) * 5, (z - 0.7) * 5);
  const socks = Math.min(0.29 + 0.02 * Math.sin(x * 30) - y, z - 0.36, 0.88 - a) * 5;
  const white = Math.max(chest, muzzle, blaze, socks);

  let stripe;
  if (y > 1.56) {
    const low = mix(1.75, 2.27, ss(-0.1, 0.5, z));
    const crown = -Math.cos((TAU * a) / 0.18) - 0.1
      - 2.2 * (1 - ss(low, low + 0.16, y)) - 2.2 * ss(0.36, 0.48, a);
    const cheek = Math.cos((TAU * (y + 0.35 * (z - 0.6) - 1.9)) / 0.2) - 0.3
      - 2 * (1 - ss(0.46, 0.58, a)) - 2 * ss(2.2, 2.36, y) - 2 * ss(0.75, 0.9, z);
    stripe = Math.max(crown, cheek) - (y > 2.4 ? 2.2 * ss(0.04, 0, outer) : 0);
  } else {
    const wobble = 0.028 * Math.sin(9 * a + 4 * z) + 0.018 * Math.sin(13 * z + 7 * y);
    const flank = Math.cos((TAU * (y + 0.3 * z + wobble)) / 0.27) - 0.2 - 1.8 * ss(0.15, 0.5, z);
    const spine = Math.min((0.07 - a) * 10, (-0.25 - z) * 6);
    const legs = Math.cos((TAU * y) / 0.17) - 0.45 - 3 * (1 - ss(0.3, 0.42, z)) - 3 * ss(0.8, 1, y);
    stripe = Math.max(flank, spine, legs);
  }
  const light = Math.max(white + 0.45, (0.3 - eyeD) * 6);
  return [rim, pink, white, stripe, light];
}

/* ───────── ジオメトリ ───────── */
// 頂点は [x,y,z, nx,ny,nz, ...任意の属性]
class Geometry {
  constructor() { this.positions = []; this.normals = []; this.indices = []; }
  polygon(poly) {
    const start = this.positions.length / 3;
    for (const p of poly) {
      const n = norm([p[3], p[4], p[5]]);
      this.positions.push(p[0], p[1], p[2]);
      this.normals.push(n[0], n[1], n[2]);
    }
    for (let i = 1; i < poly.length - 1; i++) this.indices.push(start, start + i, start + i + 1);
  }
}

// 法線を基準に、外から見て反時計回りへそろえる。
function orient(a, b, c) {
  const face = cross(sub(b, a), sub(c, a));
  const s = face[0] * (a[3] + b[3] + c[3]) + face[1] * (a[4] + b[4] + c[4]) + face[2] * (a[5] + b[5] + c[5]);
  return s < 0 ? [a, c, b] : [a, b, c];
}

function gridTriangles(rows, visit) {
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < rows[i].length - 1; j++) {
      const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1];
      visit(orient(a, b, c));
      visit(orient(a, c, d));
    }
  }
}

// 属性 k の等値線で多角形を切る。模様の輪郭がなめらかになる。
function cut(poly, k, level) {
  let positive = 0;
  for (const p of poly) if (p[k] >= level) positive++;
  if (positive === poly.length) return [poly, null];
  if (positive === 0) return [null, poly];
  const inside = [], outside = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const fa = a[k] - level, fb = b[k] - level;
    (fa >= 0 ? inside : outside).push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      const m = a.map((v, q) => mix(v, b[q], t));
      inside.push(m);
      outside.push(m);
    }
  }
  return [inside, outside];
}

function tube(geometry, path, radius, sides = 6, closed = false) {
  const n = path.length;
  const rows = [];
  let side = null;
  for (let i = 0; i < n; i++) {
    const before = closed ? path[(i - 1 + n) % n] : path[Math.max(i - 1, 0)];
    const after = closed ? path[(i + 1) % n] : path[Math.min(i + 1, n - 1)];
    const tangent = norm(sub(after, before));
    side = side ? norm(add(side, tangent, -dot(side, tangent))) : perpendicular(tangent);
    const other = cross(tangent, side);
    const r = typeof radius === "function" ? radius(i / (n - 1)) : radius;
    const row = [];
    for (let j = 0; j <= sides; j++) {
      const q = (j / sides) * TAU;
      const normal = add(side.map((v) => v * Math.cos(q)), other, Math.sin(q));
      row.push([...add(path[i], normal, r), ...normal]);
    }
    rows.push(row);
  }
  if (closed) rows.push(rows[0]);
  gridTriangles(rows, (t) => geometry.polygon(t));
}

function circle(center, axis, radius, segments) {
  const u = perpendicular(axis), w = cross(axis, u);
  return Array.from({ length: segments }, (_, i) => {
    const q = (i / segments) * TAU;
    return add(add(center, u, Math.cos(q) * radius), w, Math.sin(q) * radius);
  });
}

function strand(geometry, root, direction, length, width, normal) {
  const u = perpendicular(direction), w = cross(direction, u);
  const start = geometry.positions.length / 3;
  for (let i = 0; i < 3; i++) {
    const q = (i / 3) * TAU;
    geometry.positions.push(...add(add(root, u, Math.cos(q) * width), w, Math.sin(q) * width));
    geometry.normals.push(...normal);
  }
  geometry.positions.push(...add(root, direction, length));
  geometry.normals.push(...normal);
  for (let i = 0; i < 3; i++) geometry.indices.push(start + i, start + ((i + 1) % 3), start + 3);
}

// Surface Nets で距離関数を三角形メッシュにする。
function meshCat() {
  const h = 0.03, min = [-0.93, -0.09, -1.26];
  const nx = 84, ny = 111, nz = 86;
  const sx = 1, sy = nx, sz = nx * ny;
  const values = new Float32Array(nx * ny * nz);
  for (let k = 0, q = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, q++)
        values[q] = catSdf(min[0] + i * h, min[1] + j * h, min[2] + k * h);

  const corners = [];
  for (let c = 0; c < 8; c++) corners.push([c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  const edges = [];
  for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) if (!(c & bit)) edges.push([c, c | bit]);

  const ids = new Int32Array(values.length).fill(-1);
  const vertices = [];
  const v = new Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz;
    let inside = 0;
    for (let c = 0; c < 8; c++) {
      const o = corners[c];
      v[c] = values[q + o[0] * sx + o[1] * sy + o[2] * sz];
      if (v[c] < 0) inside++;
    }
    if (inside === 0 || inside === 8) continue;
    let p = [0, 0, 0], count = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      for (let m = 0; m < 3; m++) p[m] += mix(corners[a][m], corners[b][m], t);
      count++;
    }
    p = [min[0] + (i + p[0] / count) * h, min[1] + (j + p[1] / count) * h, min[2] + (k + p[2] / count) * h];
    for (let step = 0; step < 2; step++) {
      const g = gradient(p[0], p[1], p[2]);
      p = add(p, g.n, -clamp(catSdf(p[0], p[1], p[2]) / g.length, -h * 0.4, h * 0.4));
    }
    const n = gradient(p[0], p[1], p[2]).n;
    ids[q] = vertices.length;
    vertices.push([...p, ...n, bakeTone(p, n), ...furFields(p[0], p[1], p[2])]);
  }

  const triangles = [];
  const axes = [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz;
    for (const [along, u, w] of axes) {
      if ((values[q] < 0) === (values[q + along] < 0)) continue;
      const quad = [ids[q - u - w], ids[q - w], ids[q], ids[q - u]];
      if (quad.some((id) => id < 0)) continue;
      const [a, b, c, d] = quad.map((id) => vertices[id]);
      triangles.push(orient(a, b, c), orient(a, c, d));
    }
  }
  return triangles;
}

/* ───────── シーン ───────── */
async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({ backend: Rn.RenderBackend.WebGL2, canvas });
  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);

  /* 材質：同じ色と明度は共有する */
  const materials = new Map();
  function material(color, shade = 1, constant = false) {
    const key = `${color.join()}|${shade.toFixed(3)}|${constant}`;
    if (!materials.has(key)) {
      const m = Rn.MaterialHelper.createClassicUberMaterial(engine, { isLighting: true, isSkinning: false });
      m.params.shadingModel = constant ? Rn.ShadingModel.Constant.index : Rn.ShadingModel.Lambert.index;
      // 影の部分は少し暖色に寄せる。
      const tint = [Math.pow(shade, 0.85), shade, Math.pow(shade, 1.12)];
      const c = color.map((x, i) => Math.pow(x, 1.6) * tint[i]);
      m.params.diffuseColorFactor = Rn.Vector4.fromCopy4(c[0], c[1], c[2], 1);
      materials.set(key, m);
    }
    return materials.get(key);
  }

  /* 材質ごとに形状をまとめ、最後に少数のメッシュへ変換する */
  const buckets = new Map();
  function geo(color, shade = 1, constant = false) {
    const m = material(color, shade, constant);
    if (!buckets.has(m)) buckets.set(m, new Geometry());
    return buckets.get(m);
  }
  function flushGeometry() {
    for (const [m, g] of buckets) {
      if (!g.indices.length) continue;
      const prim = new Rn.Primitive(engine);
      prim.copyVertexData({
        attributes: [new Float32Array(g.positions), new Float32Array(g.normals)],
        attributeSemantics: [Rn.VertexAttribute.Position.XYZ, Rn.VertexAttribute.Normal.XYZ],
        primitiveMode: Rn.PrimitiveMode.Triangles,
        indices: new Uint32Array(g.indices),
        material: m,
      });
      const mesh = new Rn.Mesh(engine);
      mesh.addPrimitive(prim);
      Rn.createMeshEntity(engine).getMesh().setMesh(mesh);
    }
    buckets.clear();
  }

  const LEVELS = 12;
  const levelShade = (i) => mix(0.4, 1, i / (LEVELS - 1));
  function paintTones(poly, color) {
    let rest = poly;
    for (let i = LEVELS - 1; i > 0 && rest; i--) {
      const [bright, dark] = cut(rest, 6, i / LEVELS);
      if (bright) geo(color, levelShade(i)).polygon(bright);
      rest = dark;
    }
    if (rest) geo(color, levelShade(0)).polygon(rest);
  }

  function ball(center, radius, color, scale = [1, 1, 1], constant = false) {
    const e = Rn.MeshHelper.createSphere(engine, {
      radius: 1, widthSegments: 28, heightSegments: 20, material: material(color, 1, constant),
    });
    e.localPosition = v(center[0], center[1], center[2]);
    e.localScale = v(radius * scale[0], radius * scale[1], radius * scale[2]);
    return e;
  }

  // 層 [値を返す関数, 色] で塗り分ける球。
  function paintedSphere(center, radius, axis, layers, fallback, constant) {
    const right = norm(cross([0, 1, 0], axis)), up = cross(axis, right);
    const rows = [];
    for (let i = 0; i <= 48; i++) {
      const theta = (i / 48) * Math.PI;
      const row = [];
      for (let j = 0; j <= 64; j++) {
        const phi = (j / 64) * TAU;
        const a = Math.sin(theta) * Math.cos(phi), b = Math.sin(theta) * Math.sin(phi), c = Math.cos(theta);
        const n = norm(add(add(right.map((q) => q * a), up, b), axis, c));
        row.push([...add(center, n, radius), ...n, ...layers.map(([f]) => f(a, b, c, n))]);
      }
      rows.push(row);
    }
    gridTriangles(rows, (triangle) => {
      let rest = triangle;
      for (let l = 0; l < layers.length && rest; l++) {
        const [hit, other] = cut(rest, 6 + l, 0);
        if (hit) geo(layers[l][1], 1, constant).polygon(hit);
        rest = other;
      }
      if (rest) geo(fallback, 1, constant).polygon(rest);
    });
  }

  /* 体と毛並み */
  function buildCat() {
    for (const triangle of meshCat()) {
      let rest = triangle;
      for (let l = 0; l < FUR_LAYERS.length && rest; l++) {
        const [hit, other] = cut(rest, 7 + l, 0);
        if (hit) {
          if (l === 0) geo(COLOR.dark).polygon(hit);
          else paintTones(hit, COLOR[FUR_LAYERS[l]]);
        }
        rest = other;
      }
      if (rest) paintTones(rest, COLOR.base);
      growFur(triangle);
    }

    // 耳の内側の長い飾り毛
    for (const s of [-1, 1]) {
      for (let i = 0; i < 26; i++) {
        const x = s * mix(0.27, 0.48, rand()), y = mix(2.55, 2.66, rand());
        const root = [x, y, frontZ(x, y) - 0.01];
        const direction = norm([s * mix(-0.15, 0.55, rand()), 1, mix(0.1, 0.4, rand())]);
        strand(geo(COLOR.white, levelShade(LEVELS - 2)), root, direction,
          mix(0.12, 0.23, rand()), 0.008, norm([s * 0.1, 0.4, 0.9]));
      }
    }
  }

  function growFur([A, B, C]) {
    const c = cross(sub(B, A), sub(C, A));
    const amount = Math.hypot(c[0], c[1], c[2]) * 0.5 * 1800;
    const count = Math.floor(amount + rand());
    for (let q = 0; q < count; q++) {
      let r1 = rand(), r2 = rand();
      if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const p = A.map((a, i) => a + (B[i] - a) * r1 + (C[i] - a) * r2);
      const [x, y, z] = p;
      const a = Math.abs(x);
      if (y < 0.025) continue;
      if (Math.hypot(a - EYE[0], y - EYE[1], z - EYE[2]) < 0.265) continue;
      if (z > 0.95 && a < 0.19 && y > 1.72 && y < 1.97) continue;
      if (a < 0.7 && Math.abs(y - collarY(Math.atan2(x, z - 0.15))) < 0.095) continue;

      let layer = 0;
      while (layer < FUR_LAYERS.length && p[7 + layer] < 0) layer++;
      if (layer < 2) continue;
      const name = FUR_LAYERS[layer] || "base";

      const n = norm([p[3], p[4], p[5]]);
      const onTail = tailSdf(x, y, z) < 0.035 && tailHit.t > 0.12;
      let flow, length;
      if (onTail) {
        flow = sub(TAIL[tailHit.segment + 1], TAIL[tailHit.segment]);
        length = 0.085;
      } else if (y > 1.5) {
        flow = sub(p, [0, 1.95, 1.05]);
        length = z > 0.88 ? 0.026 : y > 2.65 ? 0.04 : 0.055;
      } else {
        flow = [x * 0.3, -1, -0.2];
        length = y < 0.28 && z > 0.3 ? 0.024 : name === "white" ? 0.11 : 0.07;
      }
      const f = norm(flow);
      const tangent = norm(add(f, n, -dot(f, n)));
      const jitter = [rand() - 0.5, rand() - 0.5, rand() - 0.5];
      const direction = norm(add(add(tangent, n, 0.4), jitter, 0.4));
      const tone = clamp(p[6] + (rand() - 0.55) * 0.2);
      const level = Math.min(LEVELS - 1, Math.floor(tone * LEVELS));
      strand(geo(COLOR[name], levelShade(level)), add([x, y, z], n, -0.004), direction,
        length * mix(0.7, 1.25, rand()), 0.0065, norm(add(n, jitter, 0.25)));
    }
  }

  /* 目・鼻・口・ひげ */
  function buildFace() {
    for (const s of [-1, 1]) {
      const center = [s * EYE[0], EYE[1], EYE[2]];
      const layers = [
        [(a, b, c) => (c > 0 ? 1 - (a / 0.3) ** 2 - (b / 0.45) ** 2 : -1), [0.025, 0.03, 0.035]],
        [(a, b, c) => (c > 0 ? Math.hypot(a, b) - 0.74 : 1), [0.05, 0.13, 0.07]],
      ];
      const steps = 12;
      for (let i = steps - 1; i > 0; i--) {
        const color = mix3([0.12, 0.42, 0.19], [0.72, 0.92, 0.38], i / (steps - 1));
        layers.push([(a, b) => 0.5 - 0.62 * b - i / steps, color]);
      }
      paintedSphere(center, EYE_R, norm([s * 0.16, 0.02, 0.987]), layers, [0.12, 0.42, 0.19], true);

      // 瞳のハイライトは左右とも光源側へ
      const big = norm([s * 0.16 - 0.27, 0.36, 0.87]);
      const small = norm([s * 0.16 + 0.24, -0.32, 0.9]);
      ball(add(center, big, EYE_R - 0.027), 0.043, [1, 1, 1], [1, 1, 1], true);
      ball(add(center, small, EYE_R - 0.012), 0.02, [0.9, 1, 0.92], [1, 1, 1], true);
    }

    // 逆三角形の鼻
    const noseY = 1.915, noseZ = frontZ(0, noseY);
    const rows = [];
    for (let i = 0; i <= 20; i++) {
      const row = [];
      for (let j = 0; j <= 28; j++) {
        const t = (i / 20) * Math.PI, q = (j / 28) * TAU;
        const x = Math.sin(t) * Math.cos(q), y = Math.cos(t), z = Math.sin(t) * Math.sin(q);
        row.push([x * 0.07 * (1 + 0.5 * y), noseY + y * 0.045, noseZ + z * 0.04,
          ...norm([x / 0.07, y / 0.045 - x * x * 5, z / 0.04])]);
      }
      rows.push(row);
    }
    gridTriangles(rows, (t) => geo([0.93, 0.47, 0.46]).polygon(t));
    for (const s of [-1, 1]) ball([s * 0.03, noseY - 0.014, noseZ + 0.031], 0.01, [0.42, 0.15, 0.15], [1.2, 0.8, 0.7]);
    ball([-0.022, noseY + 0.02, noseZ + 0.032], 0.011, [1, 0.8, 0.78], [1.6, 0.7, 0.5], true);

    // 口元の線
    const line = geo([0.35, 0.15, 0.11]);
    const onFace = (x, y) => [x, y, frontZ(x, y) + 0.003];
    tube(line, Array.from({ length: 8 }, (_, i) => onFace(0, mix(1.885, 1.79, i / 7))), 0.008);
    for (const s of [-1, 1]) {
      tube(line, Array.from({ length: 18 }, (_, i) => {
        const t = i / 17;
        return onFace(s * 0.16 * t, 1.79 - 0.05 * Math.sin(Math.PI * t * 0.85));
      }), (t) => mix(0.009, 0.004, t));
    }

    const whisker = geo([1, 0.98, 0.93]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = s * (0.16 + (i % 2) * 0.035), y = 1.775 + i * 0.034;
        const root = [x, y, frontZ(x, y) - 0.008];
        ball([x, y, root[2] + 0.009], 0.008, [0.55, 0.32, 0.22]);
        const reach = 0.7 + (i % 2) * 0.1;
        tube(whisker, Array.from({ length: 20 }, (_, k) => {
          const t = k / 19;
          return [root[0] + s * reach * t, root[1] + (i - 1.3) * 0.13 * t - 0.1 * t * t,
            root[2] + 0.17 * t - 0.3 * t * t];
        }), (t) => mix(0.0065, 0.0015, t), 5);
      }
      for (let i = 0; i < 2; i++) {
        const x = s * (0.25 + i * 0.07), y = 2.31;
        const z = frontZ(x, y);
        tube(whisker, Array.from({ length: 12 }, (_, k) => {
          const t = k / 11;
          return [x + s * (0.1 + i * 0.1) * t, y + 0.28 * t - 0.05 * t * t, z + 0.16 * t - 0.08 * t * t];
        }), (t) => mix(0.005, 0.0012, t), 5);
      }
    }
  }

  /* 首の実形状に沿う首輪と、金の鈴 */
  function buildCollar() {
    const count = 96;
    const raw = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * TAU;
      let r = 1;
      for (let q = 0; q < 150 && r > 0.2; q++) {
        const d = catSdf(Math.sin(angle) * r, collarY(angle), 0.15 + Math.cos(angle) * r);
        if (d < 0.003) break;
        r -= Math.max(d * 0.7, 0.003);
      }
      return r;
    });
    const radii = raw.map((r, i) => {
      let sum = 0;
      for (let k = -4; k <= 4; k++) sum += raw[(i + k + count) % count];
      return Math.max(r, sum / 9) + 0.018;
    });
    const rows = [];
    for (let i = 0; i <= count; i++) {
      const angle = (i / count) * TAU, r = radii[i % count];
      const row = [];
      for (let j = 0; j <= 18; j++) {
        const q = (j / 18) * TAU;
        const out = r + 0.04 * Math.cos(q);
        const n = norm([(Math.sin(angle) * Math.cos(q)) / 0.04, Math.sin(q) / 0.07, (Math.cos(angle) * Math.cos(q)) / 0.04]);
        row.push([Math.sin(angle) * out, collarY(angle) + 0.07 * Math.sin(q), 0.15 + Math.cos(angle) * out, ...n]);
      }
      rows.push(row);
    }
    gridTriangles(rows, (t) => geo([0.86, 0.11, 0.13]).polygon(t));

    // 縁のステッチ
    for (const edge of [-1, 1]) {
      const path = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * TAU, r = radii[i] + 0.034;
        return [Math.sin(angle) * r, collarY(angle) + edge * 0.043, 0.15 + Math.cos(angle) * r];
      });
      tube(geo([0.98, 0.42, 0.36]), path, 0.006, 5, true);
    }

    const y = collarY(0) - 0.155;
    const center = [0, y, Math.max(0.15 + radii[0] + 0.06, frontZ(0, y) + 0.1)];
    const R = 0.115;
    const highlight = norm(add(TO_LIGHT, [0.17, 0.2, 0.96]));
    const ramp = (t) => t < 0.75
      ? mix3([0.5, 0.29, 0.05], [0.97, 0.72, 0.18], t / 0.75)
      : mix3([0.97, 0.72, 0.18], [1, 0.98, 0.8], (t - 0.75) / 0.25);
    const layers = [];
    for (let i = 17; i > 0; i--) {
      layers.push([(a, b, c, n) => {
        const d = dot(n, highlight);
        return 0.75 * (0.5 + 0.5 * d) + 0.25 * Math.pow(Math.max(d, 0), 18) - i / 18;
      }, ramp(i / 17)]);
    }
    paintedSphere(center, R, [0, 0, 1], layers, ramp(0), false);

    const gold = geo([0.98, 0.76, 0.24]);
    tube(gold, circle(center, [0, 1, 0], R + 0.002, 48), 0.009, 8, true);
    tube(gold, circle(add(center, [0, R + 0.022, 0]), [1, 0, 0], 0.032, 24), 0.01, 8, true);
    const slit = Array.from({ length: 24 }, (_, i) => {
      const q = mix(0.42, Math.PI - 0.42, i / 23);
      return add(center, [0, -Math.sin(q), Math.cos(q)], R + 0.001);
    });
    tube(geo([0.2, 0.1, 0.03]), slit, 0.0085, 6);
    ball(add(center, norm([0, -0.4, 0.91]), R - 0.007), 0.018, [0.2, 0.1, 0.03]);
  }

  /* 巻き糸を重ねた毛糸玉 */
  function buildYarn() {
    const shades = [[0.38, 0.53, 0.86], [0.47, 0.62, 0.92], [0.32, 0.46, 0.79]];
    ball(YARN, YARN_R - 0.018, [0.27, 0.39, 0.7]);
    const axes = [[0.2, 1, 0.1], [1, 0.25, -0.3], [-0.35, 0.3, 1], [0.8, 0.7, 0.55], [-0.75, 0.65, 0.35], [0.5, -0.6, 0.75]];
    axes.forEach((raw, g) => {
      const axis = norm(raw);
      const R = YARN_R - 0.017 + g * 0.0035;
      for (let i = 0; i < 9; i++) {
        const latitude = (i - 4) * 0.092;
        tube(geo(shades[(g + (i % 2)) % 3]),
          circle(add(YARN, axis, R * Math.sin(latitude)), axis, R * Math.cos(latitude), 52), 0.0165, 6, true);
      }
    });
    const tail = catmull([
      [-1.2, 0.05, 1.13], [-1.0, 0.024, 1.29], [-0.7, 0.024, 1.3], [-0.46, 0.024, 1.12],
      [-0.2, 0.024, 1.13], [-0.02, 0.024, 1.32], [0.24, 0.024, 1.42], [0.44, 0.024, 1.27],
      [0.34, 0.024, 1.13], [0.2, 0.024, 1.2],
    ], 9);
    tube(geo(shades[1]), tail, 0.018, 8);
    ball(tail[tail.length - 1], 0.021, shades[1]);
  }

  /* 影を焼き込んだ丸い敷物 */
  function buildStage() {
    const rows = [];
    for (let i = 0; i <= 72; i++) {
      const r = 0.001 + (i / 72) * 1.789;
      const row = [];
      for (let j = 0; j <= 144; j++) {
        const q = (j / 144) * TAU;
        const x = Math.sin(q) * r, z = Math.cos(q) * r;
        row.push([x, 0, z, 0, 1, 0, bakeTone([x, 0, z], [0, 1, 0]), (0.032 - Math.abs(r - 1.66)) * 20]);
      }
      rows.push(row);
    }
    gridTriangles(rows, (triangle) => {
      const [ring, rug] = cut(triangle, 7, 0);
      if (ring) paintTones(ring, [0.86, 0.5, 0.42]);
      if (rug) paintTones(rug, [0.95, 0.88, 0.76]);
    });
    const disc = (radius, height, y, color) => {
      const e = Rn.MeshHelper.createCylinder(engine, {
        radiusBottom: radius, radiusTop: radius, height, radialSegments: 96, includeCaps: true, material: material(color),
      });
      e.localPosition = v(0, y, 0);
    };
    disc(1.8, 0.09, -0.05, [0.93, 0.84, 0.7]);
    disc(1.75, 0.085, -0.135, [0.66, 0.43, 0.27]);
  }

  buildStage();
  buildCat();
  buildFace();
  buildCollar();
  buildYarn();
  flushGeometry();

  /* 照明：主光源、環境光、横からの補助光、輪郭光 */
  function addLight(type, intensity, euler) {
    const e = Rn.createLightEntity(engine);
    e.getLight().type = type;
    e.getLight().intensity = intensity;
    if (euler) e.localEulerAngles = v(euler[0], euler[1], euler[2]);
  }
  addLight(Rn.LightType.Directional, 0.82, KEY_EULER);
  addLight(Rn.LightType.Ambient, 0.36);
  addLight(Rn.LightType.Directional, 0.22, [-0.2, 1.0, 0]);
  addLight(Rn.LightType.Directional, 0.34, [-0.5, 2.6, 0]);

  /* カメラと操作 */
  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(40);
  cam.zNear = 0.05;
  cam.zFar = 100;

  const TARGET = [0, 1.12, 0];
  const goal = { yaw: 0.14, pitch: 0.2, zoom: 1 };
  const view = { ...goal };
  let fitDistance = 6.2;

  function updateCamera() {
    for (const k of ["yaw", "pitch", "zoom"]) view[k] += (goal[k] - view[k]) * 0.2;
    const out = [
      Math.sin(view.yaw) * Math.cos(view.pitch),
      Math.sin(view.pitch),
      Math.cos(view.yaw) * Math.cos(view.pitch),
    ];
    const p = add(TARGET, out, fitDistance * view.zoom);
    camera.localPosition = v(p[0], p[1], p[2]);
    cam.direction = v(-out[0], -out[1], -out[2]);
  }

  const setZoom = (z) => { goal.zoom = clamp(z, 0.42, 2.2); };
  const pointers = new Map();
  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? pinchLength() : 0;
    if (pointers.size === 1) {
      goal.yaw -= (e.clientX - last.x) * 0.008;
      goal.pitch = clamp(goal.pitch + (e.clientY - last.y) * 0.007, -0.25, 1.4);
    }
    last.x = e.clientX;
    last.y = e.clientY;
    if (before > 0) setZoom((goal.zoom * before) / Math.max(pinchLength(), 1));
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    setZoom(goal.zoom * Math.exp(clamp(pixels, -300, 300) * 0.0011));
  }, { passive: false });

  function resize() {
    engine.resizeCanvas(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight));
    const aspect = canvas.width / canvas.height;
    cam.aspect = aspect;
    // 縦長の画面では、横幅に台座全体が収まる距離まで下がる。
    fitDistance = Math.max(6.2, Math.sqrt(3.24 + (5.3 / aspect) ** 2));
  }
  resize();
  window.addEventListener("resize", resize);

  const background = Rn.Vector4.fromCopy4(0.56, 0.74, 0.73, 1);
  updateCamera();
  engine.startRenderLoop(() => {
    updateCamera();
    engine.processAuto(background);
  });
}

main().catch(console.error);
