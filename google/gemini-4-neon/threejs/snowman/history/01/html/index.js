import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

// レンダラー
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

// シーン
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcce4ff);
scene.fog = new THREE.Fog(0xcce4ff, 12, 32);

// カメラ & OrbitControls
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2.8, 7.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1.9, 0);
controls.minDistance = 3;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.update();

// ライト
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8fb0d8, 1.1);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.8);
dirLight.position.set(5, 9, 6);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 25;
dirLight.shadow.camera.left = -6;
dirLight.shadow.camera.right = 6;
dirLight.shadow.camera.top = 6;
dirLight.shadow.camera.bottom = -6;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x99ccff, 0.5);
rimLight.position.set(-5, 4, -5);
scene.add(rimLight);

// マテリアル
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf7faff,
  roughness: 0.85,
  metalness: 0.0,
});
const coalMat = new THREE.MeshStandardMaterial({
  color: 0x1d1f24,
  roughness: 0.65,
});
const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xff6b1a,
  roughness: 0.6,
});
const woodMat = new THREE.MeshStandardMaterial({
  color: 0x5c3a21,
  roughness: 0.9,
});
const hatMat = new THREE.MeshStandardMaterial({
  color: 0x22252b,
  roughness: 0.75,
});
const redFabricMat = new THREE.MeshStandardMaterial({
  color: 0xd62828,
  roughness: 0.8,
});

// 雪の地面
const ground = new THREE.Mesh(new THREE.CircleGeometry(18, 64), snowMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 雪だるま本体
const snowman = new THREE.Group();
scene.add(snowman);

const addBodySphere = (radius, y) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 32), snowMat);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  snowman.add(mesh);
  return mesh;
};

const bottomRadius = 1.0;
const middleRadius = 0.72;
const headRadius = 0.52;
const middleY = 2.35;
const headY = 3.35;

addBodySphere(bottomRadius, 0.92);
addBodySphere(middleRadius, middleY);
addBodySphere(headRadius, headY);

// 目
const eyeGeo = new THREE.SphereGeometry(0.06, 16, 16);
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(eyeGeo, coalMat);
  eye.position.set(side * 0.17, headY + 0.1, 0.47);
  eye.castShadow = true;
  snowman.add(eye);
}

// 鼻（ニンジン）
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.48, 16), carrotMat);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, headY - 0.01, 0.68);
nose.castShadow = true;
snowman.add(nose);

// 口（炭を弧状に配置）
const mouthGeo = new THREE.SphereGeometry(0.032, 12, 12);
for (let i = -2; i <= 2; i++) {
  const x = i * 0.075;
  const y = headY - 0.2 + i * i * 0.014;
  const dy = y - headY;
  const z = Math.sqrt(Math.max(0, headRadius * headRadius - x * x - dy * dy));
  const dot = new THREE.Mesh(mouthGeo, coalMat);
  dot.position.set(x, y, z);
  snowman.add(dot);
}

// ボタン
const buttonGeo = new THREE.SphereGeometry(0.065, 16, 16);
for (const dy of [0.22, 0, -0.22]) {
  const z = Math.sqrt(middleRadius * middleRadius - dy * dy);
  const button = new THREE.Mesh(buttonGeo, coalMat);
  button.position.set(0, middleY + dy, z);
  button.castShadow = true;
  snowman.add(button);
}

// マフラー
const scarfGroup = new THREE.Group();
scarfGroup.position.y = 2.93;
snowman.add(scarfGroup);

const scarfRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.46, 0.1, 16, 32),
  redFabricMat
);
scarfRing.rotation.x = Math.PI / 2;
scarfRing.castShadow = true;
scarfRing.receiveShadow = true;
scarfGroup.add(scarfRing);

const scarfTail = new THREE.Mesh(
  new THREE.BoxGeometry(0.18, 0.68, 0.07),
  redFabricMat
);
scarfTail.position.set(0.24, -0.32, 0.43);
scarfTail.rotation.set(-0.18, 0.25, 0.12);
scarfTail.castShadow = true;
scarfGroup.add(scarfTail);

// シルクハット
const hatGroup = new THREE.Group();
hatGroup.position.set(0, headY + 0.44, 0);
hatGroup.rotation.set(-0.06, 0, -0.08);
snowman.add(hatGroup);

const hatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.62, 0.62, 0.06, 32),
  hatMat
);
hatBrim.castShadow = true;
hatBrim.receiveShadow = true;
hatGroup.add(hatBrim);

const hatCrown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.37, 0.62, 32),
  hatMat
);
hatCrown.position.y = 0.34;
hatCrown.castShadow = true;
hatGroup.add(hatCrown);

const hatRibbon = new THREE.Mesh(
  new THREE.CylinderGeometry(0.39, 0.382, 0.11, 32),
  redFabricMat
);
hatRibbon.position.y = 0.09;
hatGroup.add(hatRibbon);

// 腕（木の枝）
const createArm = (side) => {
  const arm = new THREE.Group();
  arm.position.set(side * 0.62, middleY + 0.14, 0);
  arm.rotation.z = side * -1.1;

  const mainBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.045, 1.05, 10),
    woodMat
  );
  mainBranch.position.y = 0.52;
  mainBranch.castShadow = true;
  arm.add(mainBranch);

  const twig1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.025, 0.34, 8),
    woodMat
  );
  twig1.position.set(side * 0.1, 0.86, 0.03);
  twig1.rotation.z = side * -0.65;
  twig1.castShadow = true;
  arm.add(twig1);

  const twig2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.022, 0.28, 8),
    woodMat
  );
  twig2.position.set(side * -0.08, 0.78, -0.04);
  twig2.rotation.z = side * 0.6;
  twig2.castShadow = true;
  arm.add(twig2);

  return arm;
};

snowman.add(createArm(-1));
snowman.add(createArm(1));

// 降る雪のパーティクル
const snowCount = 400;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);

for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 20;
  snowPositions[i * 3 + 1] = Math.random() * 12;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
  snowSpeeds[i] = 0.6 + Math.random() * 0.9;
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

const snowPoints = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.08,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })
);
scene.add(snowPoints);

// リサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// アニメーションループ
let prevTime = performance.now();

renderer.setAnimationLoop((now) => {
  const delta = Math.min((now - prevTime) / 1000, 0.1);
  prevTime = now;
  const elapsed = now * 0.001;

  const posAttr = snowGeo.attributes.position;
  for (let i = 0; i < snowCount; i++) {
    let y = posAttr.getY(i) - snowSpeeds[i] * delta;
    const x = posAttr.getX(i) + Math.sin(elapsed + i) * 0.15 * delta;
    if (y < 0) y = 12;
    posAttr.setXY(i, x, y);
  }
  posAttr.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
});
