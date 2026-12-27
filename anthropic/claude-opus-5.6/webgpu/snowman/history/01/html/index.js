"use strict";

/*
 * 雪だるまのいる夕暮れの雪原 - 生の WebGPU + WGSL のみで描画
 *   ドラッグ: 回転 / ホイール・ピンチ: ズーム
 */

// ───────────────────────── ベクトルと行列 ─────────────────────────
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// 行列はすべて列優先、クリップ空間の深度は 0..1
function multiply4(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

function lookAt(eye, center) {
  const z = normalize(sub(eye, center));
  const x = normalize(cross([0, 1, 0], z));
  const y = cross(z, x);
  return [
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ];
}

function perspective(tanX, tanY, near, far) {
  return [
    1 / tanX, 0, 0, 0,
    0, 1 / tanY, 0, 0,
    0, 0, far / (near - far), -1,
    0, 0, (near * far) / (near - far), 0,
  ];
}

function orthographic(size, near, far) {
  return [
    1 / size, 0, 0, 0,
    0, 1 / size, 0, 0,
    0, 0, 1 / (near - far), 0,
    0, 0, near / (near - far), 1,
  ];
}

// ───────────────────────── 乱数とノイズ ─────────────────────────
let randomState = 20241;
function rand() {
  randomState = (randomState + 0x6d2b79f5) | 0;
  let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function latticeHash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}

// 値ノイズ (-1..1)
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const ease = (t) => t * t * (3 - 2 * t);
  const fx = ease(x - ix), fy = ease(y - iy), fz = ease(z - iz);
  const row = (j, k) =>
    mix(latticeHash(ix, iy + j, iz + k), latticeHash(ix + 1, iy + j, iz + k), fx);
  return mix(mix(row(0, 0), row(1, 0), fy), mix(row(0, 1), row(1, 1), fy), fz);
}

// ───────────────────────── シーン配置 ─────────────────────────
const MAT = {
  SNOW: 0, FELT: 1, KNIT: 2, STONE: 3, CARROT: 4,
  BARK: 5, NEEDLE: 6, METAL: 7, GLASS: 8, FAR_TREE: 9,
};
const BOTTOM = { c: [0, 0.85, 0], r: 1.0 };
const MIDDLE = { c: [0, 2.05, 0], r: 0.74 };
const HEAD = { c: [0, 3.09, 0], r: 0.56 };
const TREE = [-2.2, 0, -1.8];
const LANTERN = [1.6, 0, 1.0];

function terrain(x, z) {
  const r = Math.hypot(x, z);
  const mound = (cx, cz, h, w) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (w * w));
  return (
    0.06 * noise3(x * 0.7, 3.1, z * 0.7) +
    0.2 * smoothstep(3, 9, r) * noise3(x * 0.27, 8.2, z * 0.27) +
    2.0 * smoothstep(12, 45, r) * (noise3(x * 0.055, 5.7, z * 0.055) + 0.35) +
    mound(0, 0, 0.17, 0.95) +
    mound(TREE[0], TREE[2], 0.16, 0.9) +
    mound(LANTERN[0], LANTERN[2], 0.05, 0.5)
  );
}
TREE[1] = terrain(TREE[0], TREE[2]) - 0.05;
LANTERN[1] = terrain(LANTERN[0], LANTERN[2]) - 0.02;
const LANTERN_LIGHT = [LANTERN[0], LANTERN[1] + 0.42, LANTERN[2]];

// ───────────────────────── メッシュ生成 ─────────────────────────
const FLOATS_PER_VERTEX = 12; // 位置3 法線3 色3 材質1 UV2
const vertices = [];
const indices = [];
const WORLD = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
let frame = WORLD;

function inFrame(f, build) {
  const previous = frame;
  frame = f;
  build();
  frame = previous;
}

// 指定方向をローカル Z 軸 / Y 軸とする右手系の座標枠
function frameZ(o, direction) {
  const z = normalize(direction);
  const x = normalize(cross([0, 1, 0], z));
  return { o, x, y: cross(z, x), z };
}
function frameY(o, direction) {
  const f = frameZ(o, direction);
  return { o, x: f.x, y: f.z, z: mul(f.y, -1) };
}

const rotateByFrame = (v) =>
  add(add(mul(frame.x, v[0]), mul(frame.y, v[1])), mul(frame.z, v[2]));

function vertex(p, n, color, material, uv) {
  const wp = add(frame.o, rotateByFrame(p));
  const wn = rotateByFrame(n);
  vertices.push(
    wp[0], wp[1], wp[2], wn[0], wn[1], wn[2],
    color[0], color[1], color[2], material, uv[0], uv[1],
  );
  return vertices.length / FLOATS_PER_VERTEX - 1;
}

// パラメトリック曲面。法線は差分で計算 (∂u × ∂v が外向き)
function surface(fn, nu, nv, color, material, uvScale = [1, 1]) {
  const start = vertices.length / FLOATS_PER_VERTEX;
  const e = 1e-3;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const vc = clamp(v, 0.002, 0.998);
      const du = sub(fn(u + e, vc), fn(u - e, vc));
      const dv = sub(fn(u, vc + e), fn(u, vc - e));
      const c = typeof color === "function" ? color(u, v) : color;
      vertex(fn(u, v), normalize(cross(du, dv)), c, material, [u * uvScale[0], v * uvScale[1]]);
    }
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = start + j * w + i;
      indices.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
    }
  }
}

