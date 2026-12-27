import {
  createEngine, createSceneContext, createArcRotateCamera, attachControl,
  setCameraLimits, createHemisphericLight, createDirectionalLight,
  createStandardMaterial, createMeshFromData, addToScene, registerScene,
  startEngine, resizeEngine
} from "@babylonjs/lite";

// ---------------------------------------------------------------- 数学ヘルパー
const TAU = Math.PI * 2;
const UP = [0, 1, 0];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (lo, hi, x) => {
  const t = clamp((x - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};

let seed = 20261;
function random(lo = 0, hi = 1) {
  seed = (seed * 16807) % 2147483647;
  return lo + (hi - lo) * (seed / 2147483647);
}

// 0〜1 の値を返す滑らかな 3D バリューノイズ
function hash(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy), fz = smooth(0, 1, z - iz);
  const layer = (k) => lerp(
    lerp(hash(ix, iy, k), hash(ix + 1, iy, k), fx),
    lerp(hash(ix, iy + 1, k), hash(ix + 1, iy + 1, k), fx), fy);
  return lerp(layer(iz), layer(iz + 1), fz);
}

// axis を軸とする直交基底（X × Y = axis）
function basis(axis, ref) {
  const T = norm(axis);
  const r = ref || (Math.abs(T[1]) > 0.9 ? [0, 0, 1] : UP);
  const X = norm(cross(r, T));
  return [X, cross(T, X), T];
}

// 点列を通る Catmull-Rom 曲線
function curve(points) {
  const n = points.length - 1;
  return (v) => {
    const s = clamp(v, 0, 1) * n;
    const i = Math.min(Math.floor(s), n - 1);
    const t = s - i;
    const a = points[Math.max(i - 1, 0)], b = points[i];
    const c = points[i + 1], d = points[Math.min(i + 2, n)];
    return [0, 1, 2].map((k) => 0.5 * (
      2 * b[k] + (c[k] - a[k]) * t +
      (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
      (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  };
}

// 管の両端を丸く閉じる半径係数
function endCap(v, e = 0.06) {
  const d = Math.min(v, 1 - v) / e;
  return d >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d)));
}

// ---------------------------------------------------------------- 形状ビルダー
// 同じ材質の形状は 1 つの geometry にまとめ、描画回数を抑える。
const geometry = () => ({ p: [], n: [], c: [], i: [] });

// 表裏どちらの巻き順でも表示されるよう、両向きの三角形を登録する
function triangle(geo, a, b, c) {
  geo.i.push(a, b, c, a, c, b);
}

// パラメトリック曲面。法線は中心差分 (df/du × df/dv) で求める。
function surface(geo, nu, nv, f, { normal, contact } = {}) {
  const start = geo.p.length / 3;
  const e = 1e-4;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      const p = f(u, v);
      let n;
      if (normal) {
        n = normal(u, v);
      } else {
        const w = clamp(v, 0.002, 0.998);
        n = norm(cross(
          mul(sub(f(u + e, w), f(u - e, w)), 1e4),
          mul(sub(f(u, w + e), f(u, w - e)), 1e4)));
      }
      geo.p.push(...p);
      geo.n.push(...n);
      geo.c.push(contact ? contact(p) : 0);
    }
  }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = start + j * row + i;
      triangle(geo, a, a + 1, a + row);
      triangle(geo, a + 1, a + row + 1, a + row);
    }
  }
}

// 回転体。profile(v) は [半径, 軸方向の高さ]
function lathe(geo, origin, axis, profile, nu = 32, nv = 12) {
  const [X, Y, T] = basis(axis);
  surface(geo, nu, nv, (u, v) => {
    const [r, h] = profile(v);
    const a = u * TAU;
    return add(origin, add(mul(T, h),
      add(mul(X, r * Math.cos(a)), mul(Y, r * Math.sin(a)))));
  });
}

// 折れ線断面の回転体。角をくっきり残す
function latheHard(geo, origin, axis, points, nu = 40, nv = 2) {
  for (let k = 0; k < points.length - 1; k++) {
    const a = points[k], b = points[k + 1];
    lathe(geo, origin, axis,
      (v) => [lerp(a[0], b[0], v), lerp(a[1], b[1], v)], nu, nv);
  }
}

// 軸方向に潰せる、表面の凸凹した楕円体
function blob(geo, center, axis, side, along, rough = 0, nu = 16, nv = 10) {
  const [X, Y, T] = basis(axis);
  const s = rough ? random(0, 50) : 0;
  surface(geo, nu, nv, (u, v) => {
    const a = u * TAU, r = Math.sin(Math.PI * v), h = -Math.cos(Math.PI * v);
    const x = r * Math.cos(a), y = r * Math.sin(a);
    const k = rough ? 1 + rough * (noise(x * 1.8 + s, y * 1.8 + s, h * 1.8 + s) - 0.5) : 1;
    return add(center, add(mul(T, h * along * k),
      add(mul(X, x * side * k), mul(Y, y * side * k))));
  });
}

