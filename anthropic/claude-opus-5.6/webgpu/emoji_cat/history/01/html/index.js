"use strict";

/*
 * 🐱 立体の猫の顔 — 生の WebGPU + WGSL
 *
 * 形状は符号付き距離関数 (SDF) で定義し、フラグメントシェーダーで
 * レイマーチングする。陰影、映り込み、床の影もすべて計算で作る。
 *
 * 操作: ドラッグ = 回転 / ホイール・ピンチ = ズーム
 */

const SHADER = /* wgsl */ `
struct Scene {
  eye     : vec4f,  // xyz: カメラ位置, w: tan(画角 / 2)
  right   : vec4f,
  up      : vec4f,
  forward : vec4f,
  screen  : vec4f,  // xy: 解像度, z: 1画素あたりのサンプル数
}

@group(0) @binding(0) var<uniform> scene : Scene;

// すべて正規化済みの方向
const KEY_DIR  = vec3f(-0.450, 0.675, 0.585);
const FILL_DIR = vec3f(0.605, -0.252, 0.756);
const BACK_DIR = vec3f(0.500, 0.450, -0.740);

const BOUND_CENTER = vec3f(0.0, 0.2, 0.0);
const BOUND_RADIUS = 1.78;
const FLOOR_Y = -1.0;

// ---------------------------------------------------------------- SDF の部品

fn smin(a : f32, b : f32, k : f32) -> f32 {
  let h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

fn smax(a : f32, b : f32, k : f32) -> f32 {
  return -smin(-a, -b, k);
}

fn ellipsoid(p : vec3f, r : vec3f) -> f32 {
  let k0 = length(p / r);
  let k1 = max(length(p / (r * r)), 0.0001);
  return k0 * (k0 - 1.0) / k1;
}

// y 軸に沿い、半径が r1 から r2 へ変わる丸い円錐
fn roundCone(p : vec3f, r1 : f32, r2 : f32, h : f32) -> f32 {
  let b = (r1 - r2) / h;
  let a = sqrt(1.0 - b * b);
  let q = vec2f(length(p.xz), p.y);
  let k = dot(q, vec2f(-b, a));
  if (k < 0.0) { return length(q) - r1; }
  if (k > a * h) { return length(q - vec2f(0.0, h)) - r2; }
  return dot(q, vec2f(a, b)) - r1;
}

// ---------------------------------------------------------------- 猫の形状
// 以下の q は x を絶対値にした座標。左右対称の部品を一度に扱う。

fn bodyDist(q : vec3f) -> f32 {
  let skull = ellipsoid(q, vec3f(1.15, 1.0, 0.9));
  let cheek = ellipsoid(q - vec3f(0.42, -0.25, 0.12), vec3f(0.72, 0.62, 0.70));
  return smin(skull, cheek, 0.25);
}

// 耳の局所座標。y が耳先方向で、z は薄くするため拡大してある。
fn earSpace(q : vec3f) -> vec3f {
  let p = q - vec3f(0.66, 0.55, 0.0);
  return vec3f(
    dot(p.xy, vec2f(0.939, -0.345)),
    dot(p.xy, vec2f(0.345, 0.939)),
    p.z / 0.55
  );
}

fn earHollow(e : vec3f) -> f32 {
  let shift = mix(0.30, 0.08, clamp(e.y / 0.9, 0.0, 1.0));
  return roundCone(e - vec3f(0.0, 0.02, shift), 0.36, 0.045, 0.70) * 0.55;
}

fn earDist(q : vec3f) -> f32 {
  let e = earSpace(q);
  let outer = roundCone(e, 0.46, 0.06, 0.9) * 0.55;
  return smax(outer, -earHollow(e), 0.04);
}

fn muzzleDist(q : vec3f) -> f32 {
  return ellipsoid(q - vec3f(0.17, -0.28, 0.80), vec3f(0.27, 0.20, 0.20));
}

// 鼻下の縦線と、口角の上がった「ω」形の線
fn mouthLine(p : vec2f) -> f32 {
  let a = p - vec2f(0.155, -0.30);
  var arc = length(vec2f(abs(a.x) - 0.155, a.y));
  if (a.y < 0.0) {
    arc = abs(length(a) - 0.155);
  }
  let stem = length(vec2f(p.x, p.y - clamp(p.y, -0.31, -0.20)));
  return min(arc, stem);
}

// 「ω」の下に開いた小さな口
fn mouthOpening(p : vec2f) -> f32 {
  let oval = (length((p - vec2f(0.0, -0.40)) / vec2f(0.115, 0.15)) - 1.0) * 0.115;
  let lip = 0.155 - length(p - vec2f(0.155, -0.30));
  return max(max(oval, lip), p.y + 0.31);
}

fn skinDist(q : vec3f) -> f32 {
  var d = bodyDist(q);
  if (q.y > -0.1) {
    d = smin(d, earDist(q), 0.12);
  } else {
    d = min(d, 0.09 - q.y);
  }
  if (q.z > 0.4) {
    d = smin(d, muzzleDist(q), 0.12);
    let cavity = max(mouthOpening(q.xy), -(d + 0.12));
    d = smax(d, -cavity, 0.018);
    d += 0.018 * (1.0 - smoothstep(0.0, 0.03, mouthLine(q.xy)));
  }
  return d;
}

fn eyeDist(q : vec3f) -> f32 {
  let p = q - vec3f(0.40, 0.13, 0.80);
  let r = vec3f(0.939 * p.x - 0.343 * p.z, p.y, 0.343 * p.x + 0.939 * p.z);
  return ellipsoid(r, vec3f(0.14, 0.18, 0.12));
}

fn noseDist(q : vec3f) -> f32 {
  let wing = ellipsoid(q - vec3f(0.055, -0.11, 0.95), vec3f(0.085, 0.06, 0.075));
  let tip = length(q - vec3f(0.0, -0.17, 0.95)) - 0.05;
  return smin(wing, tip, 0.06);
}

fn tongueDist(q : vec3f) -> f32 {
  return ellipsoid(q - vec3f(0.0, -0.52, 0.665), vec3f(0.085, 0.07, 0.08));
}

fn whisker(q : vec3f, a : vec3f, b : vec3f, lift : f32) -> f32 {
  let ab = b - a;
  let t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  var c = a + ab * t;
  c.y += lift * 4.0 * t * (1.0 - t);
  return length(q - c) - mix(0.015, 0.005, t);
}

fn whiskersDist(q : vec3f) -> f32 {
  let w1 = whisker(q, vec3f(0.58, -0.13, 0.78), vec3f(1.30, 0.03, 0.86), 0.045);
  let w2 = whisker(q, vec3f(0.60, -0.23, 0.79), vec3f(1.34, -0.24, 0.86), 0.035);
  let w3 = whisker(q, vec3f(0.58, -0.33, 0.77), vec3f(1.28, -0.51, 0.84), 0.030);
  return min(w1, min(w2, w3));
}

fn sceneDist(p : vec3f) -> f32 {
  let q = vec3f(abs(p.x), p.yz);
  let d = skinDist(q);

  // 顔の前面の部品は z > 0.55 にしかないため、離れた場所では計算を省く
  if (q.z <= 0.4) {
    return min(d, 0.55 - q.z);
  }
  let features = min(min(eyeDist(q), noseDist(q)), min(tongueDist(q), whiskersDist(q)));
  return min(d, features);
}

fn surfaceNormal(p : vec3f) -> vec3f {
  let e = vec2f(1.0, -1.0) * 0.0015;
  return normalize(
    e.xyy * sceneDist(p + e.xyy) +
    e.yyx * sceneDist(p + e.yyx) +
    e.yxy * sceneDist(p + e.yxy) +
    e.xxx * sceneDist(p + e.xxx)
  );
}

// ---------------------------------------------------------------- 材質

struct Surface {
  albedo   : vec3f,
  gloss    : f32,
  specular : f32,
  mirror   : f32,  // 環境の映り込みの強さ
}

fn stripe(p : vec2f, a : vec2f, b : vec2f, r1 : f32, r2 : f32) -> f32 {
  let ab = b - a;
  let t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - a - ab * t) - mix(r1, r2, t);
}

fn skinSurface(q : vec3f) -> Surface {
  var color = vec3f(1.0, 0.56, 0.065);

  // 額の縞。頭の丸みに沿う角度を縦座標に使う。
  let wrap = vec2f(q.x, atan2(q.y, q.z));
  let middle = stripe(wrap, vec2f(0.0, 0.57), vec2f(0.0, 1.36), 0.026, 0.066);
  let side = stripe(wrap, vec2f(0.205, 0.74), vec2f(0.255, 1.30), 0.022, 0.054);
  let stripes = 1.0 - smoothstep(-0.006, 0.006, min(middle, side));
  color = mix(color, vec3f(0.90, 0.20, 0.018), stripes);

  // 内耳
  let hollow = 1.0 - smoothstep(0.002, 0.022, earHollow(earSpace(q)));
  let onEar = smoothstep(0.01, 0.06, bodyDist(q));
  color = mix(color, vec3f(0.98, 0.30, 0.34), hollow * onEar);

  if (q.z > 0.4) {
    let muzzle = 1.0 - smoothstep(0.0, 0.06, muzzleDist(q));
    color = mix(color, vec3f(1.0, 0.83, 0.52), muzzle * 0.8);

    let b = q - vec3f(0.70, -0.17, 0.66);
    color = mix(color, vec3f(1.0, 0.30, 0.18), 0.42 * exp(-dot(b, b) * 22.0));

    let line = 1.0 - smoothstep(0.011, 0.018, mouthLine(q.xy));
    color = mix(color, vec3f(0.10, 0.030, 0.018), line);

    let opening = 1.0 - smoothstep(-0.006, 0.004, mouthOpening(q.xy));
    color = mix(color, vec3f(0.23, 0.025, 0.03), opening);
  }
  return Surface(color, 38.0, 0.16, 0.025);
}

fn surfaceAt(p : vec3f) -> Surface {
  let q = vec3f(abs(p.x), p.yz);
  let skin = skinDist(q);
  let eye = eyeDist(q);
  let nose = noseDist(q);
  let tongue = tongueDist(q);
  let hair = whiskersDist(q);
  let nearest = min(min(skin, eye), min(nose, min(tongue, hair)));

  if (nearest == eye) {
    return Surface(vec3f(0.006, 0.005, 0.007), 300.0, 0.0, 1.0);
  }
  if (nearest == nose) {
    return Surface(vec3f(0.96, 0.20, 0.27), 85.0, 0.50, 0.12);
  }
  if (nearest == tongue) {
    return Surface(vec3f(0.95, 0.24, 0.27), 60.0, 0.35, 0.05);
  }
  if (nearest == hair) {
    return Surface(vec3f(0.13, 0.055, 0.035), 50.0, 0.20, 0.03);
  }
  return skinSurface(q);
}

// ---------------------------------------------------------------- 光と影

fn softShadow(origin : vec3f, dir : vec3f) -> f32 {
  var visible = 1.0;
  var t = 0.04;
  for (var i = 0; i < 28; i++) {
    let h = sceneDist(origin + dir * t);
    visible = min(visible, 10.0 * h / t);
    if (visible < 0.005 || t > 2.6) { break; }
    t += clamp(h, 0.02, 0.2);
  }
  let v = clamp(visible, 0.0, 1.0);
  return v * v * (3.0 - 2.0 * v);
}

fn ambientOcclusion(p : vec3f, n : vec3f) -> f32 {
  var occlusion = 0.0;
  var weight = 1.0;
  for (var i = 0; i < 4; i++) {
    let h = 0.025 + 0.085 * f32(i);
    occlusion += max(h - sceneDist(p + n * h), 0.0) * weight;
    weight *= 0.7;
  }
  return clamp(1.0 - 1.7 * occlusion, 0.0, 1.0);
}

// 映り込み用の仮想スタジオ。大小2つの丸いソフトボックスがある。
fn studio(dir : vec3f) -> vec3f {
  let height = smoothstep(-0.5, 0.9, dir.y);
  var color = mix(vec3f(0.12, 0.20, 0.23), vec3f(0.70, 0.85, 0.95), height);
  color += vec3f(18.0, 17.3, 16.0) * smoothstep(0.895, 0.925, dot(dir, KEY_DIR));
  color += vec3f(5.0, 6.2, 7.0) * smoothstep(0.958, 0.975, dot(dir, FILL_DIR));
  return color;
}

fn shade(p : vec3f, rd : vec3f) -> vec3f {
  let n = surfaceNormal(p);
  let v = -rd;
  let s = surfaceAt(p);
  let shadow = softShadow(p + n * 0.006, KEY_DIR);
  let ao = ambientOcclusion(p, n);
  let facing = clamp(dot(n, v), 0.0, 1.0);

  // 光を少し回り込ませ、明暗の境目を暖色にして柔らかく見せる
  let wrapped = clamp((dot(n, KEY_DIR) + 0.22) / 1.22, 0.0, 1.0);
  let soft = pow(vec3f(wrapped), vec3f(0.88, 1.08, 1.25));
  var light = soft * vec3f(1.25, 1.18, 1.06) * mix(0.12, 1.0, shadow);

  let hemisphere = mix(
    vec3f(0.42, 0.34, 0.29),
    vec3f(0.52, 0.59, 0.66),
    n.y * 0.5 + 0.5
  );
  light += hemisphere * ao;
  light += vec3f(0.20, 0.23, 0.27) * max(dot(n, FILL_DIR), 0.0) * ao;
  light += vec3f(0.62, 0.55, 0.48) * max(dot(n, BACK_DIR), 0.0) * ao;
  var color = s.albedo * light;

  let halfway = normalize(KEY_DIR + v);
  let highlight = pow(max(dot(n, halfway), 0.0), s.gloss) * s.specular;
  color += vec3f(1.0, 0.96, 0.90) * highlight * shadow;

  let edge = pow(1.0 - facing, 5.0);
  let fresnel = 0.045 + 0.40 * edge;
  color += studio(reflect(rd, n)) * fresnel * s.mirror * mix(0.5, 1.0, ao);

  // 輪郭にごく薄い光を足し、背景から浮き立たせる
  let rim = pow(1.0 - facing, 3.0) * (0.45 + 0.55 * max(n.y, 0.0));
  color += (s.albedo * 0.35 + vec3f(0.04)) * rim * ao;
  return color;
}

fn backdrop(ro : vec3f, rd : vec3f, screenPos : vec2f) -> vec3f {
  let radius = length(screenPos - vec2f(0.0, 0.12));
  var color = mix(
    vec3f(0.43, 0.74, 0.75),
    vec3f(0.10, 0.34, 0.45),
    smoothstep(0.0, 1.75, radius)
  );

  // 見えない床に落ちる柔らかな影
  if (rd.y < -0.001 && ro.y > FLOOR_Y) {
    let hit = ro + rd * ((FLOOR_Y - ro.y) / rd.y);
    let wide = (hit.xz - vec2f(0.20, -0.15)) / vec2f(1.15, 0.95);
    let broad = 0.55 * exp(-1.6 * dot(wide, wide));
    let contact = 0.35 * exp(-6.0 * dot(hit.xz, hit.xz));
    let fade = smoothstep(FLOOR_Y, FLOOR_Y + 0.6, ro.y);
    color *= mix(vec3f(1.0), vec3f(0.18, 0.28, 0.36), (broad + contact) * fade);
  }
  return color;
}

// ---------------------------------------------------------------- 描画

fn trace(ro : vec3f, rd : vec3f, screenPos : vec2f) -> vec3f {
  let offset = ro - BOUND_CENTER;
  let b = dot(offset, rd);
  let disc = b * b - dot(offset, offset) + BOUND_RADIUS * BOUND_RADIUS;

  if (disc > 0.0) {
    let root = sqrt(disc);
    let tEnd = -b + root;
    var t = max(-b - root, 0.0);
    for (var i = 0; i < 120; i++) {
      let p = ro + rd * t;
      let d = sceneDist(p);
      if (d < 0.001) {
        return shade(p, rd);
      }
      t += d * 0.88;
      if (t > tEnd) { break; }
    }
  }
  return backdrop(ro, rd, screenPos);
}

fn toDisplay(c : vec3f) -> vec3f {
  let mapped = clamp(
    (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14),
    vec3f(0.0),
    vec3f(1.0)
  );
  let low = mapped * 12.92;
  let high = 1.055 * pow(mapped, vec3f(1.0 / 2.4)) - 0.055;
  return select(high, low, mapped <= vec3f(0.0031308));
}

@vertex
fn vertexMain(@builtin(vertex_index) index : u32) -> @builtin(position) vec4f {
  // 画面全体を覆う1枚の三角形
  let x = f32((index << 1u) & 2u);
  let y = f32(index & 2u);
  return vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}

@fragment
fn fragmentMain(@builtin(position) position : vec4f) -> @location(0) vec4f {
  var offsets = array<vec2f, 4>(
    vec2f(-0.125, -0.375),
    vec2f(0.375, -0.125),
    vec2f(-0.375, 0.125),
    vec2f(0.125, 0.375)
  );
  let size = scene.screen.xy;
  let count = i32(scene.screen.z);
  var total = vec3f(0.0);

  for (var i = 0; i < count; i++) {
    var pixel = position.xy;
    if (count > 1) {
      pixel += offsets[i];
    }
    // 短辺を基準にするので、縦長でも横長でも全体が収まる
    var screenPos = (2.0 * pixel - size) / min(size.x, size.y);
    screenPos.y = -screenPos.y;
    let lens = screenPos * scene.eye.w;
    let rd = normalize(
      scene.forward.xyz + scene.right.xyz * lens.x + scene.up.xyz * lens.y
    );
    total += toDisplay(trace(scene.eye.xyz, rd, screenPos));
  }

  // 背景グラデーションの縞を防ぐ微小なディザ
  let grain = fract(52.9829189 * fract(dot(position.xy, vec2f(0.06711056, 0.00583715))));
  return vec4f(total / f32(count) + (grain - 0.5) / 255.0, 1.0);
}
`;

