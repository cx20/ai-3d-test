import {
  createEngine, createSceneContext, createArcRotateCamera, attachControl,
  setCameraLimits, createHemisphericLight, createDirectionalLight,
  createStandardMaterial, createSphere, createCylinder, createTorus,
  createMeshFromData, addToScene, registerScene, startEngine, resizeEngine,
} from "@babylonjs/lite";

/* ============================================================
 * 1. 数学ヘルパー
 * ============================================================ */
const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// 毎回同じ毛並みになるよう、シード付き乱数を使う
let seed = 20240607;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Catmull-Rom 曲線を等間隔の点列にする
function curve(points, count) {
  const out = [];
  const last = points.length - 1;
  for (let i = 0; i <= count; i++) {
    const s = (i / count) * last;
    const k = Math.min(last - 1, Math.floor(s));
    const t = s - k;
    const a = points[Math.max(0, k - 1)];
    const b = points[k];
    const c = points[k + 1];
    const d = points[Math.min(last, k + 2)];
    out.push([0, 1, 2].map((j) => 0.5 * (
      2 * b[j] + (c[j] - a[j]) * t +
      (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
      (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t
    )));
  }
  return out;
}

/* ============================================================
 * 2. 子猫の体を表す距離関数(左右対称、正面は -Z)
 * ============================================================ */
const HEAD = [0, 1.92, -0.2];
const BALL = { center: [-1.04, 0.32, -0.42], radius: 0.29 };
const collarY = (z) => 1.37 + 0.16 * z;

function smoothMin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function ellipsoid(x, y, z, e) {
  const px = (x - e[0]) / e[3];
  const py = (y - e[1]) / e[4];
  const pz = (z - e[2]) / e[5];
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / e[3];
  const qy = py / e[4];
  const qz = pz / e[5];
  return (k0 * (k0 - 1)) / (Math.sqrt(qx * qx + qy * qy + qz * qz) + 1e-6);
}

function capsule(x, y, z, a, b, ra, rb) {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const dx = px - bx * t;
  const dy = py - by * t;
  const dz = pz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - mix(ra, rb, t);
}

// [中心 x,y,z, 半径 x,y,z, なめらかに溶け合う幅]
const BODY_PARTS = [
  [0, 0.55, 0.30, 0.52, 0.55, 0.56, 0.01],    // 腰
  [0, 1.02, 0.08, 0.41, 0.64, 0.42, 0.25],    // 胴
  [0, 1.06, -0.14, 0.31, 0.42, 0.30, 0.15],   // 胸
  [0, 1.42, 0.0, 0.32, 0.25, 0.32, 0.12],     // 首
  [0.48, 0.42, 0.16, 0.25, 0.41, 0.44, 0.10], // 太もも
  [0.56, 0.115, -0.46, 0.14, 0.115, 0.18, 0.06],
  [0.19, 0.115, -0.55, 0.15, 0.115, 0.185, 0.06],
];
const TOES = [];
for (const [x, z] of [[0.19, -0.69], [0.56, -0.59]]) {
  for (const i of [-1, 0, 1]) {
    TOES.push([x + i * 0.075, 0.08, z - (i === 0 ? 0.025 : 0), 0.058, 0.066, 0.06, 0.025]);
  }
}
const HEAD_PARTS = [
  [0, 0, 0, 0.60, 0.52, 0.50, 0.01],            // 頭
  [0.28, -0.15, -0.17, 0.27, 0.22, 0.26, 0.12], // ほお
  [0, -0.06, -0.42, 0.13, 0.15, 0.12, 0.12],    // 鼻筋
  [0.09, -0.19, -0.47, 0.125, 0.095, 0.11, 0.05], // 口元
  [0, -0.28, -0.42, 0.09, 0.07, 0.09, 0.05],    // あご
];

function bodyDistance(x, y, z) {
  const ax = Math.abs(x);
  let d = 1e3;
  for (const e of BODY_PARTS) d = smoothMin(d, ellipsoid(ax, y, z, e), e[6]);
  d = smoothMin(d, capsule(ax, y, z, [0.52, 0.14, -0.02], [0.56, 0.12, -0.42], 0.12, 0.12), 0.08);
  d = smoothMin(d, capsule(ax, y, z, [0.20, 1.0, -0.2], [0.19, 0.14, -0.46], 0.165, 0.12), 0.09);
  if (y < 0.4) {
    for (const e of TOES) d = smoothMin(d, ellipsoid(ax, y, z, e), e[6]);
  }
  let h = 1e3;
  for (const e of HEAD_PARTS) {
    h = smoothMin(h, ellipsoid(ax, y - HEAD[1], z - HEAD[2], e), e[6]);
  }
  return smoothMin(d, h, 0.07);
}

function bodyNormal(p) {
  const e = 0.004;
  return unit([
    bodyDistance(p[0] + e, p[1], p[2]) - bodyDistance(p[0] - e, p[1], p[2]),
    bodyDistance(p[0], p[1] + e, p[2]) - bodyDistance(p[0], p[1] - e, p[2]),
    bodyDistance(p[0], p[1], p[2] + e) - bodyDistance(p[0], p[1], p[2] - e),
  ]);
}

// 正面から見た体表の z 座標。目・鼻・口を表面に正確に載せるために使う
function frontZ(x, y) {
  let z = -1.3;
  for (let i = 0; i < 400 && z < 1; i++) {
    const d = bodyDistance(x, y, z);
    if (d < 0.0015) break;
    z += Math.max(d * 0.8, 0.002);
  }
  return z;
}

const TAIL = curve([
  [0.12, 0.20, 0.72], [0.50, 0.15, 0.95], [0.90, 0.14, 0.72], [1.06, 0.14, 0.25],
  [1.04, 0.14, -0.20], [0.93, 0.15, -0.55], [0.90, 0.26, -0.78], [1.0, 0.42, -0.84],
], 90);

// 影と環境遮蔽の計算用。体に毛糸玉・しっぽ・耳を加えた距離
function sceneDistance(x, y, z) {
  let d = bodyDistance(x, y, z);
  const c = BALL.center;
  d = Math.min(d, Math.hypot(x - c[0], y - c[1], z - c[2]) - BALL.radius - 0.025);
  for (let i = 0; i < 90; i += 10) {
    d = Math.min(d, capsule(x, y, z, TAIL[i], TAIL[i + 10], 0.11, 0.105));
  }
  return Math.min(d, capsule(
    Math.abs(x), y, z,
    [0.38, HEAD[1] + 0.40, HEAD[2]], [0.51, HEAD[1] + 0.74, HEAD[2]], 0.12, 0.03,
  ));
}

function ambientOcclusion(p, n) {
  let sum = 0;
  for (const d of [0.06, 0.14, 0.28]) {
    const q = add(p, n, d);
    sum += clamp(Math.min(sceneDistance(q[0], q[1], q[2]), q[1]) / d);
  }
  return sum / 3;
}

const KEY_LIGHT = [0.4, -0.9, 0.65];

function softShadow(p) {
  const l = unit(KEY_LIGHT.map((v) => -v));
  let result = 1;
  let t = 0.025;
  for (let i = 0; i < 48 && t < 3.6; i++) {
    const d = sceneDistance(p[0] + l[0] * t, p[1] + l[1] * t, p[2] + l[2] * t);
    if (d < 0.002) return 0;
    result = Math.min(result, (7 * d) / t);
    t += clamp(d, 0.03, 0.22);
  }
  return result;
}

/* ============================================================
 * 3. 塗り分け
 *    頂点 = [位置3, 法線3, 明るさ, 領域フィールド..., 曲線位置u]
 *    三角形を模様の境界線で切断し、色ごとのメッシュにまとめる
 * ============================================================ */
const TONE = 6;
const FIELD = 7;
const CURVE_U = 10;
const FUR = ["pink", "white", "stripe", "orange"];

const PALETTE = {
  orange: { dark: [0.42, 0.16, 0.05], light: [0.90, 0.47, 0.16], levels: 10 },
  stripe: { dark: [0.22, 0.07, 0.025], light: [0.55, 0.21, 0.06], levels: 8 },
  white: { dark: [0.44, 0.37, 0.33], light: [0.86, 0.82, 0.76], levels: 10 },
  pink: { dark: [0.48, 0.22, 0.20], light: [0.90, 0.52, 0.48], levels: 7 },
  iris: { dark: [0.03, 0.24, 0.10], light: [0.52, 0.88, 0.30], levels: 10, spec: 0.7, power: 90, glow: 0.25 },
  pupil: { dark: [0.008, 0.012, 0.015], light: [0.008, 0.012, 0.015], levels: 1, spec: 0.8, power: 100 },
  liner: { dark: [0.10, 0.045, 0.03], light: [0.10, 0.045, 0.03], levels: 1, spec: 0.3, power: 50 },
  nose: { dark: [0.80, 0.36, 0.35], light: [0.80, 0.36, 0.35], levels: 1, spec: 0.3, power: 40 },
  mouth: { dark: [0.27, 0.10, 0.08], light: [0.27, 0.10, 0.08], levels: 1 },
  whisker: { dark: [0.96, 0.95, 0.91], light: [0.96, 0.95, 0.91], levels: 1, glow: 0.35 },
  collar: { dark: [0.74, 0.035, 0.05], light: [0.74, 0.035, 0.05], levels: 1, spec: 0.35, power: 40 },
  yarn: { dark: [0.02, 0.16, 0.24], light: [0.16, 0.62, 0.70], levels: 8, spec: 0.08 },
  rug: { dark: [0.34, 0.27, 0.27], light: [0.80, 0.73, 0.62], levels: 28, spec: 0 },
  ring: { dark: [0.28, 0.13, 0.13], light: [0.70, 0.37, 0.31], levels: 16, spec: 0 },
};

const buckets = new Map();

function emit(name, level, poly) {
  const key = `${name}:${level}`;
  let b = buckets.get(key);
  if (!b) buckets.set(key, (b = { name, level, positions: [], normals: [], indices: [] }));
  const base = b.positions.length / 3;
  for (const v of poly) {
    const n = unit([v[3], v[4], v[5]]);
    b.positions.push(v[0], v[1], v[2]);
    b.normals.push(n[0], n[1], n[2]);
  }
  // 両向きの面を登録し、細い毛や耳がどの方向からも見えるようにする
  for (let i = 1; i < poly.length - 1; i++) {
    b.indices.push(base, base + i, base + i + 1, base, base + i + 1, base + i);
  }
}

// 多角形を「成分 >= 値」と「成分 < 値」に分割する
function split(poly, component, value) {
  const above = [];
  const below = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = a[component] - value;
    const db = b[component] - value;
    (da >= 0 ? above : below).push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      const m = a.map((v, k) => mix(v, b[k], t));
      above.push(m);
      below.push(m);
    }
  }
  return [above, below];
}