// 曲線に沿って断面 section(角度, v) を押し出す
function sweep(geo, path, section, { ref = UP, nu = 12, nv = 24, from = 0, to = 1 } = {}) {
  surface(geo, nu, nv, (u, t) => {
    const v = lerp(from, to, t);
    const [X, Y] = basis(sub(path(v + 1e-3), path(v - 1e-3)), ref);
    const [x, y] = section(u * TAU, v);
    return add(path(v), add(mul(X, x), mul(Y, y)));
  });
}

function twig(geo, points, r0, r1, nv = 24) {
  sweep(geo, curve(points), (a, v) => {
    const r = lerp(r0, r1, v) * endCap(v) * (1 + 0.12 * Math.sin(3 * a + v * 14));
    return [r * Math.cos(a), r * Math.sin(a)];
  }, { ref: [0, 0, -1], nu: 10, nv });
}

// 四角錐台（上下の幅が同じなら箱）。y は底面の高さ
function prism(geo, [x, y, z], bottom, top, height, yaw) {
  const corner = (k, w, h) => {
    const a = yaw + Math.PI / 4 + k * Math.PI / 2;
    const r = w * Math.SQRT1_2;
    return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)];
  };
  const lo = [0, 1, 2, 3].map((k) => corner(k, bottom, 0));
  const hi = [0, 1, 2, 3].map((k) => corner(k, top, height));
  const center = [x, y + height / 2, z];
  const faces = [lo, hi];
  for (let k = 0; k < 4; k++) {
    const m = (k + 1) % 4;
    faces.push([lo[k], lo[m], hi[m], hi[k]]);
  }
  for (const q of faces) {
    let n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    if (dot(n, sub(q[0], center)) < 0) n = mul(n, -1);
    const s = geo.p.length / 3;
    for (const p of q) {
      geo.p.push(...p);
      geo.n.push(...n);
      geo.c.push(0);
    }
    triangle(geo, s, s + 1, s + 2);
    triangle(geo, s, s + 2, s + 3);
  }
}

// ---------------------------------------------------------------- 光と焼き込み影
const SUN = norm([-0.66, 0.62, -0.42]); // 太陽のある方向（左手前の上空）
const FILL = norm([0.75, 0.3, -0.6]);   // 右手前からの弱い補助光
const SUN_SIDE = norm(sub(UP, mul(SUN, SUN[1])));

const occluders = [];
const castSphere = (c, r) => occluders.push({ c, r });
let hatBrim = null;

function sunVisibility(p) {
  let visible = 1;
  for (const { c, r } of occluders) {
    const q = sub(c, p);
    const t = dot(q, SUN);
    if (t <= 0) continue;
    const d = Math.sqrt(Math.max(0, dot(q, q) - t * t));
    const w = 0.015 + 0.05 * t; // 遠い影ほど輪郭をぼかす
    if (d > r + w) continue;
    const shade = (1 - smooth(-w, w, d - r)) * smooth(0, r * 0.5, t);
    visible = Math.min(visible, 1 - shade);
  }
  if (hatBrim) {
    const t = dot(sub(hatBrim.c, p), hatBrim.axis) / dot(SUN, hatBrim.axis);
    if (t > 0.01) {
      const q = sub(add(p, mul(SUN, t)), hatBrim.c);
      const w = 0.015 + 0.05 * t;
      const shade = 1 - smooth(-w, w, Math.hypot(...q) - hatBrim.r);
      visible = Math.min(visible, 1 - shade * smooth(0.01, 0.05, t));
    }
  }
  return visible;
}

// 影になる頂点の法線を太陽から背けることで、
// テクスチャーなしに滑らかな落ち影と接地影を表現する。
function bakeNormal(p, n, contact) {
  const d = dot(n, SUN);
  if (d <= 0 && contact === 0) return n;
  const s = d > 0 ? sunVisibility(add(p, mul(n, 0.008))) : 1;
  if (s > 0.999 && contact < 0.001) return n;
  const target = clamp(d * s - 0.7 * contact, -0.95, 0.999);
  const side = norm(add(sub(n, mul(SUN, d)), mul(SUN_SIDE, 0.02)));
  return add(mul(SUN, target), mul(side, Math.sqrt(1 - target * target)));
}

// ---------------------------------------------------------------- 配置と地形
const TREE = [-1.7, 1.3];
const LANTERN = [1.22, -0.62];

