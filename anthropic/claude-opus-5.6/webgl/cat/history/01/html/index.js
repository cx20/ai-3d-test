"use strict";

/*
 * 茶トラの子猫 — 生の WebGL 2 / GLSL ES 3.00
 *  1. 距離関数で猫の形を定義し、CPU 上の Surface Nets でメッシュ化
 *  2. シェルファー（法線方向に重ねた層）で毛並みを描画
 *  3. 目・鼻・首輪・鈴・ひげ・毛糸玉は手続き生成メッシュ
 */

const canvas = document.getElementById("gl");
const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
if (!gl) throw new Error("WebGL 2 is required.");

// ---------------------------------------------------------------- ベクトル・行列

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => scale(a, 1 / (Math.sqrt(dot(a, a)) || 1));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const len2 = (x, y) => Math.sqrt(x * x + y * y);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ]);
}

function orthographic(size, near, far) {
  return new Float32Array([
    1 / size, 0, 0, 0,
    0, 1 / size, 0, 0,
    0, 0, 2 / (near - far), 0,
    0, 0, (far + near) / (near - far), 1,
  ]);
}

function lookAt(eye, target) {
  const forward = normalize(sub(target, eye));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const matrix = new Float32Array([
    right[0], up[0], -forward[0], 0,
    right[1], up[1], -forward[1], 0,
    right[2], up[2], -forward[2], 0,
    -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
  ]);
  return { matrix, right, up, forward };
}

let seed = 20240517;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function catmullRom(points, count) {
  const out = [];
  const last = points.length - 1;
  for (let i = 0; i <= count; i++) {
    const u = (i / count) * last;
    const k = Math.min(last - 1, Math.floor(u));
    const t = u - k;
    const p0 = points[Math.max(0, k - 1)];
    const p1 = points[k];
    const p2 = points[k + 1];
    const p3 = points[Math.min(last, k + 2)];
    out.push([0, 1, 2].map((a) =>
      0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t +
        (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t +
        (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)));
  }
  return out;
}

// ---------------------------------------------------------------- 猫の距離関数

const HEAD = [0, 2.02, 0.22];
const EYE = [0.25, 0.03, 0.385]; // 頭のローカル座標（左右対称）
const EYE_RADIUS = 0.18;

function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a, b, k) => -smin(-a, -b, k);

function ellipsoid(x, y, z, cx, cy, cz, rx, ry, rz) {
  x = (x - cx) / rx;
  y = (y - cy) / ry;
  z = (z - cz) / rz;
  const k0 = len3(x, y, z);
  const k1 = len3(x / rx, y / ry, z / rz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}

let capsuleT = 0; // 直近に評価したカプセル上の位置
function capsule(x, y, z, a, b, ra, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  x -= a[0]; y -= a[1]; z -= a[2];
  const t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  capsuleT = t;
  return len3(x - dx * t, y - dy * t, z - dz * t) - (ra + (rb - ra) * t);
}

// 目の開口部。二つの円の交差によるアーモンド形で、目尻が少し上がる。
function almond(x, y) {
  const c = Math.cos(0.18), s = Math.sin(0.18);
  const u = x * c + y * s;
  const v = Math.abs(-x * s + y * c);
  return len2(u, v + 0.0336) - 0.1587;
}

const EAR_BASE = [0.35, 0.33, -0.02];
const EAR_UP = normalize([0.3, 1, -0.08]);
const EAR_RIGHT = normalize(cross(EAR_UP, [0.35, 0, 1]));
const EAR_FRONT = cross(EAR_RIGHT, EAR_UP);
const EAR_FLATTEN = 1.9;
const EAR_A = [0, 0, 0], EAR_B = [0, 0.5, 0];
const EAR_IN_A = [0, 0.06, 0], EAR_IN_B = [0, 0.41, 0];

function earCoordinates(ax, y, z) {
  const p = [ax - EAR_BASE[0], y - EAR_BASE[1], z - EAR_BASE[2]];
  return [dot(p, EAR_RIGHT), dot(p, EAR_UP), dot(p, EAR_FRONT)];
}
const earOuter = (q) =>
  capsule(q[0], q[1], q[2] * EAR_FLATTEN, EAR_A, EAR_B, 0.23, 0.032) / EAR_FLATTEN;
const earInner = (q) =>
  capsule(q[0], q[1], (q[2] - 0.09) * EAR_FLATTEN, EAR_IN_A, EAR_IN_B, 0.155, 0.014) / EAR_FLATTEN;

const BRIDGE_A = [0, 0.1, 0.42], BRIDGE_B = [0, -0.06, 0.53];

function headField(x, y, z) {
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 0, 0, 0.62, 0.54, 0.53);
  d = smin(d, ellipsoid(ax, y, z, 0.3, -0.15, 0.17, 0.29, 0.24, 0.29), 0.14);
  d = smin(d, capsule(ax, y, z, BRIDGE_A, BRIDGE_B, 0.09, 0.07), 0.1);
  d = smin(d, ellipsoid(ax, y, z, 0.095, -0.185, 0.5, 0.135, 0.11, 0.13), 0.06);
  d = smin(d, len3(ax, y + 0.29, z - 0.43) - 0.1, 0.06);

  // まぶたの膨らみを足し、目の形にくり抜く
  const ex = ax - EYE[0], ey = y - EYE[1], ez = z - EYE[2];
  d = smin(d, len3(ex, ey, ez) - 0.2, 0.04);
  d = smax(d, -Math.max(almond(ex, ey), -ez), 0.02);

  const q = earCoordinates(ax, y, z);
  return smin(d, smax(earOuter(q), -earInner(q), 0.03), 0.06);
}

const NECK_A = [0, 1.2, 0.05], NECK_B = [0, 1.7, 0.15];
const LEG_A = [0.2, 0.95, 0.24], LEG_B = [0.19, 0.14, 0.46];

function bodyField(x, y, z) {
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 1.02, 0.08, 0.4, 0.48, 0.36);
  d = smin(d, ellipsoid(ax, y, z, 0, 0.55, -0.22, 0.52, 0.52, 0.52), 0.2);
  d = smin(d, capsule(ax, y, z, NECK_A, NECK_B, 0.29, 0.29), 0.12);
  d = smin(d, ellipsoid(ax, y, z, 0, 1.12, 0.3, 0.24, 0.3, 0.17), 0.12);
  d = smin(d, ellipsoid(ax, y, z, 0.42, 0.42, -0.1, 0.24, 0.38, 0.42), 0.1);

  let front = capsule(ax, y, z, LEG_A, LEG_B, 0.17, 0.115);
  front = smin(front, ellipsoid(ax, y, z, 0.19, 0.1, 0.54, 0.15, 0.11, 0.19), 0.05);
  let hind = ellipsoid(ax, y, z, 0.5, 0.1, 0.32, 0.14, 0.1, 0.27);
  for (let i = -1; i <= 1; i++) {
    const curve = 0.02 * i * i;
    front = smin(front, len3(ax - 0.19 - i * 0.088, y - 0.075, z - 0.69 + curve) - 0.057, 0.025);
    hind = smin(hind, len3(ax - 0.5 - i * 0.082, y - 0.07, z - 0.55 + curve) - 0.053, 0.025);
  }
  return smin(smin(d, front, 0.08), hind, 0.05);
}

