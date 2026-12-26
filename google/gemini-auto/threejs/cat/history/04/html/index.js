import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Renderer & Scene Setup ---
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040711);
scene.fog = new THREE.FogExp2(0x070d1e, 0.042);

// 正方形の初期画面で黒猫がフレームいっぱいに大きく映える構図
const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0.25, 1.38, 3.85);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0.05, 1.15, 0.0);
controls.minDistance = 2.0;
controls.maxDistance = 14.0;
controls.maxPolarAngle = Math.PI * 0.56;
controls.update();

// --- Procedural Canvas Textures (No external files) ---
function createFurBumpTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 5 + Math.random() * 10;
    const v = 95 + Math.floor(Math.random() * 75);
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 0.7 + Math.random() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 2.2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createWallStoneTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#232834';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 4;
    const shade = 28 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 12}, 0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 目地ライン
  ctx.strokeStyle = 'rgba(12, 15, 22, 0.55)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

function createContactShadowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

const furBumpTex = createFurBumpTexture();
const wallTex = createWallStoneTexture();
const contactShadowTex = createContactShadowTexture();

// --- Materials ---
// 漆黒でありながら月光のエッジ（リムライト）と毛並みの陰影が浮かぶ素材
const catFurMat = new THREE.MeshPhysicalMaterial({
  color: 0x0b0c10,
  roughness: 0.62,
  metalness: 0.04,
  bumpMap: furBumpTex,
  bumpScale: 0.012,
  sheen: 0.85,
  sheenRoughness: 0.45,
  sheenColor: new THREE.Color(0x4a5b7c),
  clearcoat: 0.08,
  clearcoatRoughness: 0.7
});

const innerEarMat = new THREE.MeshStandardMaterial({
  color: 0x261d24,
  roughness: 0.85
});

const noseMat = new THREE.MeshStandardMaterial({
  color: 0x1e181c,
  roughness: 0.35,
  metalness: 0.1
});

const eyeGoldMat = new THREE.MeshStandardMaterial({
  color: 0xf7b71d,
  emissive: 0xd98a00,
  emissiveIntensity: 0.85,
  roughness: 0.12,
  metalness: 0.05
});

const pupilMat = new THREE.MeshBasicMaterial({ color: 0x030304 });
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0x9aa4b8,
  roughness: 0.4,
  transparent: true,
  opacity: 0.72
});

// --- Lighting (Moonlight Rim + Cool Night Fill + Soft Ground Bounce) ---
const hemiLight = new THREE.HemisphereLight(0x283b63, 0x0b0e17, 0.85);
scene.add(hemiLight);

// 満月からの強い逆光気味のサイド・リムライト（輪郭を銀青色に輝かせる）
const moonLight = new THREE.DirectionalLight(0xcfe0ff, 3.1);
moonLight.position.set(-2.6, 5.2, -5.8);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1.0;
moonLight.shadow.camera.far = 20.0;
moonLight.shadow.camera.left = -4.0;
moonLight.shadow.camera.right = 4.0;
moonLight.shadow.camera.top = 4.0;
moonLight.shadow.camera.bottom = -2.0;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);

// 顔立ちや体の立体感をわずかに起こす夜空の補助光
const fillLight = new THREE.DirectionalLight(0x4f6ca8, 0.95);
fillLight.position.set(3.5, 2.2, 4.0);
scene.add(fillLight);

// 塀からのわずかな照り返し
const bounceLight = new THREE.DirectionalLight(0x24314d, 0.55);
bounceLight.position.set(0.0, -2.0, 1.5);
scene.add(bounceLight);

// --- Environment: Full Moon, Stars, Distant Roofs, Stone Wall ---
// 1. 満月とハロー
const moonGroup = new THREE.Group();
moonGroup.position.set(-2.2, 3.9, -11.5);
scene.add(moonGroup);

const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.18, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xfff8dc })
);
moonGroup.add(moonMesh);

const moonHalo = new THREE.Mesh(
  new THREE.CircleGeometry(2.6, 32),
  new THREE.MeshBasicMaterial({
    color: 0x9bb8f0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  })
);
moonHalo.position.z = -0.05;
moonGroup.add(moonHalo);

