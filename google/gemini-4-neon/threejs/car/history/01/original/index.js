import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ============================================================================
// Renderer / Scene / Environment
// ============================================================================
const canvas = document.querySelector('canvas');
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const bgColor = new THREE.Color(0xe6ebf0);
scene.background = bgColor;
scene.fog = new THREE.Fog(bgColor, 15, 38);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.85;
pmremGenerator.dispose();

// ============================================================================
// Camera & OrbitControls (斜め前初期視点・正方形/縦長対応)
// ============================================================================
const BASE_FOV = 36;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 3.5;
controls.maxDistance = 15;
controls.maxPolarAngle = Math.PI / 2 - 0.025;
controls.target.set(0, 0.56, 0);

// 斜め前の初期視点
const initAzimuth = THREE.MathUtils.degToRad(38);
const initElevation = THREE.MathUtils.degToRad(15);
const initDistance = 7.6;
camera.position.set(
  Math.sin(initAzimuth) * Math.cos(initElevation) * initDistance,
  controls.target.y + Math.sin(initElevation) * initDistance,
  Math.cos(initAzimuth) * Math.cos(initElevation) * initDistance
);
controls.update();

function updateViewport() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;

  // 正方形では BASE_FOV、縦長画面では水平視野角を維持して見切れを防ぐ
  if (aspect < 1) {
    const baseRad = THREE.MathUtils.degToRad(BASE_FOV);
    const vFovRad = 2 * Math.atan(Math.tan(baseRad / 2) / aspect);
    camera.fov = THREE.MathUtils.radToDeg(vFovRad);
  } else {
    camera.fov = BASE_FOV;
  }

  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener('resize', updateViewport);
updateViewport();

// ============================================================================
// Lighting & Ground
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xf5f9ff, 0x9aa3ad, 0.7);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff9f0, 2.2);
keyLight.position.set(5.5, 8.5, 6.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 25;
keyLight.shadow.camera.left = -4.2;
keyLight.shadow.camera.right = 4.2;
keyLight.shadow.camera.top = 4.2;
keyLight.shadow.camera.bottom = -4.2;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xd8e8ff, 0.9);
rimLight.position.set(-6.0, 4.5, -6.5);
scene.add(rimLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(32, 64),
  new THREE.MeshStandardMaterial({
    color: 0xdce2e8,
    roughness: 0.88,
    metalness: 0.04,
  })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// テクスチャ不使用の頂点アルファによる柔らかい接地影
function createSoftShadowDisc(rx, rz, opacity) {
  const segs = 48;
  const rings = 8;
  const positions = [0, 0, 0];
  const colors = [0.02, 0.03, 0.05, opacity];
  const indices = [];

  for (let r = 1; r <= rings; r++) {
    const t = r / rings;
    const alpha = opacity * Math.pow(1 - t, 2.2);
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      positions.push(Math.cos(a) * rx * t, 0, Math.sin(a) * rz * t);
      colors.push(0.02, 0.03, 0.05, alpha);
    }
  }

  for (let s = 0; s < segs; s++) {
    indices.push(0, 1 + ((s + 1) % segs), 1 + s);
  }
  for (let r = 1; r < rings; r++) {
    const prev = 1 + (r - 1) * segs;
    const curr = 1 + r * segs;
    for (let s = 0; s < segs; s++) {
      const sn = (s + 1) % segs;
      indices.push(prev + s, prev + sn, curr + sn);
      indices.push(prev + s, curr + sn, curr + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geo.setIndex(indices);

  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    })
  );
}

