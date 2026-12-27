/* お座り茶トラの子猫。WebGL2 / GLSL ES 3.00、手続きSDFのみ。
   ドラッグで回転、ホイールでズーム。 */
'use strict';

const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: 'high-performance'
});
if (!gl) throw new Error('WebGL2 required');

const html = document.documentElement.style;
const body = document.body.style;
html.margin = '0';
html.height = '100%';
body.margin = '0';
body.height = '100%';
body.overflow = 'hidden';
body.background = '#1a1410';
canvas.style.display = 'block';
canvas.style.width = '100%';
canvas.style.height = '100%';
canvas.style.touchAction = 'none';

const VS = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
layout(location = 0) out vec4 fragColor;

uniform vec2 uRes;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uTan;
uniform float uTime;

const int FUR = 1;
const int EYE = 2;
const int PUPIL = 3;
const int NOSE = 4;
const int PAD = 5;
const int WHISK = 6;
const int COLLAR = 7;
const int BELL = 8;
const int YARN = 9;
const int INNER = 10;

float sdSphere(vec3 p, float r) { return length(p) - r; }

float sdEllipsoid(vec3 p, vec3 r) {
  vec3 k = p / r;
  float k0 = length(k);
  float k1 = length(k / r);
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

vec3 rotX(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}
vec3 rotY(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
vec3 rotZ(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
}

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float earOuter(vec3 p, float side) {
  vec3 q = p - vec3(side * 0.112, 0.812, 0.095);
  q = rotY(q, side * -0.18);
  q = rotZ(q, side * 0.58);
  q = rotX(q, -0.38);
  float base = sdEllipsoid(q - vec3(0.0, 0.032, 0.0), vec3(0.060, 0.048, 0.034));
  float mid = sdEllipsoid(q - vec3(0.0, 0.082, 0.0), vec3(0.040, 0.046, 0.022));
  float tip = sdEllipsoid(q - vec3(0.0, 0.126, 0.0), vec3(0.015, 0.030, 0.010));
  return smin(base, smin(mid, tip, 0.016), 0.02);
}

float tailDist(vec3 p) {
  float sw = sin(uTime * 0.85) * 0.018;
  float sw2 = sin(uTime * 0.85 + 0.8) * 0.028;
  vec3 a = vec3(0.02, 0.30, -0.30);
  vec3 b = vec3(0.16, 0.24, -0.38);
  vec3 c = vec3(0.34 + sw, 0.18, -0.30);
  vec3 d = vec3(0.46 + sw, 0.13, -0.10);
  vec3 e = vec3(0.40 + sw2, 0.105, 0.10);
  vec3 f = vec3(0.26 + sw2, 0.12, 0.24);
  float t = sdCapsule(p, a, b, 0.048);
  t = smin(t, sdCapsule(p, b, c, 0.040), 0.03);
  t = smin(t, sdCapsule(p, c, d, 0.034), 0.028);
  t = smin(t, sdCapsule(p, d, e, 0.029), 0.024);
  t = smin(t, sdCapsule(p, e, f, 0.022), 0.02);
  return t;
}

vec2 u2(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

vec2 map(vec3 p) {
  float body = sdEllipsoid(p - vec3(0.00, 0.30, -0.04), vec3(0.29, 0.23, 0.34));
  float hip = sdEllipsoid(p - vec3(0.00, 0.25, -0.14), vec3(0.26, 0.17, 0.20));
  float chest = sdEllipsoid(p - vec3(0.00, 0.40, 0.15), vec3(0.20, 0.17, 0.16));
  float rump = sdEllipsoid(p - vec3(0.00, 0.27, -0.22), vec3(0.18, 0.14, 0.14));
  float fur = smin(smin(body, hip, 0.07), smin(chest, rump, 0.06), 0.07);

  float neck = sdCapsule(p, vec3(0.0, 0.48, 0.10), vec3(0.0, 0.62, 0.15), 0.078);
  fur = smin(fur, neck, 0.045);

  float head = sdEllipsoid(p - vec3(0.00, 0.708, 0.155), vec3(0.205, 0.182, 0.178));
  float cheekL = sdEllipsoid(p - vec3(-0.105, 0.645, 0.25), vec3(0.085, 0.068, 0.075));
  float cheekR = sdEllipsoid(p - vec3( 0.105, 0.645, 0.25), vec3(0.085, 0.068, 0.075));
  float muzzle = sdEllipsoid(p - vec3(0.00, 0.625, 0.305), vec3(0.078, 0.052, 0.062));
  float chin = sdEllipsoid(p - vec3(0.00, 0.585, 0.27), vec3(0.07, 0.045, 0.055));
  fur = smin(fur, head, 0.04);
  fur = smin(fur, smin(cheekL, cheekR, 0.05), 0.035);
  fur = smin(fur, smin(muzzle, chin, 0.03), 0.03);

  fur = smin(fur, earOuter(p, -1.0), 0.022);
  fur = smin(fur, earOuter(p,  1.0), 0.022);

  float thighL = sdEllipsoid(p - vec3(-0.175, 0.22, -0.05), vec3(0.09, 0.11, 0.13));
  float thighR = sdEllipsoid(p - vec3( 0.175, 0.22, -0.05), vec3(0.09, 0.11, 0.13));
  float shinL = sdCapsule(p, vec3(-0.18, 0.15, -0.02), vec3(-0.20, 0.045, 0.18), 0.042);
  float shinR = sdCapsule(p, vec3( 0.18, 0.15, -0.02), vec3( 0.20, 0.045, 0.18), 0.042);
  float bpL = sdEllipsoid(p - vec3(-0.20, 0.032, 0.22), vec3(0.055, 0.024, 0.07));
  float bpR = sdEllipsoid(p - vec3( 0.20, 0.032, 0.22), vec3(0.055, 0.024, 0.07));
  fur = smin(fur, smin(thighL, thighR, 0.08), 0.04);
  fur = smin(fur, smin(shinL, shinR, 0.08), 0.03);
  fur = smin(fur, smin(bpL, bpR, 0.1), 0.025);

  float legL = sdCapsule(p, vec3(-0.105, 0.36, 0.22), vec3(-0.125, 0.05, 0.36), 0.046);
  float legR = sdCapsule(p, vec3( 0.105, 0.36, 0.22), vec3( 0.125, 0.05, 0.36), 0.046);
  float pawL = sdEllipsoid(p - vec3(-0.128, 0.030, 0.385), vec3(0.052, 0.024, 0.068));
  float pawR = sdEllipsoid(p - vec3( 0.128, 0.030, 0.385), vec3(0.052, 0.024, 0.068));
  fur = smin(fur, smin(legL, legR, 0.1), 0.035);
  fur = smin(fur, smin(pawL, pawR, 0.1), 0.02);

  float tail = tailDist(p);
  fur = smin(fur, tail, 0.025);

  vec2 res = vec2(fur, float(FUR));

  vec3 eL = vec3(-0.078, 0.724, 0.322);
  vec3 eR = vec3( 0.078, 0.724, 0.322);
  res = u2(res, vec2(sdSphere(p - eL, 0.050), float(EYE)));
  res = u2(res, vec2(sdSphere(p - eR, 0.050), float(EYE)));
  res = u2(res, vec2(sdSphere(p - (eL + vec3(0.010, -0.004, 0.032)), 0.022), float(PUPIL)));
  res = u2(res, vec2(sdSphere(p - (eR + vec3(-0.010, -0.004, 0.032)), 0.022), float(PUPIL)));

  res = u2(res, vec2(sdEllipsoid(p - vec3(0.0, 0.628, 0.372), vec3(0.022, 0.015, 0.016)), float(NOSE)));

  res = u2(res, vec2(sdEllipsoid(p - vec3(-0.055, 0.905, 0.145), vec3(0.028, 0.050, 0.014)), float(INNER)));
  res = u2(res, vec2(sdEllipsoid(p - vec3( 0.055, 0.905, 0.145), vec3(0.028, 0.050, 0.014)), float(INNER)));

  float beansL = min(
    sdEllipsoid(p - vec3(-0.148, 0.034, 0.442), vec3(0.012, 0.008, 0.012)),
    min(
      sdEllipsoid(p - vec3(-0.128, 0.038, 0.450), vec3(0.013, 0.008, 0.013)),
      sdEllipsoid(p - vec3(-0.108, 0.034, 0.442), vec3(0.012, 0.008, 0.012))
    )
  );
  float beansR = min(
    sdEllipsoid(p - vec3(0.108, 0.034, 0.442), vec3(0.012, 0.008, 0.012)),
    min(
      sdEllipsoid(p - vec3(0.128, 0.038, 0.450), vec3(0.013, 0.008, 0.013)),
      sdEllipsoid(p - vec3(0.148, 0.034, 0.442), vec3(0.012, 0.008, 0.012))
    )
  );
  res = u2(res, vec2(min(beansL, beansR), float(PAD)));

  res = u2(res, vec2(sdCapsule(p, vec3(-0.05, 0.645, 0.355), vec3(-0.30, 0.690, 0.40), 0.0075), float(WHISK)));
  res = u2(res, vec2(sdCapsule(p, vec3(-0.05, 0.632, 0.360), vec3(-0.32, 0.632, 0.38), 0.0075), float(WHISK)));
  res = u2(res, vec2(sdCapsule(p, vec3(-0.045, 0.618, 0.350), vec3(-0.28, 0.575, 0.34), 0.0070), float(WHISK)));
  res = u2(res, vec2(sdCapsule(p, vec3( 0.05, 0.645, 0.355), vec3( 0.30, 0.690, 0.40), 0.0075), float(WHISK)));
  res = u2(res, vec2(sdCapsule(p, vec3( 0.05, 0.632, 0.360), vec3( 0.32, 0.632, 0.38), 0.0075), float(WHISK)));
  res = u2(res, vec2(sdCapsule(p, vec3( 0.045, 0.618, 0.350), vec3( 0.28, 0.575, 0.34), 0.0070), float(WHISK)));

  vec3 cp = rotX(p - vec3(0.0, 0.552, 0.145), -0.36);
  res = u2(res, vec2(sdTorus(cp, vec2(0.142, 0.0155)), float(COLLAR)));
  res = u2(res, vec2(sdSphere(p - vec3(0.0, 0.478, 0.312), 0.034), float(BELL)));
  res = u2(res, vec2(sdCapsule(p, vec3(0.0, 0.512, 0.275), vec3(0.0, 0.492, 0.300), 0.006), float(BELL)));

  vec3 yc = vec3(-0.34, 0.082, 0.52);
  vec3 yq = p - yc;
  float wind = sin(atan(yq.z, yq.x) * 6.0 + yq.y * 42.0) * 0.0035;
  float ball = length(yq) - 0.088 + wind;
  float strand = sdTorus(yq.yzx, vec2(0.055, 0.013));
  float strand2 = sdTorus(rotX(yq, 0.9), vec2(0.062, 0.011));
  float loose = sdCapsule(p, yc + vec3(0.05, 0.04, 0.02), yc + vec3(0.02, 0.01, -0.12), 0.011);
  res = u2(res, vec2(min(ball, min(strand, min(strand2, loose))), float(YARN)));

  return res;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0014, -0.0014);
  return normalize(
    e.xyy * map(p + e.xyy).x +
    e.yyx * map(p + e.yyx).x +
    e.yxy * map(p + e.yxy).x +
    e.xxx * map(p + e.xxx).x
  );
}

float softshadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.03;
  for (int i = 0; i < 22; i++) {
    float h = map(ro + rd * t).x;
    if (h < 0.001) return 0.0;
    res = min(res, 10.0 * h / t);
    t += clamp(h, 0.015, 0.18);
    if (t > 3.5) break;
  }
  return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.012 + 0.045 * float(i);
    float d = map(p + n * h).x;
    occ += (h - d) * sca;
    sca *= 0.65;
  }
  return clamp(1.0 - 1.6 * occ, 0.0, 1.0);
}

