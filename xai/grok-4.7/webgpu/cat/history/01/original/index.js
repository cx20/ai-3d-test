(() => {
  const canvas = document.getElementById("gpu");
  const fail = (msg) => {
    const d = document.createElement("div");
    d.textContent = msg;
    d.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#2b261f;color:#f6f1ea;font:16px/1.55 sans-serif";
    document.body.appendChild(d);
  };
  if (!canvas) { fail("canvas#gpu が見つかりません。"); return; }
  canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  document.documentElement.style.height = "100%";
  document.body.style.cssText = "margin:0;height:100%;overflow:hidden;background:#2b261f";

  const OR = [0.90, 0.49, 0.16, 0], WH = [0.97, 0.96, 0.93, 1];
  const Lgt = norm([0.48, 1.12, 0.36]);
  const V = [], SV = [];
  let shadowOn = true;

  const hypot = Math.hypot;
  function norm(v) { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function basis(axis) {
    const t = Math.abs(axis[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const x = norm(cross(t, axis));
    return [x, cross(axis, x)];
  }
  function emit(p, n, c) {
    V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], c[3]);
    if (!shadowOn) return;
    const t = (p[1] - 0.012) / Lgt[1];
    SV.push(p[0] - Lgt[0] * t, 0.012, p[2] - Lgt[2] * t, 0, 1, 0, 0, 0, 0, 1);
  }
  function tri(a, b, c, col) {
    const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    emit(a, n, col); emit(b, n, col); emit(c, n, col);
  }
  function addEllipsoid(cx, cy, cz, rx, ry, rz, su, sv, paint) {
    const g = [], row = su + 1;
    for (let j = 0; j <= sv; j++) {
      const th = j / sv * Math.PI, st = Math.sin(th), ct = Math.cos(th);
      for (let i = 0; i <= su; i++) {
        const ph = i / su * Math.PI * 2, cp = Math.cos(ph), sp = Math.sin(ph);
        const nx = st * cp, ny = ct, nz = st * sp;
        g.push([cx + nx * rx, cy + ny * ry, cz + nz * rz, ...norm([nx / rx, ny / ry, nz / rz])]);
      }
    }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      const pa = g[a], pb = g[b], pc = g[c], pd = g[d];
      emit(pa, pa.slice(3), paint(pa[0], pa[1], pa[2]));
      emit(pc, pc.slice(3), paint(pc[0], pc[1], pc[2]));
      emit(pb, pb.slice(3), paint(pb[0], pb[1], pb[2]));
      emit(pb, pb.slice(3), paint(pb[0], pb[1], pb[2]));
      emit(pc, pc.slice(3), paint(pc[0], pc[1], pc[2]));
      emit(pd, pd.slice(3), paint(pd[0], pd[1], pd[2]));
    }
  }
  function addCyl(a, b, r, seg, paint) {
    const ax = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const [ux, uz] = basis(ax);
    const ring = (p) => {
      const o = [];
      for (let i = 0; i <= seg; i++) {
        const an = i / seg * Math.PI * 2, c = Math.cos(an), s = Math.sin(an);
        const n = norm([ux[0] * c + uz[0] * s, ux[1] * c + uz[1] * s, ux[2] * c + uz[2] * s]);
        o.push([[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n]);
      }
      return o;
    };
    const A = ring(a), B = ring(b);
    for (let i = 0; i < seg; i++) {
      const c0 = paint(A[i][0][0], A[i][0][1], A[i][0][2]);
      const c1 = paint(B[i][0][0], B[i][0][1], B[i][0][2]);
      const c2 = paint(A[i + 1][0][0], A[i + 1][0][1], A[i + 1][0][2]);
      const c3 = paint(B[i + 1][0][0], B[i + 1][0][1], B[i + 1][0][2]);
      emit(A[i][0], A[i][1], c0); emit(B[i][0], B[i][1], c1); emit(A[i + 1][0], A[i + 1][1], c2);
      emit(B[i][0], B[i][1], c1); emit(B[i + 1][0], B[i + 1][1], c3); emit(A[i + 1][0], A[i + 1][1], c2);
    }
  }
  function addCone(tip, base, rx, rz, seg, col) {
    const axis = norm([tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]]);
    const [ux, uz] = basis(axis);
    const ring = [];
    for (let i = 0; i <= seg; i++) {
      const an = i / seg * Math.PI * 2, c = Math.cos(an), s = Math.sin(an);
      ring.push([
        base[0] + ux[0] * c * rx + uz[0] * s * rz,
        base[1] + ux[1] * c * rx + uz[1] * s * rz,
        base[2] + ux[2] * c * rx + uz[2] * s * rz
      ]);
    }
    for (let i = 0; i < seg; i++) {
      tri(tip, ring[i], ring[i + 1], col);
      tri(base, ring[i + 1], ring[i], col);
    }
  }
  function addTorus(center, R, r, su, sv, tilt, col) {
    const cs = Math.cos(tilt), sn = Math.sin(tilt);
    const xf = (x, y, z) => [x + center[0], y * cs - z * sn + center[1], y * sn + z * cs + center[2]];
    const nf = (x, y, z) => norm([x, y * cs - z * sn, y * sn + z * cs]);
    const g = [], row = su + 1;
    for (let j = 0; j <= sv; j++) {
      const v = j / sv * Math.PI * 2, cv = Math.cos(v), svv = Math.sin(v);
      for (let i = 0; i <= su; i++) {
        const u = i / su * Math.PI * 2, cu = Math.cos(u), suu = Math.sin(u);
        g.push([xf((R + r * cv) * cu, r * svv, (R + r * cv) * suu), nf(cv * cu, svv, cv * suu)]);
      }
    }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
      const a = g[j * row + i], b = g[j * row + i + 1], c = g[(j + 1) * row + i], d = g[(j + 1) * row + i + 1];
      emit(a[0], a[1], col); emit(c[0], c[1], col); emit(b[0], b[1], col);
      emit(b[0], b[1], col); emit(c[0], c[1], col); emit(d[0], d[1], col);
    }
  }
  function addDisc(cx, cy, cz, rad, seg, col) {
    shadowOn = false;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      tri([cx, cy, cz], [cx + Math.cos(a0) * rad, cy, cz + Math.sin(a0) * rad], [cx + Math.cos(a1) * rad, cy, cz + Math.sin(a1) * rad], col);
    }
    shadowOn = true;
  }

  const body = (x, y, z) => (z > 0.08 && Math.abs(x) < 0.2 && y < 0.86 && y > 0.38) ? WH : OR;
  const head = (x, y, z) => (z > 0.58 && y < 1.12 && Math.abs(x) < 0.14) ? WH : OR;
  const leg = (x, y) => (y < 0.11) ? WH : OR;
  addEllipsoid(0, 0.60, 0.02, 0.40, 0.36, 0.50, 18, 12, body);
  addEllipsoid(0, 0.70, 0.30, 0.20, 0.16, 0.14, 12, 8, () => WH);
  addEllipsoid(0, 1.10, 0.40, 0.33, 0.31, 0.30, 16, 12, head);
  addEllipsoid(0, 1.00, 0.62, 0.13, 0.09, 0.09, 10, 8, () => WH);
  for (const s of [-1, 1]) {
    const base = [s * 0.15, 1.28, 0.30], tip = [s * 0.23, 1.60, 0.20];
    addCone(tip, base, 0.11, 0.09, 12, OR);
    addCone(
      [tip[0] * 0.86 + base[0] * 0.14, tip[1] * 0.78 + base[1] * 0.22, tip[2] * 0.7 + base[2] * 0.3 + 0.03],
      [base[0], base[1] + 0.03, base[2] + 0.035], 0.062, 0.048, 10, [0.94, 0.62, 0.64, 10]
    );
    addCyl([s * 0.15, 0.52, 0.26], [s * 0.17, 0.07, 0.40], 0.075, 10, (x, y, z) => leg(x, y, z));
    addEllipsoid(s * 0.17, 0.055, 0.48, 0.09, 0.042, 0.11, 10, 6, () => WH);
    addEllipsoid(s * 0.30, 0.40, -0.08, 0.16, 0.15, 0.22, 10, 8, () => OR);
    addCyl([s * 0.40, 0.28, -0.02], [s * 0.24, 0.06, 0.22], 0.07, 8, (x, y, z) => leg(x, y, z));
    addEllipsoid(s * 0.20, 0.05, 0.30, 0.09, 0.04, 0.11, 10, 6, () => WH);
    addEllipsoid(s * 0.12, 1.15, 0.66, 0.062, 0.07, 0.04, 10, 8, () => [0.20, 0.66, 0.30, 2]);
    addEllipsoid(s * 0.12, 1.145, 0.695, 0.03, 0.038, 0.02, 8, 6, () => [0.04, 0.04, 0.05, 3]);
    addEllipsoid(s * 0.10, 1.175, 0.712, 0.016, 0.016, 0.01, 6, 4, () => [1, 1, 1, 11]);
    for (let i = 0; i < 3; i++) {
      shadowOn = false;
      addCyl([s * 0.08, 1.02 + (i - 1) * 0.03, 0.70], [s * 0.40, 1.03 + (i - 1) * 0.045, 0.64 + i * 0.015], 0.006, 5, () => [0.28, 0.20, 0.14, 8]);
      shadowOn = true;
    }
  }
  addEllipsoid(0, 1.02, 0.715, 0.032, 0.022, 0.02, 8, 6, () => [0.93, 0.46, 0.52, 4]);
  addTorus([0, 0.90, 0.30], 0.20, 0.038, 22, 8, 0.55, [0.78, 0.10, 0.13, 5]);
  addTorus([0, 0.80, 0.48], 0.03, 0.01, 10, 6, 0.2, [0.95, 0.78, 0.30, 6]);
  addEllipsoid(0, 0.735, 0.52, 0.055, 0.06, 0.05, 10, 8, () => [0.96, 0.78, 0.28, 6]);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const r = 0.07 * (1 - t * 0.5);
    addEllipsoid(0.02 + Math.sin(t * 2.1) * 0.62, 0.40 + Math.sin(t * Math.PI) * 0.32, -0.40 + Math.cos(t * 1.7) * 0.12, r, r, r, 8, 6, () => OR);
  }
  addEllipsoid(0.46, 0.15, 0.62, 0.15, 0.15, 0.15, 14, 10, () => [0.75, 0.2, 0.24, 7]);
  let px = 0.46, py = 0.15, pz = 0.77;
  for (let i = 0; i < 5; i++) {
    const q = [px + 0.05, 0.03, pz + 0.045];
    addCyl([px, py, pz], q, 0.012, 5, () => [0.86, 0.74, 0.42, 7]);
    px = q[0]; py = q[1]; pz = q[2];
  }
  const catCount = V.length / 10, shadowCount = SV.length / 10;
  shadowOn = false;
  addDisc(0, 0, 0.08, 3.4, 40, [0.62, 0.48, 0.34, 9]);
  addDisc(0, 0.01, 0.12, 1.05, 28, [0.55, 0.24, 0.22, 9]);
  const floor = V.slice(catCount * 10);
  const floorCount = floor.length / 10;

  const wgsl = `
struct U { mvp: mat4x4<f32>, cam: vec4<f32>, light: vec4<f32>, misc: vec4<f32> };
@group(0) @binding(0) var<uniform> u: U;
struct VO { @builtin(position) clip: vec4<f32>, @location(0) wp: vec3<f32>, @location(1) wn: vec3<f32>, @location(2) col: vec4<f32> };
@vertex fn vs(@location(0) p: vec3<f32>, @location(1) n: vec3<f32>, @location(2) c: vec4<f32>) -> VO {
  var o: VO; o.clip = u.mvp * vec4<f32>(p, 1.0); o.wp = p; o.wn = n; o.col = c; return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4<f32> {
  if (u.misc.x > 0.5) { return vec4<f32>(0.16, 0.11, 0.08, 0.40); }
  let m = i.col.a; var albedo = i.col.rgb; let N = normalize(i.wn);
  if (m < 0.5) {
    let s1 = sin(i.wp.x * 12.0 + i.wp.y * 18.0 + i.wp.z * 5.0);
    let s2 = sin(i.wp.z * 15.0 - i.wp.x * 8.0);
    albedo = mix(albedo, albedo * vec3<f32>(0.40, 0.24, 0.15), smoothstep(0.02, 0.6, s1 * 0.72 + s2 * 0.38));
    albedo = albedo * (0.93 + 0.07 * sin(i.wp.x * 42.0 + i.wp.y * 28.0));
  } else if (m < 1.5) {
    albedo = albedo * (0.97 + 0.03 * sin(i.wp.x * 26.0 + i.wp.z * 22.0));
  } else if (m > 6.5 && m < 7.5) {
    let band = sin(atan2(N.z, N.x) * 8.0 + i.wp.y * 36.0);
    albedo = mix(vec3<f32>(0.70, 0.15, 0.20), vec3<f32>(0.91, 0.79, 0.46), smoothstep(-0.2, 0.28, band));
  } else if (m > 5.5 && m < 6.5) {
    let slit = smoothstep(0.05, 0.0, abs(N.x)) * smoothstep(0.12, -0.3, N.y);
    albedo = mix(vec3<f32>(0.96, 0.77, 0.28), vec3<f32>(0.32, 0.22, 0.08), slit);
  }
  if (m > 10.5) { return vec4<f32>(1.0, 1.0, 1.0, 1.0); }
  let Ld = normalize(u.light.xyz);
  let Vv = normalize(u.cam.xyz - i.wp);
  let ndl = clamp(dot(N, Ld), 0.0, 1.0);
  let fill = clamp(dot(N, normalize(vec3<f32>(-0.5, 0.5, -0.3))), 0.0, 1.0);
  let H = normalize(Ld + Vv);
  let shiny = (m > 1.5 && m < 3.5) || (m > 5.5 && m < 6.5);
  let spec = pow(clamp(dot(N, H), 0.0, 1.0), select(12.0, 48.0, shiny)) * select(0.08, 0.72, shiny);
  let ao = clamp(0.40 + i.wp.y * 0.52, 0.36, 1.0);
  var rgb = albedo * (vec3<f32>(0.34, 0.30, 0.28) + vec3<f32>(0.10, 0.08, 0.07) * N.y + vec3<f32>(1.0, 0.95, 0.86) * ndl + vec3<f32>(0.42, 0.48, 0.60) * fill * 0.4) * ao;
  rgb = rgb + vec3<f32>(1.0, 0.97, 0.90) * spec + albedo * pow(1.0 - clamp(dot(N, Vv), 0.0, 1.0), 2.5) * 0.13;
  if (m > 8.5 && m < 9.5) { rgb = albedo * (0.62 + 0.38 * ndl); }
  return vec4<f32>(rgb, 1.0);
}`;

  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function lookAt(eye, target) {
    const z = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function persp(fy, aspect, n, f) {
    const s = 1 / Math.tan(fy * 0.5), m = new Float32Array(16);
    m[0] = s / aspect; m[5] = s; m[10] = f / (n - f); m[11] = -1; m[14] = f * n / (n - f); return m;
  }

  let yaw = 0.28, pitch = 0.24, dist = 3.15, drag = false, lx = 0, ly = 0;
  canvas.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointerup", () => { drag = false; });
  canvas.addEventListener("pointerleave", () => { drag = false; });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    yaw += (e.clientX - lx) * 0.008; pitch += (e.clientY - ly) * 0.008;
    pitch = Math.max(-0.35, Math.min(1.15, pitch)); lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.max(1.7, Math.min(8, dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });

  async function main() {
    if (!navigator.gpu) { fail("この環境は WebGPU に対応していません。対応ブラウザで開いてください。"); return; }
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) { fail("WebGPU アダプタを取得できませんでした。"); return; }
    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");
    if (!context) { fail("WebGPU コンテキストを作成できませんでした。"); return; }
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });
    const module = device.createShaderModule({ code: wgsl });
    const bgl = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }] });
    const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
    const vert = {
      module, entryPoint: "vs", buffers: [{
        arrayStride: 40,
        attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }, { shaderLocation: 1, offset: 12, format: "float32x3" }, { shaderLocation: 2, offset: 24, format: "float32x4" }]
      }]
    };
    const pipe = device.createRenderPipeline({
      layout: pl, vertex: vert, fragment: { module, entryPoint: "fs", targets: [{ format }] },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" }
    });
    const shadowPipe = device.createRenderPipeline({
      layout: pl, vertex: vert,
      fragment: { module, entryPoint: "fs", targets: [{ format, blend: { color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } } }] },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: { format: "depth24plus", depthWriteEnabled: false, depthCompare: "less" }
    });
    const makeVB = (src) => {
      const b = device.createBuffer({ size: src.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(b, 0, src); return b;
    };
    const catVB = makeVB(new Float32Array(V.slice(0, catCount * 10)));
    const floorVB = makeVB(new Float32Array(floor));
    const shVB = makeVB(new Float32Array(SV));
    const ub = device.createBuffer({ size: 512, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const bgLit = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub, offset: 0, size: 256 } }] });
    const bgSh = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub, offset: 256, size: 256 } }] });
    let depth, depthView;
    const target = [0, 0.72, 0.16];
    const pack = (eye, shadow) => {
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      eye[0] = Math.sin(yaw) * cp * dist; eye[1] = sp * dist + target[1]; eye[2] = Math.cos(yaw) * cp * dist;
      const aspect = canvas.width / canvas.height;
      const fy = 2 * Math.atan((1.32 / dist) / Math.min(1, aspect) * 1.16);
      const mvp = mul(persp(fy, aspect, 0.06, 40), lookAt(eye, target));
      const u = new Float32Array(28);
      u.set(mvp, 0); u.set([eye[0], eye[1], eye[2], 1], 16); u.set([Lgt[0], Lgt[1], Lgt[2], 0], 20); u[24] = shadow;
      return u;
    };
    function frame() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        if (depth) depth.destroy();
        depth = device.createTexture({ size: [w, h], format: "depth24plus", usage: GPUTextureUsage.RENDER_ATTACHMENT });
        depthView = depth.createView();
      }
      const eye = [0, 0, 0];
      device.queue.writeBuffer(ub, 0, pack(eye, 0));
      device.queue.writeBuffer(ub, 256, pack(eye, 1));
      const enc = device.createCommandEncoder();
      const color = () => context.getCurrentTexture().createView();
      let pass = enc.beginRenderPass({
        colorAttachments: [{ view: color(), loadOp: "clear", storeOp: "store", clearValue: { r: 0.80, g: 0.75, b: 0.68, a: 1 } }],
        depthStencilAttachment: { view: depthView, depthLoadOp: "clear", depthStoreOp: "store", depthClearValue: 1 }
      });
      pass.setPipeline(pipe); pass.setBindGroup(0, bgLit); pass.setVertexBuffer(0, floorVB); pass.draw(floorCount); pass.end();
      pass = enc.beginRenderPass({
        colorAttachments: [{ view: color(), loadOp: "load", storeOp: "store" }],
        depthStencilAttachment: { view: depthView, depthLoadOp: "load", depthStoreOp: "store" }
      });
      pass.setPipeline(shadowPipe); pass.setBindGroup(0, bgSh); pass.setVertexBuffer(0, shVB); pass.draw(shadowCount); pass.end();
      pass = enc.beginRenderPass({
        colorAttachments: [{ view: color(), loadOp: "load", storeOp: "store" }],
        depthStencilAttachment: { view: depthView, depthLoadOp: "load", depthStoreOp: "store" }
      });
      pass.setPipeline(pipe); pass.setBindGroup(0, bgLit); pass.setVertexBuffer(0, catVB); pass.draw(catCount); pass.end();
      device.queue.submit([enc.finish()]);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  main();
})();