function paintTones(poly, name) {
  const levels = PALETTE[name].levels;
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of poly) {
    lo = Math.min(lo, v[TONE]);
    hi = Math.max(hi, v[TONE]);
  }
  const first = clamp(Math.floor(lo * levels), 0, levels - 1);
  const last = clamp(Math.floor(hi * levels), 0, levels - 1);
  let rest = poly;
  for (let l = first; l < last && rest.length >= 3; l++) {
    const [above, below] = split(rest, TONE, (l + 1) / levels);
    if (below.length >= 3) emit(name, l, below);
    rest = above;
  }
  if (rest.length >= 3) emit(name, last, rest);
}

function paintPolygon(poly, regions) {
  let rest = poly;
  for (let i = 0; i < regions.length - 1; i++) {
    const [inside, outside] = split(rest, FIELD + i, 0);
    if (inside.length >= 3) paintTones(inside, regions[i]);
    rest = outside;
    if (rest.length < 3) return;
  }
  paintTones(rest, regions[regions.length - 1]);
}

function paint(geometry, regions) {
  for (const [a, b, c] of geometry.triangles) {
    paintPolygon([geometry.vertices[a], geometry.vertices[b], geometry.vertices[c]], regions);
  }
}

/* ============================================================
 * 4. 形状生成
 * ============================================================ */