const footprints = [];
{
  const trail = curve([
    [0.78, 0, -1.4], [1.95, 0, -1.15], [2.75, 0, 0.1], [3.0, 0, 1.8], [3.7, 0, 3.8]
  ]);
  const count = 20;
  for (let k = 0; k < count; k++) {
    const v = k / (count - 1);
    const p = trail(v);
    const t = norm(sub(trail(v + 0.01), trail(v - 0.01)));
    const side = k % 2 ? 0.1 : -0.1;
    footprints.push({ x: p[0] - t[2] * side, z: p[2] + t[0] * side, tx: t[0], tz: t[2] });
  }
}

function groundHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.16 * (noise(x * 0.45, 3, z * 0.45) - 0.5) * smooth(0.6, 3, r);
  h += 0.022 * (noise(x * 2.6, 8, z * 2.6) - 0.5);
  h += 0.008 * (noise(x * 7, 5, z * 7) - 0.5);
  h += smooth(9, 42, r) * (0.3 + 3.2 * noise(x * 0.075, 1, z * 0.075));
  // 根元に寄せた雪
  h += 0.13 * (1 - smooth(0.5, 1.3, r));
  h += 0.15 * (1 - smooth(0.1, 0.95, Math.hypot(x - TREE[0], z - TREE[1])));
  h += 0.03 * (1 - smooth(0.2, 0.5, Math.hypot(x - LANTERN[0], z - LANTERN[1])));
  for (const f of footprints) {
    const dx = x - f.x, dz = z - f.z;
    if (dx * dx + dz * dz > 0.09) continue;
    const along = (dx * f.tx + dz * f.tz) / 0.13;
    const across = (dx * f.tz - dz * f.tx) / 0.075;
    const q = along * along + across * across;
    h += -0.055 * Math.exp(-q * q) + 0.012 * Math.exp(-(q - 2) * (q - 2) * 2);
  }
  return h;
}

function contactShade([x, , z]) {
  const ring = (cx, cz, r, width) =>
    1 - smooth(r, r + width, Math.hypot(x - cx, z - cz));
  return Math.max(
    0.85 * ring(0, 0, 0.58, 0.34),
    0.6 * ring(TREE[0], TREE[1], 0.12, 0.75),
    0.65 * ring(LANTERN[0], LANTERN[1], 0.14, 0.16));
}

function buildGround(snow) {
  // 中央は細かく、地平線に向かって粗くなる格子
  const warp = (w) => 5.5 * w + 54.5 * Math.pow(w, 9);
  surface(snow, 240, 240, (u, v) => {
    const x = warp(2 * v - 1), z = warp(2 * u - 1);
    return [x, groundHeight(x, z), z];
  }, { contact: contactShade });
}

// ---------------------------------------------------------------- 雪だるま
// 正面 (-Z) を基準に、方位角と仰角から方向を得る
const facing = (az, el) => [
  Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)
];

function snowball(snow, center, rx, ry, offset) {
  const at = (d) => {
    const k = 1
      + 0.04 * (noise(d[0] * 2.2 + offset, d[1] * 2.2 + 9, d[2] * 2.2 + 9) - 0.5)
      + 0.016 * (noise(d[0] * 7 + offset, d[1] * 7 + 20, d[2] * 7 + 20) - 0.5);
    return add(center, [d[0] * rx * k, d[1] * ry * k, d[2] * rx * k]);
  };
  surface(snow, 96, 64, (u, v) => {
    const a = u * TAU, s = Math.sin(Math.PI * v);
    return at([Math.sin(a) * s, -Math.cos(Math.PI * v), Math.cos(a) * s]);
  });
  castSphere(center, (rx + ry) / 2 * 0.985);
  return { center, at };
}

