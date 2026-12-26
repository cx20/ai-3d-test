import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// --- 基本セットアップ ---
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvas.style.display = 'block';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#efe7dc');
scene.fog = new THREE.Fog('#efe7dc', 4.6, 10.5);

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.32;
roomEnv.dispose();
pmrem.dispose();

// 正方形画面でかごと猫が大きく映る望遠寄り構図
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 30);
camera.position.set(0.32, 1.92, 2.38);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 0.25, 0.06);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.35;
controls.maxDistance = 6.0;
controls.maxPolarAngle = Math.PI * 0.47;
controls.update();

// --- 照明設計（午後の柔らかな窓辺の光） ---
const hemiLight = new THREE.HemisphereLight('#fff8ee', '#b79e85', 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff2df', 2.15);
sunLight.position.set(2.4, 3.8, 2.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.8;
sunLight.shadow.camera.far = 10.0;
const d = 1.45;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.018;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#d7e2f5', 0.55);
fillLight.position.set(-2.6, 1.6, -1.8);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('#ffe4c4', 0.42);
rimLight.position.set(-0.6, 1.8, -2.5);
scene.add(rimLight);

// --- ユーティリティ：疑似ノイズ & 三毛猫カラー ---
function hashNoise3(x, y, z) {
  return (
    Math.sin(x * 7.3 + y * 5.1 + z * 6.7) * 0.5 +
    Math.sin(x * 15.7 - y * 11.3 + z * 13.1) * 0.3 +
    Math.cos(x * 29.1 + y * 23.4 - z * 27.8) * 0.2
  );
}

// テクスチャ不使用の滑らかな接地影シェーダー
function createContactShadow(rx, rz, opacity = 0.36, power = 1.9) {
  const geo = new THREE.CircleGeometry(1, 48);
  geo.rotateX(-Math.PI / 2);
  geo.scale(rx, 1, rz);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: opacity },
      uPower: { value: power },
      uColor: { value: new THREE.Color('#2c2119') }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      uniform float uPower;
      uniform vec3 uColor;
      void main() {
        float r = length(vUv);
        float a = clamp(1.0 - r, 0.0, 1.0);
        a = pow(a, uPower) * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

// 可変半径・断面形状対応の閉じた有機的チューブ生成
function createVariableTube(curve, tubularSegs, radialSegs, radiusFn) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const capScale =
      t < 0.04 ? Math.sin((t / 0.04) * (Math.PI * 0.5)) :
      t > 0.96 ? Math.sin(((1 - t) / 0.04) * (Math.PI * 0.5)) : 1.0;

    for (let j = 0; j <= radialSegs; j++) {
      const angle = (j / radialSegs) * Math.PI * 2;
      const r = radiusFn(t, angle) * capScale;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      positions.push(
        p.x + r * (cos * N.x + sin * B.x),
        p.y + r * (cos * N.y + sin * B.y),
        p.z + r * (cos * N.z + sin * B.z)
      );
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, d, c, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// 猫空間座標に基づく三毛柄（白ベース＋茶トラぶち＋黒ぶち）
const C_WHITE = new THREE.Color('#f7f2e8');
const C_CREAM = new THREE.Color('#efe5d4');
const C_GINGER = new THREE.Color('#cf7334');
const C_GINGER_DARK = new THREE.Color('#a95220');
const C_BLACK = new THREE.Color('#27242a');
const C_CHARCOAL = new THREE.Color('#38333b');

const CALICO_PATCHES = [
  // 茶色パッチ（右肩〜背中、右耳〜額、腰の一部、しっぽ中央）
  { center: new THREE.Vector3(0.28, 0.34, -0.14), radius: 0.25, type: 'ginger' },
  { center: new THREE.Vector3(0.32, 0.35, 0.22), radius: 0.145, type: 'ginger' },
  { center: new THREE.Vector3(-0.32, 0.28, 0.14), radius: 0.20, type: 'ginger' },
  { center: new THREE.Vector3(-0.14, 0.18, 0.47), radius: 0.13, type: 'ginger' },
  // 黒パッチ（左背中〜肩、左耳〜側頭、腰奥、しっぽ付け根・先端）
  { center: new THREE.Vector3(-0.14, 0.38, -0.32), radius: 0.26, type: 'black' },
  { center: new THREE.Vector3(0.08, 0.34, 0.20), radius: 0.125, type: 'black' },
  { center: new THREE.Vector3(-0.38, 0.22, 0.34), radius: 0.14, type: 'black' },
  { center: new THREE.Vector3(0.18, 0.18, 0.46), radius: 0.13, type: 'black' }
];

function getCalicoColor(wx, wy, wz, target = new THREE.Color()) {
  const n = hashNoise3(wx * 2.2, wy * 2.2, wz * 2.2);
  const fine = hashNoise3(wx * 8.5, wy * 8.5, wz * 8.5);
  let gingerW = 0;
  let blackW = 0;

  for (const p of CALICO_PATCHES) {
    const dx = wx - p.center.x;
    const dy = wy - p.center.y;
    const dz = wz - p.center.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + n * 0.038 + fine * 0.012;
    const w = THREE.MathUtils.smoothstep(p.radius + 0.04, p.radius - 0.03, dist);
    if (p.type === 'ginger') gingerW = Math.max(gingerW, w);
    else blackW = Math.max(blackW, w);
  }

  // 顎・胸元・前足先は白を保って三毛猫らしさを強調
  const muzzleDist = Math.hypot(wx - 0.14, wy - 0.21, wz - 0.36);
  const whiteKeep = THREE.MathUtils.smoothstep(0.15, 0.08, muzzleDist);
  gingerW *= 1 - whiteKeep;
  blackW *= 1 - whiteKeep;

  target.copy(C_WHITE).lerp(C_CREAM, 0.25 + 0.25 * n);

  if (gingerW > 0.01) {
    const stripe = 0.5 + 0.5 * Math.sin(wx * 24 + wz * 18 + n * 2.2);
    const gCol = C_GINGER.clone().lerp(C_GINGER_DARK, stripe * 0.45);
    target.lerp(gCol, gingerW);
  }
  if (blackW > 0.01) {
    const bCol = C_BLACK.clone().lerp(C_CHARCOAL, 0.35 + 0.35 * fine);
    target.lerp(bCol, blackW);
  }
  return target;
}

function applyCalicoVertexColors(geo, toCatSpaceFn) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (toCatSpaceFn) toCatSpaceFn(v);
    getCalicoColor(v.x, v.y, v.z, c);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// --- 床・ラグ（周囲の立体環境） ---
const floorGroup = new THREE.Group();
scene.add(floorGroup);

const plankCount = 16;
const plankWidth = 0.62;
const plankGeo = new THREE.BoxGeometry(plankWidth - 0.008, 0.04, 10.0);
for (let i = 0; i < plankCount; i++) {
  const shade = 0.94 + ((i * 37) % 11) * 0.01;
  const plankMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8c3a5').multiplyScalar(shade),
    roughness: 0.78,
    metalness: 0.02
  });
  const plank = new THREE.Mesh(plankGeo, plankMat);
  plank.position.set((i - (plankCount - 1) / 2) * plankWidth, -0.02, 0);
  plank.receiveShadow = true;
  floorGroup.add(plank);
}

// 丸い編みラグ（コードで編んだ同心円コード）
const rugGroup = new THREE.Group();
const rugColors = ['#e6ddd0', '#ddd1c0', '#cfc0ab', '#e2d7c8'];
for (let r = 0; r < 14; r++) {
  const rad = 0.34 + r * 0.056;
  const tube = new THREE.TorusGeometry(rad, 0.015, 10, 64);
  tube.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: rugColors[r % rugColors.length],
    roughness: 0.95
  });
  const ring = new THREE.Mesh(tube, mat);
  ring.position.y = 0.008;
  ring.scale.set(1.06, 0.55, 0.98);
  ring.receiveShadow = true;
  rugGroup.add(ring);
}
scene.add(rugGroup);