// ============================================================================
// Materials
// ============================================================================
const materials = {
  paint: new THREE.MeshPhysicalMaterial({
    color: 0x103666,
    metalness: 0.65,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x0b121a,
    metalness: 0.08,
    roughness: 0.05,
    transmission: 0.55,
    transparent: true,
    opacity: 0.92,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  }),
  glossBlack: new THREE.MeshPhysicalMaterial({
    color: 0x121418,
    metalness: 0.2,
    roughness: 0.16,
    clearcoat: 0.9,
  }),
  matteBlack: new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    metalness: 0.08,
    roughness: 0.85,
  }),
  underbody: new THREE.MeshStandardMaterial({
    color: 0x15171b,
    metalness: 0.15,
    roughness: 0.9,
    side: THREE.DoubleSide,
  }),
  chrome: new THREE.MeshStandardMaterial({
    color: 0xe6ebf0,
    metalness: 0.96,
    roughness: 0.12,
  }),
  alloy: new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    metalness: 0.88,
    roughness: 0.2,
  }),
  alloyDark: new THREE.MeshStandardMaterial({
    color: 0x2b3038,
    metalness: 0.78,
    roughness: 0.3,
  }),
  tire: new THREE.MeshStandardMaterial({
    color: 0x17191d,
    metalness: 0.04,
    roughness: 0.86,
  }),
  brakeDisc: new THREE.MeshStandardMaterial({
    color: 0xaab2bc,
    metalness: 0.85,
    roughness: 0.32,
  }),
  caliper: new THREE.MeshStandardMaterial({
    color: 0xc91e24,
    metalness: 0.35,
    roughness: 0.28,
  }),
  interior: new THREE.MeshStandardMaterial({
    color: 0x23262c,
    metalness: 0.05,
    roughness: 0.82,
  }),
  headlightLED: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeaf4ff,
    emissiveIntensity: 3.2,
    roughness: 0.1,
  }),
  taillightLED: new THREE.MeshStandardMaterial({
    color: 0xff2020,
    emissive: 0xff1616,
    emissiveIntensity: 3.0,
    roughness: 0.15,
  }),
  lensClear: new THREE.MeshPhysicalMaterial({
    color: 0xeef5ff,
    metalness: 0.05,
    roughness: 0.05,
    transmission: 0.82,
    transparent: true,
    opacity: 0.55,
    ior: 1.48,
  }),
  plate: new THREE.MeshStandardMaterial({
    color: 0xf0f2f5,
    metalness: 0.05,
    roughness: 0.45,
  }),
};

// ============================================================================
// Car Dimensions & Geometry Helpers
// ============================================================================
const WHEEL_Z_FRONT = 1.37;
const WHEEL_Z_REAR = -1.37;
const WHEEL_X = 0.81;
const TIRE_RADIUS = 0.33;
const TIRE_WIDTH = 0.24;
const ARCH_RADIUS = 0.388;

const smoothstep = (e0, e1, x) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const gauss = (x, mu, sigma) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2);

