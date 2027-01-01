import Rn from "rhodonite";

/* ---------- 数学ヘルパー ---------- */
const { PI, abs, sin, cos, sign, exp, hypot, min, max, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (t) => exp(-t * t);
const spow = (x, e) => sign(x) * abs(x) ** e;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const addScaled = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = hypot(...a); return l < 1e-13 ? [0, 0, 0] : a.map((c) => c / l); };

// 制御点 [x, y]（x 昇順）を通る滑らかな曲線
function curve(pts) {
  const slope = pts.map((_, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    let i = 0;
    while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], w = x1 - x0;
    const t = clamp((x - x0) / w), t2 = t * t, t3 = t2 * t;
    return y0 * (2 * t3 - 3 * t2 + 1) + y1 * (3 * t2 - 2 * t3)
      + w * (slope[i] * (t3 - 2 * t2 + t) + slope[i + 1] * (t3 - t2));
  };
}

/* ---------- マテリアルと明るさ ----------
 * 真上からの平行光だけを使い、頂点ごとに求めた明るさ b を
 * 法線 (sqrt(1-b²), b, 0) に焼き込む。これにより Lambert のままで
 * 空・地平線の映り込みや、柔らかい接地影を表現できる。 */
const KEY = norm([0.5, 0.35, 0.8]);
const soft = (base) => (n) => base + 0.3 * n[1] + 0.2 * dot(n, KEY);

function paintShade(n, p) {
  const sky = 0.27 * smooth(0, 0.3, n[1]);
  const shoulder = 0.34 * bump((n[1] - 0.55) / 0.2);
  const strip = 0.2 * bump((abs(n[0]) - 0.2) / 0.08) * smooth(0.8, 0.95, n[1]);
  return (0.2 + 0.12 * dot(n, KEY) + sky + shoulder + strip) * lerp(0.5, 1, smooth(0.15, 0.5, p[1]));
}
function glassShade(n, p) {
  const streak = smooth(0.55, 0.97, sin((p[0] + p[1] * 0.8 + p[2] * 0.5) * 5));
  return 0.1 + 0.2 * smooth(0.1, 0.9, n[1]) + 0.06 * dot(n, KEY) + 0.3 * streak;
}
function studioShade(n, [x, y, z]) {
  const qx = abs(x) - 0.62, qz = abs(z) - 1.85;
  const d = max(0, hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - 0.25);
  const shadow = 0.72 * exp(-d / 0.16) + 0.25 * exp(-d / 0.7);
  return lerp(0.74, 0.48, smooth(3, 34, hypot(x, z))) * (1 - shadow) * lerp(1, 0.45, smooth(0, 30, y));
}

const MATERIALS = {
  studio: { color: [0.40, 0.425, 0.455], shade: studioShade },
  paint: { color: [0.10, 0.34, 0.52], shade: paintShade },
  glass: { color: [0.10, 0.14, 0.17], shade: glassShade },
  chrome: { color: [0.42, 0.44, 0.47], shade: (n) => 0.22 + 0.55 * smooth(-0.1, 0.25, n[1]) + 0.2 * dot(n, KEY) },
  alloy: { color: [0.40, 0.42, 0.45], shade: soft(0.48) },
  disc: { color: [0.25, 0.26, 0.28], shade: soft(0.3) },
  rubber: { color: [0.045, 0.047, 0.052], shade: soft(0.3) },
  black: { color: [0.03, 0.034, 0.04], shade: soft(0.3) },
  well: { color: [0.02, 0.022, 0.025], shade: () => 0.1 },
  caliper: { color: [0.55, 0.13, 0.03], shade: soft(0.4) },
  plate: { color: [0.42, 0.43, 0.42], shade: soft(0.55) },
  redGlass: { color: [0.30, 0.012, 0.02], shade: (n, p) => glassShade(n, p) + 0.1 },
  white: { color: [0.94, 0.98, 1.0], constant: true },
  red: { color: [1.0, 0.10, 0.07], constant: true },
};

/* ---------- メッシュ生成（マテリアル単位で統合） ---------- */
const batches = new Map();

