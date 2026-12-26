import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================
// 基本セットアップ（Renderer / Scene / Camera / Controls）
// ============================================================
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe8d8);
scene.fog = new THREE.FogExp2(0xdce7d8, 0.032);

// 正方形の初期画面で猫が大きく収まり、隣に湯のみ・奥に緑の庭が見える構図
const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  80
);
camera.position.set(1.55, 2.25, 5.15);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.22, 0.86, 0.05);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.3;
controls.maxDistance = 11.5;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.15;
controls.update();

// ============================================================
// 疑似乱数（毎回安定した自然な模様・配置を生成）
// ============================================================
function createRng(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================
// プロシージャル・テクスチャ生成（外部画像不使用）
// ============================================================
function createContactShadowTexture(innerAlpha = 0.58) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.49
  );
  g.addColorStop(0, `rgba(20, 14, 10, ${innerAlpha})`);
  g.addColorStop(0.5, `rgba(24, 18, 12, ${innerAlpha * 0.55})`);
  g.addColorStop(0.82, `rgba(28, 22, 16, ${innerAlpha * 0.14})`);
  g.addColorStop(1, 'rgba(28, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2
  );
  g.addColorStop(0, 'rgba(255, 255, 250, 0.55)');
  g.addColorStop(0.45, 'rgba(255, 255, 250, 0.22)');
  g.addColorStop(1, 'rgba(255, 255, 250, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawFurStrokes(ctx, w, h, rng, count, colorA, colorB, length = 12) {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = length * (0.5 + rng() * 0.8);
    const angle = Math.PI * 0.5 + (rng() - 0.5) * 0.35;
    ctx.strokeStyle = rng() > 0.5 ? colorA : colorB;
    ctx.lineWidth = 0.7 + rng() * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
}

// 茶トラ胴体用テクスチャ（カラー＋バンプ）
function createTabbyBodyTextures() {
  const w = 1024;
  const h = 512;
  const rng = createRng(771);

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // ベース：背中が濃いオレンジ茶、お腹側が淡いクリーム
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, '#c86c28');
  baseGrad.addColorStop(0.32, '#df893c');
  baseGrad.addColorStop(0.62, '#e9a45a');
  baseGrad.addColorStop(0.84, '#f5d9b5');
  baseGrad.addColorStop(1.0, '#faf0e2');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // 背中の濃い背線（うなぎ線）
  const spineGrad = ctx.createLinearGradient(0, 0, 0, h * 0.28);
  spineGrad.addColorStop(0, 'rgba(130, 52, 12, 0.72)');
  spineGrad.addColorStop(1, 'rgba(130, 52, 12, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, w, h * 0.28);

  // トラ縞（マッカレルタビー風の曲線縞）
  for (let i = 0; i < 16; i++) {
    const cx = (i / 16) * w + (rng() - 0.5) * 24;
    const stripeW = 14 + rng() * 16;
    ctx.strokeStyle = `rgba(148, 62, 16, ${0.42 + rng() * 0.28})`;
    ctx.lineWidth = stripeW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.bezierCurveTo(
      cx + (rng() - 0.5) * 45,
      h * 0.28,
      cx + (rng() - 0.5) * 55,
      h * 0.55,
      cx + (rng() - 0.5) * 30,
      h * 0.74
    );
    ctx.stroke();
  }

  // 細かい毛並みストローク
  drawFurStrokes(ctx, w, h, rng, 6500, 'rgba(255,235,205,0.22)', 'rgba(120,48,12,0.18)', 14);

  // バンプマップ（細かい毛並み凹凸）
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);
  drawFurStrokes(bctx, w, h, rng, 7500, 'rgba(235,235,235,0.32)', 'rgba(40,40,40,0.32)', 13);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

// 茶トラ頭部用テクスチャ（u = 0.5 が正面 +Z になる前提）
function createTabbyHeadTextures() {
  const w = 1024;
  const h = 512;
  const rng = createRng(902);

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#c56722');
  grad.addColorStop(0.45, '#e28f40');
  grad.addColorStop(0.75, '#efb572');
  grad.addColorStop(1.0, '#faf1e4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;

  // 白いマズル・頬下・顎まわり
  const whiteFace = ctx.createRadialGradient(cx, h * 0.68, 12, cx, h * 0.68, 130);
  whiteFace.addColorStop(0, 'rgba(252, 245, 236, 0.96)');
  whiteFace.addColorStop(0.55, 'rgba(250, 238, 222, 0.72)');
  whiteFace.addColorStop(1, 'rgba(250, 238, 222, 0)');
  ctx.fillStyle = whiteFace;
  ctx.fillRect(cx - 160, h * 0.45, 320, h * 0.55);

  // 額の「M」字模様
  ctx.strokeStyle = 'rgba(132, 50, 12, 0.75)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - 56, h * 0.42);
  ctx.quadraticCurveTo(cx - 42, h * 0.30, cx - 26, h * 0.31);
  ctx.quadraticCurveTo(cx - 12, h * 0.33, cx, h * 0.41);
  ctx.quadraticCurveTo(cx + 12, h * 0.33, cx + 26, h * 0.31);
  ctx.quadraticCurveTo(cx + 42, h * 0.30, cx + 56, h * 0.42);
  ctx.stroke();

  // 額〜頭頂部へ伸びる縞
  for (let i = -2; i <= 2; i++) {
    ctx.strokeStyle = `rgba(138, 55, 14, ${0.52 - Math.abs(i) * 0.06})`;
    ctx.lineWidth = 11 - Math.abs(i) * 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + i * 24, h * 0.32);
    ctx.quadraticCurveTo(cx + i * 32, h * 0.16, cx + i * 22, h * 0.02);
    ctx.stroke();
  }

  // 目尻のクレオパトラライン＆頬の縞（左右対称）
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = 'rgba(128, 48, 12, 0.7)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 68, h * 0.49);
    ctx.quadraticCurveTo(cx + dir * 125, h * 0.51, cx + dir * 175, h * 0.58);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(142, 58, 16, 0.52)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 78, h * 0.57);
    ctx.quadraticCurveTo(cx + dir * 135, h * 0.61, cx + dir * 195, h * 0.65);
    ctx.stroke();
  }

  // 目の周りの淡い縁取り
  for (const dir of [-1, 1]) {
    const eyeHalo = ctx.createRadialGradient(
      cx + dir * 48,
      h * 0.48,
      6,
      cx + dir * 48,
      h * 0.48,
      36
    );
    eyeHalo.addColorStop(0, 'rgba(255, 244, 228, 0.52)');
    eyeHalo.addColorStop(1, 'rgba(255, 244, 228, 0)');
    ctx.fillStyle = eyeHalo;
    ctx.fillRect(cx + dir * 48 - 40, h * 0.48 - 40, 80, 80);
  }

  drawFurStrokes(ctx, w, h, rng, 5500, 'rgba(255,240,218,0.2)', 'rgba(125,50,12,0.16)', 10);

  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);
  drawFurStrokes(bctx, w, h, rng, 6000, 'rgba(235,235,235,0.3)', 'rgba(45,45,45,0.3)', 10);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  return { map, bumpMap };
}

