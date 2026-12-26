import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f6f9);

// 1. カメラ（正面から耳とひげの先まで大きく収まるよう調整）
const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0.08, 6.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.05, 0);

// 2. ライティング（多面体のファセット陰影がはっきり見えるように設定）
const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(3.2, 4.5, 5.5);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xfff1cc, 0.5);
fillLight.position.set(-4.0, -2.5, 3.0);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.45);
rimLight.position.set(0, 3.5, -5.0);
scene.add(rimLight);

// 3. マテリアル（flatShading: true で大きな三角形の面と陰影を表現）
const matFaceYellow = new THREE.MeshStandardMaterial({
  color: 0xffcc33,
  roughness: 0.48,
  metalness: 0.04,
  flatShading: true,
});

const matEarInner = new THREE.MeshStandardMaterial({
  color: 0xf490a6,
  roughness: 0.55,
  metalness: 0.02,
  flatShading: true,
});

const matStripeBrown = new THREE.MeshStandardMaterial({
  color: 0x9a5d1c,
  roughness: 0.5,
  metalness: 0.04,
  flatShading: true,
});

const matBlack = new THREE.MeshStandardMaterial({
  color: 0x221b18,
  roughness: 0.38,
  metalness: 0.08,
  flatShading: true,
});

const matNosePink = new THREE.MeshStandardMaterial({
  color: 0xe66a88,
  roughness: 0.42,
  metalness: 0.05,
  flatShading: true,
});

const catGroup = new THREE.Group();
scene.add(catGroup);

// 顔のベース輪郭の数学関数（パーツを表面に沿って埋まらないよう配置する基準）
const HEAD_RX = 1.15;
const HEAD_RY = 0.98;
const HEAD_RZ = 0.88;

function getHeadZ(x, y) {
  const nx = x / HEAD_RX;
  const ny = y / HEAD_RY;
  const d2 = nx * nx + ny * ny;
  if (d2 >= 0.98) return 0;
  return HEAD_RZ * Math.sqrt(Math.max(0, 1 - d2));
}

function getHeadNormal(x, y, z) {
  return new THREE.Vector3(
    x / (HEAD_RX * HEAD_RX),
    y / (HEAD_RY * HEAD_RY),
    z / (HEAD_RZ * HEAD_RZ)
  ).normalize();
}

// 4. 黄色い丸顔（大きな三角形の面が見える低分割正二十面体ベース）
const headGeo = new THREE.IcosahedronGeometry(1, 2);
// 頬が少しふっくらした猫らしい丸顔に頂点を変形
const posAttr = headGeo.attributes.position;
const vTemp = new THREE.Vector3();
for (let i = 0; i < posAttr.count; i++) {
  vTemp.fromBufferAttribute(posAttr, i);
  const cheekBoost = vTemp.y < 0 ? 1 + 0.05 * Math.abs(vTemp.y) : 1;
  vTemp.x *= HEAD_RX * cheekBoost;
  vTemp.y *= HEAD_RY;
  vTemp.z *= HEAD_RZ;
  posAttr.setXYZ(i, vTemp.x, vTemp.y, vTemp.z);
}
// 面ごとに法線を計算して大きな三角形のファセットを際立たせる
const flatHeadGeo = headGeo.toNonIndexed();
flatHeadGeo.computeVertexNormals();
const headMesh = new THREE.Mesh(flatHeadGeo, matFaceYellow);
catGroup.add(headMesh);

// 5. 三角の耳（左右）
function createEar(side) {
  const earGroup = new THREE.Group();

  // 外側の黄色い三角錐（3面/4面ローポリ）
  const outerGeo = new THREE.ConeGeometry(0.44, 0.78, 4, 1);
  outerGeo.scale(1.0, 1.0, 0.56);
  const flatOuter = outerGeo.toNonIndexed();
  flatOuter.computeVertexNormals();
  const outerEar = new THREE.Mesh(flatOuter, matFaceYellow);
  earGroup.add(outerEar);

  // 内側のピンクの三角錐（前面に少し浮かせて配置）
  const innerGeo = new THREE.ConeGeometry(0.26, 0.48, 3, 1);
  innerGeo.scale(1.05, 1.0, 0.35);
  innerGeo.rotateY(Math.PI); // 平らな面が正面を向くように回転
  const flatInner = innerGeo.toNonIndexed();
  flatInner.computeVertexNormals();
  const innerEar = new THREE.Mesh(flatInner, matEarInner);
  innerEar.position.set(0, -0.04, 0.14);
  innerEar.rotation.x = -0.14;
  earGroup.add(innerEar);

  earGroup.position.set(side * 0.72, 0.94, -0.04);
  earGroup.rotation.z = -side * 0.46;
  earGroup.rotation.y = side * 0.12;
  earGroup.rotation.x = 0.08;
  return earGroup;
}

catGroup.add(createEar(-1));
catGroup.add(createEar(1));

// 6. 額の縞（トラ猫風の3本の縦縞を球面に合わせて立体配置）
const stripeConfigs = [
  { x: 0, y: 0.75, w: 0.11, h: 0.34, rotZ: 0 },
  { x: -0.25, y: 0.72, w: 0.095, h: 0.28, rotZ: 0.14 },
  { x: 0.25, y: 0.72, w: 0.095, h: 0.28, rotZ: -0.14 },
];