float sat(float x) { return clamp(x, 0.0, 1.0); }

float whiteMask(vec3 p) {
  float chest = 1.0 - smoothstep(0.02, 0.13, length((p - vec3(0.0, 0.40, 0.23)) * vec3(1.15, 0.95, 1.25)));
  float bib = 1.0 - smoothstep(0.02, 0.10, length((p - vec3(0.0, 0.33, 0.20)) * vec3(1.4, 1.3, 1.5)));
  float muzzle = 1.0 - smoothstep(0.02, 0.085, length((p - vec3(0.0, 0.625, 0.31)) * vec3(1.05, 1.35, 1.05)));
  float chin = 1.0 - smoothstep(0.015, 0.07, length((p - vec3(0.0, 0.575, 0.30)) * vec3(1.3, 1.5, 1.2)));
  float paws = 0.0;
  paws = max(paws, 1.0 - smoothstep(0.02, 0.055, length(p - vec3(-0.128, 0.03, 0.39))));
  paws = max(paws, 1.0 - smoothstep(0.02, 0.055, length(p - vec3( 0.128, 0.03, 0.39))));
  paws = max(paws, 1.0 - smoothstep(0.02, 0.06, length(p - vec3(-0.20, 0.03, 0.23))));
  paws = max(paws, 1.0 - smoothstep(0.02, 0.06, length(p - vec3( 0.20, 0.03, 0.23))));
  float socks = paws * smoothstep(0.09, 0.02, p.y);
  return clamp(max(max(chest, bib), max(max(muzzle, chin), socks)), 0.0, 1.0);
}