// 回転体。輪郭 [半径, 高さ] は外側を下から上へ。折れ角が大きい所は角を立てる
function lathe(profile, segments, color, material, { flat = false, phase = 0 } = {}) {
  const slope = flat ? Math.cos(Math.PI / segments) : 1;
  const normals = [];
  for (let i = 0; i + 1 < profile.length; i++) {
    const dr = (profile[i + 1][0] - profile[i][0]) * slope;
    const dy = profile[i + 1][1] - profile[i][1];
    const l = Math.hypot(dr, dy) || 1;
    normals.push([dy / l, -dr / l]);
  }
  const blended = (i, k) => {
    const a = normals[i], b = normals[k];
    if (!b || a[0] * b[0] + a[1] * b[1] < 0.6) return a;
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  for (let i = 0; i < normals.length; i++) {
    const ends = [[profile[i], blended(i, i - 1), i], [profile[i + 1], blended(i, i + 1), i + 1]];
    for (let s = 0; s < segments; s++) {
      const ids = [];
      for (const [p, n, row] of ends) {
        for (let k = 0; k < 2; k++) {
          const a = phase + ((s + k) / segments) * Math.PI * 2;
          const an = flat ? phase + ((s + 0.5) / segments) * Math.PI * 2 : a;
          ids.push(vertex(
            [p[0] * Math.sin(a), p[1], p[0] * Math.cos(a)],
            [n[0] * Math.sin(an), n[1], n[0] * Math.cos(an)],
            color, material, [(s + k) / segments, row / normals.length],
          ));
        }
      }
      indices.push(ids[0], ids[1], ids[3], ids[0], ids[3], ids[2]);
    }
  }
}

// 少しいびつな楕円体
function blob(center, radii, lump, frequency, color, material, nu = 16, nv = 10, uvScale = [1, 1]) {
  const seed = rand() * 50;
  surface((u, v) => {
    const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI;
    const d = [Math.cos(t) * Math.sin(a), Math.sin(t), Math.cos(t) * Math.cos(a)];
    const k = 1 + lump * noise3(d[0] * frequency + seed, d[1] * frequency, d[2] * frequency);
    return [
      center[0] + d[0] * radii[0] * k,
      center[1] + d[1] * radii[1] * k,
      center[2] + d[2] * radii[2] * k,
    ];
  }, nu, nv, color, material, uvScale);
}

const bezier = (a, b, c, t) =>
  add(add(mul(a, (1 - t) ** 2), mul(b, 2 * t * (1 - t))), mul(c, t * t));

// 2次ベジェ曲線に沿うチューブ
function tube(a, b, c, radius, nu, nv, color, material, uvScale = [1, 1]) {
  const chord = normalize(sub(c, a));
  const ref = Math.abs(chord[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  surface((u, v) => {
    const tangent = normalize(add(mul(sub(b, a), 1 - v), mul(sub(c, b), v)));
    const n = normalize(cross(ref, tangent));
    const m = cross(n, tangent);
    const angle = u * Math.PI * 2, r = radius(clamp(v, 0, 1));
    return add(bezier(a, b, c, v), add(mul(n, Math.sin(angle) * r), mul(m, Math.cos(angle) * r)));
  }, nu, nv, color, material, uvScale);
}

function box(center, h, color, material) {
  const faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const extent = (axis) => Math.abs(axis[0]) * h[0] + Math.abs(axis[1]) * h[1] + Math.abs(axis[2]) * h[2];
  for (const n of faces) {
    const v = n[1] !== 0 ? [0, 0, 1] : [0, 1, 0];
    const u = cross(v, n);
    const ids = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => vertex(
      add(add(center, mul(n, extent(n))), add(mul(u, s * extent(u)), mul(v, t * extent(v)))),
      n, color, material, [s * 0.5 + 0.5, t * 0.5 + 0.5],
    ));
    indices.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
}

// 方位角 (0 が正面 +Z) と仰角から方向を求める
const direction = (az, el) => [
  Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az),
];
const onBall = (ball, az, el, offset = 0) =>
  add(ball.c, mul(direction(az, el), ball.r + offset));

// ───────────────────────── 雪だるま ─────────────────────────
function buildSnowman() {
  const white = [0.95, 0.955, 0.97];
  for (const ball of [BOTTOM, MIDDLE, HEAD]) {
    const seed = rand() * 40;
    surface((u, v) => {
      const d = direction(u * Math.PI * 2, (v - 0.5) * Math.PI);
      const k = 1 +
        0.016 * noise3(d[0] * 2.6 + seed, d[1] * 2.6, d[2] * 2.6) +
        0.006 * noise3(d[0] * 8 + seed, d[1] * 8, d[2] * 8);
      return add(ball.c, mul(d, ball.r * k));
    }, 80, 48, white, MAT.SNOW);
  }

  buildFace();
  buildButtons();
  buildHat();
  buildScarf();
  buildArm(1);
  buildArm(-1);
}

function buildFace() {
  const coal = [0.022, 0.023, 0.028];
  for (const side of [-1, 1]) {
    inFrame(frameZ(onBall(HEAD, side * 0.36, 0.2, 0.012), direction(side * 0.36, 0.2)), () => {
      blob([0, 0, 0], [0.072, 0.082, 0.05], 0.12, 2.2, coal, MAT.STONE, 20, 14);
    });
  }
  for (let i = -3; i <= 3; i++) {
    const t = i / 3;
    const az = t * 0.6, el = -0.34 + 0.25 * t * t;
    const s = 0.036 + rand() * 0.007;
    inFrame(frameZ(onBall(HEAD, az, el, 0.008), direction(az, el)), () => {
      blob([0, 0, 0], [s * 1.1, s, s * 0.8], 0.22, 2.4, coal, MAT.STONE, 14, 10);
    });
  }
  tube(
    [0, 3.09, 0.46], [0.0, 3.1, 0.85], [0.03, 3.04, 1.18],
    (t) => 0.09 * Math.pow(1 - t, 0.75) + 0.004,
    24, 36, [0.9, 0.27, 0.035], MAT.CARROT,
  );
}

function buildButtons() {
  const spots = [[MIDDLE, 0.4], [MIDDLE, 0.03], [MIDDLE, -0.35], [BOTTOM, 0.5]];
  for (const [ball, el] of spots) {
    inFrame(frameY(onBall(ball, 0, el, -0.006), direction(0, el)), () => {
      lathe(
        [[0.07, 0], [0.079, 0.012], [0.079, 0.028], [0.07, 0.04], [0.058, 0.038], [0.052, 0.029], [0, 0.027]],
        28, [0.045, 0.04, 0.045], MAT.STONE,
      );
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
        blob([x * 0.018, 0.028, z * 0.018], [0.008, 0.003, 0.008], 0, 1, [0.002, 0.002, 0.002], MAT.FELT, 8, 6);
    });
  }
}

function buildHat() {
  const up = normalize([0.1, 1, -0.06]);
  const x = normalize(cross(up, [0, 0, 1]));
  const hatFrame = { o: add(HEAD.c, mul(up, 0.4)), x, y: up, z: cross(x, up) };
  const black = [0.018, 0.019, 0.025];
  inFrame(hatFrame, () => {
    lathe([
      [0, -0.02], [0.5, -0.02], [0.6, -0.005], [0.65, 0.025], [0.66, 0.045], [0.645, 0.058],
      [0.58, 0.04], [0.48, 0.03], [0.385, 0.035], [0.368, 0.06], [0.36, 0.2], [0.365, 0.4],
      [0.395, 0.65], [0.395, 0.68], [0.378, 0.702], [0.34, 0.71], [0, 0.71],
    ], 64, black, MAT.FELT);
    lathe(
      [[0.35, 0.05], [0.383, 0.056], [0.379, 0.12], [0.377, 0.175], [0.35, 0.182]],
      64, [0.3, 0.012, 0.02], MAT.FELT,
    );
    const snow = [0.94, 0.95, 0.97];
    blob([0.02, 0.705, 0], [0.33, 0.085, 0.32], 0.14, 2.2, snow, MAT.SNOW, 36, 18);
    blob([-0.42, 0.045, -0.2], [0.13, 0.045, 0.19], 0.2, 2.2, snow, MAT.SNOW, 20, 12);
    blob([0.47, 0.045, 0.08], [0.1, 0.04, 0.17], 0.2, 2.2, snow, MAT.SNOW, 20, 12);
  });
}

function buildScarf() {
  const red = [0.62, 0.018, 0.025];
  const cream = [0.8, 0.68, 0.52];

  const wrap = (y, major, a, b, tilt) => surface((u, v) => {
    const section = u * Math.PI * 2, ring = v * Math.PI * 2;
    const r = major + a * Math.cos(section) + 0.012 * Math.sin(ring * 3);
    return [
      r * Math.sin(ring),
      y - b * Math.sin(section) + tilt * Math.sin(ring + 0.8) + 0.01 * Math.sin(ring * 4),
      r * Math.cos(ring),
    ];
  }, 28, 112, red, MAT.KNIT, [12, 56]);
  wrap(2.655, 0.45, 0.135, 0.1, 0.015);
  wrap(2.745, 0.42, 0.12, 0.075, -0.012);

  inFrame(frameZ([0.27, 2.65, 0.51], direction(0.48, -0.1)), () => {
    blob([0, 0, 0.01], [0.13, 0.125, 0.095], 0.08, 2, red, MAT.KNIT, 28, 20, [12, 6]);
  });

  const power = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.6);
  const tail = (azimuth, endElevation, lift) => {
    const width = 0.115;
    const right = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
    const center = (v) => {
      const el = mix(0.8, endElevation, v);
      const radius = lift + 0.012 * Math.sin(v * 9);
      return add(onBall(MIDDLE, azimuth, el, radius), mul(right, 0.018 * Math.sin(v * 5)));
    };
    surface((u, v) => {
      const angle = u * Math.PI * 2;
      const thin = Math.sqrt(clamp((1 - v) * 18, 0, 1));
      const el = mix(0.8, endElevation, v);
      const across = -width * power(Math.sin(angle));
      const out = 0.032 * thin * power(Math.cos(angle));
      return add(center(v), add(mul(right, across), mul(direction(azimuth, el), out)));
    }, 28, 60, (u, v) =>
      (v > 0.76 && v < 0.81) || (v > 0.86 && v < 0.91) ? cream : red,
    MAT.KNIT, [10, 20]);

    const end = center(0.985);
    for (let i = 0; i < 9; i++) {
      const start = add(end, mul(right, ((i - 4) / 4) * width * 0.9));
      const sway = (rand() - 0.5) * 0.035;
      const middle = add(start, [sway, -0.045, 0.01]);
      const tip = add(start, [sway * 1.4, -0.105 - rand() * 0.02, 0.005]);
      tube(start, middle, tip, (t) => 0.011 * (1 - t * 0.55), 7, 5, red, MAT.KNIT, [2, 4]);
    }
  };
  tail(0.72, 0.0, 0.035);
  tail(0.43, -0.3, 0.055);
}

function buildArm(side) {
  const bark = [0.15, 0.075, 0.038];
  const at = (x, y, z) => [x * side, y, z];
  const lift = side > 0 ? 0 : 0.12;
  const a = at(0.6, 2.17, 0.1);
  const b = at(1.15, 2.22 + lift * 0.3, 0.2);
  const c = at(1.5, 2.72 + lift, 0.28);
  tube(a, b, c, (t) => 0.052 * (1 - t * 0.5), 14, 28, bark, MAT.BARK, [6, 12]);

  const twig = (origin, offset, radius) => {
    const tip = add(origin, at(...offset));
    const middle = add(mix3(origin, tip, 0.5), at(0.025, -0.025, 0.015));
    tube(origin, middle, tip, (t) => radius * (1 - t * 0.7), 9, 10, bark, MAT.BARK, [4, 5]);
    blob(tip, [radius * 0.36, radius * 0.36, radius * 0.36], 0, 1, bark, MAT.BARK, 8, 6);
  };
  const tip = bezier(a, b, c, 0.985);
  twig(tip, [-0.06, 0.28, 0.05], 0.025);
  twig(tip, [0.14, 0.23, 0.0], 0.026);
  twig(tip, [0.25, 0.07, 0.07], 0.023);
  twig(bezier(a, b, c, 0.55), [0.27, -0.01, 0.12], 0.022);
  twig(bezier(a, b, c, 0.68), [-0.09, 0.24, -0.05], 0.021);
}

// ───────────────────────── モミの木 ─────────────────────────
function needle(origin, dir, length, width, normal, color) {
  const d = normalize(dir);
  const helper = [rand() - 0.5, 1.2, rand() - 0.5];
  const w = mul(normalize(cross(d, helper)), width);
  const base = vertex(sub(origin, w), normal, mul(color, 0.55), MAT.NEEDLE, [0, 0]);
  vertex(add(origin, w), normal, mul(color, 0.55), MAT.NEEDLE, [1, 0]);
  vertex(add(origin, mul(d, length)), normal, color, MAT.NEEDLE, [0.5, 1]);
  indices.push(base, base + 1, base + 2);
}

function buildBough(y, azimuth, length) {
  const dir = [Math.sin(azimuth), 0, Math.cos(azimuth)];
  const side = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  const point = (t) => add(
    mul(dir, length * t),
    [0, y + length * (0.12 * t - 0.52 * t * t + 0.13 * t * t * t), 0],
  );
  const spread = (t) => 0.31 * length * (1 - t) * Math.min(1, t * 4) + 0.025;

  tube(point(0), point(0.5), point(0.97), (t) => 0.022 * (1 - t * 0.75), 6, 6,
    [0.08, 0.045, 0.025], MAT.BARK);

  const count = Math.round(45 + 190 * length);
  for (let i = 0; i < count; i++) {
    const t = 0.1 + 0.9 * Math.pow(rand(), 0.8);
    const s = rand() < 0.5 ? -1 : 1;
    const q = rand();
    const origin = add(point(t), add(mul(side, s * q * spread(t)), [0, -q * 0.07 * length, 0]));
    const heading = add(
      add(mul(dir, 0.8), mul(side, s * (0.35 + rand() * 0.6))),
      [0, rand() * 0.5 - 0.38, 0],
    );
    const normal = normalize(add(add(mul(dir, 0.55), mul(side, s * 0.4)), [0, 0.65, 0]));
    const color = mix3([0.014, 0.06, 0.038], [0.045, 0.17, 0.09], t * 0.6 + rand() * 0.4);
    needle(origin, heading, (0.13 + rand() * 0.09) * (1.15 - 0.4 * t), 0.012, normal, color);
  }

  // 枝の上に載った雪
  const seed = rand() * 60;
  surface((u, v) => {
    const angle = u * Math.PI * 2;
    const t = mix(0.2, 0.98, v);
    const end = Math.sqrt(Math.max(0, Math.sin(clamp(v, 0, 1) * Math.PI)));
    const ragged = 0.85 + 0.35 * noise3(t * 6 + seed, Math.cos(angle) * 1.2, Math.sin(angle) * 1.2);
    const across = -Math.sin(angle) * (spread(t) * 0.68 + 0.025) * end * ragged;
    const height = Math.cos(angle) > 0 ? 0.07 : 0.018;
    const upward = 0.025 + Math.cos(angle) * height * end * ragged - Math.abs(across) * 0.22;
    return add(point(t), add(mul(side, across), [0, upward, 0]));
  }, 14, 12, [0.91, 0.94, 0.975], MAT.SNOW);
}

function buildTree() {
  inFrame({ ...WORLD, o: TREE }, () => {
    lathe([[0.19, -0.2], [0.15, 0.3], [0.11, 1.8], [0.03, 4.3]], 16, [0.13, 0.07, 0.04], MAT.BARK);
    const tiers = 11;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const y = 0.78 + f * 3.4;
      const length = 1.24 * Math.pow(1 - f, 0.88) + 0.17;
      const count = Math.round(13 - 7 * f);
      lathe([[length * 0.52, y - length * 0.2], [0.02, y + 0.32]], 18, [0.01, 0.032, 0.023], MAT.NEEDLE);
      for (let j = 0; j < count; j++) {
        const az = ((j + (i % 2) * 0.5 + (rand() - 0.5) * 0.35) / count) * Math.PI * 2;
        buildBough(y + (rand() - 0.5) * 0.08, az, length * (0.88 + rand() * 0.24));
      }
    }
    for (let i = 0; i < 130; i++) {
      const az = rand() * Math.PI * 2, h = rand();
      const out = [Math.sin(az), 0, Math.cos(az)];
      needle([0, 4.1 + h * 0.4, 0], add(out, [0, 0.7 + h * 1.6, 0]), 0.16 - h * 0.05, 0.011,
        normalize(add(out, [0, 0.5, 0])), [0.035, 0.14, 0.075]);
    }
    blob([0, 4.53, 0], [0.065, 0.1, 0.065], 0.15, 2, [0.93, 0.95, 0.98], MAT.SNOW, 14, 10);
  });
}

