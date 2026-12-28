import Rn from "rhodonite";

/* ------------------------------------------------------------------ *
 *  小さなベクトル演算
 * ------------------------------------------------------------------ */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-12 ? mul(a, 1 / l) : [0, 1, 0];
};
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const smooth = (lo, hi, x) => {
  const t = clamp((x - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

let seed = 20240117;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = (x, y, z) =>
  (Math.sin(x * 1.7 + y * 2.3 + 1.0) +
    Math.sin(y * 2.1 - z * 1.9 + 2.4) +
    Math.sin(z * 2.6 + x * 1.3 - 0.7)) / 3;

/* ------------------------------------------------------------------ *
 *  太陽と焼き込みの影
 *  球の集まりで遮蔽を近似し、影の頂点では法線を太陽から逸らして
 *  Lambert の明るさを落とす。これで柔らかい影が得られる。
 * ------------------------------------------------------------------ */
const SUN_EULER = [-0.7, -0.75, 0];
const SUN = [
  Math.cos(SUN_EULER[0]) * Math.sin(SUN_EULER[1]),
  -Math.sin(SUN_EULER[0]),
  Math.cos(SUN_EULER[0]) * Math.cos(SUN_EULER[1]),
];
const SHADE_SIDE = norm(sub([0, 1, 0], mul(SUN, SUN[1])));
const occluders = [];
const occlude = (p, r) => occluders.push({ x: p[0], y: p[1], z: p[2], r });

function sunlightAt(p, n) {
  let light = 1;
  for (const o of occluders) {
    const dx = o.x - p[0], dy = o.y - p[1], dz = o.z - p[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    const r2 = o.r * o.r;
    if (d2 < r2) continue;
    // 接地部分や隙間の環境遮蔽
    const facing = n[0] * dx + n[1] * dy + n[2] * dz;
    if (facing > 0) light *= 1 - Math.min(0.6, (0.55 * facing * r2) / (d2 * Math.sqrt(d2)));
    // 太陽方向の影。遠いほど輪郭がぼける
    const t = dx * SUN[0] + dy * SUN[1] + dz * SUN[2];
    if (t > 0) {
      const miss = Math.sqrt(Math.max(0, d2 - t * t));
      const blur = 0.035 + 0.05 * t;
      const cover = clamp((o.r + blur - miss) / (2 * blur), 0, 1);
      light *= 1 - cover * Math.min(1, o.r / blur) * 0.85;
    }
  }
  return Math.max(light, 0.06);
}

function shadeNormal(p, n) {
  const facing = dot(n, SUN);
  if (facing <= 0) return n;
  const light = sunlightAt(p, n);
  const shadow = 1 - light;
  if (shadow < 0.01) return n;
  const side = norm(add(sub(n, mul(SUN, facing)), mul(SHADE_SIDE, shadow * 3)));
  const a = facing * light;
  return norm(add(mul(SUN, a), mul(side, Math.sqrt(Math.max(0, 1 - a * a)))));
}

/* ------------------------------------------------------------------ *
 *  形状ビルダー（同じ色の形状は1つのメッシュにまとめる）
 * ------------------------------------------------------------------ */
// u方向に閉じた格子面。法線と三角形の向きは自動で決める。
function surface(batch, nu, nv, fn, { facing = "out", normalAt = null } = {}) {
  const pts = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i < nu; i++) pts.push(fn(i / nu, j / nv, j));
  }
  const center = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) center[k] += p[k] / pts.length;

  const normals = pts.map(() => [0, 0, 0]);
  const tris = [];
  let volume = 0, up = 0;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * nu + i, b = j * nu + ((i + 1) % nu);
      const c = a + nu, d = b + nu;
      for (const tri of [[a, b, d], [a, d, c]]) {
        const n = cross(sub(pts[tri[1]], pts[tri[0]]), sub(pts[tri[2]], pts[tri[0]]));
        for (const id of tri) for (let k = 0; k < 3; k++) normals[id][k] += n[k];
        volume += dot(n, sub(pts[tri[0]], center));
        up += n[1];
        tris.push(tri);
      }
    }
  }

  // 極や継ぎ目の法線を揃える
  const same = (a, b) => Math.hypot(...sub(pts[a], pts[b])) < 1e-6;
  const weld = (ids) => {
    const sum = ids.reduce((s, id) => add(s, normals[id]), [0, 0, 0]);
    for (const id of ids) normals[id] = sum;
  };
  const columns = Array.from({ length: nu }, (_, i) => i);
  for (let j = 0; j <= nv; j++) {
    const row = columns.map((i) => j * nu + i);
    if (row.every((id) => same(id, row[0]))) weld(row);
  }
  if (columns.every((i) => same(i, nv * nu + i))) {
    for (const i of columns) weld([i, nv * nu + i]);
  }

  const flip = facing === "up" ? up < 0 : facing === "in" ? volume > 0 : volume < 0;
  const base = batch.positions.length / 3;
  pts.forEach((p, id) => {
    let n = normalAt ? normalAt(p) : norm(flip ? mul(normals[id], -1) : normals[id]);
    if (batch.lit) n = shadeNormal(p, n);
    batch.positions.push(p[0], p[1], p[2]);
    batch.normals.push(n[0], n[1], n[2]);
  });
  for (const [a, b, c] of tris) {
    if (flip) batch.indices.push(base + a, base + c, base + b);
    else batch.indices.push(base + a, base + b, base + c);
  }
}