// 2. 星空
const starCount = 450;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 60;
  starPositions[i * 3 + 1] = 1.5 + Math.random() * 24;
  starPositions[i * 3 + 2] = -14 - Math.random() * 25;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xdbe6ff,
  size: 0.08,
  transparent: true,
  opacity: 0.75
});
scene.add(new THREE.Points(starGeo, starMat));

// 3. 遠くの瓦屋根のシルエット群
const roofMat = new THREE.MeshStandardMaterial({
  color: 0x0c111d,
  roughness: 0.85,
  metalness: 0.08
});
const ridgeMat = new THREE.MeshStandardMaterial({
  color: 0x161f33,
  roughness: 0.7
});

function createRoofHouse(x, y, z, width, depth, height, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // 切妻屋根（三角柱）
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: false
  });
  extrude.translate(0, 0, -depth / 2);
  const roof = new THREE.Mesh(extrude, roofMat);
  g.add(roof);

  // 棟瓦（月光が当たるエッジ）
  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.12, depth + 0.12),
    ridgeMat
  );
  ridge.position.set(0, height + 0.03, 0);
  g.add(ridge);

  // 瓦の畝（うね）を細長い棒で表現
  const tileCount = Math.floor(depth / 0.24);
  const slopeLen = Math.hypot(width / 2, height);
  const slopeAngle = Math.atan2(height, width / 2);
  const tileGeo = new THREE.CylinderGeometry(0.025, 0.025, slopeLen, 6);
  for (let i = 0; i <= tileCount; i++) {
    const tz = -depth / 2 + i * 0.24;
    const leftTile = new THREE.Mesh(tileGeo, ridgeMat);
    leftTile.position.set(-width / 4, height / 2 + 0.02, tz);
    leftTile.rotation.z = -(Math.PI / 2 - slopeAngle);
    g.add(leftTile);

    const rightTile = new THREE.Mesh(tileGeo, ridgeMat);
    rightTile.position.set(width / 4, height / 2 + 0.02, tz);
    rightTile.rotation.z = Math.PI / 2 - slopeAngle;
    g.add(rightTile);
  }

  scene.add(g);
}

createRoofHouse(-4.8, -1.6, -6.2, 4.4, 3.6, 1.35, 0.12);
createRoofHouse(-0.4, -2.0, -7.8, 5.2, 4.0, 1.65, -0.08);
createRoofHouse(4.4, -1.7, -6.5, 4.6, 3.5, 1.45, -0.18);

// 4. 猫が歩く石造りの塀（上面 y = 0.50）
const wallGroup = new THREE.Group();
scene.add(wallGroup);

const wallMat = new THREE.MeshStandardMaterial({
  color: 0x262c3a,
  map: wallTex,
  bumpMap: wallTex,
  bumpScale: 0.025,
  roughness: 0.85,
  metalness: 0.06
});

const copingMat = new THREE.MeshStandardMaterial({
  color: 0x333b4d,
  map: wallTex,
  bumpMap: wallTex,
  bumpScale: 0.018,
  roughness: 0.72,
  metalness: 0.08
});

// 塀の本体
const wallBody = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 0.62), wallMat);
wallBody.position.set(0, -0.78, 0);
wallBody.receiveShadow = true;
wallGroup.add(wallBody);

// 塀の笠木（上面 y = 0.50 に合わせる）
const wallCap = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.16, 0.74), copingMat);
wallCap.position.set(0, 0.42, 0);
wallCap.receiveShadow = true;
wallGroup.add(wallCap);

// 塀の柱アクセント
for (let x = -6; x <= 6; x += 4) {
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.58, 0.78), copingMat);
  pillar.position.set(x, -0.78, 0);
  pillar.receiveShadow = true;
  wallGroup.add(pillar);
}

// --- Procedural Black Cat (LatheGeometry, TubeGeometry, Organic Sculpting) ---
const WALL_TOP_Y = 0.5;
const catRoot = new THREE.Group();
catRoot.position.set(0.05, WALL_TOP_Y, 0.02);
// 右向き（+X方向）に歩く横向きアングル。わずかに手前を向かせて顔と両目を見せる
catRoot.rotation.y = -0.16;
scene.add(catRoot);

// 接地影（足裏と胴体直下のアンビエントオクルージョン影）
function createContactShadow(rx, rz, opacity = 0.85) {
  const mat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.003;
  return mesh;
}

