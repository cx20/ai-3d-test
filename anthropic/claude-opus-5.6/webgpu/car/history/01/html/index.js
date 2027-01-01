'use strict';
// 生の WebGPU だけで描く乗用車。座標系: +x = 前, +y = 上, +z = 右 (単位 m)

/* ---------- WGSL ---------- */
const WGSL = /* wgsl */`
struct Uniforms { vp: mat4x4f, eye: vec4f }
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) id: u32,
  @location(4) @interpolate(flat) mirrored: u32,
}

// インスタンス 1 は床への映り込み (y 反転)
@vertex fn vsCar(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f,
                 @location(3) id: f32, @builtin(instance_index) inst: u32) -> VOut {
  var o: VOut;
  let sy = select(1.0, -1.0, inst == 1u);
  o.pos = u.vp * vec4f(p.x, p.y * sy, p.z, 1.0);
  o.p = p; o.n = n; o.uv = uv;
  o.id = u32(id + 0.5); o.mirrored = inst;
  return o;
}

fn box(q: vec2f, b: vec2f, r: f32) -> f32 {
  let d = abs(q) - b + vec2f(r);
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}
fn cover(d: f32, aa: f32) -> f32 { return 1.0 - smoothstep(-aa, aa, d); }
fn seam(d: f32, aa: f32) -> f32 {
  return (1.0 - smoothstep(0.003, 0.003 + 2.0 * aa, abs(d))) * min(1.0, 0.006 / aa);
}

// スタジオ照明の環境。r が大きいほどぼける
fn env(d: vec3f, r: f32) -> vec3f {
  let sky = mix(vec3f(0.52, 0.56, 0.62), vec3f(0.15, 0.18, 0.23), smoothstep(0.0, 0.8, d.y));
  let e = 0.03 + r * 0.5;
  var c = mix(vec3f(0.17, 0.17, 0.18), sky, smoothstep(-e, e, d.y));
  let q = d.xz / max(d.y, 0.08);
  let w = 0.06 + r * 0.9;
  let strip = (1.0 - smoothstep(1.9 - w, 1.9 + w, abs(q.x)))
            * (1.0 - smoothstep(0.3 - w, 0.3 + w, abs(abs(q.y) - 0.8)));
  c += vec3f(3.8, 3.7, 3.5) * strip * smoothstep(0.08, 0.3, d.y) / (1.0 + 2.0 * r);
  let az = d.xz / max(length(d.xz), 0.001);
  let side = max(dot(az, vec2f(0.8, 0.6)), dot(az, vec2f(-0.75, -0.66)));
  let panel = smoothstep(0.9 - w, 0.9 + w, side)
            * smoothstep(0.08 - w, 0.08 + w, d.y) * (1.0 - smoothstep(0.42 - w, 0.42 + w, d.y));
  return c + vec3f(1.3, 1.4, 1.55) * panel;
}
fn tone(c: vec3f) -> vec3f { return pow(vec3f(1.0) - exp(-1.5 * c), vec3f(1.0 / 2.2)); }

@fragment fn fsCar(i: VOut, @builtin(front_facing) ff: bool) -> @location(0) vec4f {
  let p = i.p;
  let aa = length(fwidth(p)) * 0.6 + 0.0003;
  let az = abs(p.z);
  let mirrored = i.mirrored == 1u;
  let eye = select(u.eye.xyz, u.eye.xyz * vec3f(1.0, -1.0, 1.0), mirrored);
  let v = normalize(eye - p);
  var n = normalize(i.n);
  if (dot(n, v) < 0.0) { n = -n; }

  let paint = vec3f(0.015, 0.13, 0.45);
  var base = paint;
  var metal = 0.5;
  var rough = 0.4;
  var coat = 1.0;
  var glow = vec3f(0.0);
  var alpha = 1.0;
  let axle = select(-1.33, 1.37, p.x > 0.0);
  let wr = vec2f(p.x - axle, p.y - 0.335);

  switch (i.id) {
    case 0u: { // 車体下部
      if (length(wr) < 0.396 && az > 0.5) { discard; }
      var s = 0.0;     // パネルの継ぎ目
      var black = 0.0; // 樹脂・開口部
      if (az > 0.6 && n.y < 0.65 && p.y > 0.285 && p.y < 0.94) {
        let back = -0.86 - 0.2 * smoothstep(0.45, 0.85, p.y);
        s = max(seam(p.x - 0.84, aa), max(seam(p.x + 0.25, aa), seam(p.x - back, aa)));
        if (p.x > -0.86 && p.x < 0.84) { s = max(s, seam(p.y - 0.292, aa)); }
        if (p.z > 0.0) { s = max(s, seam(length(p.xy - vec2f(-1.47, 0.84)) - 0.06, aa)); }
      }
      if (n.y > 0.55 && p.y > 0.6) {
        s = max(s, seam(box(vec2f(p.x - 1.5, p.z), vec2f(0.55, 0.68), 0.12), aa));
        s = max(s, seam(box(vec2f(p.x + 2.0, p.z), vec2f(0.38, 0.6), 0.05), aa));
      }
      black = cover(p.y - 0.262, aa);
      // 客室の内側になる上面は内装色
      let h = (p.y - 0.8) / 0.63;
      let xf = 1.16 - 0.88 * h;
      let xr = -1.95 + 1.1 * h;
      let e = vec2f((p.x - (xf + xr) * 0.5) / ((xf - xr) * 0.5), p.z / (0.8 - 0.2 * h));
      if (n.y > 0.4 && p.y > 0.8 && dot(e * e, e * e) < 1.0) { black = 1.0; }

      if (p.x > 1.5) {
        let upper = box(vec2f(p.z, p.y - 0.575), vec2f(0.35, 0.052), 0.035);
        let lower = box(vec2f(p.z, p.y - 0.345), vec2f(0.46 - 0.5 * (p.y - 0.345), 0.062), 0.03);
        let vent = box(vec2f(az - 0.69, p.y - 0.39), vec2f(0.055, 0.07), 0.025);
        let g = min(upper, min(lower, vent));
        let bars = smoothstep(0.25, 0.4, abs(fract(p.y * 42.0) - 0.5));
        let m = cover(g, aa);
        black = max(black, m);
        base = mix(base, vec3f(0.006 + 0.05 * bars), m);
        let rim = cover(abs(upper) - 0.005, aa);
        black *= 1.0 - rim;
        base = mix(base, vec3f(0.75), rim);
        metal = mix(metal, 1.0, rim);
        // ヘッドライト
        let q = vec2f(az - 0.62, p.y - 0.605 - 0.18 * (az - 0.62));
        let lamp = cover(box(q, vec2f(0.19, 0.046), 0.026), aa);
        let l = length(vec2f(abs(q.x + 0.01) - 0.06, q.y - 0.007));
        let ring = cover(abs(l - 0.03) - 0.004, aa);
        let drl = cover(box(q + vec2f(0.0, 0.033), vec2f(0.17, 0.006), 0.005), aa);
        base = mix(base, mix(vec3f(0.025), vec3f(0.7), ring), lamp);
        metal = mix(metal, ring, lamp);
        black *= 1.0 - lamp;
        glow += lamp * (vec3f(2.2, 2.4, 2.7) * cover(l - 0.021, aa) + vec3f(2.8, 3.0, 3.3) * drl);
        s *= 1.0 - lamp;
      }
      if (p.x < -1.5) {
        // テールライトと下部ディフューザー
        if (n.x < -0.5) { s = max(s, seam(box(vec2f(p.z, p.y - 0.82), vec2f(0.6, 0.3), 0.05), aa)); }
        black = max(black, cover(p.y - 0.4, aa));
        let q = vec2f(p.z, p.y - 0.8);
        let lamp = cover(box(q, vec2f(0.81, 0.02 + 0.03 * smoothstep(0.4, 0.58, az)), 0.016), aa);
        let core = cover(abs(q.y) - 0.006, aa)
                 + cover(abs(abs(q.y) - 0.03) - 0.005, aa) * smoothstep(0.55, 0.57, az);
        base = mix(base, vec3f(0.22, 0.004, 0.006), lamp);
        metal *= 1.0 - lamp;
        glow += lamp * (vec3f(0.28, 0.004, 0.005) + core * vec3f(2.2, 0.06, 0.04));
        black *= 1.0 - lamp;
        s *= 1.0 - lamp;
      }
      base = mix(base, min(base, vec3f(0.014)), black);
      metal *= 1.0 - black;
      coat = 1.0 - 0.85 * black;
      base *= 1.0 - 0.92 * s;
      coat *= 1.0 - 0.9 * s;
    }
    case 1u: { // キャビンと窓
      let inner = ff == mirrored;
      let h = (p.y - 0.8) / 0.63;
      let a = i.uv.x;
      let b = abs(i.uv.y);
      let front = min((a - b - 0.07) * 0.6, min((0.86 - h) * 0.6, p.y - 0.965));
      let rear = min((-a - b - 0.07) * 0.6, min((0.86 - h) * 0.6, p.y - 1.04));
      let belt = 0.945 + 0.035 * (1.0 - smoothstep(-1.3, -0.3, p.x));
      let side = min(min(b - a - 0.07, b + a - 0.28) * 0.7, min((0.8 - h) * 0.6, p.y - belt));
      let posts = min(abs(p.x + 0.25) - 0.035, abs(p.x + 1.0) - 0.012);
      let ends = max(front, rear);
      let glass = cover(-max(ends, min(side, posts)), aa);
      let edge = cover(-max(ends, side) - 0.02, aa);
      if (inner) { base = vec3f(0.035); metal = 0.0; coat = 0.0; rough = 0.9; }
      base = mix(base, vec3f(0.008), edge);
      metal *= 1.0 - edge;
      base = mix(base, vec3f(0.006, 0.012, 0.014), glass);
      alpha = mix(1.0, select(0.55, 0.2, inner), glass);
      if (inner) { coat = 0.3 * glass; }
    }
    case 2u: { base = vec3f(0.01); metal = 0.0; rough = 0.8; coat = 0.0; }
    case 3u: { // タイヤ
      base = vec3f(0.018); metal = 0.0; rough = 0.7; coat = 0.0;
      let r = length(wr);
      if (r > 0.327) {
        let groove = 1.0 - smoothstep(0.06, 0.12, abs(fract((az - 0.77) * 21.0) - 0.5));
        let lug = 1.0 - smoothstep(0.05, 0.1, abs(fract(atan2(wr.y, wr.x) * 11.0 + az * 8.0) - 0.5));
        base *= 1.0 - 0.75 * max(groove, lug * 0.7);
      } else {
        base *= 1.0 + 0.9 * (seam(r - 0.245, aa) + seam(r - 0.3, aa));
      }
    }
    case 4u: { base = vec3f(0.62, 0.64, 0.67); metal = 1.0; rough = 0.2; coat = 0.3; }
    case 5u: { base = vec3f(0.1, 0.085, 0.075); metal = 0.0; rough = 0.8; coat = 0.0; }
    case 6u: {
      base = vec3f(0.3) * (0.85 + 0.15 * sin(length(wr) * 900.0 * min(1.0, 0.001 / aa)));
      metal = 1.0; rough = 0.35; coat = 0.0;
    }
    case 7u: { base = vec3f(0.55, 0.02, 0.015); metal = 0.0; coat = 0.7; }
    case 9u: { base = vec3f(0.65); metal = 0.0; coat = 0.4; }
    case 10u: { base = vec3f(0.8); metal = 1.0; rough = 0.03; coat = 0.0; }
    default: {} // 8: 塗装部品
  }

  let nv = clamp(dot(n, v), 0.0, 1.0);
  let fres = pow(1.0 - nv, 5.0);
  let r = reflect(-v, n);
  let ao = mix(0.4, 1.0, smoothstep(0.05, 0.55, p.y));
  let sun = max(dot(n, normalize(vec3f(0.55, 0.75, 0.4))), 0.0);
  let light = vec3f(mix(0.25, 0.9, n.y * 0.5 + 0.5) + 1.1 * sun);
  let f0 = mix(vec3f(0.03), base, metal);
  var c = base * (1.0 - metal) * light * ao;
  c += env(r, rough) * (f0 + (vec3f(1.0) - f0) * fres * (1.0 - rough) * 0.6) * ao;
  let gloss = (0.045 + 0.85 * fres) * coat;
  c += env(r, 0.0) * gloss * mix(0.6, 1.0, ao) + glow;
  alpha = clamp(alpha + gloss * (1.0 - alpha), 0.0, 1.0);
  var result = vec4f(tone(c), alpha);
  if (mirrored) { result *= 1.0 - smoothstep(0.0, 1.0, p.y); }
  return result;
}

/* 床・接地影 */
@vertex fn vsFloor(@builtin(vertex_index) k: u32) -> VOut {
  var corner = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                               vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let q = corner[k] * 9.0;
  var o: VOut;
  o.p = vec3f(q.x, 0.0, q.y);
  o.pos = u.vp * vec4f(o.p, 1.0);
  o.n = vec3f(0.0, 1.0, 0.0);
  return o;
}
@fragment fn fsFloor(i: VOut) -> @location(0) vec4f {
  let q = i.p.xz;
  let dist = length(q);
  let body = 1.0 - smoothstep(-0.4, 0.5, box(q, vec2f(2.15, 0.84), 0.4));
  let axle = select(-1.33, 1.37, q.x > 0.0);
  let tire = 1.0 - smoothstep(-0.05, 0.13, box(vec2f(q.x - axle, abs(q.y) - 0.77), vec2f(0.1, 0.1), 0.04));
  let lit = (1.0 - 0.72 * body) * (1.0 - 0.8 * tire);
  let c = mix(vec3f(0.82, 0.84, 0.86), vec3f(0.62, 0.66, 0.70), smoothstep(0.5, 7.0, dist)) * lit;
  let v = normalize(u.eye.xyz - i.p);
  let a = (1.0 - smoothstep(3.5, 8.5, dist)) * mix(0.93, 0.74, pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0));
  return vec4f(c * a, a);
}`;

