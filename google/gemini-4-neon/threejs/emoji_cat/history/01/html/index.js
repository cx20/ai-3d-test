import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

// シーン・カメラ・レンダラー
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f7fb);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0.3, 4.2);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

// 視点操作
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0.05, 0);

// ライティング
const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8c8b8, 0.6);
hemiLight.position.set(0, 5, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
dirLight.position.set(3, 5, 4);
scene.add(dirLight);

// マテリアル（テクスチャなし・色指定のみ）
const furMat = new THREE.MeshStandardMaterial({ color: 0xffcc4d, roughness: 0.65 });
const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.7 });
const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf49ac1, roughness: 0.6 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xf07b93, roughness: 0.5 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b1e19, roughness: 0.25 });
const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const darkLineMat = new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.6 });

// ネコ顔グループ
const cat = new THREE.Group();
scene.add(cat);

// 1. 頭部（少し横長の球体）
const head = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), furMat);
head.scale.set(1.12, 0.96, 0.92);
cat.add(head);

// 2. 耳（左右）
const earGeo = new THREE.ConeGeometry(0.42, 0.74, 32);
const innerEarGeo = new THREE.ConeGeometry(0.24, 0.46, 32);

[-1, 1].forEach((side) => {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.66, 0.86, -0.05);
  earGroup.rotation.set(0.08, side * 0.08, -side * 0.36);

  const outerEar = new THREE.Mesh(earGeo, furMat);
  outerEar.scale.set(1, 1, 0.45);
  earGroup.add(outerEar);

  const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
  innerEar.scale.set(1, 1, 0.32);
  innerEar.position.set(0, -0.05, 0.11);
  earGroup.add(innerEar);

  cat.add(earGroup);
});

// 3. 額の縞模様（3本）
const foreheadStripeGeo = new THREE.CapsuleGeometry(0.045, 0.22, 8, 16);
[
  { x: 0, y: 0.72, z: 0.59, rx: -0.82, rz: 0, sy: 1.05 },
  { x: -0.21, y: 0.68, z: 0.6, rx: -0.78, rz: 0.2, sy: 0.88 },
  { x: 0.21, y: 0.68, z: 0.6, rx: -0.78, rz: -0.2, sy: 0.88 },
].forEach(({ x, y, z, rx, rz, sy }) => {
  const stripe = new THREE.Mesh(foreheadStripeGeo, stripeMat);
  stripe.position.set(x, y, z);
  stripe.rotation.set(rx, 0, rz);
  stripe.scale.set(1, sy, 0.45);
  cat.add(stripe);
});

// 4. 頬の縞模様（左右各2本）
const cheekStripeGeo = new THREE.CapsuleGeometry(0.036, 0.2, 8, 16);
[-1, 1].forEach((side) => {
  [
    { y: 0.14, rz: side * 1.48 },
    { y: -0.02, rz: side * 1.62 },
  ].forEach(({ y, rz }) => {
    const stripe = new THREE.Mesh(cheekStripeGeo, stripeMat);
    stripe.position.set(side * 0.99, y, 0.41);
    stripe.rotation.set(0, side * 1.05, rz);
    stripe.scale.set(1, 1, 0.4);
    cat.add(stripe);
  });
});

// 5. 目（左右）+ ハイライト
const eyeGeo = new THREE.SphereGeometry(0.145, 24, 24);
const highlightGeo = new THREE.SphereGeometry(0.04, 16, 16);

[-1, 1].forEach((side) => {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(side * 0.38, 0.12, 0.84);
  eyeGroup.rotation.y = side * 0.22;

  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.scale.set(0.84, 1.12, 0.52);
  eyeGroup.add(eye);

  const highlight = new THREE.Mesh(highlightGeo, highlightMat);
  highlight.position.set(0.038, 0.055, 0.068);
  eyeGroup.add(highlight);

  cat.add(eyeGroup);
});

// 6. 鼻（丸みのある逆三角形）
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 3), noseMat);
nose.position.set(0, -0.09, 0.92);
nose.rotation.set(0, 0, Math.PI);
nose.scale.set(1.25, 0.9, 0.48);
cat.add(nose);

// 7. 口（ω型）
const mouthStem = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.02, 0.06, 8, 12),
  darkLineMat
);
mouthStem.position.set(0, -0.17, 0.9);
cat.add(mouthStem);

const mouthArcGeo = new THREE.TorusGeometry(0.115, 0.022, 16, 24, Math.PI * 0.9);
[-1, 1].forEach((side) => {
  const arc = new THREE.Mesh(mouthArcGeo, darkLineMat);
  arc.position.set(side * 0.112, -0.22, 0.89);
  arc.rotation.z = Math.PI * 1.05;
  cat.add(arc);
});

// 8. ヒゲ（左右各3本）
const whiskerGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.62, 12);
[-1, 1].forEach((side) => {
  [
    { y: -0.04, tilt: 0.14 },
    { y: -0.15, tilt: 0.0 },
    { y: -0.26, tilt: -0.14 },
  ].forEach(({ y, tilt }) => {
    const whisker = new THREE.Mesh(whiskerGeo, darkLineMat);
    whisker.position.set(side * 1.08, y, 0.42);
    whisker.rotation.set(0, -side * 0.28, Math.PI / 2 + side * tilt);
    cat.add(whisker);
  });
});

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// アニメーションループ
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