// 原点と「上」方向から、ローカル座標→ワールド座標の関数を作る
function frame(origin, upDir = [0, 1, 0]) {
  const y = norm(upDir);
  const x = norm(cross(y, Math.abs(y[2]) < 0.7 ? [0, 0, 1] : [0, -1, 0]));
  const z = cross(x, y);
  return (p) => [
    origin[0] + x[0] * p[0] + y[0] * p[1] + z[0] * p[2],
    origin[1] + x[1] * p[0] + y[1] * p[1] + z[1] * p[2],
    origin[2] + x[2] * p[0] + y[2] * p[1] + z[2] * p[2],
  ];
}

function blob(batch, radii, at, { nu = 18, nv = 12, rough = 0, freq = 3 } = {}) {
  const shift = rough ? random() * 20 : 0;
  surface(batch, nu, nv, (u, v) => {
    const a = u * TAU, e = v * Math.PI;
    const s = v === 0 || v === 1 ? 0 : Math.sin(e);
    const d = [s * Math.cos(a), -Math.cos(e), s * Math.sin(a)];
    const k = 1 + rough * noise(d[0] * freq + shift, d[1] * freq, d[2] * freq - shift);
    return at([d[0] * radii[0] * k, d[1] * radii[1] * k, d[2] * radii[2] * k]);
  });
}

// 断面 [半径, 高さ] の回転体。同じ点を2度書くと角が立つ。
function lathe(batch, profile, segments, at) {
  surface(batch, segments, profile.length - 1, (u, _v, j) => {
    const [r, y] = profile[j];
    return at([r * Math.cos(u * TAU), y, r * Math.sin(u * TAU)]);
  });
}

function bezier(a, b, c, count) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return mix3(mix3(a, b, t), mix3(b, c, t), t);
  });
}

function tube(batch, points, radiusAt, segments = 8) {
  const last = points.length - 1;
  let side = [0.31, 0.52, 0.79];
  const rings = points.map((_, i) => {
    const t = norm(sub(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]));
    side = norm(sub(side, mul(t, dot(side, t))));
    return { side, other: cross(t, side) };
  });
  surface(batch, segments, last + 2, (u, _v, j) => {
    const k = clamp(j - 1, 0, last);
    const r = j === 0 || j === last + 2 ? 0 : radiusAt(k / last);
    const { side: s, other: o } = rings[k];
    return add(points[k], add(mul(s, r * Math.cos(u * TAU)), mul(o, r * Math.sin(u * TAU))));
  });
}

/* ------------------------------------------------------------------ *
 *  配置と地形
 * ------------------------------------------------------------------ */
const BASE = { c: [0, 0.82, 0], r: 0.95 };
const BODY = { c: [0, 2.05, 0], r: 0.7 };
const HEAD = { c: [0, 3.08, 0], r: 0.56 };
const TREE = [-2.3, -1.6];
const LANTERN = [1.62, 1.15];

const mounds = [
  { x: 0, z: 0, r: 1.15, h: 0.16 },
  { x: TREE[0], z: TREE[1], r: 1.0, h: 0.2 },
  { x: LANTERN[0], z: LANTERN[1], r: 0.5, h: 0.08 },
  { x: 3.6, z: -2.6, r: 1.5, h: 0.4 },
  { x: -4.4, z: 1.6, r: 1.6, h: 0.35 },
];