/* ---------- 形状生成 ---------- */
const PI = Math.PI;
const MAT = { body: 0, cabin: 1, black: 2, tire: 3, rim: 4, seat: 5, disc: 6, caliper: 7, paint: 8, plate: 9, mirror: 10 };
const WHEEL_R = 0.335, WHEEL_Z = 0.77, ARCH_R = 0.397, AXLES = [1.37, -1.33];
const verts = [], indices = [];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (x, w) => Math.exp(-((x / w) ** 2));

// 角丸四角形 (超楕円) 上の点
function sq(angle, power) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const n = (Math.abs(c) ** power + Math.abs(s) ** power) ** (1 / power);
  return [c / n, s / n];
}

// 制御点を滑らかに結ぶ曲線
function curve(k) {
  const slope = i => {
    const a = k[Math.max(0, i - 1)], b = k[Math.min(k.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  return x => {
    let i = 0;
    while (i < k.length - 2 && x > k[i + 1][0]) i++;
    const d = k[i + 1][0] - k[i][0];
    const t = Math.min(1, Math.max(0, (x - k[i][0]) / d)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * d * slope(i)
      + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * d * slope(i + 1);
  };
}

// 格子状の曲面を追加。法線は面から平均し、外向きに揃える
function grid(nu, nv, fn, mat, wrapU = false, wrapV = false) {
  const rows = wrapU ? nu : nu + 1, cols = wrapV ? nv : nv + 1;
  const pts = [], tris = [], start = verts.length / 9;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) pts.push(fn(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const i1 = (i + 1) % rows, j1 = (j + 1) % cols;
    const a = i * cols + j, b = i1 * cols + j, c = i1 * cols + j1, d = i * cols + j1;
    tris.push([a, b, c], [a, c, d]);
  }
  const normals = pts.map(() => [0, 0, 0]), center = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) center[k] += p[k] / pts.length;
  for (const t of tris) {
    const [a, b, c] = t.map(k => pts[k]);
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const k of t) for (let m = 0; m < 3; m++) normals[k][m] += n[m];
  }
  let facing = 0;
  pts.forEach((p, i) => { for (let k = 0; k < 3; k++) facing += normals[i][k] * (p[k] - center[k]); });
  const sign = facing < 0 ? -1 : 1;
  pts.forEach((p, i) => {
    const n = normals[i], l = sign * (Math.hypot(...n) || 1);
    verts.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3] || 0, p[4] || 0, mat);
  });
  for (const [a, b, c] of tris) {
    if (sign > 0) indices.push(start + a, start + b, start + c);
    else indices.push(start + a, start + c, start + b);
  }
}