// sample(u,v) => {p, n} の格子を追加。巻き順は法線から自動決定する
function emit(mat, nu, nv, sample, mirror = true) {
  if (!batches.has(mat)) batches.set(mat, { pos: [], nrm: [], idx: [] });
  const batch = batches.get(mat), shade = MATERIALS[mat].shade ?? (() => 1);
  const src = [], row = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) src.push(sample(i / nu, j / nv));
  for (const m of mirror ? [1, -1] : [1]) {
    const base = batch.pos.length / 3;
    const verts = src.map(({ p, n }) => ({ p: [p[0] * m, p[1], p[2]], n: [n[0] * m, n[1], n[2]] }));
    for (const { p, n } of verts) {
      const b = clamp(shade(n, p));
      batch.pos.push(...p);
      batch.nrm.push(sqrt(1 - b * b), b, 0);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * row + i;
      for (const [x, y, z] of [[a, a + 1, a + row + 1], [a, a + row + 1, a + row]]) {
        const A = verts[x], B = verts[y], C = verts[z];
        const g = cross(sub(B.p, A.p), sub(C.p, A.p));
        if (hypot(...g) < 1e-10) continue;
        const front = dot(g, A.n) + dot(g, B.n) + dot(g, C.n) >= 0;
        batch.idx.push(base + x, base + (front ? y : z), base + (front ? z : y));
      }
    }
  }
}

function normalAt(S, a, b, out) {
  const h = 1e-3, o = norm(out(S(a, b)));
  const n = norm(cross(sub(S(a + h, b), S(a - h, b)), sub(S(a, b + h), S(a, b - h))));
  if (hypot(...n) < 0.5) return o;
  return dot(n, o) < 0 ? n.map((c) => -c) : n;
}

// 曲面 S(a,b) のうち map(u,v) で指定した範囲を貼る
function surface(mat, nu, nv, S, out, { map = (u, v) => [u, v], off = 0, mirror = true } = {}) {
  emit(mat, nu, nv, (u, v) => {
    const [a, b] = map(u, v), n = normalAt(S, a, b, out);
    return { p: addScaled(S(a, b), n, off), n };
  }, mirror);
}

// 曲面に沿う細い帯（パネルの継ぎ目、モールなど）
function ribbon(mat, S, out, path, width, off = 0.004, count = 24) {
  emit(mat, count, 1, (u, v) => {
    const [a, b] = path(u), n = normalAt(S, a, b, out);
    const t = sub(S(...path(u + 0.01)), S(...path(u - 0.01)));
    const p = addScaled(S(a, b), norm(cross(n, t)), (v - 0.5) * width);
    return { p: addScaled(p, n, off), n };
  });
}

function ball(mat, c, r, mirror = true) {
  const S = (u, v) => [
    c[0] + r[0] * sin(v * PI) * cos(u * 2 * PI),
    c[1] + r[1] * cos(v * PI),
    c[2] + r[2] * sin(v * PI) * sin(u * 2 * PI),
  ];
  surface(mat, 20, 12, S, (p) => sub(p, c), { mirror });
}

/* ---------- 車体の形状定義（単位 m、前方 +Z） ---------- */
const END = 2.2, SILL = 0.2, BODY_Y = 0.56, BODY_E = 0.55;
const WHEEL_R = 0.335, WHEEL_X = 0.765, ARCH_R = 0.385, AXLES = [-1.3, 1.35];
const CABIN_Y = 0.84, CABIN_E = 0.36;

const bodyW = curve([[-2.2, 0.80], [-1.9, 0.86], [-1.3, 0.90], [0, 0.89], [1.3, 0.90], [1.8, 0.87], [2.2, 0.78]]);
const bodyH = curve([[-2.2, 0.98], [-1.9, 1.01], [-1.5, 1.0], [-0.8, 0.97], [0.4, 0.97], [0.85, 0.95], [1.4, 0.88], [1.9, 0.80], [2.2, 0.76]]);
const roof = curve([[-1.75, 0.96], [-1.5, 1.10], [-1.1, 1.31], [-0.8, 1.405], [-0.45, 1.43], [-0.15, 1.405], [0.1, 1.34], [0.5, 1.14], [0.9, 0.91], [1.0, 0.86]]);
const cabinW = curve([[-1.75, 0.68], [-1.0, 0.77], [-0.2, 0.80], [0.5, 0.79], [1.0, 0.74]]);