// ───────────────────────── ランタン ─────────────────────────
function buildLantern() {
  const yaw = 0.42;
  const lanternFrame = {
    o: LANTERN,
    x: [Math.cos(yaw), 0, -Math.sin(yaw)],
    y: [0, 1, 0],
    z: [Math.sin(yaw), 0, Math.cos(yaw)],
  };
  const iron = [0.055, 0.05, 0.05];
  inFrame(lanternFrame, () => {
    box([0, 0.045, 0], [0.235, 0.045, 0.235], iron, MAT.METAL);
    box([0, 0.11, 0], [0.2, 0.022, 0.2], iron, MAT.METAL);
    box([0, 0.4, 0], [0.153, 0.27, 0.153], [1, 0.6, 0.25], MAT.GLASS);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      box([x * 0.165, 0.4, z * 0.165], [0.019, 0.28, 0.019], iron, MAT.METAL);
    for (const s of [-1, 1]) {
      box([0, 0.55, s * 0.158], [0.165, 0.009, 0.009], iron, MAT.METAL);
      box([s * 0.158, 0.55, 0], [0.009, 0.009, 0.165], iron, MAT.METAL);
    }
    box([0, 0.69, 0], [0.205, 0.022, 0.205], iron, MAT.METAL);
    lathe([[0, 0.71], [0.35, 0.71], [0.354, 0.74], [0.1, 0.9], [0, 0.9]], 4, iron, MAT.METAL,
      { flat: true, phase: Math.PI / 4 });
    lathe([[0.085, 0.86], [0.085, 0.94], [0.1, 0.95], [0.1, 0.965], [0.04, 0.995], [0, 1.0]],
      24, iron, MAT.METAL);

    surface((u, v) => {
      const ring = u * Math.PI * 2;
      const section = v * Math.PI * 2;
      const r = 0.075 + 0.012 * Math.cos(section);
      return [r * Math.sin(ring), 1.06 + r * Math.cos(ring), -0.012 * Math.sin(section)];
    }, 32, 10, iron, MAT.METAL);

    // 屋根に積もった、角の丸い四角錐状の雪
    surface((u, v) => {
      const a = u * Math.PI * 2;
      const s = Math.sin(a), c = Math.cos(a);
      const t = clamp(v, 0, 1);
      const squareness = mix(6, 2.4, t);
      const square = Math.pow(Math.abs(s) ** squareness + Math.abs(c) ** squareness, -1 / squareness);
      const half = 0.262 - 0.18 * t;
      const lump = 0.85 + 0.3 * noise3(s * 2 + 4, t * 3, c * 2);
      const y = 0.74 + (0.25 - half) * 0.889 + 0.06 * Math.sqrt(Math.min(1, t * 8)) * (1 - 0.5 * t) * lump;
      return [half * square * s, y, half * square * c];
    }, 48, 20, [0.94, 0.95, 0.97], MAT.SNOW);
  });
}

