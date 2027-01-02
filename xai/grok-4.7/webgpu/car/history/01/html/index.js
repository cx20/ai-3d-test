const canvas = document.getElementById('gpu');
const fail = (t) => {
  const n = document.createElement('p');
  n.textContent = t;
  n.style.cssText = 'font:16px sans-serif;margin:2rem;color:#123';
  (document.body || document.documentElement).replaceChildren(n);
};
const wgsl = `
struct U { a: vec4f, b: vec4f }
struct Hit { d: f32, m: f32 }
@group(0) @binding(0) var<uniform> u: U;

fn sdRB(p: vec3f, b: vec3f, r: f32) -> f32 {
  let q = abs(p) - b + r;
  return length(max(q, vec3f(0))) + min(max(q.x, max(q.y, q.z)), 0) - r;
}
fn sdCX(p: vec3f, r: f32, h: f32) -> f32 {
  let d = abs(vec2f(length(p.yz), p.x)) - vec2f(r, h);
  return min(max(d.x, d.y), 0) + length(max(d, vec2f(0)));
}
fn near(a: Hit, b: Hit) -> Hit { if (b.d < a.d) { return b; } return a; }
fn wheel(p: vec3f) -> Hit {
  return near(Hit(sdCX(p, 0.32, 0.10), 3), Hit(sdCX(p, 0.16, 0.115), 4));
}
fn car(p: vec3f) -> Hit {
  var h = Hit(sdRB(p - vec3f(0, 0.56, 0.02), vec3f(0.82, 0.26, 1.62), 0.12), 1);
  h = near(h, Hit(sdRB(p - vec3f(0, 1.05, -0.12), vec3f(0.70, 0.30, 0.72), 0.10), 1));
  h = near(h, Hit(sdRB(p - vec3f(0.72, 1.08, -0.10), vec3f(0.05, 0.12, 0.36), 0.02), 2));
  h = near(h, Hit(sdRB(p - vec3f(-0.72, 1.08, -0.10), vec3f(0.05, 0.12, 0.36), 0.02), 2));
  h = near(h, Hit(sdRB(p - vec3f(0, 1.16, 0.62), vec3f(0.48, 0.11, 0.04), 0.02), 2));
  h = near(h, Hit(sdRB(p - vec3f(0, 1.12, -0.86), vec3f(0.44, 0.10, 0.04), 0.02), 2));
  let w = vec3f(0.87, 0.32, 1.12);
  h = near(h, wheel(p - vec3f(w.x, w.y, w.z)));
  h = near(h, wheel(p - vec3f(-w.x, w.y, w.z)));
  h = near(h, wheel(p - vec3f(w.x, w.y, -w.z)));
  h = near(h, wheel(p - vec3f(-w.x, w.y, -w.z)));
  h = near(h, Hit(sdRB(p - vec3f(0.48, 0.54, 1.66), vec3f(0.13, 0.06, 0.04), 0.02), 5));
  h = near(h, Hit(sdRB(p - vec3f(-0.48, 0.54, 1.66), vec3f(0.13, 0.06, 0.04), 0.02), 5));
  h = near(h, Hit(sdRB(p - vec3f(0.50, 0.56, -1.62), vec3f(0.14, 0.05, 0.035), 0.02), 6));
  h = near(h, Hit(sdRB(p - vec3f(-0.50, 0.56, -1.62), vec3f(0.14, 0.05, 0.035), 0.02), 6));
  return h;
}
fn scene(p: vec3f) -> Hit { return near(Hit(p.y, 0), car(p)); }
fn norm(p: vec3f) -> vec3f {
  let e = vec2f(0.0015, 0);
  let d = scene(p).d;
  return normalize(vec3f(scene(p+e.xyy).d-d, scene(p+e.yxy).d-d, scene(p+e.yyx).d-d));
}
fn shade(p: vec3f, n: vec3f, m: f32, rd: vec3f) -> vec3f {
  if (m > 4.5 && m < 5.5) { return vec3f(1, 0.96, 0.75); }
  if (m > 5.5) { return vec3f(0.92, 0.07, 0.05); }
  let L = normalize(vec3f(0.4, 0.85, 0.3));
  let ndl = max(dot(n, L), 0);
  let spec = pow(max(dot(reflect(-L, n), -rd), 0), 36);
  if (m < 0.5) {
    let sh = 1.0 - smoothstep(0.22, 1.08, length(p.xz / vec2f(1.2, 2.05)));
    return mix(vec3f(0.64, 0.66, 0.62), vec3f(0.28, 0.29, 0.28), sh) * (0.5 + 0.5 * ndl);
  }
  var c = vec3f(0.15, 0.38, 0.82);
  var sp = 0.25;
  if (m == 2.0) {
    let fr = pow(1 - max(dot(n, -rd), 0), 2);
    c = mix(vec3f(0.03, 0.06, 0.1), vec3f(0.62, 0.76, 0.9), fr);
    sp = 0.45;
  } else if (m == 3.0) {
    c = vec3f(0.02, 0.02, 0.022); sp = 0.05;
  } else if (m == 4.0) {
    c = vec3f(0.75, 0.76, 0.78); sp = 0.55;
  }
  return c * (0.22 + 0.78 * ndl) + spec * sp;
}

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let x = select(-1.0, 3.0, i == 1u);
  let y = select(-1.0, 3.0, i == 2u);
  return vec4f(x, y, 0, 1);
}
@fragment fn fs(@builtin(position) frag: vec4f) -> @location(0) vec4f {
  let res = max(u.a.xy, vec2f(1));
  let aspect = res.x / res.y;
  var uv = frag.xy / res * 2 - 1;
  uv.y = -uv.y;
  let dist = u.b.x * max(1.0, 0.95 / aspect);
  let cp = cos(u.a.w); let sp = sin(u.a.w);
  let cy = cos(u.a.z); let sy = sin(u.a.z);
  let lookAt = vec3f(0, 0.6, 0);
  let ro = lookAt + vec3f(sy * cp, sp, cy * cp) * dist;
  let fwd = normalize(lookAt - ro);
  let right = normalize(cross(fwd, vec3f(0, 1, 0)));
  let up = cross(right, fwd);
  let rd = normalize(fwd + right * uv.x * aspect * 0.42 + up * uv.y * 0.42);
  var t = 0.0;
  var hit = Hit(1, -1);
  for (var i = 0; i < 80; i++) {
    let p = ro + rd * t;
    let s = scene(p);
    if (s.d < 0.002) { hit = s; break; }
    t += s.d;
    if (t > 40) { break; }
  }
  var col = mix(vec3f(0.45, 0.62, 0.84), vec3f(0.88, 0.92, 0.96), rd.y * 0.5 + 0.5);
  if (hit.m >= 0) { col = shade(ro + rd * t, norm(ro + rd * t), hit.m, rd); }
  return vec4f(col, 1);
}
`;