function gridGeometry(nu, nv, vertexAt) {
  const vertices = [];
  const triangles = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      vertices.push(vertexAt(i / nu, j / nv, i));
      if (i < nu && j < nv) {
        const a = i * (nv + 1) + j;
        const b = a + nv + 1;
        triangles.push([a, b, b + 1], [a, b + 1, a + 1]);
      }
    }
  }
  return { vertices, triangles };
}

// 点列に沿う可変半径のチューブ
function sweep(path, radiusAt, sides, decorate) {
  const last = path.length - 1;
  const closed = Math.hypot(...sub(path[0], path[last])) < 1e-5;
  const frames = [];
  let normal = null;
  for (let i = 0; i <= last; i++) {
    const before = i > 0 ? path[i - 1] : closed ? path[last - 1] : path[0];
    const after = i < last ? path[i + 1] : closed ? path[1] : path[last];
    const tangent = unit(sub(after, before));
    if (!normal) normal = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    normal = unit(add(normal, tangent, -dot(normal, tangent)));
    frames.push([normal, cross(tangent, normal)]);
  }
  return gridGeometry(last, sides, (u, v, i) => {
    const [a, b] = frames[i];
    const n = add(a.map((x) => x * Math.cos(v * TAU)), b, Math.sin(v * TAU));
    const p = add(path[i], n, radiusAt(u));
    return [...p, ...n, ...decorate(p, n, u)];
  });
}

const paintTube = (path, radiusAt, name, sides = 6) =>
  paint(sweep(path, radiusAt, sides, () => [0.5]), [name]);