function groundHeight(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  let h = 0.05 * Math.sin(x * 0.9 + z * 0.5) + 0.04 * Math.sin(z * 1.3 - x * 0.4);
  h += 0.005 * noise(x * 7, 0.3, z * 7);
  for (const m of mounds) {
    h += m.h * Math.exp(-((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r));
  }
  h += smooth(13, 42, r) * (3.2 + 1.3 * Math.sin(3 * a + 0.6) + 0.9 * Math.sin(5 * a + 2));
  return h;
}
const groundNormal = (p) => {
  const e = 0.04;
  return norm([
    groundHeight(p[0] - e, p[2]) - groundHeight(p[0] + e, p[2]),
    2 * e,
    groundHeight(p[0], p[2] - e) - groundHeight(p[0], p[2] + e),
  ]);
};

const onSphere = (ball, az, el, lift = 0) => {
  const n = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  return { p: add(ball.c, mul(n, ball.r + lift)), n };
};

/* ------------------------------------------------------------------ *
 *  雪だるま
 * ------------------------------------------------------------------ */
const ARMS = [
  {
    main: bezier([0.55, 2.18, 0.1], [1.15, 2.2, 0.15], [1.62, 2.98, 0.25], 16),
    twigs: [[9, [1.62, 2.52, 0.4]], [12, [1.33, 3.0, 0.2]], [13, [1.83, 2.88, 0.12]]],
  },
  {
    main: bezier([-0.55, 2.18, 0.1], [-1.1, 2.1, 0.25], [-1.68, 2.62, 0.5], 16),
    twigs: [[9, [-1.55, 2.2, 0.55]], [12, [-1.42, 2.75, 0.42]], [13, [-1.87, 2.47, 0.4]]],
  },
];

function registerOccluders(farTrees) {
  for (const ball of [BASE, BODY, HEAD]) occlude(ball.c, ball.r);
  occlude([0.03, 3.74, -0.02], 0.41);
  occlude([0.06, 3.98, -0.03], 0.41);
  for (let i = 0; i < 4; i++) occlude([0, 3.07, 0.6 + i * 0.1], 0.06 - i * 0.01);
  for (const arm of ARMS) {
    for (let i = 4; i < arm.main.length; i += 2) occlude(arm.main[i], 0.06);
  }
  for (let i = 0; i < 8; i++) {
    const f = i / 8;
    occlude([TREE[0], 0.75 + f * 3.5, TREE[1]], 0.64 * treeRadius(f));
  }
  const y = groundHeight(...LANTERN);
  occlude([LANTERN[0], y + 0.14, LANTERN[1]], 0.23);
  occlude([LANTERN[0], y + 0.5, LANTERN[1]], 0.15);
  occlude([LANTERN[0], y + 0.72, LANTERN[1]], 0.15);
  for (const t of farTrees) {
    occlude([t.x, t.y + t.h * 0.3, t.z], t.h * 0.24);
    occlude([t.x, t.y + t.h * 0.6, t.z], t.h * 0.15);
  }
}

function buildSnowman(b) {
  const snowball = { nu: 96, nv: 64, rough: 0.013, freq: 5 };
  blob(b.snow, [BASE.r, BASE.r * 0.98, BASE.r], frame(BASE.c), snowball);
  blob(b.snow, [BODY.r, BODY.r, BODY.r], frame(BODY.c), snowball);
  blob(b.snow, [HEAD.r, HEAD.r, HEAD.r], frame(HEAD.c), snowball);

  // 下段と中段の継ぎ目を埋める雪
  surface(b.snow, 12, 72, (u, v) => {
    const a = v * TAU, q = u * TAU;
    const m = 0.075 * (1 + 0.35 * noise(Math.cos(a) * 5, 1, Math.sin(a) * 5));
    const r = 0.575 + m * Math.cos(q);
    return [r * Math.cos(a), 1.55 + m * 0.8 * Math.sin(q), r * Math.sin(a)];
  });

  buildFace(b);
  buildHat(b);
  buildScarf(b);

  const button = [
    [0, -0.03], [0.07, -0.03], [0.08, 0.008], [0.072, 0.03],
    [0.052, 0.034], [0.045, 0.022], [0, 0.022],
  ];
  for (const [ball, el] of [[BODY, 0.18], [BODY, -0.23], [BASE, 0.5]]) {
    const s = onSphere(ball, 0, el, 0.008);
    lathe(b.stone, button, 28, frame(s.p, s.n));
  }

  for (const arm of ARMS) {
    tube(b.bark, arm.main, (t) => mix(0.05, 0.022, t) * (1 + 0.12 * Math.sin(t * 31)), 9);
    for (const [index, tip] of arm.twigs) {
      const from = arm.main[index];
      const mid = add(mix3(from, tip, 0.5), [0, 0.03, 0.02]);
      tube(b.bark, bezier(from, mid, tip, 7), (t) => mix(0.025, 0.009, t), 7);
    }
    const s = arm.main[8];
    blob(b.snow, [0.11, 0.03, 0.045], frame(add(s, [0, 0.04, 0])), { rough: 0.2 });
  }
}

function buildFace(b) {
  for (const side of [-1, 1]) {
    const eye = onSphere(HEAD, side * 0.36, 0.25, 0.008);
    const at = frame(eye.p, eye.n);
    blob(b.stone, [0.068, 0.042, 0.076], at, { rough: 0.05 });
    const g = at([-0.022, 0.037, -0.026]);
    blob(b.glint, [0.014, 0.014, 0.014], frame(g), { nu: 8, nv: 6 });
  }

  for (let k = -3; k <= 3; k++) {
    const a = k / 3;
    const s = onSphere(HEAD, a * 0.43, -0.41 + 0.25 * a * a, 0.006);
    blob(b.stone, [0.036, 0.025, 0.033], frame(s.p, s.n), { nu: 12, nv: 8, rough: 0.12 });
  }

  const carrot = bezier([0, 3.08, 0.48], [0, 3.1, 0.8], [0.015, 3.03, 1.07], 40);
  tube(
    b.carrot,
    carrot,
    (t) => 0.004 + 0.092 * Math.pow(1 - t, 0.8) * (1 + 0.045 * Math.sin(t * 46)),
    20
  );
}

function buildHat(b) {
  const at = frame([0, 3.45, -0.01], [0.09, 1, -0.05]);
  // つばの左右をわずかに反らせる
  const curled = ([x, y, z]) => {
    const r = Math.hypot(x, z);
    const lift = r > 0.43 ? (0.06 * (r - 0.43) * x * x) / (0.2 * r * r) : 0;
    return at([x, y + lift, z]);
  };
  lathe(b.hat, [
    [0, -0.01], [0.43, -0.01], [0.56, -0.01], [0.62, 0.003], [0.635, 0.022],
    [0.62, 0.042], [0.56, 0.046], [0.45, 0.042], [0.425, 0.06], [0.41, 0.12],
    [0.4, 0.3], [0.41, 0.48], [0.427, 0.62], [0.427, 0.66], [0.41, 0.69],
    [0.37, 0.7], [0.37, 0.7], [0, 0.7],
  ], 64, curled);
  lathe(b.red, [[0.41, 0.055], [0.434, 0.065], [0.432, 0.17], [0.4, 0.18]], 64, at);

  blob(b.snow, [0.35, 0.065, 0.34], frame(at([0.01, 0.7, 0])), { nu: 32, rough: 0.12 });
  blob(b.snow, [0.14, 0.035, 0.07], frame(at([0.24, 0.06, 0.46])), { rough: 0.15 });
  blob(b.snow, [0.17, 0.035, 0.07], frame(at([-0.2, 0.06, -0.48])), { rough: 0.15 });

  // 帽子のヒイラギ飾り
  const deco = (a, y, r) => at([Math.sin(a) * r, y, Math.cos(a) * r]);
  for (const [a, y, tilt] of [[-0.78, 0.2, -0.8], [-0.36, 0.2, 0.8]]) {
    const out = [Math.sin(a), 0, Math.cos(a)];
    const right = [Math.cos(a), 0, -Math.sin(a)];
    const o = deco(a, y, 0.435);
    const along = add(mul(right, Math.sin(tilt)), [0, Math.cos(tilt), 0]);
    const across = cross(along, out);
    surface(b.leaf, 12, 16, (u, v) => {
      const w = 0.055 * Math.sin(v * Math.PI) * (1 + 0.25 * Math.cos(v * TAU * 3.5));
      const q = u * TAU;
      return add(o, add(
        mul(along, (v - 0.5) * 0.23),
        add(mul(across, w * Math.cos(q)), mul(out, w * 0.3 * Math.sin(q)))
      ));
    });
  }
  for (const [a, y] of [[-0.64, 0.14], [-0.5, 0.14], [-0.57, 0.21]]) {
    blob(b.red, [0.036, 0.036, 0.036], frame(deco(a, y, 0.462)));
  }
}

function buildScarf(b) {
  const coil = (y, radius, thick, tall, tilt, phase) => {
    surface(b.red, 14, 264, (u, v) => {
      const a = v * TAU, q = u * TAU;
      const rib = 1 + 0.07 * Math.cos(a * 44);
      const r = radius + thick * rib * Math.cos(q);
      return [
        r * Math.cos(a),
        y + tall * rib * Math.sin(q) + tilt * Math.sin(a + phase),
        r * Math.sin(a),
      ];
    });
  };
  coil(2.655, 0.42, 0.135, 0.095, 0.015, 0.4);
  coil(2.55, 0.485, 0.13, 0.095, 0.02, 2.4);

  const tail = (az0, turn, length) => {
    const point = (t) => {
      const y = 2.58 - length * t;
      const r = Math.sqrt(Math.max(0.05, BODY.r ** 2 - (y - BODY.c[1]) ** 2));
      const reach = r + 0.055 + 0.14 * (1 - t) ** 3;
      const a = az0 + turn * t;
      return [Math.sin(a) * reach, y, Math.cos(a) * reach];
    };
    const outward = (t) => {
      const p = point(t);
      return norm([p[0], (p[1] - BODY.c[1]) * 0.8, p[2]]);
    };
    const basis = (t) => {
      const along = norm(sub(point(t + 0.01), point(t - 0.01)));
      const side = norm(cross(along, outward(t)));
      return { along, side, out: cross(side, along) };
    };
    const boxy = (x) => Math.sign(x) * Math.sqrt(Math.abs(x));
    const strip = (batch, t0, t1) => {
      const rows = Math.max(4, Math.round((t1 - t0) * 90));
      surface(batch, 20, rows + 2, (u, _v, j) => {
        const k = clamp(j - 1, 0, rows) / rows;
        const t = mix(t0, t1, k);
        const size = j === 0 || j === rows + 2 ? 0 : 1;
        const { side, out } = basis(t);
        const w = 0.115 * boxy(Math.cos(u * TAU)) * size;
        const h = 0.034 * boxy(Math.sin(u * TAU)) * (1 + 0.13 * Math.cos(t * 130)) * size;
        return add(point(t), add(mul(side, w), mul(out, h)));
      });
    };
    strip(b.red, 0, 0.7);
    strip(b.cream, 0.7, 0.76);
    strip(b.red, 0.76, 0.84);
    strip(b.cream, 0.84, 0.9);
    strip(b.red, 0.9, 1);

    const { along, side, out } = basis(1);
    for (let i = -3; i <= 3; i++) {
      const from = add(point(1), mul(side, i * 0.033));
      const mid = add(from, mul(along, 0.05));
      const tip = add(from, add(mul(along, 0.1), add(mul(out, 0.012), mul(side, i * 0.004))));
      tube(b.red, bezier(from, mid, tip, 5), (t) => mix(0.014, 0.01, t), 6);
    }
  };
  tail(0.43, 0.08, 0.9);
  tail(0.72, 0.22, 0.68);
  const knot = onSphere(BODY, 0.52, 0.76, 0.06);
  blob(b.red, [0.13, 0.085, 0.12], frame(knot.p, knot.n), { nu: 28, nv: 18, rough: 0.09, freq: 5 });
}

/* ------------------------------------------------------------------ *
 *  モミの木
 * ------------------------------------------------------------------ */
function treeRadius(f) {
  return 0.1 + 1.12 * Math.pow(1 - f, 0.9);
}

function buildFirTree(b) {
  const [x, z] = TREE;
  const ground = groundHeight(x, z);
  tube(b.bark, bezier([x, ground - 0.1, z], [x, 1, z], [x, 2, z], 8),
    (t) => mix(0.17, 0.1, t), 14);
  lathe(b.firDark, [[0, 0.72], [0.62, 0.68], [0.36, 2.2], [0.03, 4.2], [0, 4.22]], 20,
    frame([x, 0, z]));

  const tiers = 12;
  for (let tier = 0; tier < tiers; tier++) {
    const f = tier / tiers;
    const reach = treeRadius(f);
    const count = Math.round(13 - 7 * f);
    const y = 0.95 + f * 3.4;
    for (let i = 0; i < count; i++) {
      const a = ((i + (tier % 2) * 0.5 + (random() - 0.5) * 0.25) / count) * TAU;
      const length = reach * (0.9 + random() * 0.18);
      const half = Math.min(0.25, (2.3 * reach) / count);
      const droop = length * (0.3 + random() * 0.1);
      const out = [Math.cos(a), 0, Math.sin(a)];
      const side = [-out[2], 0, out[0]];
      const spine = (t) => [
        x + out[0] * length * t,
        y + 0.05 * Math.sin(t * Math.PI) - droop * t * t,
        z + out[2] * length * t,
      ];
      const leafWidth = (t) =>
        half * 1.75 * Math.pow(t, 0.55) * Math.pow(Math.max(0, 1 - t), 0.65);

      surface(tier % 2 ? b.fir : b.firDark, 8, 18, (u, t) => {
        const teeth = 0.78 + 0.34 * ((t * 7) % 1);
        const w = leafWidth(t) * teeth;
        const q = u * TAU;
        const p = add(spine(t), mul(side, w * Math.cos(q)));
        p[1] += w * 0.34 * Math.sin(q) - Math.abs(Math.cos(q)) * w * 0.18;
        return p;
      });

      // 枝先に積もった雪
      const phase = random() * 9;
      surface(b.snow, 10, 10, (u, v) => {
        const t = mix(0.24, 0.93, v);
        const puff = Math.sqrt(Math.max(0, Math.sin(v * Math.PI)));
        const w = leafWidth(t) * 0.72 * puff * (1 + 0.2 * Math.sin(v * 11 + phase));
        const q = u * TAU;
        const p = add(spine(t), mul(side, w * Math.cos(q)));
        p[1] += leafWidth(t) * 0.26 + w * 0.33 * Math.sin(q);
        return p;
      });
    }
  }
  lathe(b.fir, [[0, 4.12], [0.11, 4.1], [0.05, 4.32], [0, 4.5]], 10, frame([x, 0, z]));
  blob(b.snow, [0.075, 0.1, 0.075], frame([x, 4.42, z]), { rough: 0.1 });
}

function planFarTrees() {
  const trees = [];
  for (let i = 0; i < 32; i++) {
    const a = ((i + (random() - 0.5) * 0.8) / 32) * TAU;
    const r = 19 + random() * 11;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    trees.push({ x, z, y: groundHeight(x, z) - 0.1, h: 3 + random() * 2.4 });
  }
  return trees;
}

function buildFarTrees(b, trees) {
  for (const { x, y, z, h } of trees) {
    const at = frame([x, y, z]);
    lathe(b.bark, [[0, 0], [0.13, 0], [0.1, h * 0.25], [0, h * 0.25]], 8, at);
    for (let k = 0; k < 5; k++) {
      const f = k / 5;
      const r = h * 0.27 * (1 - f * 0.82);
      const low = h * (0.14 + f * 0.7);
      const tall = h * 0.3 * (1 - f * 0.35);
      const spikes = ([px, py, pz]) => {
        const s = 1 + 0.12 * Math.cos(Math.atan2(pz, px) * 7 + k);
        return at([px * s, py, pz * s]);
      };
      lathe(b.farFir, [[0, low + 0.08], [r, low], [r * 0.45, low + tall * 0.5], [0, low + tall]],
        21, spikes);
      lathe(b.snow, [
        [0, low + tall * 0.3], [r * 0.74, low + tall * 0.24],
        [r * 0.46, low + tall * 0.56], [0, low + tall + 0.06],
      ], 21, spikes);
    }
  }
}

/* ------------------------------------------------------------------ *
 *  切り株の上のランタン
 * ------------------------------------------------------------------ */
function buildLantern(b) {
  const [x, z] = LANTERN;
  const y = groundHeight(x, z);
  const stump = frame([x, y, z]);
  const bark = ([px, py, pz]) => {
    const s = 1 + 0.05 * Math.sin(Math.atan2(pz, px) * 11);
    return stump([px * s, py, pz * s]);
  };
  lathe(b.bark, [[0, -0.1], [0.29, -0.1], [0.25, 0.08], [0.24, 0.24], [0.24, 0.24], [0, 0.24]],
    44, bark);
  blob(b.glow[0], [0.235, 0.05, 0.235], frame([x, y + 0.245, z]), { nu: 32, rough: 0.12 });

  const at = frame([x, y + 0.27, z]);
  lathe(b.metal, [
    [0, 0], [0.17, 0], [0.18, 0.015], [0.18, 0.035], [0.15, 0.05],
    [0.14, 0.07], [0.14, 0.07], [0, 0.07],
  ], 32, at);

  // 炎の明るさを高さ方向の色の帯で表す
  const glassY = [0.07, 0.115, 0.16, 0.27, 0.315, 0.36];
  const glassR = [0.1, 0.113, 0.12, 0.12, 0.113, 0.1];
  const glass = [b.glassEdge, b.glassMid, b.glassCore, b.glassMid, b.glassEdge];
  glass.forEach((batch, i) => {
    lathe(batch, [[glassR[i], glassY[i]], [glassR[i + 1], glassY[i + 1]]], 32, at);
  });

  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (TAU / 4);
    const c = Math.cos(a) * 0.137, s = Math.sin(a) * 0.137;
    tube(b.metal, [at([c, 0.05, s]), at([c, 0.2, s]), at([c, 0.38, s])], () => 0.011, 8);
  }
  const ring = (batch, height, radius, thick) => {
    surface(batch, 8, 40, (u, v) => {
      const r = radius + thick * Math.cos(u * TAU);
      return at([
        r * Math.cos(v * TAU), height + thick * Math.sin(u * TAU), r * Math.sin(v * TAU),
      ]);
    });
  };
  ring(b.brass, 0.215, 0.14, 0.008);
  ring(b.brass, 0.365, 0.155, 0.013);
  lathe(b.metal, [
    [0, 0.36], [0.185, 0.36], [0.19, 0.375], [0.12, 0.44], [0.07, 0.475],
    [0.06, 0.52], [0.04, 0.54], [0, 0.545],
  ], 32, at);
  surface(b.brass, 8, 36, (u, v) => {
    const r = 0.075 + 0.009 * Math.cos(u * TAU);
    return at([
      r * Math.cos(v * TAU), 0.6 + r * Math.sin(v * TAU), 0.009 * Math.sin(u * TAU),
    ]);
  });
  blob(b.snow, [0.1, 0.028, 0.09], frame(at([-0.05, 0.455, -0.05]), [-0.35, 1, -0.35]),
    { rough: 0.15 });

  // 雪面に落ちる暖かな光。外側ほど雪の色へ溶け込む
  const rings = b.glow.length;
  b.glow.forEach((batch, i) => {
    surface(batch, 72, 2, (u, v) => {
      const r = mix(0.18, 1.5, (i + v) / rings);
      const px = x + r * Math.cos(u * TAU), pz = z + r * Math.sin(u * TAU);
      return [px, groundHeight(px, pz) + 0.012, pz];
    }, { facing: "up", normalAt: groundNormal });
  });
}