// かごの床接地影
const basketFloorShadow = createContactShadow(1.02, 0.92, 0.42, 1.75);
basketFloorShadow.position.set(0.03, 0.018, 0.02);
scene.add(basketFloorShadow);

// --- 編みかご（すべて立体的に編み込み生成） ---
const basketGroup = new THREE.Group();
scene.add(basketGroup);

const BASKET_RX = 0.78;
const BASKET_RZ = 0.70;

// 手前側（+Z, angle ≈ PI/2）が少し低くなるペットかごの縁プロファイル
function rimHeightAt(angle) {
  const frontDip = Math.exp(-Math.pow(Math.sin(angle - Math.PI * 0.5), 2) * 1.0) *
    THREE.MathUtils.smoothstep(0.0, 0.85, Math.sin(angle));
  return 0.41 - frontDip * 0.135;
}

const wickerPalette = ['#c5965e', '#b9884f', '#cfa16a', '#ad7d47'];
const wickerMats = wickerPalette.map(
  (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.76, metalness: 0.03 })
);

// かごの底板（同心円状の籐）
for (let i = 0; i < 11; i++) {
  const t = (i + 1) / 11;
  const ringGeo = new THREE.TorusGeometry(0.68 * t, 0.016, 8, 48);
  ringGeo.rotateX(Math.PI / 2);
  ringGeo.scale(1.0, 0.7, BASKET_RZ / BASKET_RX);
  const ring = new THREE.Mesh(ringGeo, wickerMats[i % wickerMats.length]);
  ring.position.y = 0.028;
  ring.receiveShadow = true;
  ring.castShadow = true;
  basketGroup.add(ring);
}