const bodyGroundShadow = createContactShadow(0.68, 0.24, 0.48);
catRoot.add(bodyGroundShadow);

// 猫の胴体（曲線に沿った可変半径の有機的なプロファイル）
function createTorsoGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.04, 0),  // 腰・お尻
    new THREE.Vector3(-0.28, 0.09, 0),  // 背中アーチ
    new THREE.Vector3(0.04, 0.06, 0),   // 胴中央
    new THREE.Vector3(0.34, 0.04, 0),   // 胸郭
    new THREE.Vector3(0.54, 0.13, 0)    // 肩・首元
  ]);

  const radialSegs = 28;
  const tubularSegs = 40;
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // 猫らしいしなやかなプロファイル（お尻丸く、腰くびれ、胸が深い）
    const endCap = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const chestBoost = Math.exp(-Math.pow((t - 0.74) / 0.22, 2)) * 0.045;
    const hipBoost = Math.exp(-Math.pow((t - 0.16) / 0.18, 2)) * 0.035;
    const rx = (0.145 * Math.pow(endCap, 0.55) + chestBoost + hipBoost); // 横幅（Z方向）
    const ry = (0.175 * Math.pow(endCap, 0.52) + chestBoost * 1.2 + hipBoost); // 高さ（Y方向）

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);

      // 背中側を少し引き締め、お腹側を少し柔らかく丸める
      const yScale = sinV > 0 ? ry * 0.94 : ry * 1.06;
      const localY = sinV * yScale;
      const localZ = cosV * rx;

      const vertex = new THREE.Vector3()
        .copy(pt)
        .addScaledVector(N, localY)
        .addScaledVector(B, localZ);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(t * 3, j / radialSegs);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const bodyPivot = new THREE.Group();
bodyPivot.position.set(0, 0.54, 0);
catRoot.add(bodyPivot);

const torsoMesh = new THREE.Mesh(createTorsoGeometry(), catFurMat);
torsoMesh.castShadow = true;
torsoMesh.receiveShadow = true;
bodyPivot.add(torsoMesh);

// 肩甲骨と腰の丸み補強
const chestSphere = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 16), catFurMat);
chestSphere.scale.set(1.2, 1.05, 0.88);
chestSphere.position.set(0.36, 0.04, 0);
chestSphere.castShadow = true;
bodyPivot.add(chestSphere);

const hipSphere = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), catFurMat);
hipSphere.scale.set(1.15, 1.06, 0.9);
hipSphere.position.set(-0.44, 0.05, 0);
hipSphere.castShadow = true;
bodyPivot.add(hipSphere);

// 首・頭部グループ
const neckPivot = new THREE.Group();
neckPivot.position.set(0.49, 0.12, 0);
bodyPivot.add(neckPivot);

const neckMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.145, 0.24, 18),
  catFurMat
);
neckMesh.position.set(0.06, 0.09, 0);
neckMesh.rotation.z = -0.42;
neckMesh.castShadow = true;
neckPivot.add(neckMesh);

const headPivot = new THREE.Group();
headPivot.position.set(0.12, 0.19, 0);
// 進行方向（+X）を向きつつ、カメラ側へ少し首を傾げて顔を見せる
headPivot.rotation.y = 0.48;
headPivot.rotation.z = 0.05;
neckPivot.add(headPivot);

// 頭蓋骨（猫らしい丸みと頬のふくらみ）
const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 20), catFurMat);
cranium.scale.set(1.06, 0.95, 1.04);
cranium.castShadow = true;
headPivot.add(cranium);

// 頬（ウィスカーパッド・マズル）
const muzzleGroup = new THREE.Group();
muzzleGroup.position.set(0.125, -0.028, 0);
headPivot.add(muzzleGroup);

for (const side of [-1, 1]) {
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), catFurMat);
  cheek.scale.set(1.15, 0.85, 0.95);
  cheek.position.set(0.01, -0.008, side * 0.036);
  cheek.castShadow = true;
  muzzleGroup.add(cheek);
}

const chin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), catFurMat);
chin.scale.set(1.1, 0.65, 0.85);
chin.position.set(0.0, -0.035, 0);
muzzleGroup.add(chin);