// 距離関数を Surface Nets 法で一続きのなめらかな面に変換する
function bodySurface() {
  const step = 0.025;
  const min = [-0.85, -0.06, -0.92];
  const size = [69, 105, 77];
  const [nx, ny, nz] = size;
  const index = (i, j, k) => i + nx * (j + ny * k);
  const values = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        values[index(i, j, k)] =
          bodyDistance(min[0] + i * step, min[1] + j * step, min[2] + k * step);
      }
    }
  }

  const corners = [];
  for (let c = 0; c < 8; c++) corners.push([c & 1, (c >> 1) & 1, c >> 2]);
  const edges = [];
  for (let c = 0; c < 8; c++) {
    for (const bit of [1, 2, 4]) if (!(c & bit)) edges.push([c, c | bit]);
  }

  const cells = new Int32Array(values.length).fill(-1);
  const vertices = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const v = corners.map((c) => values[index(i + c[0], j + c[1], k + c[2])]);
        let hits = 0;
        let p = [0, 0, 0];
        for (const [a, b] of edges) {
          if ((v[a] < 0) === (v[b] < 0)) continue;
          const t = v[a] / (v[a] - v[b]);
          p = p.map((s, q) => s + mix(corners[a][q], corners[b][q], t));
          hits++;
        }
        if (!hits) continue;
        p = [i, j, k].map((g, q) => min[q] + (g + p[q] / hits) * step);
        let n = bodyNormal(p);
        p = add(p, n, -clamp(bodyDistance(...p), -0.01, 0.01));
        n = bodyNormal(p);
        cells[index(i, j, k)] = vertices.length;
        vertices.push([...p, ...n, ...coat(p, n), 0]);
      }
    }
  }

  const triangles = [];
  const quad = (a, b, c, d) => {
    if (a >= 0 && b >= 0 && c >= 0 && d >= 0) triangles.push([a, b, c], [a, c, d]);
  };
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const inside = values[index(i, j, k)] < 0;
        const at = (a, b, c) => cells[index(i - a, j - b, k - c)];
        if (inside !== values[index(i + 1, j, k)] < 0) {
          quad(at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1));
        }
        if (inside !== values[index(i, j + 1, k)] < 0) {
          quad(at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1));
        }
        if (inside !== values[index(i, j, k + 1)] < 0) {
          quad(at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0));
        }
      }
    }
  }
  return { vertices, triangles };
}

/* ============================================================
 * 5. 茶トラ模様。戻り値は [明るさ, ピンク, 白, 縞]
 * ============================================================ */
function coat(p, n) {
  const [x, y, z] = p;
  const ax = Math.abs(x);
  const wobble = Math.sin(x * 9 + z * 5) * Math.sin(y * 8 - z * 7);
  const tone = clamp(0.1 + 0.76 * ambientOcclusion(p, n) + 0.06 * wobble, 0, 0.99);
  let white;
  let stripe;

  if (y > collarY(z)) {
    const hy = y - HEAD[1];
    const hz = z - HEAD[2];
    const muzzle = 0.16 * (1 - Math.hypot(ax / 0.25, (hy + 0.24) / 0.16, (hz + 0.5) / 0.32));
    const blaze = Math.min(0.055 - ax - Math.max(0, hy + 0.1) * 0.25, 0.1 - hy, -hz - 0.2);
    const throat = Math.min(-0.34 - hy, -0.05 - hz);
    white = Math.max(muzzle, blaze, throat);

    // 額の M 字、頭頂から後頭部への筋、ほおの筋
    const letterM = Math.min(
      0.022 - Math.abs(hy - (0.31 - Math.abs(ax - 0.12))), 0.26 - ax, -hz,
    );
    const crownStart = hz < 0 ? hy - 0.27 : hy + 0.18;
    const crown = Math.min(
      0.026 - Math.min(ax, Math.abs(ax - 0.13), Math.abs(ax - 0.27)), crownStart * 0.3,
    );
    const slope = hy + 0.2 * (ax - 0.36);
    const cheek = Math.min(
      0.026 - Math.min(Math.abs(slope - 0.02), Math.abs(slope + 0.12), Math.abs(slope + 0.25)),
      (ax - 0.37) * 0.3, hz + 0.42,
    );
    stripe = Math.max(letterM, crown, cheek);
  } else {
    const bib = Math.min(0.25 * (1 - Math.hypot(ax / 0.27, (y - 1.12) / 0.52)), -0.08 - z);
    const sockTop = ax < 0.375 ? 0.35 : 0.25;
    const socks = Math.min(sockTop - y + 0.012 * Math.sin(x * 40), -0.24 - z);
    white = Math.max(bib, socks);

    const phase = y + 0.3 * z - 0.45 * ax * ax + 0.018 * Math.sin(ax * 13 + z * 6);
    const bands = Math.cos((phase * TAU) / 0.205) - 0.38;
    const spine = z > 0.15 ? (0.05 - ax) * 8 : -1;
    stripe = Math.max(bands, spine);
  }
  return [tone, -1, white, stripe];
}

/* ============================================================
 * 6. 毛並み: 表面から細い三角形の毛を生やす
 * ============================================================ */