// 縦芯（ステーク）36本
const stakeCount = 36;
for (let i = 0; i < stakeCount; i++) {
  const angle = (i / stakeCount) * Math.PI * 2;
  const h = rimHeightAt(angle);
  const pts = [];
  for (let s = 0; s <= 6; s++) {
    const u = s / 6;
    const flare = 0.87 + 0.14 * Math.pow(u, 0.85);
    pts.push(new THREE.Vector3(
      Math.cos(angle) * BASKET_RX * flare,
      0.025 + u * h,
      Math.sin(angle) * BASKET_RZ * flare
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 12, 0.013, 6, false);
  const mesh = new THREE.Mesh(geo, wickerMats[i % 2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  basketGroup.add(mesh);
}

// 横編み（ウィーバー）11段：縦芯の内外を交互にくぐる波打ち構造
const weaveLayers = 11;
for (let layer = 0; layer < weaveLayers; layer++) {
  const u = (layer + 0.5) / weaveLayers;
  const flare = 0.87 + 0.14 * Math.pow(u, 0.85);
  const pts = [];
  const segs = stakeCount * 3;
  for (let s = 0; s < segs; s++) {
    const angle = (s / segs) * Math.PI * 2;
    const wave = Math.sin(angle * (stakeCount * 0.5) + (layer % 2) * Math.PI) * 0.016;
    const h = rimHeightAt(angle) * u;
    pts.push(new THREE.Vector3(
      Math.cos(angle) * (BASKET_RX * flare + wave),
      0.032 + h,
      Math.sin(angle) * (BASKET_RZ * flare + wave)
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const geo = new THREE.TubeGeometry(curve, 144, 0.0185, 7, true);
  const mesh = new THREE.Mesh(geo, wickerMats[layer % wickerMats.length]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  basketGroup.add(mesh);
}

// 上縁（2本の籐をねじり合わせた縄編みリム）
for (let strand = 0; strand < 2; strand++) {
  const pts = [];
  const segs = 160;
  for (let s = 0; s < segs; s++) {
    const angle = (s / segs) * Math.PI * 2;
    const twist = angle * 28 + strand * Math.PI;
    const h = rimHeightAt(angle) + 0.035;
    const radialOff = Math.cos(twist) * 0.014;
    const vertOff = Math.sin(twist) * 0.014;
    pts.push(new THREE.Vector3(
      Math.cos(angle) * (BASKET_RX * 1.015 + radialOff),
      h + vertOff,
      Math.sin(angle) * (BASKET_RZ * 1.015 + radialOff)
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const geo = new THREE.TubeGeometry(curve, 180, 0.021, 8, true);
  const mesh = new THREE.Mesh(geo, wickerMats[strand === 0 ? 0 : 2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  basketGroup.add(mesh);
}

// 内側のふっくらクッション（猫の重みで中央がわずかに沈む）
const cushionGeo = new THREE.SphereGeometry(0.68, 56, 36);
const cPos = cushionGeo.attributes.position;
for (let i = 0; i < cPos.count; i++) {
  let x = cPos.getX(i) * 1.06;
  let y = cPos.getY(i);
  let z = cPos.getZ(i) * 0.94;
  const r = Math.hypot(x / 0.72, z / 0.64);
  if (y > 0) {
    // 縁はふっくら、中央は猫の重みで柔らかくへこむ
    const dip = Math.exp(-r * r * 2.4) * 0.055;
    const puff = Math.sin(Math.min(r, 1) * Math.PI) * 0.026;
    const wrinkle = hashNoise3(x * 4.2, 0.5, z * 4.2) * 0.006;
    y = y * 0.24 + puff - dip + wrinkle;
  } else {
    y *= 0.14;
  }
  cPos.setXYZ(i, x, y, z);
}
cushionGeo.computeVertexNormals();
const cushionMat = new THREE.MeshStandardMaterial({
  color: '#e5dac7',
  roughness: 0.92,
  metalness: 0.0
});
const cushion = new THREE.Mesh(cushionGeo, cushionMat);
cushion.position.y = 0.11;
cushion.receiveShadow = true;
cushion.castShadow = true;
basketGroup.add(cushion);

// クッションの縁パイピング
const pipePts = [];
for (let i = 0; i < 64; i++) {
  const a = (i / 64) * Math.PI * 2;
  pipePts.push(new THREE.Vector3(Math.cos(a) * 0.715, 0.125, Math.sin(a) * 0.635));
}
const pipeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipePts, true), 96, 0.014, 8, true);
const pipeMesh = new THREE.Mesh(pipeGeo, new THREE.MeshStandardMaterial({ color: '#d4c3ab', roughness: 0.9 }));
pipeMesh.receiveShadow = true;
basketGroup.add(pipeMesh);

// 猫とクッションの接地影（胴体・頭・しっぽの下）
const catBodyShadow = createContactShadow(0.56, 0.48, 0.42, 1.65);
catBodyShadow.position.set(-0.02, 0.165, -0.02);
basketGroup.add(catBodyShadow);

const catTailShadow = createContactShadow(0.42, 0.18, 0.30, 1.8);
catTailShadow.position.set(-0.05, 0.168, 0.44);
catTailShadow.rotation.y = 0.1;
basketGroup.add(catTailShadow);

// --- 三毛猫の構築 ---
const catRoot = new THREE.Group();
scene.add(catRoot);

const furMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.89,
  metalness: 0.0
});

// 1. 胴体（底面ピボットで静かな寝息に合わせて上下左右に膨らむ）
const torsoPivot = new THREE.Group();
torsoPivot.position.set(0, 0.15, 0);
catRoot.add(torsoPivot);

const spinePoints = [
  new THREE.Vector3(-0.34, 0.11, 0.16),  // 腰・お尻
  new THREE.Vector3(-0.42, 0.16, -0.14), // 左脇腹
  new THREE.Vector3(-0.05, 0.21, -0.32), // 背中中央（ふっくら）
  new THREE.Vector3(0.32, 0.17, -0.16),  // 右肩
  new THREE.Vector3(0.31, 0.13, 0.11)    // 首の付け根
];
const spineCurve = new THREE.CatmullRomCurve3(spinePoints);

const torsoGeo = createVariableTube(spineCurve, 64, 30, (t, angle) => {
  const baseProfile =
    0.155 +
    0.068 * Math.sin(t * Math.PI) +
    0.024 * Math.sin(t * Math.PI * 2 - 0.5);
  // 背中側をふっくら、クッションに接する底側をやや平らに
  const topBoost = 1.0 + 0.08 * Math.sin(angle);
  const organic = 1.0 + 0.025 * Math.sin(t * 14 + angle * 3);
  return baseProfile * topBoost * organic;
});
applyCalicoVertexColors(torsoGeo, (v) => v.add(torsoPivot.position));
const torsoMesh = new THREE.Mesh(torsoGeo, furMat);
torsoMesh.castShadow = true;
torsoMesh.receiveShadow = true;
torsoPivot.add(torsoMesh);

// 太もも・後ろ足（丸まった内側に収まる）
const thighGeo = new THREE.SphereGeometry(0.145, 24, 18);
thighGeo.scale(1.18, 0.82, 1.05);
thighGeo.translate(-0.24, 0.10, 0.08);
applyCalicoVertexColors(thighGeo, (v) => v.add(torsoPivot.position));
const thighMesh = new THREE.Mesh(thighGeo, furMat);
thighMesh.castShadow = true;
thighMesh.receiveShadow = true;
torsoPivot.add(thighMesh);

// 2. 前足（顔のそばに柔らかく添える）
function createFrontPaw(curvePts, radiusStart, radiusEnd) {
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const geo = createVariableTube(curve, 24, 16, (t) =>
    THREE.MathUtils.lerp(radiusStart, radiusEnd, t) * (1 + 0.08 * Math.sin(t * Math.PI))
  );
  applyCalicoVertexColors(geo);
  const mesh = new THREE.Mesh(geo, furMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const rightPaw = createFrontPaw(
  [
    new THREE.Vector3(0.32, 0.23, -0.02),
    new THREE.Vector3(0.33, 0.19, 0.18),
    new THREE.Vector3(0.24, 0.18, 0.34),
    new THREE.Vector3(0.11, 0.18, 0.38)
  ],
  0.068,
  0.048
);
catRoot.add(rightPaw);

const leftPaw = createFrontPaw(
  [
    new THREE.Vector3(0.14, 0.21, 0.06),
    new THREE.Vector3(0.06, 0.19, 0.21),
    new THREE.Vector3(-0.04, 0.18, 0.29)
  ],
  0.062,
  0.046
);
catRoot.add(leftPaw);

// 前足先の丸い指のふくらみ
const toeMat = new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.9 });
for (let i = -1; i <= 1; i++) {
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), toeMat);
  toe.scale.set(0.95, 0.72, 1.2);
  toe.position.set(0.095 + i * 0.018, 0.172, 0.385 + (i === 0 ? 0.012 : 0));
  toe.castShadow = true;
  toe.receiveShadow = true;
  catRoot.add(toe);
}

// 3. 頭部（顔・耳・閉じた目・鼻・ひげ）
const headGroup = new THREE.Group();
const headBasePos = new THREE.Vector3(0.21, 0.275, 0.245);
const headBaseRot = new THREE.Euler(0.20, -0.52, -0.20);
headGroup.position.copy(headBasePos);
headGroup.rotation.copy(headBaseRot);
catRoot.add(headGroup);

const headMatrix = new THREE.Matrix4().compose(
  headBasePos,
  new THREE.Quaternion().setFromEuler(headBaseRot),
  new THREE.Vector3(1, 1, 1)
);

// 頭蓋（頬がふっくらした猫らしいシルエット）
const craniumGeo = new THREE.SphereGeometry(0.155, 36, 28);
const hPos = craniumGeo.attributes.position;
for (let i = 0; i < hPos.count; i++) {
  let x = hPos.getX(i) * 1.10;
  let y = hPos.getY(i) * 0.94;
  let z = hPos.getZ(i) * 1.04;
  // 頬のふくらみと額の丸み
  if (y < 0.02 && z > -0.02) x *= 1.08;
  if (z > 0.07 && y < 0.03) z += 0.018 * Math.exp(-x * x * 40);
  hPos.setXYZ(i, x, y, z);
}
craniumGeo.computeVertexNormals();
applyCalicoVertexColors(craniumGeo, (v) => v.applyMatrix4(headMatrix));
const craniumMesh = new THREE.Mesh(craniumGeo, furMat);
craniumMesh.castShadow = true;
craniumMesh.receiveShadow = true;
headGroup.add(craniumMesh);

// マズル（左右のぷっくりしたウィスカーパッド & 顎）
const muzzleMat = new THREE.MeshStandardMaterial({ color: '#f8f3ea', roughness: 0.88 });
for (const side of [-1, 1]) {
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 14), muzzleMat);
  pad.scale.set(1.12, 0.86, 1.05);
  pad.position.set(side * 0.033, -0.036, 0.136);
  pad.castShadow = true;
  pad.receiveShadow = true;
  headGroup.add(pad);
}
const chin = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), muzzleMat);
chin.scale.set(1.15, 0.72, 0.95);
chin.position.set(0, -0.068, 0.125);
chin.receiveShadow = true;
headGroup.add(chin);

// ピンクの小さな鼻
const noseGeo = new THREE.SphereGeometry(0.019, 16, 14);
const nPos = noseGeo.attributes.position;
for (let i = 0; i < nPos.count; i++) {
  let x = nPos.getX(i);
  let y = nPos.getY(i);
  let z = nPos.getZ(i);
  // 逆三角形寄りの猫鼻形状
  x *= 1.15 + y * 14.0;
  y *= 0.82;
  z *= 0.78;
  nPos.setXYZ(i, x, y, z);
}
noseGeo.computeVertexNormals();
const noseMat = new THREE.MeshStandardMaterial({ color: '#e69b9d', roughness: 0.48, metalness: 0.02 });
const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.set(0, -0.015, 0.172);
headGroup.add(noseMesh);

// 穏やかな口元（ωライン）
const darkLineMat = new THREE.MeshStandardMaterial({ color: '#3b2e2a', roughness: 0.75 });
for (const side of [-1, 1]) {
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.036, 0.172),
    new THREE.Vector3(side * 0.016, -0.052, 0.169),
    new THREE.Vector3(side * 0.036, -0.047, 0.161)
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve, 12, 0.0028, 6, false), darkLineMat));
}