// 鼻（逆三角形の立体）
const noseMesh = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.026, 3), noseMat);
noseMesh.rotation.z = -Math.PI / 2;
noseMesh.rotation.x = Math.PI;
noseMesh.position.set(0.064, 0.012, 0);
muzzleGroup.add(noseMesh);

// ひげ（左右3本ずつ、優雅にカーブする細線）
for (const side of [-1, 1]) {
  for (let w = 0; w < 3; w++) {
    const wy = -0.004 - w * 0.011;
    const wz = side * (0.055 + w * 0.006);
    const whiskerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.015, wy, wz * 0.7),
      new THREE.Vector3(0.03, wy - 0.005, wz * 2.2),
      new THREE.Vector3(0.01, wy - 0.022, wz * 3.8),
      new THREE.Vector3(-0.03, wy - 0.042, wz * 5.1)
    ]);
    const whiskerGeo = new THREE.TubeGeometry(whiskerCurve, 10, 0.0018, 5, false);
    const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
    muzzleGroup.add(whisker);
  }
}

// 金色の瞳（アーモンド型のまぶた縁＋発光する金色の虹彩＋縦長の猫目瞳孔）
function createCatEye(side) {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0.118, 0.026, side * 0.064);
  eyeGroup.rotation.y = side * -0.42;
  eyeGroup.rotation.z = -0.08;

  // 金色の眼球
  const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.034, 18, 16), eyeGoldMat);
  eyeball.scale.set(0.75, 1.0, 1.0);
  eyeGroup.add(eyeball);

  // 縦長のスリット瞳孔
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), pupilMat);
  pupil.scale.set(0.45, 0.96, 0.34);
  pupil.position.set(0.018, 0, 0);
  eyeGroup.add(pupil);

  // 月光のキャッチライト（瞳の中の小さな白い反射点）
  const catchlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.0055, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  catchlight.position.set(0.026, 0.011, side * -0.008);
  eyeGroup.add(catchlight);

  return eyeGroup;
}

const leftEye = createCatEye(-1);
const rightEye = createCatEye(1);
headPivot.add(leftEye, rightEye);

// 耳（ピンと立った三角形の立体耳＋内側のくぼみ＋耳先の房毛）
function createCatEar(side) {
  const earGroup = new THREE.Group();
  earGroup.position.set(-0.01, 0.125, side * 0.082);
  earGroup.rotation.x = side * 0.28;
  earGroup.rotation.z = -0.14;
  earGroup.rotation.y = side * -0.18;

  // 外耳
  const outerGeo = new THREE.ConeGeometry(0.066, 0.155, 4);
  outerGeo.rotateY(Math.PI / 4);
  outerGeo.scale(0.68, 1.0, 1.05);
  const outerEar = new THREE.Mesh(outerGeo, catFurMat);
  outerEar.position.y = 0.065;
  outerEar.castShadow = true;
  earGroup.add(outerEar);

  // 内耳
  const innerGeo = new THREE.ConeGeometry(0.044, 0.115, 4);
  innerGeo.rotateY(Math.PI / 4);
  innerGeo.scale(0.55, 1.0, 0.9);
  const innerEar = new THREE.Mesh(innerGeo, innerEarMat);
  innerEar.position.set(0.014, 0.056, 0);
  earGroup.add(innerEar);

  return earGroup;
}

const leftEar = createCatEar(-1);
const rightEar = createCatEar(1);
headPivot.add(leftEar, rightEar);

// --- Legs (Jointed Hip -> Knee -> Ankle -> Paw with Soft Toes) ---
function createLimbSegment(len, topR, botR) {
  const geo = new THREE.CylinderGeometry(topR, botR, len, 14);
  geo.translate(0, -len / 2, 0);
  const mesh = new THREE.Mesh(geo, catFurMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createPaw() {
  const pawGroup = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), catFurMat);
  base.scale.set(1.35, 0.68, 0.95);
  base.position.set(0.018, 0.022, 0);
  base.castShadow = true;
  pawGroup.add(base);

  for (let t = -1; t <= 1; t++) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), catFurMat);
    toe.scale.set(1.3, 0.72, 0.85);
    toe.position.set(0.052, 0.015, t * 0.017);
    pawGroup.add(toe);
  }
  return pawGroup;
}