const TAIL = catmullRom([
  [0, 0.3, -0.6], [0.28, 0.17, -0.86], [0.72, 0.15, -0.78], [1.0, 0.15, -0.38],
  [1.06, 0.16, 0.08], [0.98, 0.2, 0.42], [0.84, 0.33, 0.62],
], 24);
const tailRadius = (t) => lerp(0.13, 0.085, t);
let tailS = 0;

function tailField(x, y, z) {
  let best = 1e9;
  const n = TAIL.length - 1;
  for (let i = 0; i < n; i++) {
    const d = capsule(x, y, z, TAIL[i], TAIL[i + 1], tailRadius(i / n), tailRadius((i + 1) / n));
    if (d < best) {
      best = d;
      tailS = (i + capsuleT) / n;
    }
  }
  return best;
}

// 遠い部位は、距離の控えめな下限値で置き換えて計算を省く。
function catField(x, y, z) {
  let d = y > 2.25 ? y - 1.75 : bodyField(x, y, z);
  d = smin(d, y < 1 ? 1.5 - y : headField(x, y - HEAD[1], z - HEAD[2]), 0.1);
  let tail;
  if (y > 1.1) tail = y - 0.6;
  else if (x < -0.65) tail = -0.12 - x;
  else tail = tailField(x, y, z);
  return smin(d, tail, 0.08);
}

// ---------------------------------------------------------------- Surface Nets

function fieldNormal(field, p, e) {
  const [x, y, z] = p;
  return normalize([
    field(x + e, y, z) - field(x - e, y, z),
    field(x, y + e, z) - field(x, y - e, z),
    field(x, y, z + e) - field(x, y, z - e),
  ]);
}

function surfaceNets(field, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1;
  const ny = Math.ceil((hi[1] - lo[1]) / h) + 1;
  const nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const stepY = nx, stepZ = nx * ny;
  const values = new Float32Array(nx * ny * nz);

  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) {
      const row = j * stepY + k * stepZ;
      for (let i = 0; i < nx;) {
        const d = field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
        const run = Math.max(1, Math.floor((Math.abs(d) * 0.5) / h) - 1);
        for (const end = Math.min(nx, i + run); i < end; i++) values[row + i] = d;
      }
    }

  const corner = [];
  const edges = [];
  for (let c = 0; c < 8; c++) {
    corner.push((c & 1) + ((c >> 1) & 1) * stepY + ((c >> 2) & 1) * stepZ);
    for (const bit of [1, 2, 4]) if (!(c & bit)) edges.push([c, c | bit]);
  }

  const cellVertex = new Int32Array(values.length).fill(-1);
  const positions = [];
  const cells = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const at = i + j * stepY + k * stepZ;
        let inside = 0;
        for (let c = 0; c < 8; c++) if (values[at + corner[c]] < 0) inside++;
        if (inside === 0 || inside === 8) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (const [a, b] of edges) {
          const va = values[at + corner[a]], vb = values[at + corner[b]];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          for (let axis = 0; axis < 3; axis++)
            sum[axis] += lerp((a >> axis) & 1, (b >> axis) & 1, t);
          count++;
        }
        cellVertex[at] = positions.length;
        cells.push([i, j, k]);
        positions.push([
          lo[0] + (i + sum[0] / count) * h,
          lo[1] + (j + sum[1] / count) * h,
          lo[2] + (k + sum[2] / count) * h,
        ]);
      }

  const indices = [];
  const steps = [1, stepY, stepZ];
  for (const cell of cells) {
    const at = cell[0] + cell[1] * stepY + cell[2] * stepZ;
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      if (cell[u] === 0 || cell[v] === 0) continue;
      if (values[at] < 0 === values[at + steps[axis]] < 0) continue;
      const a = cellVertex[at];
      const b = cellVertex[at - steps[u]];
      const c = cellVertex[at - steps[u] - steps[v]];
      const d = cellVertex[at - steps[v]];
      if (Math.min(a, b, c, d) >= 0) indices.push(a, b, c, a, c, d);
    }
  }

  // 頂点を本来の曲面へ寄せ、滑らかな法線を求める
  const normals = positions.map((p, i) => {
    for (let pass = 0; pass < 2; pass++) {
      const n = fieldNormal(field, p, h * 0.35);
      p = sub(p, scale(n, clamp(field(p[0], p[1], p[2]), -h, h)));
    }
    positions[i] = p;
    return fieldNormal(field, p, h * 0.45);
  });
  return { positions, normals, indices };
}

// 三角形の向きを頂点法線に揃える
function fixWinding(vertices, indices, stride) {
  const read = (i, o) => [
    vertices[i * stride + o], vertices[i * stride + o + 1], vertices[i * stride + o + 2],
  ];
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
    const p = read(a, 0);
    const face = cross(sub(read(b, 0), p), sub(read(c, 0), p));
    const n = add(add(read(a, 3), read(b, 3)), read(c, 3));
    if (dot(face, n) < 0) {
      indices[t + 1] = c;
      indices[t + 2] = b;
    }
  }
}

// ---------------------------------------------------------------- 毛皮メッシュ

const collarHeight = (angle) => 1.42 - 0.07 * Math.cos(angle);

