'use strict';

/*
 * お座りする茶トラの子猫 — 生の WebGPU + WGSL のみ
 *  - 猫の体: 距離関数(SDF)を CPU で Surface Nets によりメッシュ化
 *  - 毛並み: シェル法（同じメッシュを少しずつ膨らませて重ね描き）
 *  - 目・鈴・首輪・毛糸・敷物: すべて手続き生成の実ジオメトリ
 *  操作: ドラッグで回転 / ホイール・ピンチでズーム
 */

// ───────────────────────── 数学ヘルパー ─────────────────────────
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.sqrt(dot(a, a));
const norm = (a) => mul(a, 1 / (len(a) || 1));
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function catmull(points, t) {
  const n = points.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(Math.floor(f), n - 1);
  const u = f - i;
  const p0 = points[Math.max(i - 1, 0)];
  const p1 = points[i];
  const p2 = points[i + 1];
  const p3 = points[Math.min(i + 2, n)];
  return p1.map((_, k) => 0.5 * (
    2 * p1[k] + (p2[k] - p0[k]) * u +
    (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
    (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u));
}

function curve(points, count) {
  return Array.from({ length: count + 1 }, (_, i) => catmull(points, i / count));
}

function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 行列は列優先、クリップ空間の z は 0..1
function matMul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
  }
  return o;
}

function cameraBasis(eye, target) {
  const forward = norm(sub(target, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  return { forward, right, up: cross(right, forward) };
}

function viewMatrix(eye, basis) {
  const { right: r, up: u, forward: f } = basis;
  return new Float32Array([
    r[0], u[0], -f[0], 0,
    r[1], u[1], -f[1], 0,
    r[2], u[2], -f[2], 0,
    -dot(r, eye), -dot(u, eye), dot(f, eye), 1,
  ]);
}

function perspective(tanHalf, aspect, near, far) {
  const f = 1 / tanHalf;
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, far / (near - far), -1,
    0, 0, (near * far) / (near - far), 0,
  ]);
}

function orthographic(half, near, far) {
  const d = far - near;
  return new Float32Array([
    1 / half, 0, 0, 0,
    0, 1 / half, 0, 0,
    0, 0, -1 / d, 0,
    0, 0, -near / d, 1,
  ]);
}

// ───────────────────────── 子猫の距離関数 ─────────────────────────
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a, b, k) => -smin(-a, -b, k);

function ellipsoid(x, y, z, rx, ry, rz) {
  const a = x / rx, b = y / ry, c = z / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  const e = a / rx, f = b / ry, g = c / rz;
  const k1 = Math.sqrt(e * e + f * f + g * g);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}

function ball(x, y, z, r) {
  return Math.sqrt(x * x + y * y + z * z) - r;
}

let capsuleT = 0;
function capsule(x, y, z, ax, ay, az, ar, bx, by, bz, br) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const px = x - ax, py = y - ay, pz = z - az;
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  capsuleT = t;
  const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ar + (br - ar) * t);
}

// 頭部はわずかに傾けたローカル座標系で造形する
const HEAD = [0, 1.56, 0.18];
const HEAD_R = (() => {
  const ca = Math.cos(0.12), sa = Math.sin(0.12);
  const cb = Math.cos(-0.07), sb = Math.sin(-0.07);
  return [ca * cb, -ca * sb, sa, sb, cb, 0, -sa * cb, sa * sb, ca];
})();
const headDir = (v) => [
  HEAD_R[0] * v[0] + HEAD_R[1] * v[1] + HEAD_R[2] * v[2],
  HEAD_R[3] * v[0] + HEAD_R[4] * v[1] + HEAD_R[5] * v[2],
  HEAD_R[6] * v[0] + HEAD_R[7] * v[1] + HEAD_R[8] * v[2],
];
const headToWorld = (v) => add(HEAD, headDir(v));
const worldToHead = (p) => {
  const x = p[0] - HEAD[0], y = p[1] - HEAD[1], z = p[2] - HEAD[2];
  return [
    HEAD_R[0] * x + HEAD_R[3] * y + HEAD_R[6] * z,
    HEAD_R[1] * x + HEAD_R[4] * y + HEAD_R[7] * z,
    HEAD_R[2] * x + HEAD_R[5] * y + HEAD_R[8] * z,
  ];
};

const EYE = [0.19, 0, 0.285];
const EYE_RADIUS = 0.135;

const EAR = (() => {
  const base = [0.29, 0.30, -0.02];
  const axis = sub([0.43, 0.76, -0.04], base);
  const v = norm(axis);
  const f = [0.25, 0, 0.97];
  const w = norm(sub(f, mul(v, dot(f, v))));
  return { base, v, w, u: cross(v, w), length: len(axis) };
})();

// 直近の評価における部位別距離（色分けに使う）
const part = { head: 0, body: 0, tail: 0, frontLeg: 0, torso: 0, earInner: 9, ear: 9, tailT: 0 };

function earSdf(ax, y, z) {
  const px = ax - EAR.base[0], py = y - EAR.base[1], pz = z - EAR.base[2];
  const { u, v, w, length: L } = EAR;
  const cu = px * u[0] + py * u[1] + pz * u[2];
  const cv = px * v[0] + py * v[1] + pz * v[2];
  const cw = px * w[0] + py * w[1] + pz * w[2];

  const t = clamp(cv / L, 0, 1);
  const r = 0.2 * Math.pow(1 - t, 0.85) + 0.02;
  const ow = cw / 0.5, ov = cv - t * L;
  const outer = (Math.sqrt(cu * cu + ow * ow + ov * ov) - r) * 0.6;

  const Li = L * 0.86;
  const ti = clamp((cv - 0.04) / Li, 0, 1);
  const ri = 0.16 * Math.pow(1 - ti, 0.9);
  const iw = (cw - 0.085 * (1 - 0.6 * t)) / 0.55;
  const iv = cv - 0.04 - ti * Li;
  const inner = (Math.sqrt(cu * cu + iw * iw + iv * iv) - ri) * 0.6;

  part.earInner = inner;
  part.ear = smax(outer, -inner, 0.02);
  return part.ear;
}

const SLANT_C = Math.cos(0.18), SLANT_S = Math.sin(0.18);

function headSdf(x, y, z) {
  const ax = Math.abs(x);
  let d = ellipsoid(x, y, z, 0.50, 0.425, 0.42);
  d = smin(d, ellipsoid(ax - 0.24, y + 0.15, z - 0.17, 0.21, 0.17, 0.20), 0.12);
  d = smin(d, capsule(x, y, z, 0, 0.05, 0.35, 0.08, 0, -0.09, 0.42, 0.052), 0.08);
  d = smin(d, ellipsoid(x, y + 0.25, z - 0.33, 0.09, 0.065, 0.09), 0.05);
  d = smin(d, ellipsoid(ax - 0.075, y + 0.165, z - 0.39, 0.10, 0.082, 0.10), 0.05);
  d = smin(d, earSdf(ax, y, z), 0.05);
  // まぶたの開口部
  const dx = ax - 0.223;
  const socket = ellipsoid(
    dx * SLANT_C + y * SLANT_S, -dx * SLANT_S + y * SLANT_C, z - 0.39,
    0.122, 0.108, 0.12);
  return smax(d, -socket, 0.02);
}

const TAIL_COUNT = 22;
const TAIL = curve([
  [0, 0.22, -0.64], [0.30, 0.14, -0.92], [0.66, 0.13, -0.78], [0.86, 0.13, -0.38],
  [0.90, 0.13, 0.02], [0.84, 0.14, 0.36], [0.78, 0.20, 0.62], [0.80, 0.36, 0.74],
  [0.90, 0.48, 0.76],
], TAIL_COUNT);
const tailRadius = (t) => 0.112 - 0.03 * t;

