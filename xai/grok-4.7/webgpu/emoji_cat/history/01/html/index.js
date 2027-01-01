const canvas = document.getElementById('gpu');
const fail = (m) => {
  const d = document.createElement('div');
  d.textContent = m;
  d.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font:16px/1.6 sans-serif;background:#1b1b1b;color:#f3f3f3';
  document.body.append(d);
};

const sphere = (st, sl) => {
  const p = [], n = [], ix = [];
  for (let i = 0; i <= st; i++) {
    const v = i / st * Math.PI, sv = Math.sin(v), cv = Math.cos(v);
    for (let j = 0; j <= sl; j++) {
      const u = j / sl * 6.2831853, x = sv * Math.cos(u), z = sv * Math.sin(u);
      p.push(x, cv, z); n.push(x, cv, z);
    }
  }
  const row = sl + 1;
  for (let i = 0; i < st; i++) for (let j = 0; j < sl; j++) {
    const a = i * row + j;
    ix.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
  }
  return [p, n, ix];
};
const cone = (sl) => {
  const p = [0, 1, 0], n = [0, .35, 0], ix = [];
  for (let j = 0; j <= sl; j++) {
    const u = j / sl * 6.2831853, x = Math.cos(u), z = Math.sin(u);
    p.push(x, 0, z); n.push(x, .45, z);
  }
  for (let j = 0; j < sl; j++) ix.push(0, j + 1, j + 2);
  const b = p.length / 3;
  p.push(0, 0, 0); n.push(0, -1, 0);
  for (let j = 0; j <= sl; j++) {
    const u = j / sl * 6.2831853;
    p.push(Math.cos(u), 0, Math.sin(u)); n.push(0, -1, 0);
  }
  for (let j = 0; j < sl; j++) ix.push(b, b + j + 2, b + j + 1);
  return [p, n, ix];
};

const vt = [], id = [];
const add = (src, tx, ty, tz, sx, sy, sz, col, ay = 0, az = 0) => {
  const [p, nm, ix] = src, base = vt.length / 9;
  const cy = Math.cos(ay), sya = Math.sin(ay), cz = Math.cos(az), sza = Math.sin(az);
  for (let i = 0; i < p.length; i += 3) {
    let x = p[i] * sx, y = p[i + 1] * sy, z = p[i + 2] * sz;
    let nx = nm[i] / sx, ny = nm[i + 1] / sy, nz = nm[i + 2] / sz;
    const x1 = x * cy + z * sya, z1 = -x * sya + z * cy;
    const nx1 = nx * cy + nz * sya, nz1 = -nx * sya + nz * cy;
    const px = x1 * cz - y * sza, py = x1 * sza + y * cz;
    const nnx = nx1 * cz - ny * sza, nny = nx1 * sza + ny * cz;
    const L = Math.hypot(nnx, nny, nz1) || 1;
    vt.push(px + tx, py + ty, z1 + tz, nnx / L, nny / L, nz1 / L, col[0], col[1], col[2]);
  }
  for (const k of ix) id.push(k + base);
};

const Y = [1, .8, .12], PK = [1, .45, .58], OR = [.95, .42, .06];
const BK = [.04, .04, .05], WH = [1, 1, 1], DK = [.38, .12, .13], WK = [.98, .94, .88];
const S = sphere(12, 16), K = cone(12);
const skin = (x, y) => Math.sqrt(Math.max(0, 1 - x * x - y * y));

add(S, 0, 0, 0, 1, 1, 1, Y);
add(K, -.5, .52, -.05, .42, .9, .18, Y, 0, .46);
add(K, .5, .52, -.05, .42, .9, .18, Y, 0, -.46);
add(K, -.48, .64, .16, .21, .5, .07, PK, 0, .46);
add(K, .48, .64, .16, .21, .5, .07, PK, 0, -.46);
[[0, .5, 0], [-.2, .56, .52], [.2, .56, -.52]].forEach(([x, y, a]) =>
  add(S, x, y, skin(x, y) + .03, .055, .2, .04, OR, 0, a));
for (const s of [-1, 1]) {
  const x = s * .36, y = .1, z = skin(x, y);
  add(S, x, y, z - .05, .165, .185, .12, BK);
  add(S, x + .05, y + .07, z + .07, .046, .046, .03, WH);
}
add(S, 0, -.17, .96, .11, .08, .075, PK);
add(S, 0, -.3, skin(0, -.3) + .025, .022, .065, .02, DK);
for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) {
  const t = i / 4, x = s * (.05 + t * .25), y = -.36 - Math.sin(t * Math.PI) * .1;
  add(S, x, y, skin(x, y) + .02, .032, .028, .02, DK);
}
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
  const y = -.04 - i * .12;
  add(S, s * .96, y, .88, .4, .02, .02, WK, -.42 * s, s * (.3 - i * .28));
}

