"use strict";

/*
 * 🐱 立体猫フェイス — 生の WebGL 2 / GLSL ES 3.00
 *
 * 形状はすべて距離関数(SDF)で定義し、フラグメントシェーダーで
 * レイマーチングして描画します。
 *   ドラッグ: 回転 / ホイール・ピンチ: ズーム / ダブルクリック: 視点リセット
 */

// ---------------------------------------------------------------------------
// シェーダー
// ---------------------------------------------------------------------------

const VERTEX_SHADER = `#version 300 es
void main() {
  // 頂点バッファなしで画面全体を覆う三角形を作る
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform vec3 uCameraPos;
uniform mat3 uCameraBasis;   // 右・上・後ろ
uniform int uSamples;        // 1辺あたりのサブピクセル数

out vec4 outColor;

const float LENS = 0.275;
const float BOUND_RADIUS = 1.65;
const vec3 KEY_DIR  = normalize(vec3(-0.55, 0.68, 0.70));
const vec3 FILL_DIR = normalize(vec3( 0.75, -0.10, 0.65));
const vec3 BACK_DIR = normalize(vec3( 0.55, 0.50, -0.75));

// ---- 距離関数の部品 -------------------------------------------------------

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float ellipsoid(vec3 p, vec3 r) {
  float a = length(p / r);
  float b = length(p / (r * r));
  return a * (a - 1.0) / max(b, 1e-4);
}

float segment2(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}

// Y軸に沿って r1 から r2 へ細くなる、丸い円すい
float roundCone(vec3 p, float r1, float r2, float h) {
  float b = (r1 - r2) / h;
  float a = sqrt(1.0 - b * b);
  vec2 q = vec2(length(p.xz), p.y);
  float k = dot(q, vec2(-b, a));
  if (k < 0.0) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0.0, h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}

// ---- 猫の各パーツ(m は x を絶対値にした左右対称座標)--------------------

float skull(vec3 m) {
  float head = ellipsoid(m, vec3(1.12, 0.98, 0.88));
  float cheek = ellipsoid(m - vec3(0.42, -0.38, 0.12), vec3(0.62, 0.50, 0.60));
  return smin(head, cheek, 0.15);
}

float muzzle(vec3 m) {
  return ellipsoid(m - vec3(0.15, -0.26, 0.80), vec3(0.205, 0.165, 0.16));
}

// 耳の局所座標。前後方向を伸ばして計算し、薄い耳にする
const float EAR_DEPTH = 0.55;

vec3 earSpace(vec3 m) {
  vec3 q = m - vec3(0.62, 0.58, -0.02);
  float c = cos(0.30), s = sin(0.30);
  return vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z / EAR_DEPTH);
}

float innerEar(vec3 q) {
  q.y -= 0.10;
  q.z -= 0.43 - 0.64 * clamp(q.y, -0.1, 0.55);
  return roundCone(q, 0.27, 0.03, 0.47) * 0.75;
}

float ear(vec3 m) {
  vec3 q = earSpace(m);
  float outer = roundCone(q, 0.40, 0.08, 0.68);
  return smax(outer, -innerEar(q), 0.05) * EAR_DEPTH;
}

// 鼻の下の線と、口角が上がった左右の弧
float mouthDistance(vec2 m) {
  float line = segment2(m, vec2(0.0, -0.16), vec2(0.0, -0.27));

  vec2 q = m - vec2(0.156, -0.235);
  float c = cos(0.22), s = sin(0.22);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  float arc = q.y < 0.0
    ? abs(length(q) - 0.16)
    : length(vec2(abs(q.x) - 0.16, q.y));

  return min(line, arc);
}

float eye(vec3 m) {
  vec3 q = m - vec3(0.42, 0.10, 0.80);
  float c = cos(0.32), s = sin(0.32);
  q.xz = vec2(c * q.x - s * q.z, s * q.x + c * q.z);
  return ellipsoid(q, vec3(0.150, 0.192, 0.105));
}

float nose(vec3 m) {
  vec3 q = m - vec3(0.0, -0.095, 0.915);
  q.x -= clamp(q.x, 0.0, 0.062);
  float top = length(q) - 0.048;
  float tip = length(m - vec3(0.0, -0.150, 0.925)) - 0.034;
  return smin(top, tip, 0.06);
}

float whiskers(vec3 m) {
  float d = 1e3;
  for (int i = 0; i < 3; i++) {
    float row = float(i) - 1.0;
    float t = clamp((m.x - 0.58) / 0.80, 0.0, 1.0);
    vec3 center = vec3(
      0.58 + 0.80 * t,
      -0.26 - row * 0.10 - row * 0.16 * t - 0.04 * t * t,
      0.74 - 0.24 * t * t
    );
    d = min(d, length(m - center) - mix(0.015, 0.006, t));
  }
  return d * 0.9;
}

// x: 顔と耳, y: 目, z: 鼻, w: ひげ
vec4 parts(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz);

  float body = smin(skull(m), muzzle(m), 0.10);
  body = smin(body, ear(m), 0.10);

  if (m.z > 0.4) {
    float groove = 1.0 - smoothstep(0.0, 0.036, mouthDistance(m.xy));
    body += 0.022 * groove;
  }
  return vec4(body, eye(m), nose(m), whiskers(m));
}

float map(vec3 p) {
  vec4 d = parts(p);
  return min(min(d.x, d.y), min(d.z, d.w));
}

// ---- レイマーチングと陰影 -------------------------------------------------

float march(vec3 ro, vec3 rd) {
  // 猫を包む球の外側は計算を省く
  float b = dot(ro, rd);
  float h = b * b - dot(ro, ro) + BOUND_RADIUS * BOUND_RADIUS;
  if (h < 0.0) return -1.0;
  h = sqrt(h);

  float t = max(-b - h, 0.0);
  float end = -b + h;
  float d = 1.0;
  for (int i = 0; i < 120; i++) {
    d = map(ro + rd * t);
    if (d < 0.0007 || t > end) break;
    t += d * 0.88;
  }
  return (t < end && d < 0.004) ? t : -1.0;
}

vec3 surfaceNormal(vec3 p) {
  vec3 n = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 e = 2.0 * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.0;
    n += e * map(p + e * 0.0015);
  }
  return normalize(n);
}

float softShadow(vec3 p, vec3 dir) {
  float light = 1.0;
  float t = 0.025;
  for (int i = 0; i < 34; i++) {
    float d = map(p + dir * t);
    light = min(light, 11.0 * d / t);
    if (light < 0.005 || t > 2.4) break;
    t += clamp(d, 0.014, 0.16);
  }
  light = clamp(light, 0.0, 1.0);
  return light * light * (3.0 - 2.0 * light);
}

float ambientOcclusion(vec3 p, vec3 n) {
  float sum = 0.0;
  float weight = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.015 + 0.055 * float(i);
    sum += (h - map(p + n * h)) * weight;
    weight *= 0.72;
  }
  return clamp(1.0 - 1.7 * sum, 0.0, 1.0);
}

// 目と鼻に映り込む、仮想スタジオの照明
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(0.16, 0.12, 0.12), vec3(0.50, 0.72, 0.85),
               smoothstep(-0.7, 0.9, r.y));
  c += vec3(13.0, 12.6, 12.0) * smoothstep(0.885, 0.915, dot(r, KEY_DIR));
  vec3 lower = normalize(vec3(0.58, -0.52, 0.70));
  c += vec3(4.0, 4.6, 5.0) * smoothstep(0.955, 0.985, dot(r, lower));
  return c;
}

vec3 furColor(vec3 p) {
  vec3 m = vec3(abs(p.x), p.yz);
  vec3 color = vec3(1.0, 0.43, 0.045);

  // 口元はクリーム色、頬はほんのり桃色
  float cream = 1.0 - smoothstep(-0.01, 0.10, muzzle(m));
  color = mix(color, vec3(1.0, 0.64, 0.24), cream * 0.65);
  float blush = exp(-18.0 * dot(m.xy - vec2(0.68, -0.20), m.xy - vec2(0.68, -0.20)));
  color = mix(color, vec3(1.0, 0.24, 0.10), blush * 0.38 * step(0.0, m.z));

  // 額から頭頂へ回り込む3本の縞
  float head = skull(m);
  float angle = atan(p.y, p.z);
  float a0 = (angle - 1.12) / 0.56;
  float a1 = (angle - 1.13) / 0.42;
  float w0 = 0.064 * sqrt(max(1.0 - a0 * a0, 0.0));
  float w1 = 0.052 * sqrt(max(1.0 - a1 * a1, 0.0));
  float sideX = 0.215 + 0.055 * (angle - 0.7);
  float stripe = min(m.x - w0, abs(m.x - sideX) - w1);
  float inRange = step(min(abs(a0), abs(a1)), 1.0);
  float stripeMask = (1.0 - smoothstep(-0.007, 0.005, stripe)) * inRange;
  stripeMask *= 1.0 - smoothstep(0.02, 0.05, head);
  color = mix(color, vec3(0.88, 0.145, 0.012), stripeMask);

  // 耳のくぼみ。頭に埋まる部分は塗らない
  float pink = 1.0 - smoothstep(0.012, 0.030, innerEar(earSpace(m)));
  pink *= smoothstep(0.015, 0.050, head);
  color = mix(color, vec3(0.96, 0.25, 0.27), pink);

  if (m.z > 0.4) {
    float mouth = 1.0 - smoothstep(0.013, 0.020, mouthDistance(m.xy));
    color = mix(color, vec3(0.075, 0.018, 0.012), mouth);
  }
  return color;
}

vec3 shade(vec3 p, vec3 rd) {
  vec4 d = parts(p);
  vec3 n = surfaceNormal(p);
  vec3 v = -rd;

  vec3 albedo;
  float gloss = 0.0;      // 映り込みの強さ
  float highlight = 0.08; // 柔らかなハイライト
  float sheen = 0.0;      // 毛並み風の縁の明るさ

  if (d.x <= min(d.y, min(d.z, d.w))) {
    albedo = furColor(p);
    sheen = 0.38;
  } else if (d.y <= min(d.z, d.w)) {
    albedo = vec3(0.008, 0.006, 0.007);
    gloss = 0.085;
    highlight = 0.0;
  } else if (d.z <= d.w) {
    albedo = vec3(0.94, 0.17, 0.23);
    gloss = 0.035;
    highlight = 0.12;
  } else {
    albedo = vec3(0.095, 0.035, 0.020);
    highlight = 0.15;
  }

  float shadow = softShadow(p + n * 0.006, KEY_DIR);
  float ao = ambientOcclusion(p, n);
  float nv = clamp(dot(n, v), 0.0, 1.0);

  float key = clamp((dot(n, KEY_DIR) + 0.15) / 1.15, 0.0, 1.0);
  float fill = max(dot(n, FILL_DIR), 0.0);
  float back = max(dot(n, BACK_DIR), 0.0);

  vec3 light = mix(vec3(0.40, 0.29, 0.26), vec3(0.62, 0.61, 0.64), n.y * 0.5 + 0.5)
             * mix(0.35, 1.0, ao) * 0.78;
  // 影の境界を暖色にし、光が少し内部へ透ける印象を出す
  vec3 warmShadow = pow(vec3(shadow), vec3(0.78, 1.0, 1.12));
  light += vec3(1.55, 1.46, 1.34) * key * warmShadow;
  light += vec3(0.24, 0.26, 0.31) * fill * ao;
  light += vec3(0.72, 0.68, 0.66) * back * ao;

  vec3 color = albedo * light;

  vec3 halfVector = normalize(KEY_DIR + v);
  color += highlight * pow(max(dot(n, halfVector), 0.0), 36.0) * shadow
         * vec3(1.0, 0.94, 0.82);
  color += sheen * pow(1.0 - nv, 3.0) * ao * mix(albedo, vec3(1.0, 0.8, 0.5), 0.35);

  if (gloss > 0.0) {
    float fresnel = gloss + (0.65 - gloss) * pow(1.0 - nv, 5.0);
    color += studio(reflect(rd, n)) * fresnel * mix(0.5, 1.0, ao);
  }
  return color;
}

vec3 background(vec2 uv) {
  float r = length((uv - vec2(-0.12, 0.15)) * vec2(0.85, 1.0));
  vec3 c = mix(vec3(0.66, 0.88, 0.94), vec3(0.16, 0.37, 0.50),
               smoothstep(0.0, 1.75, r));
  return c;
}

vec3 toneMap(vec3 x) {
  x = clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  return mix(12.92 * x, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, x));
}

void main() {
  vec3 total = vec3(0.0);

  for (int y = 0; y < uSamples; y++) {
    for (int x = 0; x < uSamples; x++) {
      vec2 offset = (vec2(x, y) + 0.5) / float(uSamples) - 0.5;
      // 短辺を基準にするので、横長でも縦長でも全体が収まる
      vec2 uv = (2.0 * (gl_FragCoord.xy + offset) - uResolution)
              / min(uResolution.x, uResolution.y);
      vec3 rd = normalize(uCameraBasis * vec3(uv * LENS, -1.0));
      float t = march(uCameraPos, rd);
      vec3 color = t > 0.0 ? shade(uCameraPos + rd * t, rd) : background(uv);
      total += toneMap(color);
    }
  }
  total /= float(uSamples * uSamples);

  // 背景の階調に縞が出ないよう、ごく弱いディザを加える
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  outColor = vec4(total + (noise - 0.5) / 255.0, 1.0);
}`;