function tailSdf(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < TAIL_COUNT; i++) {
    const a = TAIL[i], b = TAIL[i + 1];
    const d = capsule(x, y, z,
      a[0], a[1], a[2], tailRadius(i / TAIL_COUNT),
      b[0], b[1], b[2], tailRadius((i + 1) / TAIL_COUNT));
    if (d < best) {
      best = d;
      part.tailT = (i + capsuleT) / TAIL_COUNT;
    }
  }
  return best;
}

function bodySdf(x, y, z) {
  const ax = Math.abs(x);
  let d = capsule(x, y, z, 0, 0.46, -0.26, 0.42, 0, 0.98, 0.06, 0.275);
  d = smin(d, ellipsoid(x, y - 0.40, z + 0.30, 0.47, 0.41, 0.46), 0.15);
  d = smin(d, ellipsoid(x, y - 0.84, z - 0.14, 0.30, 0.34, 0.29), 0.12);
  d = smin(d, capsule(x, y, z, 0, 1.0, 0.08, 0.25, 0, 1.32, 0.14, 0.25), 0.10);
  d = smin(d, ellipsoid(ax - 0.33, y - 0.34, z + 0.08, 0.22, 0.33, 0.38), 0.08);
  part.torso = d;

  let hind = ellipsoid(ax - 0.41, y - 0.085, z - 0.27, 0.115, 0.085, 0.23);
  let front = capsule(ax, y, z, 0.19, 0.80, 0.20, 0.15, 0.15, 0.13, 0.42, 0.095);
  front = smin(front, ellipsoid(ax - 0.155, y - 0.085, z - 0.47, 0.115, 0.085, 0.15), 0.04);
  for (let i = -1; i <= 1; i++) {
    const back = Math.abs(i) * 0.021;
    hind = smin(hind, ball(ax - 0.41 - i * 0.062, y - 0.07, z - 0.46 + back, 0.052), 0.022);
    front = smin(front, ball(ax - 0.155 - i * 0.06, y - 0.072, z - 0.585 + back, 0.052), 0.022);
  }
  part.frontLeg = front;
  return smin(smin(d, hind, 0.05), front, 0.07);
}

function catSdf(x, y, z) {
  const l = worldToHead([x, y, z]);
  part.head = headSdf(l[0], l[1], l[2]);
  part.body = bodySdf(x, y, z);
  part.tail = tailSdf(x, y, z);
  return smin(smin(part.body, part.head, 0.08), part.tail, 0.07);
}

function catGradient(p) {
  const e = 0.006, k = 0.5 / e;
  const [x, y, z] = p;
  return [
    (catSdf(x + e, y, z) - catSdf(x - e, y, z)) * k,
    (catSdf(x, y + e, z) - catSdf(x, y - e, z)) * k,
    (catSdf(x, y, z + e) - catSdf(x, y, z - e)) * k,
  ];
}

const YARN = [-0.78, 0.295, 0.70];
const YARN_RADIUS = 0.285;

// 距離関数から求める頂点単位の環境遮蔽
function occlusion(p, n, useGround, useYarn) {
  const steps = [0.04, 0.10, 0.22, 0.42];
  const weights = [0.32, 0.30, 0.24, 0.14];
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const h = steps[i];
    const q = add(p, mul(n, h));
    let d = catSdf(q[0], q[1], q[2]);
    if (useGround) d = Math.min(d, q[1]);
    if (useYarn) d = Math.min(d, len(sub(q, YARN)) - YARN_RADIUS);
    sum += weights[i] * clamp((h - d) / h, 0, 1.3);
  }
  return clamp(1 - 0.85 * sum, 0.14, 1);
}

// ───────────────────────── メッシュ生成 ─────────────────────────
// 頂点: 位置3 法線3 色3 補助3 パラメータ2 = 14 float
const FLOATS = 14;
const MAT = { matte: 0, eye: 1, gold: 2, collar: 3, wet: 4, whisker: 5, yarn: 6, floor: 7, rug: 8 };

class Mesh {
  constructor() {
    this.vertices = [];
    this.indices = [];
  }
  get count() { return this.vertices.length / FLOATS; }

  vertex(p, n, c, extra, a, b) {
    this.vertices.push(
      p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2],
      extra[0], extra[1], extra[2], a, b);
  }

  // 頂点法線に合わせて三角形の向きをそろえる
  triangle(a, b, c) {
    const v = this.vertices;
    const at = (i, o) => [v[i * FLOATS + o], v[i * FLOATS + o + 1], v[i * FLOATS + o + 2]];
    const p = at(a, 0);
    const face = cross(sub(at(b, 0), p), sub(at(c, 0), p));
    const n = add(add(at(a, 3), at(b, 3)), at(c, 3));
    if (dot(face, n) < 0) this.indices.push(a, c, b);
    else this.indices.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }
  grid(start, rows, columns) {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < columns; j++) {
        const a = start + i * (columns + 1) + j;
        this.quad(a, a + 1, a + columns + 2, a + columns + 1);
      }
    }
  }
}

function addTube(mesh, points, radius, sides, color, material, options = {}) {
  const { closed = false, ao = () => 1 } = options;
  const n = points.length;
  const start = mesh.count;
  let side = null;
  let distance = 0;
  for (let i = 0; i < n; i++) {
    const prev = points[closed ? (i - 1 + n - 1) % (n - 1) : Math.max(i - 1, 0)];
    const next = points[closed ? (i + 1) % (n - 1) : Math.min(i + 1, n - 1)];
    const tangent = norm(sub(next, prev));
    if (!side) side = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    side = norm(sub(side, mul(tangent, dot(side, tangent))));
    const other = cross(tangent, side);
    if (i > 0) distance += len(sub(points[i], points[i - 1]));
    const r = typeof radius === 'function' ? radius(i / (n - 1)) : radius;
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const nn = add(mul(side, Math.cos(a)), mul(other, Math.sin(a)));
      const p = add(points[i], mul(nn, r));
      mesh.vertex(p, nn, color, [distance, a, 0], material, ao(p, nn));
    }
  }
  mesh.grid(start, n - 1, sides);
}

// shape(d) は単位球上の方向 d から { p, n, c, e, ao } を返す
function addSphere(mesh, rows, columns, material, shape) {
  const start = mesh.count;
  for (let i = 0; i <= rows; i++) {
    const a = (i / rows) * Math.PI;
    for (let j = 0; j <= columns; j++) {
      const b = (j / columns) * Math.PI * 2;
      const d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      const s = shape(d);
      mesh.vertex(s.p, s.n, s.c, s.e || d, material, s.ao === undefined ? 1 : s.ao);
    }
  }
  mesh.grid(start, rows, columns);
}

// ───────────────────────── 首輪と鈴の配置 ─────────────────────────
const COLLAR = (() => {
  const center = [0, 1.085, 0.09];
  const normal = norm([0, 1, 0.3]);
  const front = norm([0, -0.3, 1]);
  const count = 96;
  const raw = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const d = add([Math.cos(a), 0, 0], mul(front, Math.sin(a)));
    let t = 0.1;
    while (t < 0.6 && bodySdf(...add(center, mul(d, t))) < 0) t += 0.004;
    raw.push(t);
  }
  const radii = raw.map((_, i) => {
    let s = 0;
    for (let k = -4; k <= 4; k++) s += raw[(i + k + count) % count];
    return s / 9 + 0.03;
  });
  return { center, normal, front, count, radii };
})();

const BELL_RADIUS = 0.088;
const BELL = (() => {
  const attach = add(COLLAR.center, mul(COLLAR.front, COLLAR.radii[COLLAR.count / 4] + 0.02));
  const y = attach[1] - 0.125;
  let z = 0.1;
  while (z < 0.8 && bodySdf(0, y, z) < 0) z += 0.004;
  return { attach, center: [0, y, Math.max(z + 0.105, attach[2])] };
})();

// ───────────────────────── 毛色と毛並み ─────────────────────────
const ORANGE = [0.80, 0.34, 0.095];
const STRIPE = [0.45, 0.125, 0.025];
const CREAM = [0.92, 0.62, 0.34];
const WHITE = [0.93, 0.885, 0.81];
const PINK = [0.86, 0.42, 0.37];
const LINER = [0.09, 0.035, 0.02];