// 高さ y を断面パラメーター q へ変換（q<0 は直線的な下部、0..1 は丸い上部）
const heightToQ = (y, y0, h, e) =>
  y < y0 ? y - y0 : Math.asin(clamp((y - y0) / (h - y0)) ** (1 / e)) * 2 / PI;

function bodySize(z) {
  const r = 0.14, d = clamp((abs(z) - END + r) / r);
  const inset = 0.8 * r * (1 - sqrt(1 - d * d));
  return [bodyW(z) - inset, bodyH(z) - inset];
}
const bodyQ = (z, y) => heightToQ(y, BODY_Y, bodySize(z)[1], BODY_E);

function rawBody(z, q) {
  const [w, h] = bodySize(z), a = q * PI / 2;
  let x = q > 0 ? w * spow(cos(a), BODY_E) : w - 0.16 * q * q;
  const y = q > 0 ? BODY_Y + (h - BODY_Y) * spow(sin(a), BODY_E) : BODY_Y + q;
  const sideMask = clamp(x / w) ** 8;
  x -= 0.022 * bump((y - 0.44) / 0.09) * smooth(0.95, 0.65, abs(z));
  for (const axle of AXLES) {
    x += 0.02 * bump((hypot(z - axle, y - WHEEL_R) - ARCH_R - 0.01) / 0.06) * sideMask;
  }
  return [x, y, z];
}
// 前後端を平面視・側面視ともに緩やかな曲面にする
function bend([x, y, z]) {
  const f = smooth(1.74, END, z), r = smooth(-1.69, -END, z);
  return [x, y, z - f * (0.2 * x * x + 0.9 * (y - 0.45) ** 2) + r * (0.16 * x * x + 0.7 * (y - 0.62) ** 2)];
}
const body = (z, q) => bend(rawBody(z, q));
const side = (z, y) => body(z, bodyQ(z, y));
const bodyOut = (p) => [p[0], p[1] - 0.5, p[2] * 0.3];

function cabin(z, q) {
  const h = roof(z), a = q * PI / 2;
  const y = q > 0 ? CABIN_Y + (h - CABIN_Y) * spow(sin(a), CABIN_E) : CABIN_Y + q;
  const x = (cabinW(z) - 0.3 * (y - CABIN_Y)) * (q > 0 ? spow(cos(a), CABIN_E) : 1);
  return [x, y, z - 0.16 * x * x * smooth(-0.1, 0.8, z) + 0.12 * x * x * smooth(-0.6, -1.4, z)];
}
const cabinOut = (p) => [p[0], p[1] - 0.7, p[2] * 0.2];

// 正面図・背面図の (x,y) を車体表面へ投影する
const face = (s) => (x, y) => {
  const inside = (z) => rawBody(s * z, bodyQ(s * z, y))[0] >= abs(x);
  let lo = 1.7, hi = END;
  if (inside(hi)) lo = hi;
  else for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) lo = mid; else hi = mid;
  }
  return bend([x, y, s * lo]);
};
const faceOut = (s) => () => [0, 0, s];