// 角丸の箱 / 楕円体
function blob(c, h, mat, power = 5, transform = p => p) {
  grid(20, 12, (u, v) => {
    const [a, b] = sq(u * 2 * PI, power), [r, t] = sq((v - 0.5) * PI, power);
    return transform([c[0] + h[0] * r * a, c[1] + h[1] * t, c[2] + h[2] * r * b]);
  }, mat, true);
}

/* ---------- 車体 ---------- */
const HALF_LEN = 2.25, HALF_WIDTH = 0.9;
const topLine = curve([[-2.25, 0.97], [-1.9, 1.0], [-1.4, 0.995], [-0.5, 0.95], [0.4, 0.94],
  [0.95, 0.95], [1.5, 0.89], [2.0, 0.8], [2.25, 0.74]]);
const bottomLine = curve([[-2.25, 0.26], [-1.6, 0.2], [0, 0.2], [1.7, 0.2], [2.25, 0.22]]);

// xn: 正規化した前後位置, k: 端部の絞り, th: 断面の角度
function bodyPoint(xn, k, th) {
  const x = xn * HALF_LEN, top = topLine(x), bottom = bottomLine(x);
  const [c, s] = sq(th, 7);
  let y = (top + bottom) / 2 + (top - bottom) / 2 * k ** 0.45 * s;
  let z = c * HALF_WIDTH * k * (1 - 0.07 * ((y - 0.62) / 0.4) ** 2);
  let relief = 0.014 * gauss(y - 0.755 + 0.025 * x, 0.04)
    - 0.02 * gauss(y - 0.45, 0.1) * smooth(1.0, 0.5, Math.abs(x));
  for (const ax of AXLES) relief += 0.035 * gauss(Math.hypot(x - ax, y - WHEEL_R) - 0.42, 0.17);
  z += Math.sign(c) * smooth(0.55, 0.95, Math.abs(c)) * k * k * relief;
  y += 0.013 * gauss(Math.abs(z) - 0.48, 0.07) * smooth(0.9, 1.3, x) * Math.max(0, s) ** 4 * k;
  return [x, y, z];
}