// しっぽの輪っか縞テクスチャ
function createTailTexture() {
  const w = 512;
  const h = 128;
  const rng = createRng(331);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#e38f40';
  ctx.fillRect(0, 0, w, h);

  // 長手方向（u）に沿って縞リング
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * w + 18;
    ctx.fillStyle = 'rgba(136, 54, 14, 0.72)';
    ctx.fillRect(x, 0, 26, h);
  }
  // しっぽ先端はほんのりクリーム白
  const tipGrad = ctx.createLinearGradient(w * 0.82, 0, w, 0);
  tipGrad.addColorStop(0, 'rgba(252, 240, 224, 0)');
  tipGrad.addColorStop(1, 'rgba(252, 240, 224, 0.92)');
  ctx.fillStyle = tipGrad;
  ctx.fillRect(w * 0.8, 0, w * 0.2, h);

  drawFurStrokes(ctx, w, h, rng, 1800, 'rgba(255,238,210,0.22)', 'rgba(110,45,10,0.2)', 9);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 猫の目（黄緑〜琥珀色の虹彩＋縦長瞳孔）テクスチャ
function createCatEyeTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#1b1610';
  ctx.fillRect(0, 0, size, size);

  // 虹彩のグラデーション（外周暗め→黄緑→中心付近は温かい琥珀色）
  const irisR = size * 0.44;
  const irisGrad = ctx.createRadialGradient(cx, cy, irisR * 0.16, cx, cy, irisR);
  irisGrad.addColorStop(0.0, '#d89b2b');
  irisGrad.addColorStop(0.35, '#c7b842');
  irisGrad.addColorStop(0.75, '#8ea443');
  irisGrad.addColorStop(0.94, '#3d4c22');
  irisGrad.addColorStop(1.0, '#181812');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // 虹彩の繊細な放射繊維
  const rng = createRng(404);
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(255, 240, 165, 0.22)' : 'rgba(55, 65, 22, 0.26)';
    ctx.lineWidth = 1.5 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * irisR * 0.22, cy + Math.sin(a) * irisR * 0.22);
    ctx.lineTo(cx + Math.cos(a) * irisR * 0.92, cy + Math.sin(a) * irisR * 0.92);
    ctx.stroke();
  }

  // 日なたなので少し細めの縦長スリット瞳孔
  ctx.fillStyle = '#090807';
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.075, size * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 青い和風座布団の織物テクスチャ
function createZabutonTextures() {
  const size = 512;
  const rng = createRng(515);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // 深い藍色〜青
  ctx.fillStyle = '#254a78';
  ctx.fillRect(0, 0, size, size);

  // 紬（つむぎ）風の横糸・縦糸の揺らぎ
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(65, 112, 168, 0.18)' : 'rgba(18, 36, 62, 0.22)';
    ctx.fillRect(0, y, size, 1 + (rng() > 0.85 ? 1 : 0));
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(84, 134, 190, 0.12)' : 'rgba(16, 30, 52, 0.14)';
    ctx.fillRect(x, 0, 1, size);
  }

  // さりげない和柄の絣（かすり）ドット
  ctx.fillStyle = 'rgba(168, 198, 228, 0.16)';
  for (let y = 16; y < size; y += 32) {
    for (let x = 16; x < size; x += 32) {
      const ox = ((y / 32) % 2) * 16;
      ctx.fillRect((x + ox) % size, y, 5, 2);
      ctx.fillRect((x + ox + 2) % size, y - 2, 1, 6);
    }
  }

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    bctx.fillStyle = y % 4 === 0 ? '#969696' : '#6c6c6c';
    bctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 2) {
    bctx.fillStyle = x % 4 === 0 ? 'rgba(200,200,200,0.35)' : 'rgba(60,60,60,0.35)';
    bctx.fillRect(x, 0, 1, size);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

// 縁側の木目テクスチャ
function createEngawaWoodTexture() {
  const w = 1024;
  const h = 512;
  const rng = createRng(808);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#b98b5a';
  ctx.fillRect(0, 0, w, h);

  const plankCount = 6;
  const plankH = h / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const tone = (rng() - 0.5) * 18;
    ctx.fillStyle = `rgb(${184 + tone}, ${138 + tone * 0.8}, ${88 + tone * 0.6})`;
    ctx.fillRect(0, y0, w, plankH);

    // 木目ライン
    for (let i = 0; i < 42; i++) {
      const ly = y0 + rng() * plankH;
      ctx.strokeStyle =
        rng() > 0.45 ? 'rgba(112, 72, 34, 0.16)' : 'rgba(225, 190, 140, 0.14)';
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      const wave = (rng() - 0.5) * 14;
      ctx.bezierCurveTo(w * 0.33, ly + wave, w * 0.66, ly - wave, w, ly + wave * 0.4);
      ctx.stroke();
    }

    // 板の目地
    ctx.fillStyle = 'rgba(58, 36, 18, 0.62)';
    ctx.fillRect(0, y0, w, 2.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.2);
  return tex;
}

// 湯のみの和陶器テクスチャ
function createYunomiTexture() {
  const w = 512;
  const h = 256;
  const rng = createRng(612);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#6b533e'); // 口縁の鉄釉
  g.addColorStop(0.09, '#d8d0be');
  g.addColorStop(0.55, '#c7c2ad');
  g.addColorStop(0.84, '#9a9b86');
  g.addColorStop(1.0, '#806953'); // 高台の土肌
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // ろくろの横筋と釉薬の斑点
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,245,0.08)' : 'rgba(65,55,40,0.08)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = 'rgba(72, 54, 38, 0.25)';
    ctx.fillRect(rng() * w, rng() * h, 1.5 + rng() * 2, 1.5 + rng() * 2);
  }

  // 細い藍色のライン帯
  ctx.fillStyle = 'rgba(42, 72, 102, 0.55)';
  ctx.fillRect(0, h * 0.28, w, 5);
  ctx.fillRect(0, h * 0.32, w, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const shadowTex = createContactShadowTexture(0.62);
const softShadowTex = createContactShadowTexture(0.38);

function addContactShadow(parent, x, y, z, sx, sz, opacity = 0.65, tex = shadowTex) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// ============================================================
// ライティング（日なたの縁側の暖かい太陽光＋柔らかい環境光）
// ============================================================
const hemiLight = new THREE.HemisphereLight(0xd9efff, 0xc79f6d, 0.85);
scene.add(hemiLight);

// メインの太陽光（斜め前から温かく差し込む日差し）
const sunLight = new THREE.DirectionalLight(0xfff1d4, 2.7);
sunLight.position.set(5.8, 7.6, 3.6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1.0;
sunLight.shadow.camera.far = 24;
const d = 6.5;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.00045;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

// 奥の庭からの柔らかな緑の照り返し（リムライト効果）
const gardenBounce = new THREE.DirectionalLight(0xbbe0a4, 0.58);
gardenBounce.position.set(-4.0, 2.6, -5.5);
scene.add(gardenBounce);

// 手前室内側からの微かな補助光（猫の顔の陰影を柔らかく保つ）
const fillLight = new THREE.DirectionalLight(0xffe9c8, 0.36);
fillLight.position.set(-2.8, 3.0, 5.0);
scene.add(fillLight);

// 空の柔らかい背景ドーム
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x9ec9eb) },
    horizonColor: { value: new THREE.Color(0xebf2dc) },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    varying vec3 vWorldPos;
    void main() {
      float h = normalize(vWorldPos).y;
      float t = smoothstep(-0.05, 0.55, h);
      gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), skyMat));