// 閉じた目（まぶたのふくらみ＋穏やかにカーブした閉じ目ライン）
for (const side of [-1, 1]) {
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), muzzleMat);
  lid.scale.set(1.25, 0.72, 0.55);
  lid.position.set(side * 0.064, 0.018, 0.138);
  lid.rotation.y = side * 0.34;
  headGroup.add(lid);

  const eyeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.034, 0.016, 0.156),
    new THREE.Vector3(side * 0.064, 0.005, 0.154),
    new THREE.Vector3(side * 0.095, 0.015, 0.136)
  ]);
  const eyeLine = new THREE.Mesh(
    new THREE.TubeGeometry(eyeCurve, 16, 0.0042, 7, false),
    darkLineMat
  );
  headGroup.add(eyeLine);
}

// 耳（外側・内側ピンク・飾り毛）
function createEar(side, outerColorHex) {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.098, 0.112, 0.012);
  earGroup.rotation.set(0.18, side * 0.24, -side * 0.48);

  const outerGeo = new THREE.ConeGeometry(0.062, 0.125, 18, 6);
  outerGeo.scale(1.0, 1.0, 0.58);
  const ep = outerGeo.attributes.position;
  for (let i = 0; i < ep.count; i++) {
    let x = ep.getX(i);
    let y = ep.getY(i);
    let z = ep.getZ(i);
    // 先端を少し丸め、後ろ側へわずかに反らせる
    const tipFactor = THREE.MathUtils.clamp((y + 0.062) / 0.125, 0, 1);
    z -= Math.pow(tipFactor, 2) * 0.014;
    if (tipFactor > 0.85) y -= (tipFactor - 0.85) * 0.06;
    ep.setXYZ(i, x, y, z);
  }
  outerGeo.computeVertexNormals();
  const outerMat = new THREE.MeshStandardMaterial({ color: outerColorHex, roughness: 0.88 });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.position.y = 0.042;
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  earGroup.add(outerMesh);

  const innerGeo = new THREE.ConeGeometry(0.041, 0.092, 14);
  innerGeo.scale(1.0, 1.0, 0.32);
  const innerMat = new THREE.MeshStandardMaterial({ color: '#e6b2b0', roughness: 0.85 });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  innerMesh.position.set(0, 0.036, 0.016);
  earGroup.add(innerMesh);

  // 耳の付け根の白い飾り毛
  for (let k = 0; k < 3; k++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.038, 6), muzzleMat);
    tuft.position.set(-side * (0.016 - k * 0.008), 0.012 + k * 0.012, 0.024);
    tuft.rotation.set(0.3, 0, side * (0.7 + k * 0.15));
    earGroup.add(tuft);
  }

  return earGroup;
}