function furAt(p, n) {
  catSdf(p[0], p[1], p[2]);
  const s = { ...part };
  const [x, y, z] = p;
  const ax = Math.abs(x);
  const l = worldToHead(p);
  const lx = Math.abs(l[0]);
  const headW = smoothstep(-0.05, 0.05, s.body - s.head);
  const tailW = smoothstep(-0.03, 0.03, Math.min(s.body, s.head) - s.tail);
  const wobble = 0.5 * Math.sin(x * 7 + y * 5) + 0.5 * Math.sin(z * 9 - y * 6 + 1.3);

  // 胴体と脚
  const isLeg = smoothstep(-0.02, 0.03, s.torso - s.frontLeg);
  const along = y * 0.78 + z * 0.63;
  let band = smoothstep(0.05, 0.6, Math.sin(along * 36 + wobble * 1.2 + ax * 1.5));
  band = Math.max(band, (1 - smoothstep(0.035, 0.085, ax)) * smoothstep(0, 0.4, -n[2]));
  const legBand = smoothstep(0.2, 0.7, Math.sin(y * 38 + wobble)) * 0.8;
  band += (legBand - band) * isLeg;
  let bodyColor = mix3(ORANGE, STRIPE, band * 0.9);

  const chest = smoothstep(0.15, 0.55, n[2]) *
    (1 - smoothstep(0.15, 0.25, ax + wobble * 0.02)) *
    smoothstep(0.28, 0.4, y) * smoothstep(0.02, 0.15, z);
  const sockTop = ax < 0.29 ? 0.235 : 0.145;
  const sock = (1 - smoothstep(sockTop - 0.04, sockTop + 0.03, y + wobble * 0.015)) *
    smoothstep(0.04, 0.14, z);
  const belly = (1 - smoothstep(0.08, 0.15, ax)) *
    (1 - smoothstep(0.6, 0.8, y)) * smoothstep(0, 0.12, z);
  const bodyWhite = Math.max(chest, sock, belly);
  bodyColor = mix3(bodyColor, WHITE, bodyWhite);
  let bodyLength = 0.058 + 0.024 * chest;
  bodyLength += (0.034 - bodyLength) * isLeg * (1 - chest);
  bodyLength += (0.02 - bodyLength) * (1 - smoothstep(0.12, 0.26, y)) * smoothstep(0.05, 0.15, z);
  const band0 = Math.abs(dot(sub(p, COLLAR.center), COLLAR.normal));
  bodyLength *= 0.12 + 0.88 * smoothstep(0.03, 0.11, band0);
  bodyLength *= smoothstep(BELL_RADIUS, 0.19, len(sub(p, BELL.center)));

  // 顔: 額の縦縞、頬の縞、白い口元、目の縁取り
  const crown = Math.max(smoothstep(0.13, 0.2, l[1]), smoothstep(0.02, 0.14, -l[2])) *
    (1 - smoothstep(0.27, 0.34, lx));
  const crownBand = smoothstep(0.25, 0.7, Math.cos(l[0] * (Math.PI * 2 / 0.118) + wobble * 0.3));
  const cheek = smoothstep(0.29, 0.36, lx) * (1 - smoothstep(0.08, 0.15, l[1])) *
    smoothstep(-0.3, -0.2, l[1]) * (1 - smoothstep(0.26, 0.36, l[2]));
  const cheekBand = smoothstep(0.15, 0.65, Math.sin((l[1] - (0.3 - l[2]) * 0.35) * 48 + 1.1));
  const eyeDistance = len([lx - EYE[0], l[1] - EYE[1], l[2] - EYE[2]]);
  let headColor = mix3(ORANGE, CREAM, 0.6 * (1 - smoothstep(-0.2, 0.02, l[1])) * smoothstep(0, 0.2, l[2]));
  headColor = mix3(headColor, CREAM, 0.75 * (1 - smoothstep(0.17, 0.225, eyeDistance)));
  headColor = mix3(headColor, STRIPE, 0.9 * Math.max(crown * crownBand, cheek * cheekBand));
  const muzzleDistance = len([l[0] / 0.18, (l[1] + 0.19) / 0.125, (l[2] - 0.4) / 0.17]);
  const muzzle = 1 - smoothstep(0.88, 1.2, muzzleDistance);
  const throat = (1 - smoothstep(-0.29, -0.2, l[1])) * smoothstep(0, 0.12, l[2]) *
    (1 - smoothstep(0.2, 0.32, lx));
  headColor = mix3(headColor, WHITE, Math.max(muzzle, throat));
  let headLength = 0.040 + (0.012 - 0.040) * Math.max(muzzle, 1 - smoothstep(0.06, 0.14, lx + Math.abs(l[1]) * 0.3));
  headLength += 0.018 * smoothstep(0.32, 0.44, lx) * (1 - smoothstep(0.05, 0.2, l[1]));

  // 耳
  const earW = smoothstep(0.32, 0.42, l[1]) * (1 - smoothstep(0.0, 0.03, s.ear));
  const earBack = mix3(ORANGE, STRIPE, 0.25 + 0.55 * smoothstep(0.62, 0.76, l[1]));
  headColor = mix3(headColor, earBack, earW);
  headLength += (0.02 - headLength) * earW;
  const inside = (1 - smoothstep(0.004, 0.018, Math.abs(s.earInner))) * smoothstep(0.28, 0.36, l[1]);
  headColor = mix3(headColor, PINK, inside * 0.9);

  // 目の縁と鼻の周りは毛を短くする
  headColor = mix3(LINER, headColor, smoothstep(0.147, 0.163, eyeDistance));
  headLength *= smoothstep(0.15, 0.26, eyeDistance);
  headLength *= smoothstep(0.035, 0.09, len([l[0], l[1] + 0.1, l[2] - 0.49]));

  // しっぽ
  const ring = smoothstep(-0.05, 0.5, Math.sin(s.tailT * Math.PI * 2 * 8.5));
  const tailColor = mix3(ORANGE, STRIPE, 0.9 * Math.max(ring, smoothstep(0.9, 0.95, s.tailT)));

  const color = mix3(mix3(bodyColor, headColor, headW), tailColor, tailW);
  let length = bodyLength + (headLength - bodyLength) * headW;
  length += (0.064 - length) * tailW;

  // 毛の流れ
  const ti = Math.min(Math.floor(s.tailT * TAIL_COUNT), TAIL_COUNT - 1);
  const tailDirection = norm(sub(TAIL[ti + 1], TAIL[ti]));
  const bodyFlow = norm([0, -1, isLeg > 0.5 || z > 0.2 ? 0.35 : -0.25]);
  const headFlow = headDir(norm(sub(l, [0, -0.1, 0.5])));
  let flow = mix3(mix3(bodyFlow, headFlow, headW), tailDirection, tailW);
  flow = norm(sub(flow, mul(n, dot(flow, n))));
  return { color, length: Math.max(length, 0), flow };
}

