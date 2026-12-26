import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- 基本セットアップ ---
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x223344);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4, 3, 6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

// --- ライト ---
scene.add(new THREE.HemisphereLight(0xffffff, 0x444466, 0.9));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(5, 8, 5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);

// --- 床 ---
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(6, 48),
  new THREE.MeshStandardMaterial({ color: 0x556677, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// --- 猫を組み立てる ---
const cat = new THREE.Group();
scene.add(cat);

const furMat = new THREE.MeshStandardMaterial({ color: 0xe08a3c, roughness: 0.8 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6 });
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff9db0, roughness: 0.7 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

function add(mesh, x, y, z, parent = cat) {
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// 胴体（横向きの楕円体）
const body = add(
  new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), furMat),
  0, 1, 0
);
body.scale.set(1.4, 1, 1);

// 頭
const head = new THREE.Group();
head.position.set(1.4, 1.5, 0);
cat.add(head);
add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 24), furMat), 0, 0, 0, head);

// 耳
const earGeo = new THREE.ConeGeometry(0.3, 0.55, 4);
for (const sign of [-1, 1]) {
  const ear = add(new THREE.Mesh(earGeo, furMat), 0.15, 0.7, sign * 0.4, head);
  ear.rotation.y = Math.PI / 4;
  const inner = add(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 4), pinkMat), 0.16, 0.68, sign * 0.4, head);
  inner.rotation.y = Math.PI / 4;
}

// 目
for (const sign of [-1, 1]) {
  add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), whiteMat), 0.6, 0.15, sign * 0.3, head);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), darkMat), 0.68, 0.15, sign * 0.3, head);
}

// 鼻
add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), pinkMat), 0.74, -0.05, 0, head);

// 足
const legGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.7, 16);
for (const x of [-0.8, 0.8]) {
  for (const z of [-0.5, 0.5]) {
    add(new THREE.Mesh(legGeo, furMat), x, 0.35, z);
  }
}

// しっぽ（曲線に沿ったチューブ）
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.4, 1, 0),
  new THREE.Vector3(-2, 1.3, 0.3),
  new THREE.Vector3(-2.3, 2, 0.2),
  new THREE.Vector3(-2, 2.6, -0.3),
]);
add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 32, 0.15, 12, false), furMat), 0, 0, 0);

// --- リサイズ対応 ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- アニメーションループ ---
renderer.setAnimationLoop(() => {
  cat.rotation.y += 0.003;
  controls.update();
  renderer.render(scene, camera);
});
