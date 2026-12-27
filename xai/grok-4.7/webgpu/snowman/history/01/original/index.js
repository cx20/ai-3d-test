(() => {
  const canvas = document.getElementById("gpu");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none";
  document.documentElement.style.cssText = "height:100%;margin:0;background:#8aa4bc";
  document.body.style.cssText = "height:100%;margin:0;overflow:hidden";

  const fail = (text) => {
    const n = document.createElement("div");
    n.textContent = text;
    n.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:28px;text-align:center;color:#f4f7fb;background:#1c3348;line-height:1.6";
    document.body.appendChild(n);
  };

  if (!navigator.gpu) {
    fail("WebGPU を利用できません。最新の Chrome または Edge で、WebGPU を有効にして開き直してください。");
    return;
  }

  const wgsl = `
struct U {
  yaw: f32, pitch: f32, dist: f32, aspect: f32,
  time: f32, fit: f32, _a: f32, _b: f32,
}
@group(0) @binding(0) var<uniform> u: U;

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f }

@vertex fn vs(@builtin(vertex_index) i: u32) -> VOut {
  var t = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o: VOut;
  o.pos = vec4f(t[i], 0.0, 1.0);
  o.uv = t[i];
  return o;
}

fn u2(a: vec2f, b: vec2f) -> vec2f { return select(a, b, b.x < a.x); }
fn sat(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }

fn sdSphere(p: vec3f, r: f32) -> f32 { return length(p) - r; }
fn sdBox(p: vec3f, b: vec3f) -> f32 {
  let q = abs(p) - b;
  return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}
fn sdCyl(p: vec3f, r: f32, h: f32) -> f32 {
  let d = abs(vec2f(length(p.xz), p.y)) - vec2f(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, vec2f(0.0)));
}
fn sdCap(p: vec3f, a: vec3f, b: vec3f, r: f32) -> f32 {
  let pa = p - a; let ba = b - a;
  let h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
fn sdTorus(p: vec3f, t: vec2f) -> f32 {
  let q = vec2f(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}
fn sdCone(p: vec3f, r: f32, h: f32) -> f32 {
  let hyp = sqrt(r * r + h * h);
  let c = vec2f(r / hyp, h / hyp);
  let q = h * vec2f(c.x / c.y, -1.0);
  let w = vec2f(length(p.xz), p.y);
  let a = w - q * clamp(dot(w, q) / dot(q, q), 0.0, 1.0);
  let b = w - q * vec2f(clamp(w.x / q.x, 0.0, 1.0), 1.0);
  let k = sign(q.y);
  let d = min(dot(a, a), dot(b, b));
  let s = max(k * (w.x * q.y - w.y * q.x), k * (w.y - q.y));
  return sqrt(d) * sign(s);
}

fn scene(p: vec3f) -> vec2f {
  var r = vec2f(p.y, 0.0);
  r = u2(r, vec2f(sdSphere(p - vec3f(0.0, 0.58, 0.0), 0.70), 0.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.0, 1.52, 0.0), 0.50), 0.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.0, 2.20, 0.0), 0.36), 0.0));
  r = u2(r, vec2f(sdCyl(p - vec3f(0.0, 2.60, 0.0), 0.50, 0.028), 3.0));
  r = u2(r, vec2f(sdCyl(p - vec3f(0.0, 2.90, 0.0), 0.27, 0.26), 3.0));
  r = u2(r, vec2f(sdCyl(p - vec3f(0.0, 2.68, 0.0), 0.275, 0.035), 3.0));
  r = u2(r, vec2f(sdTorus(p - vec3f(0.0, 1.90, 0.0), vec2f(0.40, 0.062)), 4.0));
  r = u2(r, vec2f(sdCap(p, vec3f(0.16, 1.86, 0.30), vec3f(0.34, 1.12, 0.58), 0.055), 4.0));
  r = u2(r, vec2f(sdCap(p, vec3f(-0.02, 1.84, 0.34), vec3f(0.06, 1.28, 0.64), 0.042), 4.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(-0.12, 2.28, 0.30), 0.045), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.12, 2.28, 0.30), 0.045), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(-0.10, 2.29, 0.335), 0.016), 0.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.14, 2.29, 0.335), 0.016), 0.0));
  let nose = p - vec3f(0.0, 2.16, 0.70);
  r = u2(r, vec2f(sdCone(vec3f(nose.x, nose.z, nose.y), 0.075, 0.40), 2.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(-0.15, 2.04, 0.31), 0.026), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(-0.07, 2.00, 0.325), 0.024), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.02, 1.985, 0.33), 0.023), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.10, 2.00, 0.325), 0.024), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.16, 2.045, 0.305), 0.026), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.0, 1.66, 0.46), 0.055), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.0, 1.42, 0.44), 0.05), 1.0));
  r = u2(r, vec2f(sdSphere(p - vec3f(0.02, 0.78, 0.66), 0.06), 1.0));
  r = u2(r, vec2f(sdCap(p, vec3f(-0.38, 1.58, 0.08), vec3f(-1.15, 1.82, 0.32), 0.04), 5.0));
  r = u2(r, vec2f(sdCap(p, vec3f(-0.92, 1.74, 0.24), vec3f(-1.22, 1.98, 0.12), 0.026), 5.0));
  r = u2(r, vec2f(sdCap(p, vec3f(-0.98, 1.76, 0.26), vec3f(-1.18, 1.58, 0.42), 0.022), 5.0));
  r = u2(r, vec2f(sdCap(p, vec3f(0.38, 1.56, 0.06), vec3f(1.12, 1.28, 0.28), 0.04), 5.0));
  r = u2(r, vec2f(sdCap(p, vec3f(0.88, 1.38, 0.20), vec3f(1.18, 1.52, 0.08), 0.024), 5.0));
  r = u2(r, vec2f(sdCap(p, vec3f(0.90, 1.36, 0.22), vec3f(1.05, 1.12, 0.36), 0.022), 5.0));
  let tp = p - vec3f(-1.48, 0.0, -0.28);
  r = u2(r, vec2f(sdCyl(tp - vec3f(0.0, 0.32, 0.0), 0.07, 0.32), 5.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 2.20, 0.0), 0.40, 0.52), 8.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 1.78, 0.0), 0.62, 0.60), 8.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 1.32, 0.0), 0.84, 0.68), 8.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 2.26, 0.0), 0.20, 0.26), 0.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 1.86, 0.0), 0.26, 0.20), 0.0));
  r = u2(r, vec2f(sdCone(tp - vec3f(0.0, 1.42, 0.0), 0.32, 0.18), 0.0));
  r = u2(r, vec2f(sdSphere(tp - vec3f(0.0, 0.08, 0.0), 0.28), 0.0));
  let lp = p - vec3f(1.22, 0.0, 0.70);
  r = u2(r, vec2f(sdCyl(lp - vec3f(0.0, 0.26, 0.0), 0.022, 0.26), 6.0));
  r = u2(r, vec2f(sdCyl(lp - vec3f(0.0, 0.50, 0.0), 0.105, 0.016), 6.0));
  r = u2(r, vec2f(sdCyl(lp - vec3f(0.0, 0.78, 0.0), 0.105, 0.016), 6.0));
  r = u2(r, vec2f(sdCone(lp - vec3f(0.0, 0.98, 0.0), 0.13, 0.18), 6.0));
  r = u2(r, vec2f(sdCap(lp, vec3f(0.08, 0.50, 0.08), vec3f(0.08, 0.78, 0.08), 0.012), 6.0));
  r = u2(r, vec2f(sdCap(lp, vec3f(-0.08, 0.50, 0.08), vec3f(-0.08, 0.78, 0.08), 0.012), 6.0));
  r = u2(r, vec2f(sdCap(lp, vec3f(0.08, 0.50, -0.08), vec3f(0.08, 0.78, -0.08), 0.012), 6.0));
  r = u2(r, vec2f(sdCap(lp, vec3f(-0.08, 0.50, -0.08), vec3f(-0.08, 0.78, -0.08), 0.012), 6.0));
  r = u2(r, vec2f(sdSphere(lp - vec3f(0.0, 0.64, 0.0), 0.062), 7.0));
  for (var i = 0u; i < 6u; i++) {
    let fi = f32(i);
    let px = fract(sin(fi * 17.1) * 43.7) * 5.4 - 2.7;
    let pz = fract(sin(fi * 9.7) * 27.4) * 5.4 - 2.4;
    let py = fract(fi * 0.17 + u.time * 0.045) * 3.4 + 0.25;
    r = u2(r, vec2f(sdSphere(p - vec3f(px, py, pz), 0.028), 0.0));
  }
  return r;
}

fn nrm(p: vec3f) -> vec3f {
  let e = vec2f(0.0016, 0.0);
  return normalize(vec3f(
    scene(p + e.xyy).x - scene(p - e.xyy).x,
    scene(p + e.yxy).x - scene(p - e.yxy).x,
    scene(p + e.yyx).x - scene(p - e.yyx).x));
}

fn shadeAt(ro: vec3f, rd: vec3f) -> vec3f {
  let sun = normalize(vec3f(0.42, 0.78, 0.28));
  let sky = mix(vec3f(0.78, 0.84, 0.90), vec3f(0.38, 0.55, 0.78), sat(rd.y * 0.55 + 0.35));
  var t = 0.0;
  var mat = -1.0;
  var hit = ro;
  for (var i = 0; i < 64; i++) {
    hit = ro + rd * t;
    let h = scene(hit);
    if (h.x < 0.002 * t) { mat = h.y; break; }
    t += h.x * 0.85;
    if (t > 28.0) { break; }
  }
  if (mat < 0.0) { return sky; }
  var n = nrm(hit);
  if (mat < 0.5) {
    let g = sin(hit.x * 9.0) * sin(hit.z * 8.0) * 0.04;
    n = normalize(n + vec3f(g, 0.0, sin(hit.z * 11.0) * 0.03));
  }
  var sh = 1.0;
  var ts = 0.04;
  for (var j = 0; j < 18; j++) {
    let hs = scene(hit + n * 0.02 + sun * ts).x;
    if (hs < 0.002) { sh = 0.28; break; }
    sh = min(sh, 10.0 * hs / ts);
    ts += hs;
    if (ts > 7.0) { break; }
  }
  sh = clamp(sh, 0.28, 1.0);
  let lamp = vec3f(1.22, 0.64, 0.70);
  let lv = lamp - hit;
  let ld = length(lv);
  let ldir = lv / max(ld, 0.001);
  let latt = 1.7 / (1.0 + ld * ld * 1.5);
  var alb = vec3f(0.94, 0.96, 0.98);
  var specP = 28.0;
  var specA = 0.08;
  var emit = vec3f(0.0);
  if (mat > 0.5 && mat < 1.5) { alb = vec3f(0.07, 0.07, 0.08); specA = 0.25; }
  if (mat > 1.5 && mat < 2.5) { alb = vec3f(0.95, 0.42, 0.08); specA = 0.2; }
  if (mat > 2.5 && mat < 3.5) { alb = vec3f(0.015, 0.015, 0.02); specP = 64.0; specA = 0.7; }
  if (mat > 3.5 && mat < 4.5) { alb = vec3f(0.72, 0.06, 0.09); specA = 0.18; }
  if (mat > 4.5 && mat < 5.5) { alb = vec3f(0.32, 0.20, 0.10); specA = 0.05; }
  if (mat > 5.5 && mat < 6.5) { alb = vec3f(0.22, 0.14, 0.07); specP = 40.0; specA = 0.45; }
  if (mat > 6.5 && mat < 7.5) { alb = vec3f(1.0, 0.72, 0.28); emit = vec3f(1.8, 0.85, 0.25); sh = 1.0; }
  if (mat > 7.5) { alb = vec3f(0.10, 0.30, 0.14); specA = 0.06; }
  let diff = sat(dot(n, sun)) * sh;
  let warm = sat(dot(n, ldir)) * latt;
  let hv = normalize(sun - rd);
  let sp = pow(sat(dot(n, hv)), specP) * specA * sh;
  var col = alb * (vec3f(0.34, 0.42, 0.55) * (0.45 + 0.55 * sat(n.y)) + vec3f(1.0, 0.95, 0.86) * diff + vec3f(1.0, 0.55, 0.22) * warm);
  col += vec3f(1.0, 0.95, 0.8) * sp + emit;
  let fog = exp(-0.018 * t);
  return mix(sky, col, fog);
}

@fragment fn fs(@location(0) uv: vec2f) -> @location(0) vec4f {
  let cp = cos(u.pitch); let sp = sin(u.pitch);
  let cy = cos(u.yaw); let sy = sin(u.yaw);
  let target = vec3f(-0.08, 1.20, 0.08);
  let ro = target + vec3f(sy * cp, sp, cy * cp) * u.dist * u.fit;
  let ww = normalize(target - ro);
  let uu = normalize(cross(ww, vec3f(0.0, 1.0, 0.0)));
  let vv = cross(uu, ww);
  let rd = normalize(ww * 2.05 + uu * uv.x * u.aspect + vv * uv.y);
  var col = shadeAt(ro, rd);
  col = col / (1.0 + col);
  col = pow(max(col, vec3f(0.0)), vec3f(0.92));
  return vec4f(col, 1.0);
}
`;

  (async () => {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      fail("WebGPU アダプタを取得できません。対応ブラウザでハードウェアアクセラレーションを有効にしてください。");
      return;
    }
    const device = await adapter.requestDevice();
    const ctx = canvas.getContext("webgpu");
    if (!ctx) {
      fail("WebGPU コンテキストを作成できません。");
      return;
    }
    const format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "opaque" });
    const module = device.createShaderModule({ code: wgsl });
    const pipe = device.createRenderPipeline({
      layout: "auto",
      vertex: { module, entryPoint: "vs" },
      fragment: { module, entryPoint: "fs", targets: [{ format }] },
      primitive: { topology: "triangle-list" },
    });
    const ub = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }] });
    const data = new Float32Array(8);
    let yaw = 0.28, pitch = 0.16, dist = 4.85, drag = false, lx = 0, ly = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
    };
    resize();
    addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", (e) => {
      drag = true; lx = e.clientX; ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointerup", () => { drag = false; });
    canvas.addEventListener("pointercancel", () => { drag = false; });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      yaw += (e.clientX - lx) * 0.005;
      pitch = Math.min(1.05, Math.max(-0.25, pitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      dist = Math.min(13, Math.max(2.7, dist * (1 + Math.sign(e.deltaY) * 0.06)));
    }, { passive: false });

    const frame = (now) => {
      const aspect = canvas.width / Math.max(1, canvas.height);
      data[0] = yaw; data[1] = pitch; data[2] = dist; data[3] = aspect;
      data[4] = now * 0.001;
      data[5] = aspect < 1 ? Math.min(1.9, 0.98 / aspect) : 1;
      device.queue.writeBuffer(ub, 0, data);
      const enc = device.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{
          view: ctx.getCurrentTexture().createView(),
          loadOp: "clear", storeOp: "store",
          clearValue: { r: 0.55, g: 0.68, b: 0.82, a: 1 },
        }],
      });
      pass.setPipeline(pipe);
      pass.setBindGroup(0, bg);
      pass.draw(3);
      pass.end();
      device.queue.submit([enc.finish()]);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  })().catch(() => fail("WebGPU の初期化に失敗しました。対応ブラウザで開き直してください。"));
})();