const rightEar = createEar(-1, '#c86c31'); // 茶色側の耳
const leftEar = createEar(1, '#28252b');   // 黒色側の耳
headGroup.add(rightEar, leftEar);

// ひげ（左右6本ずつ＋眉の触毛2本ずつ）
const whiskerMat = new THREE.MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.55 });
const whiskerGroup = new THREE.Group();
headGroup.add(whiskerGroup);

for (const side of [-1, 1]) {
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const len = 0.15 + col * 0.022;
    const yOff = -0.026 - row * 0.014 - col * 0.005;
    const zOff = 0.148 - col * 0.008;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.044, yOff, zOff),
      new THREE.Vector3(side * (0.044 + len * 0.52), yOff - 0.004 + (1 - row) * 0.008, zOff + 0.012),
      new THREE.Vector3(side * (0.044 + len), yOff - 0.024 - row * 0.01, zOff - 0.012)
    ]);
    const wMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.00135, 5, false), whiskerMat);
    whiskerGroup.add(wMesh);
  }
  // 眉の上の触毛
  for (let b = 0; b < 2; b++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (0.048 + b * 0.014), 0.058, 0.132),
      new THREE.Vector3(side * (0.085 + b * 0.018), 0.086 + b * 0.008, 0.145),
      new THREE.Vector3(side * (0.125 + b * 0.016), 0.095 + b * 0.012, 0.135)
    ]);
    whiskerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0012, 5, false), whiskerMat));
  }
}