function growFur(geometry, density, rule) {
  for (const tri of geometry.triangles) {
    const [a, b, c] = tri.map((i) => geometry.vertices[i]);
    const area = Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
    const count = Math.floor(area * density + random());
    for (let h = 0; h < count; h++) {
      let s = random();
      let t = random();
      if (s + t > 1) { s = 1 - s; t = 1 - t; }
      const root = a.map((v, i) => v + (b[i] - v) * s + (c[i] - v) * t);
      const hair = rule(root);
      if (!hair) continue;

      const n = unit(root.slice(3, 6));
      const jitter = [random() - 0.5, random() - 0.5, random() - 0.5];
      let flow = add(unit(hair.direction), jitter, 0.7);
      flow = unit(add(flow, n, -dot(flow, n)));
      const side = cross(n, flow);
      const length = hair.length * (0.65 + random() * 0.7);
      const width = 0.0035 + hair.length * 0.035;
      const shade = unit(add(n, jitter, 0.22));

      root[TONE] = clamp(root[TONE] + (random() - 0.5) * 0.26, 0, 0.99);
      const vertex = (p) => {
        const v = root.slice();
        v[0] = p[0];
        v[1] = Math.max(p[1], 0.006);
        v[2] = p[2];
        v[3] = shade[0];
        v[4] = shade[1];
        v[5] = shade[2];
        return v;
      };
      const base = add(root, n, -0.003);
      const tip = add(add(base, flow, length * 0.92), n, length * 0.38);
      paintPolygon([vertex(add(base, side, width)), vertex(add(base, side, -width)), vertex(tip)], FUR);
    }
  }
}

/* ============================================================
 * 7. 子猫の各パーツ
 * ============================================================ */
function buildBody(eye) {
  const body = bodySurface();
  paint(body, FUR);
  growFur(body, 3200, ([x, y, z]) => {
    const ax = Math.abs(x);
    const hy = y - HEAD[1];
    const hz = z - HEAD[2];
    const aboveCollar = y - collarY(z);
    if (Math.abs(aboveCollar) < 0.045 || y < 0.02) return null;
    if (aboveCollar > 0) {
      if (Math.hypot(ax - eye[0], y - eye[1], z - eye[2]) < 0.205) return null;
      if (ax < 0.16 && hy > -0.33 && hy < -0.07 && hz < -0.35) return null;
      const length = hz < -0.25 ? 0.034 : aboveCollar < 0.12 ? 0.04 : 0.058;
      return { length, direction: [x, hy + 0.08 - (hz > 0 ? 0.4 : 0), hz + 0.55] };
    }
    if (y < 0.3 && z < -0.2) return { length: 0.025, direction: [0, -0.3, -1] };
    const chest = z < -0.15 && y > 0.8 && ax < 0.27;
    return { length: chest ? 0.095 : 0.07, direction: [x * 0.3, -1, 0.15] };
  });
}

function buildEar(side) {
  const local = (u, a) => {
    const k = Math.pow(Math.max(0, 1 - u), 0.8);
    const s = Math.sin(a);
    return [0.235 * k * Math.cos(a), 0.56 * u, 0.15 * k * (s > 0 ? s : -0.55 * s)];
  };
  // 外側へ少し傾け、耳の内側もやや外へ向ける
  const orient = ([x, y, z]) => {
    const rx = x * Math.cos(0.22) - z * Math.sin(0.22);
    const rz = x * Math.sin(0.22) + z * Math.cos(0.22);
    return [
      side * (rx * Math.cos(0.34) + y * Math.sin(0.34)),
      -rx * Math.sin(0.34) + y * Math.cos(0.34),
      rz,
    ];
  };
  const ear = gridGeometry(24, 48, (u, v) => {
    const a = v * TAU;
    const s = Math.sin(a);
    const uu = Math.min(u, 0.985);
    const du = sub(local(uu + 0.005, a), local(uu - 0.005, a));
    const da = sub(local(uu, a + 0.01), local(uu, a - 0.01));
    const p = add(orient(local(u, a)), [side * 0.33, HEAD[1] + 0.29, HEAD[2] - 0.03]);
    const n = orient(unit(cross(du, da)));
    const pink = s < 0 ? Math.min(0.8 - Math.abs(Math.cos(a)), 0.82 - u) : -0.2;
    const tone = s < 0 ? 0.3 + 0.6 * u : 0.8;
    return [...p, ...n, tone, pink, -1, u - 0.88, u];
  });
  paint(ear, FUR);
  const up = orient([0, 1, 0]);
  growFur(ear, 5000, (v) => {
    if (v[FIELD] > 0) {
      // 耳の内側の縁には長い白毛
      if (v[FIELD] > 0.3 || v[CURVE_U] > 0.65 || random() > 0.5) return null;
      v[FIELD] = -1;
      v[FIELD + 1] = 1;
      v[TONE] = 0.8;
      return { length: 0.10, direction: add(up, [-side * 0.5, 0, 0]) };
    }
    return { length: 0.035, direction: up };
  });
}

