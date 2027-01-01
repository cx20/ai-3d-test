'use strict';
// 生の WebGL 2 による乗用車ビューア。座標系: +X=車の前方, +Y=上, ±Z=左右, 単位はメートル。

const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
if (!gl) throw new Error('WebGL 2 を利用できません');

/* ---------- 数値ユーティリティ ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// [x, 値...] の表を滑らかに補間する関数を返す
function curve(keys) {
  const last = keys.length - 1;
  const slope = (i, k) => {
    const a = keys[Math.max(i - 1, 0)], b = keys[Math.min(i + 1, last)];
    return (b[k] - a[k]) / (b[0] - a[0]);
  };
  return x => {
    x = clamp(x, keys[0][0], keys[last][0]);
    let i = 0;
    while (i < last - 1 && x > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = (x - a[0]) / h;
    const t2 = t * t, t3 = t2 * t;
    return a.slice(1).map((_, j) => {
      const k = j + 1;
      return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * slope(i, k)
        + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * slope(i + 1, k);
    });
  };
}

// 左右対称な断面 [z, y] の一様Bスプライン
function section(c, v) {
  const n = c.length - 1, i = Math.min(Math.floor(v), n - 1), t = v - i;
  const at = k => k < 0 ? [-c[-k][0], c[-k][1]] : k > n ? [-c[2 * n - k][0], c[2 * n - k][1]] : c[k];
  const w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3];
  return [0, 1].map(k => w.reduce((s, q, j) => s + q * at(i - 1 + j)[k], 0) / 6);
}

/* ---------- メッシュ生成 ---------- */
const MAT = { body: 0, cabin: 1, tire: 2, rim: 3, black: 4, disc: 5, caliper: 6, part: 7, well: 8 };
const vertices = [], indices = [];

// fn(u,v) => [x,y,z, 補助値a,b,c] の格子面。同一点の法線を統合し、継ぎ目も滑らかにする
function grid(nu, nv, mat, fn) {
  const base = vertices.length / 10, P = [], tris = [], welded = new Map();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv));
  const normals = P.map(p => {
    const key = p.slice(0, 3).map(x => Math.round(x * 1e4)).join();
    if (!welded.has(key)) welded.set(key, [0, 0, 0]);
    return welded.get(key);
  });
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    tris.push([a, b, a + 1], [b, b + 1, a + 1]);
  }
  const center = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
  let volume = 0;
  for (const [a, b, c] of tris) {
    const A = P[a], e = [0, 1, 2].map(k => P[b][k] - A[k]), f = [0, 1, 2].map(k => P[c][k] - A[k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const q of [a, b, c]) for (let k = 0; k < 3; k++) normals[q][k] += n[k];
    volume += n.reduce((s, x, k) => s + x * (A[k] - center[k]), 0);
    indices.push(base + a, base + b, base + c);
  }
  const sign = volume < 0 ? -1 : 1;
  P.forEach((p, i) => {
    const n = normals[i], l = sign / (Math.hypot(...n) || 1);
    vertices.push(p[0], p[1], p[2], n[0] * l, n[1] * l, n[2] * l, p[3] || 0, p[4] || 0, p[5] || 0, mat);
  });
}

function ellipsoid([x, y, z], [a, b, c], mat, rearCut = -1) {
  grid(14, 24, mat, (u, v) => {
    const t = u * Math.PI, f = v * 2 * Math.PI, s = Math.sin(t) ** 0.8;
    return [x + a * Math.max(rearCut, s * spow(Math.cos(f), 0.8)),
      y + b * s * spow(Math.sin(f), 0.8), z + c * Math.cos(t)];
  });
}