// 側面の (x, y) における車体の半幅
function sideZ(x, y) {
  const xn = x / HALF_LEN, k = Math.max(0, 1 - Math.abs(xn) ** 5) ** 0.2;
  let lo = -PI / 2, hi = PI / 2;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bodyPoint(xn, k, mid)[1] < y) lo = mid; else hi = mid;
  }
  return bodyPoint(xn, k, (lo + hi) / 2)[2];
}

function buildBody() {
  grid(160, 144, (u, v) => {
    const [x, k] = sq(u * PI, 5);
    return bodyPoint(x, Math.max(0, k), v * 2 * PI);
  }, MAT.body, false, true);

  for (const s of [-1, 1]) {
    for (const ax of AXLES) {
      const angle = u => -0.21 + u * (PI + 0.42);
      // ホイールハウス内側とアーチの縁
      grid(40, 2, (u, v) => {
        const a = angle(u), r = v === 0 ? 0 : ARCH_R;
        const x = ax + Math.cos(a) * r, y = WHEEL_R + Math.sin(a) * r;
        return [x, y, s * (v === 1 ? sideZ(x, y) - 0.004 : 0.5)];
      }, MAT.black);
      grid(56, 8, (u, v) => {
        const a = angle(u), b = v * 2 * PI, r = ARCH_R + 0.012 * Math.cos(b);
        const x = ax + Math.cos(a) * r, y = WHEEL_R + Math.sin(a) * r;
        return [x, y, s * (sideZ(x, y) + 0.01 * Math.sin(b))];
      }, MAT.paint, false, true);
    }
    // ドアハンドル・ミラー・排気口
    for (const x of [-0.12, -0.9]) blob([x, 0.81, s * (sideZ(x, 0.81) + 0.01)], [0.085, 0.014, 0.016], MAT.paint, 3);
    blob([0.62, 0.945, s * 0.81], [0.035, 0.018, 0.09], MAT.black, 3);
    blob([0.62, 1.005, s * 0.93], [0.07, 0.065, 0.1], MAT.paint, 3);
    blob([0.553, 1.005, s * 0.93], [0.008, 0.045, 0.078], MAT.mirror, 4);
    blob([-2.14, 0.325, s * 0.53], [0.09, 0.03, 0.065], MAT.rim, 4);
    blob([-2.227, 0.325, s * 0.53], [0.006, 0.02, 0.053], MAT.black, 4);
  }
  blob([2.248, 0.46, 0], [0.012, 0.045, 0.165], MAT.plate, 9);
  blob([-2.248, 0.58, 0], [0.012, 0.055, 0.165], MAT.plate, 9);
  blob([-0.62, 1.435, 0], [0.08, 0.03, 0.016], MAT.paint, 2.5);
}

