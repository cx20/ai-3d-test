const cvs = document.getElementById('gpu');
const fail = (m) => {
  const p = document.createElement('p');
  p.textContent = m;
  p.style.cssText = 'font:16px/1.5 sans-serif;padding:24px;color:#222';
  document.body.replaceChildren(p);
};
if (!navigator.gpu) fail('WebGPU 非対応のブラウザです。最新の Chrome または Edge で開いてください。');
else main();

async function main() {
  const device = await (await navigator.gpu.requestAdapter())?.requestDevice();
  if (!device) return fail('WebGPU の初期化に失敗しました。対応ブラウザで再度開いてください。');
  cvs.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none';
  const ctx = cvs.getContext('webgpu'), format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });

  const V = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => sc(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const tri = (a, b, c, col) => {
    const n = norm(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) V.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]);
  };
  const sph = (r, o, col, sl = 16, st = 12) => {
    for (let i = 0; i < st; i++) for (let j = 0; j < sl; j++) {
      const v = (t, p) => add(o, [r * Math.sin(t) * Math.cos(p), r * Math.cos(t), r * Math.sin(t) * Math.sin(p)]);
      const t0 = Math.PI * i / st, t1 = Math.PI * (i + 1) / st, p0 = 6.2832 * j / sl, p1 = 6.2832 * (j + 1) / sl;
      tri(v(t0, p0), v(t1, p0), v(t1, p1), col);
      tri(v(t0, p0), v(t1, p1), v(t0, p1), col);
    }
  };
  const cone = (r, h, o, tilt, col, n = 12) => {
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const xf = (p) => add(o, [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]);
    for (let i = 0; i < n; i++) {
      const a = 6.2832 * i / n, b = 6.2832 * (i + 1) / n;
      const q = (t) => [r * Math.cos(t), 0, r * Math.sin(t)];
      tri(xf([0, h, 0]), xf(q(a)), xf(q(b)), col);
      tri(xf([0, 0, 0]), xf(q(b)), xf(q(a)), col);
    }
  };
  const cyl = (r, a, b, col, n = 6) => {
    const d = sub(b, a), x = norm(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), y = norm(cross(d, x));
    const ring = (base, t) => add(base, add(sc(x, Math.cos(t) * r), sc(y, Math.sin(t) * r)));
    for (let i = 0; i < n; i++) {
      const t0 = 6.2832 * i / n, t1 = 6.2832 * (i + 1) / n;
      const p0 = ring(a, t0), p1 = ring(a, t1), p2 = ring(b, t0), p3 = ring(b, t1);
      tri(p0, p2, p1, col); tri(p1, p2, p3, col);
    }
  };

  const Y = [1, 0.84, 0.16], P = [1, 0.52, 0.66], O = [0.96, 0.42, 0.08], K = [0.07, 0.06, 0.07], W = [1, 1, 1];
  sph(1, [0, 0, 0], Y);
  for (const s of [-1, 1]) {
    cone(0.42, 0.82, [s * 0.55, 0.52, -0.05], -s * 0.48, Y);
    cone(0.2, 0.46, [s * 0.52, 0.66, 0.1], -s * 0.48, P);
    const e = [s * 0.36, 0.1, 0.84];
    sph(0.18, e, K, 12, 8);
    sph(0.05, add(e, sc(norm([-0.35, 0.6, 1]), 0.155)), W, 6, 4);
    for (let k = 0; k < 3; k++) {
      const y = 0.08 - k * 0.12;
      cyl(0.012, [s * 0.78, y, 0.62], [s * 1.12, y + (k - 1) * 0.07, 0.55], K);
    }
  }
  for (const x of [-0.24, 0, 0.24]) cyl(0.04, [x, 0.4, 1.02], [x * 0.55, 0.72, 0.8], O, 7);
  sph(0.1, [0, -0.06, 0.98], P, 8, 6);
  for (let i = 0; i < 9; i++) {
    const t = -0.75 + 1.5 * i / 8, t2 = t + 0.19;
    cyl(0.018, [Math.sin(t) * 0.34, -0.34 - Math.cos(t) * 0.1, 0.96], [Math.sin(t2) * 0.34, -0.34 - Math.cos(t2) * 0.1, 0.96], K, 4);
  }

  const sh = device.createShaderModule({ code: `
struct U { vp: mat4x4<f32>, light: vec3<f32>, cam: vec3<f32> }
@group(0) @binding(0) var<uniform> u: U;
struct Out { @builtin(position) sp: vec4<f32>, @location(0) n: vec3<f32>, @location(1) c: vec3<f32>, @location(2) w: vec3<f32> }
@vertex fn vs(@location(0) p: vec3<f32>, @location(1) n: vec3<f32>, @location(2) c: vec3<f32>) -> Out {
  var o: Out;
  o.sp = u.vp * vec4<f32>(p, 1.0); o.n = n; o.c = c; o.w = p;
  return o;
}
@fragment fn fs(i: Out) -> @location(0) vec4<f32> {
  let n = normalize(i.n);
  let l = normalize(u.light);
  let d = max(dot(n, l), 0.0);
  let s = pow(max(dot(n, normalize(l + normalize(u.cam - i.w))), 0.0), 36.0);
  return vec4<f32>(i.c * (0.3 + 0.7 * d) + vec3<f32>(s * 0.4), 1.0);
}` });
  const buf = device.createBuffer({ size: (V.length * 4 + 3) & ~3, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(buf, 0, new Float32Array(V));
  const uni = device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const pipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: sh, entryPoint: 'vs', buffers: [{ arrayStride: 36, attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x3' }] }] },
    fragment: { module: sh, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uni } }] });
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const persp = (fy, a, n, f) => { const t = 1 / Math.tan(fy / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, f / (n - f), -1, 0, 0, n * f / (n - f), 0]; };
  const look = (e, c, up) => {
    const z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  };
  const mul = (a, b) => {
    const o = Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  let yaw = 0.2, pitch = 0.12, dist = 3.7, down = false, lx = 0, ly = 0, depth, dw = 0, dh = 0;
  const u = new Float32Array(24);
  cvs.onpointerdown = (e) => { down = true; lx = e.clientX; ly = e.clientY; cvs.setPointerCapture(e.pointerId); };
  cvs.onpointerup = cvs.onpointercancel = () => { down = false; };
  cvs.onpointermove = (e) => {
    if (!down) return;
    yaw += (e.clientX - lx) * 0.01;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - ly) * 0.01));
    lx = e.clientX; ly = e.clientY;
  };
  cvs.addEventListener('wheel', (e) => { e.preventDefault(); dist = Math.min(9, Math.max(1.8, dist * (1 + e.deltaY * 0.001))); }, { passive: false });
  const frame = () => {
    const pw = Math.max(1, Math.floor(cvs.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    const ph = Math.max(1, Math.floor(cvs.clientHeight * Math.min(devicePixelRatio || 1, 2)));
    if (cvs.width !== pw || cvs.height !== ph) { cvs.width = pw; cvs.height = ph; }
    if (pw !== dw || ph !== dh) {
      depth?.destroy();
      depth = device.createTexture({ size: [pw, ph], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
      dw = pw; dh = ph;
    }
    const aspect = pw / ph, base = 0.7;
    const fov = aspect >= 1 ? base : 2 * Math.atan(Math.tan(base / 2) / aspect);
    const eye = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + 0.05, Math.cos(yaw) * Math.cos(pitch) * dist];
    u.set(mul(persp(fov, aspect, 0.08, 40), look(eye, [0, 0.05, 0], [0, 1, 0])));
    u.set([0.45, 0.75, 0.55], 16); u.set(eye, 20);
    device.queue.writeBuffer(uni, 0, u);
    const enc = device.createCommandEncoder();
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: 0.58, g: 0.76, b: 0.9, a: 1 }, loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' }
    });
    pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.setVertexBuffer(0, buf); pass.draw(V.length / 9); pass.end();
    device.queue.submit([enc.finish()]);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