// ───────────────────────── 雪原と遠景の森 ─────────────────────────
function buildLandscape() {
  surface((u, v) => {
    const a = -u * Math.PI * 2;
    const r = 95 * Math.pow(Math.max(v, 0), 2.5);
    const x = r * Math.sin(a), z = r * Math.cos(a);
    return [x, terrain(x, z), z];
  }, 192, 170, [0.82, 0.87, 0.95], MAT.SNOW);

  for (let i = 0; i < 105; i++) {
    const a = ((i + rand() * 0.8) / 105) * Math.PI * 2;
    const r = 23 + rand() * 25;
    const x = r * Math.sin(a), z = r * Math.cos(a);
    const h = 3.4 + rand() * 3.6;
    const shade = 0.75 + rand() * 0.5;
    inFrame({ ...WORLD, o: [x, terrain(x, z) - 0.1, z] }, () => {
      lathe([[0.13, 0], [0.09, h * 0.3]], 6, [0.08, 0.05, 0.04], MAT.BARK);
      for (let k = 0; k < 5; k++) {
        const base = h * (0.1 + k * 0.165);
        const radius = h * 0.24 * (1 - k * 0.17);
        lathe([[radius * 0.3, base + h * 0.03], [radius, base], [radius * 0.45, base + h * 0.13], [0.01, base + h * 0.25]],
          11, mul([0.035, 0.085, 0.08], shade), MAT.FAR_TREE, { phase: rand() * 6 });
      }
    });
  }
}