// ============================================================
// 縁側（日なたの木の床・縁框・柱・障子の縁）
// ============================================================
const engawaGroup = new THREE.Group();
scene.add(engawaGroup);

const woodTex = createEngawaWoodTexture();
const engawaMat = new THREE.MeshStandardMaterial({
  map: woodTex,
  roughness: 0.62,
  metalness: 0.02,
});

// 縁側の床板
const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, 5.6), engawaMat);
floorMesh.position.set(0, -0.12, 0.4);
floorMesh.receiveShadow = true;
engawaGroup.add(floorMesh);

// 縁框（庭側の太い縁木）
const darkWoodMat = new THREE.MeshStandardMaterial({
  color: 0x7c532e,
  roughness: 0.68,
});
const kamachi = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 0.34), darkWoodMat);
kamachi.position.set(0, -0.13, -2.55);
kamachi.receiveShadow = true;
kamachi.castShadow = true;
engawaGroup.add(kamachi);

// 縁側の下（束柱と暗い縁の下）
const underFloorMat = new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.95 });
const underFloor = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.95, 5.0), underFloorMat);
underFloor.position.set(0, -0.72, 0.2);
engawaGroup.add(underFloor);

// 左右の木の柱（カメラの邪魔にならない奥の左右に配置）
for (const px of [-4.6, 4.9]) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.2, 0.32), darkWoodMat);
  pillar.position.set(px, 2.35, -2.48);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  engawaGroup.add(pillar);
}

// 軒桁（上部の梁：影のアクセントと日本家屋感）
const beam = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 0.36), darkWoodMat);
beam.position.set(0, 4.65, -2.48);
beam.castShadow = true;
engawaGroup.add(beam);

// 左側の敷居と和紙障子の一部（日なたの縁側の奥行き演出）
const shojiGroup = new THREE.Group();
shojiGroup.position.set(-4.55, 0, 0.8);
const shojiFrameMat = new THREE.MeshStandardMaterial({ color: 0xb98d59, roughness: 0.72 });
const washiMat = new THREE.MeshStandardMaterial({
  color: 0xfbf7ee,
  roughness: 0.92,
  emissive: 0xfff3dc,
  emissiveIntensity: 0.08,
});
const shojiPaper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.4, 3.2), washiMat);
shojiPaper.position.set(0, 2.2, 0);
shojiPaper.receiveShadow = true;
shojiGroup.add(shojiPaper);

for (let i = 0; i <= 6; i++) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 3.24), shojiFrameMat);
  bar.position.set(0.02, 0.2 + i * 0.68, 0);
  shojiGroup.add(bar);
}
for (let j = -2; j <= 2; j++) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.4, 0.045), shojiFrameMat);
  bar.position.set(0.02, 2.2, j * 0.76);
  shojiGroup.add(bar);
}
engawaGroup.add(shojiGroup);

// ============================================================
// 青い座布団（ふっくら丸み＋中央の沈み込み＋四隅の房）
// ============================================================
function createZabuton() {
  const group = new THREE.Group();
  const { map, bumpMap } = createZabutonTextures();

  const w = 3.15;
  const h = 0.42;
  const d = 2.95;
  const geo = new THREE.BoxGeometry(w, h, d, 36, 10, 36);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / (w * 0.5);
    const ny = y / (h * 0.5);
    const nz = z / (d * 0.5);

    // 角を少し丸めつつ座布団らしいふっくらシルエットに
    const r2 = nx * nx + nz * nz;
    const edgePinch = Math.max(0, 1 - Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 3.2));
    const puff = 0.35 + 0.65 * Math.pow(edgePinch, 0.45);

    // 猫が乗る中央の自然な沈み込み（上面のみ）
    const catDent =
      ny > 0 ? Math.exp(-r2 * 2.4) * 0.14 * ny : 0;

    y = y * puff - catDent;

    // 側面を丸く膨らませる
    const bulge = 1 + (1 - ny * ny) * 0.055 * (1 - Math.min(1, r2 * 0.3));
    x *= bulge;
    z *= bulge;

    // 底面は縁側にぴったり接地
    if (ny < -0.85) {
      y = Math.max(y, -h * 0.42);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: 0.012,
    roughness: 0.88,
    sheen: 0.42,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0x6c96c8),
  });

  const cushion = new THREE.Mesh(geo, mat);
  cushion.position.y = h * 0.42;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  group.add(cushion);

  // 中央の綴じ糸（和座布団のディテール）
  const threadMat = new THREE.MeshStandardMaterial({ color: 0x162e4d, roughness: 0.85 });
  for (let a = 0; a < 2; a++) {
    const stitch = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), threadMat);
    stitch.rotation.z = Math.PI / 2;
    stitch.rotation.y = a * (Math.PI / 2);
    stitch.position.set(0, 0.255, 0);
    group.add(stitch);
  }

  // 四隅の房（タッセル）
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0x1b3c66, roughness: 0.85 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tassel = new THREE.Group();
      tassel.position.set(sx * (w * 0.51), 0.14, sz * (d * 0.51));
      tassel.rotation.y = Math.atan2(sx, sz);

      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tasselMat);
      tassel.add(knot);

      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 10), tasselMat);
      skirt.position.set(0, -0.05, 0.06);
      skirt.rotation.x = Math.PI * 0.36;
      skirt.castShadow = true;
      tassel.add(skirt);

      group.add(tassel);
    }
  }

  // 座布団下の接地影
  addContactShadow(group, 0, 0.003, 0, 3.65, 3.45, 0.58);
  return group;
}