// 4. 体に沿うしっぽ（先端が静かに揺れる頂点アニメーション用データ保持）
const tailPoints = [
  new THREE.Vector3(-0.34, 0.21, 0.19),
  new THREE.Vector3(-0.40, 0.19, 0.36),
  new THREE.Vector3(-0.20, 0.18, 0.48),
  new THREE.Vector3(0.04, 0.18, 0.49),
  new THREE.Vector3(0.24, 0.19, 0.44),
  new THREE.Vector3(0.35, 0.20, 0.37)
];
const tailCurve = new THREE.CatmullRomCurve3(tailPoints);
const tailSegs = 48;
const tailRadSegs = 16;
const tailGeo = createVariableTube(tailCurve, tailSegs, tailRadSegs, (t) =>
  THREE.MathUtils.lerp(0.056, 0.041, t) * (1 + 0.07 * Math.sin(t * Math.PI))
);
applyCalicoVertexColors(tailGeo);
const tailBasePos = tailGeo.attributes.position.array.slice();
const tailMesh = new THREE.Mesh(tailGeo, furMat);
tailMesh.castShadow = true;
tailMesh.receiveShadow = true;
catRoot.add(tailMesh);

// 5. 立体的な毛並み（InstancedMesh による柔らかい毛束タフト）
const tuftGeo = new THREE.ConeGeometry(0.014, 0.042, 5);
tuftGeo.rotateX(Math.PI * 0.5);
const tuftMat = new THREE.MeshStandardMaterial({
  roughness: 0.92,
  metalness: 0.0
});