// 車体: [x, 半幅, 底, 肩, 中央上面]
const bodyProfile = curve([
  [-2.22, .80, .34, .80, .90], [-1.90, .86, .26, .86, .97], [-1.36, .915, .20, .88, .98],
  [-0.70, .90, .18, .86, .97], [0, .895, .18, .85, .96], [0.70, .90, .18, .84, .95],
  [1.38, .915, .19, .81, .885], [1.80, .875, .20, .75, .815], [2.05, .83, .21, .70, .755],
  [2.25, .79, .24, .65, .70]
]);
const roofProfile = curve([
  [-2.0, .88], [-1.7, 1.03], [-1.2, 1.27], [-0.7, 1.405], [-0.2, 1.43], [0.25, 1.36], [0.95, .93], [1.15, .84]
]);

function buildBody() {
  const cap = .13;
  grid(170, 88, MAT.body, (u, v) => {
    let x, scale = 1;
    const e = u < cap ? 1 - u / cap : u > 1 - cap ? (u - 1 + cap) / cap : 0;
    if (e > 0) {
      const a = e * Math.PI / 2, p = Math.sin(a) ** .667;
      scale = Math.max(Math.cos(a), 0) ** .667;
      x = u < .5 ? -2.06 - .16 * p : 2.08 + .17 * p;
    } else x = lerp(-2.06, 2.08, (u - cap) / (1 - 2 * cap));
    const [w, b, s, t] = bodyProfile(x), q = (v * 2 - 1) * 9;
    let [z, y] = section([
      [0, b], [.55 * w, b], [.90 * w, b + .01], [.975 * w, b + .12], [.97 * w, lerp(b, s, .45)],
      [w, lerp(b, s, .8)], [.975 * w, s], [.86 * w, lerp(s, t, .5)], [.5 * w, t - .01], [0, t]
    ], Math.abs(q));
    const mid = (b + t) / 2, ramp = smooth(1.2, 2.2, Math.abs(x));
    y = mid + (y - mid) * scale;
    z *= scale * (q < 0 ? -1 : 1);
    const bend = (z / .8) ** 2 * ramp;
    const px = x > 0 ? x - .26 * bend - .25 * Math.max(0, y - .5) * ramp
      : x + .16 * bend + .12 * (.8 - y) * ramp;
    return [px, y, z, x, Math.abs(q), 0];
  });
}

function buildCabin() {
  const side = y => .79 - (y - .84) * .38;
  grid(96, 80, MAT.cabin, (u, v) => {
    const x = lerp(-2, 1.15, u), h = roofProfile(x)[0], ye = h - .10, ze = side(ye);
    const s = v * 2 - 1, q = lerp(6, 1, Math.abs(s));
    let [z, y] = section([
      [.80, .76], [.79, .84], [side((.84 + ye) / 2), (.84 + ye) / 2], [ze, ye],
      [ze - .07, h - .03], [ze * .5, h - .005], [0, h]
    ], q);
    z *= (s < 0 ? -1 : 1) * (1 - .12 * smooth(-.4, -1.9, x));
    const bend = (z / .75) ** 2;
    return [x - .22 * bend * smooth(-.1, .8, x) + .14 * bend * smooth(-.6, -1.6, x), y, z, x, q, h - y];
  });
}