/* ---------- パーツ ---------- */
function buildBody() {
  const cols = [];
  const segment = (n, zAt, low = () => SILL) => {
    for (let i = 0; i <= n; i++) { const z = zAt(i / n); cols.push([z, low(z)]); }
  };
  const arch = (c) => segment(32, (t) => c - ARCH_R * cos(PI * t),
    (z) => WHEEL_R + sqrt(max(0, ARCH_R ** 2 - (z - c) ** 2)));
  const [rear, front] = AXLES;
  segment(9, (t) => -END + 0.14 * (1 - cos(t * PI / 2)));
  segment(10, (t) => lerp(-2.06, rear - ARCH_R, t));
  arch(rear);
  segment(40, (t) => lerp(rear + ARCH_R, front - ARCH_R, t));
  arch(front);
  segment(10, (t) => lerp(front + ARCH_R, 2.06, t));
  segment(9, (t) => 2.06 + 0.14 * sin(t * PI / 2));

  const rowQ = (low, v) => {
    const q0 = max(low, 0);
    return v < 0.3 ? lerp(low, q0, v / 0.3) : lerp(q0, 1, smooth(0.3, 1, v));
  };
  surface("paint", cols.length - 1, 40, body, bodyOut, {
    map: (u, v) => { const [z, y] = cols[Math.round(u * (cols.length - 1))]; return [z, rowQ(bodyQ(z, y), v)]; },
  });
  for (const s of [-1, 1]) {
    const cap = (q, u) => { const [x, y, z] = rawBody(s * END, q); return bend([x * u, y, z]); };
    surface("paint", 30, 14, cap, faceOut(s), { map: (u, v) => [rowQ(SILL - BODY_Y, u), v] });
  }

  // ホイールハウスと、反対側への透けを防ぐ内壁
  for (const c of AXLES) {
    const liner = (a, k) => {
      const z = c + ARCH_R * (sin(a) < 0 ? sign(cos(a)) : cos(a)), y = WHEEL_R + ARCH_R * sin(a);
      return [lerp(side(z, y)[0] - 0.002, 0.5, k), y, z];
    };
    surface("well", 48, 3, liner, (p) => [0, WHEEL_R - p[1], c - p[2]],
      { map: (u, v) => [lerp(-0.45, PI + 0.45, u), v] });
  }
  surface("well", 1, 1, (u, v) => [0.5, lerp(0.17, 0.78, v), lerp(-1.85, 1.85, u)], () => [1, 0, 0]);

  // サイドシル
  surface("black", 30, 4, side, bodyOut,
    { map: (u, v) => [lerp(rear + ARCH_R, front - ARCH_R, u), lerp(SILL, 0.265, v)], off: 0.005 });

  // ドア、ボンネット、トランクの継ぎ目
  const seam = (S, path) => ribbon("black", S, bodyOut, path, 0.008);
  seam(side, (t) => [0.78 - 0.05 * t * t, lerp(0.30, 0.9, t)]);
  seam(side, (t) => [-0.18, lerp(0.30, 0.9, t)]);
  seam(side, (t) => [-0.85 - 0.17 * smooth(0.55, 1, t), lerp(0.30, 0.9, t)]);
  seam(side, (t) => [lerp(-0.85, 0.78, t), 0.30]);
  seam(body, (t) => [lerp(0.85, 1.98, t), 0.6]);
  seam(body, (t) => [1.98, lerp(0.6, 1, t)]);
  seam(body, (t) => [lerp(-1.7, -2.07, t), 0.66]);
  seam(body, (t) => [-2.07, lerp(0.66, 1, t)]);

  for (const z of [-0.05, -0.72]) ball("chrome", addScaled(side(z, 0.77), [1, 0, 0], 0.006), [0.02, 0.013, 0.085]);
}

function buildCabin() {
  surface("paint", 80, 36, cabin, cabinOut, { map: (u, v) => [lerp(-1.75, 1, u), smooth(0, 1, v)] });

  const sideWindow = (mat, z0, z1, grow, off, count = 48) => surface(mat, count, 14, cabin, cabinOut, {
    off,
    map: (u, v) => {
      const z = lerp(z0, z1, u), h = roof(z) - CABIN_Y, lo = 0.915 - grow;
      let hi = CABIN_Y + min(h * 0.84 + grow, h * 0.93);
      hi = max(lo + 0.001, lo + (hi - lo) * sqrt(clamp((z + 1.28 + grow) / 0.28)));
      return [z, heightToQ(lerp(lo, hi, v), CABIN_Y, roof(z), CABIN_E)];
    },
  });
  sideWindow("black", 0.82, -1.292, 0.012, 0.003);
  sideWindow("glass", 0.79, -1.28, 0, 0.007);
  sideWindow("black", -0.14, -0.22, 0.004, 0.011, 4);
  sideWindow("black", -0.95, -0.975, 0.002, 0.011, 2);
  ribbon("chrome", cabin, cabinOut, (t) => {
    const z = lerp(0.78, -1.28, t);
    return [z, heightToQ(0.902, CABIN_Y, roof(z), CABIN_E)];
  }, 0.014, 0.009, 48);

  const screen = (mat, z0, z1, q, off) => surface(mat, 30, 24, cabin, cabinOut,
    { map: (u, v) => [lerp(z0, z1, u), lerp(q, 1, v)], off });
  screen("black", 0.95, 0.08, 0.535, 0.003);
  screen("glass", 0.95, 0.11, 0.555, 0.007);
  screen("black", -0.99, -1.69, 0.56, 0.003);
  screen("glass", -1.02, -1.66, 0.585, 0.007);
  ribbon("black", cabin, cabinOut, (t) => [lerp(0.76, 0.66, t), lerp(0.68, 0.95, t)], 0.016, 0.014);

  // ドアミラーとアンテナ
  ball("black", [0.83, 0.95, 0.58], [0.09, 0.022, 0.03]);
  ball("paint", [0.94, 1.0, 0.58], [0.105, 0.066, 0.06]);
  ball("glass", [0.94, 1.0, 0.552], [0.09, 0.052, 0.045]);
  ball("paint", [0, 1.385, -0.95], [0.02, 0.05, 0.08], false);
}