const canvas = document.getElementById("gpu");

const CAMERA = {
  center: [0, 0.22, 0],
  halfFovTan: 0.249,
  minDistance: 3.2,
  maxDistance: 15,
  maxPitch: 1.5,
};
const MAX_PIXELS = 2_200_000;
const FINE_SAMPLES = 4;
const FINE_DELAY_MS = 120;

function showMessage(text) {
  let box = document.getElementById("gpu-message");
  if (!box) {
    box = document.createElement("div");
    box.id = "gpu-message";
    box.setAttribute("role", "alert");
    Object.assign(box.style, {
      position: "fixed",
      inset: "0",
      display: "grid",
      placeItems: "center",
      padding: "2rem",
      boxSizing: "border-box",
      background: "#17353f",
      color: "#fff",
      font: "16px/1.8 system-ui, sans-serif",
      textAlign: "center",
      whiteSpace: "pre-line",
      zIndex: "10",
    });
    document.body.appendChild(box);
  }
  box.textContent = text;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** ポインター操作を受け取り、goal (目標の視点) を書き換える。 */
function attachControls(goal, onChange) {
  const pointers = new Map();

  const zoom = (factor) => {
    goal.distance = clamp(
      goal.distance * factor,
      CAMERA.minDistance,
      CAMERA.maxDistance
    );
  };

  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };

    if (pointers.size === 1) {
      goal.yaw -= (current.x - previous.x) * 0.008;
      goal.pitch = clamp(
        goal.pitch + (current.y - previous.y) * 0.008,
        -CAMERA.maxPitch,
        CAMERA.maxPitch
      );
      pointers.set(event.pointerId, current);
    } else if (pointers.size === 2) {
      const before = pinchLength();
      pointers.set(event.pointerId, current);
      zoom(before / Math.max(pinchLength(), 1));
    } else {
      pointers.set(event.pointerId, current);
    }
    onChange();
  });

  const release = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      zoom(Math.exp(clamp(event.deltaY * unit, -400, 400) * 0.001));
      onChange();
    },
    { passive: false }
  );
}