// 断面リング列から閉じた滑らかなロフトメッシュを生成
function buildLoftGeometry(rings) {
  const nz = rings.length;
  const nu = rings[0].length;
  const positions = [];
  const indices = [];

  for (let iz = 0; iz < nz; iz++) {
    for (let iu = 0; iu < nu; iu++) {
      const p = rings[iz][iu];
      positions.push(p.x, p.y, p.z);
    }
  }

  for (let iz = 0; iz < nz - 1; iz++) {
    const rowA = iz * nu;
    const rowB = (iz + 1) * nu;
    for (let iu = 0; iu < nu; iu++) {
      const iun = (iu + 1) % nu;
      const a = rowA + iu;
      const b = rowA + iun;
      const c = rowB + iu;
      const d = rowB + iun;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Car Assembly
// ============================================================================
const car = new THREE.Group();
scene.add(car);

// --- 1. ロアボディ（ホイールアーチ切り欠き付きロフト曲面） ---
function createLowerBody() {
  const zMin = -2.22;
  const zMax = 2.24;
  const nz = 92;
  const nu = 44;
  const rings = [];

  for (let iz = 0; iz <= nz; iz++) {
    const tz = iz / nz;
    const z = THREE.MathUtils.lerp(zMin, zMax, tz);

    // 前後端の丸み収束係数
    const frontTaper = z > 1.72 ? Math.sqrt(Math.max(0.0004, 1 - ((z - 1.72) / (zMax - 1.72)) ** 2)) : 1;
    const rearTaper = z < -1.82 ? Math.sqrt(Math.max(0.0004, 1 - ((z + 1.82) / (zMin + 1.82)) ** 2)) : 1;
    const endCap = iz === 0 || iz === nz ? 0.001 : 1;

    // 基本車幅 + フェンダーフレア
    const flare = 0.055 * gauss(z, WHEEL_Z_FRONT, 0.36) + 0.068 * gauss(z, WHEEL_Z_REAR, 0.42);
    const baseHalfW = (0.875 + flare) * Math.min(frontTaper * 0.35 + 0.65, 1) * Math.min(rearTaper * 0.3 + 0.7, 1);
    const halfW = baseHalfW * (iz === 0 || iz === nz ? 0.001 : Math.pow(frontTaper, 0.35) * Math.pow(rearTaper, 0.32));

    // 上面高さ（ボンネット -> ベルトライン -> リアデッキ）
    let topY = 0.87;
    if (z > 0.82) {
      const k = smoothstep(0.82, 2.18, z);
      topY = THREE.MathUtils.lerp(0.86, 0.60, Math.pow(k, 1.35));
    } else if (z < -1.15) {
      const k = smoothstep(-1.15, -2.18, z);
      topY = THREE.MathUtils.lerp(0.90, 0.78, k);
    } else {
      const k = smoothstep(0.82, -1.15, z);
      topY = THREE.MathUtils.lerp(0.86, 0.90, k);
    }

    // 下面高さ（サイドシル & 前後オーバーハング切り上がり）
    let botY = 0.175;
    if (z > 1.75) botY = THREE.MathUtils.lerp(0.175, 0.25, smoothstep(1.75, 2.24, z));
    if (z < -1.72) botY = THREE.MathUtils.lerp(0.175, 0.28, smoothstep(-1.72, -2.22, z));

    const midY = (topY + botY) * 0.5;
    const halfH = (topY - botY) * 0.5 * endCap;

    // ホイールアーチ高さ（該当 Z 範囲のみ）
    let archY = -1;
    for (const wz of [WHEEL_Z_FRONT, WHEEL_Z_REAR]) {
      const dz = z - wz;
      if (Math.abs(dz) < ARCH_RADIUS) {
        archY = Math.max(archY, TIRE_RADIUS + Math.sqrt(ARCH_RADIUS * ARCH_RADIUS - dz * dz));
      }
    }

    const ring = [];
    for (let iu = 0; iu < nu; iu++) {
      const theta = (iu / nu) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);

      // スーパー楕円断面
      const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.54);
      const sy = Math.sign(s) * Math.pow(Math.abs(s), 0.58);
      const v = (sy + 1) * 0.5; // 0: 底面, 1: 上面

      // タンブルホーム（下部巻き込み＋上部絞り込み＋サイドキャラクターライン）
      const lowerTuck = 1 - 0.1 * Math.pow(1 - smoothstep(0, 0.35, v), 1.6);
      const upperTuck = 1 - 0.09 * Math.pow(smoothstep(0.65, 1, v), 1.4);
      const shoulderCrease = 0.016 * gauss(v, 0.72, 0.08) * (1 - smoothstep(1.6, 2.1, Math.abs(z)));
      let x = sx * halfW * lowerTuck * upperTuck + Math.sign(sx) * shoulderCrease * Math.abs(sx);

      // ボンネット中央のわずかなパワードームとクラウン
      const crown =
        v > 0.85
          ? 0.035 * (1 - sx * sx) * (1 - smoothstep(1.85, 2.22, Math.abs(z)))
          : 0;
      let y = midY + sy * halfH + crown * endCap;

      // ホイールアーチの切り欠き（側面外側のみ持ち上げる）
      if (archY > 0 && Math.abs(sx) > 0.62 && y < archY && endCap === 1) {
        const blend = smoothstep(0.62, 0.86, Math.abs(sx));
        y = THREE.MathUtils.lerp(y, Math.min(archY, topY - 0.045), blend);
        x *= 1 - 0.018 * blend;
      }

      ring.push(new THREE.Vector3(x, y, z));
    }
    rings.push(ring);
  }

  const mesh = new THREE.Mesh(buildLoftGeometry(rings), materials.paint);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
car.add(createLowerBody());

// --- 2. キャビン（ガラスキャノピー＋ボディ同色ルーフ＆サイドアーチ） ---
function createGreenhouse() {
  const group = new THREE.Group();
  const zMin = -1.72;
  const zMax = 0.92;
  const nz = 44;
  const nu = 36;
  const rings = [];

  function cabinProfile(z) {
    // 縦方向のルーフライン（ファストバック形状）
    let roofY;
    if (z >= 0.08) {
      const k = smoothstep(0.08, zMax, z);
      roofY = THREE.MathUtils.lerp(1.335, 0.83, Math.pow(k, 1.15));
    } else {
      const k = smoothstep(0.08, zMin, z);
      roofY = THREE.MathUtils.lerp(1.335, 0.85, Math.pow(k, 1.55));
    }
    // サイド幅の前後絞り込み
    const frontNarrow = 1 - 0.14 * smoothstep(0.15, zMax, z);
    const rearNarrow = 1 - 0.24 * smoothstep(-0.35, zMin, z);
    const baseHalfW = 0.78 * frontNarrow * rearNarrow;
    const topHalfW = 0.57 * frontNarrow * rearNarrow;
    return { roofY, baseHalfW, topHalfW };
  }

  for (let iz = 0; iz <= nz; iz++) {
    const z = THREE.MathUtils.lerp(zMin, zMax, iz / nz);
    const { roofY, baseHalfW, topHalfW } = cabinProfile(z);
    const botY = 0.78;
    const endCap = iz === 0 || iz === nz ? 0.001 : 1;

    const ring = [];
    for (let iu = 0; iu < nu; iu++) {
      const theta = (iu / nu) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);

      const v = (s + 1) * 0.5;
      const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.55);
      const w = THREE.MathUtils.lerp(baseHalfW, topHalfW, Math.pow(v, 0.9)) * endCap;
      const crown = 0.028 * (1 - sx * sx) * smoothstep(0.55, 1, v) * endCap;
      const y = THREE.MathUtils.lerp(botY, roofY, Math.pow(v, 0.82)) + crown;
      ring.push(new THREE.Vector3(sx * w, y, z));
    }
    rings.push(ring);
  }

  const glassMesh = new THREE.Mesh(buildLoftGeometry(rings), materials.glass);
  glassMesh.castShadow = true;
  group.add(glassMesh);

  // ルーフパネル（ボディ同色）
  const roofRings = [];
  const rZMin = -0.95;
  const rZMax = 0.14;
  for (let iz = 0; iz <= 20; iz++) {
    const z = THREE.MathUtils.lerp(rZMin, rZMax, iz / 20);
    const { roofY, topHalfW } = cabinProfile(z);
    const w = topHalfW * 0.96;
    const ring = [];
    for (let iu = 0; iu < 18; iu++) {
      const a = (iu / 18) * Math.PI * 2;
      const sx = Math.cos(a);
      const sy = Math.sin(a);
      const crown = 0.03 * (1 - sx * sx);
      ring.push(new THREE.Vector3(sx * w, roofY + crown + sy * 0.014, z));
    }
    roofRings.push(ring);
  }
  const roofPanel = new THREE.Mesh(buildLoftGeometry(roofRings), materials.paint);
  roofPanel.castShadow = true;
  group.add(roofPanel);

  // 左右ルーフアーチ（Aピラー〜ルーフサイド〜Cピラー）
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const z = THREE.MathUtils.lerp(-1.58, 0.85, i / 24);
      const { roofY, baseHalfW, topHalfW } = cabinProfile(z);
      const isEnd = Math.max(smoothstep(0.18, 0.85, z), smoothstep(-0.75, -1.58, z));
      const x = side * THREE.MathUtils.lerp(topHalfW * 0.99, baseHalfW * 0.94, isEnd);
      const y = roofY - 0.012;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.034, 10, false), materials.paint);
    arch.scale.set(1.0, 0.72, 1.0);
    arch.castShadow = true;
    group.add(arch);

    // 窓枠下端のクロームモール
    const trimPts = [];
    for (let i = 0; i <= 16; i++) {
      const z = THREE.MathUtils.lerp(-1.35, 0.72, i / 16);
      const { baseHalfW } = cabinProfile(z);
      trimPts.push(new THREE.Vector3(side * (baseHalfW + 0.015), 0.875 - 0.015 * smoothstep(-1.0, 0.7, z), z));
    }
    const trim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts), 24, 0.011, 8, false),
      materials.chrome
    );
    group.add(trim);

    // Bピラー（グロスブラック）
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.44, 0.075), materials.glossBlack);
    bPillar.position.set(side * 0.67, 1.08, -0.18);
    bPillar.rotation.z = side * 0.43;
    group.add(bPillar);
  }

  // シャークフィンアンテナ
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(0.08, 0.065, 0.17, 0.072);
  finShape.lineTo(0.18, 0);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.022, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 });
  finGeo.center();
  const fin = new THREE.Mesh(finGeo, materials.paint);
  fin.rotation.y = Math.PI / 2;
  fin.position.set(0, 1.29, -0.82);
  group.add(fin);

  return group;
}
car.add(createGreenhouse());