float stripeMask(vec3 p) {
  float warp = sin(p.z * 6.5 + p.x * 4.0) * 0.7;
  float band = sin(p.y * 24.0 + warp + sin(p.x * 9.0) * 0.8);
  float stripes = smoothstep(0.15, 0.78, band * 0.5 + 0.5);
  float legs = sin((p.y + abs(p.x) * 0.35) * 34.0);
  stripes = max(stripes, smoothstep(0.35, 0.9, legs * 0.5 + 0.5) * smoothstep(0.34, 0.10, p.y));
  float tailR = sin(p.x * 16.0 + p.z * 12.0 + p.y * 6.0);
  float onTail = smoothstep(0.02, 0.16, p.x) * smoothstep(0.30, 0.02, p.z + 0.05) * smoothstep(0.42, 0.16, p.y);
  stripes = mix(stripes, smoothstep(0.2, 0.85, tailR * 0.5 + 0.5), clamp(onTail, 0.0, 1.0));
  float face = smoothstep(0.20, 0.06, length(vec3(p.x * 1.1, (p.y - 0.70) * 1.15, p.z - 0.24)));
  stripes *= 1.0 - face * 0.82;
  float brow = smoothstep(0.014, 0.0, abs(abs(p.x) - 0.038) - 0.007);
  brow *= smoothstep(0.70, 0.745, p.y) * smoothstep(0.81, 0.745, p.y);
  brow *= smoothstep(0.18, 0.28, p.z);
  stripes = max(stripes, brow);
  float earTip = smoothstep(0.90, 0.98, p.y) * smoothstep(0.04, 0.10, abs(p.x));
  stripes = max(stripes, earTip * 0.85);
  return clamp(stripes, 0.0, 1.0);
}