function buildWheel(cx, side) {
  const R = .34, cz = .775, TAU = Math.PI * 2;
  const put = (r, a, z, off = 0) => [
    cx + r * Math.cos(a) - off * Math.sin(a), R + r * Math.sin(a) + off * Math.cos(a), side * (cz + z), r, z, a];
  const lathe = (mat, prof) => grid(56, prof.length - 1, mat, (u, v) => {
    const [r, z] = prof[Math.round(v * (prof.length - 1))];
    return put(r, u * TAU, z);
  });

  const half = [[.222, .092], [.240, .104], [.280, .111], [.315, .107], [.332, .094], [.339, .075], [.34, .04]];
  lathe(MAT.tire, [...half, ...half.map(([r, z]) => [r, -z]).reverse()]);
  lathe(MAT.rim, [[.234, .096], [.229, .101], [.219, .100], [.212, .090], [.206, .06], [.2, -.09]]);
  lathe(MAT.rim, [[0, .088], [.03, .087], [.045, .081], [.052, .066], [.052, 0]]);
  lathe(MAT.disc, [[.04, .012], [.10, .012], [.155, .012], [.159, .008], [.159, -.01]]);
  lathe(MAT.well, [[0, -.06], [.202, -.06]]);

  for (let k = 0; k < 5; k++) {
    const a = k * TAU / 5 + Math.PI / 2;
    for (const m of [-1, 1]) grid(8, 16, MAT.rim, (t, v) => {
      const f = v * TAU, zc = .07 + .018 * t * t - .01 * Math.sin(Math.PI * t);
      return put(lerp(.035, .214, t), a, zc + .013 * spow(Math.sin(f), .55),
        m * lerp(.014, .043, t) + lerp(.014, .0105, t) * spow(Math.cos(f), .55));
    });
    const b = a + TAU / 10;
    ellipsoid([cx + .034 * Math.cos(b), R + .034 * Math.sin(b), side * (cz + .086)], [.005, .005, .006], MAT.black);
  }
  grid(16, 16, MAT.caliper, (t, v) => {
    const f = v * TAU, e = Math.max(Math.sin(Math.PI * t), 0) ** .2;
    return put(.145 + .032 * e * spow(Math.cos(f), .5), 2.65 + t * .95, .012 + .027 * e * spow(Math.sin(f), .5));
  });

  // ホイールハウスの内張りと奥壁
  const arc = u => lerp(-.35, Math.PI + .35, u);
  grid(32, 1, MAT.well, (u, v) => {
    const x = cx + .395 * Math.cos(arc(u));
    return [x, R + .395 * Math.sin(arc(u)), side * lerp(.5, bodyProfile(x)[0] * .955, v)];
  });
  grid(32, 1, MAT.well, (u, v) => [cx + .395 * v * Math.cos(arc(u)), R + .395 * v * Math.sin(arc(u)), side * .5]);
}

function buildCar() {
  buildBody();
  buildCabin();
  for (const s of [-1, 1]) {
    buildWheel(1.38, s);
    buildWheel(-1.36, s);
    ellipsoid([.68, .99, s * .93], [.09, .062, .105], MAT.part, -.4);
    ellipsoid([.69, .935, s * .82], [.03, .018, .09], MAT.black);
    ellipsoid([-.09, .755, s * .886], [.095, .013, .02], MAT.part);
    ellipsoid([-.86, .765, s * .89], [.095, .013, .02], MAT.part);
  }
  ellipsoid([-.95, 1.35, 0], [.09, .04, .016], MAT.black);
}

/* ---------- シェーダー ---------- */
const COMMON = `#version 300 es
precision highp float;
uniform vec3 uEye, uR, uU, uF;
uniform vec2 uLens; // tan(画角/2) の横・縦
float boxDist(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
float shadow(vec2 p) {
  float s = .82 * (1. - smoothstep(-.42, .50, boxDist(p - vec2(0., .04), vec2(2.15, .84), .35)));
  vec2 q = vec2(p.x > 0. ? p.x - 1.38 : p.x + 1.36, abs(p.y) - .775);
  return max(s, .97 * (1. - smoothstep(-.03, .15, boxDist(q, vec2(.11, .11), .04))));
}
vec3 backdrop(float y) { return mix(vec3(.34, .36, .39), vec3(.10, .115, .14), smoothstep(0., .65, y)); }
vec3 tone(vec3 c) {
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}`;

const CAR_VS = COMMON + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 aAux;
layout(location=3) in float aMat;
uniform float uMirror;
out vec3 vPos, vNor, vAux;
flat out int vMat;
void main() {
  vPos = aPos; vNor = aNor; vAux = aAux; vMat = int(aMat + .5);
  vec3 q = aPos * vec3(1., uMirror, 1.) - uEye;
  float z = dot(q, uF), n = .1, f = 200.;
  gl_Position = vec4(dot(q, uR) / uLens.x, dot(q, uU) / uLens.y, (z * (f + n) - 2. * f * n) / (f - n), z);
}`;

const CAR_FS = COMMON + `
in vec3 vPos, vNor, vAux;
flat in int vMat;
uniform float uMirror;
out vec4 outColor;