// --- 3. 簡易インテリア（ガラス越しに自然に見える内装） ---
function createInterior() {
  const group = new THREE.Group();

  // ダッシュボード & センターコンソール
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.48), materials.interior);
  dash.position.set(0, 0.80, 0.56);
  group.add(dash);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.2), materials.interior);
  consoleBox.position.set(0, 0.68, -0.05);
  group.add(consoleBox);

  // ステアリングホイール（左ハンドル配置）
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 24), materials.glossBlack);
  steer.position.set(0.36, 0.89, 0.34);
  steer.rotation.x = 0.38;
  group.add(steer);

  // フロントシート2脚
  for (const sx of [-0.36, 0.36]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.46), materials.interior);
    cushion.position.set(sx, 0.64, -0.05);
    group.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.52, 0.11), materials.interior);
    backrest.position.set(sx, 0.90, -0.28);
    backrest.rotation.x = -0.24;
    group.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.09), materials.interior);
    headrest.position.set(sx, 1.20, -0.35);
    headrest.rotation.x = -0.15;
    group.add(headrest);
  }

  // リアシート
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.36, 0.22), materials.interior);
  rearBench.position.set(0, 0.84, -0.96);
  rearBench.rotation.x = -0.28;
  group.add(rearBench);

  return group;
}
car.add(createInterior());