async function boot() {
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return fail('WebGPU アダプタを取得できません。');
    const device = await adapter.requestDevice();
    const format = navigator.gpu.getPreferredCanvasFormat();
    const ctx = canvas.getContext('webgpu');
    ctx.configure({ device, format, alphaMode: 'opaque' });
    document.documentElement.style.height = '100%';
    document.body.style.cssText = 'margin:0;height:100%;overflow:hidden;background:#9bb';
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
    const module = device.createShaderModule({ code: wgsl });
    const info = await module.getCompilationInfo();
    if (info.messages.some((m) => m.type === 'error')) return fail('シェーダーをコンパイルできません。');
    const pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'vs' },
      fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    });
    const uni = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const bind = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uni } }],
    });
    let yaw = 0.62, pitch = 0.36, dist = 6.8, down = false, px = 0, py = 0;
    canvas.addEventListener('pointerdown', (e) => {
      down = true; px = e.clientX; py = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    addEventListener('pointerup', () => { down = false; });
    canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      yaw += (e.clientX - px) * 0.007;
      pitch = Math.min(1.15, Math.max(0, pitch + (e.clientY - py) * 0.007));
      px = e.clientX; py = e.clientY;
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      dist = Math.min(18, Math.max(3.2, dist * (e.deltaY > 0 ? 1.07 : 0.93)));
    }, { passive: false });
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor((canvas.clientWidth || innerWidth) * dpr));
      canvas.height = Math.max(1, Math.floor((canvas.clientHeight || innerHeight) * dpr));
    };
    addEventListener('resize', fit);
    new ResizeObserver(fit).observe(canvas);
    fit();
    const loop = () => {
      const enc = device.createCommandEncoder();
      const view = ctx.getCurrentTexture().createView();
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.5, g: 0.65, b: 0.82, a: 1 } }],
      });
      device.queue.writeBuffer(uni, 0, new Float32Array([canvas.width, canvas.height, yaw, pitch, dist, 0, 0, 0]));
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bind);
      pass.draw(3);
      pass.end();
      device.queue.submit([enc.finish()]);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } catch (e) {
    fail('WebGPU を初期化できません。');
  }
}

if (!canvas || !navigator.gpu) fail('このブラウザは WebGPU に対応していません。');
else boot();