const zabuton = createZabuton();
zabuton.position.set(-0.08, 0, 0.05);
zabuton.rotation.y = 0.09;
scene.add(zabuton);

// ============================================================
// 茶トラ猫（香箱座り）
// ============================================================
function createTabbyCat() {
  const catRoot = new THREE.Group();
  const bodyTextures = createTabbyBodyTextures();
  const headTextures = createTabbyHeadTextures();
  const tailTexture = createTailTexture();
  const eyeTexture = createCatEyeTexture();

  // 毛並みの柔らかい産毛感を出す PhysicalMaterial（sheen 活用）
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: bodyTextures.map,
    bumpMap: bodyTextures.bumpMap,
    bumpScale: 0.018,
    roughness: 0.88,
    sheen: 0.65,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffe7c2),
  });

  const headMat = new THREE.MeshPhysicalMaterial({
    map: headTextures.map,
    bumpMap: headTextures.bumpMap,
    bumpScale: 0.015,
    roughness: 0.87,
    sheen: 0.65,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffebd0),
  });

  const whiteFurMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8efe2,
    bumpMap: bodyTextures.bumpMap,
    bumpScale: 0.012,
    roughness: 0.9,
    sheen: 0.7,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffffff),
  });

  const gingerSolidMat = new THREE.MeshPhysicalMaterial({
    color: 0xde873b,
    bumpMap: bodyTextures.bumpMap,
    bumpScale: 0.014,
    roughness: 0.88,
    sheen: 0.6,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffe4bc),
  });

  const tailMat = new THREE.MeshPhysicalMaterial({
    map: tailTexture,
    bumpMap: bodyTextures.bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
    sheen: 0.6,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffe4bc),
  });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xe6a89b,
    roughness: 0.82,
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xd97d72,
    roughness: 0.36,
    metalness: 0.02,
  });

  // 呼吸で動くボディコンテナ
  const breathGroup = new THREE.Group();
  catRoot.add(breathGroup);

  // --- 1. 胴体（香箱座り特有の丸い背中・どっしりしたお尻・平らな底面） ---
  const torsoGeo = new THREE.SphereGeometry(0.68, 48, 36);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    let x = tPos.getX(i);
    let y = tPos.getY(i);
    let z = tPos.getZ(i);

    // 長さ（Z）・幅（X）・高さ（Y）のプロポーション調整
    z *= 1.38;
    // お尻側（-Z）を広く、胸側（+Z）をやや締める
    const widthProfile = 1.0 - z * 0.14;
    x *= 0.96 * widthProfile;
    y *= 0.82;

    // 香箱座りの背中の緩やかな丸み
    if (y > 0) {
      y += Math.exp(-Math.pow((z + 0.12) * 1.15, 2)) * 0.09;
    }

    // 底面を座布団に沿って穏やかに平らにする
    if (y < -0.26) {
      y = -0.26 + (y + 0.26) * 0.38;
      x *= 1.06;
    }

    tPos.setXYZ(i, x, y, z);
  }
  torsoGeo.computeVertexNormals();

  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 0.44, -0.14);
  torso.castShadow = true;
  torso.receiveShadow = true;
  breathGroup.add(torso);

  // 肩甲骨の丸み（香箱座りで前足を畳んだときに出る肩のライン）
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), bodyMat);
    shoulder.scale.set(0.82, 0.92, 1.05);
    shoulder.position.set(side * 0.26, 0.56, 0.36);
    shoulder.castShadow = true;
    shoulder.receiveShadow = true;
    breathGroup.add(shoulder);
  }

  // 胸元のふっくらした白い毛（胸毛）
  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.37, 28, 22), whiteFurMat);
  chestFluff.scale.set(0.95, 0.88, 0.78);
  chestFluff.position.set(0, 0.44, 0.62);
  chestFluff.castShadow = true;
  chestFluff.receiveShadow = true;
  breathGroup.add(chestFluff);

  // 胸元の毛束アクセント
  for (let i = -2; i <= 2; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), whiteFurMat);
    tuft.position.set(i * 0.08, 0.34 - Math.abs(i) * 0.02, 0.83 - Math.abs(i) * 0.03);
    tuft.rotation.x = Math.PI * 0.88;
    tuft.rotation.z = -i * 0.14;
    breathGroup.add(tuft);
  }

  // --- 2. 畳んだ後ろ足（左右の丸い太ももが体の横に収まる） ---
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), bodyMat);
    haunch.scale.set(0.76, 0.84, 1.18);
    haunch.position.set(side * 0.44, 0.35, -0.45);
    haunch.rotation.y = side * 0.18;
    haunch.castShadow = true;
    haunch.receiveShadow = true;
    breathGroup.add(haunch);

    // 下側に小さく隠れる後ろ足先
    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), whiteFurMat);
    hindPaw.scale.set(0.9, 0.55, 1.25);
    hindPaw.position.set(side * 0.46, 0.08, -0.05);
    hindPaw.castShadow = true;
    breathGroup.add(hindPaw);
  }

  // --- 3. 折り畳んだ前足（香箱座りの象徴） ---
  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();
    // 上腕〜肘（体の前面脇から少し前へ）
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.26, 12, 18), bodyMat);
    upperArm.position.set(side * 0.34, 0.23, 0.62);
    upperArm.rotation.set(Math.PI * 0.38, side * 0.25, side * 0.18);
    upperArm.castShadow = true;
    upperArm.receiveShadow = true;
    armGroup.add(upperArm);

    // 肘から内側へキュッと折り込んだ前腕
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.34, 12, 18), gingerSolidMat);
    forearm.position.set(side * 0.20, 0.12, 0.77);
    forearm.rotation.set(Math.PI * 0.48, -side * 0.15, side * 1.18);
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    armGroup.add(forearm);

    // 胸の下に少し覗く白い前足先（くつした）
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), whiteFurMat);
    paw.scale.set(1.15, 0.65, 0.92);
    paw.position.set(side * 0.09, 0.09, 0.79);
    paw.castShadow = true;
    armGroup.add(paw);

    catRoot.add(armGroup);
  }

  // --- 4. しっぽ（体の右側面にくるっと沿わせて先端が揺れる） ---
  const tailBaseGroup = new THREE.Group();
  tailBaseGroup.position.set(0.06, 0.15, -0.96);
  catRoot.add(tailBaseGroup);

  const tailCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.06, 0.0),
    new THREE.Vector3(0.38, 0.02, -0.02),
    new THREE.Vector3(0.68, -0.01, 0.24),
    new THREE.Vector3(0.76, -0.01, 0.62),
  ]);
  const tailSeg1 = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve1, 24, 0.105, 14, false),
    tailMat
  );
  tailSeg1.castShadow = true;
  tailSeg1.receiveShadow = true;
  tailBaseGroup.add(tailSeg1);

  const tailTipGroup = new THREE.Group();
  tailTipGroup.position.set(0.76, -0.01, 0.62);
  tailBaseGroup.add(tailTipGroup);

  const tailCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.01, 0.01, 0.26),
    new THREE.Vector3(-0.08, 0.03, 0.50),
    new THREE.Vector3(-0.22, 0.05, 0.64),
  ]);
  const tailSeg2 = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve2, 20, 0.092, 14, false),
    tailMat
  );
  tailSeg2.castShadow = true;
  tailSeg2.receiveShadow = true;
  tailTipGroup.add(tailSeg2);

  const tailTipCap = new THREE.Mesh(new THREE.SphereGeometry(0.094, 14, 12), whiteFurMat);
  tailTipCap.position.set(-0.22, 0.05, 0.64);
  tailTipCap.castShadow = true;
  tailTipGroup.add(tailTipCap);

  // --- 5. 首と頭 ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.35, 22), bodyMat);
  neck.position.set(0, 0.72, 0.54);
  neck.rotation.x = 0.22;
  neck.castShadow = true;
  breathGroup.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.94, 0.66);
  breathGroup.add(headPivot);

  // 頭蓋骨（UV の u=0.5 が +Z 正面になるよう回転後に自然な猫顔形状へ変形）
  const headGeo = new THREE.SphereGeometry(0.45, 48, 36);
  headGeo.rotateY(-Math.PI / 2);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);

    // 猫らしい少し横広・丸みのある輪郭
    x *= 1.12;
    y *= 0.95;
    z *= 0.98;

    // 頬の下側をふっくらさせる
    if (y < 0.05 && z > -0.1) {
      const cheekFactor = Math.exp(-Math.pow((y + 0.12) * 3.8, 2));
      x *= 1 + cheekFactor * 0.1;
    }
    // 頭頂をほんの少し穏やかに
    if (y > 0.28) {
      y -= (y - 0.28) * 0.14;
    }
    // 鼻筋側をわずかに前に出す
    if (z > 0.18 && Math.abs(x) < 0.22 && y > -0.22 && y < 0.12) {
      z += 0.045 * Math.cos((x / 0.22) * Math.PI * 0.5);
    }

    hPos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // 頬のふさふさ毛（左右の輪郭を柔らかくする）
  for (const side of [-1, 1]) {
    const cheekFluff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), whiteFurMat);
    cheekFluff.scale.set(0.75, 0.72, 0.85);
    cheekFluff.position.set(side * 0.36, -0.13, 0.13);
    headPivot.add(cheekFluff);
  }

  // --- マズル（ω型のヒゲ袋・鼻・口・あご） ---
  const muzzleGroup = new THREE.Group();
  muzzleGroup.position.set(0, -0.11, 0.41);
  headPivot.add(muzzleGroup);

  for (const side of [-1, 1]) {
    const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), whiteFurMat);
    whiskerPad.scale.set(1.08, 0.86, 0.92);
    whiskerPad.position.set(side * 0.088, -0.02, 0.02);
    whiskerPad.castShadow = true;
    muzzleGroup.add(whiskerPad);
  }

  // 白いあご
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), whiteFurMat);
  chin.scale.set(1.05, 0.72, 0.85);
  chin.position.set(0, -0.11, 0.0);
  muzzleGroup.add(chin);

  // 小さな逆三角形の鼻
  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, -0.042);
  noseShape.quadraticCurveTo(0.058, 0.015, 0.046, 0.036);
  noseShape.quadraticCurveTo(0, 0.048, -0.046, 0.036);
  noseShape.quadraticCurveTo(-0.058, 0.015, 0, -0.042);

  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 5,
  });
  noseGeo.center();
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.042, 0.095);
  nose.rotation.x = 0.12;
  muzzleGroup.add(nose);

  // ω型の口ライン
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.005, 0.105),
      new THREE.Vector3(side * 0.025, -0.068, 0.102),
      new THREE.Vector3(side * 0.082, -0.072, 0.085),
      new THREE.Vector3(side * 0.115, -0.048, 0.065),
    ]);
    const mouthLine = new THREE.Mesh(
      new THREE.TubeGeometry(mouthCurve, 12, 0.0075, 6, false),
      mouthMat
    );
    muzzleGroup.add(mouthLine);
  }

  // --- ひげ（左右各4本＋眉ひげ各2本） ---
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: 0xfbf7f0,
    roughness: 0.45,
  });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const yOff = 0.018 - i * 0.022;
      const spread = 0.36 + (i === 1 || i === 2 ? 0.09 : 0);
      const droop = -0.06 - i * 0.028;
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.11, yOff, 0.065),
        new THREE.Vector3(side * (0.11 + spread * 0.5), yOff + 0.01 + droop * 0.35, 0.08),
        new THREE.Vector3(side * (0.11 + spread), yOff + droop, 0.02 - i * 0.01),
      ]);
      const whisker = new THREE.Mesh(
        new THREE.TubeGeometry(wCurve, 10, 0.0036, 5, false),
        whiskerMat
      );
      muzzleGroup.add(whisker);
    }

    // 眉ひげ
    for (let b = 0; b < 2; b++) {
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * (0.15 + b * 0.04), 0.19, 0.34),
        new THREE.Vector3(side * (0.24 + b * 0.05), 0.29 + b * 0.02, 0.36),
        new THREE.Vector3(side * (0.31 + b * 0.06), 0.36 + b * 0.02, 0.31),
      ]);
      const brow = new THREE.Mesh(
        new THREE.TubeGeometry(browCurve, 8, 0.0032, 5, false),
        whiskerMat
      );
      headPivot.add(brow);
    }
  }

  // --- 目とまぶた（まばたき・日なたの細目アニメーション対応） ---
  const eyeBallMat = new THREE.MeshPhysicalMaterial({
    map: eyeTexture,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xe39344,
    roughness: 0.85,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffe6c4),
  });
  const lashLineMat = new THREE.MeshStandardMaterial({ color: 0x3a2010, roughness: 0.8 });

  const upperLids = [];
  const lowerLids = [];

  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.175, 0.045, 0.365);
    eyeSocket.rotation.y = side * 0.22;
    eyeSocket.rotation.z = -side * 0.06;
    headPivot.add(eyeSocket);

    // 眼球（u=0.5 を +Z 正面に向ける）
    const eyeGeo = new THREE.SphereGeometry(0.095, 24, 18);
    eyeGeo.rotateY(-Math.PI / 2);
    const eyeball = new THREE.Mesh(eyeGeo, eyeBallMat);
    eyeSocket.add(eyeball);

    // 生き生きとしたキャッチライト（2点）
    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), catchlightMat);
    hl1.position.set(0.026, 0.028, 0.086);
    eyeSocket.add(hl1);

    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), catchlightMat);
    hl2.position.set(-0.022, -0.024, 0.088);
    eyeSocket.add(hl2);

    // 上まぶた
    const upperLidPivot = new THREE.Group();
    const upperLidGeo = new THREE.SphereGeometry(
      0.103,
      20,
      14,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.53
    );
    const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
    upperLidPivot.add(upperLid);

    // まつげライン（目の輪郭を引き締める）
    const lidRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.102, 0.006, 6, 20, Math.PI),
      lashLineMat
    );
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = -0.006;
    upperLidPivot.add(lidRim);

    eyeSocket.add(upperLidPivot);
    upperLids.push(upperLidPivot);

    // 下まぶた
    const lowerLidPivot = new THREE.Group();
    const lowerLidGeo = new THREE.SphereGeometry(
      0.102,
      20,
      14,
      0,
      Math.PI * 2,
      Math.PI * 0.48,
      Math.PI * 0.52
    );
    const lowerLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
    lowerLidPivot.add(lowerLid);
    eyeSocket.add(lowerLidPivot);
    lowerLids.push(lowerLidPivot);
  }

  // --- 耳（外耳の立体＋ピンクの内耳＋白い耳毛、ピクッと動く） ---
  const ears = [];
  function createEarGeometry(radius, height) {
    const geo = new THREE.ConeGeometry(radius, height, 18, 8);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      let y = p.getY(i);
      let z = p.getZ(i);

      // 前後を平たくして耳の厚みに
      z *= 0.52;
      // 先端を少し丸める
      const t = (y + height * 0.5) / height; // 0(根元) -> 1(先端)
      if (t > 0.78) {
        y -= Math.pow((t - 0.78) / 0.22, 2) * height * 0.14;
      }
      // 前面中央を少し窪ませる
      if (z > 0) {
        z -= Math.exp(-x * x * 32) * (1 - t) * 0.045;
      }
      p.setXYZ(i, x, y, z);
    }
    geo.translate(0, height * 0.42, 0);
    geo.computeVertexNormals();
    return geo;
  }

  const outerEarGeo = createEarGeometry(0.185, 0.36);
  const innerEarGeo = createEarGeometry(0.125, 0.26);

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.25, 0.30, 0.02);
    earPivot.rotation.set(0.16, side * 0.34, -side * 0.36);
    headPivot.add(earPivot);

    const outerEar = new THREE.Mesh(outerEarGeo, gingerSolidMat);
    outerEar.castShadow = true;
    outerEar.receiveShadow = true;
    earPivot.add(outerEar);

    const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
    innerEar.position.set(0, 0.025, 0.036);
    earPivot.add(innerEar);

    // 耳の付け根の白い耳毛
    for (let f = 0; f < 3; f++) {
      const earHair = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 6), whiteFurMat);
      earHair.position.set(-side * 0.04, 0.05 + f * 0.035, 0.068);
      earHair.rotation.z = -side * (0.65 + f * 0.18);
      earHair.rotation.x = 0.25;
      earPivot.add(earHair);
    }

    ears.push({
      pivot: earPivot,
      baseRotX: earPivot.rotation.x,
      baseRotZ: earPivot.rotation.z,
      side,
    });
  }

  // --- 猫の接地影（座布団上面に密着させ、浮きを防ぐ） ---
  addContactShadow(catRoot, 0, 0.012, -0.06, 1.85, 2.35, 0.56);
  addContactShadow(catRoot, 0.68, 0.014, -0.05, 0.65, 1.45, 0.36, softShadowTex);

  return {
    root: catRoot,
    breathGroup,
    headPivot,
    tailBaseGroup,
    tailTipGroup,
    upperLids,
    lowerLids,
    ears,
  };
}