// --- 4. フロントディテール（ヘッドライト・グリル・リップ・ナンバー） ---
function createFrontDetails() {
  const group = new THREE.Group();

  // フロントロアグリル
  const grilleHousing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.21, 0.16), materials.glossBlack);
  grilleHousing.position.set(0, 0.35, 2.12);
  group.add(grilleHousing);

  for (let i = -1; i <= 1; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.014, 0.18), materials.matteBlack);
    slat.position.set(0, 0.35 + i * 0.055, 2.13);
    group.add(slat);
  }

  // フロントリップスポイラー
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.035, 0.32), materials.glossBlack);
  lip.position.set(0, 0.20, 2.02);
  lip.castShadow = true;
  group.add(lip);

  // 左右サイドエアインテーク & ヘッドライトユニット
  for (const side of [-1, 1]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.16), materials.glossBlack);
    intake.position.set(side * 0.69, 0.34, 2.04);
    intake.rotation.y = side * 0.32;
    group.add(intake);

    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.64, 0.59, 2.00);
    hlGroup.rotation.y = side * 0.34;
    hlGroup.rotation.x = 0.14;

    // 内部ブラックベゼル
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.105, 0.14), materials.glossBlack);
    hlGroup.add(housing);

    // プロジェクター2灯
    for (const px of [-0.07, 0.07]) {
      const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 16), materials.chrome);
      proj.rotation.x = Math.PI / 2;
      proj.position.set(px, 0.005, 0.055);
      hlGroup.add(proj);
    }

    // L字型LEDデイライト
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.018, 0.03), materials.headlightLED);
    drl.position.set(0, -0.034, 0.068);
    hlGroup.add(drl);

    const drlAccent = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.065, 0.03), materials.headlightLED);
    drlAccent.position.set(side * 0.165, 0.0, 0.068);
    hlGroup.add(drlAccent);

    // クリアレンズカバー
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.11, 0.03), materials.lensClear);
    lens.position.set(0, 0, 0.076);
    hlGroup.add(lens);

    group.add(hlGroup);
  }

  // フロントワイパー
  for (const wx of [-0.28, 0.22]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.018), materials.matteBlack);
    wiper.position.set(wx, 0.855, 0.90);
    wiper.rotation.y = 0.08;
    group.add(wiper);
  }

  // フロント無地プレート
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.015), materials.plate);
  plate.position.set(0, 0.37, 2.215);
  group.add(plate);

  return group;
}
car.add(createFrontDetails());