function populateFurTufts(parent, sourceGeo, count, toCatSpaceFn, scaleMult = 1.0) {
  const pos = sourceGeo.attributes.position;
  const norm = sourceGeo.attributes.normal;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const worldP = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const col = new THREE.Color();

  // 決定論的な擬似乱数（毎回美しい毛流れを再現）
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 5) {
    guard++;
    const idx = Math.floor(rand() * pos.count);
    p.fromBufferAttribute(pos, idx);
    n.fromBufferAttribute(norm, idx).normalize();
    worldP.copy(p);
    if (toCatSpaceFn) toCatSpaceFn(worldP);
    // クッションに埋まる底面には配置しない
    if (worldP.y < 0.175) continue;

    // 表面に沿って寝かせる毛流れ方向
    tangent.crossVectors(up, n);
    if (tangent.lengthSq() < 0.001) tangent.set(1, 0, 0);
    tangent.normalize().lerp(n, 0.32).normalize();

    dummy.position.copy(p).addScaledVector(n, 0.003);
    dummy.lookAt(dummy.position.clone().add(tangent));
    const s = (0.72 + rand() * 0.55) * scaleMult;
    dummy.scale.set(s, s * 0.72, s * (0.95 + rand() * 0.35));
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);

    getCalicoColor(worldP.x, worldP.y, worldP.z, col);
    col.multiplyScalar(0.95 + rand() * 0.1);
    inst.setColorAt(placed, col);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.receiveShadow = true;
  parent.add(inst);
}