function buildEye(side, eye) {
  const radius = 0.165;
  const center = [side * eye[0], eye[1], eye[2]];
  const axis = unit([side * 0.16, 0.02, -1]);
  const right = unit(cross([0, 1, 0], axis));
  const up = cross(axis, right);
  paint(gridGeometry(36, 72, (u, v) => {
    const polar = u * Math.PI * 0.62;
    const angle = v * TAU;
    const lx = Math.sin(polar) * Math.cos(angle);
    const ly = Math.sin(polar) * Math.sin(angle);
    const n = add(add(axis.map((k) => k * Math.cos(polar)), right, lx), up, ly);
    const rho = Math.hypot(lx, ly);
    const tone = clamp(
      0.64 - 0.55 * ly + 0.07 * Math.sin(angle * 26) - Math.max(0, rho - 0.56) * 2.4, 0, 0.99,
    );
    const pupil = 1 - Math.hypot(lx / 0.31, ly / 0.50);
    return [...add(center, n, radius), ...n, tone, pupil, 0.75 - rho];
  }), ["pupil", "iris", "liner"]);
  return { center, radius };
}

function buildFace() {
  // 上が広く下が狭い、立体的な鼻
  const noseY = HEAD[1] - 0.125;
  const nose = [0, noseY, frontZ(0, noseY) + 0.012];
  paint(gridGeometry(18, 28, (u, v) => {
    const polar = u * Math.PI;
    const n = [
      Math.sin(polar) * Math.cos(v * TAU), Math.cos(polar), Math.sin(polar) * Math.sin(v * TAU),
    ];
    const p = [n[0] * 0.057 * (1 + 0.42 * n[1]), n[1] * 0.038, n[2] * 0.043];
    return [...add(nose, p), ...n, 0.5];
  }), ["nose"]);

  const onFace = (x, y, lift = 0.002) => [x, HEAD[1] + y, frontZ(x, HEAD[1] + y) - lift];
  const line = (points) => curve(points, 18).map(([x, y]) => onFace(x, y));
  const taper = (r) => (u) => r * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(2 * u - 1), 6)));
  paintTube(line([[0, -0.155, 0], [0, -0.19, 0], [0, -0.225, 0]]), taper(0.0075), "mouth");

  for (const side of [-1, 1]) {
    paintTube(line([
      [0, -0.222, 0], [side * 0.035, -0.25, 0], [side * 0.08, -0.255, 0], [side * 0.13, -0.225, 0],
    ]), taper(0.0085), "mouth");

    // ひげ
    for (let i = 0; i < 4; i++) {
      const start = onFace(side * (0.115 + 0.012 * (i % 2)), -0.155 - i * 0.025, -0.008);
      const rise = 0.13 - i * 0.085;
      const reach = 0.62 - Math.abs(i - 1.5) * 0.045;
      paintTube(curve([
        start,
        add(start, [side * reach * 0.45, rise * 0.7 + 0.02, -0.07]),
        add(start, [side * reach, rise - 0.03, 0.03]),
      ], 22), (u) => 0.0058 * (1 - u) + 0.0009, "whisker");
      // ひげの根元の小さな点
      const dot3 = onFace(side * (0.075 + 0.022 * (i % 2)), -0.165 - i * 0.017, 0);
      paintTube([add(dot3, [0, 0, 0.004]), add(dot3, [0, 0, -0.002]), add(dot3, [0, 0, -0.004])],
        (u) => 0.0065 * (1 - u), "mouth");
    }
    // 眉の上のひげ
    for (let i = 0; i < 2; i++) {
      const start = onFace(side * (0.21 + i * 0.05), 0.165, -0.006);
      paintTube(curve([
        start,
        add(start, [side * 0.06, 0.12, -0.08]),
        add(start, [side * (0.17 + i * 0.05), 0.22, -0.07]),
      ], 16), (u) => 0.004 * (1 - u) + 0.0007, "whisker");
    }
    // 指の溝
    for (const paw of [0.19, 0.56]) {
      for (const offset of [-0.0375, 0.0375]) {
        const x = side * (paw + offset);
        const groove = [];
        for (let i = 0; i <= 8; i++) {
          const y = mix(0.125, 0.04, i / 8);
          groove.push([x, y, frontZ(x, y) - 0.001]);
        }
        paintTube(groove, taper(0.006), "mouth");
      }
    }
  }
}

function buildTail() {
  const radiusAt = (u) => {
    const end = u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2)) : 1;
    return 0.12 * (1 - 0.2 * u) * end;
  };
  const tail = sweep(TAIL, radiusAt, 28, (p, n, u) => [
    clamp(0.42 + 0.42 * (n[1] * 0.5 + 0.5) + 0.05 * Math.sin(u * 50)),
    -1, -1, Math.max(Math.cos(u * TAU * 9) - 0.15, (u - 0.9) * 10), u,
  ]);
  paint(tail, FUR);
  growFur(tail, 5000, (v) => {
    const i = clamp(Math.floor(v[CURVE_U] * 90), 0, 89);
    return { length: 0.075, direction: sub(TAIL[i + 1], TAIL[i]) };
  });
}