function buildInterior() {
  const lean = p => [p[0] - (p[1] - 0.9) * 0.25, p[1], p[2]];
  for (const z of [-0.36, 0.36]) {
    blob([-0.22, 0.94, z], [0.07, 0.23, 0.22], MAT.seat, 4, lean);
    blob([-0.22, 1.235, z], [0.045, 0.065, 0.12], MAT.seat, 3, lean);
    blob([-1.0, 1.14, z], [0.045, 0.05, 0.11], MAT.seat, 3, lean);
  }
  blob([-1.0, 0.92, 0], [0.08, 0.17, 0.57], MAT.seat, 5, lean);
  blob([0.57, 0.94, 0], [0.17, 0.055, 0.54], MAT.black, 4);
  grid(32, 8, (u, v) => { // ステアリング
    const a = u * 2 * PI, b = v * 2 * PI, r = 0.165 + 0.014 * Math.cos(b);
    const y = Math.sin(a) * r;
    return [0.31 + y * 0.4 + 0.014 * Math.sin(b), 0.98 + y * 0.9, 0.36 + Math.cos(a) * r];
  }, MAT.black, true, true);
}

function buildWheel(ax, s) {
  const place = (x, y, o) => [ax + x, WHEEL_R + y, s * (WHEEL_Z + o)];
  const lathe = (profile, mat) => grid(72, profile.length - 1, (u, v) => {
    const [r, o] = profile[Math.round(v * (profile.length - 1))], a = u * 2 * PI;
    return place(Math.cos(a) * r, Math.sin(a) * r, o);
  }, mat, true);
  const polar = (a, twist = 0) => ([l, w, o]) => {
    const t = a + twist * l;
    return place(Math.cos(t) * l - Math.sin(t) * w, Math.sin(t) * l + Math.cos(t) * w, o);
  };

  lathe([[0.215, -0.095], [0.235, -0.104], [0.285, -0.105], [0.318, -0.098], [0.332, -0.08], [0.335, -0.055],
    [0.335, 0.055], [0.332, 0.08], [0.318, 0.098], [0.285, 0.105], [0.235, 0.104], [0.215, 0.095]], MAT.tire);
  lathe([[0.224, 0.099], [0.217, 0.106], [0.207, 0.1], [0.199, 0.075], [0.19, -0.09]], MAT.rim);
  lathe([[0, -0.06], [0.192, -0.06]], MAT.black);
  lathe([[0, 0.02], [0.155, 0.02], [0.155, 0]], MAT.disc);
  lathe([[0, 0.085], [0.028, 0.085], [0.052, 0.074], [0.06, 0.035]], MAT.rim);
  blob([0.132, 0, 0.03], [0.033, 0.062, 0.025], MAT.caliper, 4, polar(2.6));

  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + i * 2 * PI / 5;
    for (const side of [-1, 1]) {
      const turn = polar(a + side * 0.1, side * 0.65);
      blob([0.123, 0, 0], [0.086, 0.0125, 0.014], MAT.rim, 5,
        ([l, w, o]) => turn([l, w * (1.25 - l * 1.5), o + 0.062 + 0.026 * (l / 0.2) ** 2]));
    }
    blob([0.037, 0, 0.083], [0.006, 0.006, 0.007], MAT.disc, 3, polar(a + PI / 5));
  }
}