const cat = createTabbyCat();
// 座布団の中央（沈み込み面）に配置、カメラに向けて少し斜めに
cat.root.position.set(-0.08, 0.30, 0.04);
cat.root.rotation.y = 0.28;
scene.add(cat.root);

// ============================================================
// 湯のみ＋木製茶托＋立ち上る湯気
// ============================================================
function createYunomiWithSteam() {
  const group = new THREE.Group();

  // 木製茶托（ちゃたく）
  const saucerPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.44, 0.035),
    new THREE.Vector2(0.48, 0.075),
    new THREE.Vector2(0.46, 0.09),
    new THREE.Vector2(0.28, 0.042),
    new THREE.Vector2(0.22, 0.038),
    new THREE.Vector2(0.0, 0.038),
  ];
  const saucerMat = new THREE.MeshStandardMaterial({
    color: 0x4f2c1a,
    roughness: 0.38,
    metalness: 0.04,
  });
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPoints, 32), saucerMat);
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  group.add(saucer);

  // 湯のみ本体（高台〜胴〜口縁〜内側）
  const cupPoints = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.26, 0.17),
    new THREE.Vector2(0.285, 0.34),
    new THREE.Vector2(0.275, 0.50),
    new THREE.Vector2(0.282, 0.545),
    new THREE.Vector2(0.262, 0.555),
    new THREE.Vector2(0.246, 0.53),
    new THREE.Vector2(0.242, 0.22),
    new THREE.Vector2(0.16, 0.11),
    new THREE.Vector2(0.0, 0.10),
  ];
  const cupMat = new THREE.MeshPhysicalMaterial({
    map: createYunomiTexture(),
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
  });
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPoints, 36), cupMat);
  cup.castShadow = true;
  cup.receiveShadow = true;
  group.add(cup);

  // 温かい緑茶の水面
  const teaMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c7a36,
    roughness: 0.08,
    metalness: 0.0,
    transmission: 0.22,
    clearcoat: 0.9,
  });
  const teaSurface = new THREE.Mesh(new THREE.CircleGeometry(0.245, 28), teaMat);
  teaSurface.rotation.x = -Math.PI / 2;
  teaSurface.position.y = 0.465;
  group.add(teaSurface);

  // 接地影
  addContactShadow(group, 0, 0.003, 0, 1.15, 1.15, 0.55);

  // 立ち上る湯気（複数枚のスプライト）
  const steamTex = createSteamTexture();
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.SpriteMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(0, 0.56, 0);
    group.add(sprite);
    steamPuffs.push({
      sprite,
      phase: i / 6,
      seed: i * 1.9,
    });
  }

  return { group, steamPuffs };
}