function furAttributes(p, n) {
  const [x, y, z] = p;
  const ax = Math.abs(x);
  const h = sub(p, HEAD);
  const headWeight = smoothstep(1.5, 1.66, y);
  let length = 0.068;
  let flow = [x * 0.3, -1, z < 0 ? -0.1 : 0.05];
  let inner = 0;
  let tailWeight = 0;

  if (headWeight < 1) {
    const chest = ellipsoid(ax, y, z, 0, 1.1, 0.42, 0.3, 0.38, 0.25);
    length = lerp(0.11, length, smoothstep(-0.12, 0.06, chest));
    length = lerp(0.022, length, smoothstep(0.12, 0.42, y + (z < 0.1 ? 0.4 : 0)));
    const angle = Math.atan2(x, z - 0.1);
    length *= lerp(0.3, 1, smoothstep(0.05, 0.15, Math.abs(y - collarHeight(angle))));

    if (y < 0.8) {
      const tail = tailField(x, y, z);
      tailWeight = smoothstep(0.05, 0.005, tail) * smoothstep(0.08, 0.2, tailS);
      const i = Math.min(TAIL.length - 2, Math.floor(tailS * (TAIL.length - 1)));
      const along = normalize(sub(TAIL[i + 1], TAIL[i]));
      flow = add(scale(normalize(flow), 1 - tailWeight), scale(along, tailWeight));
      length = lerp(length, 0.075, tailWeight);
    }
  }

  if (headWeight > 0) {
    let headLength = 0.048 + 0.03 * smoothstep(0.35, 0.55, ax) * smoothstep(0.15, -0.1, h[1]);
    const muzzle = len3(h[0] / 0.26, (h[1] + 0.17) / 0.2, (h[2] - 0.55) / 0.25);
    headLength = lerp(0.014, headLength, smoothstep(0.65, 1.35, muzzle));
    if (h[2] > 0.15) {
      const eye = almond(ax - EYE[0], h[1] - EYE[1]);
      headLength *= smoothstep(0.005, 0.11, eye);
    }
    const nose = len3(h[0], h[1] + 0.09, h[2] - 0.6);
    headLength *= smoothstep(0.05, 0.12, nose);

    let headFlow = normalize([h[0] * 1.3, h[1] + 0.08, h[2] - 0.75]);
    const q = earCoordinates(ax, h[1], h[2]);
    const ear = smoothstep(0.13, 0.25, q[1]) * smoothstep(0.05, 0.01, earOuter(q));
    inner = smoothstep(0.03, 0.008, Math.abs(earInner(q))) *
      smoothstep(0.08, 0.17, q[1]) * smoothstep(-0.03, 0.01, q[2]);
    headLength = lerp(headLength, 0.024, ear);
    headLength = lerp(headLength, 0.01, inner);
    const earFlow = [EAR_UP[0] * Math.sign(x), EAR_UP[1], EAR_UP[2]];
    headFlow = add(scale(headFlow, 1 - ear), scale(earFlow, ear));

    length = lerp(length, headLength, headWeight);
    flow = add(scale(normalize(flow), 1 - headWeight), scale(headFlow, headWeight));
  }

  flow = sub(flow, scale(n, dot(flow, n)));
  const magnitude = Math.sqrt(dot(flow, flow));
  flow = scale(flow, 1 / Math.max(magnitude, 0.25));

  let occlusion = 0;
  for (const [distance, weight] of [[0.08, 0.35], [0.2, 0.35], [0.4, 0.3]]) {
    const s = add(p, scale(n, distance));
    const d = Math.min(catField(s[0], s[1], s[2]), s[1]);
    occlusion += weight * clamp(1 - d / distance, 0, 1);
  }
  return [...flow, 1 - 0.85 * occlusion, tailS, tailWeight, inner, length];
}

const FUR_STRIDE = 14;
function buildFur() {
  const net = surfaceNets(catField, [-0.85, -0.08, -1.08], [1.27, 3.0, 0.86], 0.024);
  const vertices = new Float32Array(net.positions.length * FUR_STRIDE);
  net.positions.forEach((p, i) => {
    const n = net.normals[i];
    vertices.set([...p, ...n, ...furAttributes(p, n)], i * FUR_STRIDE);
  });
  fixWinding(vertices, net.indices, FUR_STRIDE);
  return { vertices, indices: new Uint32Array(net.indices) };
}

// ---------------------------------------------------------------- 小物のメッシュ

const MATTE = 0, EYEBALL = 1, NOSE = 2, COLLAR = 3, GOLD = 4, YARN = 5;
const YARN_CENTER = [-1.02, 0.37, 0.5];
const SOLID_STRIDE = 13;

