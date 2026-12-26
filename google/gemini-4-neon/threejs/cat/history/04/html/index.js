import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b1a);
scene.fog = new THREE.FogExp2(0x0b152c, 0.042);

// 正方形の初期画面で黒猫が大きく映える構図
const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0.46, 0.82, 3.15);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.06, 0.56, 0.0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.6;
controls.maxDistance = 9.0;
controls.maxPolarAngle = Math.PI * 0.56;
controls.update();

// ------------------------------------------------------------
// ユーティリティ（プロシージャル形状）
// ------------------------------------------------------------
function createTaperedSegment(rBottom, rTop, length, radialSegs = 14) {
  const pts = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * length;
    let r = THREE.MathUtils.lerp(rBottom, rTop, t);
    const bulge = Math.sin(t * Math.PI) * 0.008;
    r += bulge;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

function createTorsoGeometry() {
  const lengthSegs = 36;
  const radialSegs = 24;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const t = i / lengthSegs; // 0: 尻 -> 1: 胸前
    const x = THREE.MathUtils.lerp(-0.46, 0.37, t);

    // 猫らしいしなやかな背中のラインと引き締まった腹
    const endCap = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const haunch = Math.exp(-Math.pow((t - 0.17) / 0.16, 2)) * 0.045;
    const waist = -Math.exp(-Math.pow((t - 0.44) / 0.16, 2)) * 0.032;
    const ribcage = Math.exp(-Math.pow((t - 0.72) / 0.2, 2)) * 0.052;

    const rY = Math.max(0.004, (0.145 * endCap + haunch + waist + ribcage) * 1.05);
    const rZ = Math.max(0.004, (0.125 * endCap + haunch * 0.8 + waist * 0.7 + ribcage * 0.75));
    const centerY =
      0.56 +
      Math.sin(t * Math.PI) * 0.025 +
      Math.exp(-Math.pow((t - 0.18) / 0.18, 2)) * 0.02 -
      Math.exp(-Math.pow((t - 0.85) / 0.18, 2)) * 0.012;

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // 背中側をややシャープに、腹側を自然に丸める
      const spinePinch = sinA > 0 ? 1.0 - 0.12 * Math.pow(sinA, 3) : 1.0;
      const y = centerY + sinA * rY;
      const z = cosA * rZ * spinePinch;
      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = a + radialSegs + 1;
      indices.push(a, b, a + 1);
      indices.push(b, b + 1, a + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createFurTuft(length, width, curve = 0.015) {
  const geo = new THREE.ConeGeometry(width, length, 5, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y + length * 0.5) / length;
    pos.setX(i, pos.getX(i) - curve * t * t);
    pos.setZ(i, pos.getZ(i) * 0.55);
  }
  geo.translate(0, length * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------
// ライティング（月光・光の当たる輪郭・環境光）
// ------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0x304a7d, 0x1a1518, 0.72);
scene.add(hemiLight);

// 主光源：満月からの冷たい銀青色の月光（影を落とす）
const moonLight = new THREE.DirectionalLight(0xd6e6ff, 2.7);
moonLight.position.set(-5.2, 6.8, -5.8);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1.0;
moonLight.shadow.camera.far = 22.0;
moonLight.shadow.camera.left = -2.2;
moonLight.shadow.camera.right = 2.2;
moonLight.shadow.camera.top = 2.2;
moonLight.shadow.camera.bottom = -1.8;
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.018;
scene.add(moonLight);

// リムライト：黒猫の毛並みと輪郭を際立たせる逆光
const rimLight = new THREE.DirectionalLight(0x9ec8ff, 3.6);
rimLight.position.set(-2.4, 3.4, -6.2);
scene.add(rimLight);

// 前面補助光：黒猫の顔立ち・ひげ・筋肉が潰れないための柔らかな夜気光
const fillLight = new THREE.DirectionalLight(0x5677b0, 0.95);
fillLight.position.set(2.4, 1.8, 4.5);
scene.add(fillLight);

// 遠景の窓明かりからのわずかな暖色反射
const warmBounce = new THREE.PointLight(0xffa952, 0.6, 12, 1.6);
warmBounce.position.set(2.2, -0.9, -2.5);
scene.add(warmBounce);

// ------------------------------------------------------------
// 夜空・満月・星・薄雲
// ------------------------------------------------------------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uTopColor: { value: new THREE.Color(0x040814) },
    uMidColor: { value: new THREE.Color(0x0c1833) },
    uHorizonColor: { value: new THREE.Color(0x1b2f57) },
  },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uTopColor;
    uniform vec3 uMidColor;
    uniform vec3 uHorizonColor;
    varying vec3 vDir;
    void main() {
      float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.42, 0.68, h));
      col = mix(col, uTopColor, smoothstep(0.65, 0.95, h));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(55, 32, 24), skyMat));

// 満月（頂点カラーで月の海を表現）
const moonGroup = new THREE.Group();
moonGroup.position.set(-4.85, 2.55, -15.5);
scene.add(moonGroup);

const moonGeo = new THREE.SphereGeometry(1.62, 48, 36);
const mPos = moonGeo.attributes.position;
const mColors = new Float32Array(mPos.count * 3);
const cBright = new THREE.Color(0xfffbe8);
const cMare = new THREE.Color(0xd2dceb);
const tmpCol = new THREE.Color();