// --- 5. リアディテール（横一文字LEDテール・ディフューザー・マフラー） ---
function createRearDetails() {
  const group = new THREE.Group();

  // テールライトブラックハウジング
  const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.105, 0.12), materials.glossBlack);
  tailHousing.position.set(0, 0.72, -2.13);
  group.add(tailHousing);

  // 横一文字LEDテールバー
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.024, 0.04), materials.taillightLED);
  tailBar.position.set(0, 0.725, -2.185);
  group.add(tailBar);

  // 左右の立体テールユニット
  for (const side of [-1, 1]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.16), materials.taillightLED);
    corner.position.set(side * 0.64, 0.72, -2.08);
    corner.rotation.y = -side * 0.28;
    group.add(corner);
  }

  // リアディフューザー & 垂直フィン
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.34), materials.glossBlack);
  diffuser.position.set(0, 0.27, -2.03);
  group.add(diffuser);

  for (const fx of [-0.32, -0.11, 0.11, 0.32]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.24), materials.matteBlack);
    fin.position.set(fx, 0.25, -2.09);
    group.add(fin);
  }

  // 左右デュアルマフラーカッター
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.14, 24), materials.chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.54, 0.27, -2.16);
    group.add(pipe);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 20), materials.matteBlack);
    inner.rotation.x = Math.PI / 2;
    inner.position.set(side * 0.54, 0.27, -2.205);
    group.add(inner);
  }

  // リア無地プレート
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.015), materials.plate);
  plate.position.set(0, 0.51, -2.205);
  group.add(plate);

  return group;
}
car.add(createRearDetails());

// --- 6. サイドディテール（ミラー・ドアハンドル・サイドスカート・ホイールハウス） ---
function createSideDetails() {
  const group = new THREE.Group();

  // アンダーボディフロアパネル
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.05, 3.8), materials.underbody);
  floor.position.set(0, 0.19, 0);
  group.add(floor);

  for (const side of [-1, 1]) {
    // サイドスカート
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 1.98), materials.glossBlack);
    skirt.position.set(side * 0.855, 0.185, 0);
    skirt.castShadow = true;
    group.add(skirt);

    // ドアミラー
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(side * 0.83, 0.90, 0.52);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.06), materials.glossBlack);
    stalk.position.set(side * 0.04, -0.01, 0);
    stalk.rotation.z = side * 0.35;
    mirrorGroup.add(stalk);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), materials.paint);
    cap.scale.set(1.35, 0.72, 1.05);
    cap.position.set(side * 0.125, 0.02, -0.02);
    cap.castShadow = true;
    mirrorGroup.add(cap);

    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.08), materials.chrome);
    mirrorFace.position.set(side * 0.125, 0.02, -0.098);
    mirrorFace.rotation.y = Math.PI - side * 0.15;
    mirrorGroup.add(mirrorFace);

    group.add(mirrorGroup);

    // フラッシュドアハンドル（前後）
    for (const hz of [0.16, -0.68]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.14), materials.chrome);
      handle.position.set(side * 0.885, 0.79, hz);
      group.add(handle);
    }

    // ホイールハウス（インナーフェンダー）＆アーチトリム
    for (const wz of [WHEEL_Z_FRONT, WHEEL_Z_REAR]) {
      const liner = new THREE.Mesh(
        new THREE.CylinderGeometry(ARCH_RADIUS - 0.008, ARCH_RADIUS - 0.008, 0.34, 28, 1, true, 0, Math.PI),
        materials.underbody
      );
      liner.rotation.z = Math.PI / 2;
      liner.rotation.y = Math.PI / 2;
      liner.position.set(side * 0.76, TIRE_RADIUS, wz);
      group.add(liner);

      const archMold = new THREE.Mesh(
        new THREE.TorusGeometry(ARCH_RADIUS + 0.004, 0.017, 10, 32, Math.PI),
        materials.glossBlack
      );
      archMold.rotation.y = Math.PI / 2;
      archMold.position.set(side * 0.905, TIRE_RADIUS, wz);
      group.add(archMold);
    }
  }

  return group;
}
car.add(createSideDetails());

