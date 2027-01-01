(() => {
'use strict';

// ---------- アプリケーション ----------
const canvas = document.getElementById('app');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
Object.assign(canvas.style, { display: 'block', touchAction: 'none', cursor: 'grab' });

const app = new pc.Application(canvas, {
  graphicsDeviceOptions: { antialias: true, alpha: false, powerPreference: 'high-performance' }
});
const device = app.graphicsDevice;
device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);

// ---------- 数学ヘルパー ----------
const { PI, abs, sin, cos, pow, sqrt, min, max, exp } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => max(a, min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const spow = (x, e) => Math.sign(x) * pow(abs(x), e);
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

// 制御点を滑らかに結ぶエルミート曲線（x は昇順）
function curve(pts, x) {
  x = clamp(x, pts[0][0], pts[pts.length - 1][0]);
  let i = 0;
  while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
  const slope = k => {
    const a = pts[max(0, k - 1)], b = pts[min(pts.length - 1, k + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, t = (x - x0) / h;
  const t2 = t * t, t3 = t2 * t;
  return y0 * (2 * t3 - 3 * t2 + 1) + y1 * (3 * t2 - 2 * t3) +
    h * (slope(i) * (t3 - 2 * t2 + t) + slope(i + 1) * (t3 - t2));
}

// ---------- マテリアル ----------
function material(color, metalness, gloss, extra = {}) {
  const m = new pc.StandardMaterial();
  m.useMetalness = true;
  m.diffuse = new pc.Color(...color);
  m.metalness = metalness;
  m.gloss = gloss;
  Object.assign(m, extra);
  m.update();
  return m;
}
const doubleSided = { cull: pc.CULLFACE_NONE, twoSidedLighting: true };
const glow = (r, g, b, power) => ({ emissive: new pc.Color(r, g, b), emissiveIntensity: power });
const fade = { blendType: pc.BLEND_NORMAL, opacityVertexColor: true, opacityVertexColorChannel: 'a', depthWrite: false };

const materials = {
  paint: material([0.07, 0.27, 0.6], 0.35, 0.76, { ...doubleSided, clearCoat: 1, clearCoatGloss: 0.96 }),
  black: material([0.055, 0.06, 0.065], 0, 0.45, doubleSided),
  gloss: material([0.03, 0.035, 0.04], 0, 0.94, doubleSided),
  interior: material([0.17, 0.16, 0.16], 0, 0.3, doubleSided),
  rubber: material([0.09, 0.09, 0.095], 0, 0.34),
  alloy: material([0.82, 0.84, 0.87], 1, 0.84, doubleSided),
  steel: material([0.55, 0.56, 0.58], 1, 0.68),
  caliper: material([0.75, 0.08, 0.04], 0, 0.75),
  plate: material([0.86, 0.87, 0.86], 0, 0.5),
  lamp: material([0.9, 0.95, 1], 0, 0.95, glow(0.85, 0.93, 1, 1.8)),
  tail: material([0.38, 0.01, 0.015], 0, 0.95, glow(0.45, 0.01, 0.015, 0.6)),
  tailLed: material([0.9, 0.04, 0.03], 0, 0.9, glow(1, 0.07, 0.04, 2.2)),
  glass: material([0.05, 0.075, 0.085], 0, 0.97, {
    opacity: 0.62, blendType: pc.BLEND_NORMAL, opacityFadesSpecular: false
  }),
  ground: material([0.74, 0.76, 0.79], 0, 0.3, fade),
  shadow: material([0, 0, 0], 0, 0, { ...fade, useLighting: false, useSkybox: false })
};

// ---------- ジオメトリ：素材ごとに結合して描画回数を減らす ----------
const buckets = {};

// 格子面。i が前→右→後ろ、j が下→上のとき外向きになる
function grid(nu, nv, fn, flip = false, closed = false) {
  const p = [], idx = [], row = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(fn(i, j));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  }
  return { p, idx, seam: closed ? { row, last: nu * row } : null };
}

function add(name, g, matrix, colorFn) {
  const b = buckets[name] || (buckets[name] = { p: [], n: [], c: [], idx: [] });
  const base = b.p.length / 3, v = new pc.Vec3();
  const pts = matrix ? g.p.map(q => {
    matrix.transformPoint(v.set(q[0], q[1], q[2]), v);
    return [v.x, v.y, v.z];
  }) : g.p;
  const normals = pts.map(() => [0, 0, 0]);
  for (let k = 0; k < g.idx.length; k += 3) {
    const tri = [g.idx[k], g.idx[k + 1], g.idx[k + 2]];
    const [A, B, C] = tri.map(t => pts[t]);
    const e = B.map((q, i) => q - A[i]), f = C.map((q, i) => q - A[i]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const t of tri) for (let i = 0; i < 3; i++) normals[t][i] += n[i];
  }
  if (g.seam) {
    for (let j = 0; j < g.seam.row; j++) {
      const a = normals[j], z = normals[g.seam.last + j];
      for (let i = 0; i < 3; i++) a[i] = z[i] = a[i] + z[i];
    }
  }
  pts.forEach((q, k) => {
    const n = normals[k], l = Math.hypot(...n);
    b.p.push(...q);
    if (l > 1e-14) b.n.push(n[0] / l, n[1] / l, n[2] / l);
    else b.n.push(0, 1, 0);
    if (colorFn) b.c.push(255, 255, 255, Math.round(255 * clamp(colorFn(q), 0, 1)));
  });
  for (const k of g.idx) b.idx.push(base + k);
}

function trs(pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
  return new pc.Mat4().setTRS(new pc.Vec3(...pos),
    new pc.Quat().setFromEulerAngles(...rot), new pc.Vec3(...scale));
}

// Z 軸まわりの回転体。profile は [半径, z]
const lathe = (profile, seg = 48) => grid(seg, profile.length - 1, (i, j) => {
  const a = i / seg * 2 * PI, [r, z] = profile[j];
  return [r * cos(a), r * sin(a), z];
}, false, true);

// e が小さいほど角ばる超楕円体
const blob = (e, nu = 24, nv = 14) => grid(nu, nv, (i, j) => {
  const a = i / nu * 2 * PI, b = (j / nv - 0.5) * PI, r = pow(max(0, cos(b)), e);
  return [r * spow(cos(a), e), spow(sin(b), e), r * spow(sin(a), e)];
}, false, true);
const BOX = blob(0.3), BALL = blob(1);
const box = (name, pos, size, rot) => add(name, BOX, trs(pos, rot, size));

// ---------- 平面輪郭（超楕円） ----------
const BODY = { p: 6, qf: 2.6, qr: 3.4 }, CABIN = { p: 9, qf: 2.8, qr: 3.2 };

function outline(a, S, A, B) {
  const c = cos(a), q = c > 0 ? S.qf : S.qr;
  const u = spow(c, 2 / S.p), w = spow(sin(a), 2 / q);
  const nx = S.p * spow(u, S.p - 1) / A, nz = q * spow(w, q - 1) / B, l = Math.hypot(nx, nz);
  return { u, w, nx: nx / l, nz: nz / l };
}
const angleU = (u, S) => Math.acos(spow(u, S.p / 2));
const frontW = (w, S) => Math.asin(pow(w, S.qf / 2));
const rearW = (w, S) => PI - Math.asin(pow(w, S.qr / 2));
const spanU = (u0, u1, n, S) => span(u0, u1, n).map(u => angleU(u, S));
const endU = (w, q, S) => pow(1 - pow(w, q), 1 / S.p);
const mirrorRing = half => half.concat(half.slice(0, -1).reverse().map(e => ({ ...e, a: 2 * PI - e.a })));

// ---------- ボディ：全長 4.5m、+X が前 ----------
const A = 2.25, B = 0.92, SILL = 0.19;
const WHEEL_X = 1.35, WHEEL_R = 0.34, ARCH_R = 0.4;
const PROFILE = [[-2.25, 0.945], [-1.8, 0.965], [-1, 0.94], [0, 0.92], [1, 0.9],
  [1.5, 0.845], [1.9, 0.77], [2.25, 0.67]];
const height = (x, z) => curve(PROFILE, x) + 0.035 * (1 - (z / B) ** 2);

function column(a) {
  const c = outline(a, BODY, A, B);
  c.x = A * c.u;
  c.z = B * c.w;
  c.r = 0.07 + 0.04 * smooth(1.7, 2.2, c.x);
  c.top = height(c.x - c.nx * 0.1, c.z - c.nz * 0.1) - c.r;
  return c;
}
// 側面のふくらみとキャラクターラインを含む表面座標
function skin(c, y, off = 0) {
  const bulge = y < 0.6 ? 0.06 * ((0.6 - y) / 0.4) ** 2 : 0.05 * ((y - 0.6) / 0.3) ** 2;
  const crease = 0.012 * c.nz ** 4 * exp(-(((y - c.top + 0.1) / 0.045) ** 2));
  const d = bulge + crease - off;
  return [c.x - c.nx * d, y, c.z - c.nz * d];
}

function buildBody() {
  const half = span(0, 0.8, 16).map(w => ({ a: frontW(w, BODY), yb: SILL }));
  const side = (x0, x1, n) => span(x0, x1, n).forEach(x => half.push({ a: angleU(x / A, BODY), yb: SILL }));
  const arch = xc => span(0, PI, 28).forEach(t => half.push({
    a: angleU((xc + ARCH_R * cos(t)) / A, BODY), yb: WHEEL_R + ARCH_R * sin(t)
  }));
  side(A * endU(0.8, BODY.qf, BODY) - 0.02, WHEEL_X + ARCH_R, 5);
  arch(WHEEL_X);
  side(WHEEL_X - ARCH_R, -WHEEL_X + ARCH_R, 28);
  arch(-WHEEL_X);
  side(-WHEEL_X - ARCH_R, -A * endU(0.8, BODY.qr, BODY) + 0.02, 6);
  span(0.8, 0, 16).forEach(w => half.push({ a: rearW(w, BODY), yb: SILL }));

  const ring = mirrorRing(half).map(e => ({ ...column(e.a), yb: e.yb }));
  const band = 26, arc = 7, top = 9;
  add('paint', grid(ring.length - 1, band + arc + top, (i, j) => {
    const c = ring[i];
    if (j <= band) return skin(c, mix(c.yb, c.top, j / band));
    const t = min(1, (j - band) / arc) * PI / 2;
    const p = skin(c, c.top, -c.r * (1 - cos(t)));
    if (j <= band + arc) return [p[0], c.top + c.r * sin(t), p[2]];
    const z = p[2] * (1 - (j - band - arc) / top);
    return [p[0], height(p[0], z), z];
  }, false, true));

  box('black', [0, 0.43, 0], [1.95, 0.26, 0.5]);
  box('black', [0, 0.3, 0], [0.9, 0.12, 0.84]);

  // ホイールハウス内張り
  for (const xc of [WHEEL_X, -WHEEL_X]) for (const s of [1, -1]) {
    add('black', grid(32, 2, (i, j) => {
      const t = mix(-0.3, PI + 0.3, i / 32);
      const x = xc + ARCH_R * cos(t), y = WHEEL_R + ARCH_R * sin(t);
      const edge = skin(column(angleU(x / A, BODY)), y)[2];
      return [x, y, s * mix(0.45, edge, j / 2)];
    }));
  }
}

// ボディ面に沿う薄いパーツ。y0/y1 は数値または (s, column) の関数
function patch(name, angles, y0, y1, off = 0.004, sides = [1, -1]) {
  const n = angles.length - 1, val = (y, s, c) => typeof y === 'function' ? y(s, c) : y;
  for (const side of sides) {
    const cols = angles.map(a => column(side * a));
    add(name, grid(n, 4, (i, j) => {
      const c = cols[i], s = i / n;
      return skin(c, mix(val(y0, s, c), val(y1, s, c), j / 4), off);
    }, side < 0));
  }
}
const front = (name, z, y0, y1, off) => {
  const a = frontW(z / B, BODY);
  patch(name, span(-a, a, 28), y0, y1, off, [1]);
};
const rear = (name, z, y0, y1, off) => {
  const a = rearW(z / B, BODY);
  patch(name, span(a, 2 * PI - a, 28), y0, y1, off, [1]);
};

// ボンネットなど上面のパネルの隙間
function ribbon(f, n = 20, width = 0.008) {
  add('black', grid(n, 1, (i, j) => {
    const p = f(i / n), q = f(i / n + 0.01), dx = q[0] - p[0], dz = q[1] - p[1];
    const k = width * (j - 0.5) / Math.hypot(dx, dz);
    const x = p[0] - dz * k, z = p[1] + dx * k;
    return [x, height(x, z) + 0.003, z];
  }));
}

function buildDetails() {
  // フロント
  front('gloss', 0.36, 0.49, 0.595);
  for (const y of [0.512, 0.54, 0.568]) front('alloy', 0.34, y, y + 0.006, 0.009);
  front('black', 0.62, 0.245, 0.395);
  for (const y of [0.29, 0.34]) front('gloss', 0.58, y, y + 0.012, 0.01);

  const head = span(frontW(0.43 / B, BODY), angleU(1.8 / A, BODY), 28);
  const headTop = (s, c) => c.top - 0.012;
  const headLow = (s, c) => headTop(s, c) - 0.045 - 0.075 * sin(PI * (0.25 + 0.7 * s));
  patch('gloss', head, headLow, headTop);
  patch('lamp', head.slice(1, -1), (s, c) => headLow(s, c) + 0.008, (s, c) => headLow(s, c) + 0.022, 0.009);
  for (const s of [0.24, 0.5]) for (const side of [1, -1]) {
    const c = column(side * mix(head[0], head[head.length - 1], s));
    const pos = skin(c, (headLow(s, c) + headTop(s, c)) / 2 + 0.014, -0.012);
    add('alloy', BALL, trs(pos, [0, 0, 0], [0.035, 0.035, 0.035]));
    add('lamp', BALL, trs(pos.map((v, i) => v + [c.nx, 0, c.nz][i] * 0.016), [0, 0, 0], [0.024, 0.024, 0.024]));
  }

  // リア
  const tail = span(angleU(-1.86 / A, BODY), rearW(0.36 / B, BODY), 28);
  const tailLow = s => mix(0.765, 0.705, smooth(0, 0.6, s));
  patch('tail', tail, tailLow, 0.83);
  patch('tailLed', tail.slice(1, -1), 0.796, 0.81, 0.009);
  patch('tailLed', tail.slice(9, -1), 0.727, 0.739, 0.009);
  rear('gloss', 0.37, 0.785, 0.822, 0.005);
  rear('tailLed', 0.37, 0.799, 0.807, 0.009);
  rear('black', 0.27, 0.5, 0.645);
  rear('plate', 0.165, 0.532, 0.614, 0.009);
  rear('black', 0.74, 0.44, 0.446);
  rear('black', 0.64, 0.2, 0.335);
  const pipe = (name, z0, z1, y0, y1, off) =>
    patch(name, span(rearW(z1 / B, BODY), rearW(z0 / B, BODY), 8), y0, y1, off);
  pipe('alloy', 0.41, 0.58, 0.225, 0.295, 0.012);
  pipe('black', 0.425, 0.565, 0.238, 0.282, 0.017);

  // 側面
  patch('black', spanU(0.93 / A, -0.93 / A, 28, BODY), 0.195, 0.255);
  for (const x of [0.84, -0.12, -0.9]) {
    patch('black', spanU((x + 0.004) / A, (x - 0.004) / A, 1, BODY), 0.255, (s, c) => c.top, 0.003);
  }
  for (const s of [1, -1]) {
    for (const x of [0.02, -0.74]) {
      const p = skin(column(s * angleU(x / A, BODY)), 0.815, 0.01);
      box('alloy', p, [0.085, 0.011, 0.014]);
    }
    // ドアミラー
    box('black', [0.74, 0.95, s * 0.87], [0.035, 0.022, 0.09], [s * -18, 0, 0]);
    box('paint', [0.73, 1.0, s * 0.975], [0.075, 0.06, 0.095]);
    box('alloy', [0.657, 1.0, s * 0.975], [0.006, 0.046, 0.08]);
    ribbon(t => [mix(1.08, 1.93, t), s * mix(0.73, 0.56, t * t)]);
    ribbon(t => [mix(-1.76, -1.99, t), s * mix(0.68, 0.62, t)], 8);
  }
  ribbon(t => { const z = mix(-0.56, 0.56, t); return [1.93 + 0.06 * (1 - (z / 0.56) ** 2), z]; }, 28);
}

// ---------- キャビン ----------
function cabin(a, t, off = 0) {
  const at = k => {
    const arch = sin(PI * k);
    const f = mix(1.02, 0.28, k) + 0.05 * arch, r = mix(-1.72, -0.98, k) - 0.04 * arch;
    const hw = mix(0.79, 0.6, k) + 0.025 * arch, hl = (f - r) / 2;
    const o = outline(a, CABIN, hl, hw);
    return { ...o, x: (f + r) / 2 + hl * o.u, z: hw * o.w };
  };
  const q = at(t), low = at(0);
  const y = mix(height(low.x, low.z) - 0.012, 1.37 - 0.035 * q.u * q.u, t);
  return { p: [q.x + q.nx * off, y, q.z + q.nz * off], nx: q.nx, nz: q.nz };
}

function buildCabin() {
  const half = span(0, 0.8, 14).map(w => frontW(w, CABIN))
    .concat(spanU(endU(0.8, CABIN.qf, CABIN) - 0.01, -endU(0.8, CABIN.qr, CABIN) + 0.01, 34, CABIN))
    .concat(span(0.8, 0, 14).map(w => rearW(w, CABIN)));
  const ring = mirrorRing(half.map(a => ({ a }))).map(e => e.a), n = ring.length - 1;
  const strip = (name, angles, t0, t1, off, side = 1, closed = false) =>
    add(name, grid(angles.length - 1, 10, (i, j) =>
      cabin(side * angles[i], mix(t0, t1, j / 10), off).p, side < 0, closed));

  strip('glass', ring, 0, 1, 0, 1, true);
  strip('black', ring, 0, 0.055, 0.006, 1, true);

  // ルーフは窓の傾きから連続して丸め込む
  add('paint', grid(n, 20, (i, j) => {
    const a = ring[i];
    if (j <= 3) return cabin(a, mix(0.925, 1, j / 3), 0.01).p;
    const q = cabin(a, 1, 0.01), p1 = cabin(a, 1.07, 0.01).p;
    const p2 = [q.p[0] - q.nx * 0.13, q.p[1] + 0.04, q.p[2] - q.nz * 0.13];
    if (j <= 11) {
      const t = (j - 3) / 8;
      return q.p.map((v, k) => (1 - t) ** 2 * v + 2 * t * (1 - t) * p1[k] + t * t * p2[k]);
    }
    const k = 1 - (j - 11) / 9;
    return [p2[0], p2[1] + 0.02 * (1 - k * k), p2[2] * k];
  }, false, true));

  for (const s of [1, -1]) {
    strip('paint', span(frontW(0.86, CABIN), angleU(0.84, CABIN), 8), 0, 0.95, 0.01, s);
    strip('gloss', spanU(0.21, 0.14, 2, CABIN), 0.03, 0.95, 0.009, s);
    strip('paint', span(angleU(-0.7, CABIN), rearW(0.84, CABIN), 14), 0, 0.95, 0.01, s);
    strip('alloy', spanU(0.83, -0.7, 30, CABIN), 0.035, 0.06, 0.012, s);
  }

  // 内装
  add('interior', grid(n, 6, (i, j) => {
    const p = cabin(ring[i], 0.02).p, z = p[2] * (1 - j / 6);
    return [p[0], height(p[0], z) + 0.008, z];
  }, false, true));
  box('interior', [0.66, 0.95, 0], [0.16, 0.055, 0.66]);
  for (const z of [0.36, -0.36]) {
    box('interior', [-0.12, 1.0, z], [0.06, 0.19, 0.22], [0, 0, 12]);
    box('interior', [-0.18, 1.225, z], [0.04, 0.06, 0.12], [0, 0, 8]);
    box('interior', [-1.0, 1.14, z], [0.04, 0.055, 0.12]);
  }
  box('interior', [-0.95, 0.98, 0], [0.075, 0.12, 0.6], [0, 0, 12]);
  const rim = span(0, 2 * PI, 10).map(t => [0.165 + 0.013 * cos(t), -0.013 * sin(t)]);
  add('black', lathe(rim, 32), trs([0.42, 1.02, 0.36], [0, 90, 20]));
  box('black', [0.43, 1.02, 0.36], [0.015, 0.025, 0.15]);
  box('gloss', [-0.86, 1.43, 0], [0.07, 0.03, 0.014], [0, 0, 8]);
}

// ---------- ホイール：外側が +Z ----------
function buildWheels() {
  const shoulder = [[0.235, 0.094], [0.25, 0.107], [0.285, 0.113], [0.315, 0.108], [0.332, 0.095], [0.339, 0.078]];
  const tread = [[0.34, 0.06]];
  for (const z of [0.045, 0, -0.045]) {
    tread.push([0.34, z + 0.007], [0.331, z + 0.005], [0.331, z - 0.005], [0.34, z - 0.007]);
  }
  tread.push([0.34, -0.06]);
  const tyre = lathe([...shoulder, ...tread, ...shoulder.map(([r, z]) => [r, -z]).reverse()], 64);
  const rim = lathe([[0.19, -0.09], [0.2, -0.02], [0.205, 0.06], [0.22, 0.09], [0.23, 0.1], [0.24, 0.097]], 56);
  const back = lathe([[0.0001, -0.06], [0.2, -0.06]], 32);
  const disc = lathe([[0.05, -0.01], [0.168, -0.01], [0.17, -0.012], [0.17, -0.032]], 40);
  const hub = lathe([[0.0001, 0.096], [0.022, 0.095], [0.028, 0.088], [0.052, 0.085], [0.06, 0.06]], 32);

  for (const fx of [1, -1]) for (const s of [1, -1]) {
    const wheel = trs([fx * WHEEL_X, WHEEL_R, s * (fx > 0 ? 0.722 : 0.74)], [0, s > 0 ? 0 : 180, 0]);
    const put = (name, g, local) => add(name, g, local ? new pc.Mat4().mul2(wheel, local) : wheel);
    put('rubber', tyre);
    put('alloy', rim);
    put('black', back);
    put('steel', disc);
    put('alloy', hub);
    put('caliper', BOX, trs([0.135, 0.05, -0.008], [0, 0, 20], [0.032, 0.07, 0.03]));
    for (let k = 0; k < 5; k++) {
      for (const d of [-10, 10]) {
        const deg = k * 72 + d, t = deg * PI / 180;
        put('alloy', BOX, trs([-sin(t) * 0.13, cos(t) * 0.13, 0.066], [0, 0, deg], [0.012, 0.094, 0.015]));
      }
      const t = (k * 72 + 36) * PI / 180;
      put('steel', BALL, trs([-sin(t) * 0.04, cos(t) * 0.04, 0.086], [0, 0, 0], [0.007, 0.007, 0.006]));
    }
  }
}

// ---------- 床と接地影 ----------
function buildGround() {
  add('ground', grid(64, 24, (i, j) => {
    const a = i / 64 * 2 * PI, r = 11 * j / 24;
    return [r * cos(a), 0, r * sin(a)];
  }, true, true), null, p => 1 - smooth(3.5, 10.8, Math.hypot(p[0], p[2])));

  add('shadow', grid(112, 68, (i, j) => [mix(-2.9, 2.9, i / 112), 0.003, mix(-1.7, 1.7, j / 68)]), null, p => {
    const dx = abs(p[0]) - 1.85, dz = abs(p[2]) - 0.66;
    const dist = Math.hypot(max(dx, 0), max(dz, 0)) + min(max(dx, dz), 0);
    const tyre = exp(-(((abs(p[0]) - WHEEL_X) / 0.17) ** 2) - ((abs(p[2]) - 0.73) / 0.14) ** 2);
    const edge = smooth(2.9, 2.6, abs(p[0])) || 0;
    const fadeX = 1 - smooth(2.6, 2.9, abs(p[0])), fadeZ = 1 - smooth(1.4, 1.7, abs(p[2]));
    return max(edge * 0, (0.68 * (1 - smooth(-0.3, 0.6, dist)) + 0.3 * tyre) * fadeX * fadeZ);
  });
}

// ---------- コードで生成するスタジオ環境光 ----------
function createEnvironment() {
  const w = 256, h = 128, data = new Uint16Array(w * h * 4);
  const toHalf = v => {
    v = clamp(v, 1e-4, 60000);
    const e = Math.floor(Math.log2(v));
    return ((e + 15) << 10) | Math.floor((v / 2 ** e - 1) * 1024);
  };
  const panel = (v, half, soft) => 1 - smooth(half, half + soft, abs(v));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const el = (0.5 - (j + 0.5) / h) * PI, az = ((i + 0.5) / w * 2 - 1) * PI;
    const x = cos(el) * sin(az), y = sin(el), z = cos(el) * cos(az);
    let l = y > 0 ? mix(0.62, 0.24, smooth(0, 0.7, y)) : mix(0.5, 0.3, smooth(0, 0.5, -y));
    if (y > 0.05) {
      l += 5 * panel(x / y, 1.7, 0.25) * panel(z / y, 0.32, 0.12);
      const side = panel(x / max(abs(z), 0.01), 1.3, 0.2);
      l += (z > 0 ? 2.4 : 1.6) * side * panel(el - 0.42, 0.13, 0.06);
      const end = panel(z / max(abs(x), 0.01), 0.55, 0.15);
      l += 1.8 * end * panel(el - 0.5, 0.12, 0.06);
    }
    const o = (j * w + i) * 4;
    data[o] = toHalf(l * 0.98);
    data[o + 1] = toHalf(l);
    data[o + 2] = toHalf(l * 1.05);
    data[o + 3] = toHalf(1);
  }
  const source = new pc.Texture(device, {
    name: 'studio', width: w, height: h, format: pc.PIXELFORMAT_RGBA16F,
    projection: pc.TEXTUREPROJECTION_EQUIRECT, mipmaps: false,
    minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_CLAMP_TO_EDGE, levels: [data]
  });
  const lighting = pc.EnvLighting.generateLightingSource(source);
  app.scene.envAtlas = pc.EnvLighting.generateAtlas(lighting);
  lighting.destroy();
  source.destroy();
}

// ---------- シーン構築 ----------
buildBody();
buildDetails();
buildCabin();
buildWheels();
buildGround();

const sortDistance = { ground: 1e6, shadow: 9e5 };
for (const [name, b] of Object.entries(buckets)) {
  const mesh = new pc.Mesh(device);
  mesh.setPositions(b.p);
  mesh.setNormals(b.n);
  if (b.c.length) mesh.setColors32(b.c);
  mesh.setIndices(b.idx);
  mesh.update(pc.PRIMITIVE_TRIANGLES);
  const instance = new pc.MeshInstance(mesh, materials[name]);
  // 床→接地影→ガラスの順に半透明を描く
  if (sortDistance[name]) instance.calculateSortDistance = () => sortDistance[name];
  const entity = new pc.Entity(name);
  entity.addComponent('render', {
    meshInstances: [instance],
    castShadows: !sortDistance[name] && name !== 'glass',
    receiveShadows: name !== 'shadow'
  });
  app.root.addChild(entity);
}

createEnvironment();

const sun = new pc.Entity('sun');
sun.addComponent('light', {
  type: 'directional', color: new pc.Color(1, 0.97, 0.92), intensity: 1.5,
  castShadows: true, shadowType: pc.SHADOW_PCF5_32F, shadowResolution: 2048,
  shadowBias: 0.2, normalOffsetBias: 0.05, shadowDistance: 24
});
sun.setEulerAngles(35, 0, -25);
app.root.addChild(sun);

const FOV = 30;
const camera = new pc.Entity('camera');
camera.addComponent('camera', {
  clearColor: new pc.Color(0.8, 0.82, 0.85), fov: FOV, nearClip: 0.2, farClip: 150,
  layers: [pc.LAYERID_WORLD, pc.LAYERID_IMMEDIATE] // 環境光は反射だけに使い、背景には描かない
});
camera.camera.toneMapping = pc.TONEMAP_NEUTRAL;
app.root.addChild(camera);

// ---------- 車全体が収まるカメラ ----------
const TARGET = [0, 0.7, 0], MARGIN = 0.9;
const fitPoints = [];
for (const name of ['paint', 'rubber']) {
  const p = buckets[name].p;
  for (let i = 0; i < p.length; i += 3 * 29) {
    fitPoints.push([p[i] - TARGET[0], p[i + 1] - TARGET[1], p[i + 2] - TARGET[2]]);
  }
}
const goal = { yaw: 0.68, pitch: 0.24, zoom: 1 }, view = { ...goal };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function updateCamera() {
  const cy = cos(view.yaw), sy = sin(view.yaw), cp = cos(view.pitch), sp = sin(view.pitch);
  const dir = [cp * cy, sp, cp * sy], right = [sy, 0, -cy], up = [-sp * cy, cp, -sp * sy];
  const ty = Math.tan(FOV * PI / 360) * MARGIN;
  const tx = ty * canvas.clientWidth / max(1, canvas.clientHeight);

  // 左右・上下の端が均等な余白になる距離と中心のずれを求める
  const fit = (axis, t) => {
    let hi = -Infinity, lo = -Infinity;
    for (const p of fitPoints) {
      const s = dot(p, axis) / t, d = dot(p, dir);
      hi = max(hi, d + s);
      lo = max(lo, d - s);
    }
    return { dist: (hi + lo) / 2, shift: (hi - lo) * t / 2 };
  };
  const h = fit(right, tx), v = fit(up, ty);
  const dist = max(3.2, max(h.dist, v.dist) * view.zoom);
  const c = TARGET.map((q, i) => q + right[i] * h.shift + up[i] * v.shift);
  camera.setPosition(c[0] + dir[0] * dist, max(0.12, c[1] + dir[1] * dist), c[2] + dir[2] * dist);
  camera.lookAt(c[0], c[1], c[2]);
  sun.light.shadowDistance = dist + 7;
}

// ---------- 操作 ----------
const pointers = new Map();
const zoomBy = f => { goal.zoom = clamp(goal.zoom * f, 0.45, 2.2); };
const pinchSize = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};

canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  const before = pointers.size === 2 ? pinchSize() : 0;
  p.x = e.clientX;
  p.y = e.clientY;
  if (pointers.size === 1) {
    goal.yaw += dx * 0.007;
    goal.pitch = clamp(goal.pitch + dy * 0.005, 0.05, 1.4);
  } else if (before > 0) {
    zoomBy(before / max(1, pinchSize()));
  }
});
const release = e => {
  pointers.delete(e.pointerId);
  if (!pointers.size) canvas.style.cursor = 'grab';
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  zoomBy(exp(clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -200, 200) * 0.001));
}, { passive: false });

// ---------- 変化があるときだけ描画 ----------
let pendingFrames = 10;
app.autoRender = false;

window.addEventListener('resize', () => {
  device.maxPixelRatio = min(window.devicePixelRatio || 1, 2);
  app.resizeCanvas();
  pendingFrames = 3;
});
document.addEventListener('visibilitychange', () => { pendingFrames = 3; });

app.on('update', dt => {
  const k = 1 - exp(-min(dt, 0.05) * 16);
  let moving = false;
  for (const key of ['yaw', 'pitch', 'zoom']) {
    const d = goal[key] - view[key];
    if (d === 0) continue;
    view[key] = abs(d) < 0.0004 ? goal[key] : view[key] + d * k;
    moving = true;
  }
  if (!moving && pendingFrames <= 0) return;
  pendingFrames = max(0, pendingFrames - 1);
  updateCamera();
  app.renderNextFrame = true;
});

app.start();
app.resizeCanvas();
updateCamera();
app.renderNextFrame = true;
})();