function buildFaces() {
  // 下端・上端は [内側, 外側] の高さ
  const patch = (mat, s, x0, x1, bottom, top, off) => surface(mat, 24, 6, face(s), faceOut(s), {
    off,
    map: (u, v) => [lerp(x0, x1, sin(u * PI / 2)), lerp(lerp(...bottom, u), lerp(...top, u), v)],
  });
  const disc = (mat, s, x, y, rx, ry, off) => surface(mat, 24, 3, face(s), faceOut(s),
    { off, map: (u, v) => [x + rx * v * cos(u * 2 * PI), y + ry * v * sin(u * 2 * PI)] });

  // フロント
  patch("black", 1, 0, 0.35, [0.50, 0.515], [0.585, 0.575], 0.005);
  for (const y of [0.518, 0.541, 0.564]) patch("chrome", 1, 0, 0.325, [y, y], [y + 0.006, y + 0.006], 0.01);
  patch("black", 1, 0, 0.53, [0.265, 0.285], [0.40, 0.375], 0.005);
  for (const y of [0.295, 0.325, 0.355]) patch("disc", 1, 0, 0.48, [y, y], [y + 0.007, y + 0.007], 0.01);
  patch("black", 1, 0, 0.76, [0.2, 0.2], [0.24, 0.255], 0.007);
  patch("black", 1, 0.61, 0.73, [0.33, 0.35], [0.44, 0.46], 0.005);
  patch("white", 1, 0.63, 0.71, [0.415, 0.433], [0.425, 0.443], 0.01);
  patch("plate", 1, 0, 0.165, [0.375, 0.375], [0.48, 0.48], 0.018);

  patch("black", 1, 0.37, 0.825, [0.532, 0.572], [0.612, 0.682], 0.004);
  patch("glass", 1, 0.38, 0.818, [0.54, 0.58], [0.604, 0.674], 0.008);
  patch("white", 1, 0.40, 0.812, [0.590, 0.655], [0.600, 0.666], 0.012);
  for (const [x, y] of [[0.48, 0.567], [0.585, 0.579], [0.68, 0.593]]) {
    disc("chrome", 1, x, y, 0.036, 0.020, 0.012);
    disc("white", 1, x, y, 0.025, 0.014, 0.015);
  }

  // リア
  patch("black", -1, 0, 0.83, [0.735, 0.735], [0.815, 0.83], 0.004);
  patch("redGlass", -1, 0.25, 0.825, [0.742, 0.742], [0.808, 0.823], 0.008);
  patch("red", -1, 0, 0.818, [0.788, 0.80], [0.798, 0.812], 0.012);
  patch("red", -1, 0.40, 0.80, [0.752, 0.752], [0.763, 0.763], 0.012);
  patch("white", -1, 0.29, 0.37, [0.752, 0.752], [0.774, 0.774], 0.012);
  patch("black", -1, 0, 0.25, [0.49, 0.50], [0.67, 0.65], 0.005);
  patch("plate", -1, 0, 0.165, [0.525, 0.525], [0.63, 0.63], 0.014);
  patch("black", -1, 0, 0.77, [0.2, 0.2], [0.38, 0.32], 0.005);
  patch("red", -1, 0.60, 0.74, [0.385, 0.385], [0.402, 0.402], 0.008);
  disc("chrome", -1, 0.47, 0.275, 0.085, 0.036, 0.014);
  disc("well", -1, 0.47, 0.275, 0.07, 0.025, 0.018);
  for (const x of [0.12, 0.26]) patch("disc", -1, x, x + 0.012, [0.22, 0.22], [0.33, 0.33], 0.012);
}

