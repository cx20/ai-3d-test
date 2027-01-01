const cv = document.getElementById('gl');
const gl = cv.getContext('webgl2', { alpha: false, antialias: false });
if (!gl) throw new Error('WebGL2 required');
cv.style.touchAction = 'none';
const prog = gl.createProgram();
function add(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  gl.attachShader(prog, s);
}
add(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec2 a;
void main(){ gl_Position = vec4(a, 0, 1); }`);
add(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;
uniform vec2 R;
uniform vec3 C;
out vec4 o;
float el(vec3 p, vec3 r) {
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.) / max(k1, 1e-4);
}
float sp(vec3 p, float r) { return length(p) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - r;
}
float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
vec2 u(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float ear(vec3 p, float s) {
  p.x *= s;
  vec3 e = p - vec3(.09, .805, .06);
  e.xy = rot(-.62) * e.xy;
  e.yz = rot(.22) * e.yz;
  return el(e, vec3(.045, .11, .028));
}
vec2 map(vec3 p) {
  float b = el(p - vec3(0, .30, -.05), vec3(.23, .175, .25));
  b = smin(b, el(p - vec3(0, .24, -.14), vec3(.20, .14, .16)), .06);
  b = smin(b, el(p - vec3(0, .40, .07), vec3(.175, .15, .15)), .07);
  b = smin(b, el(p - vec3(0, .50, .11), vec3(.105, .07, .09)), .05);
  float h = sp(p - vec3(0, .655, .15), .19);
  h = smin(h, el(p - vec3(0, .585, .275), vec3(.08, .05, .06)), .04);
  h = smin(h, el(p - vec3(.07, .60, .20), vec3(.055, .045, .04)), .035);
  h = smin(h, el(p - vec3(-.07, .60, .20), vec3(.055, .045, .04)), .035);
  b = smin(b, h, .065);
  b = smin(b, min(ear(p, 1.), ear(p, -1.)), .035);
  float lg = cap(p, vec3(-.08, .055, .19), vec3(-.08, .34, .11), .048);
  lg = min(lg, cap(p, vec3(.08, .055, .19), vec3(.08, .34, .11), .048));
  lg = min(lg, cap(p, vec3(-.14, .22, -.12), vec3(-.16, .09, .02), .058));
  lg = min(lg, cap(p, vec3(-.15, .09, .02), vec3(-.06, .05, .16), .04));
  lg = min(lg, cap(p, vec3(.14, .22, -.12), vec3(.16, .09, .02), .058));
  lg = min(lg, cap(p, vec3(.15, .09, .02), vec3(.06, .05, .16), .04));
  b = smin(b, lg, .03);
  float tl = cap(p, vec3(.05, .22, -.24), vec3(.18, .16, -.12), .038);
  tl = min(tl, cap(p, vec3(.18, .16, -.12), vec3(.30, .22, .04), .03));
  tl = min(tl, cap(p, vec3(.30, .22, .04), vec3(.20, .36, .14), .02));
  b = smin(b, tl, .02);
  float ey = min(sp(p - vec3(-.072, .668, .322), .04), sp(p - vec3(.072, .668, .322), .04));
  float ns = el(p - vec3(0, .59, .342), vec3(.02, .014, .014));
  vec3 c = p - vec3(0, .50, .125);
  float cr = length(vec2(length(c.xz) - .112, c.y)) - .018;
  float bl = min(sp(p - vec3(0, .45, .242), .03), cap(p, vec3(0, .495, .21), vec3(0, .46, .24), .008));
  vec3 y = p - vec3(-.33, .09, .27);
  float yn = min(sp(y, .088), length(vec2(length(y.xz) - .06, y.y)) - .015);
  yn = min(yn, cap(p, vec3(-.33, .09, .27), vec3(-.12, .045, .22), .012));
  vec3 a = vec3(.055, .595, .33);
  float w = cap(p, a, vec3(.24, .63, .40), .01);
  w = min(w, cap(p, a - vec3(0, .02, 0), vec3(.26, .55, .37), .01));
  w = min(w, cap(p, a + vec3(0, .02, -.01), vec3(.21, .69, .37), .009));
  a.x = -.055;
  w = min(w, cap(p, a, vec3(-.24, .63, .40), .01));
  w = min(w, cap(p, a - vec3(0, .02, 0), vec3(-.26, .55, .37), .01));
  w = min(w, cap(p, a + vec3(0, .02, -.01), vec3(-.21, .69, .37), .009));
  vec2 d = vec2(b, 1.);
  d = u(d, vec2(ey, 2.));
  d = u(d, vec2(ns, 3.));
  d = u(d, vec2(cr, 4.));
  d = u(d, vec2(bl, 5.));
  d = u(d, vec2(yn, 6.));
  d = u(d, vec2(p.y, 7.));
  return u(d, vec2(w, 8.));
}
vec3 nrm(vec3 p) {
  vec2 e = vec2(1, -1) * .0016;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
    e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float soft(vec3 ro, vec3 rd) {
  float res = 1., t = .025;
  for (int i = 0; i < 22; i++) {
    float h = map(ro + rd * t).x;
    res = min(res, 11. * h / t);
    t += clamp(h, .02, .18);
    if (res < 0. || t > 3.5) break;
  }
  return clamp(res, 0., 1.);
}
float amb(vec3 p, vec3 n) {
  float o = 0.;
  for (int i = 1; i <= 4; i++) {
    float d = .03 * float(i);
    o += (d - map(p + n * d).x) / d;
  }
  return clamp(1. - o * .35, .35, 1.);
}
vec3 albedo(vec3 p, float m) {
  if (m > 7.5) return vec3(.15, .09, .06);
  if (m > 6.5) return mix(vec3(.56, .44, .36), vec3(.84, .74, .62), smoothstep(.55, .05, length(p.xz)));
  if (m > 5.5) {
    vec3 q = p - vec3(-.33, .09, .27);
    float band = .5 + .5 * sin(atan(q.z, q.x) * 6. + q.y * 48.);
    return mix(vec3(.74, .16, .28), vec3(.96, .74, .68), band);
  }
  if (m > 4.5) {
    float slit = smoothstep(.012, .003, abs(p.x)) * smoothstep(.462, .438, p.y);
    return mix(vec3(.98, .75, .28), vec3(.25, .14, .04), slit);
  }
  if (m > 3.5) return vec3(.8, .04, .06);
  if (m > 2.5) return vec3(.95, .5, .56);
  if (m > 1.5) {
    vec3 e = p - (p.x < 0. ? vec3(-.072, .668, .322) : vec3(.072, .668, .322));
    float r = length(e.xy);
    vec3 iris = vec3(.1, .68, .2) * (.78 + .22 * sin(atan(e.y, e.x) * 7.));
    vec3 col = mix(vec3(.96, .97, .95), iris, smoothstep(.037, .022, r));
    col = mix(col, vec3(.03, .06, .02), smoothstep(.015, .007, r));
    col = mix(col, vec3(1.), smoothstep(.01, .002, length(e.xy - vec2(.011, .012))));
    return mix(vec3(.86, .7, .55), col, smoothstep(-.004, .02, e.z));
  }
  float stripe = smoothstep(.12, .88, .5 + .5 * sin(p.y * 24. + p.z * 6. + sin(p.x * 8.)));
  vec3 fur = mix(vec3(.9, .45, .14), vec3(.28, .12, .045), stripe);
  float fh = smoothstep(.64, .74, p.y) * smoothstep(.86, .76, p.y);
  fur = mix(fur, vec3(.26, .1, .04), fh * smoothstep(.25, .8, .5 + .5 * sin(p.x * 48.)) * .9);
  fur = mix(fur, vec3(.24, .1, .04), smoothstep(.8, .92, p.y) * smoothstep(.16, .05, abs(abs(p.x) - .1)));
  float chest = smoothstep(.12, .02, abs(p.x)) * smoothstep(.22, .36, p.y) * smoothstep(.52, .42, p.y) * smoothstep(.04, .15, p.z);
  fur = mix(fur, vec3(.98, .96, .93), clamp(chest + smoothstep(.13, .04, p.y), 0., 1.));
  float ie = smoothstep(.07, .02, length(p - vec3(.09, .78, .1))) + smoothstep(.07, .02, length(p - vec3(-.09, .78, .1)));
  return mix(fur, vec3(.94, .55, .58), clamp(ie, 0., 1.) * .5);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * R) / min(R.x, R.y);
  vec3 ta = vec3(0., .42, .08);
  vec3 ro = ta + C.z * vec3(sin(C.x) * cos(C.y), sin(C.y), cos(C.x) * cos(C.y));
  vec3 ww = normalize(ta - ro), uu = normalize(cross(ww, vec3(0, 1, 0))), vv = cross(uu, ww);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + ww * 1.2);
  vec3 bg = mix(vec3(.68, .52, .42), vec3(.40, .58, .76), smoothstep(-.15, .5, rd.y));
  if (map(ro).x < .02) { o = vec4(bg, 1); return; }
  float t = 0.;
  vec2 h;
  for (int i = 0; i < 96; i++) {
    h = map(ro + rd * t);
    if (h.x < .001 || t > 7.) break;
    t += h.x * .8;
  }
  if (t > 7.) { o = vec4(bg, 1); return; }
  vec3 p = ro + rd * t, n = nrm(p), alb = albedo(p, h.y);
  vec3 L = normalize(vec3(-.4, .8, .5));
  float sh = soft(p + n * .015, L);
  float wrap = clamp(dot(n, L) * .55 + .45, 0., 1.);
  float fill = clamp(dot(n, normalize(vec3(.6, .25, .4))) * .5 + .5, 0., 1.);
  float spow = (h.y > 4.5 && h.y < 5.5) ? 76. : (h.y > 1.5 && h.y < 3.5) ? 46. : 9.;
  float spec = pow(clamp(dot(n, normalize(L - rd)), 0., 1.), spow);
  float rim = pow(1. - clamp(dot(n, -rd), 0., 1.), 2.3);
  float sk = (h.y > 4.5 && h.y < 5.5) ? 1.4 : (h.y > 1.5 && h.y < 3.5) ? .55 : .045;
  vec3 col = alb * (vec3(1.2, .98, .82) * wrap * sh + vec3(.4, .48, .62) * fill * .5 + .1);
  col += spec * sk * sh * vec3(1, .96, .86) + rim * .26 * vec3(1, .78, .58);
  col *= amb(p, n);
  col = mix(col, bg, 1. - exp(-.016 * t * t));
  vec2 q = gl_FragCoord.xy / R * 2. - 1.;
  o = vec4(pow(max(col * (1. - .15 * dot(q, q)), 0.), vec3(.4545)), 1);
}`);
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const uR = gl.getUniformLocation(prog, 'R'), uC = gl.getUniformLocation(prog, 'C');
let yaw = .32, pit = .2, dist = 1.58, drag = false, px = 0, py = 0;
cv.onpointerdown = e => { drag = true; px = e.clientX; py = e.clientY; cv.setPointerCapture(e.pointerId); };
cv.onpointerup = cv.onpointercancel = () => { drag = false; };
cv.onpointermove = e => {
  if (!drag) return;
  yaw -= (e.clientX - px) * .007;
  pit = Math.max(-1.05, Math.min(1.15, pit + (e.clientY - py) * .007));
  px = e.clientX; py = e.clientY;
};
cv.addEventListener('wheel', e => {
  e.preventDefault();
  dist = Math.min(7, Math.max(1.05, dist * Math.exp(e.deltaY * .001)));
}, { passive: false });
cv.oncontextmenu = e => e.preventDefault();
function fit() {
  const d = Math.min(devicePixelRatio || 1, 2);
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
  cv.width = Math.max(1, w * d | 0);
  cv.height = Math.max(1, h * d | 0);
  gl.viewport(0, 0, cv.width, cv.height);
}
addEventListener('resize', fit);
fit();
(function frame() {
  gl.uniform2f(uR, cv.width, cv.height);
  gl.uniform3f(uC, yaw, pit, dist);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  requestAnimationFrame(frame);
})();