const yunomi = createYunomiWithSteam();
yunomi.group.position.set(1.78, 0, 0.62);
scene.add(yunomi.group);

// ============================================================
// 奥に広がる緑の庭（苔地・飛び石・竹垣・低木・庭木）
// ============================================================
const gardenGroup = new THREE.Group();
scene.add(gardenGroup);

const gardenRng = createRng(2026);
const foliageSwayTargets = [];

// 苔むした庭の地面
const groundGeo = new THREE.PlaneGeometry(34, 24, 32, 24);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const gx = gPos.getX(i);
  const gy = gPos.getY(i);
  const h = Math.sin(gx * 0.35) * Math.cos(gy * 0.3) * 0.14;
  gPos.setZ(i, h);
}
groundGeo.computeVertexNormals();
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x567d3b,
  roughness: 0.96,
});
const gardenGround = new THREE.Mesh(groundGeo, groundMat);
gardenGround.rotation.x = -Math.PI / 2;
gardenGround.position.set(0, -1.05, -13.5);
gardenGround.receiveShadow = true;
gardenGroup.add(gardenGround);

// 靴脱ぎ石と飛び石
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7d8078, roughness: 0.88 });
const stepStone = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.86, 0.42, 9), stoneMat);
stepStone.scale.set(1.35, 1, 0.72);
stepStone.position.set(0.3, -0.88, -3.25);
stepStone.receiveShadow = true;
stepStone.castShadow = true;
gardenGroup.add(stepStone);