function buildSnowman(g) {
  const lower = snowball(g.snow, [0, 0.7, 0], 0.86, 0.8, 3);
  const middle = snowball(g.snow, [0, 1.62, 0], 0.62, 0.59, 17);
  const head = snowball(g.snow, [0, 2.45, 0], 0.45, 0.44, 31);

  // 石の目と、弧を描く笑った口
  for (const az of [-0.37, 0.37]) {
    const d = facing(az, 0.3);
    blob(g.stone, add(head.at(d), mul(d, 0.012)), d, 0.058, 0.04, 0.22, 20, 14);
  }
  for (let k = -3; k <= 3; k++) {
    const t = k / 3;
    const d = facing(t * 0.5, -0.41 + 0.27 * t * t);
    blob(g.stone, add(head.at(d), mul(d, 0.007)), d,
      0.031 - 0.004 * Math.abs(t), 0.026, 0.35, 14, 10);
  }

  // にんじんの鼻（細かな輪状のくびれ付き）
  const noseAxis = norm([0.07, -0.04, -1]);
  const noseBase = [0, 2.45, -0.39];
  lathe(g.carrot, noseBase, noseAxis, (v) => {
    const taper = Math.pow(Math.max(0, 1 - v), 0.8) * Math.min(1, 0.6 + v * 6);
    return [0.078 * taper * (1 + 0.05 * Math.sin(v * 48)), v * 0.44];
  }, 24, 48);
  for (let k = 0; k < 6; k++) {
    castSphere(add(noseBase, mul(noseAxis, 0.06 + k * 0.06)), 0.056 * (1 - k / 7));
  }

  // 縁と糸のあるボタン
  const buttons = [[middle, 0.4], [middle, 0.04], [middle, -0.3], [lower, 0.42]];
  for (const [ball, el] of buttons) {
    const d = facing(0, el);
    const c = add(ball.at(d), mul(d, 0.004));
    latheHard(g.button, c, d, [
      [0.058, -0.02], [0.06, 0.014], [0.053, 0.024], [0.044, 0.022], [0.038, 0.013], [0, 0.013]
    ], 28);
    const [X, Y] = basis(d);
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = add(add(c, mul(d, 0.014)), add(mul(X, x * 0.013), mul(Y, y * 0.013)));
      blob(g.cream, p, d, 0.007, 0.004, 0, 8, 6);
    }
  }

  buildScarf(g, middle);
  buildHat(g);
  buildArms(g);
}

function buildScarf(g, middle) {
  // 首に巻いた編み地のマフラー
  const ring = (v) => {
    const a = v * TAU;
    return [0.355 * Math.cos(a), 2.09 + 0.02 * Math.sin(a), 0.355 * Math.sin(a)];
  };
  sweep(g.scarf, ring, (a, v) => {
    const knit = 1 + 0.055 * Math.cos(44 * v * TAU + 3 * a);
    return [0.112 * knit * Math.cos(a), 0.1 * knit * Math.sin(a)];
  }, { nu: 24, nv: 300 });
  for (let k = 0; k < 16; k++) castSphere(ring(k / 16), 0.085);

  // 結び目
  const knotDir = facing(0.62, 0);
  blob(g.scarf, [knotDir[0] * 0.45, 2.06, knotDir[2] * 0.45], [0.5, 1, 0], 0.095, 0.115, 0.12, 24, 16);

  // 胴の丸みに沿って垂れる、縞模様の両端
  const stripes = [0, 0.62, 0.7, 0.78, 0.86, 1];
  for (const [az, bottom] of [[0.5, -0.25], [0.86, 0.12]]) {
    const points = [];
    for (let k = 0; k <= 5; k++) {
      const d = facing(az + 0.02 * Math.sin(k * 2), lerp(0.88, bottom, k / 5));
      points.push(add(middle.at(d), mul(d, 0.04)));
    }
    const path = curve(points);
    const ref = facing(az, 0.3);
    for (let k = 0; k < stripes.length - 1; k++) {
      sweep(k % 2 ? g.cream : g.scarf, path, (a, v) => [
        0.088 * Math.cos(a),
        0.03 * (1 + 0.2 * Math.cos(v * 130)) * Math.sin(a)
      ], { ref, nu: 20, nv: k === 0 ? 72 : 14, from: stripes[k], to: stripes[k + 1] });
    }
    // 房飾り
    const end = path(1);
    const side = [Math.cos(az), 0, Math.sin(az)];
    for (let k = -3; k <= 3; k++) {
      const p = add(end, mul(side, k * 0.024));
      const fringe = curve([
        add(p, [0, 0.015, 0]),
        add(p, [0, -0.04, 0]),
        add(p, add([0, -0.09, 0], mul(side, k * 0.004)))
      ]);
      sweep(g.scarf, fringe, (a, v) => [
        0.011 * endCap(v, 0.2) * Math.cos(a), 0.011 * endCap(v, 0.2) * Math.sin(a)
      ], { ref, nu: 8, nv: 8 });
    }
  }
}

function buildHat(g) {
  const origin = [0.01, 2.75, 0.02];
  const axis = norm([0.1, 1, 0.05]);
  const [X, Y] = basis(axis);
  const onHat = (r, a, h) => add(add(origin, mul(axis, h)),
    add(mul(X, r * Math.cos(a)), mul(Y, r * Math.sin(a))));

  latheHard(g.hat, origin, axis, [
    [0, 0], [0.49, 0], [0.515, 0.012], [0.52, 0.032], [0.5, 0.048], [0.31, 0.036],
    [0.292, 0.25], [0.315, 0.5], [0.303, 0.525], [0, 0.53]
  ], 64, 3);
  latheHard(g.scarf, origin, axis, [
    [0.3, 0.034], [0.322, 0.036], [0.314, 0.135], [0.295, 0.138]
  ], 64);

  // 帽子に積もった雪
  blob(g.snow, onHat(0, 0, 0.53), axis, 0.275, 0.065, 0.22, 40, 20);
  for (const [a, size] of [[0.3, 0.085], [1.0, 0.07], [2.7, 0.08], [3.5, 0.09], [4.9, 0.065]]) {
    blob(g.snow, onHat(0.41, a, 0.045), axis, size, 0.032, 0.35, 20, 12);
  }

  hatBrim = { c: onHat(0, 0, 0.02), axis, r: 0.51 };
  for (let k = 0; k < 5; k++) castSphere(onHat(0, 0, 0.16 + k * 0.07), 0.26);
}