function buildLeg(isFront, side) {
  const root = new THREE.Group();
  const zOffset = side * 0.095;
  const xOffset = isFront ? 0.36 : -0.44;
  const yOffset = isFront ? 0.02 : 0.05;
  root.position.set(xOffset, yOffset, zOffset);
  bodyPivot.add(root);

  const upperLen = isFront ? 0.24 : 0.26;
  const lowerLen = isFront ? 0.23 : 0.25;

  const upper = createLimbSegment(upperLen, isFront ? 0.068 : 0.088, 0.046);
  root.add(upper);

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), catFurMat);
  joint.position.y = -upperLen;
  upper.add(joint);

  const lowerPivot = new THREE.Group();
  lowerPivot.position.y = -upperLen;
  upper.add(lowerPivot);

  const lower = createLimbSegment(lowerLen, 0.044, 0.032);
  lowerPivot.add(lower);

  const pawPivot = new THREE.Group();
  pawPivot.position.y = -lowerLen;
  lowerPivot.add(pawPivot);
  pawPivot.add(createPaw());

  const shadow = createContactShadow(0.11, 0.08, 0.82);
  catRoot.add(shadow);

  return { root, upper, lowerPivot, pawPivot, shadow, isFront, side };
}

const frontRightLeg = buildLeg(true, 1);   // 手前側・前脚
const frontLeftLeg = buildLeg(true, -1);   // 奥側・前脚
const backRightLeg = buildLeg(false, 1);   // 手前側・後脚
const backLeftLeg = buildLeg(false, -1);   // 奥側・後脚

// --- Upward Tail (Multi-Segment Articulated Curve) ---
// 「上向きのしっぽ」：根元から高く上がり、先端が優雅な疑問符のようにしなる
const tailSegments = [];
const TAIL_SEG_COUNT = 12;
const TAIL_SEG_LEN = 0.072;

let parentTailNode = new THREE.Group();
parentTailNode.position.set(-0.55, 0.08, 0);
bodyPivot.add(parentTailNode);

for (let i = 0; i < TAIL_SEG_COUNT; i++) {
  const t = i / TAIL_SEG_COUNT;
  const rTop = 0.042 * (1 - t * 0.45);
  const rBot = 0.042 * (1 - ((i + 1) / TAIL_SEG_COUNT) * 0.45);

  const segPivot = new THREE.Group();
  if (i > 0) {
    segPivot.position.y = TAIL_SEG_LEN;
  }

  const geo = new THREE.CylinderGeometry(rBot, rTop, TAIL_SEG_LEN * 1.15, 12);
  geo.translate(0, TAIL_SEG_LEN / 2, 0);
  const mesh = new THREE.Mesh(geo, catFurMat);
  mesh.castShadow = true;
  segPivot.add(mesh);

  // 関節の丸み
  const cap = new THREE.Mesh(new THREE.SphereGeometry(rTop, 10, 10), catFurMat);
  segPivot.add(cap);

  parentTailNode.add(segPivot);
  tailSegments.push(segPivot);
  parentTailNode = segPivot;
}

// しっぽの先端の丸み
const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), catFurMat);
tailTip.position.y = TAIL_SEG_LEN;
parentTailNode.add(tailTip);

// --- Pose & Natural Walking Animation ---
const clock = new THREE.Clock();