// ───────────────────────── WGSL ─────────────────────────
const COMMON_WGSL = /* wgsl */ `
struct Scene {
  viewProj: mat4x4f,
  lightViewProj: mat4x4f,
  eye: vec4f,      // w: 時刻
  right: vec4f,    // xyz: 画面端までの右ベクトル, w: 画面幅
  up: vec4f,       // xyz: 画面端までの上ベクトル, w: 画面高
  forward: vec4f,
  sun: vec4f,
  lantern: vec4f,  // w: 炎の揺らぎ
};
@group(0) @binding(0) var<uniform> scene: Scene;

fn hash31(p: vec3f) -> f32 {
  var q = fract(p * 0.1031);
  q = q + vec3f(dot(q, q.zyx + vec3f(31.32)));
  return fract((q.x + q.y) * q.z);
}

fn valueNoise(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let w = f * f * (vec3f(3.0) - 2.0 * f);
  let x00 = mix(hash31(i), hash31(i + vec3f(1.0, 0.0, 0.0)), w.x);
  let x10 = mix(hash31(i + vec3f(0.0, 1.0, 0.0)), hash31(i + vec3f(1.0, 1.0, 0.0)), w.x);
  let x01 = mix(hash31(i + vec3f(0.0, 0.0, 1.0)), hash31(i + vec3f(1.0, 0.0, 1.0)), w.x);
  let x11 = mix(hash31(i + vec3f(0.0, 1.0, 1.0)), hash31(i + vec3f(1.0, 1.0, 1.0)), w.x);
  return mix(mix(x00, x10, w.y), mix(x01, x11, w.y), w.z);
}

fn fbm(p: vec3f) -> f32 {
  var q = p;
  var amplitude = 0.5;
  var total = 0.0;
  for (var i = 0; i < 4; i++) {
    total += amplitude * valueNoise(q);
    q = q * 2.03 + vec3f(17.1, 9.2, 5.4);
    amplitude *= 0.5;
  }
  return total / 0.9375;
}

fn skyBase(d: vec3f) -> vec3f {
  let h = max(d.y, 0.0);
  var color = mix(vec3f(0.66, 0.41, 0.39), vec3f(0.27, 0.30, 0.51), smoothstep(0.01, 0.24, h));
  color = mix(color, vec3f(0.055, 0.105, 0.27), smoothstep(0.18, 0.85, h));
  let glow = pow(max(dot(d, scene.sun.xyz), 0.0), 7.0);
  return color + vec3f(0.55, 0.29, 0.12) * glow;
}

fn finish(color: vec3f, pixel: vec2f) -> vec3f {
  let q = pixel / vec2f(scene.right.w, scene.up.w) - vec2f(0.5);
  let c = max(color, vec3f(0.0)) * (1.0 - 0.45 * dot(q, q));
  let mapped = clamp((c * (2.51 * c + vec3f(0.03))) / (c * (2.43 * c + vec3f(0.59)) + vec3f(0.14)),
    vec3f(0.0), vec3f(1.0));
  let dither = (hash31(vec3f(pixel, 1.7)) - 0.5) / 255.0;
  return pow(mapped, vec3f(1.0 / 2.2)) + vec3f(dither);
}
`;

const SHADOW_WGSL = COMMON_WGSL + /* wgsl */ `
@vertex fn shadowVS(@location(0) position: vec3f) -> @builtin(position) vec4f {
  return scene.lightViewProj * vec4f(position, 1.0);
}
`;