const vec3 PAINT = vec3(.56, .016, .022);
vec3 base = PAINT, emission = vec3(0.);
float metal = .5, rough = .42, coat = 1.;

// 距離を画面解像度に合わせて滑らかなマスクへ変換
float mask(float d) { return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }
float seam(float d, float w) { return mask(w - abs(d)); }
void use(float m, vec3 b, float me, float r, float c) {
  base = mix(base, b, m); metal = mix(metal, me, m); rough = mix(rough, r, m); coat = mix(coat, c, m);
}
void gloss(float m) { use(m, vec3(.009, .011, .014), 0., .08, 1.); }
void plastic(float m) { use(m, vec3(.014), 0., .55, 0.); }

// スタジオの照明板・背景・床を方向から計算する環境光
vec3 env(vec3 d, float r) {
  float e = .025 + r * .6;
  vec3 sky = mix(vec3(.50, .53, .58), vec3(.12, .14, .18), smoothstep(0., .8, d.y));
  vec2 q = d.xz / (max(d.y, 0.) + .08);
  float strip = (1. - smoothstep(.27 - e * .5, .27 + e, abs(abs(q.y) - .72))) * (1. - smoothstep(1.9 - e, 1.9 + e, abs(q.x)));
  sky += vec3(3.1, 3.0, 2.85) * strip * smoothstep(.05, .3, d.y) / (1. + r * 1.5);
  float wall = smoothstep(.07 - e * .5, .07 + e, d.y) * (1. - smoothstep(.30 - e * .5, .30 + e, d.y));
  sky += vec3(.75, .82, .95) * wall * smoothstep(.2, .8, abs(d.z));
  vec2 hit = vPos.xz + d.xz * vPos.y / max(-d.y, .03);
  vec3 ground = vec3(.27, .27, .28) * (1. - .9 * shadow(hit));
  return mix(ground, sky, smoothstep(-e, e, d.y));
}