// Surface Nets による等値面の抽出
function buildCat() {
  const mesh = new Mesh();
  const h = 0.021;
  const lo = [-0.74, -0.07, -1.14];
  const hi = [1.14, 2.47, 0.98];
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1);
  const stride = [1, nx, nx * ny];
  const field = new Float32Array(nx * ny * nz);
  const B = 6;

  // 表面から遠いブロックは中心の値だけで埋める
  for (let bz = 0; bz < nz; bz += B) {
    for (let by = 0; by < ny; by += B) {
      for (let bx = 0; bx < nx; bx += B) {
        const m = (B - 1) / 2;
        const d = catSdf(lo[0] + (bx + m) * h, lo[1] + (by + m) * h, lo[2] + (bz + m) * h);
        const far = Math.abs(d) > 0.24;
        for (let z = bz; z < Math.min(bz + B, nz); z++) {
          for (let y = by; y < Math.min(by + B, ny); y++) {
            for (let x = bx; x < Math.min(bx + B, nx); x++) {
              field[x + y * stride[1] + z * stride[2]] =
                far ? d : catSdf(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
            }
          }
        }
      }
    }
  }

  const corners = [];
  for (let i = 0; i < 8; i++) corners.push([i & 1, (i >> 1) & 1, (i >> 2) & 1]);
  const edges = [];
  for (let i = 0; i < 8; i++) {
    for (const bit of [1, 2, 4]) if (!(i & bit)) edges.push([i, i | bit]);
  }

  const cell = new Int32Array(field.length).fill(-1);
  const value = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const id = x + y * stride[1] + z * stride[2];
        let inside = 0;
        for (let i = 0; i < 8; i++) {
          const c = corners[i];
          value[i] = field[id + c[0] + c[1] * stride[1] + c[2] * stride[2]];
          if (value[i] < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;

        let sum = [0, 0, 0];
        let hits = 0;
        for (const [a, b] of edges) {
          if ((value[a] < 0) === (value[b] < 0)) continue;
          sum = add(sum, mix3(corners[a], corners[b], value[a] / (value[a] - value[b])));
          hits++;
        }
        let p = [
          lo[0] + (x + sum[0] / hits) * h,
          lo[1] + (y + sum[1] / hits) * h,
          lo[2] + (z + sum[2] / hits) * h,
        ];
        // 真の表面へ寄せて格子の段差を消す
        for (let k = 0; k < 2; k++) {
          const g = catGradient(p);
          const step = catSdf(p[0], p[1], p[2]) / Math.max(dot(g, g), 0.2);
          p = sub(p, mul(g, clamp(step, -h * 0.5, h * 0.5)));
        }
        const n = norm(catGradient(p));
        const fur = furAt(p, n);
        cell[id] = mesh.count;
        mesh.vertex(p, n, fur.color, fur.flow, fur.length, occlusion(p, n, true, true));
      }
    }
  }

  for (let z = 1; z < nz - 1; z++) {
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const id = x + y * stride[1] + z * stride[2];
        for (let axis = 0; axis < 3; axis++) {
          if ((field[id] < 0) === (field[id + stride[axis]] < 0)) continue;
          const s = stride[(axis + 1) % 3];
          const t = stride[(axis + 2) % 3];
          const q = [cell[id - s - t], cell[id - t], cell[id], cell[id - s]];
          if (Math.min(...q) >= 0) mesh.quad(...q);
        }
      }
    }
  }
  return mesh;
}

// ───────────────────────── 小物の生成 ─────────────────────────
function faceSurfaceZ(x, y) {
  let z = 0.7;
  while (z > 0 && headSdf(x, y, z) > 0) z -= 0.003;
  return z;
}

function addFace(mesh) {
  for (const side of [-1, 1]) {
    // 眼球（extra に視線基準の方向を渡し、虹彩はシェーダーで描く）
    const axis = norm([side * 0.11, 0, 1]);
    const right = norm(cross([0, 1, 0], axis));
    const up = cross(axis, right);
    const center = [EYE[0] * side, EYE[1], EYE[2]];
    addSphere(mesh, 40, 56, MAT.eye, (d) => ({
      p: headToWorld(add(center, mul(d, EYE_RADIUS))),
      n: headDir(d),
      c: [1, 1, 1],
      e: [dot(d, right), dot(d, up), dot(d, axis)],
    }));

    // 口
    const mouth = curve([
      [0, -0.128], [0, -0.166], [side * 0.034, -0.198],
      [side * 0.076, -0.194], [side * 0.108, -0.172],
    ], 32).map(([x, y]) => headToWorld([x, y, faceSurfaceZ(x, y) + 0.009]));
    addTube(mesh, mouth, (t) => 0.0065 * (1 - 0.6 * t * t), 7, [0.20, 0.06, 0.05], MAT.matte);

    // ほおひげ
    for (let i = 0; i < 4; i++) {
      const x = side * (0.105 + 0.012 * (i % 2));
      const y = -0.135 - i * 0.021;
      const root = [x, y, faceSurfaceZ(x, y) - 0.005];
      const rise = 0.14 - i * 0.085;
      const reach = 0.50 - Math.abs(i - 1.3) * 0.045;
      const whisker = curve([
        root,
        add(root, [side * reach * 0.35, rise * 0.55, 0.085]),
        add(root, [side * reach * 0.72, rise * 0.85, 0.075]),
        add(root, [side * reach, rise * 0.75 - 0.03, 0.02]),
      ], 20).map(headToWorld);
      addTube(mesh, whisker, (t) => 0.0045 * (1 - t) + 0.0011, 5, [1, 0.97, 0.92], MAT.whisker);
    }
    // 眉のひげ
    for (let i = 0; i < 2; i++) {
      const x = side * (0.17 + i * 0.035);
      const root = [x, 0.15, faceSurfaceZ(x, 0.15) - 0.005];
      const brow = curve([
        root,
        add(root, [side * 0.035, 0.09, 0.055]),
        add(root, [side * (0.10 + i * 0.03), 0.19, 0.05]),
      ], 12).map(headToWorld);
      addTube(mesh, brow, (t) => 0.0032 * (1 - t) + 0.0009, 5, [1, 0.97, 0.92], MAT.whisker);
    }
  }

  // 逆三角形の鼻
  const noseCenter = [0, -0.1, faceSurfaceZ(0, -0.1) + 0.003];
  addSphere(mesh, 24, 32, MAT.wet, (d) => {
    const w = 0.046 * (0.68 + 0.32 * smoothstep(-0.8, 0.5, d[1]));
    const nostril = smoothstep(0.24, 0.1,
      len([Math.abs(d[0]) - 0.52, d[1] + 0.32, 0])) * (d[2] > 0 ? 1 : 0);
    return {
      p: headToWorld(add(noseCenter, [d[0] * w, d[1] * 0.031, d[2] * 0.027])),
      n: headDir(norm([d[0] / w, d[1] / 0.031, d[2] / 0.027])),
      c: mix3([0.80, 0.30, 0.27], [0.16, 0.035, 0.03], nostril),
    };
  });
}

function addCollar(mesh) {
  const { center, normal, front, count, radii } = COLLAR;
  const sides = 16;
  const start = mesh.count;
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const radial = add([Math.cos(a), 0, 0], mul(front, Math.sin(a)));
    const r = radii[i % count];
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * Math.PI * 2;
      const c = Math.cos(b), s = Math.sin(b);
      const px = Math.sign(c) * Math.pow(Math.abs(c), 0.55);
      const py = Math.sign(s) * Math.pow(Math.abs(s), 0.55);
      const p = add(center, add(mul(radial, r + px * 0.017), mul(normal, py * 0.043)));
      const n = norm(add(mul(radial, px * Math.abs(px) * 1.6), mul(normal, py * Math.abs(py) ** 3)));
      mesh.vertex(p, n, [0.66, 0.022, 0.03], [i, py, px], MAT.collar,
        Math.max(0.45, occlusion(p, n, false, false)));
    }
  }
  mesh.grid(start, count, sides);
}

function addBell(mesh) {
  const gold = [1.0, 0.66, 0.20];
  const c = BELL.center;
  addSphere(mesh, 40, 56, MAT.gold, (d) => {
    const p = add(c, mul(d, BELL_RADIUS));
    return { p, n: d, c: gold, ao: Math.max(0.4, occlusion(p, d, false, false)) };
  });
  const circle = (r, fn) => Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return fn(Math.cos(a) * r, Math.sin(a) * r);
  });
  // extra.z=0 の帯・輪には鈴の切れ込みは付かない
  addTube(mesh, circle(BELL_RADIUS + 0.002, (x, z) => add(c, [x, 0.004, z])),
    0.008, 10, gold, MAT.gold, { closed: true });
  const loopCenter = mix3(add(c, [0, BELL_RADIUS, 0]), BELL.attach, 0.4);
  addTube(mesh, circle(0.028, (x, y) => add(loopCenter, [x, y, 0])),
    0.0075, 10, gold, MAT.gold, { closed: true });
}

