const canvas = document.getElementById("gl");
const gl = canvas.getContext("webgl2", { antialias: true });
const prog = gl.createProgram();
for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec3 aC;
uniform mat4 uV, uP;
out vec3 vN, vW, vC;
void main() {
  vW = aP; vN = aN; vC = aC;
  gl_Position = uP * uV * vec4(aP, 1.0);
}`], [gl.FRAGMENT_SHADER, `#version 300 es
precision mediump float;
in vec3 vN, vW, vC;
uniform vec3 uEye;
out vec4 o;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 L = normalize(vec3(0.4, 0.85, 0.5));
  float d = max(dot(N, L), 0.0);
  float s = pow(max(dot(normalize(L + V), N), 0.0), 36.0);
  o = vec4(vC * (0.3 + d * 0.72) + s * vec3(0.5), 1.0);
}`]]) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  gl.attachShader(prog, sh);
}
gl.linkProgram(prog);
gl.useProgram(prog);
const uV = gl.getUniformLocation(prog, "uV");
const uP = gl.getUniformLocation(prog, "uP");
const uEye = gl.getUniformLocation(prog, "uEye");
const pos = [], nor = [], col = [];
const push = (p, n, c) => { pos.push(...p); nor.push(...n); col.push(...c); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nr = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const tri = (a, b, c, k) => {
  const n = nr(cr(sub(b, a), sub(c, a)));
  push(a, n, k); push(b, n, k); push(c, n, k);
};
function sphere(cx, cy, cz, rx, ry, rz, k, seg = 12, ring = 8) {
  for (let i = 0; i < ring; i++) {
    const t0 = i / ring * Math.PI, t1 = (i + 1) / ring * Math.PI;
    for (let j = 0; j < seg; j++) {
      const p0 = j / seg * 6.2832, p1 = (j + 1) / seg * 6.2832;
      const v = (t, p) => [cx + rx * Math.sin(t) * Math.cos(p), cy + ry * Math.cos(t), cz + rz * Math.sin(t) * Math.sin(p)];
      const n = (t, p) => nr([Math.sin(t) * Math.cos(p) / rx, Math.cos(t) / ry, Math.sin(t) * Math.sin(p) / rz]);
      const A = v(t0, p0), B = v(t1, p0), C = v(t1, p1), D = v(t0, p1);
      push(A, n(t0, p0), k); push(B, n(t1, p0), k); push(C, n(t1, p1), k);
      push(A, n(t0, p0), k); push(C, n(t1, p1), k); push(D, n(t0, p1), k);
    }
  }
}
function cone(base, tip, rad, k) {
  const axis = nr(sub(tip, base));
  const x = nr(cr(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const y = nr(cr(axis, x)), ring = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * 6.2832;
    ring.push([
      base[0] + (x[0] * Math.cos(a) + y[0] * Math.sin(a)) * rad,
      base[1] + (x[1] * Math.cos(a) + y[1] * Math.sin(a)) * rad,
      base[2] + (x[2] * Math.cos(a) + y[2] * Math.sin(a)) * rad
    ]);
  }
  for (let i = 0; i < 3; i++) {
    tri(ring[i], ring[(i + 1) % 3], tip, k);
    tri(ring[(i + 1) % 3], ring[i], base, k);
  }
}
function box(c, s, k, ay = 0, az = 0) {
  const cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  const R = (p) => {
    const x = p[0] * cz - p[1] * sz, y = p[0] * sz + p[1] * cz, z = p[2];
    return [c[0] + x * cy + z * sy, c[1] + y, c[2] - x * sy + z * cy];
  };
  const [hx, hy, hz] = s;
  const v = [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]].map(R);
  for (const q of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]]) {
    tri(v[q[0]], v[q[1]], v[q[2]], k);
    tri(v[q[0]], v[q[2]], v[q[3]], k);
  }
}
const Y = [1, 0.8, 0.12], O = [0.95, 0.42, 0.06], P = [1, 0.45, 0.55], K = [0.05, 0.04, 0.04], W = [1, 1, 1];
sphere(0, 0, 0, 1, 0.98, 0.9, Y, 18, 12);
cone([-0.55, 0.62, -0.02], [-0.72, 1.26, 0], 0.36, Y);
cone([0.55, 0.62, -0.02], [0.72, 1.26, 0], 0.36, Y);
cone([-0.52, 0.72, 0.12], [-0.64, 1.1, 0.16], 0.16, P);
cone([0.52, 0.72, 0.12], [0.64, 1.1, 0.16], 0.16, P);
box([0, 0.55, 0.78], [0.045, 0.2, 0.035], O);
box([-0.15, 0.52, 0.74], [0.04, 0.16, 0.03], O, 0, 0.4);
box([0.15, 0.52, 0.74], [0.04, 0.16, 0.03], O, 0, -0.4);
sphere(-0.32, 0.08, 0.78, 0.15, 0.19, 0.09, K, 10, 8);
sphere(0.32, 0.08, 0.78, 0.15, 0.19, 0.09, K, 10, 8);
sphere(-0.24, 0.16, 0.86, 0.04, 0.04, 0.025, W, 6, 4);
sphere(0.4, 0.16, 0.86, 0.04, 0.04, 0.025, W, 6, 4);
cone([0, -0.12, 0.8], [0, -0.26, 0.98], 0.09, P);
for (let i = 0; i <= 10; i++) {
  const t = i / 10 * Math.PI;
  sphere(Math.cos(t) * 0.32, -0.46 + Math.sin(t) * 0.1, 0.82, 0.038, 0.03, 0.028, K, 5, 3);
}
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
  box([s * 0.84, -0.14 - i * 0.02, 0.66], [0.36, 0.012, 0.012], K, s * 0.2, s * (i - 1) * 0.16);
}
for (const [loc, data] of [[0, pos], [1, nor], [2, col]]) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
}
gl.enable(gl.DEPTH_TEST);
let yaw = 0.18, pitch = 0.08, dist = 3.35, down = false, lx = 0, ly = 0;
canvas.addEventListener("pointerdown", (e) => { down = true; lx = e.clientX; ly = e.clientY; });
addEventListener("pointerup", () => { down = false; });
addEventListener("pointermove", (e) => {
  if (!down) return;
  yaw += (e.clientX - lx) * 0.01;
  pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - ly) * 0.01));
  lx = e.clientX; ly = e.clientY;
});
canvas.addEventListener("wheel", (e) => {
  dist = Math.max(1.8, Math.min(8, dist + Math.sign(e.deltaY) * 0.16));
  e.preventDefault();
}, { passive: false });
function frame() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = Math.max(1, w * dpr | 0), H = Math.max(1, h * dpr | 0);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H);
  gl.clearColor(0.58, 0.76, 0.95, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const aspect = W / H, fit = dist * Math.max(1, 1 / aspect);
  const cp = Math.cos(pitch), eye = [Math.sin(yaw) * cp * fit, Math.sin(pitch) * fit, Math.cos(yaw) * cp * fit];
  const f = nr([-eye[0], -eye[1], -eye[2]]), s = nr(cr(f, [0, 1, 0])), u = cr(s, f);
  const t = 1 / Math.tan(0.4), n = 0.1, far = 30;
  gl.uniformMatrix4fv(uV, false, new Float32Array([
    s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0,
    -(s[0] * eye[0] + s[1] * eye[1] + s[2] * eye[2]),
    -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]),
    f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1
  ]));
  gl.uniformMatrix4fv(uP, false, new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]));
  gl.uniform3fv(uEye, eye);
  gl.drawArrays(gl.TRIANGLES, 0, pos.length / 3);
  requestAnimationFrame(frame);
}
frame();