float bodyMaterial(vec3 p) {
  float az = abs(p.z), x0 = vAux.x, v = vAux.y;
  float arch = min(length(p.xy - vec2(1.38, .34)), length(p.xy - vec2(-1.36, .34))) - .39;
  float side = step(.68, az) * step(v, 7.);

  // ドア、ボンネット、トランクの隙間
  float yy = clamp(p.y - .34, 0., .33);
  float rearDoor = p.x + 1.36 - sqrt(.2209 - yy * yy);
  float gap = max(seam(p.x - .80 + .05 * (p.y - .5), .0035), max(seam(p.x + .27, .0035), seam(rearDoor, .0035))) * side;
  float lid = step(.9, x0) * step(x0, 2.06) + step(-2.05, x0) * step(x0, -1.68);
  gap = max(gap, seam((v - 7.6) * .25, .0035) * lid);
  gap = max(gap, seam(x0 - 2.06, .0035) * step(7.6, v));
  use(gap * .9, vec3(.004), 0., .9, 0.);
  use(seam(arch - .012, .003) * step(.5, az) * .55, vec3(.01), 0., .5, 0.);
  plastic(mask(.255 - p.y));

  if (p.x > 1.6) {
    float grille = min(min(p.y - .28, .445 - p.y), .55 - (.445 - p.y) * .5 - az);
    gloss(mask(grille + .012));
    float bars = smoothstep(.25, .5, abs(fract((p.y - .28) / .033) - .5));
    use(mask(grille), mix(vec3(.004), vec3(.07), bars), .3, .4, 0.);
    plastic(mask(min(.05 - abs(p.y - .365), .035 - abs(az - .69))));
    gloss(mask(min(.007 - abs(p.y - .60), .43 - az)));

    float yl = .612 + .05 * (az - .6);
    float lamp = min(min(.043 - abs(p.y - yl), az - .40 - (yl - p.y) * .5), p.x - 1.78);
    gloss(mask(lamp));
    float cell = clamp(floor((az - .46) / .08), 0., 2.);
    float lens = length(vec2(az - .50 - cell * .08, p.y - yl - .010));
    float inside = mask(lamp - .006);
    use(mask(.025 - lens) * inside, vec3(.75), 1., .15, 1.);
    emission += vec3(1.7, 1.8, 2.) * mask(.016 - lens) * inside;
    emission += vec3(2.2, 2.4, 2.7) * mask(.0055 - abs(p.y - yl + .029)) * inside;
  }
  if (p.x < -1.6) {
    plastic(mask(.42 - p.y) * step(p.x, -1.79));
    float face = step(p.x, -1.95);
    float pipe = boxDist(vec2(az - .53, p.y - .365), vec2(.085, .027), .025);
    use(mask(-pipe) * face, vec3(.7), 1., .2, 0.);
    use(mask(-pipe - .009) * face, vec3(.003), 0., .9, 0.);
    float plate = boxDist(vec2(p.z, p.y - .555), vec2(.25, .062), .012);
    plastic(mask(.018 - plate) * face);
    use(mask(-plate) * face, vec3(.62), 0., .5, 0.);

    float yc = .742 + .02 * az;
    float thick = .020 + .020 * smoothstep(.35, .6, az);
    float tail = min(thick - abs(p.y - yc), -p.x - 1.84);
    gloss(mask(tail + .007));
    use(mask(tail), vec3(.20, .002, .004), 0., .12, 1.);
    float glow = mask(.006 - abs(abs(p.y - yc) - thick * .48));
    emission += (vec3(.18, .002, .004) + vec3(2.2, .035, .03) * glow) * mask(tail - .003);
  }
  return az > .45 ? clamp(arch / max(fwidth(arch), 1e-5) + .5, 0., 1.) : 1.;
}

void cabinMaterial(vec3 p) {
  float x0 = vAux.x, edge = (vAux.y - 3.72) * .11;
  float side = min(min(p.y - .93 + .012 * p.x, vAux.z - .125), p.x + 1.42 - (p.y - .93) * .6);
  float front = min(edge, x0 - .27);
  float rear = min(edge, min(-.95 - x0, x0 + 1.74));
  float glass = max(side, max(front, rear));
  plastic(mask(glass + .013));
  gloss(mask(glass));
  float pillar = max(mask(.030 - abs(p.x + .27)), mask(.011 - abs(p.x + 1.03)));
  plastic(pillar * mask(side));
  plastic(mask(x0 - .91) * step(3.72, vAux.y));
  // 後窓の熱線
  base += .035 * seam(fract(x0 * 22.) - .5, .05) * mask(rear - .05);
}