const steppingPositions = [
  [-0.5, -4.4, 0.42],
  [0.45, -5.4, 0.38],
  [-0.25, -6.5, 0.44],
  [0.75, -7.6, 0.4],
];
for (const [sx, sz, sr] of steppingPositions) {
  const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 1.1, 0.16, 8), stoneMat);
  st.scale.set(1.15, 1, 0.88);
  st.position.set(sx, -0.98, sz);
  st.rotation.y = gardenRng() * Math.PI;
  st.receiveShadow = true;
  gardenGroup.add(st);
}

// 奥の竹垣（四ツ目垣風）
const bambooMat = new THREE.MeshStandardMaterial({ color: 0x9b9463, roughness: 0.72 });
const ropeMat = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.95 });
const fenceGroup = new THREE.Group();
fenceGroup.position.set(0, -1.05, -10.8);
gardenGroup.add(fenceGroup);

for (let x = -9; x <= 9; x += 0.75) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.9, 8), bambooMat);
  pole.position.set(x, 1.45, 0);
  pole.castShadow = true;
  fenceGroup.add(pole);
}
for (const hy of [0.65, 1.55, 2.45]) {
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 18.6, 8), bambooMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, hy, 0.07);
  fenceGroup.add(rail);

  for (let x = -9; x <= 9; x += 1.5) {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10), ropeMat);
    tie.position.set(x, hy, 0.04);
    fenceGroup.add(tie);
  }
}

// 低木（刈り込み・ツツジ風の重なり合う緑）
const bushColors = [0x3b6e2d, 0x4b8236, 0x619942, 0x2f5b25];
function addBush(x, z, scale = 1.0) {
  const bush = new THREE.Group();
  bush.position.set(x, -0.95, z);
  const count = 4 + Math.floor(gardenRng() * 3);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: bushColors[Math.floor(gardenRng() * bushColors.length)],
      roughness: 0.9,
    });
    const r = (0.55 + gardenRng() * 0.45) * scale;
    const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    blob.scale.set(1.25, 0.78 + gardenRng() * 0.25, 1.15);
    blob.position.set(
      (gardenRng() - 0.5) * 1.1 * scale,
      r * 0.52,
      (gardenRng() - 0.5) * 0.9 * scale
    );
    blob.castShadow = true;
    blob.receiveShadow = true;
    bush.add(blob);
  }
  gardenGroup.add(bush);
  foliageSwayTargets.push({ obj: bush, baseZ: 0, phase: gardenRng() * Math.PI * 2, amp: 0.012 });
}

addBush(-3.4, -5.2, 1.15);
addBush(-1.8, -6.8, 1.05);
addBush(2.6, -5.4, 1.2);
addBush(4.2, -6.6, 1.35);
addBush(-5.2, -7.8, 1.45);
addBush(1.2, -8.8, 1.3);
addBush(-2.4, -9.4, 1.5);
addBush(5.4, -9.0, 1.5);

// 庭木（幹・枝・新緑の葉の塊）
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4634, roughness: 0.92 });
const leafPalette = [0x4c8a34, 0x64a340, 0x7cb84c, 0x3b7329];

function addGardenTree(x, z, height = 4.6, leanX = 0.2) {
  const tree = new THREE.Group();
  tree.position.set(x, -1.05, z);

  // 緩やかに曲がる幹
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.4, height * 0.35, 0.1),
    new THREE.Vector3(leanX, height * 0.72, -0.05),
    new THREE.Vector3(leanX * 1.15, height, 0.12),
  ]);
  const trunk = new THREE.Mesh(
    new THREE.TubeGeometry(trunkCurve, 14, 0.16, 10, false),
    trunkMat
  );
  trunk.castShadow = true;
  tree.add(trunk);

  // 枝と葉の群れ
  const canopyGroup = new THREE.Group();
  tree.add(canopyGroup);

  const branches = [
    { pos: [leanX * 0.8 - 0.8, height * 0.78, 0.35], r: 1.05 },
    { pos: [leanX * 1.1 + 0.85, height * 0.84, -0.25], r: 1.15 },
    { pos: [leanX * 1.1, height * 1.04, 0.15], r: 1.25 },
    { pos: [leanX * 0.6 + 0.2, height * 0.68, 0.7], r: 0.88 },
    { pos: [leanX * 1.3 - 0.3, height * 0.92, -0.65], r: 0.95 },
  ];

  for (const b of branches) {
    for (let k = 0; k < 4; k++) {
      const mat = new THREE.MeshStandardMaterial({
        color: leafPalette[Math.floor(gardenRng() * leafPalette.length)],
        roughness: 0.86,
      });
      const leafCluster = new THREE.Mesh(
        new THREE.DodecahedronGeometry(b.r * (0.48 + gardenRng() * 0.3), 1),
        mat
      );
      leafCluster.scale.set(1.25, 0.62, 1.18);
      leafCluster.position.set(
        b.pos[0] + (gardenRng() - 0.5) * b.r * 0.9,
        b.pos[1] + (gardenRng() - 0.5) * b.r * 0.45,
        b.pos[2] + (gardenRng() - 0.5) * b.r * 0.9
      );
      leafCluster.castShadow = true;
      leafCluster.receiveShadow = true;
      canopyGroup.add(leafCluster);
    }
  }

  gardenGroup.add(tree);
  foliageSwayTargets.push({
    obj: canopyGroup,
    baseZ: 0,
    phase: gardenRng() * Math.PI * 2,
    amp: 0.022,
  });
}