const MAIN_WGSL = COMMON_WGSL + /* wgsl */ `
@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSampler: sampler_comparison;

struct VertexIn {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) color: vec3f,
  @location(3) material: f32,
  @location(4) uv: vec2f,
};
struct VertexOut {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) color: vec3f,
  @location(3) uv: vec2f,
  @location(4) @interpolate(flat) material: f32,
};

@vertex fn mainVS(input: VertexIn) -> VertexOut {
  var out: VertexOut;
  out.clip = scene.viewProj * vec4f(input.position, 1.0);
  out.world = input.position;
  out.normal = input.normal;
  out.color = input.color;
  out.uv = input.uv;
  out.material = input.material;
  return out;
}

fn sunShadow(p: vec3f, n: vec3f) -> f32 {
  let q = scene.lightViewProj * vec4f(p + n * 0.035, 1.0);
  let uv = q.xy * vec2f(0.5, -0.5) + vec2f(0.5);
  if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99 || q.z > 1.0) {
    return 1.0;
  }
  let texel = 2.1 / f32(textureDimensions(shadowMap).x);
  var total = 0.0;
  for (var y = -2; y <= 2; y++) {
    for (var x = -2; x <= 2; x++) {
      let offset = vec2f(f32(x), f32(y)) * texel;
      total += textureSampleCompareLevel(shadowMap, shadowSampler, uv + offset, q.z - 0.0012);
    }
  }
  return total / 25.0;
}

// 球による解析的な環境遮蔽
fn ballOcclusion(p: vec3f, n: vec3f, ball: vec4f) -> f32 {
  let d = ball.xyz - p;
  let d2 = max(dot(d, d), 0.0001);
  let facing = max(dot(n, d / sqrt(d2)), 0.0);
  return 1.0 - 0.78 * facing * min(ball.w * ball.w / d2, 1.0);
}

// ランタンの光に対する球の柔らかい影
fn ballShadow(p: vec3f, l: vec3f, lightDistance: f32, ball: vec4f) -> f32 {
  let oc = p - ball.xyz;
  let b = dot(oc, l);
  if (b >= 0.0 || -b > lightDistance) { return 1.0; }
  let closest = sqrt(max(dot(oc, oc) - b * b, 0.0));
  return smoothstep(ball.w * 0.82, ball.w * 1.12, closest);
}

@fragment fn mainFS(input: VertexOut) -> @location(0) vec4f {
  let p = input.world;
  let baseNormal = normalize(input.normal);
  let toEye = scene.eye.xyz - p;
  let eyeDistance = length(toEye);
  let v = toEye / eyeDistance;
  let dpx = dpdx(p);
  let dpy = dpdy(p);
  let footprint = max(length(dpx), length(dpy));
  let detail = 1.0 - smoothstep(0.008, 0.045, footprint);

  let broad = fbm(p * 3.1);
  let fine = valueNoise(p * 36.0);
  let id = i32(input.material + 0.5);

  var albedo = input.color;
  var height = 0.0;
  var gloss = 20.0;
  var specular = 0.03;
  var snow = 0.0;
  var emission = vec3f(0.0);

  switch id {
    case 0: {
      snow = 1.0;
    }
    case 1: { // フェルト
      let fiber = valueNoise(p * 95.0);
      albedo *= 0.8 + 0.45 * fiber;
      height = fiber * 0.0018 * detail;
      specular = 0.08;
      gloss = 12.0;
    }
    case 2: { // 毛糸
      let x = fract(input.uv.x) - 0.5;
      let y = input.uv.y + abs(x) * 0.9;
      let stitch = 0.55 * (0.5 + 0.5 * cos(6.28318 * y)) + 0.45 * (1.0 - 4.0 * x * x);
      albedo *= mix(0.9, 0.5 + 0.75 * stitch, detail);
      height = stitch * 0.012 * detail;
      specular = 0.02;
    }
    case 3: { // 石
      let grain = fbm(p * 26.0);
      albedo *= 0.65 + 0.8 * grain;
      height = grain * 0.012 * detail;
      specular = 0.55;
      gloss = 48.0;
    }
    case 4: { // にんじん
      let ring = valueNoise(vec3f(input.uv.y * 34.0, sin(input.uv.x * 6.28318) * 1.2, 2.0));
      albedo *= 0.72 + 0.42 * ring;
      height = ring * 0.007 * detail;
      specular = 0.18;
      gloss = 26.0;
    }
    case 5: { // 樹皮
      let ridge = fbm(vec3f(sin(input.uv.x * 1.047) * 5.0, input.uv.y * 1.3, p.y * 5.0));
      albedo *= 0.5 + 1.05 * ridge;
      height = ridge * 0.018 * detail;
      snow = smoothstep(0.58, 0.82, baseNormal.y + (broad - 0.5) * 0.7);
    }
    case 6: { // 針葉
      albedo *= 0.75 + 0.5 * broad;
      specular = 0.05;
    }
    case 7: { // 鉄
      albedo *= 0.75 + 0.5 * fine;
      height = fine * 0.001 * detail;
      specular = 0.6;
      gloss = 38.0;
    }
    case 8: { // 炎に照らされた曇りガラス
      let c = input.uv - vec2f(0.5, 0.42);
      let halo = exp(-(c.x * c.x * 9.0 + c.y * c.y * 6.0));
      let width = 0.09 * smoothstep(0.32, -0.12, c.y) + 0.012;
      let flame = exp(-(c.x * c.x) / (width * width)) * smoothstep(-0.2, -0.1, c.y) * smoothstep(0.32, 0.02, c.y);
      emission = (vec3f(1.0, 0.36, 0.075) * (0.35 + 1.25 * halo) + vec3f(2.6, 1.8, 0.8) * flame) * scene.lantern.w;
      albedo = vec3f(0.12, 0.06, 0.025);
      specular = 0.35;
      gloss = 70.0;
    }
    default: { // 遠景の木
      snow = 0.78 * smoothstep(0.42, 0.62, baseNormal.y * 0.55 + fbm(p * 1.9) * 0.5);
    }
  }

  let snowColor = select(vec3f(0.86, 0.91, 0.97), input.color, id == 0);
  albedo = mix(albedo, snowColor * (0.95 + 0.07 * broad), snow);
  let snowHeight = fbm(p * 7.0) * 0.022 + fine * 0.0032 * detail;
  height = mix(height, snowHeight * (1.0 - smoothstep(0.03, 0.16, footprint)), snow);
  specular = mix(specular, 0.05, snow);

  // 高さの画面微分からバンプ法線を作る
  let r1 = cross(dpy, baseNormal);
  let r2 = cross(baseNormal, dpx);
  let determinant3 = dot(dpx, r1);
  let gradient = sign(determinant3) * (dpdx(height) * r1 + dpdy(height) * r2);
  let n = normalize(baseNormal * max(abs(determinant3), 1e-12) - gradient);

  let bottomBall = vec4f(0.0, 0.85, 0.0, 1.0);
  let middleBall = vec4f(0.0, 2.05, 0.0, 0.74);
  let headBall = vec4f(0.0, 3.09, 0.0, 0.56);
  var ao = ballOcclusion(p, n, bottomBall) * ballOcclusion(p, n, middleBall) * ballOcclusion(p, n, headBall);
  ao *= ballOcclusion(p, n, vec4f(${TREE[0].toFixed(3)}, 1.0, ${TREE[2].toFixed(3)}, 0.8));
  ao *= ballOcclusion(p, n, vec4f(scene.lantern.x, 0.12, scene.lantern.z, 0.22));

  // 夕日の主光源と青い天空光
  let sunColor = vec3f(1.28, 0.98, 0.74);
  let sunVisible = sunShadow(p, baseNormal);
  let wrap = 0.22 * snow;
  let sunDiffuse = max((dot(n, scene.sun.xyz) + wrap) / (1.0 + wrap), 0.0);
  let ambient = mix(vec3f(0.19, 0.20, 0.29), vec3f(0.30, 0.40, 0.64), n.y * 0.5 + 0.5);
  var color = albedo * (sunColor * sunDiffuse * sunVisible + ambient * ao);

  let halfway = normalize(scene.sun.xyz + v);
  let highlight = pow(max(dot(n, halfway), 0.0), gloss) * specular;
  color += sunColor * highlight * sunVisible * 1.6;

  // ランタンの暖かな点光源
  let toLantern = scene.lantern.xyz - p;
  let lanternDistance = length(toLantern);
  let l = toLantern / max(lanternDistance, 0.001);
  var lanternVisible = ballShadow(p, l, lanternDistance, bottomBall);
  lanternVisible *= ballShadow(p, l, lanternDistance, middleBall);
  lanternVisible *= ballShadow(p, l, lanternDistance, headBall);
  let attenuation = scene.lantern.w * lanternVisible / (0.35 + lanternDistance * lanternDistance * 1.15);
  let lanternColor = vec3f(1.65, 0.68, 0.19) * attenuation;
  let lanternDiffuse = max((dot(n, l) + wrap) / (1.0 + wrap), 0.0);
  color += albedo * lanternColor * lanternDiffuse;
  color += lanternColor * specular * pow(max(dot(n, normalize(l + v)), 0.0), gloss);

  let rim = pow(1.0 - max(dot(n, v), 0.0), 3.5);
  color += skyBase(reflect(-v, n)) * rim * mix(specular * 0.8 + 0.015, 0.12, snow) * ao;

  // 視線方向で瞬く雪の結晶
  let cell = floor(p * 72.0);
  let random = hash31(cell);
  let phase = fract(random * 91.7 + dot(v, vec3f(3.1, 4.7, 2.3)));
  let glint = step(0.965, random) * smoothstep(0.82, 1.0, phase);
  color += vec3f(1.2, 1.08, 0.95) * glint * snow * detail * (sunVisible * sunDiffuse + 0.1);

  color += emission;

  let fogAmount = 1.0 - exp(-pow(eyeDistance * 0.0175, 2.0));
  let fogDirection = normalize(vec3f(-v.x, max(-v.y, 0.015), -v.z));
  color = mix(color, skyBase(fogDirection), fogAmount);
  return vec4f(finish(color, input.clip.xy), 1.0);
}
`;

const SKY_WGSL = COMMON_WGSL + /* wgsl */ `
struct SkyOut {
  @builtin(position) clip: vec4f,
  @location(0) ndc: vec2f,
};

@vertex fn skyVS(@builtin(vertex_index) index: u32) -> SkyOut {
  let xy = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2.0 - vec2f(1.0);
  var out: SkyOut;
  out.clip = vec4f(xy, 1.0, 1.0);
  out.ndc = xy;
  return out;
}

@fragment fn skyFS(input: SkyOut) -> @location(0) vec4f {
  let d = normalize(scene.forward.xyz + scene.right.xyz * input.ndc.x + scene.up.xyz * input.ndc.y);
  let flatLength = max(length(d.xz), 0.0001);
  let around = d.xz / flatLength;
  let slope = d.y / flatLength;
  var color = skyBase(d);

  // 淡い筋雲
  let cloudPoint = d / max(d.y + 0.12, 0.06);
  let cloud = smoothstep(0.5, 0.82, fbm(vec3f(cloudPoint.x * 0.7, 2.0, cloudPoint.z * 1.8)));
  color += vec3f(0.26, 0.14, 0.13) * cloud * smoothstep(0.02, 0.16, d.y) * (1.0 - smoothstep(0.35, 0.8, d.y));

  // 星
  let starCell = floor(d * 170.0);
  let star = step(0.9975, hash31(starCell)) * smoothstep(0.45, 0.1, length(fract(d * 170.0) - vec3f(0.5)));
  color += vec3f(0.6, 0.7, 0.9) * star * smoothstep(0.22, 0.6, d.y);

  // 二重の山並み
  let farRidge = 0.05 + 0.15 * fbm(vec3f(around * 3.6, 1.3));
  let farColor = mix(vec3f(0.50, 0.38, 0.44), vec3f(0.35, 0.35, 0.50), smoothstep(0.02, 0.14, slope));
  color = mix(farColor, color, smoothstep(farRidge - 0.001, farRidge + 0.001, slope));
  let nearRidge = 0.015 + 0.105 * fbm(vec3f(around * 6.5, 7.8));
  let nearColor = mix(vec3f(0.46, 0.34, 0.39), vec3f(0.23, 0.26, 0.40), smoothstep(0.0, 0.08, slope));
  color = mix(nearColor, color, smoothstep(nearRidge - 0.001, nearRidge + 0.001, slope));

  return vec4f(finish(color, input.clip.xy), 1.0);
}
`;