const wgsl = `
struct U { mvp: mat4x4<f32>, eye: vec4<f32>, light: vec4<f32> }
@group(0) @binding(0) var<uniform> u: U;
struct In { @location(0) p: vec3<f32>, @location(1) n: vec3<f32>, @location(2) c: vec3<f32> }
struct Out { @builtin(position) pos: vec4<f32>, @location(0) n: vec3<f32>, @location(1) c: vec3<f32>, @location(2) w: vec3<f32> }
@vertex fn vs(i: In) -> Out {
  var o: Out;
  o.pos = u.mvp * vec4(i.p, 1.);
  o.n = i.n; o.c = i.c; o.w = i.p;
  return o;
}
@fragment fn fs(i: Out) -> @location(0) vec4<f32> {
  let n = normalize(i.n);
  let l = normalize(u.light.xyz);
  let ndl = max(dot(n, l), 0.);
  let fill = max(dot(n, normalize(vec3(-.35, .3, .45))), 0.);
  let h = normalize(l + normalize(u.eye.xyz - i.w));
  let spec = pow(max(dot(n, h), 0.), 40.) * .38;
  return vec4(i.c * (.26 + .58 * ndl + .16 * fill) + vec3(spec), 1.);
}`;

const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
};
const view = (ex, ey, ez, tx, ty, tz) => {
  let zx = ex - tx, zy = ey - ty, zz = ez - tz, L = Math.hypot(zx, zy, zz);
  zx /= L; zy /= L; zz /= L;
  let xx = zz, xy = 0, xz = -zx;
  L = Math.hypot(xx, xz) || 1; xx /= L; xz /= L;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1
  ]);
};
const proj = (fov, aspect, near, far) => {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, far * nf, -1, 0, 0, near * far * nf, 0]);
};

let yaw = 0, pitch = .18, dist = 3.75, drag = 0, lx = 0, ly = 0, depth;
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none;display:block';
document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
canvas.onpointerdown = (e) => { drag = 1; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); };
canvas.onpointerup = canvas.onpointercancel = () => { drag = 0; };
canvas.onpointermove = (e) => {
  if (!drag) return;
  yaw -= (e.clientX - lx) * .008;
  pitch = Math.max(-1.15, Math.min(1.15, pitch - (e.clientY - ly) * .008));
  lx = e.clientX; ly = e.clientY;
};
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  dist = Math.max(2.1, Math.min(9, dist * (e.deltaY > 0 ? 1.07 : .93)));
}, { passive: false });

(async () => {
  if (!navigator.gpu) return fail('WebGPU に対応していないブラウザです。最新の Chrome または Edge で開いてください。');
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter?.requestDevice();
  if (!device) return fail('WebGPU の初期化に失敗しました。対応ブラウザの最新版で再度お試しください。');
  const ctx = canvas.getContext('webgpu');
  if (!ctx) return fail('WebGPU コンテキストを作成できませんでした。');
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });
  const pipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: device.createShaderModule({ code: wgsl }), entryPoint: 'vs', buffers: [{ arrayStride: 36, attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x3' }
    ] }] },
    fragment: { module: device.createShaderModule({ code: wgsl }), entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const vbuf = device.createBuffer({ size: vt.length * 4, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(vbuf, 0, new Float32Array(vt));
  const i16 = new Uint16Array(id), pad = new Uint8Array(Math.ceil(i16.byteLength / 4) * 4);
  pad.set(new Uint8Array(i16.buffer));
  const ibuf = device.createBuffer({ size: pad.length, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(ibuf, 0, pad);
  const ubuf = device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 1 || h < 1) return false;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.floor(w * dpr), H = Math.floor(h * dpr);
    if (depth && canvas.width === W && canvas.height === H) return true;
    canvas.width = W; canvas.height = H; depth?.destroy();
    depth = device.createTexture({ size: [W, H], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
    return true;
  };
  const frame = () => {
    if (resize()) {
      const aspect = canvas.width / canvas.height, fov0 = .78;
      const fov = aspect >= 1 ? fov0 : 2 * Math.atan(Math.tan(fov0 / 2) / aspect);
      const cp = Math.cos(pitch), sp = Math.sin(pitch), ty = .1;
      const ex = dist * cp * Math.sin(yaw), ey = ty + dist * sp, ez = dist * cp * Math.cos(yaw);
      const u = new Float32Array(24);
      u.set(mul(proj(fov, aspect, .4, 40), view(ex, ey, ez, 0, ty, 0)), 0);
      u.set([ex, ey, ez, 1], 16); u.set([.4, .85, .55, 0], 20);
      device.queue.writeBuffer(ubuf, 0, u);
      const enc = device.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: .34, g: .54, b: .72, a: 1 }, loadOp: 'clear', storeOp: 'store' }],
        depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' }
      });
      pass.setPipeline(pipe); pass.setBindGroup(0, bg);
      pass.setVertexBuffer(0, vbuf); pass.setIndexBuffer(ibuf, 'uint16');
      pass.drawIndexed(id.length); pass.end();
      device.queue.submit([enc.finish()]);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