function buildSolids() {
  const vertices = [];
  const indices = [];
  const vertexCount = () => vertices.length / SOLID_STRIDE;
  const vertex = (p, n, color, local, material) =>
    vertices.push(...p, ...n, ...color, ...local, material);

  // fn(u, v) は [位置, 法線, ローカル座標] を返す
  function grid(nu, nv, fn, color, material) {
    const base = vertexCount();
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const [p, n, local] = fn(i / nu, j / nv);
        vertex(p, n, color, local, material);
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = base + i * (nv + 1) + j;
        const b = a + nv + 1;
        indices.push(a, b, b + 1, a, b + 1, a + 1);
      }
  }

  function sphere(center, radius, color, material, detail = 32) {
    grid(detail, detail * 2, (u, v) => {
      const a = u * Math.PI, b = v * Math.PI * 2;
      const n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      return [add(center, scale(n, radius)), n, n];
    }, color, material);
  }

  function tube(points, radius, color, material, sides = 6) {
    const last = points.length - 1;
    const frames = [];
    let side = null;
    let travelled = 0;
    points.forEach((p, i) => {
      const tangent = normalize(sub(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]));
      if (!side) side = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      side = normalize(sub(side, scale(tangent, dot(side, tangent))));
      if (i > 0) {
        const step = sub(p, points[i - 1]);
        travelled += Math.sqrt(dot(step, step));
      }
      frames.push({ p, side, other: cross(tangent, side), travelled });
    });
    grid(last, sides, (u, v) => {
      const f = frames[Math.round(u * last)];
      const a = v * Math.PI * 2;
      const n = add(scale(f.side, Math.cos(a)), scale(f.other, Math.sin(a)));
      return [add(f.p, scale(n, radius(u))), n, [f.travelled, a, u]];
    }, color, material);
  }

  function ring(center, axisA, axisB, radius, thickness, color, material, segments, sides) {
    const points = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      points.push(add(center, add(
        scale(axisA, Math.cos(a) * radius), scale(axisB, Math.sin(a) * radius))));
    }
    tube(points, () => thickness, color, material, sides);
  }

  // 顔の正面から見た表面上の点（ワールド座標）
  function onFace(x, y, lift = 0) {
    let z = 0.95;
    for (let i = 0; i < 80; i++) {
      const d = headField(x, y, z);
      if (d < 0.001) break;
      z -= d * 0.7;
    }
    return add(HEAD, [x, y, z + lift]);
  }

  // 目
  for (const side of [-1, 1])
    sphere(add(HEAD, [side * EYE[0], EYE[1], EYE[2]]), EYE_RADIUS, [0.2, 0.5, 0.1], EYEBALL, 36);

  // 鼻
  const nose = onFace(0, -0.09);
  const noseField = (x, y, z) => {
    const ax = Math.abs(x - nose[0]);
    y -= nose[1];
    z -= nose[2];
    const top = len3(ax - 0.04, y - 0.018, z - 0.002) - 0.034;
    return smin(top, len3(ax, y + 0.028, z - 0.008) - 0.029, 0.05);
  };
  const noseNet = surfaceNets(noseField, sub(nose, [0.12, 0.1, 0.09]), add(nose, [0.12, 0.1, 0.09]), 0.009);
  const noseBase = vertexCount();
  noseNet.positions.forEach((p, i) =>
    vertex(p, noseNet.normals[i], [0.78, 0.27, 0.25], sub(p, nose), NOSE));
  for (const i of noseNet.indices) indices.push(noseBase + i);

  // 口
  const mouthColor = [0.17, 0.055, 0.04];
  const mouthLine = (points, width) => tube(
    catmullRom(points, 20).map((p) => onFace(p[0], p[1], 0.011)),
    (t) => width * (1 - 0.75 * t * t), mouthColor, MATTE, 6);
  mouthLine([[0, -0.13, 0], [0, -0.17, 0], [0, -0.215, 0]], 0.0075);
  for (const side of [-1, 1])
    mouthLine([[0, -0.212, 0], [side * 0.045, -0.248, 0], [side * 0.105, -0.252, 0],
      [side * 0.16, -0.215, 0]], 0.0085);

  // ひげと眉のひげ
  const whiskerColor = [0.95, 0.92, 0.86];
  function whisker(root, direction, length, droop) {
    const points = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      points.push(add(root, add(scale(direction, length * t), [0, -droop * t * t, -0.13 * t * t])));
    }
    tube(points, (t) => lerp(0.0058, 0.0012, t), whiskerColor, MATTE, 5);
  }
  for (const side of [-1, 1]) {
    [[0.13, -0.135, 0.24, 0.62], [0.155, -0.165, 0.09, 0.7],
      [0.15, -0.195, -0.05, 0.68], [0.13, -0.22, -0.19, 0.56]].forEach(([x, y, slope, length]) =>
      whisker(onFace(side * x, y, -0.01), normalize([side, slope, 0.22]), length, 0.09));
    [[0.2, 0.22, 0.32], [0.27, 0.21, 0.27]].forEach(([x, y, length], i) =>
      whisker(onFace(side * x, y, -0.01), normalize([side * (0.35 + i * 0.3), 1, 0.65]), length, 0.05));
  }

  // 耳の中の柔らかい毛
  for (const side of [-1, 1])
    for (let i = 0; i < 18; i++) {
      const s = i / 17;
      const earPoint = (a, b, c) => {
        const p = add(EAR_BASE, add(scale(EAR_RIGHT, a),
          add(scale(EAR_UP, b), scale(EAR_FRONT, c))));
        return add(HEAD, [p[0] * side, p[1], p[2]]);
      };
      const a = lerp(-0.13, 0.05, s) + random() * 0.015;
      const b = lerp(0.2, 0.1, s) + random() * 0.02;
      const reach = 0.13 + random() * 0.09;
      tube(catmullRom([
        earPoint(a, b, 0.035),
        earPoint(a + 0.035, b + reach * 0.5, 0.085),
        earPoint(a + 0.075, b + reach, 0.075),
      ], 8), (t) => 0.0055 * (1 - t) + 0.0006, [0.93, 0.8, 0.64], MATTE, 5);
    }

  // 首輪：首の表面に沿わせた帯
  function neckRadius(angle, y) {
    let r = 0.75;
    for (let i = 0; i < 80; i++) {
      const d = catField(Math.sin(angle) * r, y, 0.1 + Math.cos(angle) * r);
      if (d < 0.001) break;
      r -= d * 0.7;
    }
    return r;
  }
  const collarSegments = 120;
  let radii = Array.from({ length: collarSegments }, (_, i) => {
    const a = (i / collarSegments) * Math.PI * 2;
    return neckRadius(a, collarHeight(a));
  });
  for (let pass = 0; pass < 6; pass++)
    radii = radii.map((r, i) =>
      (radii[(i + collarSegments - 1) % collarSegments] + 2 * r + radii[(i + 1) % collarSegments]) / 4);
  grid(collarSegments, 20, (u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI * 2;
    const outward = [Math.sin(a), 0, Math.cos(a)];
    const r = radii[Math.round(u * collarSegments) % collarSegments] + 0.03 + Math.cos(b) * 0.022;
    const p = add([0, collarHeight(a) + Math.sin(b) * 0.056, 0.1], scale(outward, r));
    const n = normalize(add(scale(outward, Math.cos(b) / 0.022), [0, Math.sin(b) / 0.056, 0]));
    return [p, n, [u, Math.sin(b), Math.cos(b)]];
  }, [0.68, 0.018, 0.025], COLLAR);

  // 金の鈴
  const gold = [1.0, 0.66, 0.2];
  const bellY = 1.215;
  const bell = [0, bellY, 0.1 + Math.max(neckRadius(0, bellY) + 0.12, radii[0] + 0.08)];
  sphere(bell, 0.112, gold, GOLD, 32);
  ring(bell, [1, 0, 0], [0, 0, 1], 0.112, 0.011, gold, GOLD, 56, 8);
  ring(add(bell, [0, 0.128, -0.012]), [0, 1, 0], [0, 0, 1], 0.03, 0.009, gold, GOLD, 24, 8);

  // 毛糸玉：向きの違う束を巻き重ねる
  const yarnColor = [0.055, 0.22, 0.5];
  sphere(YARN_CENTER, 0.318, scale(yarnColor, 0.45), MATTE, 24);
  for (let bundle = 0; bundle < 17; bundle++) {
    const height = 1 - (2 * (bundle + 0.5)) / 17;
    const turn = bundle * 2.39996 + random() * 0.4;
    const flat = Math.sqrt(1 - height * height);
    const axis = [Math.cos(turn) * flat, height, Math.sin(turn) * flat];
    const a = normalize(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const b = cross(axis, a);
    const radius = 0.323 + (bundle % 4) * 0.0085;
    const shift = (random() - 0.5) * 0.16;
    for (let strand = -3; strand <= 3; strand++) {
      const offset = shift + strand * 0.036;
      const tint = scale(yarnColor, 0.88 + random() * 0.28);
      ring(add(YARN_CENTER, scale(axis, offset)), a, b,
        Math.sqrt(radius * radius - offset * offset), 0.0195, tint, YARN, 52, 6);
    }
  }
  tube(catmullRom([
    [-1.0, 0.03, 0.62], [-0.86, 0.024, 0.86], [-0.58, 0.022, 1.02], [-0.22, 0.022, 0.93],
    [0.08, 0.022, 1.06], [0.36, 0.022, 1.12], [0.52, 0.022, 0.98],
  ], 90), (t) => 0.02 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 40))), yarnColor, YARN, 8);

  fixWinding(vertices, indices, SOLID_STRIDE);
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

