const canvas = document.getElementById('gpu');
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none';
const fail = m => document.body.insertAdjacentHTML('beforeend', `<p style="position:fixed;inset:0;margin:0;padding:24px;background:#e8eef4;color:#17202a;font:16px/1.6 sans-serif">${m}</p>`);
if (!navigator.gpu) fail('WebGPU に対応していないブラウザです。最新の Chrome または Edge で開いてください。');
else main();

async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return fail('WebGPU アダプタを取得できませんでした。対応ブラウザでお試しください。');
  const device = await adapter.requestDevice(), ctx = canvas.getContext('webgpu'), format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });
  const shader = device.createShaderModule({ code: `
struct U { vp:mat4x4f, eye:vec4f, ldir:vec4f, lpos:vec4f }
struct I { @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec4f }
struct O { @builtin(position) pos:vec4f, @location(0) n:vec3f, @location(1) c:vec4f, @location(2) w:vec3f }
@group(0) @binding(0) var<uniform> u: U;
@vertex fn vs(i:I)->O { var o:O; o.pos=u.vp*vec4f(i.p,1.0); o.n=i.n; o.c=i.c; o.w=i.p; return o; }
@fragment fn fs(i:O)->@location(0) vec4f {
  let n=normalize(i.n); let ld=normalize(u.ldir.xyz); let diff=max(dot(n,ld),0.0);
  let v=normalize(u.eye.xyz-i.w); let spec=pow(max(dot(n,normalize(ld+v)),0.0),28.0)*(0.12+(1.0-max(i.c.r,max(i.c.g,i.c.b)))*0.5);
  let lp=u.lpos.xyz-i.w; let pl=max(dot(n,normalize(lp)),0.0)*u.lpos.w/max(dot(lp,lp),0.08);
  var col=i.c.rgb*(0.2+diff*0.86+max(n.y,0.0)*0.07)+vec3f(spec)+vec3f(1.0,0.62,0.25)*pl+i.c.rgb*i.c.a;
  return vec4f(mix(vec3f(0.62,0.75,0.88), col, exp(-0.04*length(u.eye.xyz-i.w))), 1.0);
}` });
  const pipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: shader, entryPoint: 'vs', buffers: [{ arrayStride: 40, attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }, { shaderLocation: 2, offset: 24, format: 'float32x4' }] }] },
    fragment: { module: shader, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
  });
  const V = [], push = (p, n, c) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], c[3] || 0);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => sc(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const sph = (c, r, col, sg = 12, rg = 8) => { for (let i = 0; i < rg; i++) for (let j = 0; j < sg; j++) {
    const t0 = i / rg * Math.PI, t1 = (i + 1) / rg * Math.PI, p0 = j / sg * 6.2831853, p1 = (j + 1) / sg * 6.2831853;
    const P = (t, p) => [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)], Q = (t, p) => add(c, sc(P(t, p), r));
    push(Q(t0, p0), P(t0, p0), col); push(Q(t0, p1), P(t0, p1), col); push(Q(t1, p1), P(t1, p1), col);
    push(Q(t0, p0), P(t0, p0), col); push(Q(t1, p1), P(t1, p1), col); push(Q(t1, p0), P(t1, p0), col);
  }};
  function tube(a, b, r0, r1, col, sg = 8, cap = 0) {
    const d = sub(b, a), len = Math.hypot(d[0], d[1], d[2]) || 1, y = sc(d, 1 / len), ax = Math.abs(y[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const x = norm(cross(ax, y)), z = cross(y, x);
    const ring = (ang, t, rad) => { const cs = Math.cos(ang), sn = Math.sin(ang), rd = add(sc(x, cs), sc(z, sn)); return [add(add(a, sc(y, t * len)), sc(rd, rad)), norm(add(rd, sc(y, (r1 - r0) / len)))]; };
    for (let j = 0; j < sg; j++) {
      const a0 = j / sg * 6.2831853, a1 = (j + 1) / sg * 6.2831853, A = ring(a0, 0, r0), B = ring(a1, 0, r0), C = ring(a1, 1, r1), D = ring(a0, 1, r1);
      push(A[0], A[1], col); push(B[0], B[1], col); push(C[0], C[1], col); push(A[0], A[1], col); push(C[0], C[1], col); push(D[0], D[1], col);
      if (cap) { const e = (ang, o, rad) => add(o, add(sc(x, Math.cos(ang) * rad), sc(z, Math.sin(ang) * rad))), ny = sc(y, -1);
        push(b, y, col); push(e(a0, b, r1), y, col); push(e(a1, b, r1), y, col); push(a, ny, col); push(e(a1, a, r0), ny, col); push(e(a0, a, r0), ny, col); }
    }
  }
  const quad = (o, ux, uz, col) => { const n = norm(cross(ux, uz)), a = o, b = add(o, ux), c = add(b, uz), d = add(o, uz); push(a, n, col); push(b, n, col); push(c, n, col); push(a, n, col); push(c, n, col); push(d, n, col); };
  const SNO = [0.95, 0.97, 1], BLK = [0.06, 0.06, 0.07], RED = [0.8, 0.09, 0.12], ORG = [0.98, 0.42, 0.05], BRN = [0.4, 0.24, 0.1], GRN = [0.09, 0.34, 0.15], MET = [0.2, 0.14, 0.07], GLW = [1, 0.78, 0.3, 1.7], SH = [0.52, 0.6, 0.68];
  quad([-8, 0, 8], [16, 0, 0], [0, 0, -16], [0.84, 0.89, 0.95]);
  quad([-0.75, 0.02, 0.62], [1.5, 0, 0], [0, 0, -1.15], SH);
  sph([1.6, 0.05, -1.15], 0.18, SNO, 7, 4); sph([-1.7, 0.04, 0.95], 0.14, SNO, 7, 4);
  sph([0, 0.52, 0], 0.52, SNO); sph([0, 1.22, 0], 0.38, SNO); sph([0, 1.78, 0], 0.28, SNO);
  sph([-0.1, 1.87, 0.24], 0.038, BLK, 6, 4); sph([0.1, 1.87, 0.24], 0.038, BLK, 6, 4);
  for (let i = 0; i < 5; i++) { const x = -0.1 + i * 0.05, y = 1.66 + Math.abs(i - 2) * 0.02, dy = y - 1.78; sph([x, y, Math.sqrt(Math.max(0.01, 0.0784 - x * x - dy * dy)) + 0.012], 0.022, BLK, 5, 3); }
  tube([0, 1.755, 0.24], [0, 1.71, 0.54], 0.05, 0.01, ORG, 7);
  sph([0, 1.08, 0.35], 0.04, BLK, 6, 4); sph([0, 1.24, 0.37], 0.04, BLK, 6, 4); sph([0, 1.38, 0.34], 0.038, BLK, 6, 4);
  tube([0, 1.98, 0], [0, 2.03, 0], 0.36, 0.36, BLK, 14, 1); tube([0, 2.03, 0], [0, 2.44, 0], 0.2, 0.17, BLK, 12, 1); tube([0, 2.08, 0], [0, 2.14, 0], 0.215, 0.215, RED, 12);
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2831853; sph([Math.cos(a) * 0.33, 1.52, Math.sin(a) * 0.33], 0.055, RED, 5, 4); }
  tube([0.14, 1.48, 0.3], [0.22, 1.0, 0.4], 0.048, 0.028, RED, 6);
  tube([-0.34, 1.28, 0.04], [-1.0, 1.5, 0.14], 0.032, 0.014, BRN, 6); tube([-0.78, 1.45, 0.11], [-1.05, 1.66, 0.02], 0.014, 0.007, BRN, 4); tube([-0.8, 1.45, 0.12], [-0.98, 1.28, 0.3], 0.012, 0.006, BRN, 4);
  tube([0.34, 1.26, 0.02], [1.02, 1.44, 0.16], 0.032, 0.014, BRN, 6); tube([0.8, 1.39, 0.13], [1.08, 1.58, 0.02], 0.014, 0.007, BRN, 4); tube([0.82, 1.39, 0.14], [1.02, 1.2, 0.32], 0.012, 0.006, BRN, 4);
  tube([-1.38, 0, -0.48], [-1.38, 0.3, -0.48], 0.07, 0.06, BRN, 6);
  tube([-1.38, 0.24, -0.48], [-1.38, 1.08, -0.48], 0.4, 0.02, GRN, 9); tube([-1.38, 0.68, -0.48], [-1.38, 1.48, -0.48], 0.3, 0.012, GRN, 8); tube([-1.38, 1.08, -0.48], [-1.38, 1.88, -0.48], 0.2, 0.008, GRN, 8);
  sph([-1.38, 1.86, -0.48], 0.07, SNO, 6, 4); sph([-1.2, 1.28, -0.3], 0.055, SNO, 5, 3); sph([-1.52, 0.86, -0.3], 0.05, SNO, 5, 3);
  tube([1.1, 0, 0.8], [1.1, 0.12, 0.8], 0.08, 0.08, MET, 7, 1); tube([1.1, 0.12, 0.8], [1.1, 0.48, 0.8], 0.06, 0.06, GLW, 8); tube([1.1, 0.46, 0.8], [1.1, 0.54, 0.8], 0.085, 0.085, MET, 7, 1); tube([1.1, 0.54, 0.8], [1.1, 0.72, 0.8], 0.1, 0.01, MET, 8); tube([1.02, 0.7, 0.8], [1.18, 0.7, 0.8], 0.012, 0.012, MET, 4);
  const vb = device.createBuffer({ size: V.length * 4, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(vb, 0, new Float32Array(V));
  const ub = device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }] });
  let depth, dw = 0, dh = 0, yaw = 0.36, pitch = 0.32, dist = 4.5, drag = 0, lx = 0, ly = 0;
  canvas.onpointerdown = e => { drag = 1; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = 0; };
  canvas.onpointermove = e => { if (!drag) return; yaw += (e.clientX - lx) * 0.008; pitch = Math.max(-0.15, Math.min(1.2, pitch + (e.clientY - ly) * 0.008)); lx = e.clientX; ly = e.clientY; };
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(2.3, Math.min(11, dist * (1 + Math.max(-0.18, Math.min(0.18, e.deltaY * 0.001))))); }, { passive: false });
  const u = new Float32Array(28), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (eye, tar) => { const z = norm(sub(eye, tar)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; };
  const persp = (fy, aspect, n, f) => { const s = 1 / Math.tan(fy / 2); return [s / aspect, 0, 0, 0, 0, s, 0, 0, 0, 0, f / (n - f), -1, 0, 0, n * f / (n - f), 0]; };
  const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const draw = () => {
    const pr = devicePixelRatio || 1, w = Math.max(1, canvas.clientWidth || innerWidth), h = Math.max(1, canvas.clientHeight || innerHeight), pw = Math.floor(w * pr), ph = Math.floor(h * pr);
    if (canvas.width !== pw) canvas.width = pw; if (canvas.height !== ph) canvas.height = ph;
    if (pw !== dw || ph !== dh) { depth?.destroy(); depth = device.createTexture({ size: [pw, ph], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT }); dw = pw; dh = ph; }
    const aspect = pw / ph, fit = dist * (aspect < 1 ? (1 / aspect) ** 0.62 : 1), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const eye = [Math.sin(yaw) * cp * fit, sp * fit + 1.1, Math.cos(yaw) * cp * fit];
    u.set(mm(persp(aspect < 1 ? 0.68 : 0.55, aspect, 0.08, 40), look(eye, [0, 1.1, 0])), 0);
    u.set(eye, 16); u[19] = 0; u.set([0.32, 0.88, 0.4], 20); u[23] = 0; u.set([1.1, 0.32, 0.8, 2.2], 24);
    device.queue.writeBuffer(ub, 0, u);
    const enc = device.createCommandEncoder(), pass = enc.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: [0.62, 0.75, 0.88, 1], loadOp: 'clear', storeOp: 'store' }],
      depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' },
    });
    pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.setVertexBuffer(0, vb); pass.draw(V.length / 10); pass.end();
    device.queue.submit([enc.finish()]); requestAnimationFrame(draw);
  };
  draw();
}