// インスタンス 0 はランタンの光芒、それ以降は降る雪
const PARTICLE_WGSL = COMMON_WGSL + /* wgsl */ `
struct ParticleOut {
  @builtin(position) clip: vec4f,
  @location(0) corner: vec2f,
  @location(1) @interpolate(flat) opacity: f32,
  @location(2) @interpolate(flat) halo: f32,
};

@vertex fn particleVS(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32,
) -> ParticleOut {
  var corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
    vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
  );
  let corner = corners[vertexIndex];
  var center: vec3f;
  var size: f32;
  var out: ParticleOut;

  if (instanceIndex == 0u) {
    center = scene.lantern.xyz + normalize(scene.eye.xyz - scene.lantern.xyz) * 0.5;
    size = 1.15;
    out.opacity = scene.lantern.w;
    out.halo = 1.0;
  } else {
    let k = f32(instanceIndex);
    let a = hash31(vec3f(k, 1.3, 7.1));
    let b = hash31(vec3f(k, 5.9, 2.7));
    let c = hash31(vec3f(k, 9.4, 4.2));
    let time = scene.eye.w;
    center = vec3f(
      (a - 0.5) * 17.0 + sin(time * 0.55 + a * 40.0) * 0.3,
      fract(b - time * (0.045 + 0.035 * c)) * 8.5,
      (c - 0.5) * 17.0 + cos(time * 0.45 + b * 40.0) * 0.3
    );
    size = 0.011 + 0.018 * fract(a * 17.0 + b * 5.0);
    out.opacity = 0.75 * smoothstep(1.5, 4.0, distance(center, scene.eye.xyz));
    out.halo = 0.0;
  }

  let world = center + (normalize(scene.right.xyz) * corner.x + normalize(scene.up.xyz) * corner.y) * size;
  out.clip = scene.viewProj * vec4f(world, 1.0);
  out.corner = corner;
  return out;
}

@fragment fn particleFS(input: ParticleOut) -> @location(0) vec4f {
  let edge = max(1.0 - length(input.corner), 0.0);
  let glow = vec3f(0.62, 0.29, 0.09) * edge * edge * edge * input.opacity;
  let alpha = smoothstep(0.0, 0.75, edge) * input.opacity;
  let flake = vec4f(vec3f(0.94, 0.95, 1.0) * alpha, alpha);
  return mix(flake, vec4f(glow, 0.0), input.halo);
}
`;

// ───────────────────────── ページ表示とカメラ操作 ─────────────────────────
const canvas = document.getElementById("gpu");
document.documentElement.style.cssText += "height:100%;";
document.body.style.cssText += "margin:0;height:100%;overflow:hidden;background:#29304a;";
canvas.style.cssText +=
  "display:block;position:fixed;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;";

function showMessage(text) {
  let panel = document.getElementById("gpu-message");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "gpu-message";
    panel.setAttribute("role", "alert");
    panel.style.cssText =
      "position:fixed;inset:0;display:grid;place-items:center;padding:2rem;box-sizing:border-box;" +
      "background:#29304a;color:#f4f6ff;font:16px/1.8 sans-serif;text-align:center;white-space:pre-line;";
    document.body.appendChild(panel);
  }
  panel.textContent = text;
}

const VIEW_CENTER = [-0.5, 2.05, -0.15];
const goal = { yaw: 0.18, pitch: 0.09, distance: 9.8 };
const view = { ...goal };

function setupControls() {
  const pointers = new Map();
  const zoom = (factor) => {
    goal.distance = clamp(goal.distance * factor, 4.2, 17);
  };
  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const before = pointers.size === 2 ? pinchLength() : 0;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointers.size === 1) {
      goal.yaw -= dx * 0.0065;
      goal.pitch = clamp(goal.pitch + dy * 0.005, -0.12, 1.4);
    } else if (pointers.size === 2) {
      zoom(before / Math.max(pinchLength(), 1));
    }
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    zoom(Math.exp(clamp(event.deltaY * unit, -400, 400) * 0.0011));
  }, { passive: false });
}