populateFurTufts(torsoPivot, torsoGeo, 520, (v) => v.add(torsoPivot.position), 1.12);
populateFurTufts(headGroup, craniumGeo, 180, (v) => v.applyMatrix4(headMatrix), 0.78);
populateFurTufts(catRoot, tailGeo, 160, null, 0.92);

// --- リサイズ対応 ---
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// --- アニメーション（静かな寝息・しっぽ先の微動・耳のピクッ） ---
const clock = new THREE.Clock();
const tailStride = tailRadSegs + 1;

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // 静かな寝息（約4秒周期、吸う→吐くの自然な非対称波形）
  const breathCycle = (t / 4.1) * Math.PI * 2;
  const breath = Math.pow(0.5 - 0.5 * Math.cos(breathCycle), 1.45);

  // 胴体が底面固定でふっくら膨らむ
  torsoPivot.scale.set(
    1.0 + breath * 0.022,
    1.0 + breath * 0.052,
    1.0 + breath * 0.028
  );

  // 頭とひげが呼吸に寄り添ってごくわずかに上下
  headGroup.position.y = headBasePos.y + breath * 0.0085;
  headGroup.rotation.x = headBaseRot.x + breath * 0.022;
  headGroup.rotation.z = headBaseRot.z - breath * 0.01;
  whiskerGroup.rotation.z = Math.sin(breathCycle - 0.4) * 0.014;

  // 数秒に一度、片耳が小さくピクッと動く
  const twitchCycle = t % 6.8;
  const rightTwitch =
    twitchCycle > 2.0 && twitchCycle < 2.38
      ? Math.sin(((twitchCycle - 2.0) / 0.38) * Math.PI) * Math.sin(((twitchCycle - 2.0) / 0.19) * Math.PI)
      : 0;
  const leftTwitch =
    twitchCycle > 5.2 && twitchCycle < 5.52
      ? Math.sin(((twitchCycle - 5.2) / 0.32) * Math.PI)
      : 0;
  rightEar.rotation.z = 0.48 + rightTwitch * 0.14;
  leftEar.rotation.z = -0.48 - leftTwitch * 0.11;

  // しっぽ先のゆったりした微動
  const tailPosAttr = tailGeo.attributes.position;
  const tailArr = tailPosAttr.array;
  const sway = Math.sin(t * 1.05) * 0.018 + Math.sin(t * 0.42) * 0.01;
  const lift = Math.cos(t * 0.85) * 0.007;

  for (let i = 0; i <= tailSegs; i++) {
    const u = i / tailSegs;
    const weight = Math.pow(Math.max(0, (u - 0.45) / 0.55), 1.8);
    if (weight === 0) continue;
    for (let j = 0; j < tailStride; j++) {
      const idx = (i * tailStride + j) * 3;
      tailArr[idx] = tailBasePos[idx] + sway * weight * 0.65;
      tailArr[idx + 1] = tailBasePos[idx + 1] + lift * weight;
      tailArr[idx + 2] = tailBasePos[idx + 2] + sway * weight;
    }
  }
  tailPosAttr.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

animate();