/* ------------------------------------------------------------------ *
 *  雪原と空
 * ------------------------------------------------------------------ */
function buildGround(b) {
  surface(b.snow, 224, 200, (u, v) => {
    const r = 45 * Math.pow(v, 2.2);
    const x = r * Math.cos(u * TAU), z = r * Math.sin(u * TAU);
    return [x, groundHeight(x, z), z];
  }, { facing: "up", normalAt: groundNormal });

  for (let i = 0; i < 16; i++) {
    const a = random() * TAU, r = 1.5 + random() * 3.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - LANTERN[0], z - LANTERN[1]) < 0.5) continue;
    const s = 0.035 + random() * 0.07;
    blob(b.snow, [s * 1.3, s * 0.8, s], frame([x, groundHeight(x, z) + s * 0.2, z]),
      { rough: 0.2 });
  }
}

const HORIZON = [0.98, 0.84, 0.76];
function skyColor(t) {
  const middle = [0.74, 0.79, 0.9], zenith = [0.36, 0.55, 0.8];
  return t < 0.4 ? mix3(HORIZON, middle, t / 0.4) : mix3(middle, zenith, (t - 0.4) / 0.6);
}

function buildSky(createBatch) {
  const bands = 18;
  const elevation = (i) => {
    if (i === 0) return -0.75;
    if (i === bands) return Math.PI / 2;
    return 0.02 + 0.75 * Math.pow((i - 1) / (bands - 2), 1.15);
  };
  for (let i = 0; i < bands; i++) {
    const batch = createBatch(skyColor(i / (bands - 1)), false);
    surface(batch, 48, 3, (u, v) => {
      const e = mix(elevation(i), elevation(i + 1), v);
      const r = 60 * Math.cos(e);
      return [r * Math.cos(u * TAU), 60 * Math.sin(e), r * Math.sin(u * TAU)];
    }, { facing: "in" });
  }
}