function buildCollar() {
  const count = 120;
  const originZ = -0.02;
  const pointAt = (angle, r) => {
    const z = originZ + Math.sin(angle) * r;
    return [Math.cos(angle) * r, collarY(z), z];
  };
  // 首の断面を測り、体型に沿う首輪を作る
  let radii = [];
  for (let i = 0; i < count; i++) {
    let r = 0.12;
    while (r < 0.6 && bodyDistance(...pointAt((i / count) * TAU, r)) < 0) r += 0.004;
    radii.push(r);
  }
  for (let pass = 0; pass < 6; pass++) {
    radii = radii.map((r, i) =>
      (radii[(i + count - 1) % count] + 2 * r + radii[(i + 1) % count]) / 4);
  }
  paint(gridGeometry(count, 20, (u, v, i) => {
    const angle = u * TAU;
    const c = Math.cos(v * TAU);
    const s = Math.sin(v * TAU);
    const radial = [Math.cos(angle), 0, Math.sin(angle)];
    const p = add(pointAt(angle, radii[i % count] + 0.014), radial, c * 0.038);
    p[1] += s * 0.052;
    const n = unit([radial[0] * c / 0.038, s / 0.052, radial[2] * c / 0.038]);
    return [...p, ...n, 0.5];
  }), ["collar"]);
  return pointAt(-Math.PI / 2, radii[count * 0.75] + 0.05);
}

/* ============================================================
 * 8. 毛糸玉と敷物
 * ============================================================ */
function buildYarn() {
  const { center, radius } = BALL;
  const toneAt = (base) => (p) => [clamp(base * (0.4 + 0.6 * clamp(p[1] / 0.32)), 0, 0.99)];

  // 向きの異なる糸束を何層にも巻く
  for (let bundle = 0; bundle < 13; bundle++) {
    const h = 1 - (2 * (bundle + 0.5)) / 13;
    const turn = bundle * 2.39996;
    const flat = Math.sqrt(1 - h * h);
    const axis = [flat * Math.cos(turn), h, flat * Math.sin(turn)];
    const a = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const b = cross(axis, a);
    const shell = radius + (bundle % 4) * 0.007;
    for (let strand = -3; strand <= 3; strand++) {
      const offset = strand * 0.036;
      const r = Math.sqrt(shell * shell - offset * offset);
      const path = [];
      for (let i = 0; i <= 64; i++) {
        const t = (i % 64) / 64 * TAU;
        path.push(add(add(add(center, axis, offset), a, r * Math.cos(t)), b, r * Math.sin(t)));
      }
      paint(sweep(path, () => 0.0185, 7, toneAt(0.72 + random() * 0.28)), ["yarn"]);
    }
  }

  // 床へ伸びる糸
  const thread = curve([
    [-1.0, 0.16, -0.67], [-0.95, 0.03, -0.85], [-0.68, 0.022, -1.02], [-0.35, 0.022, -0.92],
    [-0.05, 0.022, -1.1], [0.30, 0.022, -1.2], [0.50, 0.022, -1.05], [0.38, 0.022, -0.93],
  ], 110).map(([x, y, z]) => [x, Math.max(y, 0.02), z]);
  paint(sweep(thread, (u) => (u > 0.985 ? 0.019 * Math.sqrt((1 - u) / 0.015) : 0.019), 8,
    () => [0.82]), ["yarn"]);
}

function buildRug() {
  // 距離関数から求めた柔らかな影を床の色として焼き込む
  paint(gridGeometry(72, 150, (u, v) => {
    const r = u * 1.55;
    const p = [r * Math.cos(v * TAU), 0, r * Math.sin(v * TAU)];
    const ao = ambientOcclusion([p[0], 0.001, p[2]], [0, 1, 0]);
    const tone = clamp(0.06 + 0.92 * (0.62 * softShadow(p) + 0.38 * ao), 0, 0.99);
    return [...p, 0, 1, 0, tone, 0.035 - Math.abs(r - 1.42)];
  }), ["ring", "rug"]);
}

/* ============================================================
 * 9. シーン
 * ============================================================ */
function makeMaterial(color, { spec = 0.035, power = 24, glow = 0.12 } = {}) {
  const material = createStandardMaterial();
  material.diffuseColor = [...color];
  material.specularColor = Array.isArray(spec) ? spec : [spec, spec, spec];
  material.specularPower = power;
  material.emissiveColor = color.map((c) => c * glow);
  return material;
}

// 敷物の横幅と猫の高さが両方収まる距離
function fittedRadius(canvas) {
  const aspect = Math.max(0.2, (canvas.clientWidth || 1) / (canvas.clientHeight || 1));
  const halfWidth = 0.405 * aspect;
  return Math.max(5.1, 1.64 * Math.sqrt(1 + 1 / (halfWidth * halfWidth)));
}