function buildCabin() {
  grid(144, 44, (u, v) => {
    const [r, h] = sq(v * PI / 2, 5.7), [a, b] = sq(u * 2 * PI, 4);
    const front = 1.16 - 0.88 * h, rear = -1.95 + 1.1 * h;
    return [(front + rear) / 2 + (front - rear) / 2 * r * a, 0.8 + 0.63 * h, (0.8 - 0.2 * h) * r * b, a, b];
  }, MAT.cabin, true);
}

/* ---------- カメラ ---------- */
const TARGET_Y = 0.66, TAN_Y = Math.tan(15 * PI / 180), START_PITCH = 0.22;
const camera = { yaw: 0.68, pitch: START_PITCH, zoom: 1, fit: 10 };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// 車の外形の代表点 (左右対称)
const OUTLINE = [[2.25, 0.5, 0.5], [2.1, 0.2, 0.72], [1.75, 0.85, 0.85], [1.75, 0, 0.9], [0.62, 1.07, 1.03],
  [0.2, 1.43, 0.5], [-0.8, 1.43, 0.5], [-1.75, 0, 0.9], [-1.75, 1, 0.85], [-2.1, 0.25, 0.72], [-2.27, 0.9, 0.5]];

function basis(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { right: [sy, 0, -cy], up: [-sp * cy, cp, -sp * sy], back: [cp * cy, sp, cp * sy] };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// 一周どの向きでも収まる距離を求める
function fitDistance(aspect) {
  let d = 0;
  for (let i = 0; i < 48; i++) {
    const b = basis(i * PI / 24, START_PITCH);
    for (const [x, y, z] of OUTLINE) for (const s of [-1, 1]) {
      const p = [x, y - TARGET_Y, z * s];
      d = Math.max(d, dot(p, b.back) + Math.max(
        Math.abs(dot(p, b.right)) / (TAN_Y * aspect), Math.abs(dot(p, b.up)) / TAN_Y) / 0.94);
    }
  }
  return d;
}

function cameraData(aspect) {
  const { right, up, back } = basis(camera.yaw, camera.pitch);
  const dist = Math.max(3.2, camera.fit * camera.zoom);
  const eye = [back[0] * dist, TARGET_Y + back[1] * dist, back[2] * dist];
  const near = Math.max(0.1, dist - 4), far = dist + 16, A = far / (far - near);
  const scale = (v, k) => v.map(x => x * k);
  const row = (v, offset = 0) => [...v, -dot(v, eye) + offset];
  const forward = scale(back, -1);
  const rows = [row(scale(right, 1 / (TAN_Y * aspect))), row(scale(up, 1 / TAN_Y)),
    row(scale(forward, A), -near * A), row(forward)];
  const out = new Float32Array(20); // mat4x4f (列優先) + vec4f
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = rows[r][c];
  out.set([...eye, 1], 16);
  return out;
}

/* ---------- 初期化と描画 ---------- */
function showMessage(text) {
  let box = document.getElementById('gpu-message');
  if (!box) {
    box = document.createElement('div');
    box.id = 'gpu-message';
    box.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;padding:24px;box-sizing:border-box;' +
      'background:#20262d;color:#fff;font:16px/1.8 sans-serif;text-align:center;white-space:pre-wrap;z-index:1';
    document.body.append(box);
  }
  box.textContent = text;
}

async function main() {
  const canvas = document.getElementById('gpu');
  if (!navigator.gpu) {
    showMessage('このブラウザーは WebGPU に対応していないか、無効になっています。\n' +
      'WebGPU 対応の最新ブラウザーで、HTTPS または localhost から開いてください。');
    return;
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    showMessage('利用できる WebGPU アダプターが見つかりません。\nGPU ドライバーとハードウェアアクセラレーションの設定を確認してください。');
    return;
  }
  const device = await adapter.requestDevice();
  device.addEventListener('uncapturederror', e => {
    console.error(e.error);
    showMessage('WebGPU エラーが発生しました。\n' + e.error.message);
  });
  device.lost.then(info => {
    if (info.reason !== 'destroyed') showMessage('GPU との接続が失われました。ページを再読み込みしてください。');
  });

  const context = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });

  buildBody();
  buildInterior();
  for (const ax of AXLES) for (const s of [-1, 1]) buildWheel(ax, s);
  const solidCount = indices.length;
  buildCabin(); // 半透明の窓を含むため最後に描く
  const cabinCount = indices.length - solidCount;

  const upload = (data, usage) => {
    const buffer = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(buffer, 0, data);
    return buffer;
  };
  const vertexBuffer = upload(new Float32Array(verts), GPUBufferUsage.VERTEX);
  const indexBuffer = upload(new Uint32Array(indices), GPUBufferUsage.INDEX);
  const uniformBuffer = upload(new Float32Array(20), GPUBufferUsage.UNIFORM);

  const bindLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }],
  });
  const bindGroup = device.createBindGroup({
    layout: bindLayout, entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });
  const module = device.createShaderModule({ code: WGSL });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bindLayout] });
  const premultiplied = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' };
  const carBuffers = [{
    arrayStride: 36,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x2' },
      { shaderLocation: 3, offset: 32, format: 'float32' },
    ],
  }];
  const pipeline = (name, cullMode, buffers) => device.createRenderPipelineAsync({
    layout,
    vertex: { module, entryPoint: 'vs' + name, buffers },
    fragment: {
      module, entryPoint: 'fs' + name,
      targets: [{ format, blend: { color: premultiplied, alpha: premultiplied } }],
    },
    primitive: { topology: 'triangle-list', cullMode },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
    multisample: { count: 4 },
  });
  const [solid, cabinBack, cabinFront, floor] = await Promise.all([
    pipeline('Car', 'none', carBuffers), pipeline('Car', 'front', carBuffers),
    pipeline('Car', 'back', carBuffers), pipeline('Floor', 'none', []),
  ]);

  let colorTexture, depthTexture, pending = false;

  function render() {
    pending = false;
    if (!colorTexture) return;
    device.queue.writeBuffer(uniformBuffer, 0, cameraData(canvas.width / canvas.height));
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorTexture.createView(), resolveTarget: context.getCurrentTexture().createView(),
        clearValue: { r: 0.62, g: 0.66, b: 0.70, a: 1 }, loadOp: 'clear', storeOp: 'discard',
      }],
      depthStencilAttachment: {
        view: depthTexture.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard',
      },
    });
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, vertexBuffer);
    pass.setIndexBuffer(indexBuffer, 'uint32');
    const draw = (p, count, first, instance) => {
      pass.setPipeline(p);
      pass.drawIndexed(count, 1, first, 0, instance);
    };
    draw(solid, solidCount, 0, 1);               // 床への映り込み
    draw(cabinBack, cabinCount, solidCount, 1);  // 反転で表裏が入れ替わる
    pass.setPipeline(floor);
    pass.draw(6);
    draw(solid, solidCount, 0, 0);
    draw(cabinBack, cabinCount, solidCount, 0);  // 奥の窓 → 手前の窓
    draw(cabinFront, cabinCount, solidCount, 0);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  // 変化があったときだけ、1フレームに1回描画する
  function requestRender() {
    if (!pending) { pending = true; requestAnimationFrame(render); }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const limit = device.limits.maxTextureDimension2D;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4e6 / (w * h)), limit / w, limit / h);
    const width = Math.max(1, Math.floor(w * ratio)), height = Math.max(1, Math.floor(h * ratio));
    if (!colorTexture || canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      colorTexture?.destroy();
      depthTexture?.destroy();
      const texture = f => device.createTexture({
        size: [width, height], sampleCount: 4, format: f, usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      colorTexture = texture(format);
      depthTexture = texture('depth24plus');
      camera.fit = fitDistance(width / height);
    }
    requestRender();
  }

  /* 操作: ドラッグで回転、ホイール / ピンチでズーム */
  const pointers = new Map();
  const zoomBy = k => { camera.zoom = clamp(camera.zoom * k, 0.4, 1.8); requestRender(); };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? spread() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) {
      camera.yaw += (e.clientX - last[0]) * 0.006;
      camera.pitch = clamp(camera.pitch + (e.clientY - last[1]) * 0.005, 0.03, 1.4);
      requestRender();
    } else if (pointers.size === 2) {
      zoomBy(before / Math.max(1, spread()));
    }
  });
  const release = e => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.style.cursor = 'grab';
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, release);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    zoomBy(Math.exp(clamp(e.deltaY * unit, -240, 240) * 0.001));
  }, { passive: false });

  document.documentElement.style.height = '100%';
  document.body.style.cssText += ';margin:0;height:100%;overflow:hidden';
  canvas.style.cssText += ';display:block;width:100vw;height:100vh;touch-action:none;cursor:grab';
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  resize();
}

main().catch(error => {
  console.error(error);
  showMessage('WebGPU の初期化に失敗しました。\n' + error.message);
});
