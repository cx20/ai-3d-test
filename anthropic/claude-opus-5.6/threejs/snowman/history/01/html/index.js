import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc9e8);
scene.fog = new THREE.Fog(0x9fc9e8, 15, 45);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(4, 3.5, 8);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.8, 0);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI / 2 - 0.05;

// ライト
scene.add(new THREE.HemisphereLight(0xffffff, 0x9db4cc, 1.5));

const sun = new THREE.DirectionalLight(0xfff1dd, 2.5);
sun.position.set(5, 8, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -6;
sun.shadow.camera.right = 6;
sun.shadow.camera.top = 6;
sun.shadow.camera.bottom = -6;
sun.shadow.normalBias = 0.03;
scene.add(sun);

// マテリアル
const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
const coalMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 1 });
const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.9 });
const hatMat = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.6 });

// 地面
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), snowMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 雪だるま(正面は +Z 方向)
const snowman = new THREE.Group();
scene.add(snowman);

function addMesh(geometry, material, x, y, z, parent = snowman) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const BODY = { y: 1.05, r: 1.2 };
const HEAD = { y: 2.75, r: 0.8 };

addMesh(new THREE.SphereGeometry(BODY.r, 48, 32), snowMat, 0, BODY.y, 0);
addMesh(new THREE.SphereGeometry(HEAD.r, 48, 32), snowMat, 0, HEAD.y, 0);

// 球の表面上(正面側)に小さな球を置く
function addOnSurface(sphere, x, dy, size) {
  const z = Math.sqrt(sphere.r ** 2 - x ** 2 - dy ** 2);
  addMesh(new THREE.SphereGeometry(size, 16, 12), coalMat, x, sphere.y + dy, z);
}

// 目
addOnSurface(HEAD, -0.27, 0.18, 0.09);
addOnSurface(HEAD, 0.27, 0.18, 0.09);

// 口
for (let i = -2; i <= 2; i++) {
  addOnSurface(HEAD, i * 0.13, -0.34 + i * i * 0.03, 0.045);
}

// ボタン
for (const dy of [0.5, 0.15, -0.2]) {
  addOnSurface(BODY, 0, dy, 0.09);
}

// にんじんの鼻
const nose = addMesh(new THREE.ConeGeometry(0.11, 0.7, 20), carrotMat, 0, HEAD.y, HEAD.r + 0.28);
nose.rotation.x = Math.PI / 2;

// マフラー
const scarf = addMesh(new THREE.TorusGeometry(0.62, 0.16, 16, 48), scarfMat, 0, 2.13, 0);
scarf.rotation.x = Math.PI / 2;
const scarfTail = addMesh(new THREE.BoxGeometry(0.26, 0.8, 0.1), scarfMat, 0.42, 1.8, 0.97);
scarfTail.rotation.set(-0.45, 0.35, 0.1);

// 2点間を結ぶ枝
function addBranch(start, end, radius) {
  const direction = end.clone().sub(start);
  const center = start.clone().add(end).multiplyScalar(0.5);
  const branch = addMesh(
    new THREE.CylinderGeometry(radius * 0.7, radius, direction.length(), 8),
    woodMat,
    center.x, center.y, center.z
  );
  branch.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
}

// 腕
for (const side of [-1, 1]) {
  const point = (x, y, z) => new THREE.Vector3(side * x, y, z);
  addBranch(point(0.95, 1.45, 0), point(2.05, 2.15, 0.15), 0.055);
  addBranch(point(1.75, 1.96, 0.11), point(1.85, 2.35, 0.15), 0.035);
  addBranch(point(1.8, 1.99, 0.12), point(2.2, 1.98, 0.2), 0.035);
}

// 帽子
const hat = new THREE.Group();
hat.position.set(0, HEAD.y + 0.62, 0);
hat.rotation.z = -0.1;
snowman.add(hat);
addMesh(new THREE.CylinderGeometry(0.82, 0.82, 0.08, 48), hatMat, 0, 0, 0, hat);
addMesh(new THREE.CylinderGeometry(0.54, 0.5, 0.75, 48), hatMat, 0, 0.4, 0, hat);
addMesh(new THREE.CylinderGeometry(0.525, 0.515, 0.16, 48), scarfMat, 0, 0.13, 0, hat);

// 降る雪
const SNOW_COUNT = 800;
const SNOW_HEIGHT = 12;
const positions = new Float32Array(SNOW_COUNT * 3);
const speeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  positions[i * 3] = THREE.MathUtils.randFloatSpread(24);
  positions[i * 3 + 1] = Math.random() * SNOW_HEIGHT;
  positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(24);
  speeds[i] = THREE.MathUtils.randFloat(0.5, 1.3);
}
const snowGeometry = new THREE.BufferGeometry();
snowGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const snowfall = new THREE.Points(
  snowGeometry,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.07 })
);
snowfall.frustumCulled = false;
scene.add(snowfall);

// リサイズ対応
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
}
window.addEventListener('resize', onResize);
onResize();

// アニメーション
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.1);

  for (let i = 0; i < SNOW_COUNT; i++) {
    const y = i * 3 + 1;
    positions[y] -= speeds[i] * delta;
    if (positions[y] < 0) positions[y] += SNOW_HEIGHT;
  }
  snowGeometry.attributes.position.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
});