function buildWheel(zc) {
  const at = (r, a, dx, t = 0) => [WHEEL_X + dx, WHEEL_R + r * cos(a) - t * sin(a), zc + r * sin(a) + t * cos(a)];
  const outward = () => [1, 0, 0];
  const radial = (p) => [0, p[1] - WHEEL_R, p[2] - zc];
  // 断面 profile(v) => [半径, 横位置] の回転体
  const lathe = (mat, nv, profile, out) => surface(mat, 64, nv, (u, v) => {
    const [r, dx] = profile(v);
    return at(r, u * 2 * PI, dx);
  }, out);
  const torus = (mat, r0, rr, x0, rx, e) => lathe(mat, 24,
    (v) => [r0 + rr * spow(sin(v * 2 * PI), e), x0 + rx * spow(cos(v * 2 * PI), e)],
    (p) => {
      const r = hypot(p[1] - WHEEL_R, p[2] - zc), k = (r - r0) / rr / max(r, 1e-6);
      return [(p[0] - WHEEL_X - x0) / rx, (p[1] - WHEEL_R) * k, (p[2] - zc) * k];
    });

  torus("rubber", 0.283, 0.052, 0, 0.11, 0.5);
  for (const x of [-0.045, 0, 0.045]) lathe("well", 1, (v) => [0.3358, x + (v - 0.5) * 0.011], radial);
  torus("alloy", 0.234, 0.009, 0.098, 0.012, 1);
  lathe("disc", 2, (v) => [0.232, lerp(-0.09, 0.1, v)], (p) => radial(p).map((c) => -c));
  lathe("well", 2, (v) => [0.235 * v, -0.04], outward);
  lathe("disc", 4, (v) => [lerp(0.06, 0.17, v), 0.015], outward);
  surface("caliper", 12, 4, (a, r) => at(r, a, 0.035), outward,
    { map: (u, v) => [lerp(1.1, 2.0, u), lerp(0.11, 0.185, v)] });

  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const a = k * 2 * PI / 5 + s * 0.2;
    const spoke = (t, w) => at(lerp(0.035, 0.233, t), a,
      0.062 + 0.02 * t + 0.02 * sqrt(max(0, sin(w * PI))), cos(w * PI) * lerp(0.018, 0.013, t));
    surface("alloy", 8, 10, spoke, (p) => {
      const t = (p[2] - zc) * cos(a) - (p[1] - WHEEL_R) * sin(a);
      return [0.01, -t * sin(a), t * cos(a)];
    });
  }
  ball("alloy", at(0, 0, 0.07), [0.026, 0.056, 0.056]);
  ball("black", at(0, 0, 0.088), [0.014, 0.027, 0.027]);
  for (let k = 0; k < 5; k++) ball("chrome", at(0.041, (k + 0.5) * 2 * PI / 5, 0.088), [0.009, 0.006, 0.006]);
}

// 影を含む床から背景のドームまでを継ぎ目なく作る
function buildStudio() {
  const R = 34;
  surface("studio", 96, 72, (u, v) => {
    const a = u * 2 * PI, inner = clamp(v / 0.1);
    const t = clamp((v - 0.1) / 0.65), up = clamp((v - 0.75) / 0.25) * PI / 2;
    const e = v < 0.75 ? R * t ** 3.5 : R * cos(up);
    const k = v < 0.75 ? inner : cos(up);
    return [sin(a) * (0.9 * k + e), v < 0.75 ? 0 : R * sin(up), cos(a) * (2.1 * k + e)];
  }, (p) => [-p[0], 6 - p[1], -p[2]], { mirror: false });
}