// ---------------------------------------------------------------------------
// WebGL の初期化
// ---------------------------------------------------------------------------

const canvas = document.getElementById("gl");
const gl = canvas.getContext("webgl2", {
  alpha: false,
  antialias: false,
  depth: false,
  // 静止後に画面を帯状に高画質化するため、描画済みの内容を残す
  preserveDrawingBuffer: true,
});

if (!gl) {
  throw new Error("このブラウザーでは WebGL 2 を利用できません。");
}

let program;
let uniforms;

function compileShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(`シェーダーのコンパイルエラー:\n${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

function initialize() {
  program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`プログラムのリンクエラー:\n${gl.getProgramInfoLog(program)}`);
  }

  uniforms = {
    resolution: gl.getUniformLocation(program, "uResolution"),
    cameraPos: gl.getUniformLocation(program, "uCameraPos"),
    cameraBasis: gl.getUniformLocation(program, "uCameraBasis"),
    samples: gl.getUniformLocation(program, "uSamples"),
  };

  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
}

// ---------------------------------------------------------------------------
// カメラと描画
// ---------------------------------------------------------------------------

const INITIAL_VIEW = { yaw: 0.16, pitch: 0.06, distance: 6.0 };
const TARGET_Y = 0.14;
const MIN_DISTANCE = 3.2;
const MAX_DISTANCE = 13;
const MAX_PITCH = 1.45;
const MAX_PIXELS = 1500000;
const REFINE_STRIPS = 16;
const REFINE_SAMPLES = 3;

const view = { ...INITIAL_VIEW };
const goal = { ...INITIAL_VIEW };

let frameId = 0;
let previousTime = 0;
let needsDraw = true;
let nextStrip = REFINE_STRIPS;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function requestRender() {
  if (!frameId && !gl.isContextLost()) {
    frameId = requestAnimationFrame(renderFrame);
  }
}

function resizeCanvas() {
  const cssWidth = Math.max(1, canvas.clientWidth);
  const cssHeight = Math.max(1, canvas.clientHeight);
  const scale = Math.min(
    window.devicePixelRatio || 1,
    2,
    Math.sqrt(MAX_PIXELS / (cssWidth * cssHeight))
  );
  const width = Math.max(1, Math.round(cssWidth * scale));
  const height = Math.max(1, Math.round(cssHeight * scale));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    needsDraw = true;
  }
}

// 視点を目標へ滑らかに近づける。まだ動いていれば true を返す
function updateView(deltaSeconds) {
  const blend = 1 - Math.exp(-16 * deltaSeconds);
  let moving = false;
  for (const key of ["yaw", "pitch", "distance"]) {
    const difference = goal[key] - view[key];
    if (difference === 0) continue;
    if (Math.abs(difference) < 0.0005) {
      view[key] = goal[key];
    } else {
      view[key] += difference * blend;
    }
    moving = true;
  }
  return moving;
}

function setCameraUniforms() {
  const sy = Math.sin(view.yaw);
  const cy = Math.cos(view.yaw);
  const sp = Math.sin(view.pitch);
  const cp = Math.cos(view.pitch);
  const back = [sy * cp, sp, cy * cp];

  gl.uniform3f(
    uniforms.cameraPos,
    back[0] * view.distance,
    back[1] * view.distance + TARGET_Y,
    back[2] * view.distance
  );
  gl.uniformMatrix3fv(uniforms.cameraBasis, false, [
    cy, 0, -sy,
    -sy * sp, cp, -cy * sp,
    ...back,
  ]);
}

function drawFullFrame() {
  gl.disable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
  setCameraUniforms();
  gl.uniform1i(uniforms.samples, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// GPU を長時間占有しないよう、1フレームに1帯ずつアンチエイリアスする
function refineStrip(index) {
  const bottom = Math.floor((canvas.height * index) / REFINE_STRIPS);
  const top = Math.floor((canvas.height * (index + 1)) / REFINE_STRIPS);
  if (top <= bottom) return;

  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, bottom, canvas.width, top - bottom);
  gl.uniform1i(uniforms.samples, REFINE_SAMPLES);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function renderFrame(time) {
  frameId = 0;
  const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 1 / 60;
  previousTime = time;

  resizeCanvas();
  if (updateView(delta)) needsDraw = true;

  if (needsDraw) {
    drawFullFrame();
    needsDraw = false;
    nextStrip = 0;
  } else if (nextStrip < REFINE_STRIPS) {
    refineStrip(nextStrip++);
  }

  if (nextStrip < REFINE_STRIPS) {
    requestRender();
  } else {
    previousTime = 0;
  }
}

// ---------------------------------------------------------------------------
// 入力
// ---------------------------------------------------------------------------

const pointers = new Map();

function zoomBy(factor) {
  goal.distance = clamp(goal.distance * factor, MIN_DISTANCE, MAX_DISTANCE);
  requestRender();
}

function pointerSpread() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = "grabbing";
});

canvas.addEventListener("pointermove", (event) => {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;

  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  const oldSpread = pointers.size === 2 ? pointerSpread() : 0;
  pointer.x = event.clientX;
  pointer.y = event.clientY;

  if (pointers.size === 1) {
    const size = Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight));
    const speed = 3.8 / size;
    goal.yaw -= dx * speed;
    goal.pitch = clamp(goal.pitch + dy * speed, -MAX_PITCH, MAX_PITCH);
    requestRender();
  } else if (pointers.size === 2) {
    zoomBy(oldSpread / Math.max(1, pointerSpread()));
  }
});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  if (pointers.size === 0) canvas.style.cursor = "grab";
}

canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture", releasePointer);

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
  zoomBy(Math.exp(clamp(event.deltaY * unit, -240, 240) * 0.0012));
}, { passive: false });

canvas.addEventListener("dblclick", () => {
  // 何周していても、最短の回転で正面へ戻す
  const turn = Math.PI * 2;
  const turns = Math.round((goal.yaw - INITIAL_VIEW.yaw) / turn);
  Object.assign(goal, INITIAL_VIEW, { yaw: INITIAL_VIEW.yaw + turns * turn });
  requestRender();
});

// ---------------------------------------------------------------------------
// 起動
// ---------------------------------------------------------------------------

canvas.style.display = "block";
canvas.style.touchAction = "none";
canvas.style.cursor = "grab";

canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  cancelAnimationFrame(frameId);
  frameId = 0;
});

canvas.addEventListener("webglcontextrestored", () => {
  initialize();
  needsDraw = true;
  requestRender();
});

window.addEventListener("resize", requestRender);
new ResizeObserver(requestRender).observe(canvas);

initialize();
requestRender();
