import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

// シーン
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf7f1e8);

// カメラ
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(2.2, 1.8, 3.0);

// レンダラー
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

// カメラ操作
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.75, 0);
controls.minDistance = 1.5;
controls.maxDistance = 8;
controls.maxPolarAngle = Math.PI / 2 - 0.03;

// ライティング
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd8c3a5, 1.1);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(3, 5, 4);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 15;
dirLight.shadow.camera.left = -2.5;
dirLight.shadow.camera.right = 2.5;
dirLight.shadow.camera.top = 2.5;
dirLight.shadow.camera.bottom = -2.5;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0xffe6cc, 0.5);
rimLight.position.set(-3, 2, -3);
scene.add(rimLight);

// 床
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(3.5, 48),
  new THREE.MeshStandardMaterial({ color: 0xeae0d2, roughness: 0.9 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// マテリアル
const furMainMat = new THREE.MeshStandardMaterial({ color: 0xe89b54, roughness: 0.85 });
const furWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.85 });
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xb86b2b, roughness: 0.85 });
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf4a6b8, roughness: 0.6 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e1e24, roughness: 0.1, metalness: 0.1 });
const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const collarMat = new THREE.MeshStandardMaterial({ color: 0xd94848, roughness: 0.5 });
const bellMat = new THREE.MeshStandardMaterial({ color: 0xf5c842, roughness: 0.25, metalness: 0.8 });
const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x4a403a, roughness: 0.6 });

// 猫のルートグループ
const catGroup = new THREE.Group();
scene.add(catGroup);

// 体
const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), furMainMat);
body.scale.set(0.95, 1.15, 1.05);
body.position.set(0, 0.52, -0.05);
catGroup.add(body);

// 胸・お腹の白い毛
const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 20), furWhiteMat);
chest.scale.set(0.85, 1.05, 0.7);
chest.position.set(0, 0.55, 0.24);
catGroup.add(chest);

// 後ろ足（太もも＋足先）
for (const side of [-1, 1]) {
  const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), furMainMat);
  haunch.scale.set(0.85, 1.05, 1.15);
  haunch.position.set(side * 0.31, 0.26, -0.08);
  catGroup.add(haunch);

  const backPaw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), furWhiteMat);
  backPaw.scale.set(0.9, 0.7, 1.25);
  backPaw.position.set(side * 0.3, 0.08, 0.19);
  catGroup.add(backPaw);
}

// 前足（脚＋手）
for (const side of [-1, 1]) {
  const frontLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 8, 16), furMainMat);
  frontLeg.position.set(side * 0.16, 0.34, 0.28);
  frontLeg.rotation.x = -0.08;
  catGroup.add(frontLeg);

  const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), furWhiteMat);
  frontPaw.scale.set(1.0, 0.75, 1.2);
  frontPaw.position.set(side * 0.16, 0.08, 0.33);
  catGroup.add(frontPaw);
}

// 首輪と鈴
const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.036, 12, 32), collarMat);
collar.position.set(0, 0.9, 0.06);
collar.rotation.x = Math.PI / 2 + 0.16;
catGroup.add(collar);

const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), bellMat);
bell.position.set(0, 0.84, 0.34);
catGroup.add(bell);

// 頭グループ
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.18, 0.12);
catGroup.add(headGroup);

const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24), furMainMat);
head.scale.set(1.12, 0.98, 1.0);
headGroup.add(head);

// おでこの縞模様
const stripeConfigs = [
  { x: 0, y: 0.26, z: 0.27, rz: 0, scaleY: 1.2 },
  { x: -0.085, y: 0.24, z: 0.26, rz: 0.25, scaleY: 1.0 },
  { x: 0.085, y: 0.24, z: 0.26, rz: -0.25, scaleY: 1.0 },
];
for (const s of stripeConfigs) {
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), stripeMat);
  stripe.scale.set(0.55, s.scaleY * 1.8, 0.4);
  stripe.position.set(s.x, s.y, s.z);
  stripe.rotation.set(-0.55, 0, s.rz);
  headGroup.add(stripe);
}

// 耳（左右）
for (const side of [-1, 1]) {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.25, 0.31, -0.01);
  earGroup.rotation.set(0.1, 0, -side * 0.35);
  headGroup.add(earGroup);

  const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 16), furMainMat);
  outerEar.scale.set(1.0, 1.0, 0.65);
  earGroup.add(outerEar);

  const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.21, 16), pinkMat);
  innerEar.scale.set(1.0, 1.0, 0.5);
  innerEar.position.set(0, -0.02, 0.035);
  earGroup.add(innerEar);
}

// 目とハイライト
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), eyeMat);
  eye.position.set(side * 0.155, 0.05, 0.335);
  headGroup.add(eye);

  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), highlightMat);
  glint.position.set(side * 0.155 - 0.016, 0.072, 0.382);
  headGroup.add(glint);
}

// マズル（口元のふくらみ）
for (const side of [-1, 1]) {
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), furWhiteMat);
  cheek.scale.set(1.1, 0.9, 0.85);
  cheek.position.set(side * 0.082, -0.085, 0.335);
  headGroup.add(cheek);
}

// 鼻
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), pinkMat);
nose.scale.set(1.2, 0.85, 0.7);
nose.position.set(0, -0.03, 0.405);
headGroup.add(nose);

// 口（ω型）
for (const side of [-1, 1]) {
  const mouthArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.01, 8, 16, Math.PI),
    whiskerMat
  );
  mouthArc.position.set(side * 0.042, -0.095, 0.395);
  mouthArc.rotation.z = Math.PI;
  headGroup.add(mouthArc);
}

// ひげ（左右各3本）
for (const side of [-1, 1]) {
  for (let i = -1; i <= 1; i++) {
    const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.32, 6), whiskerMat);
    whisker.position.set(side * 0.24, -0.07 + i * 0.032, 0.32);
    whisker.rotation.z = Math.PI / 2 - side * (i * 0.16);
    whisker.rotation.y = -side * 0.18;
    headGroup.add(whisker);
  }
}

// しっぽグループ
const tailGroup = new THREE.Group();
tailGroup.position.set(0, 0.22, -0.4);
catGroup.add(tailGroup);

const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0.12, -0.26),
  new THREE.Vector3(0, 0.46, -0.4),
  new THREE.Vector3(0, 0.8, -0.25),
  new THREE.Vector3(0, 0.94, -0.34),
]);
const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.068, 12, false), furMainMat);
tailGroup.add(tailMesh);

const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), furWhiteMat);
tailTip.position.copy(tailCurve.getPoint(1));
tailGroup.add(tailTip);

// すべてのメッシュに影を設定
catGroup.traverse((obj) => {
  if (obj.isMesh) {
    obj.castShadow = true;
    obj.receiveShadow = true;
  }
});

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// アニメーションループ
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // しっぽをゆらゆら揺らす
  tailGroup.rotation.y = Math.sin(t * 2.2) * 0.28;
  tailGroup.rotation.z = Math.cos(t * 1.1) * 0.08;

  // 頭をわずかに傾けて呼吸感を出す
  headGroup.rotation.z = Math.sin(t * 1.2) * 0.06;
  headGroup.rotation.y = Math.sin(t * 0.7) * 0.08;
  headGroup.position.y = 1.18 + Math.sin(t * 2.0) * 0.012;

  controls.update();
  renderer.render(scene, camera);
}

animate();