void main() {
  vec3 p = vPos, N = normalize(vNor), V = normalize(uEye * vec3(1., uMirror, 1.) - p);
  float alpha = 1., occlusion = mix(.3, 1., smoothstep(.05, .6, p.y + N.y * .25));
  if (vMat == 0) alpha = bodyMaterial(p);
  else if (vMat == 1) cabinMaterial(p);
  else if (vMat == 2) {
    use(1., vec3(.018), 0., .75, 0.);
    float groove = smoothstep(.3, .42, abs(fract(vAux.y * 24. + .5) - .5)) * step(.335, vAux.x);
    float ring = seam(vAux.x - .305, .0015) + seam(vAux.x - .252, .0015);
    base *= (1. - .8 * groove) * (1. + ring);
  }
  else if (vMat == 3) { use(1., vec3(.62, .64, .67), 1., .24, .3); occlusion = mix(.45, 1., smoothstep(-.02, .08, vAux.y + .02)); }
  else if (vMat == 4) use(1., vec3(.014), 0., .3, .5);
  else if (vMat == 5) {
    use(1., vec3(.34), 1., .38, 0.);
    vec2 h = vec2(fract(vAux.z * 24. / 6.2831853 + vAux.x * 9.) - .5, fract(vAux.x * 40.) - .5);
    base *= 1. - .75 * (1. - smoothstep(.16, .26, length(h))) * step(.09, vAux.x);
    occlusion = .7;
  }
  else if (vMat == 6) { use(1., vec3(.75, .30, .02), 0., .3, 1.); occlusion = .8; }
  else if (vMat == 7) { if (p.y > .9) use(mask(.650 - p.x), vec3(.6), 1., .03, 0.); }
  else { use(1., vec3(.008), 0., 1., 0.); occlusion = .3; }
  if (alpha <= 0.) discard;
  if (vMat > 1 && dot(N, V) < 0.) N = -N;

  float nv = clamp(dot(N, V), 0., 1.), f5 = pow(1. - nv, 5.);
  vec3 R = reflect(-V, N);
  vec3 light = mix(vec3(.17), vec3(.72, .75, .80), .5 + .5 * N.y)
    + vec3(.5, .47, .43) * max(dot(N, normalize(vec3(.45, .65, .6))), 0.);
  vec3 F0 = mix(vec3(.04), base, metal);
  vec3 F = F0 + (max(vec3(1. - rough), F0) - F0) * f5;
  vec3 color = base * (1. - metal) * light + F * env(R, rough) * (1. - .65 * rough * (1. - metal));
  color += coat * (.045 + .8 * f5) * env(R, 0.);
  outColor = vec4(tone(color * occlusion + emission), alpha);
}`;

const STAGE_VS = COMMON + `
out vec3 vRay;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  vRay = uF + uR * p.x * uLens.x + uU * p.y * uLens.y;
  gl_Position = vec4(p, 0., 1.);
}`;

const STAGE_FS = COMMON + `
in vec3 vRay;
out vec4 outColor;
void main() {
  vec3 d = normalize(vRay), color = backdrop(d.y);
  float alpha = 1.;
  if (d.y < -.0005) {
    vec2 p = uEye.xz - d.xz * uEye.y / d.y;
    float r = length(p), fade = smoothstep(3., 16., r);
    vec3 ground = mix(vec3(.46, .465, .475), vec3(.34, .36, .39), smoothstep(1., 9., r)) * (1. - shadow(p));
    color = mix(ground, backdrop(0.), fade);
    alpha = 1. - (.09 + .35 * pow(1. + d.y, 4.)) * (1. - fade);
  }
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  outColor = vec4(tone(color) + grain / 255., alpha);
}`;

/* ---------- WebGL 初期化 ---------- */
let carProgram, stageProgram, carVAO, emptyVAO;

function createProgram(vs, fs) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program));
  const uniforms = {};
  for (const name of ['uEye', 'uR', 'uU', 'uF', 'uLens', 'uMirror'])
    uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
}

buildCar();
const vertexData = new Float32Array(vertices), indexData = new Uint32Array(indices);

function initGL() {
  carProgram = createProgram(CAR_VS, CAR_FS);
  stageProgram = createProgram(STAGE_VS, STAGE_FS);
  emptyVAO = gl.createVertexArray();
  carVAO = gl.createVertexArray();
  gl.bindVertexArray(carVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexData, gl.STATIC_DRAW);
  [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([size, offset], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset);
  });
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(.60, .61, .63, 1);
}

/* ---------- カメラ ---------- */
const TARGET = [0, .68, 0], TAN = Math.tan(14 * Math.PI / 180);
const view = { yaw: .64, pitch: .21, zoom: 1 };   // 表示中の値
const goal = { ...view };                         // 操作の目標値
let fitDistance = 12, aspect = 1, frame = 0, previousTime = 0;

function cameraBasis(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { dir: [cp * cy, sp, cp * sy], R: [sy, 0, -cy], U: [-sp * cy, cp, -sp * sy] };
}

// 全方位で車体の外接箱が画面内に収まる距離を求める
function computeFit() {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], margin = .95;
  fitDistance = 0;
  for (let i = 0; i < 32; i++) {
    const { dir, R, U } = cameraBasis(i * Math.PI / 16, .21);
    for (let c = 0; c < 8; c++) {
      const q = [c & 1 ? 2.25 : -2.22, c & 2 ? .75 : -.68, c & 4 ? .93 : -.93];
      const extent = Math.max(Math.abs(dot(q, R)) / aspect, Math.abs(dot(q, U)));
      fitDistance = Math.max(fitDistance, dot(q, dir) + extent / (TAN * margin));
    }
  }
}

/* ---------- 描画 (変化があるときだけ実行) ---------- */
function setCamera({ program, uniforms }, cam, eye) {
  gl.useProgram(program);
  gl.uniform3fv(uniforms.uEye, eye);
  gl.uniform3fv(uniforms.uR, cam.R);
  gl.uniform3fv(uniforms.uU, cam.U);
  gl.uniform3fv(uniforms.uF, cam.dir.map(x => -x));
  gl.uniform2f(uniforms.uLens, TAN * aspect, TAN);
}

function drawCar(cam, eye, mirror) {
  setCamera(carProgram, cam, eye);
  gl.uniform1f(carProgram.uniforms.uMirror, mirror);
  gl.bindVertexArray(carVAO);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.drawElements(gl.TRIANGLES, indexData.length, gl.UNSIGNED_INT, 0);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
}

function render(time) {
  frame = 0;
  if (gl.isContextLost()) return;
  const dt = previousTime ? Math.min(time - previousTime, 50) : 16;
  const ease = 1 - Math.exp(-dt / 55);
  let moving = false;
  for (const key of ['yaw', 'pitch', 'zoom']) {
    const delta = goal[key] - view[key];
    if (Math.abs(delta) > .0004) { view[key] += delta * ease; moving = true; }
    else view[key] = goal[key];
  }
  previousTime = moving ? time : 0;

  const cam = cameraBasis(view.yaw, view.pitch);
  const distance = Math.max(3.1, fitDistance * view.zoom);
  const eye = cam.dir.map((d, i) => TARGET[i] + d * distance);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  drawCar(cam, eye, -1);            // 床への映り込み
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  setCamera(stageProgram, cam, eye);
  gl.bindVertexArray(emptyVAO);
  gl.drawArrays(gl.TRIANGLES, 0, 3); // 背景・床・接地影
  gl.disable(gl.BLEND);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  drawCar(cam, eye, 1);
  if (moving) requestRender();
}

function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}

function resize() {
  const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
  // 高解像度画面では総ピクセル数を制限して負荷を抑える
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h)));
  const width = Math.max(1, Math.round(w * ratio)), height = Math.max(1, Math.round(h * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  aspect = w / h;
  computeFit();
  requestRender();
}

/* ---------- 入力 ---------- */
const pointers = new Map();
const setZoom = z => { goal.zoom = clamp(z, .42, 1.8); requestRender(); };
const pinchLength = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};

canvas.style.touchAction = 'none';
canvas.style.cursor = 'grab';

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
  const before = pointers.size === 2 ? pinchLength() : 0;
  p.x = e.clientX;
  p.y = e.clientY;
  if (pointers.size === 1) {
    goal.yaw += dx * .0075;
    goal.pitch = clamp(goal.pitch + dy * .006, .03, 1.45);
    requestRender();
  } else if (before) setZoom(goal.zoom * before / Math.max(pinchLength(), 1));
});

function releasePointer(e) {
  pointers.delete(e.pointerId);
  if (!pointers.size) canvas.style.cursor = 'grab';
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(type, releasePointer);

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
  setZoom(goal.zoom * Math.exp(clamp(e.deltaY * unit, -240, 240) * .0011));
}, { passive: false });

canvas.addEventListener('webglcontextlost', e => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => { initGL(); requestRender(); });
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);

initGL();
resize();
