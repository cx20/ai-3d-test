import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- 基本セットアップ ---
const canvas = document.querySelector('canvas');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101828);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(3, 3, 6);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

// --- ライト ---
const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 8, 5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

// --- OrbitControls ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

// --- 地面 ---
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(6, 64),
  new THREE.MeshStandardMaterial({ color: 0xe8f0ff })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// --- 雪だるま本体 ---
const snowman = new THREE.Group();
scene.add(snowman);

const snowMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.9,
});

// 胴体（下の大きい球）
const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 32), snowMat);
body.position.y = 0.9;
body.castShadow = true;
snowman.add(body);

// 頭（上の小さい球）
const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 32), snowMat);
head.position.y = 2.1;
head.castShadow = true;
snowman.add(head);

// 目
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
const eyeGeo = new THREE.SphereGeometry(0.07, 16, 16);
for (const x of [-0.2, 0.2]) {
  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.position.set(x, 2.2, 0.52);
  snowman.add(eye);
}

// 鼻（ニンジン）
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.08, 0.5, 16),
  new THREE.MeshStandardMaterial({ color: 0xff8c00 })
);
nose.position.set(0, 2.05, 0.6);
nose.rotation.x = Math.PI / 2;
snowman.add(nose);

// ボタン
const buttonMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
const buttonGeo = new THREE.SphereGeometry(0.06, 16, 16);
for (const y of [0.95, 1.2, 1.45]) {
  const btn = new THREE.Mesh(buttonGeo, buttonMat);
  btn.position.set(0, y, 0.88);
  snowman.add(btn);
}

// --- リサイズ対応 ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// --- アニメーションループ ---
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