// --- 7. ホイール・タイヤ・ブレーキ（4輪すべて y = 0 に正確接地） ---
function createWheel(side, isFront) {
  const wheel = new THREE.Group();
  const halfW = TIRE_WIDTH / 2;
  const rimR = 0.23;

  // LatheGeometry で丸みと縦溝のあるタイヤ断面を生成
  const tirePts = [
    new THREE.Vector2(rimR, -halfW * 0.86),
    new THREE.Vector2(rimR + 0.03, -halfW * 0.98),
    new THREE.Vector2(TIRE_RADIUS - 0.022, -halfW),
    new THREE.Vector2(TIRE_RADIUS - 0.004, -halfW * 0.82),
    new THREE.Vector2(TIRE_RADIUS, -halfW * 0.52),
    new THREE.Vector2(TIRE_RADIUS - 0.007, -halfW * 0.44),
    new THREE.Vector2(TIRE_RADIUS, -halfW * 0.36),
    new THREE.Vector2(TIRE_RADIUS, -halfW * 0.08),
    new THREE.Vector2(TIRE_RADIUS - 0.007, 0),
    new THREE.Vector2(TIRE_RADIUS, halfW * 0.08),
    new THREE.Vector2(TIRE_RADIUS, halfW * 0.36),
    new THREE.Vector2(TIRE_RADIUS - 0.007, halfW * 0.44),
    new THREE.Vector2(TIRE_RADIUS, halfW * 0.52),
    new THREE.Vector2(TIRE_RADIUS - 0.004, halfW * 0.82),
    new THREE.Vector2(TIRE_RADIUS - 0.022, halfW),
    new THREE.Vector2(rimR + 0.03, halfW * 0.98),
    new THREE.Vector2(rimR, halfW * 0.86),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 48);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, materials.tire);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // アルミリムバレル
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR, rimR, TIRE_WIDTH * 0.82, 36, 1, true),
    materials.alloyDark
  );
  barrel.rotation.z = Math.PI / 2;
  wheel.add(barrel);

  // アウターリムフランジ
  const outerLip = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.005, 0.012, 12, 36), materials.alloy);
  outerLip.rotation.y = Math.PI / 2;
  outerLip.position.x = side * (halfW * 0.8);
  wheel.add(outerLip);

  // センターハブ & ラグナット5本
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.05, 24), materials.alloyDark);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = side * (halfW * 0.55);
  wheel.add(hub);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.055, 20), materials.chrome);
  cap.rotation.z = Math.PI / 2;
  cap.position.x = side * (halfW * 0.58);
  wheel.add(cap);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 8), materials.chrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(side * (halfW * 0.65), Math.cos(a) * 0.038, Math.sin(a) * 0.038);
    wheel.add(lug);

    // Y字ツイン5スポーク（コンケーブ形状）
    for (const sgn of [-1, 1]) {
      const spokeA = a + sgn * 0.16;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.185, 0.019), materials.alloy);
      spoke.position.set(
        side * (halfW * 0.66),
        Math.cos(spokeA) * 0.132,
        Math.sin(spokeA) * 0.132
      );
      spoke.rotation.x = -spokeA + sgn * 0.12;
      spoke.rotation.z = -side * 0.14;
      wheel.add(spoke);
    }
  }

  // ブレーキディスクローター
  const discR = isFront ? 0.175 : 0.155;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR, 0.022, 32), materials.brakeDisc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = side * 0.02;
  wheel.add(disc);

  // ブレーキキャリパー
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.065), materials.caliper);
  caliper.position.set(side * 0.03, 0.03, isFront ? -discR * 0.72 : discR * 0.72);
  wheel.add(caliper);

  return wheel;
}

const wheelConfigs = [
  { x: WHEEL_X, z: WHEEL_Z_FRONT, side: 1, isFront: true },
  { x: -WHEEL_X, z: WHEEL_Z_FRONT, side: -1, isFront: true },
  { x: WHEEL_X, z: WHEEL_Z_REAR, side: 1, isFront: false },
  { x: -WHEEL_X, z: WHEEL_Z_REAR, side: -1, isFront: false },
];

for (const cfg of wheelConfigs) {
  const wheel = createWheel(cfg.side, cfg.isFront);
  wheel.position.set(cfg.x, TIRE_RADIUS, cfg.z);
  car.add(wheel);

  // 各タイヤ接地点の接地影
  const tireShadow = createSoftShadowDisc(0.26, 0.42, 0.55);
  tireShadow.position.set(cfg.x, 0.003, cfg.z);
  car.add(tireShadow);
}

// 車体直下のアンビエントオクルージョン接地影
const bodyShadow = createSoftShadowDisc(1.22, 2.52, 0.46);
bodyShadow.position.set(0, 0.002, 0);
car.add(bodyShadow);

// ============================================================================
// Animation Loop
// ============================================================================
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