function buildArms(g) {
  const arms = [
    { // 高く上げて手を振る腕
      main: [[0.45, 1.7, -0.08], [0.78, 1.82, -0.16], [1.06, 2.06, -0.2], [1.32, 2.38, -0.2]],
      twigs: [
        [[1.2, 2.23, -0.2], [1.33, 2.31, -0.22], [1.48, 2.36, -0.2]],
        [[1.18, 2.2, -0.2], [1.19, 2.35, -0.2], [1.15, 2.5, -0.23]],
        [[0.88, 1.89, -0.17], [1.02, 1.89, -0.24], [1.14, 1.94, -0.31]]
      ]
    },
    { // ゆったり広げた腕
      main: [[-0.45, 1.7, -0.08], [-0.78, 1.74, -0.18], [-1.06, 1.86, -0.26], [-1.36, 1.94, -0.3]],
      twigs: [
        [[-1.18, 1.9, -0.28], [-1.29, 2.01, -0.28], [-1.36, 2.14, -0.25]],
        [[-1.2, 1.9, -0.28], [-1.33, 1.85, -0.35], [-1.46, 1.83, -0.38]],
        [[-0.86, 1.77, -0.2], [-0.94, 1.9, -0.19], [-0.98, 2.02, -0.15]]
      ]
    }
  ];
  for (const { main, twigs } of arms) {
    twig(g.bark, main, 0.042, 0.017, 36);
    for (const points of twigs) twig(g.bark, points, 0.019, 0.009, 16);
    const path = curve(main);
    for (let k = 0; k < 14; k++) castSphere(path(0.12 + k * 0.066), 0.034);
    // 枝の上に細く残った雪
    for (const [from, to] of [[0.3, 0.52], [0.6, 0.78]]) {
      const cap = curve([0, 0.33, 0.67, 1].map(
        (t) => add(path(lerp(from, to, t)), [0, 0.027, 0])));
      sweep(g.snow, cap, (a, v) => [
        0.027 * endCap(v, 0.25) * Math.cos(a), 0.019 * endCap(v, 0.25) * Math.sin(a)
      ], { ref: [0, 0, -1], nu: 12, nv: 16 });
    }
  }
}

// ---------------------------------------------------------------- モミの木
function buildTree(g) {
  const [x, z] = TREE;
  const y = groundHeight(x, z) - 0.05;
  const height = 3.3;
  const reach = (t) => 0.96 * Math.pow(1 - t, 0.85) + 0.07;

  latheHard(g.bark, [x, y, z], UP, [[0.15, -0.1], [0.11, 0.3], [0.03, 2.9]], 16, 4);
  // 枝の隙間を埋める暗い芯
  latheHard(g.leafDark, [x, y, z], UP, [[0.05, 0.4], [0.46, 0.5], [0.02, 3.15]], 20, 8);

  const layers = 12;
  for (let k = 0; k < layers; k++) {
    const t = lerp(0.17, 0.93, k / (layers - 1));
    const count = Math.round(lerp(14, 5, k / (layers - 1)));
    const turn = k * 2.4;
    for (let b = 0; b < count; b++) {
      const a = turn + (b + random(-0.18, 0.18)) / count * TAU;
      const length = reach(t) * random(0.9, 1.08);
      const rise = y + t * height + random(-0.03, 0.03);
      const droop = random(0.36, 0.5);
      const bough = (v) => {
        const r = length * v;
        return [
          x + Math.cos(a) * r,
          rise - length * (droop * Math.pow(Math.max(v, 0), 1.4) - 0.14 * v * v * v),
          z + Math.sin(a) * r
        ];
      };
      const width = (v) => length * 0.34 *
        Math.pow(Math.max(0, 1 - v), 0.6) * (0.4 + 1.2 * v);
      const thick = 0.028 + 0.035 * length;

      // 鋸歯状の輪郭で針葉の房を表す
      sweep(random() < 0.5 ? g.leaf : g.leafDark, bough, (s, v) => {
        const tooth = 1 - ((v * 7) % 1 + 1) % 1;
        return [
          width(v) * (0.72 + 0.45 * tooth) * Math.cos(s),
          thick * (1 - 0.7 * v) * Math.sin(s)
        ];
      }, { nu: 8, nv: 28 });

      // 枝先寄りに積もる雪
      const from = random(0.22, 0.42), to = random(0.88, 0.97);
      const lift = thick * 0.75;
      const wobble = random(0, 30);
      sweep(g.snow, (v) => add(bough(v), [0, lift * (1 - 0.6 * v), 0]), (s, v) => {
        const q = (v - from) / (to - from);
        const cap = endCap(clamp(q, 0, 1), 0.3);
        const w = width(v) * (0.62 + 0.4 * noise(v * 9 + wobble, 2, 2)) * cap;
        return [w * Math.cos(s), (0.016 + 0.034 * length) * cap * Math.sin(s)];
      }, { nu: 10, nv: 16, from, to });
    }
  }
  latheHard(g.leaf, [x, y, z], UP, [[0.075, 2.98], [0, 3.38]], 10, 3);
  blob(g.snow, [x, y + 3.32, z], UP, 0.045, 0.08, 0.2);

  for (let k = 0; k < 18; k++) {
    const t = lerp(0.14, 0.97, k / 17);
    castSphere([x, y + t * height - 0.12 * reach(t), z], reach(t) * 0.68);
  }
}