vec3 shade(vec3 p, vec3 n, vec3 rd, int mat, float sh, float ao) {
  vec3 L = normalize(vec3(-0.42, 0.86, 0.38));
  vec3 L2 = normalize(vec3(0.55, 0.28, 0.45));
  vec3 H = normalize(L - rd);
  float ndl = sat(dot(n, L));
  float wrap = sat(dot(n, L) * 0.45 + 0.55);
  float fill = sat(dot(n, L2) * 0.5 + 0.5);
  float fre = pow(1.0 - sat(dot(n, -rd)), 3.0);
  float spec = pow(sat(dot(n, H)), 48.0);
  vec3 amb = vec3(0.62, 0.56, 0.52);
  vec3 keyC = vec3(1.00, 0.93, 0.82);
  vec3 filC = vec3(0.72, 0.78, 0.88);

  vec3 base;
  float specW = 0.12;
  float rough = 28.0;

  if (mat == EYE) {
    float rim = pow(1.0 - sat(n.z * 0.2 + 0.8), 1.4);
    base = mix(vec3(0.62, 0.92, 0.28), vec3(0.10, 0.38, 0.14), smoothstep(0.0, 0.75, rim));
    specW = 0.85;
    rough = 70.0;
  } else if (mat == PUPIL) {
    base = vec3(0.015, 0.02, 0.018);
    specW = 0.55;
    rough = 90.0;
  } else if (mat == NOSE || mat == PAD) {
    base = vec3(0.86, 0.42, 0.46);
    specW = 0.35;
    rough = 24.0;
  } else if (mat == INNER) {
    base = vec3(0.93, 0.58, 0.64);
    specW = 0.08;
  } else if (mat == WHISK) {
    base = vec3(0.95, 0.93, 0.88);
    specW = 0.2;
  } else if (mat == COLLAR) {
    base = vec3(0.78, 0.10, 0.12);
    specW = 0.45;
    rough = 32.0;
  } else if (mat == BELL) {
    vec3 r = reflect(rd, n);
    float env = sat(r.y * 0.5 + 0.5);
    base = mix(vec3(0.55, 0.32, 0.08), vec3(1.0, 0.86, 0.42), env);
    float slit = smoothstep(0.012, 0.0, abs(p.x)) * smoothstep(0.458, 0.49, p.y) * smoothstep(0.50, 0.455, p.y);
    base = mix(base, base * 0.12, slit);
    specW = 1.0;
    rough = 64.0;
  } else if (mat == YARN) {
    float strand = 0.5 + 0.5 * sin(atan(p.z - 0.52, p.x + 0.34) * 6.0 + p.y * 42.0);
    base = mix(vec3(0.86, 0.28, 0.34), vec3(0.96, 0.72, 0.62), strand);
    specW = 0.18;
    rough = 18.0;
  } else {
    vec3 orange = vec3(0.86, 0.48, 0.20);
    vec3 deep = vec3(0.42, 0.16, 0.07);
    float fiber = hash(floor(p * vec3(46.0, 68.0, 46.0)));
    orange *= 0.94 + 0.08 * fiber;
    float st = stripeMask(p);
    base = mix(orange, deep, st * 0.82);
    float w = whiteMask(p);
    base = mix(base, vec3(0.96, 0.94, 0.90), w);
    float earPink = 0.0;
    earPink = max(earPink, 1.0 - smoothstep(0.02, 0.07, length(p - vec3(-0.055, 0.90, 0.14))));
    earPink = max(earPink, 1.0 - smoothstep(0.02, 0.07, length(p - vec3( 0.055, 0.90, 0.14))));
    if (dot(n, vec3(0.0, 0.15, 1.0)) > 0.05) {
      base = mix(base, vec3(0.90, 0.55, 0.60), earPink * 0.65);
    }
    specW = mix(0.10, 0.05, w);
  }

  spec = pow(sat(dot(n, H)), rough);
  vec3 lit = amb * (0.28 + 0.22 * ao) + keyC * ndl * sh * 0.95 + filC * fill * 0.20;
  lit += keyC * wrap * 0.08;
  vec3 col = base * lit;
  col += vec3(1.0, 0.96, 0.88) * spec * specW * sh;
  col += vec3(1.0, 0.84, 0.70) * fre * 0.22;

  if (mat == FUR || mat == INNER) {
    float sss = pow(sat(dot(-rd, -L + n)), 1.6) * sat(-dot(n, L) + 0.4);
    float ear = smoothstep(0.78, 0.92, p.y) * smoothstep(0.16, 0.05, abs(abs(p.x) - 0.10));
    col += vec3(0.85, 0.28, 0.16) * sss * ear * 0.45;
  }
  if (mat == EYE) {
    col += vec3(1.0) * pow(sat(dot(n, normalize(vec3(-0.3, 0.8, 0.55) - rd))), 80.0);
  }
  return col;
}