// ───────────────────────── WebGPU 本体 ─────────────────────────
async function main() {
  if (!navigator.gpu) {
    showMessage(
      "このブラウザーでは WebGPU を利用できません。\n" +
      "WebGPU 対応の最新ブラウザーで、HTTPS または localhost から開いてください。",
    );
    return;
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    showMessage("利用できる GPU が見つかりませんでした。\nブラウザーのハードウェアアクセラレーション設定をご確認ください。");
    return;
  }
  const device = await adapter.requestDevice();
  let running = true;
  device.lost.then((info) => {
    running = false;
    showMessage("GPU との接続が失われました。ページを再読み込みしてください。\n" + info.message);
  });
  device.addEventListener("uncapturederror", (event) => console.error(event.error.message));

  const context = canvas.getContext("webgpu");
  if (!context) {
    showMessage("WebGPU の描画コンテキストを作成できませんでした。");
    return;
  }
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });

  buildLandscape();
  buildSnowman();
  buildTree();
  buildLantern();

  const upload = (data, usage) => {
    const buffer = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(buffer, 0, data);
    return buffer;
  };
  const indexCount = indices.length;
  const vertexBuffer = upload(new Float32Array(vertices), GPUBufferUsage.VERTEX);
  const indexBuffer = upload(new Uint32Array(indices), GPUBufferUsage.INDEX);
  vertices.length = 0;
  indices.length = 0;

  // mat4x4f 2個 + vec4f 6個 = 224 バイト (すべて 16 バイト境界)
  const uniformData = new Float32Array(56);
  const uniformBuffer = device.createBuffer({
    size: uniformData.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });

  const SHADOW_SIZE = 2048;
  const shadowView = device.createTexture({
    size: [SHADOW_SIZE, SHADOW_SIZE],
    format: "depth32float",
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  }).createView();

  const sceneLayout = device.createBindGroupLayout({
    entries: [{
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: { type: "uniform" },
    }],
  });
  const shadowLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "depth" } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "comparison" } },
    ],
  });
  const sceneGroup = device.createBindGroup({
    layout: sceneLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });
  const shadowGroup = device.createBindGroup({
    layout: shadowLayout,
    entries: [
      { binding: 0, resource: shadowView },
      {
        binding: 1,
        resource: device.createSampler({ compare: "less-equal", magFilter: "linear", minFilter: "linear" }),
      },
    ],
  });

  const sceneOnly = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout] });
  const sceneAndShadow = device.createPipelineLayout({ bindGroupLayouts: [sceneLayout, shadowLayout] });
  const module = (label, code) => device.createShaderModule({ label, code });
  const shadowModule = module("shadow", SHADOW_WGSL);
  const mainModule = module("main", MAIN_WGSL);
  const skyModule = module("sky", SKY_WGSL);
  const particleModule = module("particles", PARTICLE_WGSL);

  const arrayStride = FLOATS_PER_VERTEX * 4;
  const DEPTH_FORMAT = "depth24plus";
  const multisample = { count: 4 };
  const primitive = { topology: "triangle-list", cullMode: "none" };

  const [shadowPipeline, mainPipeline, skyPipeline, particlePipeline] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: sceneOnly,
      vertex: {
        module: shadowModule,
        entryPoint: "shadowVS",
        buffers: [{ arrayStride, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }] }],
      },
      primitive,
      depthStencil: {
        format: "depth32float", depthWriteEnabled: true, depthCompare: "less",
        depthBias: 2, depthBiasSlopeScale: 2,
      },
    }),
    device.createRenderPipelineAsync({
      layout: sceneAndShadow,
      vertex: {
        module: mainModule,
        entryPoint: "mainVS",
        buffers: [{
          arrayStride,
          attributes: [
            { shaderLocation: 0, offset: 0, format: "float32x3" },
            { shaderLocation: 1, offset: 12, format: "float32x3" },
            { shaderLocation: 2, offset: 24, format: "float32x3" },
            { shaderLocation: 3, offset: 36, format: "float32" },
            { shaderLocation: 4, offset: 40, format: "float32x2" },
          ],
        }],
      },
      fragment: { module: mainModule, entryPoint: "mainFS", targets: [{ format }] },
      primitive,
      multisample,
      depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: true, depthCompare: "less" },
    }),
    device.createRenderPipelineAsync({
      layout: sceneOnly,
      vertex: { module: skyModule, entryPoint: "skyVS" },
      fragment: { module: skyModule, entryPoint: "skyFS", targets: [{ format }] },
      primitive,
      multisample,
      depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: "less-equal" },
    }),
    device.createRenderPipelineAsync({
      layout: sceneOnly,
      vertex: { module: particleModule, entryPoint: "particleVS" },
      fragment: {
        module: particleModule,
        entryPoint: "particleFS",
        targets: [{
          format,
          blend: {
            color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
            alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
          },
        }],
      },
      primitive,
      multisample,
      depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: false, depthCompare: "less" },
    }),
  ]);

  // 画面サイズに依存するテクスチャ
  let colorTexture = null;
  let depthTexture = null;
  let colorView = null;
  let depthView = null;
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const limit = device.limits.maxTextureDimension2D;
    const width = clamp(Math.round(canvas.clientWidth * ratio), 1, limit);
    const height = clamp(Math.round(canvas.clientHeight * ratio), 1, limit);
    if (colorTexture && canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    colorTexture?.destroy();
    depthTexture?.destroy();
    const create = (textureFormat) => device.createTexture({
      size: [width, height],
      sampleCount: 4,
      format: textureFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    colorTexture = create(format);
    depthTexture = create(DEPTH_FORMAT);
    colorView = colorTexture.createView();
    depthView = depthTexture.createView();
  }

  const sun = normalize([-0.58, 0.52, 0.72]);
  const shadowCenter = [-0.7, 2.0, -0.6];
  const lightViewProj = multiply4(
    orthographic(4.9, 1, 34),
    lookAt(add(shadowCenter, mul(sun, 14)), shadowCenter),
  );

  function updateUniforms(time) {
    const aspect = canvas.width / canvas.height;
    // 縦長では横方向の画角を保ち、被写体が切れないようにする
    const tanY = 0.287 * Math.max(1, 1 / aspect);
    const tanX = tanY * aspect;

    const eye = add(VIEW_CENTER, mul(direction(view.yaw, view.pitch), view.distance));
    eye[1] = Math.max(eye[1], terrain(eye[0], eye[2]) + 0.4);
    const forward = normalize(sub(VIEW_CENTER, eye));
    const right = normalize(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    const flicker = 1 + 0.05 * Math.sin(time * 7.3) + 0.035 * Math.sin(time * 12.7 + 1.4);

    uniformData.set(multiply4(perspective(tanX, tanY, 0.2, 220), lookAt(eye, VIEW_CENTER)), 0);
    uniformData.set(lightViewProj, 16);
    uniformData.set([...eye, time], 32);
    uniformData.set([...mul(right, tanX), canvas.width], 36);
    uniformData.set([...mul(up, tanY), canvas.height], 40);
    uniformData.set([...forward, 0], 44);
    uniformData.set([...sun, 0], 48);
    uniformData.set([...LANTERN_LIGHT, flicker], 52);
    device.queue.writeBuffer(uniformBuffer, 0, uniformData);
  }

  function drawMeshes(pass) {
    pass.setVertexBuffer(0, vertexBuffer);
    pass.setIndexBuffer(indexBuffer, "uint32");
    pass.drawIndexed(indexCount);
  }

  let shadowReady = false;
  let previousTime = performance.now();

  function render(now) {
    if (!running) return;
    const dt = clamp((now - previousTime) / 1000, 0, 0.1);
    previousTime = now;
    const follow = 1 - Math.exp(-dt * 13);
    for (const key of ["yaw", "pitch", "distance"]) view[key] = mix(view[key], goal[key], follow);

    resize();
    updateUniforms(now / 1000);
    const encoder = device.createCommandEncoder();

    // 形状も太陽も動かないため、影の描画は最初の1回だけ
    if (!shadowReady) {
      const pass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView, depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "store",
        },
      });
      pass.setPipeline(shadowPipeline);
      pass.setBindGroup(0, sceneGroup);
      drawMeshes(pass);
      pass.end();
      shadowReady = true;
    }

    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorView,
        resolveTarget: context.getCurrentTexture().createView(),
        clearValue: { r: 0.16, g: 0.19, b: 0.29, a: 1 },
        loadOp: "clear",
        storeOp: "discard",
      }],
      depthStencilAttachment: {
        view: depthView, depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard",
      },
    });
    pass.setBindGroup(0, sceneGroup);
    pass.setBindGroup(1, shadowGroup);
    pass.setPipeline(mainPipeline);
    drawMeshes(pass);
    pass.setPipeline(skyPipeline);
    pass.draw(3);
    pass.setPipeline(particlePipeline);
    pass.draw(6, 650);
    pass.end();

    device.queue.submit([encoder.finish()]);
    requestAnimationFrame(render);
  }

  setupControls();
  requestAnimationFrame(render);
}

main().catch((error) => {
  console.error(error);
  showMessage("WebGPU の初期化中にエラーが発生しました。\n" + (error?.message ?? error));
});