addGardenTree(-2.5, -7.8, 4.9, 0.55);
addGardenTree(3.2, -8.2, 5.2, -0.45);
addGardenTree(-6.2, -9.5, 5.6, 0.3);
addGardenTree(6.8, -9.8, 5.4, -0.35);

// 庭石
const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), stoneMat);
rock1.scale.set(1.3, 0.72, 1.0);
rock1.position.set(-2.3, -0.78, -5.0);
rock1.rotation.set(0.2, 0.6, 0.1);
rock1.castShadow = true;
rock1.receiveShadow = true;
gardenGroup.add(rock1);

// ============================================================
// アニメーション制御（呼吸・まばたき・耳ピク・しっぽ・湯気・そよ風）
// ============================================================
const clock = new THREE.Clock();
let nextBlinkTime = 1.8;
let blinkProgress = -1;
let blinkDuration = 0.42;

let nextEarTwitchTime = 2.4;
let earTwitchTarget = 0;
let earTwitchProgress = -1;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // 1. ゆったりした呼吸（胸と背中の穏やかな上下）
  const breath = Math.sin(t * 1.45);
  cat.breathGroup.scale.set(
    1 + breath * 0.014,
    1 + breath * 0.024,
    1 + breath * 0.01
  );
  cat.breathGroup.position.y = breath * 0.008;

  // 2. 頭の穏やかな傾ぎとうたた寝風の微動
  cat.headPivot.rotation.x = 0.09 + Math.sin(t * 0.55) * 0.045 - breath * 0.018;
  cat.headPivot.rotation.y = Math.sin(t * 0.32) * 0.12 - 0.08;
  cat.headPivot.rotation.z = Math.sin(t * 0.42 + 1.0) * 0.055 + 0.04;

  // 3. 日なたの心地よい細目＆ゆっくりしたまばたき
  if (blinkProgress < 0 && t >= nextBlinkTime) {
    blinkProgress = 0;
    // たまに長めのうたた寝まばたき
    blinkDuration = Math.random() < 0.35 ? 1.15 : 0.42;
  }

  let blinkAmount = 0;
  if (blinkProgress >= 0) {
    blinkProgress += dt / blinkDuration;
    if (blinkProgress >= 1) {
      blinkProgress = -1;
      nextBlinkTime = t + 2.6 + Math.random() * 3.4;
    } else {
      // 滑らかに閉じて開くカーブ
      blinkAmount = Math.sin(blinkProgress * Math.PI);
      blinkAmount = Math.pow(blinkAmount, 0.7);
    }
  }

  // 基本は日なたで少しトロンとした半目気味
  const baseUpperClose = -0.34 + Math.sin(t * 0.4) * 0.06;
  const baseLowerClose = 0.42;
  for (const lid of cat.upperLids) {
    lid.rotation.x = THREE.MathUtils.lerp(baseUpperClose, 0.52, blinkAmount);
  }
  for (const lid of cat.lowerLids) {
    lid.rotation.x = THREE.MathUtils.lerp(baseLowerClose, -0.18, blinkAmount);
  }

  // 4. 耳のピクッとした動き
  if (earTwitchProgress < 0 && t >= nextEarTwitchTime) {
    earTwitchProgress = 0;
    earTwitchTarget = Math.random() < 0.5 ? 0 : 1;
  }
  if (earTwitchProgress >= 0) {
    earTwitchProgress += dt * 4.2;
    if (earTwitchProgress >= 1) {
      earTwitchProgress = -1;
      nextEarTwitchTime = t + 2.2 + Math.random() * 4.0;
    }
  }

  cat.ears.forEach((ear, idx) => {
    let twitch = 0;
    if (earTwitchProgress >= 0 && idx === earTwitchTarget) {
      twitch = Math.sin(earTwitchProgress * Math.PI * 2) * (1 - earTwitchProgress);
    }
    const idleEar = Math.sin(t * 0.9 + idx * 1.7) * 0.03;
    ear.pivot.rotation.z = ear.baseRotZ + ear.side * (twitch * 0.24 + idleEar);
    ear.pivot.rotation.x = ear.baseRotX - Math.abs(twitch) * 0.14;
  });

  // 5. しっぽの先のゆったりとした揺れ
  cat.tailBaseGroup.rotation.y = Math.sin(t * 0.85) * 0.03;
  cat.tailTipGroup.rotation.y = Math.sin(t * 1.15 - 0.6) * 0.16;
  cat.tailTipGroup.rotation.z = Math.cos(t * 1.15) * 0.04;

  // 6. 湯のみから立ち上る湯気
  for (const p of yunomi.steamPuffs) {
    const cycle = (t * 0.24 + p.phase) % 1;
    p.sprite.position.y = 0.54 + cycle * 0.85;
    p.sprite.position.x = Math.sin(t * 1.3 + p.seed + cycle * 3.0) * (0.04 + cycle * 0.09);
    p.sprite.position.z = Math.cos(t * 1.1 + p.seed) * 0.04;
    const scale = 0.22 + cycle * 0.42;
    p.sprite.scale.set(scale, scale * 1.25, 1);
    p.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.36;
  }

  // 7. 庭の葉・低木のそよ風揺れ
  for (const item of foliageSwayTargets) {
    item.obj.rotation.z = item.baseZ + Math.sin(t * 1.05 + item.phase) * item.amp;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ============================================================
// ウィンドウリサイズ対応
// ============================================================
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