// ---------------------------------------------------------------- シェーダー

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
`;

// 頭のかしげ、呼吸、しっぽの先の動き。影の描画とも共有する。
const POSE = `
uniform float uTime;
void pose(inout vec3 p, inout vec3 n) {
  float breath = smoothstep(0.5, 0.9, p.y) * (1.0 - smoothstep(1.3, 1.6, p.y));
  p.xz *= 1.0 + 0.007 * breath * sin(uTime * 1.8);
  float tip = smoothstep(0.0, 0.65, p.z) * smoothstep(0.68, 0.82, p.x) * (1.0 - smoothstep(0.6, 0.9, p.y));
  p.y += tip * 0.045 * (1.0 + sin(uTime * 1.3));
  p.x += tip * 0.03 * sin(uTime * 0.9);

  float w = smoothstep(1.45, 1.72, p.y);
  float roll = w * (0.06 + 0.022 * sin(uTime * 0.7));
  float yaw = w * 0.05 * sin(uTime * 0.43);
  mat2 a = mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
  mat2 b = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw));
  vec3 pivot = vec3(0.0, 1.5, 0.1);
  p -= pivot;
  p.xy = a * p.xy;
  n.xy = a * n.xy;
  p.xz = b * p.xz;
  n.xz = b * n.xz;
  p += pivot;
}
`;

const LIGHTING = `
uniform mat4 uLightVP;
uniform sampler2DShadow uShadow;
uniform vec3 uEye;
const vec3 KEY = normalize(vec3(-0.5, 0.95, 0.75));
const vec3 RIM = normalize(vec3(0.65, 0.5, -0.8));
const vec3 KEY_COLOR = vec3(1.62, 1.47, 1.25);
const vec3 RIM_COLOR = vec3(0.75, 0.88, 1.0);
const vec2 DISK[8] = vec2[8](
  vec2(-0.33, -0.12), vec2(0.28, 0.35), vec2(0.62, -0.31), vec2(-0.59, 0.51),
  vec2(-0.12, 0.89), vec2(0.09, -0.81), vec2(-0.86, -0.38), vec2(0.93, 0.25));

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x),
        mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
        mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float shadowAt(vec3 p, float radius) {
  vec4 clip = uLightVP * vec4(p, 1.0);
  vec3 c = clip.xyz / clip.w * 0.5 + 0.5;
  if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
  float a = hash13(vec3(gl_FragCoord.xy, 7.0)) * 6.2832;
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  float sum = 0.0;
  for (int i = 0; i < 8; i++)
    sum += texture(uShadow, vec3(c.xy + turn * DISK[i] * radius, c.z - 0.0015));
  return sum / 8.0;
}
vec3 ambient(vec3 n) {
  return mix(vec3(0.34, 0.27, 0.22), vec3(0.50, 0.55, 0.60), n.y * 0.5 + 0.5);
}
vec3 environment(vec3 d) {
  vec3 c = mix(vec3(0.24, 0.16, 0.10), vec3(0.58, 0.68, 0.70), smoothstep(-0.35, 0.5, d.y));
  c += vec3(3.4, 3.1, 2.6) * smoothstep(0.80, 0.93, dot(d, KEY));
  c += vec3(0.9, 1.1, 1.3) * smoothstep(0.72, 0.9, dot(d, RIM));
  return c;
}
vec3 display(vec3 c) {
  c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  return c + (hash13(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;
}
`;

const FUR_VS = `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aFlow;
layout(location = 3) in vec4 aData;
uniform mat4 uViewProjection;
uniform float uShells;
out vec3 vWorld;
out vec3 vRest;
out vec3 vRestNormal;
out vec3 vNormal;
out vec3 vStrand;
out vec4 vData;
out float vLayer;
out float vAo;
${POSE}
void main() {
  // 外側の層から描き、奥の層を深度テストで省く
  float layer = 1.0 - float(gl_InstanceID) / (uShells - 1.0);
  float lift = layer * (1.0 - 0.25 * layer);
  vec3 p = aPosition + (aNormal * lift + aFlow.xyz * layer * layer * 0.9) * aData.w;
  vec3 n = aNormal;
  pose(p, n);
  vWorld = p;
  vRest = aPosition;
  vRestNormal = aNormal;
  vNormal = n;
  vStrand = aNormal * (1.0 - 0.5 * layer) + aFlow.xyz * (0.25 + 1.8 * layer);
  vData = aData;
  vLayer = layer;
  vAo = aFlow.w;
  gl_Position = uViewProjection * vec4(p, 1.0);
}`;

const FUR_FS = `${HEADER}
in vec3 vWorld;
in vec3 vRest;
in vec3 vRestNormal;
in vec3 vNormal;
in vec3 vStrand;
in vec4 vData;
in float vLayer;
in float vAo;
uniform float uAlphaCut;
out vec4 outColor;
${LIGHTING}
const float DENSITY = 88.0;
const vec3 HEAD = vec3(${HEAD.map((v) => v.toFixed(3)).join(", ")});
const vec3 EYE = vec3(${EYE.map((v) => v.toFixed(3)).join(", ")});

float almond(vec2 p) {
  float c = cos(0.18), s = sin(0.18);
  p = vec2(p.x * c + p.y * s, abs(-p.x * s + p.y * c));
  return length(p + vec2(0.0, 0.0336)) - 0.1587;
}

vec3 coat(vec3 p, vec3 n) {
  const vec3 ORANGE = vec3(0.76, 0.29, 0.065);
  const vec3 GOLDEN = vec3(0.86, 0.43, 0.14);
  const vec3 STRIPE = vec3(0.37, 0.085, 0.014);
  const vec3 CREAM = vec3(0.92, 0.66, 0.39);
  const vec3 WHITE = vec3(0.94, 0.89, 0.81);
  float ax = abs(p.x);
  float broad = noise(p * 5.0 + 3.0);
  float fine = noise(p * 15.0);
  float wobble = broad - 0.5 + (fine - 0.5) * 0.25;
  vec3 h = p - HEAD;
  float head = smoothstep(1.50, 1.62, p.y);
  float tail = vData.y;

  // 胴と脚の縞、背中の濃い線
  float stripe = smoothstep(0.0, 0.55, sin((p.y - 0.38 * p.z + wobble * 0.17) * 31.0) + (fine - 0.5) * 0.5);
  stripe *= 0.65 + 0.35 * smoothstep(0.25, 0.6, broad);
  float spine = smoothstep(0.09, 0.03, ax + wobble * 0.04) * smoothstep(0.0, -0.4, n.z);
  stripe = max(stripe, spine);
  float rings = smoothstep(-0.05, 0.45, sin(vData.x * 52.0 + wobble * 1.6));
  rings = max(rings, smoothstep(0.93, 0.97, vData.x));
  stripe = mix(stripe, rings, tail);

  // 額の M 字と頬の縞
  float forehead = smoothstep(0.05, 0.5, cos((ax + wobble * 0.025) * (50.0 - 16.0 * h.y)));
  forehead *= smoothstep(0.15 + 0.10 * smoothstep(0.05, 0.2, ax), 0.27, h.y);
  forehead *= smoothstep(0.37, 0.29, ax) * smoothstep(0.60, 0.50, h.y);
  float cheek = smoothstep(0.05, 0.5, sin((h.y + 0.3 * (ax - 0.4) + wobble * 0.06) * 41.0 + 0.8));
  float cheekArea = smoothstep(0.37, 0.46, ax) * smoothstep(0.18, 0.08, h.y);
  cheekArea = max(cheekArea, smoothstep(0.0, -0.2, h.z) * smoothstep(0.22, 0.1, h.y));
  stripe = mix(stripe, max(forehead, cheek * cheekArea), head);

  vec3 color = mix(ORANGE, GOLDEN, 0.15 + 0.7 * fine);
  color = mix(color, STRIPE, stripe * 0.88);

  // 白い胸、足先、口元
  float bib = length((p - vec3(0.0, 1.03, 0.45)) / vec3(0.30, 0.50, 0.34)) + wobble * 0.22;
  float white = smoothstep(1.06, 0.88, bib);
  float inner = smoothstep(0.17, 0.08, ax) * smoothstep(0.05, 0.25, p.z);
  white = max(white, inner * (1.0 - smoothstep(0.9, 1.2, p.y)));
  float sock = mix(0.21, 0.36, smoothstep(0.36, 0.30, ax)) + wobble * 0.09;
  white = max(white, smoothstep(sock + 0.02, sock - 0.02, p.y) * smoothstep(0.07, 0.16, p.z));
  white *= 1.0 - tail;
  float muzzle = length((h - vec3(0.0, -0.22, 0.48)) / vec3(0.27, 0.17, 0.30)) + wobble * 0.12;
  float faceWhite = smoothstep(1.08, 0.88, muzzle);
  faceWhite = max(faceWhite, smoothstep(-0.27, -0.33, h.y) * smoothstep(0.05, 0.2, h.z));
  white = mix(white, faceWhite, head);

  if (h.z > 0.15 && head > 0.5) {
    float eye = almond(vec2(ax - EYE.x, h.y - EYE.y));
    color = mix(color, CREAM, 0.75 * smoothstep(0.085, 0.035, eye));
    color = mix(color, WHITE, white);
    color = mix(color, vec3(0.045, 0.018, 0.012), smoothstep(0.027, 0.012, eye));
    white = 0.0;
  }
  color = mix(color, WHITE, white);
  return mix(color, vec3(0.86, 0.40, 0.33), vData.z * 0.85);
}

void main() {
  vec3 restNormal = normalize(vRestNormal);
  vec3 q = vRest * DENSITY;
  vec3 cell = floor(q);
  vec3 random = hash33(cell);
  float aa = clamp(length(fwidth(q)) * 0.5, 0.04, 0.6);
  float alpha = 1.0;
  if (vLayer > 0.001) {
    vec3 f = fract(q) - 0.5 - (random - 0.5) * 0.5;
    f -= restNormal * dot(f, restNormal);
    float clump = noise(vRest * 19.0);
    float height = mix(0.5, 1.0, random.x) * mix(0.68, 1.0, clump);
    float radius = 0.66 * (1.0 - vLayer / height);
    if (radius <= 0.0) discard;
    alpha = smoothstep(-aa, aa, radius - length(f));
    if (alpha < uAlphaCut) discard;
  }

  // 一本の毛には根元から先まで同じ色を使う
  vec3 albedo = coat((cell + 0.5) / DENSITY, restNormal);
  albedo *= 0.84 + 0.32 * random.y;

  vec3 n = normalize(vNormal);
  vec3 view = normalize(uEye - vWorld);
  vec3 strand = normalize(vStrand);
  float shadow = shadowAt(vWorld + n * 0.035, 0.006);
  float diffuse = clamp((dot(n, KEY) + 0.28) / 1.28, 0.0, 1.0);
  float furry = smoothstep(0.008, 0.04, vData.w);
  float depth = mix(1.0, mix(0.48, 1.12, vLayer), furry);

  vec3 light = KEY_COLOR * diffuse * mix(0.12, 1.0, shadow);
  light += ambient(n) * vAo;
  light += RIM_COLOR * 0.28 * max(dot(n, RIM), 0.0) * vAo;
  vec3 color = albedo * light * depth * mix(0.8, 1.0, vAo);

  float th = dot(strand, normalize(KEY + view));
  float gloss = pow(sqrt(max(0.0, 1.0 - th * th)), 42.0);
  color += (albedo * 0.6 + 0.12) * gloss * 0.22 * diffuse * shadow * vLayer * furry;
  float edge = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 3.0);
  float back = 0.18 + 0.9 * smoothstep(-0.2, 0.8, dot(n, RIM));
  color += (albedo + 0.06) * RIM_COLOR * edge * back * vLayer * vAo * furry;
  outColor = vec4(display(color), alpha);
}`;

const SOLID_VS = `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec3 aLocal;
layout(location = 4) in float aMaterial;
uniform mat4 uViewProjection;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vColor;
out vec3 vLocal;
flat out int vMaterial;
${POSE}
void main() {
  vec3 p = aPosition, n = aNormal;
  pose(p, n);
  vWorld = p;
  vNormal = n;
  vColor = aColor;
  vLocal = aLocal;
  vMaterial = int(aMaterial + 0.5);
  gl_Position = uViewProjection * vec4(p, 1.0);
}`;

const SOLID_FS = `${HEADER}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vColor;
in vec3 vLocal;
flat in int vMaterial;
out vec4 outColor;
${LIGHTING}
vec3 iris(vec2 p) {
  float r = length(p);
  float angle = atan(p.y, p.x);
  float fibres = noise(vec3(cos(angle) * 11.0, sin(angle) * 11.0, r * 3.0));
  float threads = noise(vec3(cos(angle) * 30.0, sin(angle) * 30.0, r * 5.0));
  vec3 c = mix(vec3(0.62, 0.66, 0.13), vec3(0.14, 0.50, 0.12), smoothstep(0.25, 0.60, r));
  c *= 0.65 + 0.45 * fibres + 0.35 * threads;
  c *= 1.15 - 0.45 * smoothstep(-0.3, 0.6, p.y);
  c = mix(c, vec3(0.015, 0.06, 0.025), smoothstep(0.62, 0.79, r));
  c = mix(c, vec3(0.05, 0.03, 0.02), smoothstep(0.79, 0.84, r));
  float pupil = length(p / vec2(0.27, 0.50));
  return mix(vec3(0.004), c, smoothstep(0.94, 1.06, pupil));
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(uEye - vWorld);
  vec3 halfway = normalize(KEY + view);
  float shadow = shadowAt(vWorld + n * 0.015, 0.005);
  float diffuse = clamp((dot(n, KEY) + 0.15) / 1.15, 0.0, 1.0);
  float fresnel = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 5.0);
  float nh = max(dot(n, halfway), 0.0);
  float ground = mix(0.45, 1.0, smoothstep(0.0, 0.35, vWorld.y));
  vec3 albedo = vColor;
  vec3 extra = vec3(0.0);

  if (vMaterial == ${EYEBALL}) {
    vec3 local = normalize(vLocal);
    vec3 c = iris(local.xy);
    if (local.z < 0.0) c = vec3(0.03);
    float lid = 1.0 - 0.45 * smoothstep(0.30, 0.68, local.y);
    vec3 color = c * (0.85 + 0.75 * diffuse * mix(0.5, 1.0, shadow)) * lid;
    color += environment(reflect(-view, n)) * (0.018 + 0.25 * fresnel);
    color += vec3(2.6, 2.5, 2.3) * smoothstep(0.979, 0.988, nh);
    vec3 fill = normalize(normalize(vec3(0.6, -0.25, 0.8)) + view);
    color += vec3(0.35, 0.42, 0.45) * smoothstep(0.982, 0.995, dot(n, fill));
    outColor = vec4(display(color), 1.0);
    return;
  }
  if (vMaterial == ${GOLD}) {
    vec3 local = normalize(vLocal);
    vec3 color = vColor * environment(reflect(-view, n)) * mix(0.65, 1.0, shadow);
    color += vColor * vec3(0.20, 0.17, 0.12) + vColor * diffuse * 0.22 * shadow;
    color += vec3(2.5, 2.1, 1.3) * pow(nh, 180.0) * shadow;
    // 鈴の球だけはローカル座標が単位ベクトルになる
    if (abs(length(vLocal) - 1.0) < 0.02) {
      float slit = max(abs(local.x) - 0.055, local.y + 0.22);
      float hole = length(local - normalize(vec3(0.0, -0.27, 0.96))) - 0.14;
      float holeBack = length(local - normalize(vec3(0.0, -0.27, -0.96))) - 0.14;
      float cut = min(slit, min(hole, holeBack));
      color *= 1.0 - 0.45 * smoothstep(0.07, 0.02, cut);
      color = mix(color, vec3(0.018, 0.010, 0.005), smoothstep(0.012, -0.012, cut));
    }
    outColor = vec4(display(color), 1.0);
    return;
  }
  if (vMaterial == ${NOSE}) {
    vec2 nostril = (vec2(abs(vLocal.x), vLocal.y) - vec2(0.043, -0.004)) / vec2(0.017, 0.010);
    albedo *= mix(0.22, 1.0, smoothstep(0.6, 1.3, length(nostril)));
    albedo *= 0.9 + 0.2 * noise(vLocal * 260.0);
    extra = vec3(0.55) * pow(nh, 45.0) * shadow + 0.12 * fresnel;
  } else if (vMaterial == ${COLLAR}) {
    float weave = noise(vec3(vLocal.x * 420.0, vLocal.y * 14.0, 0.0));
    albedo *= 0.82 + 0.32 * weave;
    float row = smoothstep(0.10, 0.05, abs(abs(vLocal.y) - 0.68)) * step(0.0, vLocal.z);
    float dash = smoothstep(-0.1, 0.15, sin(vLocal.x * 6.28318 * 46.0));
    albedo = mix(albedo, vec3(0.88, 0.62, 0.38), row * dash * 0.85);
    extra = vec3(0.24, 0.16, 0.14) * pow(nh, 26.0) * shadow;
  } else if (vMaterial == ${YARN}) {
    float twist = sin(vLocal.x * 170.0 + vLocal.y * 2.0);
    albedo *= 0.80 + 0.26 * twist;
    albedo *= 0.88 + 0.24 * noise(vWorld * 150.0);
    float rim = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 2.5);
    extra = albedo * rim * 0.8 + vec3(0.03, 0.045, 0.06) * rim;
  }
  vec3 light = KEY_COLOR * diffuse * mix(0.08, 1.0, shadow);
  light += ambient(n) * ground + RIM_COLOR * 0.35 * max(dot(n, RIM), 0.0);
  outColor = vec4(display(albedo * light + extra), 1.0);
}`;

const DEPTH_VS = `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
uniform mat4 uLightVP;
${POSE}
void main() {
  vec3 p = aPosition, n = aNormal;
  pose(p, n);
  gl_Position = uLightVP * vec4(p, 1.0);
}`;

const DEPTH_FS = `${HEADER}
void main() {}`;

const STAGE_VS = `${HEADER}
out vec2 vNdc;
void main() {
  vNdc = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(vNdc, 1.0, 1.0);
}`;

const STAGE_FS = `${HEADER}
in vec2 vNdc;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
out vec4 outColor;
${LIGHTING}
float blob(vec2 p, vec2 center, vec2 size) {
  vec2 q = (p - center) / size;
  return exp(-dot(q, q));
}
void main() {
  vec3 ray = normalize(uForward + vNdc.x * uRight + vNdc.y * uUp);
  vec3 horizon = vec3(0.35, 0.49, 0.47);
  vec3 color = mix(horizon, vec3(0.13, 0.24, 0.26), smoothstep(0.0, 0.75, ray.y));
  color += vec3(0.16, 0.13, 0.08) * exp(-dot(vNdc, vNdc) * 1.3);

  if (ray.y < -0.0005) {
    float t = -uEye.y / ray.y;
    vec3 p = uEye + ray * t;
    vec2 c = p.xz - vec2(-0.05, 0.12);
    float r = length(c);
    vec3 albedo = vec3(0.27, 0.36, 0.34);

    // 編み込みの丸いラグ
    const float RUG = 1.71;
    const float WIDTH = 0.09;
    float edge = smoothstep(RUG + 0.008, RUG - 0.008, r);
    float index = floor(r / WIDTH);
    float across = fract(r / WIDTH) - 0.5;
    float count = floor((index + 0.5) * WIDTH * 62.0) + 1.0;
    float direction = mod(index, 2.0) * 2.0 - 1.0;
    float braid = sin(atan(c.y, c.x) * count + direction * abs(across) * 7.0);
    float detail = exp(-t * 0.035);
    vec3 wool = vec3(0.69, 0.58, 0.44);
    if (index == 17.0 || index == 14.0) wool = vec3(0.24, 0.40, 0.40);
    if (index == 16.0) wool = vec3(0.62, 0.27, 0.15);
    wool *= 1.0 + 0.15 * braid * detail;
    wool *= 1.0 - 0.36 * smoothstep(0.32, 0.5, abs(across)) * detail;
    wool *= 0.9 + 0.2 * noise(p * 75.0);
    albedo = mix(albedo, wool, edge);
    albedo *= 1.0 - 0.32 * (1.0 - edge) * smoothstep(RUG + 0.14, RUG, r);

    float ao = 1.0;
    ao *= 1.0 - 0.72 * blob(p.xz, vec2(0.0, -0.12), vec2(0.66, 0.66));
    ao *= 1.0 - 0.45 * blob(p.xz, vec2(0.0, 0.50), vec2(0.52, 0.26));
    ao *= 1.0 - 0.75 * blob(p.xz, vec2(${YARN_CENTER[0].toFixed(3)}, ${YARN_CENTER[2].toFixed(3)}), vec2(0.21));
    ao *= 1.0 - 0.45 * blob(p.xz, vec2(1.0, -0.05), vec2(0.17, 0.48));
    ao *= 1.0 - 0.40 * blob(p.xz, vec2(0.55, -0.80), vec2(0.45, 0.17));

    float shadow = shadowAt(p + vec3(0.0, 0.004, 0.0), 0.011);
    vec3 light = KEY_COLOR * 0.70 * mix(0.10, 1.0, shadow) + ambient(vec3(0, 1, 0)) * ao;
    vec3 floorColor = albedo * light * mix(0.75, 1.0, ao);
    float fade = exp(-pow(r / 5.5, 2.0));
    color = mix(color, floorColor, fade);
  }
  color *= 1.0 - 0.13 * dot(vNdc, vNdc);
  outColor = vec4(display(color), 1.0);
}`;

// ---------------------------------------------------------------- WebGL の準備

function createProgram(vertexSource, fragmentSource) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(program, i);
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

function createMesh({ vertices, indices }, sizes) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const stride = sizes.reduce((a, b) => a + b, 0) * 4;
  let offset = 0;
  sizes.forEach((size, location) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
    offset += size * 4;
  });
  gl.bindVertexArray(null);
  return { vao, count: indices.length };
}

const furProgram = createProgram(FUR_VS, FUR_FS);
const solidProgram = createProgram(SOLID_VS, SOLID_FS);
const depthProgram = createProgram(DEPTH_VS, DEPTH_FS);
const stageProgram = createProgram(STAGE_VS, STAGE_FS);

const furMesh = createMesh(buildFur(), [3, 3, 4, 4]);
const solidMesh = createMesh(buildSolids(), [3, 3, 3, 3, 1]);
const emptyVao = gl.createVertexArray();

const SHADOW_SIZE = 2048;
const shadowTexture = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
const shadowFramebuffer = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFramebuffer);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTexture, 0);
gl.drawBuffers([gl.NONE]);
gl.readBuffer(gl.NONE);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

const lightTarget = [-0.05, 1.3, 0];
const lightEye = add(lightTarget, scale(normalize([-0.5, 0.95, 0.75]), 6));
const lightVP = multiply(orthographic(2.15, 1, 11), lookAt(lightEye, lightTarget).matrix);

const multisampled = gl.getParameter(gl.SAMPLES) > 1;
const SHELLS = 28;

// ---------------------------------------------------------------- 視点の操作

const FOV = (30 * Math.PI) / 180;
const TARGET = [-0.07, 1.4, 0];
const goal = { yaw: 0.17, pitch: 0.13, zoom: 1 };
const camera = { ...goal };
const pointers = new Map();

const setZoom = (zoom) => { goal.zoom = clamp(zoom, 0.38, 1.9); };
const pinchDistance = () => {
  const [a, b] = [...pointers.values()];
  return len2(a.x - b.x, a.y - b.y);
};

canvas.style.touchAction = "none";
canvas.style.cursor = "grab";

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  canvas.style.cursor = "grabbing";
});

canvas.addEventListener("pointermove", (event) => {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  const before = pointers.size === 2 ? pinchDistance() : 0;
  pointer.x = event.clientX;
  pointer.y = event.clientY;

  if (pointers.size === 1) {
    goal.yaw -= dx * 0.008;
    goal.pitch = clamp(goal.pitch + dy * 0.006, 0.0, 1.45);
  } else if (pointers.size === 2) {
    setZoom((goal.zoom * before) / Math.max(pinchDistance(), 1));
  }
});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  if (pointers.size === 0) canvas.style.cursor = "grab";
}
canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture", releasePointer);

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
  setZoom(goal.zoom * Math.exp(clamp(event.deltaY * unit, -300, 300) * 0.001));
}, { passive: false });

// ---------------------------------------------------------------- 描画

const MAX_PIXELS = 2.6e6;

function resize() {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const ratio = Math.min(
    window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)));
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function drawMesh(mesh, instances = 1) {
  gl.bindVertexArray(mesh.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0, instances);
}

function drawShadowMap(time) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFramebuffer);
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.5, 3);
  gl.useProgram(depthProgram.program);
  gl.uniformMatrix4fv(depthProgram.uniforms.uLightVP, false, lightVP);
  gl.uniform1f(depthProgram.uniforms.uTime, time);
  drawMesh(furMesh);
  drawMesh(solidMesh);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function useSceneProgram({ program, uniforms }, eye, viewProjection, time) {
  gl.useProgram(program);
  gl.uniform3fv(uniforms.uEye, eye);
  gl.uniformMatrix4fv(uniforms.uLightVP, false, lightVP);
  gl.uniform1i(uniforms.uShadow, 0);
  if (uniforms.uViewProjection)
    gl.uniformMatrix4fv(uniforms.uViewProjection, false, viewProjection);
  if (uniforms.uTime) gl.uniform1f(uniforms.uTime, time);
}

let previous = 0;

function render(milliseconds) {
  const time = milliseconds / 1000;
  const delta = Math.min(0.1, Math.max(0, time - previous));
  previous = time;
  resize();

  const ease = 1 - Math.exp(-delta * 12);
  for (const key of ["yaw", "pitch", "zoom"])
    camera[key] += (goal[key] - camera[key]) * ease;

  // 横幅が足りない縦長画面では、全身が収まるまでカメラを引く
  const aspect = canvas.width / canvas.height;
  const distance = 6.6 * Math.max(1, 0.94 / aspect) * camera.zoom;
  const eye = add(TARGET, scale([
    Math.sin(camera.yaw) * Math.cos(camera.pitch),
    Math.sin(camera.pitch),
    Math.cos(camera.yaw) * Math.cos(camera.pitch),
  ], distance));
  const view = lookAt(eye, TARGET);
  const viewProjection = multiply(perspective(FOV, aspect, 0.1, 60), view.matrix);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.depthMask(true);
  drawShadowMap(time);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 背景と床
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.depthMask(false);
  useSceneProgram(stageProgram, eye, viewProjection, time);
  const tangent = Math.tan(FOV / 2);
  gl.uniform3fv(stageProgram.uniforms.uRight, scale(view.right, tangent * aspect));
  gl.uniform3fv(stageProgram.uniforms.uUp, scale(view.up, tangent));
  gl.uniform3fv(stageProgram.uniforms.uForward, view.forward);
  gl.bindVertexArray(emptyVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  // 目・鼻・首輪・鈴・ひげ・毛糸玉
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.depthMask(true);
  useSceneProgram(solidProgram, eye, viewProjection, time);
  drawMesh(solidMesh);

  // 毛皮
  if (multisampled) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  useSceneProgram(furProgram, eye, viewProjection, time);
  gl.uniform1f(furProgram.uniforms.uShells, SHELLS);
  gl.uniform1f(furProgram.uniforms.uAlphaCut, multisampled ? 0.1 : 0.5);
  drawMesh(furMesh, SHELLS);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);

  gl.bindVertexArray(null);
  requestAnimationFrame(render);
}

requestAnimationFrame(render);