function addYarn(mesh) {
  const random = makeRandom(20);
  const base = [0.17, 0.27, 0.68];
  addSphere(mesh, 20, 28, MAT.matte, (d) => ({
    p: add(YARN, mul(d, 0.255)), n: d, c: mul(base, 0.35), ao: 0.4,
  }));
  const groups = 17;
  for (let g = 0; g < groups; g++) {
    const axis = norm([random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]);
    const u = norm(cross(axis, Math.abs(axis[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]));
    const v = cross(axis, u);
    const R = 0.250 + g * 0.0014;
    const shift = (random() - 0.5) * 0.16;
    for (let k = -3; k <= 3; k++) {
      const offset = shift + k * 0.032;
      const r = Math.sqrt(R * R - offset * offset);
      const phase = random() * 6.28;
      const points = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const wave = Math.sin(a * 2 + phase) * 0.004;
        points.push(add(YARN, add(mul(axis, offset + wave),
          add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))));
      }
      const tint = mul(base, 0.88 + random() * 0.24);
      addTube(mesh, points, 0.0165, 6, tint, MAT.yarn, {
        closed: true,
        ao: (p, n) => {
          const depth = smoothstep(0.248, 0.288, len(sub(p, YARN)));
          return (0.3 + 0.7 * depth) * occlusion(p, n, true, false);
        },
      });
    }
  }
  // ほどけた糸
  const strand = curve([
    [-0.86, 0.10, 0.95], [-0.70, 0.022, 1.03], [-0.44, 0.018, 1.10], [-0.16, 0.018, 0.93],
    [0.10, 0.018, 0.95], [0.24, 0.018, 1.14], [0.46, 0.018, 1.13], [0.54, 0.018, 0.95],
    [0.74, 0.018, 0.98],
  ], 130);
  addTube(mesh, strand, 0.0165, 8, base, MAT.yarn, {
    ao: (p, n) => 0.55 + 0.45 * smoothstep(-0.6, 0.6, n[1]),
  });
}

function addGround(mesh) {
  const center = [0, 0, 0.1];
  const rings = 18, width = 0.09, columns = 192, rows = 6;

  // 編み込み敷物（同心円の畝）
  for (let ring = 0; ring < rings; ring++) {
    const start = mesh.count;
    const middle = (ring + 0.5) * width;
    const braids = Math.max(8, Math.round(middle * 44));
    let color = [0.76, 0.68, 0.55];
    if (ring === 15 || ring === 12) color = [0.60, 0.20, 0.15];
    if (ring === 13 || ring === 14) color = [0.84, 0.77, 0.65];
    if (ring === 17) color = [0.68, 0.55, 0.38];
    for (let i = 0; i <= rows; i++) {
      const u = (i / rows) * 2 - 1;
      const arch = Math.sqrt(Math.max(0, 1 - u * u));
      const r = middle + u * width * 0.5;
      const edge = ring === rings - 1 && i === rows;
      const y = edge ? -0.045 : -0.045 + 0.045 * (0.45 + 0.55 * arch);
      for (let j = 0; j <= columns; j++) {
        const a = (j / columns) * Math.PI * 2;
        const radial = [Math.cos(a), 0, Math.sin(a)];
        const p = [center[0] + radial[0] * r, y, center[2] + radial[2] * r];
        const n = norm(add(mul(radial, u * 0.65), [0, arch + 0.25, 0]));
        const ao = occlusion([p[0], 0, p[2]], [0, 1, 0], false, true) * (0.55 + 0.45 * arch);
        mesh.vertex(p, n, color, [a * braids, u, ring % 2 ? 1 : -1], MAT.rug, ao);
      }
    }
    mesh.grid(start, rows, columns);
  }

  const radii = [0, 1.5, 1.62, 1.68, 1.76, 1.9, 2.3, 3.2, 5, 8, 16];
  const start = mesh.count;
  for (const r of radii) {
    for (let j = 0; j <= 96; j++) {
      const a = (j / 96) * Math.PI * 2;
      mesh.vertex([Math.cos(a) * r, -0.045, center[2] + Math.sin(a) * r], [0, 1, 0],
        [0.17, 0.27, 0.27], [r, 0, 0], MAT.floor, 0.5 + 0.5 * smoothstep(1.6, 1.95, r));
    }
  }
  mesh.grid(start, radii.length - 1, 96);
}

function buildProps() {
  const mesh = new Mesh();
  addFace(mesh);
  addCollar(mesh);
  addBell(mesh);
  addYarn(mesh);
  addGround(mesh);
  return mesh;
}

// ───────────────────────── WGSL ─────────────────────────
const SHELLS = 24;
const SHADOW_SIZE = 1536;