// ---------------------------------------------------------------- ランタン
const lanternY = groundHeight(LANTERN[0], LANTERN[1]) - 0.012;
const FLAME = [LANTERN[0], lanternY + 0.245, LANTERN[1]];

function buildLantern(g) {
  const [x, z] = LANTERN;
  const y = lanternY;
  const yaw = 0.42;
  const at = (h) => [x, y + h, z];

  prism(g.metal, at(0), 0.3, 0.3, 0.035, yaw);
  prism(g.metal, at(0.035), 0.27, 0.24, 0.025, yaw);
  for (let k = 0; k < 4; k++) {
    const a = yaw + Math.PI / 4 + k * Math.PI / 2;
    prism(g.metal, [x + 0.152 * Math.cos(a), y + 0.055, z + 0.152 * Math.sin(a)],
      0.024, 0.024, 0.31, yaw);
  }
  prism(g.metal, at(0.36), 0.27, 0.27, 0.022, yaw);
  prism(g.metal, at(0.382), 0.35, 0.12, 0.12, yaw);
  prism(g.metal, at(0.5), 0.1, 0.1, 0.035, yaw);

  // 持ち手の輪
  const side = [Math.cos(yaw), 0, Math.sin(yaw)];
  sweep(g.metal, (v) => add(at(0.592),
    add(mul(side, 0.065 * Math.cos(v * TAU)), [0, 0.065 * Math.sin(v * TAU), 0])),
  (a) => [0.0095 * Math.cos(a), 0.0095 * Math.sin(a)],
  { ref: [-side[2], 0, side[0]], nu: 10, nv: 36 });

  // ろうそくと芯
  latheHard(g.candle, at(0.055), UP, [[0.05, 0], [0.05, 0.12], [0.042, 0.13], [0, 0.123]], 24);
  latheHard(g.stone, at(0.175), UP, [[0.005, 0], [0.004, 0.035]], 8);

  // 屋根の雪
  prism(g.snow, at(0.4), 0.335, 0.13, 0.125, yaw);
  for (let k = 0; k < 4; k++) {
    const a = yaw + k * Math.PI / 2;
    blob(g.snow, [x + 0.115 * Math.cos(a), y + 0.445, z + 0.115 * Math.sin(a)],
      UP, 0.07, 0.03, 0.3, 16, 10);
  }

  castSphere(at(0.05), 0.12);
  castSphere(at(0.19), 0.055);
  castSphere(at(0.42), 0.15);
}

// ---------------------------------------------------------------- 遠景・空・降雪
function buildDistantTrees(geo) {
  for (let k = 0; k < 44; k++) {
    const a = (k + random(-0.45, 0.45)) / 44 * TAU;
    const r = random(18, 36);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const s = random(0.8, 1.7);
    latheHard(geo, [x, groundHeight(x, z) - 0.2, z], UP, [
      [0.12, 0], [0.12, 0.4], [0.95, 0.4], [0.38, 1.3],
      [0.72, 1.2], [0.27, 2.1], [0.5, 2.0], [0, 3.3]
    ].map(([w, h]) => [w * s, h * s]), 10, 1);
  }
}

