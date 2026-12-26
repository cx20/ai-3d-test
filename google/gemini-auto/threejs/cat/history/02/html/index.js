import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ==========================================
// 1. 基本セットアップ（レンダラー・シーン・カメラ）
// ==========================================
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe8d8);
scene.fog = new THREE.FogExp2(0xdbe8d8, 0.032);

// 正方形の初期画面で猫が大きく立体的に見える構図
const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(1.55, 1.35, 2.25);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.05, 0.42, 0.05);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.1;
controls.maxDistance = 6.5;
controls.maxPolarAngle = Math.PI * 0.485;
controls.update();

// ==========================================
// 2. プロシージャルテクスチャ（Canvas生成）
// ==========================================
// 茶トラ模様テクスチャ
function createTabbyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // ベース（温かみのある茶トラオレンジ）
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c86a24');
  grad.addColorStop(0.5, '#e08234');
  grad.addColorStop(1, '#f2a95c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // トラ縞（有機的な曲線ストライプ）
  ctx.fillStyle = 'rgba(130, 52, 12, 0.52)';
  for (let i = 0; i < 16; i++) {
    const yBase = i * 32 + 10;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.025 + i) * 10 + Math.cos(x * 0.06) * 4;
      ctx.lineTo(x, yBase + wave);
    }
    for (let x = 512; x >= 0; x -= 32) {
      const wave = Math.sin(x * 0.025 + i) * 10 + Math.cos(x * 0.06) * 4;
      ctx.lineTo(x, yBase + wave + 11);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 毛並みの細かなストローク
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 4 + Math.random() * 8;
    const bright = Math.random() > 0.45;
    ctx.strokeStyle = bright
      ? 'rgba(255, 210, 150, 0.16)'
      : 'rgba(110, 42, 8, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 2, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 毛並み凹凸バンプマップ
function createFurBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = Math.floor(90 + Math.random() * 130);
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 1.5, y + 5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// 木目テクスチャ（縁側用）
function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9c6b43';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const n = Math.sin(y * 0.08) * 12 + Math.sin(y * 0.31) * 5;
    const tone = Math.floor(135 + n + (Math.random() - 0.5) * 14);
    ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.67)}, ${Math.floor(tone * 0.41)})`;
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 藍染めの布織りテクスチャ（座布団用）
function createFabricTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#23426b';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(10,20,40,0.12)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(10,20,40,0.1)';
    ctx.fillRect(x, 0, 1.5, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

// 接地影（アンビエントオクルージョン用ソフトシャドウ）
function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  g.addColorStop(0, 'rgba(15, 18, 25, 0.58)');
  g.addColorStop(0.55, 'rgba(15, 18, 25, 0.24)');
  g.addColorStop(1, 'rgba(15, 18, 25, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const tabbyTex = createTabbyTexture();
const furBumpTex = createFurBumpTexture();
const woodTex = createWoodTexture();
const fabricTex = createFabricTexture();
const softShadowTex = createSoftShadowTexture();

// ==========================================
// 3. 照明設計（日なたの縁側の陽射し＋木漏れ日）
// ==========================================
const hemiLight = new THREE.HemisphereLight(0xfff8e8, 0x5c7a52, 0.85);
scene.add(hemiLight);

// 暖かく斜めから差し込む午後の太陽光
const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
sunLight.position.set(3.8, 4.6, 2.4);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 14;
const d = 2.6;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.015;
scene.add(sunLight);

// 庭からの柔らかい緑の照り返し（リム・フィルライト）
const gardenFillLight = new THREE.DirectionalLight(0xb8e0a8, 0.55);
gardenFillLight.position.set(-2.5, 1.4, -3.0);
scene.add(gardenFillLight);

// ==========================================
// 4. 背景・縁側・座布団・湯のみの構築
// ==========================================
const envGroup = new THREE.Group();
scene.add(envGroup);

// 4-1. 縁側の板の間（一枚ずつ隙間と面取りを持たせて立体感を強調）
const plankMat = new THREE.MeshStandardMaterial({
  map: woodTex,
  roughness: 0.62,
  metalness: 0.04,
});
const plankCount = 9;
const plankDepth = 0.24;
for (let i = 0; i < plankCount; i++) {
  const plankGeo = new THREE.BoxGeometry(6.8, 0.08, plankDepth - 0.008);
  const plank = new THREE.Mesh(plankGeo, plankMat);
  const zPos = -0.9 + i * plankDepth;
  plank.position.set(0, -0.04, zPos);
  plank.receiveShadow = true;
  envGroup.add(plank);
}

// 縁側の土台（束石・地面との段差）
const baseWall = new THREE.Mesh(
  new THREE.BoxGeometry(6.8, 0.45, 2.1),
  new THREE.MeshStandardMaterial({ color: 0x5c422e, roughness: 0.85 })
);
baseWall.position.set(0, -0.3, 0.05);
baseWall.receiveShadow = true;
envGroup.add(baseWall);

// 4-2. 障子枠（画面左奥〜上部に日差しを透かす和のフレーム）
const shojiGroup = new THREE.Group();
shojiGroup.position.set(-1.35, 0, 1.05);
shojiGroup.rotation.y = Math.PI * 0.5;
envGroup.add(shojiGroup);

const frameMat = new THREE.MeshStandardMaterial({ color: 0x734928, roughness: 0.65 });
const paperMat = new THREE.MeshStandardMaterial({
  color: 0xfffaf0,
  roughness: 0.9,
  emissive: 0xffe8c2,
  emissiveIntensity: 0.18,
});
const shojiPaper = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), paperMat);
shojiPaper.position.set(0, 1.2, 0);
shojiGroup.add(shojiPaper);

for (let i = 0; i <= 4; i++) {
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.4, 0.04), frameMat);
  vBar.position.set(-1.1 + i * 0.55, 1.2, 0.01);
  vBar.castShadow = true;
  shojiGroup.add(vBar);
}
for (let j = 0; j <= 6; j++) {
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.025, 0.035), frameMat);
  hBar.position.set(0, j * 0.4, 0.01);
  hBar.castShadow = true;
  shojiGroup.add(hBar);
}

// 4-3. 青い座布団（ふっくらした綿入り形状＋四隅の房＋中央の綴じ目）
const zabutonGroup = new THREE.Group();
zabutonGroup.position.set(-0.08, 0.0, 0.08);
zabutonGroup.rotation.y = 0.16;
envGroup.add(zabutonGroup);

const zabutonGeo = new THREE.BoxGeometry(1.18, 0.13, 1.18, 28, 6, 28);
const zPosAttr = zabutonGeo.attributes.position;
for (let i = 0; i < zPosAttr.count; i++) {
  const x = zPosAttr.getX(i);
  const y = zPosAttr.getY(i);
  const z = zPosAttr.getZ(i);
  const nx = x / 0.59;
  const nz = z / 0.59;
  const edgeDist = Math.max(Math.abs(nx), Math.abs(nz));
  const radial = Math.min(1, Math.hypot(nx, nz));
  // 中央がふっくら膨らみ、縁は絞られる座布団フォルム
  const puff = Math.cos(radial * Math.PI * 0.48) * 0.055;
  // 中央の綴じ糸のくぼみ
  const centerDimple = Math.exp(-(nx * nx + nz * nz) * 38) * 0.028;
  // 猫が乗っている重みのわずかな沈み込み
  const catPress = Math.exp(-((nx - 0.02) ** 2 + (nz + 0.02) ** 2) * 5.5) * 0.022;

  let newY = y;
  if (y > 0) {
    newY = y + puff - centerDimple - catPress;
  } else {
    newY = y * (1 - edgeDist * 0.35);
  }
  // 四隅を少し尖らせて張りを出す
  const cornerStretch = 1 + (nx * nx * nz * nz) * 0.08;
  zPosAttr.setXYZ(i, x * cornerStretch, newY, z * cornerStretch);
}
zabutonGeo.computeVertexNormals();

const zabutonMat = new THREE.MeshStandardMaterial({
  map: fabricTex,
  roughness: 0.86,
  bumpMap: furBumpTex,
  bumpScale: 0.002,
});
const zabutonMesh = new THREE.Mesh(zabutonGeo, zabutonMat);
zabutonMesh.position.y = 0.068;
zabutonMesh.castShadow = true;
zabutonMesh.receiveShadow = true;
zabutonGroup.add(zabutonMesh);

// 座布団の四隅の房（タッセル）と中央の綴じ糸
const tasselMat = new THREE.MeshStandardMaterial({ color: 0x162b47, roughness: 0.8 });
const corners = [
  [-0.6, -0.6],
  [0.6, -0.6],
  [-0.6, 0.6],
  [0.6, 0.6],
];
corners.forEach(([cx, cz]) => {
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 10), tasselMat);
  tassel.position.set(cx, 0.032, cz);
  tassel.rotation.z = cx > 0 ? -0.9 : 0.9;
  tassel.rotation.x = cz > 0 ? 0.9 : -0.9;
  tassel.castShadow = true;
  zabutonGroup.add(tassel);
});

const centerThread = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), tasselMat);
centerThread.scale.set(1, 0.4, 1);
centerThread.position.set(0, 0.145, 0);
zabutonGroup.add(centerThread);

// 座布団の接地影
const zabutonShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.42, 1.42),
  new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  })
);
zabutonShadow.rotation.x = -Math.PI / 2;
zabutonShadow.position.set(-0.08, 0.002, 0.08);
envGroup.add(zabutonShadow);

// 4-4. 隣に置かれた湯のみ（信楽・粉引風の陶器＋緑茶）
const yunomiGroup = new THREE.Group();
yunomiGroup.position.set(0.66, 0, 0.34);
envGroup.add(yunomiGroup);

const cupProfile = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(0.044, 0.0),
  new THREE.Vector2(0.046, 0.016), // 高台
  new THREE.Vector2(0.041, 0.02),
  new THREE.Vector2(0.058, 0.055),
  new THREE.Vector2(0.064, 0.105),
  new THREE.Vector2(0.066, 0.142), // 飲み口外側
  new THREE.Vector2(0.061, 0.143), // 飲み口縁
  new THREE.Vector2(0.056, 0.105),
  new THREE.Vector2(0.048, 0.032),
  new THREE.Vector2(0.0, 0.026),
];
const cupGeo = new THREE.LatheGeometry(cupProfile, 32);
const cupMat = new THREE.MeshStandardMaterial({
  color: 0xeae3d2,
  roughness: 0.38,
  metalness: 0.03,
});
const cupMesh = new THREE.Mesh(cupGeo, cupMat);
cupMesh.castShadow = true;
cupMesh.receiveShadow = true;
yunomiGroup.add(cupMesh);

// 湯のみの中のお茶（煎茶の深い緑）
const teaSurface = new THREE.Mesh(
  new THREE.CircleGeometry(0.057, 28),
  new THREE.MeshStandardMaterial({
    color: 0x4b6e28,
    roughness: 0.12,
    metalness: 0.08,
  })
);
teaSurface.rotation.x = -Math.PI / 2;
teaSurface.position.y = 0.114;
yunomiGroup.add(teaSurface);

// 湯のみの接地影
const cupShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.18, 0.18),
  new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  })
);
cupShadow.rotation.x = -Math.PI / 2;
cupShadow.position.y = 0.002;
yunomiGroup.add(cupShadow);

// 4-5. 奥の緑の庭（苔庭・飛び石・低木・竹・木漏れ日の葉）
const gardenGroup = new THREE.Group();
gardenGroup.position.set(0, -0.48, -2.5);
envGroup.add(gardenGroup);

// 苔むした庭の地面
const mossGround = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 10),
  new THREE.MeshStandardMaterial({ color: 0x3b632c, roughness: 0.92 })
);
mossGround.rotation.x = -Math.PI / 2;
mossGround.receiveShadow = true;
gardenGroup.add(mossGround);

// 飛び石・庭石
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c827d, roughness: 0.85 });
const stonePositions = [
  [-0.9, 0.04, 1.1, 0.34, 0.08, 0.26],
  [-0.3, 0.04, 0.85, 0.38, 0.09, 0.28],
  [0.45, 0.05, 0.95, 0.32, 0.08, 0.25],
  [1.2, 0.18, 0.4, 0.55, 0.36, 0.44],
];
stonePositions.forEach(([x, y, z, sx, sy, sz]) => {
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), stoneMat);
  stone.scale.set(sx, sy, sz);
  stone.position.set(x, y, z);
  stone.rotation.y = x * 1.3;
  stone.castShadow = true;
  stone.receiveShadow = true;
  gardenGroup.add(stone);
});

// 庭の植え込み・低木（複数の緑の濃淡で奥行きを演出）
const foliageColors = [0x2e5922, 0x3f732c, 0x518c35, 0x264a1c];
const shrubData = [
  [-2.2, 0.45, -0.3, 0.9],
  [-1.4, 0.38, -0.8, 0.75],
  [-0.4, 0.52, -1.2, 1.05],
  [0.7, 0.42, -0.9, 0.85],
  [1.7, 0.55, -0.5, 1.0],
  [2.5, 0.48, -0.1, 0.85],
];
shrubData.forEach(([x, y, z, s], idx) => {
  const bushGroup = new THREE.Group();
  bushGroup.position.set(x, y, z);
  for (let k = 0; k < 5; k++) {
    const leafBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42 * s, 2),
      new THREE.MeshStandardMaterial({
        color: foliageColors[(idx + k) % foliageColors.length],
        roughness: 0.78,
      })
    );
    leafBall.position.set(
      Math.cos(k * 1.3) * 0.25 * s,
      (k % 2) * 0.16 * s,
      Math.sin(k * 1.3) * 0.25 * s
    );
    leafBall.scale.set(1.15, 0.85, 1.1);
    leafBall.castShadow = true;
    bushGroup.add(leafBall);
  }
  gardenGroup.add(bushGroup);
});

// 青竹（背景に和の縦ラインを追加）
const bambooMat = new THREE.MeshStandardMaterial({ color: 0x4b7d32, roughness: 0.42 });
const bambooCoords = [
  [-1.8, -1.6],
  [-1.55, -1.85],
  [1.35, -1.7],
  [1.65, -1.5],
  [1.9, -1.9],
];
bambooCoords.forEach(([bx, bz]) => {
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 4.2, 12), bambooMat);
  stalk.position.set(bx, 2.1, bz);
  gardenGroup.add(stalk);
  for (let h = 0.5; h < 3.8; h += 0.65) {
    const node = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.006, 6, 14), bambooMat);
    node.rotation.x = Math.PI / 2;
    node.position.set(bx, h, bz);
    gardenGroup.add(node);
  }
});

// ==========================================
// 5. 主役：香箱座りをする茶トラ猫の立体造形
// ==========================================
const catRoot = new THREE.Group();
catRoot.position.set(-0.06, 0.135, 0.06);
catRoot.rotation.y = 0.28; // カメラに対してやや斜めを向き、立体感と横顔・正面のバランスをとる
scene.add(catRoot);

// マテリアル定義（茶トラ毛皮・白毛・肉球/鼻・目）
const orangeFurMat = new THREE.MeshStandardMaterial({
  map: tabbyTex,
  bumpMap: furBumpTex,
  bumpScale: 0.012,
  roughness: 0.84,
  metalness: 0.01,
});

const whiteFurMat = new THREE.MeshStandardMaterial({
  color: 0xfbf7f0,
  bumpMap: furBumpTex,
  bumpScale: 0.01,
  roughness: 0.82,
  metalness: 0.01,
});

const pinkSkinMat = new THREE.MeshStandardMaterial({
  color: 0xf09595,
  roughness: 0.45,
});

// 5-1. 胴体（香箱座り特有の丸くどっしりした「食パン型」シルエット）
const bodyGeo = new THREE.SphereGeometry(0.28, 36, 28);
const bPos = bodyGeo.attributes.position;
for (let i = 0; i < bPos.count; i++) {
  let x = bPos.getX(i);
  let y = bPos.getY(i);
  let z = bPos.getZ(i);

  // 前後に長く、肩から腰へかけてなだらかに広がるフォルム
  z *= 1.52;
  x *= 1.06;

  // 腰側（z < 0）を少し幅広に、胸側（z > 0）をやや引き締める
  if (z < 0) {
    x *= 1 + Math.min(0.18, -z * 0.35);
  }

  // 底面は座布団に密着して平らに潰れる
  if (y < -0.06) {
    y = -0.06 + (y + 0.06) * 0.22;
    x *= 1.08;
  }

  // 背中の自然な丸みと肩甲骨の起伏
  if (y > 0) {
    const spineArch = Math.cos(z * 2.4) * 0.035;
    y += spineArch;
  }

  bPos.setXYZ(i, x, y, z);
}
bodyGeo.computeVertexNormals();

const bodyMesh = new THREE.Mesh(bodyGeo, orangeFurMat);
bodyMesh.position.set(0, 0.145, -0.02);
bodyMesh.castShadow = true;
bodyMesh.receiveShadow = true;
catRoot.add(bodyMesh);

// 胸元の白いふわふわ毛（エプロン・ビブ）
const chestFluffGeo = new THREE.SphereGeometry(0.175, 24, 20);
chestFluffGeo.scale(1.02, 1.15, 0.85);
const chestFluff = new THREE.Mesh(chestFluffGeo, whiteFurMat);
chestFluff.position.set(0, 0.175, 0.27);
chestFluff.castShadow = true;
chestFluff.receiveShadow = true;
bodyMesh.add(chestFluff);

// 5-2. 折りたたまれた前足（香箱座りの要：胸の下に左右対称に収納）
[-1, 1].forEach((side) => {
  const pawGroup = new THREE.Group();
  pawGroup.position.set(side * 0.115, -0.045, 0.31);
  pawGroup.rotation.y = side * -0.22;
  bodyMesh.add(pawGroup);

  const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.11, 10, 16), whiteFurMat);
  foreArm.rotation.x = Math.PI / 2;
  foreArm.scale.set(1.15, 1.0, 0.78);
  foreArm.castShadow = true;
  pawGroup.add(foreArm);

  // 折りたたんだ前足の付け根の茶トラ肩ライン
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), orangeFurMat);
  shoulderCap.position.set(side * 0.045, 0.055, -0.06);
  shoulderCap.scale.set(0.95, 1.15, 1.2);
  shoulderCap.castShadow = true;
  pawGroup.add(shoulderCap);
});

// 折りたたまれた後ろ足（体の両脇に丸く収まる太もも）
[-1, 1].forEach((side) => {
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), orangeFurMat);
  haunch.position.set(side * 0.225, -0.015, -0.21);
  haunch.scale.set(0.75, 0.92, 1.35);
  haunch.rotation.y = side * 0.15;
  haunch.castShadow = true;
  haunch.receiveShadow = true;
  bodyMesh.add(haunch);
});

// 5-3. 体に沿って丸く巻き付けたしっぽ（香箱座りらしい落ち着き）
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 0.09, -0.39),
  new THREE.Vector3(0.17, 0.065, -0.41),
  new THREE.Vector3(0.31, 0.055, -0.27),
  new THREE.Vector3(0.33, 0.05, -0.04),
  new THREE.Vector3(0.28, 0.048, 0.16),
]);
const tailGeo = new THREE.TubeGeometry(tailCurve, 28, 0.046, 14, false);
// しっぽの先端に向かって少し細く丸める
const tPos = tailGeo.attributes.position;
for (let i = 0; i < tPos.count; i++) {
  const v = new THREE.Vector3().fromBufferAttribute(tPos, i);
  if (v.z > 0.08 && v.x > 0.2) {
    const tipFactor = Math.max(0.65, 1 - (v.z - 0.08) * 2.2);
    const center = tailCurve.getPoint(0.95);
    v.sub(center).multiplyScalar(tipFactor).add(center);
    tPos.setXYZ(i, v.x, v.y, v.z);
  }
}
tailGeo.computeVertexNormals();

const tailMesh = new THREE.Mesh(tailGeo, orangeFurMat);
tailMesh.castShadow = true;
tailMesh.receiveShadow = true;
bodyMesh.add(tailMesh);

// 5-4. 頭部（猫らしい丸み・ぷっくりしたマズル・耳・目・鼻・ひげ）
const headGroup = new THREE.Group();
headGroup.position.set(0, 0.34, 0.31);
catRoot.add(headGroup);

// 頭蓋骨（頬がふっくらした猫らしい輪郭）
const skullGeo = new THREE.SphereGeometry(0.175, 32, 26);
const sPos = skullGeo.attributes.position;
for (let i = 0; i < sPos.count; i++) {
  let x = sPos.getX(i);
  let y = sPos.getY(i);
  let z = sPos.getZ(i);

  // 横幅を少し広く、頬の下半分をふっくらさせる
  x *= 1.12;
  if (y < 0.02) {
    x *= 1 + Math.min(0.12, -y * 0.65);
  }
  // 額から鼻筋にかけての自然な傾斜
  if (z > 0 && y > 0.03) {
    z *= 0.92;
  }
  sPos.setXYZ(i, x, y, z);
}
skullGeo.computeVertexNormals();

const skullMesh = new THREE.Mesh(skullGeo, orangeFurMat);
skullMesh.castShadow = true;
skullMesh.receiveShadow = true;
headGroup.add(skullMesh);

// 白いマズル（ω型のぷっくりした口元＋あご）
[-1, 1].forEach((side) => {
  const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 16), whiteFurMat);
  whiskerPad.position.set(side * 0.042, -0.045, 0.155);
  whiskerPad.scale.set(1.05, 0.88, 1.0);
  whiskerPad.castShadow = true;
  headGroup.add(whiskerPad);
});

const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 14), whiteFurMat);
chinMesh.position.set(0, -0.088, 0.128);
chinMesh.scale.set(1.15, 0.72, 1.0);
headGroup.add(chinMesh);

// 眉間の白いブレイズ（鼻筋を通る茶トラ特有の白抜け）
const noseBridgeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), whiteFurMat);
noseBridgeWhite.position.set(0, -0.005, 0.158);
noseBridgeWhite.scale.set(0.85, 1.35, 0.65);
headGroup.add(noseBridgeWhite);

// ピンクの小さな逆三角形の鼻
const noseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), pinkSkinMat);
noseMesh.position.set(0, -0.024, 0.194);
noseMesh.scale.set(1.25, 0.85, 0.75);
headGroup.add(noseMesh);

// 5-5. 大きな三角の耳（外側の茶トラ毛＋内側のピンク肌＋耳の縁の毛束）
const leftEarGroup = new THREE.Group();
const rightEarGroup = new THREE.Group();

function buildEar(side) {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.115, 0.135, -0.01);
  earGroup.rotation.z = side * -0.26;
  earGroup.rotation.x = 0.12;
  earGroup.rotation.y = side * 0.18;

  const outerGeo = new THREE.ConeGeometry(0.072, 0.155, 18);
  outerGeo.scale(1.05, 1.0, 0.62);
  const outerEar = new THREE.Mesh(outerGeo, orangeFurMat);
  outerEar.position.y = 0.065;
  outerEar.castShadow = true;
  earGroup.add(outerEar);

  const innerGeo = new THREE.ConeGeometry(0.048, 0.115, 14);
  innerGeo.scale(1.0, 1.0, 0.45);
  const innerEar = new THREE.Mesh(innerGeo, pinkSkinMat);
  innerEar.position.set(0, 0.056, 0.014);
  earGroup.add(innerEar);

  return earGroup;
}

const leftEar = buildEar(1);
const rightEar = buildEar(-1);
headGroup.add(leftEar, rightEar);

// 5-6. 表情豊かな目（アンバー色の虹彩＋縦長の猫瞳孔＋角膜ハイライト＋まぶた）
const leftEyeGroup = new THREE.Group();
const rightEyeGroup = new THREE.Group();
const leftEyelid = new THREE.Group();
const rightEyelid = new THREE.Group();

function buildEye(side, eyeContainer, eyelidContainer) {
  eyeContainer.position.set(side * 0.076, 0.022, 0.146);
  eyeContainer.rotation.y = side * 0.24;
  eyeContainer.rotation.x = -0.06;

  // 白目縁取り（アイライン）
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(0.043, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.5 })
  );
  rim.scale.set(1.12, 0.94, 0.72);
  eyeContainer.add(rim);

  // 琥珀色（アンバーグリーン）の虹彩
  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(0.039, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      roughness: 0.15,
      metalness: 0.05,
    })
  );
  iris.position.z = 0.005;
  iris.scale.set(1.08, 0.92, 0.72);
  eyeContainer.add(iris);

  // 猫らしい縦長の黒目（日なたなので少し細めの瞳孔）
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0x09090b })
  );
  pupil.position.z = 0.015;
  pupil.scale.set(0.32, 0.88, 0.65);
  eyeContainer.add(pupil);

  // 生き生きとしたキャッチライト（光沢反射）
  const catchLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.0065, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  catchLight.position.set(0.012, 0.012, 0.032);
  eyeContainer.add(catchLight);

  // 瞬き用のまぶたドーム
  eyelidContainer.position.copy(eyeContainer.position);
  eyelidContainer.rotation.copy(eyeContainer.rotation);
  const upperLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    orangeFurMat
  );
  upperLid.scale.set(1.15, 0.98, 0.78);
  upperLid.rotation.x = -Math.PI * 0.42; // 初期状態は開いている
  eyelidContainer.add(upperLid);
  eyelidContainer.userData.lid = upperLid;

  headGroup.add(eyeContainer, eyelidContainer);
}

buildEye(1, leftEyeGroup, leftEyelid);
buildEye(-1, rightEyeGroup, rightEyelid);

// 5-7. 白くしなやかなひげ（左右4本ずつ＋目の上の眉ひげ）
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.35,
});

[-1, 1].forEach((side) => {
  // 口元のひげ（4本）
  for (let w = 0; w < 4; w++) {
    const angleY = (w - 1.5) * 0.14;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.055, -0.038 - w * 0.006, 0.175),
      new THREE.Vector3(side * 0.145, -0.042 - w * 0.01, 0.185 + angleY * 0.06),
      new THREE.Vector3(side * 0.245, -0.065 - w * 0.016, 0.155 + angleY * 0.12),
    ]);
    const whiskerGeo = new THREE.TubeGeometry(curve, 12, 0.0016, 5, false);
    const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
    headGroup.add(whisker);
  }

  // 目の上の長い毛（2本）
  for (let b = 0; b < 2; b++) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (0.055 + b * 0.018), 0.072, 0.145),
      new THREE.Vector3(side * (0.085 + b * 0.025), 0.115, 0.155),
      new THREE.Vector3(side * (0.11 + b * 0.03), 0.155, 0.135),
    ]);
    const browGeo = new THREE.TubeGeometry(browCurve, 10, 0.0014, 5, false);
    headGroup.add(new THREE.Mesh(browGeo, whiskerMat));
  }
});

// 5-8. 猫の接地影（座布団との密着感を高めるソフトAO）
const catShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.76, 0.98),
  new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  })
);
catShadow.rotation.x = -Math.PI / 2;
catShadow.position.set(0, 0.004, -0.01);
catRoot.add(catShadow);

// ==========================================
// 6. 自然なアニメーション（呼吸・うたた寝・瞬き・耳ピク・庭のそよぎ）
// ==========================================
const clock = new THREE.Clock();

// まばたき制御用ステート
let nextBlinkTime = 2.2;
let blinkProgress = -1;

// 耳のピクッとする動き用ステート
let nextEarTwitchTime = 3.5;
let earTwitchProgress = -1;
let twitchSide = 1;

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  // 1. 穏やかな呼吸（胸とお腹がゆっくり膨らみ、頭がわずかに連動する）
  const breath = Math.sin(elapsed * 1.9);
  bodyMesh.scale.set(
    1 + breath * 0.016,
    1 + breath * 0.022,
    1 + breath * 0.012
  );
  bodyMesh.position.y = 0.145 + breath * 0.003;

  // 2. 日なたで心地よくうたた寝する頭の揺れ（ゆっくり傾き、時折ハッと少し戻る）
  const dozeWave = Math.sin(elapsed * 0.65) * 0.055 + Math.sin(elapsed * 1.3) * 0.018;
  const lookAround = Math.sin(elapsed * 0.42) * 0.09;
  headGroup.position.y = 0.34 + breath * 0.005 - Math.max(0, dozeWave) * 0.06;
  headGroup.rotation.x = 0.04 + Math.max(-0.02, dozeWave);
  headGroup.rotation.y = lookAround;
  headGroup.rotation.z = Math.sin(elapsed * 0.52) * 0.045;

  // 3. まばたきアニメーション（目を細めてゆっくり開くリラックスした瞬き）
  if (elapsed >= nextBlinkTime && blinkProgress < 0) {
    blinkProgress = 0;
  }
  if (blinkProgress >= 0) {
    blinkProgress += 0.045;
    const lidAngle = Math.sin(Math.min(1, blinkProgress) * Math.PI);
    // -0.42（全開）から +0.08（閉眼）へ補間
    const rotX = THREE.MathUtils.lerp(-Math.PI * 0.42, 0.08, lidAngle);
    leftEyelid.userData.lid.rotation.x = rotX;
    rightEyelid.userData.lid.rotation.x = rotX;

    if (blinkProgress >= 1) {
      blinkProgress = -1;
      nextBlinkTime = elapsed + 2.8 + Math.random() * 4.2;
    }
  } else {
    // 普段も日差しが眩しくて少しだけ目を細めている表情
    const squint = -Math.PI * 0.34 + Math.sin(elapsed * 0.65) * 0.05;
    leftEyelid.userData.lid.rotation.x = squint;
    rightEyelid.userData.lid.rotation.x = squint;
  }

  // 4. 片耳がピクッと動く仕草
  if (elapsed >= nextEarTwitchTime && earTwitchProgress < 0) {
    earTwitchProgress = 0;
    twitchSide = Math.random() > 0.5 ? 1 : -1;
  }
  if (earTwitchProgress >= 0) {
    earTwitchProgress += 0.14;
    const twitch = Math.sin(Math.min(1, earTwitchProgress) * Math.PI * 2) * 0.14;
    if (twitchSide > 0) {
      leftEar.rotation.z = -0.26 - twitch;
    } else {
      rightEar.rotation.z = 0.26 + twitch;
    }
    if (earTwitchProgress >= 1) {
      earTwitchProgress = -1;
      leftEar.rotation.z = -0.26;
      rightEar.rotation.z = 0.26;
      nextEarTwitchTime = elapsed + 3.0 + Math.random() * 5.0;
    }
  }

  // 5. しっぽの先がごくわずかにリズムをとる
  tailMesh.rotation.y = Math.sin(elapsed * 1.1) * 0.025;

  // 6. 奥の庭の緑と陽射しの微かな揺らぎ
  gardenGroup.children.forEach((child, idx) => {
    if (child.isGroup) {
      child.rotation.z = Math.sin(elapsed * 0.9 + idx) * 0.015;
    }
  });

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ==========================================
// 7. ウィンドウサイズ変更対応
// ==========================================
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