const SHADER = /* wgsl */ `
struct Scene {
  viewProj : mat4x4f,
  lightViewProj : mat4x4f,
  eye : vec4f,
  right : vec4f,
  up : vec4f,
  forward : vec4f,
  light : vec4f,
  screen : vec4f,
}
@group(0) @binding(0) var<uniform> scene : Scene;
@group(1) @binding(0) var shadowMap : texture_depth_2d;
@group(1) @binding(1) var shadowSampler : sampler_comparison;

struct VertexIn {
  @location(0) position : vec3f,
  @location(1) normal : vec3f,
  @location(2) color : vec3f,
  @location(3) extra : vec3f,
  @location(4) param : vec2f,
}

const SHELL_LAST = ${(SHELLS - 1).toFixed(1)};
const SHADOW_TEXEL = ${(1 / SHADOW_SIZE).toFixed(8)};
const KEY = vec3f(1.72, 1.52, 1.24);
const RIM_DIR = vec3f(0.62, 0.42, -0.66);

// ---- 共通関数 ----
fn hash33(p : vec3f) -> vec3f {
  var q = fract(p * vec3f(0.1031, 0.1030, 0.0973));
  q = q + vec3f(dot(q, q.yxz + vec3f(33.33)));
  return fract((q.xxy + q.yxx) * q.zyx);
}

fn finish(c : vec3f, pixel : vec2f) -> vec3f {
  let mapped = c * (vec3f(1.0) + c * 0.25) / (vec3f(1.0) + c);
  let encoded = pow(clamp(mapped, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
  let grain = hash33(vec3f(pixel, 1.0)).x - 0.5;
  return encoded + vec3f(grain / 255.0);
}

fn vignette(pixel : vec2f) -> f32 {
  let q = pixel / scene.screen.xy * 2.0 - vec2f(1.0);
  return mix(1.18, 0.62, smoothstep(0.0, 2.0, dot(q, q)));
}

fn backdrop(d : vec3f) -> vec3f {
  let wall = mix(vec3f(0.30, 0.45, 0.44), vec3f(0.10, 0.20, 0.23), smoothstep(-0.05, 0.65, d.y));
  return mix(wall, vec3f(0.24, 0.37, 0.36), smoothstep(0.0, -0.4, d.y));
}

fn ambient(n : vec3f) -> vec3f {
  return mix(vec3f(0.30, 0.22, 0.17), vec3f(0.50, 0.55, 0.60), n.y * 0.5 + 0.5);
}

fn environment(d : vec3f) -> vec3f {
  var c = mix(vec3f(0.22, 0.13, 0.08), vec3f(0.62, 0.66, 0.68), smoothstep(-0.3, 0.35, d.y));
  c += vec3f(4.2, 3.8, 3.1) * smoothstep(0.90, 0.97, dot(d, scene.light.xyz));
  c += vec3f(0.8, 1.0, 1.15) * smoothstep(0.78, 0.95, dot(d, normalize(vec3f(0.9, 0.35, 0.35))));
  return c;
}

fn shadowAt(world : vec3f, n : vec3f, taps : i32, spread : f32) -> f32 {
  let p = scene.lightViewProj * vec4f(world + n * 0.035, 1.0);
  let uv = p.xy * vec2f(0.5, -0.5) + vec2f(0.5);
  if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99) { return 1.0; }
  var sum = 0.0;
  for (var y = -taps; y <= taps; y++) {
    for (var x = -taps; x <= taps; x++) {
      let offset = vec2f(f32(x), f32(y)) * SHADOW_TEXEL * spread;
      sum += textureSampleCompareLevel(shadowMap, shadowSampler, uv + offset, p.z - 0.0016);
    }
  }
  let side = f32(taps * 2 + 1);
  return sum / (side * side);
}

// ---- 影 ----
@vertex
fn vsShadowSolid(v : VertexIn) -> @builtin(position) vec4f {
  return scene.lightViewProj * vec4f(v.position, 1.0);
}

@vertex
fn vsShadowFur(v : VertexIn) -> @builtin(position) vec4f {
  return scene.lightViewProj * vec4f(v.position + v.normal * v.param.x * 0.4, 1.0);
}

// ---- 背景 ----
struct SkyOut {
  @builtin(position) clip : vec4f,
  @location(0) ndc : vec2f,
}

@vertex
fn vsSky(@builtin(vertex_index) index : u32) -> SkyOut {
  let p = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2.0 - vec2f(1.0);
  var o : SkyOut;
  o.clip = vec4f(p, 1.0, 1.0);
  o.ndc = p;
  return o;
}

@fragment
fn fsSky(v : SkyOut) -> @location(0) vec4f {
  let d = normalize(scene.forward.xyz + scene.right.xyz * v.ndc.x + scene.up.xyz * v.ndc.y);
  return vec4f(finish(backdrop(d) * vignette(v.clip.xy), v.clip.xy), 1.0);
}

// ---- 毛並み ----
struct FurOut {
  @builtin(position) clip : vec4f,
  @location(0) world : vec3f,
  @location(1) normal : vec3f,
  @location(2) color : vec3f,
  @location(3) root : vec3f,
  @location(4) strand : vec3f,
  @location(5) param : vec3f,
}

@vertex
fn vsFur(v : VertexIn, @builtin(instance_index) shell : u32) -> FurOut {
  let h = f32(shell) / SHELL_LAST;
  let size = v.param.x;
  let world = v.position + v.normal * (size * h * 0.85) + v.extra * (size * h * h * 0.85);
  var o : FurOut;
  o.clip = scene.viewProj * vec4f(world, 1.0);
  o.world = world;
  o.normal = v.normal;
  o.color = v.color;
  o.root = v.position;
  o.strand = v.normal * 0.85 + v.extra * (1.7 * h + 0.2);
  o.param = vec3f(h, size, v.param.y);
  return o;
}

@fragment
fn fsFur(v : FurOut) -> @location(0) vec4f {
  let h = v.param.x;
  let size = v.param.y;
  if (h > 0.0 && size < 0.0025) { discard; }

  // 根元の座標で毛を識別するので、全シェルを通して同じ毛がつながる
  let q = v.root * 96.0;
  let corner = floor(q - vec3f(0.5));
  var nearest = 10.0;
  var id = vec3f(0.5);
  for (var i = 0u; i < 8u; i++) {
    let c = corner + vec3f(f32(i & 1u), f32((i >> 1u) & 1u), f32((i >> 2u) & 1u));
    let r = hash33(c + vec3f(200.0));
    let d = distance(q, c + vec3f(0.5) + (r - vec3f(0.5)) * 0.7);
    if (d < nearest) {
      nearest = d;
      id = r;
    }
  }
  var alpha = 1.0;
  if (h > 0.0) {
    let k = 1.0 - h / (0.5 + 0.5 * id.x);
    if (k <= 0.0) { discard; }
    let radius = 0.22 + 0.5 * k;
    alpha = 1.0 - smoothstep(radius - 0.17, radius, nearest);
    if (alpha < 0.06) { discard; }
  }

  let L = scene.light.xyz;
  let V = normalize(scene.eye.xyz - v.world);
  let smoothN = normalize(v.normal);
  let n = normalize(smoothN + (id - vec3f(0.5)) * 0.38);
  let T = normalize(v.strand);
  let H = normalize(L + V);
  let ao = v.param.z;
  let shade = shadowAt(v.world, smoothN, 1, 1.9);

  let rootDark = mix(1.0, 0.48, clamp(size / 0.035, 0.0, 1.0));
  let albedo = v.color * mix(rootDark, 1.06, h) * (0.86 + 0.26 * id.y);
  let diffuse = clamp((dot(n, L) + 0.28) / 1.28, 0.0, 1.0);
  var c = albedo * (KEY * diffuse * shade * mix(0.7, 1.0, ao) + ambient(n) * ao);

  let th = dot(T, H);
  let sheen = pow(sqrt(max(1.0 - th * th, 0.0)), 42.0);
  c += (albedo * 0.35 + vec3f(0.05)) * KEY * sheen * h * shade * diffuse * 0.7;

  let fresnel = pow(1.0 - clamp(dot(smoothN, V), 0.0, 1.0), 2.6);
  let back = 0.25 + 1.1 * clamp(dot(smoothN, RIM_DIR), 0.0, 1.0);
  c += (albedo * 0.8 + vec3f(0.06)) * vec3f(1.0, 0.94, 0.86) * fresnel * back * h * ao;
  return vec4f(finish(c, v.clip.xy), alpha);
}

// ---- 小物・床 ----
struct SolidOut {
  @builtin(position) clip : vec4f,
  @location(0) world : vec3f,
  @location(1) normal : vec3f,
  @location(2) color : vec3f,
  @location(3) extra : vec3f,
  @location(4) param : vec2f,
}

@vertex
fn vsSolid(v : VertexIn) -> SolidOut {
  var o : SolidOut;
  o.clip = scene.viewProj * vec4f(v.position, 1.0);
  o.world = v.position;
  o.normal = v.normal;
  o.color = v.color;
  o.extra = v.extra;
  o.param = v.param;
  return o;
}

fn eyeColor(e : vec3f, n : vec3f, V : vec3f, shade : f32) -> vec3f {
  let p = e.xy;
  let r = length(p);
  let angle = atan2(p.y, p.x);
  let fiber = 0.5 + 0.22 * sin(angle * 37.0 + r * 9.0) + 0.16 * sin(angle * 61.0 - r * 14.0)
            + 0.12 * sin(angle * 23.0);
  var iris = mix(vec3f(0.62, 0.74, 0.13), vec3f(0.07, 0.42, 0.13), smoothstep(0.22, 0.68, r));
  iris *= 0.72 + 0.55 * fiber;
  // 角膜を通った光が虹彩の下側に集まる様子
  iris *= 0.75 + 0.75 * smoothstep(0.35, -0.65, p.y);
  iris = mix(iris, vec3f(0.012, 0.035, 0.018), smoothstep(0.66, 0.84, r));
  let pupil = length(p / vec2f(0.27, 0.47));
  iris = mix(vec3f(0.004, 0.005, 0.006), iris, smoothstep(0.90, 1.06, pupil));
  let lid = 1.0 - 0.55 * smoothstep(0.25, 0.8, p.y);
  var c = iris * lid * (0.95 + 0.6 * shade);

  let R = reflect(-V, n);
  let fresnel = 0.035 + 0.5 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 5.0);
  c += environment(R) * fresnel;
  c += vec3f(2.6, 2.5, 2.3) * smoothstep(0.945, 0.965, dot(R, scene.light.xyz));
  let second = normalize(vec3f(0.55, -0.25, 0.8));
  c += vec3f(0.35, 0.40, 0.38) * smoothstep(0.965, 0.99, dot(R, second));
  return c;
}

@fragment
fn fsSolid(v : SolidOut) -> @location(0) vec4f {
  let material = i32(round(v.param.x));
  let ao = v.param.y;
  let L = scene.light.xyz;
  let V = normalize(scene.eye.xyz - v.world);
  let H = normalize(L + V);
  let n = normalize(v.normal);
  let shade = shadowAt(v.world, n, 2, 2.1);
  let direct = clamp(dot(n, L), 0.0, 1.0) * shade;
  let fresnel = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
  let spec = clamp(dot(n, H), 0.0, 1.0);
  var albedo = v.color;
  var c = vec3f(0.0);

  switch (material) {
    case 1: {
      c = eyeColor(normalize(v.extra), n, V, shade);
    }
    case 2: {
      // 金属: 手続き的な環境を映し込む
      let R = reflect(-V, n);
      let tint = mix(albedo, vec3f(1.0, 0.93, 0.75), fresnel);
      c = tint * environment(R) * mix(0.55, 1.0, ao) * (0.7 + 0.3 * shade);
      c += albedo * (KEY * direct * 0.22 + ambient(n) * 0.16);
      let onBall = 1.0 - smoothstep(0.03, 0.08, abs(length(v.extra) - 1.0));
      let slit = 1.0 - smoothstep(0.045, 0.075, abs(v.extra.x));
      let hole = 1.0 - smoothstep(0.13, 0.17, length(v.extra.xy - vec2f(0.0, -0.36)));
      let cut = max(slit * smoothstep(-0.34, -0.38, v.extra.y), hole);
      c = mix(c, vec3f(0.018, 0.008, 0.003), cut * onBall);
    }
    case 3: {
      // 首輪: 縁のステッチ
      let dash = smoothstep(-0.1, 0.25, sin(v.extra.x * 3.14159265));
      let line = 1.0 - smoothstep(0.06, 0.12, abs(abs(v.extra.y) - 0.68));
      let outside = smoothstep(0.5, 0.8, v.extra.z);
      albedo = mix(albedo, vec3f(0.92, 0.66, 0.42), dash * line * outside);
      c = albedo * (KEY * direct + ambient(n) * ao);
      c += KEY * (pow(spec, 36.0) * 0.20 * shade) + vec3f(0.10, 0.05, 0.05) * fresnel;
    }
    case 4: {
      c = albedo * (KEY * (direct * 0.85 + 0.12) + ambient(n) * ao);
      c += KEY * pow(spec, 48.0) * 0.38 * shade + vec3f(0.12) * fresnel;
    }
    case 5: {
      c = albedo * (vec3f(0.75) + KEY * 0.45 * shade);
    }
    case 6: {
      // 毛糸の撚り
      let twist = sin(v.extra.x * 190.0 + v.extra.y * 2.0);
      let fuzz = sin(v.extra.x * 610.0 + v.extra.y * 5.0) * 0.06;
      albedo *= 0.80 + 0.24 * twist + fuzz;
      let wrapped = clamp((dot(n, L) + 0.2) / 1.2, 0.0, 1.0) * shade;
      c = albedo * (KEY * wrapped + ambient(n)) * mix(0.35, 1.0, ao);
      c += (albedo * 0.5 + vec3f(0.03)) * fresnel * ao;
    }
    case 7: {
      let toPoint = v.world - scene.eye.xyz;
      let far = smoothstep(1.9, 7.5, length(v.world.xz));
      let near = albedo * (KEY * direct * 0.62 + ambient(n) * 0.85) * ao;
      c = mix(near, backdrop(normalize(toPoint)), far) * vignette(v.clip.xy);
    }
    case 8: {
      // 敷物の編み目
      let braid = sin(v.extra.x + v.extra.z * v.extra.y * 1.7);
      let fiber = hash33(floor(v.world * 240.0) + vec3f(900.0)).x;
      albedo *= 0.84 + 0.16 * smoothstep(-0.8, 0.5, braid) + (fiber - 0.5) * 0.09;
      c = albedo * (KEY * direct * 0.82 * mix(0.6, 1.0, ao) + ambient(n) * ao);
      c *= mix(1.0, vignette(v.clip.xy), 0.6);
    }
    default: {
      c = albedo * (KEY * direct + ambient(n) * ao);
    }
  }
  return vec4f(finish(c, v.clip.xy), 1.0);
}
`;