vec3 sky(vec3 rd) {
  float h = rd.y * 0.5 + 0.5;
  vec3 top = vec3(0.97, 0.93, 0.88);
  vec3 mid = vec3(0.93, 0.78, 0.66);
  vec3 bot = vec3(0.72, 0.52, 0.42);
  return mix(bot, mix(mid, top, smoothstep(0.35, 1.0, h)), smoothstep(0.0, 0.55, h));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(uForward + (uv.x * uRight + uv.y * uUp) * uTan);
  vec3 ro = uEye;

  float tFloor = rd.y < -1e-4 ? -ro.y / rd.y : 1e5;
  float t = 0.0;
  float hit = -1.0;
  vec2 m = vec2(1e5, 0.0);
  for (int i = 0; i < 80; i++) {
    if (t > 8.0 || t > tFloor) break;
    m = map(ro + rd * t);
    if (m.x < 0.0012) { hit = t; break; }
    t += m.x * 0.82;
  }

  vec3 col;
  if (hit > 0.0) {
    vec3 p = ro + rd * hit;
    vec3 n = calcNormal(p);
    int mat = int(m.y + 0.5);
    if (mat == FUR) {
      vec3 g = vec3(
        hash(p * 87.0),
        hash(p * 87.0 + 2.2),
        hash(p * 87.0 + 5.7)
      ) - 0.5;
      n = normalize(n + g * 0.10);
    }
    vec3 L = normalize(vec3(-0.42, 0.86, 0.38));
    float sh = softshadow(p + n * 0.025, L);
    float ao = calcAO(p, n);
    col = shade(p, n, rd, mat, sh, ao);
  } else if (tFloor < 8.0) {
    vec3 p = ro + rd * tFloor;
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec3 L = normalize(vec3(-0.42, 0.86, 0.38));
    float sh = softshadow(p + vec3(0.0, 0.02, 0.0), L);
    float ndl = sat(dot(n, L));
    vec3 base = vec3(0.90, 0.80, 0.70);
    base *= 0.97 + 0.03 * hash(floor(p * 6.0));
    float contact = 0.0;
    contact += smoothstep(0.55, 0.10, length(p.xz - vec2(0.00, 0.08)));
    contact += smoothstep(0.28, 0.06, length(p.xz - vec2(-0.13, 0.38)));
    contact += smoothstep(0.28, 0.06, length(p.xz - vec2( 0.13, 0.38)));
    contact += smoothstep(0.22, 0.05, length(p.xz - vec2(-0.34, 0.52)));
    contact += smoothstep(0.34, 0.08, length(p.xz - vec2(0.32, 0.02)));
    col = base * (vec3(0.42, 0.38, 0.36) + vec3(1.0, 0.93, 0.82) * ndl * sh * 0.75);
    col *= 1.0 - 0.42 * clamp(contact, 0.0, 1.0) * (0.45 + 0.55 * (1.0 - sh));
    float fog = sat(tFloor / 8.0);
    col = mix(col, sky(rd), fog * fog);
  } else {
    col = sky(rd);
  }

  float vig = smoothstep(1.25, 0.25, length(uv));
  col *= mix(0.78, 1.0, vig);
  col = col / (col + 0.85);
  col = pow(max(col, 0.0), vec3(0.4545));
  col += (hash(vec3(gl_FragCoord.xy, 1.7)) - 0.5) / 180.0;
  fragColor = vec4(col, 1.0);
}`;

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

const vs = compile(gl.VERTEX_SHADER, VS);
const fs = compile(gl.FRAGMENT_SHADER, FS);
const prog = gl.createProgram();
gl.attachShader(prog, vs);
gl.attachShader(prog, fs);
gl.bindAttribLocation(prog, 0, 'a');
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
  console.error(gl.getProgramInfoLog(prog));
}
gl.useProgram(prog);

const loc = {
  res: gl.getUniformLocation(prog, 'uRes'),
  eye: gl.getUniformLocation(prog, 'uEye'),
  right: gl.getUniformLocation(prog, 'uRight'),
  up: gl.getUniformLocation(prog, 'uUp'),
  forward: gl.getUniformLocation(prog, 'uForward'),
  tan: gl.getUniformLocation(prog, 'uTan'),
  time: gl.getUniformLocation(prog, 'uTime')
};

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

const target = [0.0, 0.46, 0.12];
let yaw = -0.32;
let pitch = 0.20;
let dist = 2.04;
let dragging = false;
let lastX = 0;
let lastY = 0;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw += (e.clientX - lastX) * 0.0075;
  pitch += (e.clientY - lastY) * 0.0075;
  pitch = clamp(pitch, -0.35, 1.15);
  lastX = e.clientX;
  lastY = e.clientY;
});
function endDrag() { dragging = false; }
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16;
  else if (e.deltaMode === 2) dy *= 120;
  dist = clamp(dist * Math.exp(dy * 0.0011), 1.15, 7.5);
}, { passive: false });

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth | 0;
  const h = canvas.clientHeight | 0;
  if (w < 1 || h < 1) return false;
  const W = Math.max(1, Math.floor(w * dpr));
  const H = Math.max(1, Math.floor(h * dpr));
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  return true;
}
window.addEventListener('resize', resize);

function frame(now) {
  requestAnimationFrame(frame);
  if (!resize()) return;
  const aspect = canvas.width / canvas.height;
  const baseFov = 0.58;
  const fovY = aspect < 1
    ? 2 * Math.atan(Math.tan(baseFov * 0.5) / aspect)
    : baseFov;
  const cp = Math.cos(pitch);
  const eye = add(target, mul([
    Math.sin(yaw) * cp,
    Math.sin(pitch),
    Math.cos(yaw) * cp
  ], dist));
  const forward = norm(sub(target, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  gl.useProgram(prog);
  gl.uniform2f(loc.res, canvas.width, canvas.height);
  gl.uniform3fv(loc.eye, eye);
  gl.uniform3fv(loc.right, right);
  gl.uniform3fv(loc.up, up);
  gl.uniform3fv(loc.forward, forward);
  gl.uniform1f(loc.tan, Math.tan(fovY * 0.5));
  gl.uniform1f(loc.time, now * 0.001);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
requestAnimationFrame(frame);
