const c = document.getElementById('gl');
const gl = c.getContext('webgl2', { antialias: false });
c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none';
document.documentElement.style.margin = document.body.style.margin = '0';
document.body.style.overflow = 'hidden';

const vs = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fs = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uCam, uTar;
out vec4 o;

float box(vec3 p, vec3 b){
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
float rbox(vec3 p, vec3 b, float r){ return box(p, b) - r; }
float cylX(vec3 p, float h, float r){
  vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
vec2 u2(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

vec2 map(vec3 p){
  float body = rbox(p - vec3(0.0, 0.46, 0.02), vec3(0.70, 0.16, 1.38), 0.12);
  body = min(body, rbox(p - vec3(0.0, 0.84, -0.20), vec3(0.58, 0.20, 0.64), 0.09));
  float glass = rbox(p - vec3(0.0, 0.96, -0.16), vec3(0.64, 0.13, 0.50), 0.04);
  glass = max(glass, 0.84 - p.y);
  glass = max(glass, p.y - 1.12);
  float wf = max(rbox(p - vec3(0.0, 0.90, 0.46), vec3(0.50, 0.11, 0.14), 0.03), 0.74 - p.y);
  float wr = max(rbox(p - vec3(0.0, 0.92, -0.90), vec3(0.46, 0.09, 0.10), 0.03), 0.76 - p.y);
  vec2 r = vec2(body, 1.0);
  r = u2(r, vec2(glass, 2.0));
  r = u2(r, vec2(wf, 2.0));
  r = u2(r, vec2(wr, 2.0));
  for(int i = 0; i < 4; i++){
    float s = float(i);
    float sx = s < 2.0 ? 1.0 : -1.0;
    float sz = mod(s, 2.0) < 0.5 ? 1.02 : -1.08;
    vec3 q = p - vec3(sx * 0.80, 0.30, sz);
    r.x = max(r.x, -cylX(p - vec3(sx * 0.62, 0.30, sz), 0.28, 0.36));
    r = u2(r, vec2(cylX(q, 0.11, 0.30), 3.0));
    r = u2(r, vec2(cylX(q, 0.13, 0.16), 4.0));
  }
  r = u2(r, vec2(rbox(p - vec3( 0.46, 0.50, 1.56), vec3(0.13, 0.055, 0.03), 0.02), 5.0));
  r = u2(r, vec2(rbox(p - vec3(-0.46, 0.50, 1.56), vec3(0.13, 0.055, 0.03), 0.02), 5.0));
  r = u2(r, vec2(rbox(p - vec3( 0.48, 0.54, -1.50), vec3(0.14, 0.05, 0.03), 0.02), 6.0));
  r = u2(r, vec2(rbox(p - vec3(-0.48, 0.54, -1.50), vec3(0.14, 0.05, 0.03), 0.02), 6.0));
  return r;
}

vec3 nrm(vec3 p){
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x,
                        map(p + e.yxy).x - map(p - e.yxy).x,
                        map(p + e.yyx).x - map(p - e.yyx).x));
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec3 ro = uCam;
  vec3 ww = normalize(uTar - ro);
  vec3 uu = normalize(cross(vec3(0.0, 1.0, 0.0), ww));
  vec3 vv = cross(ww, uu);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.9 * ww);
  vec3 col = mix(vec3(0.50, 0.58, 0.70), vec3(0.86, 0.89, 0.93), clamp(uv.y + 0.35, 0.0, 1.0));
  float gt = rd.y < -1e-4 ? -ro.y / rd.y : 1e5;
  if(gt < 40.0){
    vec3 g = ro + rd * gt;
    float sh = smoothstep(1.55, 0.2, length(g.xz / vec2(1.15, 2.0)));
    vec3 gc = vec3(0.46, 0.48, 0.51) * mix(1.0, 0.30, sh);
    col = mix(gc, col, smoothstep(10.0, 26.0, gt));
  }
  float t = 0.0; vec2 h; bool hit = false;
  for(int i = 0; i < 80; i++){
    h = map(ro + rd * t);
    if(h.x < 0.001){ hit = true; break; }
    t += h.x;
    if(t > 28.0) break;
  }
  if(hit && t < gt){
    vec3 p = ro + rd * t;
    vec3 n = nrm(p);
    vec3 l = normalize(vec3(0.45, 0.9, 0.3));
    float ndl = clamp(dot(n, l), 0.0, 1.0);
    float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
    float id = h.y;
    vec3 base = vec3(0.14, 0.36, 0.72);
    if(id > 1.5 && id < 2.5) base = vec3(0.62, 0.78, 0.86);
    else if(id > 2.5 && id < 3.5) base = vec3(0.07, 0.07, 0.08);
    else if(id > 3.5 && id < 4.5) base = vec3(0.75, 0.77, 0.80);
    else if(id > 4.5 && id < 5.5) base = vec3(1.0, 0.96, 0.78);
    else if(id > 5.5) base = vec3(0.75, 0.08, 0.06);
    if(id < 1.5 && n.y > 0.7) base = mix(base, vec3(0.22, 0.48, 0.86), 0.45);
    float ao = clamp(map(p + n * 0.1).x / 0.1, 0.25, 1.0);
    col = base * (0.25 + 0.75 * ndl) * ao + fres * 0.12;
    vec3 hh = normalize(l - rd);
    col += pow(clamp(dot(n, hh), 0.0, 1.0), 48.0) * (id < 2.5 ? 0.35 : 0.12);
    if(id > 4.5 && id < 5.5) col += vec3(0.65, 0.55, 0.25);
    if(id > 5.5) col += vec3(0.55, 0.04, 0.02);
  }
  o = vec4(pow(max(col, 0.0), vec3(0.85)), 1.0);
}`;

function mk(type, src){
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(prog);
gl.useProgram(prog);
gl.bindVertexArray(gl.createVertexArray());
const uRes = gl.getUniformLocation(prog, 'uRes');
const uCam = gl.getUniformLocation(prog, 'uCam');
const uTar = gl.getUniformLocation(prog, 'uTar');

let yaw = 0.72, pitch = 0.36, dist = 9.0;
const tar = [0, 0.5, 0];
let drag = false, lx = 0, ly = 0;
c.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); });
c.addEventListener('pointerup', () => { drag = false; });
c.addEventListener('pointercancel', () => { drag = false; });
c.addEventListener('pointermove', e => {
  if(!drag) return;
  yaw += (e.clientX - lx) * 0.01;
  pitch = Math.min(1.15, Math.max(0.08, pitch + (e.clientY - ly) * 0.008));
  lx = e.clientX; ly = e.clientY;
});
c.addEventListener('wheel', e => {
  e.preventDefault();
  dist = Math.min(18, Math.max(3.5, dist + e.deltaY * 0.008));
}, { passive: false });

function frame(){
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  const W = Math.max(1, w * dpr | 0), H = Math.max(1, h * dpr | 0);
  if(c.width !== W || c.height !== H){ c.width = W; c.height = H; gl.viewport(0, 0, W, H); }
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  gl.uniform2f(uRes, c.width, c.height);
  gl.uniform3f(uCam, tar[0] + dist * cp * sy, tar[1] + dist * sp, tar[2] + dist * cp * cy);
  gl.uniform3f(uTar, tar[0], tar[1], tar[2]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  requestAnimationFrame(frame);
}
frame();