/* ------------------------------------------------------------------ *
 *  視点操作
 * ------------------------------------------------------------------ */
function createOrbit(canvas) {
  const goal = { yaw: 0.17, pitch: 0.1, distance: 9.6 };
  const now = { ...goal };
  const pointers = new Map();
  const zoom = (k) => { goal.distance = clamp(goal.distance * k, 4.6, 14); };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? spread() : 0;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    last.x = e.clientX;
    last.y = e.clientY;
    if (pointers.size === 1) {
      goal.yaw -= dx * 0.007;
      goal.pitch = clamp(goal.pitch + dy * 0.006, 0.0, 1.3);
    } else if (pointers.size === 2) {
      zoom(before / Math.max(1, spread()));
    }
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    zoom(Math.exp(clamp(pixels, -240, 240) * 0.0011));
  }, { passive: false });

  return (dt) => {
    const k = 1 - Math.exp(-dt * 12);
    for (const key of Object.keys(goal)) now[key] += (goal[key] - now[key]) * k;
    return now;
  };
}

/* ------------------------------------------------------------------ *
 *  メイン
 * ------------------------------------------------------------------ */
async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({ backend: Rn.RenderBackend.WebGL2, canvas });
  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);

  // カメラ
  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.zNear = 0.1;
  cam.zFar = 100;

  // 主光源（左前）、逆側からの補助光、環境光
  const addDirectional = (euler, intensity) => {
    const light = Rn.createLightEntity(engine);
    light.getLight().type = Rn.LightType.Directional;
    light.getLight().intensity = intensity;
    light.localEulerAngles = v(...euler);
  };
  addDirectional(SUN_EULER, 0.68);
  addDirectional([-0.5, 2.4, 0], 0.27);
  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.36;

  // マテリアルと、色ごとの形状バッチ
  const createMaterial = (color, lit) => {
    const material = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false,
    });
    material.params.shadingModel = lit
      ? Rn.ShadingModel.Lambert.index
      : Rn.ShadingModel.Constant.index;
    material.params.diffuseColorFactor = Rn.Vector4.fromCopy4(...color, 1);
    return material;
  };
  const batches = [];
  const createBatch = (color, lit = true) => {
    const batch = {
      material: createMaterial(color, lit), lit, positions: [], normals: [], indices: [],
    };
    batches.push(batch);
    return batch;
  };

  const SNOW = [0.9, 0.94, 1.0];
  const WARM = [1.0, 0.78, 0.46];
  const b = {
    snow: createBatch(SNOW),
    stone: createBatch([0.13, 0.13, 0.16]),
    carrot: createBatch([1.0, 0.45, 0.08]),
    bark: createBatch([0.42, 0.27, 0.17]),
    hat: createBatch([0.1, 0.1, 0.14]),
    red: createBatch([0.86, 0.09, 0.11]),
    cream: createBatch([0.98, 0.9, 0.76]),
    leaf: createBatch([0.16, 0.5, 0.22]),
    fir: createBatch([0.13, 0.42, 0.29]),
    firDark: createBatch([0.08, 0.32, 0.24]),
    farFir: createBatch([0.38, 0.54, 0.6]),
    metal: createBatch([0.2, 0.17, 0.18]),
    brass: createBatch([0.86, 0.6, 0.25]),
    glint: createBatch([1, 1, 1], false),
    glassEdge: createBatch([1.0, 0.6, 0.16], false),
    glassMid: createBatch([1.0, 0.78, 0.32], false),
    glassCore: createBatch([1.0, 0.93, 0.62], false),
    glow: Array.from({ length: 8 }, (_, i) =>
      createBatch(mix3(WARM, SNOW, smooth(-0.15, 1, i / 7.4)))),
  };

  // 影は形状の追加時に焼き込むため、遮蔽物を先に登録する
  const farTrees = planFarTrees();
  registerOccluders(farTrees);
  buildSky(createBatch);
  buildGround(b);
  buildSnowman(b);
  buildFirTree(b);
  buildFarTrees(b, farTrees);
  buildLantern(b);

  for (const batch of batches) {
    if (batch.indices.length === 0) continue;
    const prim = new Rn.Primitive(engine);
    prim.copyVertexData({
      attributes: [new Float32Array(batch.positions), new Float32Array(batch.normals)],
      attributeSemantics: [Rn.VertexAttribute.Position.XYZ, Rn.VertexAttribute.Normal.XYZ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(batch.indices),
      material: batch.material,
    });
    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(prim);
    Rn.createMeshEntity(engine).getMesh().setMesh(mesh);
  }

  // 静かに舞う雪
  const flakes = Array.from({ length: 70 }, () => {
    const a = random() * TAU, r = 0.8 + Math.sqrt(random()) * 4.2;
    return {
      entity: Rn.MeshHelper.createSphere(engine, {
        radius: 0.012 + random() * 0.014,
        widthSegments: 8,
        heightSegments: 6,
        material: b.glint.material,
      }),
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      offset: random() * 6,
      speed: 0.22 + random() * 0.22,
      phase: random() * TAU,
    };
  });
  const updateFlakes = (time) => {
    for (const f of flakes) {
      const y = 6 - ((f.offset + time * f.speed) % 6);
      f.entity.localPosition = v(
        f.x + 0.22 * Math.sin(time * 0.6 + f.phase),
        y,
        f.z + 0.18 * Math.cos(time * 0.5 + f.phase * 1.7)
      );
    }
  };

  // 縦長の画面では垂直画角を広げ、横幅に収まる範囲を保つ
  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    engine.resizeCanvas(width, height);
    const aspect = width / height;
    const half = Math.tan((16 * Math.PI) / 180) / Math.min(1, aspect);
    cam.aspect = aspect;
    cam.setFovyAndChangeFocalLength(Math.min(85, (Math.atan(half) * 360) / Math.PI));
  }
  resize();
  window.addEventListener("resize", resize);

  const target = [-0.28, 2.08, 0];
  const orbit = createOrbit(canvas);
  const updateCamera = (dt) => {
    const { yaw, pitch, distance } = orbit(dt);
    const d = [
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ];
    camera.localPosition = v(...add(target, mul(d, distance)));
    cam.direction = v(-d[0], -d[1], -d[2]);
  };

  const background = Rn.Vector4.fromCopy4(...HORIZON, 1);
  const start = performance.now();
  let previous = start;
  engine.startRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    updateCamera(dt);
    updateFlakes((now - start) / 1000);
    engine.processAuto(background);
  });
}

main().catch(console.error);
