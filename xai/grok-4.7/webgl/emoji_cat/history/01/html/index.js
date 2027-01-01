const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true });
canvas.style.touchAction = 'none';

const vs = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
uniform mat4 uMVP, uM;
out vec3 vN, vW;
void main() {
  vW = (uM * vec4(aPos, 1.0)).xyz;
  vN = mat3(uM) * aNrm;
  gl_Position = uMVP * vec4(aPos, 1.0);
}`;
const fs = `#version 300 es
precision mediump float;
in vec3 vN, vW;
uniform vec3 uCol, uEye;
uniform float uSpec;
out vec4 frag;
void main() {
  vec3 n = normalize(vN);
  vec3 l = normalize(vec3(0.4, 0.85, 0.5));
  float d = max(dot(n, l), 0.0);
  float fill = max(dot(n, normalize(vec3(-0.45, 0.2, 0.55))), 0.0);
  float s = pow(max(dot(normalize(uEye - vW), reflect(-l, n)), 0.0), 42.0) * uSpec;
  frag = vec4(uCol * (0.24 + 0.66 * d + 0.16 * fill) + vec3(1.0, 0.98, 0.92) * s, 1.0);
}`;

function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
gl.linkProgram(prog);
gl.useProgram(prog);
const uMVP = gl.getUniformLocation(prog, 'uMVP');
const uM = gl.getUniformLocation(prog, 'uM');
const uCol = gl.getUniformLocation(prog, 'uCol');
const uEye = gl.getUniformLocation(prog, 'uEye');
const uSpec = gl.getUniformLocation(prog, 'uSpec');

const I = () => Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
const S = (x, y, z) => { const m = I(); m[0] = x; m[5] = y; m[10] = z; return m; };
const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };

function upload(p, n, ix) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = (data, loc) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  };
  buf(p, 0); buf(n, 1);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  return { vao, n: ix.length };
}
function makeSphere(st, sl) {
  const p = [], n = [], ix = [];
  for (let y = 0; y <= st; y++) {
    const v = y / st * Math.PI, cv = Math.cos(v), sv = Math.sin(v);
    for (let x = 0; x <= sl; x++) {
      const u = x / sl * Math.PI * 2;
      const nx = sv * Math.cos(u), ny = cv, nz = sv * Math.sin(u);
      n.push(nx, ny, nz); p.push(nx, ny, nz);
    }
  }
  const row = sl + 1;
  for (let y = 0; y < st; y++) for (let x = 0; x < sl; x++) {
    const a = y * row + x, b = a + row;
    ix.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return upload(p, n, ix);
}
function makeCone(seg) {
  const p = [0, 1, 0], n = [0, 1, 0], ix = [];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const L = Math.hypot(c, 0.5, s);
    p.push(c, 0, s); n.push(c / L, 0.5 / L, s / L);
  }
  const base = p.length / 3;
  p.push(0, 0, 0); n.push(0, -1, 0);
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    p.push(Math.cos(a), 0, Math.sin(a)); n.push(0, -1, 0);
  }
  for (let i = 0; i < seg; i++) {
    ix.push(0, i + 1, i + 2, base, base + 2 + i, base + 1 + i);
  }
  return upload(p, n, ix);
}
function makeBox() {
  const faces = [
    [[1, 0, 0], [1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]],
    [[-1, 0, 0], [-1, -1, 1], [-1, -1, -1], [-1, 1, -1], [-1, 1, 1]],
    [[0, 1, 0], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]],
    [[0, -1, 0], [-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]],
    [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[0, 0, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]
  ];
  const p = [], n = [], ix = [];
  faces.forEach((f, i) => {
    for (let k = 1; k <= 4; k++) { p.push(...f[k]); n.push(...f[0]); }
    const o = i * 4;
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  return upload(p, n, ix);
}

const sph = makeSphere(12, 16), cone = makeCone(12), box = makeBox();
const Y = [1, 0.78, 0.18], P = [1, 0.55, 0.68], O = [0.95, 0.42, 0.08];
const parts = [];
const add = (mesh, col, m, spec) => parts.push({ mesh, col, m, spec });
add(sph, Y, I(), 0.22);
for (const s of [-1, 1]) {
  const R = Rz(s * -0.55);
  add(cone, Y, mul(T(s * 0.46, 0.66, -0.02), mul(R, S(0.4, 0.58, 0.2))), 0.18);
  add(cone, P, mul(T(s * 0.46, 0.76, 0.07), mul(R, S(0.2, 0.3, 0.08))), 0.2);
  add(sph, [0.04, 0.04, 0.05], mul(T(s * 0.32, 0.08, 0.78), S(0.18, 0.2, 0.15)), 0.95);
  add(sph, [1, 1, 1], mul(T(s * 0.38, 0.16, 0.9), S(0.05, 0.05, 0.035)), 0.2);
}
add(sph, P, mul(T(0, -0.16, 0.9), S(0.11, 0.08, 0.08)), 0.4);
[[0, 0.52, 0.2, 0], [-0.2, 0.45, 0.14, 0.5], [0.2, 0.45, 0.14, -0.5]].forEach(([x, y, sy, rz]) => {
  const z = Math.sqrt(Math.max(0.15, 1 - x * x - y * y)) * 0.97;
  add(box, O, mul(T(x, y, z), mul(Rz(rz), mul(Rx(-0.5), S(0.045, sy, 0.028)))), 0.15);
});
for (let i = -4; i <= 4; i++) {
  const t = i / 4, x = t * 0.36, y = -0.32 - 0.15 * (1 - t * t);
  const z = Math.sqrt(Math.max(0.08, 1 - x * x - y * y)) * 0.98;
  add(box, [0.4, 0.14, 0.12], mul(T(x, y, z), mul(Rz(-t * 0.35), S(0.05, 0.02, 0.03))), 0.08);
}
for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
  const y = -0.05 + i * 0.12;
  add(box, [0.28, 0.14, 0.08], mul(T(s * 0.98, y, 0.62), mul(Rz(s * i * 0.2), S(0.4, 0.012, 0.012))), 0.05);
}

let yaw = 0.35, pitch = 0.16, dist = 3.9, drag = false, lx = 0, ly = 0;
canvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', () => { drag = false; });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  yaw += (e.clientX - lx) * 0.01;
  pitch = Math.max(-1.15, Math.min(1.15, pitch + (e.clientY - ly) * 0.01));
  lx = e.clientX; ly = e.clientY;
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  dist = Math.max(2.1, Math.min(9, dist * (e.deltaY > 0 ? 1.08 : 0.92)));
}, { passive: false });

gl.enable(gl.DEPTH_TEST);
gl.clearColor(0.55, 0.74, 0.9, 1);
function frame() {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const W = Math.max(1, w * dpr), H = Math.max(1, h * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const aspect = W / H;
  const fov = aspect < 1 ? 2 * Math.atan(Math.tan(0.37) / aspect) : 0.74;
  const t = 1 / Math.tan(fov / 2), P = new Float32Array(16);
  P[0] = t / aspect; P[5] = t; P[10] = -1.002; P[11] = -1; P[14] = -0.2002;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const eye = [sy * cp * dist, sp * dist, cy * cp * dist];
  let fx = -eye[0], fy = -eye[1], fz = -eye[2], fl = Math.hypot(fx, fy, fz);
  fx /= fl; fy /= fl; fz /= fl;
  let sx = -fz, sz = fx, sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
  const ux = -sz * fy, uy = sz * fx - sx * fz, uz = sx * fy;
  const V = new Float32Array(16);
  V[0] = sx; V[1] = ux; V[2] = -fx; V[4] = 0; V[5] = uy; V[6] = -fy;
  V[8] = sz; V[9] = uz; V[10] = -fz; V[15] = 1;
  V[12] = -(sx * eye[0] + sz * eye[2]);
  V[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]);
  V[14] = fx * eye[0] + fy * eye[1] + fz * eye[2];
  const VP = mul(P, V);
  gl.uniform3fv(uEye, eye);
  for (const part of parts) {
    gl.uniformMatrix4fv(uM, false, part.m);
    gl.uniformMatrix4fv(uMVP, false, mul(VP, part.m));
    gl.uniform3fv(uCol, part.col);
    gl.uniform1f(uSpec, part.spec);
    gl.bindVertexArray(part.mesh.vao);
    gl.drawElements(gl.TRIANGLES, part.mesh.n, gl.UNSIGNED_SHORT, 0);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