async function main() {
  const canvas = document.getElementById("app");
  document.documentElement.style.height = "100%";
  document.body.style.cssText += ";margin:0;height:100%;overflow:hidden";
  canvas.style.cssText += ";display:block;width:100%;height:100%;touch-action:none";

  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.53, g: 0.71, b: 0.72, a: 1 };

  let fit = fittedRadius(canvas);
  const camera = createArcRotateCamera(-Math.PI / 2 + 0.2, 1.38, fit, { x: 0, y: 1.0, z: 0 });
  camera.fov = 0.8;
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, { lowerRadiusLimit: 2.7, upperRadiusLimit: 22 }, scene);

  addToScene(scene, createHemisphericLight([0, 1, 0], 0.65));
  addToScene(scene, createDirectionalLight(KEY_LIGHT, 0.8));
  addToScene(scene, createDirectionalLight([-0.7, -0.35, -0.5], 0.28)); // 輪郭を出す逆光

  const place = (mesh, material, [x, y, z]) => {
    mesh.material = material;
    mesh.position.x = x;
    mesh.position.y = y;
    mesh.position.z = z;
    addToScene(scene, mesh);
    return mesh;
  };

  // --- 子猫 ---
  const eyeY = HEAD[1];
  const eye = [0.225, eyeY, frontZ(0.225, eyeY) + 0.085];
  buildBody(eye);
  buildFace();
  buildTail();
  const shine = makeMaterial([1, 1, 1], { glow: 1 });
  for (const side of [-1, 1]) {
    buildEar(side);
    const { center, radius } = buildEye(side, eye);
    for (const [direction, size] of [[[-0.30, 0.40, -1], 0.056], [[0.28, -0.32, -1], 0.026]]) {
      place(createSphere(engine, { diameter: size, segments: 16 }), shine,
        add(center, unit(direction), radius - size * 0.12));
    }
  }

  // --- 首輪と金の鈴 ---
  const front = buildCollar();
  const bellY = front[1] - 0.125;
  const bell = [0, bellY, Math.min(frontZ(0, bellY) - 0.075, front[2] - 0.02)];
  const gold = makeMaterial([0.90, 0.58, 0.12], { spec: [1, 0.86, 0.5], power: 52, glow: 0.14 });
  place(createSphere(engine, { diameter: 0.19, segments: 32 }), gold, bell);
  place(createTorus(engine, { diameter: 0.19, thickness: 0.018, tessellation: 48 }), gold,
    add(bell, [0, 0.008, 0]));
  const loop = place(createTorus(engine, { diameter: 0.06, thickness: 0.016, tessellation: 28 }),
    gold, add(bell, [0, 0.108, 0.008]));
  loop.rotation.x = Math.PI / 2;
  const slit = [];
  for (let i = 0; i <= 20; i++) {
    const a = mix(-0.8, 0.8, i / 20);
    slit.push(add(bell, unit([Math.sin(a), -0.42, -Math.cos(a)]), 0.0945));
  }
  paintTube(slit, () => 0.007, "liner", 8);
  place(createSphere(engine, { diameter: 0.032, segments: 12 }),
    makeMaterial(PALETTE.liner.dark), slit[10]);

  // --- 毛糸玉と丸い敷物 ---
  buildYarn();
  place(createSphere(engine, { diameter: BALL.radius * 2, segments: 28 }),
    makeMaterial([0.03, 0.22, 0.30]), BALL.center);
  buildRug();
  const base = makeMaterial([0.60, 0.36, 0.29], { spec: 0.05 });
  place(createCylinder(engine, {
    height: 0.15, diameterTop: 3.1, diameterBottom: 3.1, tessellation: 96,
  }), base, [0, -0.082, 0]);
  place(createTorus(engine, { diameter: 3.1, thickness: 0.15, tessellation: 96 }),
    base, [0, -0.077, 0]);

  // --- 塗り分けた形状をメッシュ化 ---
  for (const { name, level, positions, normals, indices } of buckets.values()) {
    const palette = PALETTE[name];
    const t = palette.levels > 1 ? level / (palette.levels - 1) : 0.5;
    const color = palette.dark.map((c, i) => mix(c, palette.light[i], t));
    const mesh = createMeshFromData(
      engine, `${name}-${level}`,
      new Float32Array(positions), new Float32Array(normals), new Uint32Array(indices),
    );
    mesh.material = makeMaterial(color, palette);
    addToScene(scene, mesh);
  }
  buckets.clear();

  await registerScene(scene);
  await startEngine(engine);

  window.addEventListener("resize", () => {
    resizeEngine(engine);
    // ユーザーのズーム倍率を保ったまま、新しい縦横比に合わせる
    const next = fittedRadius(canvas);
    camera.radius *= next / fit;
    fit = next;
  });
}

main().catch(console.error);