function createMeshes(engine) {
  for (const [name, { pos, nrm, idx }] of batches) {
    const { color, constant } = MATERIALS[name];
    const material = Rn.MaterialHelper.createClassicUberMaterial(engine, { isLighting: true, isSkinning: false });
    material.params.shadingModel = (constant ? Rn.ShadingModel.Constant : Rn.ShadingModel.Lambert).index;
    material.params.diffuseColorFactor = Rn.Vector4.fromCopy4(...color, 1);
    const prim = new Rn.Primitive(engine);
    prim.copyVertexData({
      attributes: [new Float32Array(pos), new Float32Array(nrm)],
      attributeSemantics: [Rn.VertexAttribute.Position.XYZ, Rn.VertexAttribute.Normal.XYZ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(idx),
      material,
    });
    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(prim);
    Rn.createMeshEntity(engine).getMesh().setMesh(mesh);
  }
  batches.clear();
}

/* ---------- メイン ---------- */
async function main() {
  const canvas = document.getElementById("app");
  Object.assign(canvas.style, { display: "block", width: "100vw", height: "100vh", touchAction: "none", cursor: "grab" });
  const engine = await Rn.Engine.init({ backend: Rn.RenderBackend.WebGL2, canvas });
  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);

  const FOV = 40;
  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(FOV);
  cam.zNear = 0.05;
  cam.zFar = 100;

  const top = Rn.createLightEntity(engine);
  top.getLight().type = Rn.LightType.Directional;
  top.getLight().intensity = 2.2;
  top.localEulerAngles = v(-PI / 2, 0, 0);
  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.12;

  buildStudio();
  buildBody();
  buildCabin();
  buildFaces();
  AXLES.forEach(buildWheel);
  createMeshes(engine);

  const TARGET = [0, 0.66, 0], START_PITCH = 0.22;
  let yaw = 0.68, pitch = START_PITCH, zoom = 1, fit = 8;
  let frames = 120; // 残り描画フレーム数。静止中は描画を休止する
  const requestDraw = (n = 3) => { frames = max(frames, n); };
  const orbit = (y, p) => [sin(y) * cos(p), sin(p), cos(y) * cos(p)];

  function updateCamera() {
    const d = orbit(yaw, pitch), distance = max(2.9, fit * zoom);
    camera.localPosition = v(...addScaled(TARGET, d, distance));
    cam.direction = v(-d[0], -d[1], -d[2]);
    cam.up = v(...cross(d, [cos(yaw), 0, -sin(yaw)]));
    requestDraw();
  }

  // どの方位に回しても車体の外接箱が収まる距離を求める
  function fitDistance(aspect) {
    const tanY = Math.tan(FOV * PI / 360) * 0.94, tanX = tanY * aspect;
    let result = 0;
    for (let i = 0; i < 32; i++) {
      const a = i * PI / 16, d = orbit(a, START_PITCH);
      const right = [cos(a), 0, -sin(a)], up = cross(d, right);
      for (const x of [-0.95, 0.95]) for (const y of [0, 1.4]) for (const z of [-2.15, 2.15]) {
        const p = sub([x, y, z], TARGET);
        result = max(result, dot(p, d) + max(abs(dot(p, right)) / tanX, abs(dot(p, up)) / tanY));
      }
    }
    return result;
  }

  function resize() {
    const w = max(1, canvas.clientWidth), h = max(1, canvas.clientHeight);
    const ratio = min(clamp(window.devicePixelRatio || 1, 1.5, 2), sqrt(3.6e6 / (w * h)));
    engine.resizeCanvas(max(1, Math.round(w * ratio)), max(1, Math.round(h * ratio)));
    cam.aspect = canvas.width / canvas.height;
    fit = fitDistance(cam.aspect);
    updateCamera();
    requestDraw(10);
  }

  const setZoom = (value) => { zoom = clamp(value, 0.4, 1.7); };
  const pointers = new Map();
  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    const before = pointers.size === 2 ? pinchLength() : 0;
    last.x = e.clientX;
    last.y = e.clientY;
    if (pointers.size === 1) {
      yaw -= dx * 0.007;
      pitch = clamp(pitch + dy * 0.006, 0.04, 1.35);
    } else if (before > 0) {
      setZoom(zoom * before / max(1, pinchLength()));
    }
    updateCamera();
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.style.cursor = "grab";
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(type, release);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    setZoom(zoom * exp(clamp(pixels, -200, 200) * 0.001));
    updateCamera();
  }, { passive: false });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => requestDraw(10));

  resize();
  const background = Rn.Vector4.fromCopy4(0.45, 0.48, 0.52, 1);
  engine.startRenderLoop(() => {
    if (frames <= 0) return;
    frames--;
    engine.processAuto(background);
  });
}

main().catch(console.error);
