const canvas = document.getElementById("gpu");
if (!navigator.gpu) {
  document.body.textContent = "WebGPU に対応していません。新しい Chrome または Edge で開いてください。";
  document.body.style.cssText = "margin:2rem;font:16px sans-serif";
} else main();

async function main() {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter?.requestDevice();
  const ctx = canvas.getContext("webgpu");
  if (!device || !ctx) {
    document.body.textContent = "WebGPU を初期化できませんでした。";
    document.body.style.cssText = "margin:2rem;font:16px sans-serif";
    return;
  }
  canvas.style.touchAction = "none";
  const fmt = navigator.gpu.getPreferredCanvasFormat();
  let depth;
  const fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    canvas.width = Math.max(1, w * dpr | 0);
    canvas.height = Math.max(1, h * dpr | 0);
    ctx.configure({ device, format: fmt, alphaMode: "opaque" });
    depth?.destroy();
    depth = device.createTexture({ size: [canvas.width, canvas.height], format: "depth24plus", usage: GPUTextureUsage.RENDER_ATTACHMENT });
  };
  fit();
  addEventListener("resize", fit);

  const V = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nr = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const push = (p, n, c) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
  const tri = (a, b, c, ca, na, nb, nc, cb, cc) => { push(a, na, ca); push(b, nb || na, cb || ca); push(c, nc || na, cc || ca); };
  function ell(cx, cy, cz, rx, ry, rz, col, sl = 12, st = 8, band = 0) {
    const P = [], N = [], C = [], W = sl + 1;
    for (let i = 0; i <= st; i++) {
      const v = i / st * Math.PI, sv = Math.sin(v), cv = Math.cos(v);
      for (let j = 0; j <= sl; j++) {
        const u = j / sl * 6.2831853, x = Math.cos(u) * sv, y = cv, z = Math.sin(u) * sv;
        let c = col;
        if (band) {
          const w = Math.sin(u * Math.abs(band) + y * 5);
          c = band < 0 ? (w > 0 ? col : [Math.min(1, col[0] * 1.25), col[1] * .72, Math.min(1, col[2] * 1.08)])
            : (w > .12 ? [col[0] * .5, col[1] * .42, col[2] * .35] : col);
        }
        P.push([cx + x * rx, cy + y * ry, cz + z * rz]); N.push(nr([x / rx, y / ry, z / rz])); C.push(c);
      }
    }
    for (let i = 0; i < st; i++) for (let j = 0; j < sl; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
      tri(P[a], P[b], P[c], C[a], N[a], N[b], N[c], C[b], C[c]);
      tri(P[b], P[d], P[c], C[b], N[b], N[d], N[c], C[d], C[c]);
    }
  }
  const frame = (a, b) => {
    const ax = nr(sub(b, a)), t = Math.abs(ax[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const x = nr(cr(t, ax)); return [x, cr(ax, x)];
  };
  function cone(tip, base, rad, col, n = 9) {
    const [x, y] = frame(base, tip), ring = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2831853, c = Math.cos(a), s = Math.sin(a);
      ring.push([base[0] + (x[0] * c + y[0] * s) * rad, base[1] + (x[1] * c + y[1] * s) * rad, base[2] + (x[2] * c + y[2] * s) * rad]);
    }
    const down = nr(sub(base, tip));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, m = ring[i], o = ring[j];
      const mid = [(m[0] + o[0]) / 2, (m[1] + o[1]) / 2, (m[2] + o[2]) / 2];
      tri(tip, m, o, col, nr(sub(mid, base)));
      tri(base, o, m, col, down);
    }
  }
  function tube(a, b, rad, col, n = 5) {
    const [x, y] = frame(a, b);
    const ring = p => [...Array(n)].map((_, i) => {
      const ang = i / n * 6.2831853, c = Math.cos(ang), s = Math.sin(ang);
      return [p[0] + (x[0] * c + y[0] * s) * rad, p[1] + (x[1] * c + y[1] * s) * rad, p[2] + (x[2] * c + y[2] * s) * rad];
    });
    const A = ring(a), B = ring(b), na = A.map(p => nr(sub(p, a))), nb = B.map(p => nr(sub(p, b)));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(A[i], A[j], B[i], col, na[i], na[j], nb[i]);
      tri(A[j], B[j], B[i], col, na[j], nb[j], nb[i]);
    }
  }
  function torus(cx, cy, cz, R, r, col, n = 16, m = 7) {
    const p = (a, b) => [cx + (R + r * Math.cos(b)) * Math.sin(a), cy + r * Math.sin(b), cz + (R + r * Math.cos(b)) * Math.cos(a)];
    const ctr = a => [cx + R * Math.sin(a), cy, cz + R * Math.cos(a)];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a0 = i / n * 6.2831853, a1 = (i + 1) / n * 6.2831853, b0 = j / m * 6.2831853, b1 = (j + 1) / m * 6.2831853;
      const A = p(a0, b0), B = p(a1, b0), C = p(a0, b1), D = p(a1, b1);
      tri(A, B, C, col, nr(sub(A, ctr(a0))), nr(sub(B, ctr(a1))), nr(sub(C, ctr(a0))));
      tri(B, D, C, col, nr(sub(B, ctr(a1))), nr(sub(D, ctr(a1))), nr(sub(C, ctr(a0))));
    }
  }

  const OR = [.95, .52, .16], WH = [.97, .95, .91], DK = [.45, .2, .06], GR = [.18, .75, .28];
  const PK = [.96, .5, .55], RD = [.82, .07, .1], GD = [1, .82, .26], YN = [.78, .28, .6];
  ell(0, .30, -.06, .36, .25, .32, OR, 14, 10, 4);
  ell(0, .56, .1, .28, .3, .24, OR, 14, 10, 3);
  ell(0, .93, .18, .31, .29, .28, OR, 14, 10, 0);
  ell(0, .5, .3, .15, .18, .1, WH, 10, 8);
  ell(0, .8, .39, .14, .09, .1, WH, 10, 6);
  ell(0, 1.05, .36, .045, .09, .025, DK, 6, 4);
  ell(0, .835, .47, .03, .022, .02, PK, 6, 4);
  tube([-.045, .785, .475], [0, .755, .485], .007, [.4, .14, .16], 4);
  tube([.045, .785, .475], [0, .755, .485], .007, [.4, .14, .16], 4);
  for (const s of [-1, 1]) {
    ell(s * .12, .94, .41, .055, .068, .04, GR, 8, 6);
    ell(s * .12, .93, .445, .024, .04, .016, [.04, .04, .04], 6, 4);
    ell(s * .1, .965, .462, .013, .013, .008, [1, 1, 1], 4, 3);
    ell(s * .09, 1.02, .38, .04, .075, .025, DK, 6, 4);
    cone([s * .2, 1.28, .05], [s * .14, 1.06, .1], .12, OR, 10);
    cone([s * .17, 1.2, .13], [s * .13, 1.08, .15], .06, PK, 8);
    ell(s * .13, .22, .27, .065, .18, .07, OR, 8, 6, 2);
    ell(s * .13, .05, .34, .075, .042, .085, WH, 8, 5);
    ell(s * .18, .045, -.12, .08, .04, .1, WH, 8, 5);
    tube([s * .07, .84, .47], [s * .4, .92, .4], .007, WH, 4);
    tube([s * .07, .8, .48], [s * .42, .8, .36], .007, WH, 4);
    tube([s * .07, .77, .47], [s * .36, .68, .34], .007, WH, 4);
  }
  torus(0, .7, .18, .16, .028, RD);
  ell(0, .61, .35, .046, .052, .046, GD, 8, 6);
  ell(0, .59, .39, .014, .022, .008, [.28, .16, .05], 4, 3);
  for (let i = 0; i < 11; i++) {
    const t = i / 10, r = .072 * (1 - t * .5) + .02;
    ell(.04 + Math.sin(t * 1.65) * .46, .18 + Math.sin(t * 3.1416) * .32, -.36 + t * .2, r, r * .86, r, OR, 7, 5, 3);
  }
  ell(.58, .15, .4, .16, .16, .16, YN, 12, 8, -6);
  tube([.46, .24, .4], [.72, .08, .36], .014, YN, 5);
  tube([.5, .26, .5], [.7, .08, .48], .012, [.95, .62, .82], 5);
  ell(0, -.02, .06, 1.55, .02, 1.45, [.6, .7, .54], 18, 4);
  ell(.05, .012, .1, .52, .008, .4, [.32, .38, .28], 12, 3);

  const shader = device.createShaderModule({ code: `
    struct Uni { mvp: mat4x4<f32>, eye: vec4<f32>, light: vec4<f32> }
    @group(0) @binding(0) var<uniform> u: Uni;
    struct Out { @builtin(position) clip: vec4<f32>, @location(0) nrm: vec3<f32>, @location(1) col: vec3<f32>, @location(2) wp: vec3<f32> }
    @vertex fn vs(@location(0) p: vec3<f32>, @location(1) n: vec3<f32>, @location(2) c: vec3<f32>) -> Out {
      var o: Out; o.clip = u.mvp * vec4<f32>(p, 1.0); o.nrm = n; o.col = c; o.wp = p; return o;
    }
    @fragment fn fs(i: Out) -> @location(0) vec4<f32> {
      let n = normalize(i.nrm);
      let L = normalize(u.light.xyz);
      let V = normalize(u.eye.xyz - i.wp);
      let wrap = clamp((dot(n, L) + 0.42) / 1.42, 0.0, 1.0);
      let H = normalize(L + V);
      let metal = step(0.9, i.col.r) * step(0.7, i.col.g) * step(i.col.b, 0.45);
      let spec = pow(clamp(dot(n, H), 0.0, 1.0), mix(22.0, 70.0, metal)) * mix(0.22, 0.75, metal);
      let fill = clamp(dot(n, normalize(vec3<f32>(-0.45, 0.3, -0.25))), 0.0, 1.0);
      let rim = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.6);
      let lit = i.col * (0.2 + wrap * 0.72 + fill * 0.12) + vec3<f32>(1.0, 0.96, 0.88) * (spec + rim * 0.1);
      return vec4<f32>(lit, 1.0);
    }` });
  const vb = device.createBuffer({ size: V.length * 4, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(vb, 0, new Float32Array(V));
  const ub = device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const pipe = device.createRenderPipeline({
    layout: "auto",
    vertex: { module: shader, entryPoint: "vs", buffers: [{ arrayStride: 36, attributes: [
      { shaderLocation: 0, offset: 0, format: "float32x3" },
      { shaderLocation: 1, offset: 12, format: "float32x3" },
      { shaderLocation: 2, offset: 24, format: "float32x3" }] }] },
    fragment: { module: shader, entryPoint: "fs", targets: [{ format: fmt }] },
    primitive: { topology: "triangle-list", cullMode: "none" },
    depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" }
  });
  const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }] });
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const persp = (fy, asp, n, f) => { const t = 1 / Math.tan(fy / 2), i = 1 / (n - f); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, f * i, -1, 0, 0, n * f * i, 0]); };
  const look = (eye, tar) => {
    const z = nr(sub(eye, tar)), x = nr(cr([0, 1, 0], z)), y = cr(z, x), d = (v, p) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, eye), -d(y, eye), -d(z, eye), 1]);
  };
  let yaw = .32, pitch = .2, dist = 2.4, drag = 0, lx = 0, ly = 0;
  canvas.onpointerdown = e => { drag = 1; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointerup = canvas.onpointercancel = () => drag = 0;
  canvas.onpointermove = e => { if (!drag) return; yaw += (e.clientX - lx) * .01; pitch = Math.max(-1.15, Math.min(1.2, pitch + (e.clientY - ly) * .01)); lx = e.clientX; ly = e.clientY; };
  canvas.addEventListener("wheel", e => { e.preventDefault(); dist = Math.min(7, Math.max(1.25, dist * (1 + e.deltaY * .001))); }, { passive: false });
  const u = new Float32Array(24), tgt = [.02, .5, .1];
  const draw = () => {
    const asp = canvas.width / canvas.height, fov = asp < 1 ? Math.min(1.35, .62 / asp) : .62;
    const cp = Math.cos(pitch), eye = [tgt[0] + Math.sin(yaw) * cp * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(yaw) * cp * dist];
    u.set(mul(persp(fov, asp, .05, 40), look(eye, tgt)));
    u.set([eye[0], eye[1], eye[2], 1], 16);
    u.set([.38, .84, .4, 0], 20);
    device.queue.writeBuffer(ub, 0, u);
    const enc = device.createCommandEncoder();
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: .64, g: .77, b: .88, a: 1 }, loadOp: "clear", storeOp: "store" }],
      depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "store" }
    });
    pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.setVertexBuffer(0, vb); pass.draw(V.length / 9); pass.end();
    device.queue.submit([enc.finish()]);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