async function createPipeline(device, format) {
  const module = device.createShaderModule({ code: SHADER });
  const info = await module.getCompilationInfo();
  const errors = info.messages.filter((message) => message.type === "error");
  if (errors.length > 0) {
    throw new Error(
      errors.map((e) => `WGSL ${e.lineNum}:${e.linePos} ${e.message}`).join("\n")
    );
  }
  return device.createRenderPipelineAsync({
    layout: "auto",
    vertex: { module, entryPoint: "vertexMain" },
    fragment: { module, entryPoint: "fragmentMain", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
  });
}

async function main() {
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    display: "block",
    touchAction: "none",
    cursor: "grab",
  });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "黄色い猫の顔の3Dモデル");

  if (!navigator.gpu) {
    showMessage(
      "この作品の表示には WebGPU が必要です。\n" +
        "WebGPU 対応の最新ブラウザーで、HTTPS または localhost から開いてください。"
    );
    return;
  }

  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    showMessage(
      "利用できる GPU が見つかりませんでした。\n" +
        "ブラウザーのハードウェアアクセラレーションの設定をご確認ください。"
    );
    return;
  }

  const device = await adapter.requestDevice();
  let deviceLost = false;
  device.lost.then((info) => {
    deviceLost = true;
    showMessage(
      `GPU との接続が失われました。ページを再読み込みしてください。\n${info.message}`
    );
  });

  const context = canvas.getContext("webgpu");
  if (!context) throw new Error("WebGPU の描画コンテキストを取得できません。");
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });

  const pipeline = await createPipeline(device, format);

  // WGSL の Scene と同じ配置: vec4f × 5 = 80 バイト
  const uniforms = new Float32Array(20);
  const uniformBuffer = device.createBuffer({
    size: uniforms.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });

  const view = { yaw: -0.18, pitch: 0.08, distance: 7 };
  const goal = { ...view };

  function resizeCanvas() {
    const cssWidth = Math.max(canvas.clientWidth, 1);
    const cssHeight = Math.max(canvas.clientHeight, 1);
    const scale = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(MAX_PIXELS / (cssWidth * cssHeight))
    );
    const limit = device.limits.maxTextureDimension2D;
    const width = clamp(Math.round(cssWidth * scale), 1, limit);
    const height = clamp(Math.round(cssHeight * scale), 1, limit);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function writeUniforms(samples) {
    const sinYaw = Math.sin(view.yaw);
    const cosYaw = Math.cos(view.yaw);
    const sinPitch = Math.sin(view.pitch);
    const cosPitch = Math.cos(view.pitch);
    const back = [sinYaw * cosPitch, sinPitch, cosYaw * cosPitch];
    const eye = CAMERA.center.map((c, i) => c + back[i] * view.distance);

    uniforms.set([...eye, CAMERA.halfFovTan], 0);
    uniforms.set([cosYaw, 0, -sinYaw, 0], 4);
    uniforms.set([-sinPitch * sinYaw, cosPitch, -sinPitch * cosYaw, 0], 8);
    uniforms.set([-back[0], -back[1], -back[2], 0], 12);
    uniforms.set([canvas.width, canvas.height, samples, 0], 16);
    device.queue.writeBuffer(uniformBuffer, 0, uniforms);
  }

  function draw(samples) {
    if (deviceLost) return;
    resizeCanvas();
    writeUniforms(samples);

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          clearValue: { r: 0.2, g: 0.5, b: 0.6, a: 1 },
          loadOp: "clear",
          storeOp: "store",
        },
      ],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  // 必要なときだけ描画する。動作中は軽く、静止後に高品質で描き直す。
  let frameId = 0;
  let fineTimer = 0;
  let lastTime = 0;

  function requestDraw() {
    clearTimeout(fineTimer);
    if (!frameId && !deviceLost) frameId = requestAnimationFrame(onFrame);
  }

  function onFrame(time) {
    frameId = 0;
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    const ease = 1 - Math.exp(-elapsed * 14);
    let moving = false;

    for (const key of ["yaw", "pitch", "distance"]) {
      const difference = goal[key] - view[key];
      if (Math.abs(difference) > 0.0005) {
        view[key] += difference * ease;
        moving = true;
      } else {
        view[key] = goal[key];
      }
    }

    draw(1);
    if (moving) {
      lastTime = time;
      requestDraw();
    } else {
      lastTime = 0;
      fineTimer = setTimeout(() => {
        requestAnimationFrame(() => {
          if (!frameId) draw(FINE_SAMPLES);
        });
      }, FINE_DELAY_MS);
    }
  }

  attachControls(goal, requestDraw);
  new ResizeObserver(requestDraw).observe(canvas);
  window.addEventListener("resize", requestDraw);
  requestDraw();
}

main().catch((error) => {
  console.error(error);
  showMessage(`WebGPU の初期化中に問題が発生しました。\n${error.message}`);
});