// ───────────────────────── 表示メッセージ ─────────────────────────
function showMessage(text) {
  let box = document.getElementById('gpu-message');
  if (!box) {
    box = document.createElement('div');
    box.id = 'gpu-message';
    box.setAttribute('role', 'alert');
    box.style.cssText =
      'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;' +
      'padding:2rem;background:#24393c;color:#fff4e2;text-align:center;' +
      'font:16px/1.8 sans-serif;white-space:pre-line;z-index:10';
    document.body.appendChild(box);
  }
  box.textContent = text;
}

// ───────────────────────── WebGPU 本体 ─────────────────────────
async function main() {
  const canvas = document.getElementById('gpu');
  canvas.style.cssText +=
    ';position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';

  const unsupported =
    'この作品の表示には WebGPU が必要です。\n' +
    'WebGPU 対応の最新ブラウザーで、HTTPS または localhost から開いてください。\n' +
    '対応ブラウザーの場合は、ハードウェアアクセラレーションの設定もご確認ください。';
  if (!navigator.gpu) {
    showMessage(unsupported);
    return;
  }
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) {
    showMessage(unsupported);
    return;
  }
  const device = await adapter.requestDevice();
  device.lost.then((info) => {
    if (info.reason !== 'destroyed') {
      showMessage('GPU との接続が失われました。\nページを再読み込みしてください。');
    }
  });
  device.addEventListener('uncapturederror', (e) => console.error(e.error.message));

  const context = canvas.getContext('webgpu');
  if (!context) {
    showMessage(unsupported);
    return;
  }
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });

  // WGSL の smoothstep は「下限 < 上限」が必要な実装があるため、逆順の式を正順に直す
  const shaderCode = SHADER
    .replace('smoothstep(0.0, -0.4, d.y)', '(1.0 - smoothstep(-0.4, 0.0, d.y))')
    .replace('smoothstep(0.35, -0.65, p.y)', '(1.0 - smoothstep(-0.65, 0.35, p.y))')
    .replace('smoothstep(-0.34, -0.38, v.extra.y)', '(1.0 - smoothstep(-0.38, -0.34, v.extra.y))');
  const module = device.createShaderModule({ label: 'kitten', code: shaderCode });
  const info = await module.getCompilationInfo();
  const errors = info.messages.filter((m) => m.type === 'error');
  if (errors.length) {
    throw new Error(errors.map((m) => `WGSL ${m.lineNum}:${m.linePos} ${m.message}`).join('\n'));
  }

  // ── ジオメトリの転送 ──
  function upload(mesh, label) {
    const create = (data, usage) => {
      const buffer = device.createBuffer({
        label,
        size: data.byteLength, // すべて 32bit 要素なので 4 の倍数になる
        usage: usage | GPUBufferUsage.COPY_DST,
      });
      device.queue.writeBuffer(buffer, 0, data);
      return buffer;
    };
    return {
      vertices: create(new Float32Array(mesh.vertices), GPUBufferUsage.VERTEX),
      indices: create(new Uint32Array(mesh.indices), GPUBufferUsage.INDEX),
      count: mesh.indices.length,
    };
  }
  const cat = upload(buildCat(), 'cat');
  const props = upload(buildProps(), 'props');

  // ── バインドグループ ──
  const sceneData = new Float32Array(56); // mat4 x 2 + vec4 x 6
  const sceneBuffer = device.createBuffer({
    label: 'scene',
    size: sceneData.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const sceneLayout = device.createBindGroupLayout({
    entries: [{
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: { type: 'uniform' },
    }],
  });
  const shadowLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } },
    ],
  });
  const shadowView = device.createTexture({
    label: 'shadow map',
    size: [SHADOW_SIZE, SHADOW_SIZE],
    format: 'depth32float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  }).createView();
  const sceneGroup = device.createBindGroup({
    layout: sceneLayout,
    entries: [{ binding: 0, resource: { buffer: sceneBuffer } }],
  });
  const shadowGroup = device.createBindGroup({
    layout: shadowLayout,
    entries: [
      { binding: 0, resource: shadowView },
      {
        binding: 1,
        resource: device.createSampler({
          compare: 'less-equal', magFilter: 'linear', minFilter: 'linear',
        }),
      },
    ],
  });

  // ── パイプライン ──
  const SAMPLES = 4;
  const DEPTH_FORMAT = 'depth24plus';
  const vertexBuffers = [{
    arrayStride: FLOATS * 4,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x3' },
      { shaderLocation: 3, offset: 36, format: 'float32x3' },
      { shaderLocation: 4, offset: 48, format: 'float32x2' },
    ],
  }];
  const shadowPipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout] });
  const mainPipelineLayout = device.createPipelineLayout({
    bindGroupLayouts: [sceneLayout, shadowLayout],
  });

  const shadowPipeline = (entryPoint) => device.createRenderPipelineAsync({
    label: entryPoint,
    layout: shadowPipelineLayout,
    vertex: { module, entryPoint, buffers: vertexBuffers },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
  });
  const mainPipeline = (name, { sky = false, fur = false } = {}) =>
    device.createRenderPipelineAsync({
      label: name,
      layout: mainPipelineLayout,
      vertex: { module, entryPoint: `vs${name}`, buffers: sky ? [] : vertexBuffers },
      fragment: { module, entryPoint: `fs${name}`, targets: [{ format }] },
      primitive: { topology: 'triangle-list', cullMode: fur ? 'back' : 'none' },
      depthStencil: {
        format: DEPTH_FORMAT,
        depthWriteEnabled: !sky,
        depthCompare: sky ? 'always' : 'less',
      },
      // 毛先は alpha-to-coverage で描き、並べ替えなしで滑らかにする
      multisample: { count: SAMPLES, alphaToCoverageEnabled: fur },
    });

  const [shadowSolid, shadowFur, skyPipeline, solidPipeline, furPipeline] = await Promise.all([
    shadowPipeline('vsShadowSolid'),
    shadowPipeline('vsShadowFur'),
    mainPipeline('Sky', { sky: true }),
    mainPipeline('Solid'),
    mainPipeline('Fur', { fur: true }),
  ]);

  // ── 光源 ──
  const light = norm([-0.5, 0.85, 0.62]);
  const lightTarget = [0, 0.9, 0];
  const lightEye = add(lightTarget, mul(light, 6));
  const lightViewProj = matMul(
    orthographic(2.15, 0.1, 13),
    viewMatrix(lightEye, cameraBasis(lightEye, lightTarget)));

  // ── 画面サイズ ──
  let colorTexture = null;
  let depthTexture = null;
  function resize() {
    const limit = device.limits.maxTextureDimension2D;
    const cssWidth = Math.max(canvas.clientWidth, 1);
    const cssHeight = Math.max(canvas.clientHeight, 1);
    // 高解像度画面では総画素数を抑えて操作の軽さを保つ
    const scale = Math.min(
      window.devicePixelRatio || 1, 2,
      Math.sqrt(4e6 / (cssWidth * cssHeight)));
    const width = clamp(Math.round(cssWidth * scale), 1, limit);
    const height = clamp(Math.round(cssHeight * scale), 1, limit);
    if (colorTexture && canvas.width === width && canvas.height === height) return;

    canvas.width = width;
    canvas.height = height;
    if (colorTexture) colorTexture.destroy();
    if (depthTexture) depthTexture.destroy();
    const target = (textureFormat) => device.createTexture({
      size: [width, height],
      sampleCount: SAMPLES,
      format: textureFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    colorTexture = target(format);
    depthTexture = target(DEPTH_FORMAT);
  }

  // ── カメラ ──
  const TAN_HALF = Math.tan((32 * Math.PI) / 360);
  const goal = { yaw: 0.22, pitch: 0.17, zoom: 1 };
  const view = { ...goal };

  function updateScene() {
    const aspect = canvas.width / canvas.height;
    // 縦長の画面では横幅に収まる距離まで下がる
    const distance = 5.6 * view.zoom * Math.max(1, 1 / aspect);
    // 近づくほど顔を中心に見る
    const target = [0, 1.0 + 0.42 * smoothstep(1, 0.45, view.zoom), 0];
    // 視点が床下に潜らないようにする
    const lowest = Math.asin(clamp((0.2 - target[1]) / distance, -1, 1));
    const pitch = Math.max(view.pitch, lowest);
    const eye = add(target, mul([
      Math.sin(view.yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(view.yaw) * Math.cos(pitch),
    ], distance));
    const basis = cameraBasis(eye, target);

    sceneData.set(matMul(perspective(TAN_HALF, aspect, 0.1, 60), viewMatrix(eye, basis)), 0);
    sceneData.set(lightViewProj, 16);
    sceneData.set(eye, 32);
    sceneData.set(mul(basis.right, TAN_HALF * aspect), 36);
    sceneData.set(mul(basis.up, TAN_HALF), 40);
    sceneData.set(basis.forward, 44);
    sceneData.set(light, 48);
    sceneData.set([canvas.width, canvas.height], 52);
    device.queue.writeBuffer(sceneBuffer, 0, sceneData);
  }

  // ── 描画 ──
  function drawMesh(pass, pipeline, mesh, instances = 1) {
    pass.setPipeline(pipeline);
    pass.setVertexBuffer(0, mesh.vertices);
    pass.setIndexBuffer(mesh.indices, 'uint32');
    pass.drawIndexed(mesh.count, instances);
  }

  let shadowReady = false;
  function draw() {
    resize();
    updateScene();
    const encoder = device.createCommandEncoder();

    // 形も光源も動かないので、影は最初の一度だけ描く
    if (!shadowReady) {
      const pass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView,
          depthClearValue: 1,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
        },
      });
      pass.setBindGroup(0, sceneGroup);
      drawMesh(pass, shadowSolid, props);
      drawMesh(pass, shadowFur, cat);
      pass.end();
      shadowReady = true;
    }

    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorTexture.createView(),
        resolveTarget: context.getCurrentTexture().createView(),
        clearValue: { r: 0.2, g: 0.3, b: 0.3, a: 1 },
        loadOp: 'clear',
        storeOp: 'discard',
      }],
      depthStencilAttachment: {
        view: depthTexture.createView(),
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: 'discard',
      },
    });
    pass.setBindGroup(0, sceneGroup);
    pass.setBindGroup(1, shadowGroup);
    pass.setPipeline(skyPipeline);
    pass.draw(3);
    drawMesh(pass, solidPipeline, props);
    drawMesh(pass, furPipeline, cat, SHELLS);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  // 視点が動いている間だけ描画する
  let frameId = 0;
  let lastTime = 0;
  function requestDraw() {
    if (!frameId) frameId = requestAnimationFrame(frame);
  }
  function frame(time) {
    frameId = 0;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    const ease = 1 - Math.exp(-dt * 14);
    let moving = false;
    for (const key of ['yaw', 'pitch', 'zoom']) {
      const rest = goal[key] - view[key];
      if (Math.abs(rest) > 0.0004) {
        view[key] += rest * ease;
        moving = true;
      } else {
        view[key] = goal[key];
      }
    }
    draw();
    lastTime = moving ? time : 0;
    if (moving) requestDraw();
  }

  // ── 操作 ──
  const pointers = new Map();
  const setZoom = (z) => { goal.zoom = clamp(z, 0.45, 1.8); };
  const pinchDistance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size === 2 ? pinchDistance() : 0;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 1) {
      const speed = 4.2 / Math.max(Math.min(canvas.clientWidth, canvas.clientHeight), 1);
      goal.yaw -= dx * speed;
      goal.pitch = clamp(goal.pitch + dy * speed, -0.1, 1.4);
    } else if (pointers.size === 2) {
      setZoom(goal.zoom * before / Math.max(pinchDistance(), 1));
    }
    requestDraw();
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    setZoom(goal.zoom * Math.exp(clamp(e.deltaY * unit, -240, 240) * 0.0012));
    requestDraw();
  }, { passive: false });

  new ResizeObserver(requestDraw).observe(canvas);
  window.addEventListener('resize', requestDraw);
  requestDraw();
}

main().catch((error) => {
  console.error(error);
  showMessage(`WebGPU の初期化中に問題が発生しました。\n${error.message || error}`);
});