for (let i = 0; i < mPos.count; i++) {
  const x = mPos.getX(i);
  const y = mPos.getY(i);
  const z = mPos.getZ(i);
  const n1 = Math.sin(x * 1.9 + y * 1.3) * Math.cos(z * 1.6 - x * 0.8);
  const n2 = Math.sin(x * 4.2 - y * 3.1 + z * 2.5) * 0.35;
  const mareMask = THREE.MathUtils.smoothstep(n1 + n2, 0.12, 0.78);
  tmpCol.copy(cBright).lerp(cMare, mareMask * 0.72);
  mColors[i * 3] = tmpCol.r;
  mColors[i * 3 + 1] = tmpCol.g;
  mColors[i * 3 + 2] = tmpCol.b;
}
moonGeo.setAttribute('color', new THREE.BufferAttribute(mColors, 3));

const moonMesh = new THREE.Mesh(
  moonGeo,
  new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })
);
moonGroup.add(moonMesh);

// 満月の光暈（ハロー）
const haloMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uColor: { value: new THREE.Color(0x8db9ff) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      float d = length(vUv - 0.5) * 2.0;
      float glow = pow(max(0.0, 1.0 - d), 2.8) * 0.58 + pow(max(0.0, 1.0 - d), 6.0) * 0.42;
      gl_FragColor = vec4(uColor, glow);
    }
  `,
});
const moonHalo = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), haloMat);
moonHalo.position.z = -0.2;
moonGroup.add(moonHalo);

// 星空
const starCount = 260;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = (Math.random() - 0.5) * Math.PI * 1.4;
  const phi = Math.random() * Math.PI * 0.42 + 0.06;
  const r = 42 + Math.random() * 8;
  starPositions[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
  starPositions[i * 3 + 1] = Math.sin(phi) * r + 1.0;
  starPositions[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xdce8ff,
  size: 0.14,
  transparent: true,
  opacity: 0.85,
  fog: false,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// ------------------------------------------------------------
// 塀（笠木・石積み・壁体）— 歩行と完全同期してスクロール
// ------------------------------------------------------------
const wallGroup = new THREE.Group();
scene.add(wallGroup);

const copingMat = new THREE.MeshStandardMaterial({
  color: 0x3b4459,
  roughness: 0.82,
  metalness: 0.08,
});
const copingAltMat = new THREE.MeshStandardMaterial({
  color: 0x323b4e,
  roughness: 0.86,
  metalness: 0.06,
});
const wallBodyMat = new THREE.MeshStandardMaterial({
  color: 0x252c3b,
  roughness: 0.92,
  metalness: 0.04,
});
const mortarMat = new THREE.MeshStandardMaterial({
  color: 0x171c27,
  roughness: 0.95,
});

// 連続する下地本体
const wallBase = new THREE.Mesh(new THREE.BoxGeometry(44, 2.6, 0.44), wallBodyMat);
wallBase.position.set(0, -1.39, 0);
wallBase.receiveShadow = true;
wallGroup.add(wallBase);

// スクロールする笠木・装飾パネル群
const WALL_SPAN = 32;
const SLAB_COUNT = 32;
const SLAB_LEN = WALL_SPAN / SLAB_COUNT;
const wallSlabs = [];

const copingTopGeo = new THREE.BoxGeometry(SLAB_LEN - 0.025, 0.085, 0.54);
const copingBevelGeo = new THREE.BoxGeometry(SLAB_LEN - 0.04, 0.03, 0.48);
const pilasterGeo = new THREE.BoxGeometry(0.11, 2.4, 0.48);
const stoneCourseGeo = new THREE.BoxGeometry(SLAB_LEN - 0.03, 0.16, 0.465);

for (let i = 0; i < SLAB_COUNT; i++) {
  const unit = new THREE.Group();
  const x = -WALL_SPAN / 2 + (i + 0.5) * SLAB_LEN;
  unit.position.x = x;

  const mat = i % 2 === 0 ? copingMat : copingAltMat;
  const slab = new THREE.Mesh(copingTopGeo, mat);
  slab.position.y = -0.0425 + ((i * 7) % 3 - 1) * 0.0018;
  slab.receiveShadow = true;
  slab.castShadow = true;
  unit.add(slab);

  const subCap = new THREE.Mesh(copingBevelGeo, mortarMat);
  subCap.position.y = -0.098;
  subCap.receiveShadow = true;
  unit.add(subCap);

  const course = new THREE.Mesh(stoneCourseGeo, i % 3 === 0 ? copingAltMat : wallBodyMat);
  course.position.y = -0.22;
  course.receiveShadow = true;
  unit.add(course);

  if (i % 4 === 0) {
    const pilaster = new THREE.Mesh(pilasterGeo, copingAltMat);
    pilaster.position.y = -1.32;
    pilaster.receiveShadow = true;
    unit.add(pilaster);
  }

  wallGroup.add(unit);
  wallSlabs.push(unit);
}

// ------------------------------------------------------------
// 背景の屋根並み（瓦屋根・棟・鬼瓦・ほのかな窓明かり）
// ------------------------------------------------------------
const roofsGroup = new THREE.Group();
scene.add(roofsGroup);

const roofTileMat = new THREE.MeshStandardMaterial({
  color: 0x1a2235,
  roughness: 0.72,
  metalness: 0.15,
});
const roofRidgeMat = new THREE.MeshStandardMaterial({
  color: 0x26314a,
  roughness: 0.65,
  metalness: 0.2,
});
const houseWallMat = new THREE.MeshStandardMaterial({
  color: 0x121826,
  roughness: 0.9,
});
const windowGlowMat = new THREE.MeshBasicMaterial({
  color: 0xffc06b,
});

function createRoofHouse(width, depth, roofHeight, hasWindow) {
  const g = new THREE.Group();

  // 建物本体
  const bodyH = 2.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, bodyH, depth * 0.86), houseWallMat);
  body.position.y = -bodyH * 0.5;
  g.add(body);

  // 切妻屋根の左右スロープ
  const slopeLen = Math.hypot(depth * 0.56, roofHeight);
  const slopeAngle = Math.atan2(roofHeight, depth * 0.56);
  const slopeGeo = new THREE.BoxGeometry(width, 0.09, slopeLen);

  const frontSlope = new THREE.Mesh(slopeGeo, roofTileMat);
  frontSlope.position.set(0, roofHeight * 0.5, depth * 0.26);
  frontSlope.rotation.x = slopeAngle;
  g.add(frontSlope);

  const backSlope = new THREE.Mesh(slopeGeo, roofTileMat);
  backSlope.position.set(0, roofHeight * 0.5, -depth * 0.26);
  backSlope.rotation.x = -slopeAngle;
  g.add(backSlope);

  // 瓦のうねり（立体リブ）
  const ribCount = Math.max(6, Math.floor(width * 2.6));
  const ribGeo = new THREE.CylinderGeometry(0.032, 0.032, slopeLen, 6);
  for (let i = 0; i < ribCount; i++) {
    const rx = THREE.MathUtils.lerp(-width * 0.47, width * 0.47, i / (ribCount - 1));
    const rib = new THREE.Mesh(ribGeo, roofRidgeMat);
    rib.position.set(rx, roofHeight * 0.5 + 0.04, depth * 0.26);
    rib.rotation.x = slopeAngle - Math.PI * 0.5;
    g.add(rib);
  }

  // 棟（むね）と鬼瓦
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.16, 0.16), roofRidgeMat);
  ridge.position.y = roofHeight + 0.06;
  g.add(ridge);

  const oniGeo = new THREE.BoxGeometry(0.12, 0.26, 0.22);
  const oniL = new THREE.Mesh(oniGeo, roofRidgeMat);
  oniL.position.set(-width * 0.5 - 0.05, roofHeight + 0.12, 0);
  const oniR = oniL.clone();
  oniR.position.x = width * 0.5 + 0.05;
  g.add(oniL, oniR);

  // 妻側の三角壁
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-depth * 0.43, 0);
  gableShape.lineTo(depth * 0.43, 0);
  gableShape.lineTo(0, roofHeight);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: width * 0.88,
    bevelEnabled: false,
  });
  gableGeo.center();
  gableGeo.rotateY(Math.PI * 0.5);
  const gable = new THREE.Mesh(gableGeo, houseWallMat);
  gable.position.y = roofHeight * 0.5;
  g.add(gable);

  if (hasWindow) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.46), windowGlowMat);
    win.position.set(width * 0.12, -0.58, depth * 0.435);
    g.add(win);
  }

  return g;
}

const ROOF_SPAN = 44;
const roofItems = [];
const roofConfigs = [
  { x: -18, y: -0.95, z: -4.6, w: 3.6, d: 2.8, h: 1.05, win: false, rotY: 0.05 },
  { x: -12.8, y: -0.75, z: -5.4, w: 4.4, d: 3.2, h: 1.25, win: true, rotY: -0.06 },
  { x: -7.2, y: -1.05, z: -4.2, w: 3.8, d: 2.6, h: 0.98, win: false, rotY: 0.04 },
  { x: -2.2, y: -0.9, z: -5.8, w: 4.6, d: 3.3, h: 1.22, win: true, rotY: -0.04 },
  { x: 3.0, y: -1.02, z: -4.5, w: 3.9, d: 2.8, h: 1.08, win: false, rotY: 0.07 },
  { x: 8.5, y: -0.82, z: -5.3, w: 4.3, d: 3.1, h: 1.2, win: true, rotY: -0.05 },
  { x: 14.0, y: -1.0, z: -4.4, w: 3.7, d: 2.7, h: 1.0, win: false, rotY: 0.03 },
  { x: 19.2, y: -0.88, z: -5.6, w: 4.2, d: 3.0, h: 1.15, win: false, rotY: -0.03 },
  // 遠景レイヤー
  { x: -15.5, y: -0.45, z: -9.8, w: 5.2, d: 3.6, h: 1.45, win: false, rotY: 0.02 },
  { x: -6.0, y: -0.55, z: -10.5, w: 5.6, d: 3.8, h: 1.5, win: false, rotY: -0.03 },
  { x: 4.8, y: -0.48, z: -9.6, w: 5.0, d: 3.5, h: 1.4, win: true, rotY: 0.04 },
  { x: 14.8, y: -0.52, z: -10.2, w: 5.4, d: 3.7, h: 1.48, win: false, rotY: -0.02 },
];

for (const cfg of roofConfigs) {
  const house = createRoofHouse(cfg.w, cfg.d, cfg.h, cfg.win);
  house.position.set(cfg.x, cfg.y, cfg.z);
  house.rotation.y = cfg.rotY;
  roofsGroup.add(house);
  roofItems.push({ mesh: house, parallax: cfg.z < -8 ? 0.08 : 0.16 });
}

// ------------------------------------------------------------
// 黒猫（体形・耳・金色の目・鼻・ひげ・毛並み・上向きのしっぽ）
// ------------------------------------------------------------
const catRoot = new THREE.Group();
scene.add(catRoot);

// 月光の輪郭が美しく光るビロード調の黒毛マテリアル
const furMat = new THREE.MeshPhysicalMaterial({
  color: 0x0b0e16,
  roughness: 0.78,
  metalness: 0.04,
  sheen: 1.0,
  sheenRoughness: 0.36,
  sheenColor: new THREE.Color(0x9bc4ff),
});

const furHighlightMat = new THREE.MeshPhysicalMaterial({
  color: 0x121724,
  roughness: 0.72,
  metalness: 0.05,
  sheen: 1.0,
  sheenRoughness: 0.3,
  sheenColor: new THREE.Color(0xb8d7ff),
});

const innerEarMat = new THREE.MeshStandardMaterial({
  color: 0x261d26,
  roughness: 0.88,
});

const noseMat = new THREE.MeshPhysicalMaterial({
  color: 0x221b22,
  roughness: 0.24,
  clearcoat: 0.85,
  clearcoatRoughness: 0.2,
});

const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0xdbe8ff,
  emissive: 0x48608a,
  emissiveIntensity: 0.35,
  roughness: 0.35,
});

const bodyGroup = new THREE.Group();
catRoot.add(bodyGroup);

// 胴体（しなやかな猫の曲線）
const torsoMesh = new THREE.Mesh(createTorsoGeometry(), furMat);
torsoMesh.castShadow = true;
torsoMesh.receiveShadow = true;
bodyGroup.add(torsoMesh);

// 肩甲骨・胸のふくらみ・腰の筋肉
const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 16), furHighlightMat);
chestRuff.scale.set(0.95, 1.08, 0.88);
chestRuff.position.set(0.28, 0.54, 0);
chestRuff.castShadow = true;
bodyGroup.add(chestRuff);

const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), furMat);
shoulderL.scale.set(1.15, 1.25, 0.72);
shoulderL.position.set(0.23, 0.57, -0.075);
shoulderL.castShadow = true;
const shoulderR = shoulderL.clone();
shoulderR.position.z = 0.075;
bodyGroup.add(shoulderL, shoulderR);

const haunchL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), furMat);
haunchL.scale.set(1.18, 1.22, 0.78);
haunchL.position.set(-0.33, 0.56, -0.08);
haunchL.castShadow = true;
const haunchR = haunchL.clone();
haunchR.position.z = 0.08;
bodyGroup.add(haunchL, haunchR);

// 背筋と胸の毛並み房（輪郭に月光が引っかかる演出）
const backTuftGeo = createFurTuft(0.055, 0.015, 0.024);
for (let i = 0; i < 16; i++) {
  const t = i / 15;
  const x = THREE.MathUtils.lerp(-0.4, 0.3, t);
  const y = 0.695 + Math.sin(t * Math.PI) * 0.032;
  const tuft = new THREE.Mesh(backTuftGeo, furHighlightMat);
  tuft.position.set(x, y, (i % 2 === 0 ? 1 : -1) * 0.012);
  tuft.rotation.z = 0.95 + Math.sin(i * 1.7) * 0.12;
  bodyGroup.add(tuft);
}

const chestTuftGeo = createFurTuft(0.06, 0.017, 0.015);
for (let i = 0; i < 7; i++) {
  const a = (i - 3) * 0.22;
  const tuft = new THREE.Mesh(chestTuftGeo, furHighlightMat);
  tuft.position.set(0.36, 0.51 - Math.abs(a) * 0.04, Math.sin(a) * 0.09);
  tuft.rotation.z = -2.25;
  tuft.rotation.y = -a * 0.5;
  bodyGroup.add(tuft);
}

// ------------------------------------------------------------
// 首・頭・耳・金色の目・鼻・ひげ
// ------------------------------------------------------------
const neckGroup = new THREE.Group();
neckGroup.position.set(0.31, 0.62, 0);
bodyGroup.add(neckGroup);

const neckMesh = new THREE.Mesh(createTaperedSegment(0.095, 0.078, 0.24, 16), furMat);
neckMesh.position.set(0.075, 0.085, 0);
neckMesh.rotation.z = -0.68;
neckMesh.castShadow = true;
neckGroup.add(neckMesh);

const headGroup = new THREE.Group();
headGroup.position.set(0.165, 0.175, 0);
neckGroup.add(headGroup);

// 頭蓋骨
const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 20), furMat);
cranium.scale.set(1.06, 0.93, 1.0);
cranium.castShadow = true;
cranium.receiveShadow = true;
headGroup.add(cranium);

// 頬のふくらみと頬毛
const cheekGeo = new THREE.SphereGeometry(0.078, 16, 14);
const cheekL = new THREE.Mesh(cheekGeo, furHighlightMat);
cheekL.scale.set(0.92, 0.82, 0.88);
cheekL.position.set(0.04, -0.032, -0.078);
const cheekR = cheekL.clone();
cheekR.position.z = 0.078;
headGroup.add(cheekL, cheekR);

const cheekTuftGeo = createFurTuft(0.052, 0.015, 0.016);
for (const side of [-1, 1]) {
  for (let i = 0; i < 3; i++) {
    const ct = new THREE.Mesh(cheekTuftGeo, furHighlightMat);
    ct.position.set(0.01 - i * 0.018, -0.04 - i * 0.012, side * 0.125);
    ct.rotation.x = side * (Math.PI * 0.52);
    ct.rotation.z = 0.55;
    headGroup.add(ct);
  }
}

// 鼻筋・マズル・あご
const muzzleBridge = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), furMat);
muzzleBridge.scale.set(1.22, 0.78, 0.82);
muzzleBridge.position.set(0.105, -0.015, 0);
muzzleBridge.rotation.z = -0.25;
headGroup.add(muzzleBridge);

const whiskerPadGeo = new THREE.SphereGeometry(0.038, 14, 12);
const padL = new THREE.Mesh(whiskerPadGeo, furHighlightMat);
padL.scale.set(1.05, 0.85, 0.9);
padL.position.set(0.138, -0.04, -0.03);
const padR = padL.clone();
padR.position.z = 0.03;
headGroup.add(padL, padR);

const chin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), furMat);
chin.scale.set(1.0, 0.72, 0.85);
chin.position.set(0.118, -0.072, 0);
headGroup.add(chin);

// 鼻（小さな逆三角形の立体）
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.026, 4), noseMat);
nose.position.set(0.172, -0.018, 0);
nose.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.58);
nose.scale.set(1.1, 0.9, 1.35);
headGroup.add(nose);

// 耳（左右独立してピクッと動く）
function createEar(side) {
  const earGroup = new THREE.Group();
  earGroup.position.set(-0.02, 0.098, side * 0.088);
  earGroup.rotation.set(side * 0.22, side * 0.28, -0.08);

  const outerGeo = new THREE.ConeGeometry(0.062, 0.165, 10, 3);
  outerGeo.scale(0.62, 1.0, 1.0);
  outerGeo.translate(0, 0.072, 0);
  const outer = new THREE.Mesh(outerGeo, furMat);
  outer.castShadow = true;
  earGroup.add(outer);

  const innerGeo = new THREE.ConeGeometry(0.042, 0.125, 8);
  innerGeo.scale(0.4, 1.0, 0.88);
  innerGeo.translate(0.018, 0.065, 0);
  const inner = new THREE.Mesh(innerGeo, innerEarMat);
  earGroup.add(inner);

  // 耳の中の飾り毛
  const earFur = new THREE.Mesh(createFurTuft(0.045, 0.01, 0.01), furHighlightMat);
  earFur.position.set(0.022, 0.028, -side * 0.014);
  earFur.rotation.x = side * 0.45;
  earFur.rotation.z = -0.35;
  earGroup.add(earFur);

  return earGroup;
}

const earL = createEar(-1);
const earR = createEar(1);
headGroup.add(earL, earR);

// 金色の目（アーモンド形のまぶた・輝く虹彩・縦長瞳孔・キャッチライト）
const irisOuterMat = new THREE.MeshStandardMaterial({
  color: 0xb86400,
  emissive: 0x7c3b00,
  emissiveIntensity: 0.65,
  roughness: 0.2,
});
const irisGoldMat = new THREE.MeshStandardMaterial({
  color: 0xffc627,
  emissive: 0xf09c00,
  emissiveIntensity: 1.05,
  roughness: 0.15,
});
const irisInnerMat = new THREE.MeshStandardMaterial({
  color: 0xffe875,
  emissive: 0xffcc33,
  emissiveIntensity: 0.9,
  roughness: 0.15,
});
const pupilMat = new THREE.MeshBasicMaterial({ color: 0x040406 });
const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const corneaMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.16,
  roughness: 0.04,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
});

const eyelids = [];

function createGoldenEye(side) {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0.108, 0.024, side * 0.064);
  eyeGroup.rotation.y = side * 0.44;
  eyeGroup.rotation.z = -0.06;

  // 外輪郭の暗めアンバー
  const outer = new THREE.Mesh(new THREE.SphereGeometry(0.032, 18, 14), irisOuterMat);
  outer.scale.set(0.58, 0.92, 1.05);
  eyeGroup.add(outer);

  // メインの金色虹彩
  const gold = new THREE.Mesh(new THREE.SphereGeometry(0.029, 18, 14), irisGoldMat);
  gold.scale.set(0.58, 0.88, 0.98);
  gold.position.x = 0.0025;
  eyeGroup.add(gold);

  // 瞳孔周囲の明るい黄金リング
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 12), irisInnerMat);
  inner.scale.set(0.58, 0.82, 0.82);
  inner.position.x = 0.0045;
  eyeGroup.add(inner);

  // 猫らしい縦長のスリット瞳孔
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), pupilMat);
  pupil.scale.set(0.45, 1.28, 0.34);
  pupil.position.x = 0.0125;
  eyeGroup.add(pupil);

  // 角膜のツヤと月光のキャッチライト
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0335, 16, 14), corneaMat);
  cornea.scale.set(0.62, 0.94, 1.06);
  eyeGroup.add(cornea);

  const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), catchlightMat);
  catchlight.position.set(0.019, 0.011, -side * 0.009);
  eyeGroup.add(catchlight);

  // 上下のまぶた（まばたき用）
  const upperLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    furMat
  );
  upperLid.scale.set(0.66, 0.96, 1.1);
  upperLid.rotation.z = 0.55;
  eyeGroup.add(upperLid);

  const lowerLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.0355, 16, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
    furMat
  );
  lowerLid.scale.set(0.66, 0.96, 1.1);
  lowerLid.rotation.z = -0.3;
  eyeGroup.add(lowerLid);

  eyelids.push({ upper: upperLid, lower: lowerLid });
  return eyeGroup;
}

headGroup.add(createGoldenEye(-1), createGoldenEye(1));

// ひげ（口元左右4本ずつ + 眉ひげ左右2本ずつ）
function addWhisker(start, mid, end, radius = 0.0014) {
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const geo = new THREE.TubeGeometry(curve, 10, radius, 4, false);
  headGroup.add(new THREE.Mesh(geo, whiskerMat));
}

for (const side of [-1, 1]) {
  for (let i = 0; i < 4; i++) {
    const spreadY = (i - 1.5) * 0.011;
    const len = 0.17 + (i === 1 || i === 2 ? 0.04 : 0);
    addWhisker(
      new THREE.Vector3(0.145, -0.038 + spreadY * 0.6, side * 0.042),
      new THREE.Vector3(0.135 - i * 0.008, -0.042 + spreadY * 1.4, side * (0.042 + len * 0.52)),
      new THREE.Vector3(0.1 - i * 0.015, -0.068 + spreadY * 2.1, side * (0.042 + len))
    );
  }
  // 眉ひげ
  for (let i = 0; i < 2; i++) {
    addWhisker(
      new THREE.Vector3(0.105, 0.065 + i * 0.01, side * 0.048),
      new THREE.Vector3(0.13, 0.105 + i * 0.015, side * 0.08),
      new THREE.Vector3(0.135, 0.135 + i * 0.018, side * 0.115),
      0.0012
    );
  }
}

// ------------------------------------------------------------
// 上向きのしっぽ（11節の滑らかな階層構造でしなやかに揺れる）
// ------------------------------------------------------------
const tailBase = new THREE.Group();
tailBase.position.set(-0.44, 0.61, 0);
bodyGroup.add(tailBase);

const tailSegments = [];
const TAIL_COUNT = 11;
let parentTail = tailBase;

for (let i = 0; i < TAIL_COUNT; i++) {
  const t = i / (TAIL_COUNT - 1);
  const segLen = 0.072;
  const r0 = THREE.MathUtils.lerp(0.043, 0.025, t);
  const r1 = THREE.MathUtils.lerp(0.04, 0.021, t);

  const pivot = new THREE.Group();
  if (i > 0) pivot.position.y = segLen * 0.92;

  const segMesh = new THREE.Mesh(createTaperedSegment(r0, r1, segLen * 1.15, 12), furMat);
  segMesh.position.y = segLen * 0.5;
  segMesh.castShadow = true;
  pivot.add(segMesh);

  if (i % 2 === 1 && i < TAIL_COUNT - 1) {
    const tuft = new THREE.Mesh(createFurTuft(0.042, 0.012, 0.012), furHighlightMat);
    tuft.position.set(-r0 * 0.75, segLen * 0.5, 0);
    tuft.rotation.z = 0.65;
    pivot.add(tuft);
  }

  if (i === TAIL_COUNT - 1) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), furHighlightMat);
    tip.position.y = segLen * 0.98;
    pivot.add(tip);
  }

  parentTail.add(pivot);
  tailSegments.push(pivot);
  parentTail = pivot;
}

// ------------------------------------------------------------
// 4本の脚（解析的2ボーンIK + 肉球/つま先 + 接地影）
// ------------------------------------------------------------
const UP_VEC = new THREE.Vector3(0, 1, 0);
const tmpMid = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

function alignLimb(mesh, p1, p2) {
  tmpMid.addVectors(p1, p2).multiplyScalar(0.5);
  tmpDir.subVectors(p2, p1).normalize();
  mesh.position.copy(tmpMid);
  mesh.quaternion.setFromUnitVectors(UP_VEC, tmpDir);
}

function solve2BoneIK(hx, hy, tx, ty, L1, L2, bendSign) {
  const dx = tx - hx;
  const dy = ty - hy;
  const dist = THREE.MathUtils.clamp(
    Math.hypot(dx, dy),
    Math.abs(L1 - L2) + 0.002,
    L1 + L2 - 0.002
  );
  const cosA = THREE.MathUtils.clamp(
    (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
    -1,
    1
  );
  const angle = Math.atan2(dy, dx) + bendSign * Math.acos(cosA);
  return {
    x: hx + Math.cos(angle) * L1,
    y: hy + Math.sin(angle) * L1,
  };
}

function createPaw() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), furMat);
  base.scale.set(1.38, 0.62, 0.96);
  base.position.set(0.018, 0.022, 0);
  base.castShadow = true;
  g.add(base);

  const toeGeo = new THREE.SphereGeometry(0.013, 8, 8);
  for (let i = -1.5; i <= 1.5; i += 1) {
    const toe = new THREE.Mesh(toeGeo, furHighlightMat);
    toe.scale.set(1.3, 0.75, 0.85);
    toe.position.set(0.052 - Math.abs(i) * 0.005, 0.012, i * 0.013);
    g.add(toe);
  }
  return g;
}

// 接地影（各前足・後足の真下に柔らかく濃淡変化する接触影）
function createContactShadow() {
  const g = new THREE.Group();
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 20),
    new THREE.MeshBasicMaterial({
      color: 0x03050a,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  inner.rotation.x = -Math.PI * 0.5;
  inner.scale.set(1.35, 0.92, 1);

  const outer = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 20),
    new THREE.MeshBasicMaterial({
      color: 0x040710,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  outer.rotation.x = -Math.PI * 0.5;
  outer.position.y = -0.0005;
  outer.scale.set(1.45, 0.95, 1);

  g.add(inner, outer);
  g.position.y = 0.003;
  catRoot.add(g);
  return { group: g, innerMat: inner.material, outerMat: outer.material };
}

// 胴体直下の柔らかなアンビエント接地影
const bellyShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 24),
  new THREE.MeshBasicMaterial({
    color: 0x040712,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  })
);
bellyShadow.rotation.x = -Math.PI * 0.5;
bellyShadow.scale.set(1.45, 0.42, 1);
bellyShadow.position.set(-0.04, 0.002, 0);
catRoot.add(bellyShadow);

const legs = [];
// 猫の4拍子側対歩（BL -> FL -> BR -> FR）
const legSpecs = [
  { name: 'FR', isFront: true, z: 0.095, hipX: 0.25, hipY: 0.53, phase: 0.72 },
  { name: 'FL', isFront: true, z: -0.095, hipX: 0.25, hipY: 0.53, phase: 0.22 },
  { name: 'BR', isFront: false, z: 0.1, hipX: -0.34, hipY: 0.545, phase: 0.5 },
  { name: 'BL', isFront: false, z: -0.1, hipX: -0.34, hipY: 0.545, phase: 0.0 },
];

for (const spec of legSpecs) {
  const L1 = spec.isFront ? 0.275 : 0.255;
  const L2 = spec.isFront ? 0.28 : 0.245;
  const L3 = spec.isFront ? 0 : 0.17;

  const upper = new THREE.Mesh(
    createTaperedSegment(spec.isFront ? 0.036 : 0.042, spec.isFront ? 0.056 : 0.068, L1 + 0.03, 12),
    furMat
  );
  upper.castShadow = true;

  const lower = new THREE.Mesh(
    createTaperedSegment(0.025, spec.isFront ? 0.038 : 0.042, L2 + 0.03, 12),
    furMat
  );
  lower.castShadow = true;

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), furMat);
  catRoot.add(upper, lower, joint);

  let meta = null;
  let hockJoint = null;
  if (!spec.isFront) {
    meta = new THREE.Mesh(createTaperedSegment(0.022, 0.028, L3 + 0.02, 10), furMat);
    meta.castShadow = true;
    hockJoint = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 10), furMat);
    catRoot.add(meta, hockJoint);
  }

  const paw = createPaw();
  catRoot.add(paw);

  legs.push({
    ...spec,
    L1,
    L2,
    L3,
    upper,
    lower,
    joint,
    meta,
    hockJoint,
    paw,
    shadow: createContactShadow(),
    pHip: new THREE.Vector3(),
    pJoint: new THREE.Vector3(),
    pAnkle: new THREE.Vector3(),
    pPaw: new THREE.Vector3(),
  });
}

// ------------------------------------------------------------
// アニメーションループ
// ------------------------------------------------------------
const STRIDE = 0.34;
const WALK_FREQ = 0.72; // 1秒あたりの歩調サイクル
const STANCE_RATIO = 0.66;
// 接地中の足の後退速度と塀のスクロール速度を完全一致させる
const WALK_SPEED = (STRIDE / STANCE_RATIO) * WALK_FREQ;

const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const cycle = (elapsed * WALK_FREQ) % 1.0;
  const tau = elapsed * WALK_FREQ * Math.PI * 2;

  // 塀の笠木と遠景の屋根を歩行速度に合わせてスクロール
  const dxWall = WALK_SPEED * dt;
  for (const slab of wallSlabs) {
    slab.position.x -= dxWall;
    if (slab.position.x < -WALL_SPAN * 0.5) slab.position.x += WALL_SPAN;
  }
  for (const item of roofItems) {
    item.mesh.position.x -= dxWall * item.parallax;
    if (item.mesh.position.x < -ROOF_SPAN * 0.5) item.mesh.position.x += ROOF_SPAN;
  }

  // 猫らしいしなやかな体幹の上下・左右の揺れ
  const bobY = Math.sin(tau * 2 - 0.5) * 0.014;
  const swayZ = Math.sin(tau) * 0.014;
  const pitchZ = Math.sin(tau * 2 + 0.6) * 0.016;
  const rollX = Math.cos(tau) * 0.022;

  bodyGroup.position.set(0, bobY, swayZ);
  bodyGroup.rotation.set(rollX, 0, pitchZ);

  // 頭は視線を安定させつつ、わずかにこちらへ金色の目を向ける
  neckGroup.rotation.z = -pitchZ * 0.6 + Math.sin(tau * 2) * 0.015;
  headGroup.rotation.y = 0.42 + Math.sin(elapsed * 0.58) * 0.12;
  headGroup.rotation.z = -pitchZ * 0.4 + Math.sin(elapsed * 0.9) * 0.035;
  headGroup.rotation.x = -rollX * 0.5 + Math.sin(elapsed * 0.45) * 0.03;

  // 耳の微細なピクつき
  const twitch = Math.pow(Math.max(0, Math.sin(elapsed * 1.9 + Math.sin(elapsed * 0.7))), 16);
  earR.rotation.z = -0.08 - twitch * 0.24;
  earL.rotation.z = -0.08 + Math.sin(elapsed * 1.1) * 0.03;

  // 自然なまばたき（約4.2秒に1回）
  const blinkPhase = (elapsed % 4.2) / 4.2;
  const blink =
    blinkPhase > 0.93 ? Math.sin(((blinkPhase - 0.93) / 0.07) * Math.PI) : 0;
  for (const lid of eyelids) {
    lid.upper.rotation.z = 0.55 - blink * 0.72;
    lid.lower.rotation.z = -0.3 + blink * 0.35;
  }

  // 上向きのしっぽの優雅なS字スウェイ
  const tailCurvature = [-0.36, -0.18, 0.02, 0.1, 0.12, 0.08, 0.0, -0.08, -0.16, -0.22, -0.2];
  for (let i = 0; i < tailSegments.length; i++) {
    const seg = tailSegments[i];
    const wave = Math.sin(elapsed * 2.1 - i * 0.42);
    const waveX = Math.cos(elapsed * 1.5 - i * 0.35);
    seg.rotation.z = tailCurvature[i] + waveX * (0.015 + i * 0.004);
    seg.rotation.x = wave * (0.028 + i * 0.007);
  }

  // 4脚のIK歩行と接地影の更新
  for (const leg of legs) {
    const p = (cycle + leg.phase) % 1.0;
    let footX;
    let footY;
    let pawPitch = 0;

    if (p < STANCE_RATIO) {
      // 接地期：塀の笠木と完全同期して後ろへ送る
      const s = p / STANCE_RATIO;
      footX = leg.hipX + THREE.MathUtils.lerp(STRIDE * 0.5, -STRIDE * 0.5, s);
      footY = 0;
      pawPitch = s > 0.85 ? -((s - 0.85) / 0.15) * 0.22 : 0;
    } else {
      // 遊脚期：優雅に持ち上げて前へ運ぶ
      const s = (p - STANCE_RATIO) / (1 - STANCE_RATIO);
      const smooth = 0.5 - 0.5 * Math.cos(s * Math.PI);
      footX = leg.hipX + THREE.MathUtils.lerp(-STRIDE * 0.5, STRIDE * 0.5, smooth);
      footY = Math.sin(s * Math.PI) * 0.088;
      pawPitch = Math.sin(s * Math.PI) * -0.45;
    }

    const hipX = leg.hipX + (leg.isFront ? 0.01 : -0.01);
    const hipY = leg.hipY + bobY + (leg.isFront ? -pitchZ * 0.18 : pitchZ * 0.18);
    const z = leg.z + swayZ * 0.5;

    leg.pHip.set(hipX, hipY, z);

    if (leg.isFront) {
      const wristX = footX;
      const wristY = footY + 0.036;
      const elbow = solve2BoneIK(hipX, hipY, wristX, wristY, leg.L1, leg.L2, -1);

      leg.pJoint.set(elbow.x, elbow.y, z);
      leg.pAnkle.set(wristX, wristY, z);

      alignLimb(leg.upper, leg.pHip, leg.pJoint);
      alignLimb(leg.lower, leg.pJoint, leg.pAnkle);
      leg.joint.position.copy(leg.pJoint);
    } else {
      const hockX = footX - 0.058 - footY * 0.15;
      const hockY = footY + leg.L3;
      const knee = solve2BoneIK(hipX, hipY, hockX, hockY, leg.L1, leg.L2, 1);

      leg.pJoint.set(knee.x, knee.y, z);
      leg.pAnkle.set(hockX, hockY, z);
      leg.pPaw.set(footX, footY + 0.025, z);

      alignLimb(leg.upper, leg.pHip, leg.pJoint);
      alignLimb(leg.lower, leg.pJoint, leg.pAnkle);
      alignLimb(leg.meta, leg.pAnkle, leg.pPaw);
      leg.joint.position.copy(leg.pJoint);
      leg.hockJoint.position.copy(leg.pAnkle);
    }

    leg.paw.position.set(footX, footY, z);
    leg.paw.rotation.z = pawPitch;

    // 接地影：足が塀に触れているほど濃く引き締まる
    const groundFactor = THREE.MathUtils.clamp(1.0 - footY / 0.095, 0.15, 1.0);
    leg.shadow.group.position.set(footX + 0.015, 0.003, z);
    const scale = THREE.MathUtils.lerp(1.22, 0.94, groundFactor);
    leg.shadow.group.scale.set(scale, 1, scale);
    leg.shadow.innerMat.opacity = 0.62 * groundFactor;
    leg.shadow.outerMat.opacity = 0.28 * groundFactor;
  }

  bellyShadow.position.z = swayZ * 0.6;
  starMat.opacity = 0.78 + Math.sin(elapsed * 1.4) * 0.12;

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