// 法線を仰角だけで変化させ、地平線から天頂への階調を作る
function buildSky(geo) {
  const V = mul(norm(cross(SUN, SUN_SIDE)), -1);
  const elevation = (v) => lerp(-0.15, Math.PI / 2, v);
  surface(geo, 48, 40, (u, v) => {
    const e = elevation(v), a = u * TAU;
    return [58 * Math.cos(e) * Math.cos(a), 58 * Math.sin(e), 58 * Math.cos(e) * Math.sin(a)];
  }, {
    normal: (u, v) => {
      const t = Math.pow(clamp(elevation(v) / (Math.PI / 2), 0, 1), 0.7) * Math.PI;
      return add(mul(SUN_SIDE, Math.cos(t)), mul(V, Math.sin(t)));
    }
  });
}

const FLAKE_HEIGHT = 6;
function buildFlakes(geo) {
  for (let k = 0; k < 110; k++) {
    const r = 4.6 * Math.sqrt(random()), a = random(0, TAU);
    const y = random(0, FLAKE_HEIGHT), size = random(0.007, 0.014);
    // 同じ配置を縦に 2 枚重ね、継ぎ目なくループさせる
    for (const lift of [0, FLAKE_HEIGHT]) {
      blob(geo, [r * Math.cos(a), y + lift, r * Math.sin(a)], UP, size, size, 0, 6, 4);
    }
  }
}