function updateCatAnimation(elapsed) {
  // ゆったりと気品ある猫の歩行サイクル
  const walkSpeed = 2.55;
  const phase = elapsed * walkSpeed;

  // 1. 胴体の上下動・わずかな前後ピッチとロール
  const bob = Math.abs(Math.sin(phase)) * 0.022;
  bodyPivot.position.y = 0.515 + bob;
  bodyPivot.rotation.z = Math.sin(phase * 2) * 0.022;
  bodyPivot.rotation.x = Math.sin(phase) * 0.025;

  // 接地影の位置と濃さを連動
  bodyGroundShadow.position.x = Math.cos(phase) * 0.015;
  bodyGroundShadow.material.opacity = 0.46 - bob * 3.0;

  // 2. 頭部と耳の繊細な動き（歩行のバランス取り＋時折カメラ側へ視線を合わせる）
  headPivot.position.y = 0.19 - bob * 0.65;
  headPivot.rotation.z = 0.05 - Math.sin(phase * 2) * 0.025;
  headPivot.rotation.y = 0.46 + Math.sin(elapsed * 0.9) * 0.08;

  // 耳のピクッとした微動
  const earTwitch = Math.pow(Math.max(0, Math.sin(elapsed * 1.7)), 18) * 0.14;
  leftEar.rotation.z = -0.14 - earTwitch;
  rightEar.rotation.z = -0.14 + Math.sin(elapsed * 2.3) * 0.03;

  // まばたき（数秒に一度、金色の瞳がすっと細くなる）
  const blinkCycle = elapsed % 4.6;
  let eyeScaleY = 1.0;
  if (blinkCycle > 4.35) {
    const bt = (blinkCycle - 4.35) / 0.25;
    eyeScaleY = 1.0 - Math.sin(bt * Math.PI) * 0.92;
  }
  leftEye.scale.y = eyeScaleY;
  rightEye.scale.y = eyeScaleY;

  // 3. 四肢の猫らしい滑らかな歩行モーション（対角線歩様＋わずかな時間差）
  const legs = [
    { leg: frontRightLeg, offset: 0.0 },
    { leg: backLeftLeg, offset: 0.35 },
    { leg: frontLeftLeg, offset: Math.PI },
    { leg: backRightLeg, offset: Math.PI + 0.35 }
  ];

  const worldPos = new THREE.Vector3();

  for (const item of legs) {
    const { leg, offset } = item;
    const p = phase + offset;
    const swing = Math.sin(p); // 前後振り
    const lift = Math.max(0, Math.cos(p)); // 持ち上げ（遊脚期）

    if (leg.isFront) {
      leg.upper.rotation.z = swing * 0.46 - 0.08;
      leg.lowerPivot.rotation.z = -0.16 - lift * 0.68 - Math.max(0, -swing) * 0.18;
      leg.pawPivot.rotation.z = -(leg.upper.rotation.z + leg.lowerPivot.rotation.z) - lift * 0.25;
    } else {
      // 後脚は猫特有の「く」の字のバネを効かせる
      leg.upper.rotation.z = swing * 0.44 + 0.22;
      leg.lowerPivot.rotation.z = -0.52 - lift * 0.55 + swing * 0.15;
      leg.pawPivot.rotation.z = -(leg.upper.rotation.z + leg.lowerPivot.rotation.z) - lift * 0.2;
    }

    // 足裏のワールド座標から各足の接地影を更新
    leg.pawPivot.updateWorldMatrix(true, false);
    leg.pawPivot.getWorldPosition(worldPos);
    catRoot.worldToLocal(worldPos);

    leg.shadow.position.x = worldPos.x + 0.015;
    leg.shadow.position.z = worldPos.z;
    const heightAboveWall = Math.max(0, worldPos.y);
    const shadowScale = Math.max(0.55, 1.0 - heightAboveWall * 2.4);
    leg.shadow.scale.set(shadowScale, shadowScale, 1);
    leg.shadow.material.opacity = Math.max(0.18, 0.85 - heightAboveWall * 4.2);
  }

  // 4. 上向きのしっぽの優雅なしなりアニメーション
  // 根元から上へ立ち上がり、先端が柔らかくS字に揺れる
  const baseAngles = [
    -0.38, -0.26, -0.18, -0.1, -0.02, 0.06,
    0.14, 0.22, 0.28, 0.26, 0.18, 0.08
  ];

  for (let i = 0; i < TAIL_SEG_COUNT; i++) {
    const seg = tailSegments[i];
    const waveZ = Math.sin(elapsed * 2.1 - i * 0.32) * (0.025 + i * 0.006);
    const waveX = Math.cos(elapsed * 1.65 - i * 0.28) * (0.02 + i * 0.007);
    seg.rotation.z = baseAngles[i] + waveZ;
    seg.rotation.x = waveX;
  }

  // 5. 塀と屋根をわずかに後方へスクロールさせて「歩いている臨場感」を演出
  const scrollSpeed = 0.42;
  wallTex.offset.x = (elapsed * scrollSpeed * 0.38) % 1;
}

// --- Resize Handler ---
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}
window.addEventListener('resize', onWindowResize);

// --- Render Loop ---
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  updateCatAnimation(elapsed);
  controls.update();
  renderer.render(scene, camera);
}

animate();