stripeConfigs.forEach(({ x, y, w, h, rotZ }) => {
  const stripeGeo = new THREE.BoxGeometry(w, h, 0.08, 1, 2, 1);
  const flatStripe = stripeGeo.toNonIndexed();
  flatStripe.computeVertexNormals();
  const stripe = new THREE.Mesh(flatStripe, matStripeBrown);

  const z = getHeadZ(x, y);
  const normal = getHeadNormal(x, y, z);
  stripe.position.set(x, y, z).addScaledVector(normal, 0.025);
  stripe.lookAt(stripe.position.clone().add(normal));
  stripe.rotateZ(rotZ);
  catGroup.add(stripe);
});

// 7. 黒い目（左右のアーモンド〜縦長多面体）
function createEye(side) {
  const eyeGeo = new THREE.IcosahedronGeometry(0.145, 1);
  eyeGeo.scale(0.84, 1.32, 0.58);
  const flatEye = eyeGeo.toNonIndexed();
  flatEye.computeVertexNormals();
  const eye = new THREE.Mesh(flatEye, matBlack);

  const x = side * 0.43;
  const y = 0.11;
  const z = getHeadZ(x, y);
  const normal = getHeadNormal(x, y, z);

  eye.position.set(x, y, z).addScaledVector(normal, 0.045);
  eye.lookAt(eye.position.clone().add(normal));
  return eye;
}

catGroup.add(createEye(-1));
catGroup.add(createEye(1));

// 8. 小さな鼻（逆三角形のローポリ立体）
const noseGeo = new THREE.ConeGeometry(0.115, 0.13, 3, 1);
noseGeo.rotateX(Math.PI); // 頂点を下向きに
noseGeo.rotateY(Math.PI); // 正面を平らな面に
noseGeo.scale(1.18, 0.85, 0.65);
const flatNose = noseGeo.toNonIndexed();
flatNose.computeVertexNormals();
const nose = new THREE.Mesh(flatNose, matNosePink);

const noseX = 0;
const noseY = -0.13;
const noseZ = getHeadZ(noseX, noseY);
const noseNormal = getHeadNormal(noseX, noseY, noseZ);
nose.position.set(noseX, noseY, noseZ).addScaledVector(noseNormal, 0.045);
nose.lookAt(nose.position.clone().add(noseNormal));
catGroup.add(nose);

// 9. ω形の口（鼻下から左右に丸くカーブする多角形チューブ）
function createMouthHalf(side) {
  const points = [
    new THREE.Vector3(0, -0.18, 0),
    new THREE.Vector3(0, -0.28, 0),
    new THREE.Vector3(side * 0.06, -0.37, 0),
    new THREE.Vector3(side * 0.17, -0.39, 0),
    new THREE.Vector3(side * 0.26, -0.31, 0),
  ];

  // 各制御点を顔の曲面より少し手前にマッピングして埋没を防ぐ
  const surfacePoints = points.map((p) => {
    const z = getHeadZ(p.x, p.y);
    const n = getHeadNormal(p.x, p.y, z);
    return new THREE.Vector3(p.x, p.y, z).addScaledVector(n, 0.036);
  });

  const curve = new THREE.CatmullRomCurve3(surfacePoints);
  const tubeGeo = new THREE.TubeGeometry(curve, 10, 0.028, 5, false);
  const flatTube = tubeGeo.toNonIndexed();
  flatTube.computeVertexNormals();
  return new THREE.Mesh(flatTube, matBlack);
}

catGroup.add(createMouthHalf(-1));
catGroup.add(createMouthHalf(1));

// 10. 左右のひげ（顔の輪郭から外へ大きく張り出す4本のローポリ三角柱）
const whiskerSpecs = [
  { side: -1, y: -0.12, angleZ: -0.11, length: 0.72 },
  { side: -1, y: -0.27, angleZ: 0.13, length: 0.68 },
  { side: 1, y: -0.12, angleZ: 0.11, length: 0.72 },
  { side: 1, y: -0.27, angleZ: -0.13, length: 0.68 },
];

whiskerSpecs.forEach(({ side, y, angleZ, length }) => {
  const whiskerGeo = new THREE.CylinderGeometry(0.014, 0.028, length, 4, 1);
  // 根元を原点にし、+X（または-X）方向に伸びるように回転
  whiskerGeo.translate(0, length / 2, 0);
  whiskerGeo.rotateZ(-side * (Math.PI / 2));

  const flatWhisker = whiskerGeo.toNonIndexed();
  flatWhisker.computeVertexNormals();
  const whisker = new THREE.Mesh(flatWhisker, matBlack);

  const startX = side * 0.84;
  const startZ = getHeadZ(startX, y) + 0.03;
  whisker.position.set(startX, y, startZ);
  whisker.rotation.z = angleZ;
  whisker.rotation.y = -side * 0.18;
  catGroup.add(whisker);
});

// 11. ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// 12. アニメーションループ
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