// ---------------------------------------------------------------- メイン
async function main() {
  const canvas = document.getElementById("app");
  canvas.style.touchAction = "none";
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.8, g: 0.84, b: 0.92, a: 1 };

  const camera = createArcRotateCamera(
    -Math.PI / 2 + 0.1, 1.42, 5.8, { x: -0.33, y: 1.65, z: 0 });
  // 縦長画面では縦の画角を広げ、横方向の収まりを保つ
  const fitView = () => {
    const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    camera.fov = 2 * Math.atan(Math.tan(0.4) / Math.min(aspect, 1));
  };
  fitView();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, {
    lowerRadiusLimit: 3.3, upperRadiusLimit: 13,
    lowerBetaLimit: 0.15, upperBetaLimit: 1.52
  }, scene);

  addToScene(scene, createHemisphericLight([0, 1, 0], 0.5));
  addToScene(scene, createDirectionalLight(mul(SUN, -1), 0.74));
  addToScene(scene, createDirectionalLight(mul(FILL, -1), 0.18));

  const material = (diffuse, specular = 0.04, power = 32, emissive = [0, 0, 0]) => {
    const m = createStandardMaterial();
    m.diffuseColor = diffuse;
    m.specularColor = [specular, specular, specular];
    m.specularPower = power;
    m.emissiveColor = emissive;
    return m;
  };

  let serial = 0;
  const addMesh = (positions, normals, indices, mat) => {
    const mesh = createMeshFromData(engine, `part${serial++}`,
      new Float32Array(positions), new Float32Array(normals), new Uint32Array(indices));
    mesh.material = mat;
    addToScene(scene, mesh);
    return mesh;
  };

  const bakeNormals = (geo) => {
    const out = new Float32Array(geo.n.length);
    for (let k = 0; k < geo.c.length; k++) {
      const o = k * 3;
      out.set(bakeNormal(
        [geo.p[o], geo.p[o + 1], geo.p[o + 2]],
        [geo.n[o], geo.n[o + 1], geo.n[o + 2]], geo.c[k]), o);
    }
    return out;
  };

  // 雪は炎との距離と向きで細かく段階分けし、暖かな照り返しを付ける
  const addSnow = (geo) => {
    const levels = 18;
    const normals = bakeNormals(geo);
    const glow = geo.c.map((_, k) => {
      const o = k * 3;
      const q = sub(FLAME, [geo.p[o], geo.p[o + 1], geo.p[o + 2]]);
      const d = Math.hypot(...q) || 1;
      if (d > 2.2) return 0;
      const facingFlame = dot([geo.n[o], geo.n[o + 1], geo.n[o + 2]], q) / d;
      return Math.max(0, facingFlame * 0.65 + 0.35) * Math.exp(-(d * d) / 0.5);
    });
    const buckets = Array.from({ length: levels + 1 }, () => ({ p: [], n: [], i: [], map: new Map() }));
    // 6 個ずつ（表と裏の三角形の組）振り分ける
    for (let k = 0; k < geo.i.length; k += 6) {
      const g = (glow[geo.i[k]] + glow[geo.i[k + 1]] + glow[geo.i[k + 2]]) / 3;
      const level = g < 0.004 ? 0
        : clamp(Math.round(g * 1.5 * levels + random(-0.5, 0.5)), 0, levels);
      const bucket = buckets[level];
      for (let j = k; j < k + 6; j++) {
        const source = geo.i[j];
        let index = bucket.map.get(source);
        if (index === undefined) {
          index = bucket.map.size;
          bucket.map.set(source, index);
          for (let c = 0; c < 3; c++) {
            bucket.p.push(geo.p[source * 3 + c]);
            bucket.n.push(normals[source * 3 + c]);
          }
        }
        bucket.i.push(index);
      }
    }
    buckets.forEach((bucket, level) => {
      if (!bucket.i.length) return;
      const t = level / levels;
      addMesh(bucket.p, bucket.n, bucket.i, material(
        [0.83, 0.8, 0.75], 0.06, 36,
        [0.055 + 0.36 * t, 0.095 + 0.13 * t, 0.18 - 0.13 * t]));
    });
  };

  // 材質ごとの形状。日なたは暖かく、日陰は青みが残る配色
  const materials = {
    stone: material([0.055, 0.055, 0.065], 0.45, 48, [0.008, 0.009, 0.014]),
    button: material([0.08, 0.06, 0.06], 0.5, 64, [0.008, 0.008, 0.012]),
    hat: material([0.045, 0.045, 0.058], 0.2, 26, [0.008, 0.009, 0.016]),
    scarf: material([0.8, 0.07, 0.07], 0.05, 16, [0.06, 0.004, 0.012]),
    cream: material([0.85, 0.77, 0.63], 0.04, 16, [0.05, 0.05, 0.06]),
    carrot: material([0.95, 0.39, 0.06], 0.14, 30, [0.08, 0.02, 0]),
    bark: material([0.33, 0.2, 0.12], 0.04, 16, [0.02, 0.016, 0.018]),
    leaf: material([0.13, 0.35, 0.2], 0.05, 20, [0.008, 0.028, 0.03]),
    leafDark: material([0.08, 0.25, 0.165], 0.05, 20, [0.006, 0.022, 0.028]),
    metal: material([0.42, 0.27, 0.11], 0.6, 50, [0.075, 0.035, 0.008]),
    candle: material([0.85, 0.72, 0.5], 0.1, 24, [0.3, 0.17, 0.05])
  };
  const g = { snow: geometry() };
  for (const name of Object.keys(materials)) g[name] = geometry();

  buildGround(g.snow);
  buildSnowman(g);
  buildTree(g);
  buildLantern(g);

  // すべての遮蔽物が揃ってから影を焼き込む
  addSnow(g.snow);
  for (const [name, mat] of Object.entries(materials)) {
    addMesh(g[name].p, bakeNormals(g[name]), g[name].i, mat);
  }

  const distant = geometry();
  buildDistantTrees(distant);
  addMesh(distant.p, distant.n, distant.i,
    material([0.3, 0.38, 0.41], 0, 16, [0.2, 0.28, 0.36]));

  const sky = geometry();
  buildSky(sky);
  addMesh(sky.p, sky.n, sky.i, material([1.1, 0.84, 0.5], 0, 16, [0.24, 0.4, 0.66]));

  // 炎は原点中心で作り、位置と伸縮を個別に動かす
  const flames = [
    [0.026, 0.055, [1, 0.5, 0.08], 0],
    [0.015, 0.032, [1, 0.93, 0.6], -0.012]
  ].map(([r, h, color, dy], k) => {
    const geo = geometry();
    lathe(geo, [0, 0, 0], UP, (v) => [
      (k ? r * 1.8 : r) * Math.sin(Math.PI * Math.pow(v, 0.65)), lerp(-h, h, v)
    ], 18, 18);
    const mesh = addMesh(geo.p, geo.n, geo.i, material([0, 0, 0], 0, 16, color));
    mesh.position.x = FLAME[0];
    mesh.position.y = FLAME[1] + dy;
    mesh.position.z = FLAME[2];
    return mesh;
  });

  const flakeMaterial = material([0.3, 0.3, 0.3], 0, 16, [0.7, 0.73, 0.78]);
  const flakes = [0.24, 0.32, 0.42].map((speed) => {
    const geo = geometry();
    buildFlakes(geo);
    return { speed, mesh: addMesh(geo.p, geo.n, geo.i, flakeMaterial) };
  });

  await registerScene(scene);
  await startEngine(engine);

  const animate = (now) => {
    const t = now / 1000;
    flakes.forEach(({ speed, mesh }, k) => {
      mesh.position.y = -((t * speed) % FLAKE_HEIGHT);
      mesh.position.x = 0.14 * Math.sin(t * 0.45 + k * 2);
      mesh.position.z = 0.1 * Math.cos(t * 0.37 + k * 1.7);
    });
    const flicker = 1 + 0.07 * Math.sin(t * 9) + 0.05 * Math.sin(t * 15.7 + 1);
    for (const flame of flames) flame.scaling.y = flicker;
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);

  window.addEventListener("resize", () => {
    fitView();
    resizeEngine(engine);
  });
}

main().catch(console.error);
