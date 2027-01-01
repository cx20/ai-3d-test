const cv = document.getElementById("gl"), gl = cv.getContext("webgl2", { antialias: true });
cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;display:block;touch-action:none";
const prog = gl.createProgram();
const vs = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 M,V,P; out vec3 vP,vN;
void main(){ vec4 w=M*vec4(aP,1.0); vP=w.xyz; vN=mat3(transpose(inverse(M)))*aN; gl_Position=P*V*w; }`;
const fs = `#version 300 es
precision highp float; in vec3 vP,vN; uniform vec3 col,eye; uniform float em,al,sh; out vec4 o;
void main(){
  if(al<1.0){ o=vec4(0.18,0.22,0.28,al); return; }
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 sun=normalize(vec3(0.42,0.88,0.3)), lp=vec3(1.62,0.48,0.72), v=normalize(eye-vP), ld=lp-vP;
  float diff=clamp((dot(n,sun)+0.25)/1.25,0.0,1.0);
  float lamp=max(dot(n,normalize(ld)),0.0)/(1.0+dot(ld,ld)*1.5);
  float spec=pow(max(dot(reflect(-sun,n),v),0.0),40.0)*sh;
  vec3 amb=mix(vec3(0.28,0.32,0.4),vec3(0.68,0.72,0.76),n.y*0.5+0.5)*col;
  vec3 c=amb+col*diff*0.8+vec3(1.0,0.7,0.35)*lamp*1.8+vec3(spec);
  float h=fract(sin(dot(floor(vP*15.0),vec3(12.9,78.2,45.1)))*43758.5);
  o=vec4(c+col*em+step(0.975,h)*step(1.55,col.r+col.b)*0.4,1.0);
}`;
for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
  const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(prog, sh);
}
gl.linkProgram(prog); gl.useProgram(prog);
const U = {};
for (const k of ["M", "V", "P", "col", "eye", "em", "al", "sh"]) U[k] = gl.getUniformLocation(prog, k);
function mesh(kind) {
  const p = [], n = [], ix = [], S = 16, add = (x, y, z, nx, ny, nz) => { p.push(x, y, z); n.push(nx, ny, nz); };
  const grid = (rows) => { for (let y = 0; y < rows; y++) for (let x = 0; x < S; x++) { const a = y * (S + 1) + x; ix.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } };
  if (kind === 0) {
    for (let y = 0; y <= 12; y++) { const th = y / 12 * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let x = 0; x <= S; x++) { const ph = x / S * 6.2831853, c = Math.cos(ph), s = Math.sin(ph); add(st * c, ct, st * s, st * c, ct, st * s); } }
    grid(12);
  } else if (kind < 3) {
    for (let y = 0; y <= 1; y++) { const rad = kind === 2 ? 1 - y : 1, ny = kind === 2 ? 0.45 : 0, nl = Math.hypot(1, ny);
      for (let x = 0; x <= S; x++) { const ph = x / S * 6.2831853, c = Math.cos(ph), s = Math.sin(ph); add(rad * c, y * 2 - 1, rad * s, c / nl, ny / nl, s / nl); } }
    grid(1);
    const cap = (y, dir, rad) => { const b = p.length / 3; add(0, y, 0, 0, dir, 0);
      for (let x = 0; x <= S; x++) add(Math.cos(x / S * 6.2831853) * rad, y, Math.sin(x / S * 6.2831853) * rad, 0, dir, 0);
      for (let x = 0; x < S; x++) ix.push(b, b + 1 + x + (dir < 0), b + 1 + x + (dir > 0)); };
    cap(-1, -1, 1); if (kind === 1) cap(1, 1, 1);
  } else {
    const C = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    [[0,1,2,3],[5,6,7,4],[0,4,5,1],[3,2,6,7],[4,0,3,7],[1,5,6,2]].forEach((f, i) => {
      const b = p.length / 3, nm = [[0,0,-1],[0,0,1],[0,-1,0],[0,1,0],[-1,0,0],[1,0,0]][i];
      f.forEach((id) => add(C[id][0], C[id][1], C[id][2], nm[0], nm[1], nm[2])); ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
  }
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  const buf = (d, loc) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); };
  buf(p, 0); buf(n, 1);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  return { va, n: ix.length };
}
const ID = () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
const T = (x, y, z) => { const m = ID(); m[12] = x; m[13] = y; m[14] = z; return m; };
const S = (x, y, z) => { const m = ID(); m[0] = x; m[5] = y; m[10] = z; return m; };
function R(ax, ay, az) {
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az), X = ID(), Y = ID(), Z = ID();
  X[5] = cx; X[6] = sx; X[9] = -sx; X[10] = cx; Y[0] = cy; Y[2] = -sy; Y[8] = sy; Y[10] = cy; Z[0] = cz; Z[1] = sz; Z[4] = -sz; Z[5] = cz;
  return mul(Z, mul(Y, X));
}
function look(ex, ey, ez, ax, ay, az) {
  let fx = ax - ex, fy = ay - ey, fz = az - ez, L = Math.hypot(fx, fy, fz); fx /= L; fy /= L; fz /= L;
  let sx = -fz, sy = 0, sz = fx; L = Math.hypot(sx, sz) || 1; sx /= L; sz /= L;
  const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx;
  return new Float32Array([sx, ux, -fx, 0, sy, uy, -fy, 0, sz, uz, -fz, 0, -(sx * ex + sy * ey + sz * ez), -(ux * ex + uy * ey + uz * ez), fx * ex + fy * ey + fz * ez, 1]);
}
function persp(fovy, aspect, n, f) { const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16); m[0] = t / aspect; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; }
const sph = mesh(0), cyl = mesh(1), con = mesh(2), box = mesh(3), parts = [];
function add(g, x, y, z, sx, sy, sz, col, ax = 0, ay = 0, az = 0, em = 0, sh = 0.06, al = 1) {
  parts.push({ g, m: mul(T(x, y, z), mul(R(ax, ay, az), S(sx, sy, sz))), col, em, sh, al });
}
const W = [0.95, 0.97, 0.99], K = [0.1, 0.09, 0.08], RED = [0.76, 0.08, 0.1], BR = [0.36, 0.22, 0.11], OR = [0.95, 0.42, 0.07], GN = [0.11, 0.36, 0.15], MT = [0.26, 0.2, 0.15], HK = [0.05, 0.05, 0.055];
add(box, 0, -0.1, 0, 28, 0.1, 28, W, 0, 0, 0, 0, 0.02);
add(sph, 0, 0.025, 0.05, 1.2, 0.012, 1.0, K, 0, 0, 0, 0, 0, 0.36);
add(sph, 0, 0.9, 0, 1, 0.9, 1, W, 0, 0, 0, 0, 0.1);
add(sph, 0, 2.2, 0, 0.72, 0.66, 0.72, W, 0, 0, 0, 0, 0.1);
add(sph, 0, 3.14, 0, 0.48, 0.45, 0.48, W, 0, 0, 0, 0, 0.12);
add(cyl, 0, 3.56, 0, 0.7, 0.028, 0.7, HK, 0.05, 0, -0.08, 0, 0.45);
add(cyl, 0, 3.82, 0, 0.36, 0.23, 0.36, HK, 0.05, 0, -0.08, 0, 0.5);
add(cyl, 0, 3.66, 0, 0.372, 0.045, 0.372, RED, 0.05, 0, -0.08, 0, 0.25);
add(cyl, 0, 2.76, 0, 0.56, 0.06, 0.56, RED, 0.12, 0.25, 0.1, 0, 0.18);
add(box, 0.26, 2.36, 0.38, 0.065, 0.34, 0.028, RED, 0.3, 0.15, 0.1);
add(box, 0.4, 2.46, 0.16, 0.05, 0.26, 0.026, RED, 0.1, -0.4, 0.35);
add(sph, -0.15, 3.24, 0.39, 0.052, 0.048, 0.04, K);
add(sph, 0.16, 3.24, 0.39, 0.048, 0.052, 0.04, K);
for (let i = -2; i <= 2; i++) add(sph, Math.sin(i * 0.33) * 0.16, 2.9 + i * i * 0.02, 0.36, 0.036, 0.03, 0.028, K);
add(con, 0, 3.12, 0.56, 0.075, 0.26, 0.075, OR, Math.PI / 2, 0, 0, 0, 0.1);
add(sph, 0, 2.24, 0.64, 0.06, 0.06, 0.045, K);
add(sph, 0, 1.84, 0.66, 0.065, 0.065, 0.048, K);
add(sph, 0, 1.4, 0.84, 0.07, 0.07, 0.05, K);
add(cyl, -0.98, 2.22, 0.06, 0.034, 0.56, 0.034, BR, 0.1, 0, 1.15, 0, 0.04);
add(cyl, 0.98, 2.22, 0.06, 0.034, 0.56, 0.034, BR, 0.1, 0, -1.15, 0, 0.04);
add(cyl, -1.4, 2.58, 0.1, 0.02, 0.18, 0.02, BR, 0.7, 0.2, 0.45);
add(cyl, 1.4, 2.58, 0.1, 0.02, 0.18, 0.02, BR, 0.7, -0.2, -0.45);
add(cyl, -2.05, 0.32, -0.25, 0.09, 0.32, 0.09, BR, 0, 0, 0, 0, 0.04);
add(con, -2.05, 1.02, -0.25, 0.85, 0.55, 0.85, GN);
add(con, -2.05, 1.75, -0.25, 0.6, 0.46, 0.6, GN);
add(con, -2.05, 2.38, -0.25, 0.36, 0.38, 0.36, GN);
add(sph, -2.05, 1.38, -0.25, 0.55, 0.07, 0.55, W, 0, 0, 0, 0, 0.03);
add(sph, -2.05, 2.05, -0.25, 0.38, 0.06, 0.38, W, 0, 0, 0, 0, 0.03);
add(sph, -2.05, 2.64, -0.25, 0.2, 0.05, 0.2, W, 0, 0, 0, 0, 0.03);
add(sph, -2.05, 0.02, -0.25, 0.75, 0.01, 0.6, K, 0, 0, 0, 0, 0, 0.3);
add(box, 1.62, 0.06, 0.72, 0.18, 0.045, 0.18, MT, 0, 0, 0, 0, 0.35);
add(box, 1.62, 0.3, 0.72, 0.11, 0.15, 0.11, [1, 0.64, 0.24], 0, 0, 0, 0.8, 0.2);
add(box, 1.62, 0.3, 0.72, 0.125, 0.022, 0.125, MT, 0, 0, 0, 0, 0.4);
add(con, 1.62, 0.5, 0.72, 0.15, 0.09, 0.15, MT, 0, 0, 0, 0, 0.3);
add(box, 1.5, 0.46, 0.72, 0.016, 0.12, 0.016, MT);
add(box, 1.74, 0.46, 0.72, 0.016, 0.12, 0.016, MT);
add(box, 1.62, 0.58, 0.72, 0.13, 0.016, 0.016, MT);
add(sph, 1.62, 0.02, 0.72, 0.28, 0.01, 0.22, K, 0, 0, 0, 0, 0, 0.34);
let yaw = 0.22, pit = 0.34, zoom = 1, drag = 0, lx = 0, ly = 0;
cv.onpointerdown = (e) => { drag = 1; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
cv.onpointerup = cv.onpointercancel = () => { drag = 0; };
cv.onpointermove = (e) => { if (!drag) return; yaw += (e.clientX - lx) * 0.007; pit = Math.max(0.06, Math.min(1.15, pit + (e.clientY - ly) * 0.007)); lx = e.clientX; ly = e.clientY; };
cv.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.55, Math.min(2.8, zoom + e.deltaY * (e.deltaMode === 1 ? 0.08 : 0.0012))); }, { passive: false });
gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0.56, 0.7, 0.82, 1);
function frame() {
  const dpr = Math.min(devicePixelRatio || 1, 2), Wd = Math.max(1, (cv.clientWidth * dpr) | 0), Hd = Math.max(1, (cv.clientHeight * dpr) | 0);
  if (cv.width !== Wd || cv.height !== Hd) { cv.width = Wd; cv.height = Hd; }
  gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const aspect = cv.width / Math.max(1, cv.height), t = Math.tan(0.42), dist = Math.max(2.55 / t, 3.2 / (t * aspect)) * zoom;
  const ay = 1.9, cp = Math.cos(pit), sp = Math.sin(pit), ex = dist * cp * Math.sin(yaw), ey = ay + dist * sp, ez = dist * cp * Math.cos(yaw);
  gl.uniformMatrix4fv(U.V, false, look(ex, ey, ez, 0, ay, 0));
  gl.uniformMatrix4fv(U.P, false, persp(0.84, aspect, 0.05, 90));
  gl.uniform3f(U.eye, ex, ey, ez);
  for (const o of parts) {
    gl.uniformMatrix4fv(U.M, false, o.m); gl.uniform3fv(U.col, o.col); gl.uniform1f(U.em, o.em); gl.uniform1f(U.al, o.al); gl.uniform1f(U.sh, o.sh);
    gl.bindVertexArray(o.g.va); gl.drawElements(gl.TRIANGLES, o.g.n, gl.UNSIGNED_SHORT, 0);
  }
  requestAnimationFrame(frame);
}
frame();
