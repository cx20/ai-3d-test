import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
if (!canvas) {
  throw new Error('Canvas element not found.');
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbeafe);
scene.fog = new THREE.FogExp2(0xdbeafe, 0.035);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(4.5, 3.2, 6.2);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1.45, 0);
controls.minDistance = 2.5;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.49;

// 照明
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.95);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
dirLight.position.set(6, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 30;
const d = 5;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

// 地面
const groundGeo = new THREE.CircleGeometry(24, 64);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.92,
  metalness: 0.02,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 雪だるまグループ
const snowman = new THREE.Group();
scene.add(snowman);

const snowMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.85,
  metalness: 0.02,
});

function createSnowSphere(radius, y) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 36), snowMat);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  snowman.add(mesh);
  return mesh;
}

const bottomBall = createSnowSphere(1.15, 1.15);
const middleBall = createSnowSphere(0.82, 2.75);
const headBall = createSnowSphere(0.56, 3.92);

// ニンジンの鼻
const noseGeo = new THREE.ConeGeometry(0.11, 0.58, 20);
noseGeo.rotateX(Math.PI / 2);
const noseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
const nose = new THREE.Mesh(noseGeo, noseMat);
nose.position.set(0, 3.9, 0.72);
nose.castShadow = true;
snowman.add(nose);

// 目とボタン（炭）
const coalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
const eyeGeo = new THREE.SphereGeometry(0.075, 16, 16);

const leftEye = new THREE.Mesh(eyeGeo, coalMat);
leftEye.position.set(-0.2, 4.08, 0.5);
const rightEye = new THREE.Mesh(eyeGeo, coalMat);
rightEye.position.set(0.2, 4.08, 0.5);
snowman.add(leftEye, rightEye);

const buttonGeo = new THREE.SphereGeometry(0.085, 16, 16);
const buttonYPositions = [3.12, 2.8, 2.48];
for (const y of buttonYPositions) {
  const button = new THREE.Mesh(buttonGeo, coalMat);
  const angle = Math.acos((y - middleBall.position.y) / 0.82);
  const z = Math.sin(angle) * 0.82;
  button.position.set(0, y, z - 0.02);
  button.castShadow = true;
  snowman.add(button);
}

// マフラー
const scarfMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 });
const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.11, 16, 40), scarfMat);
scarfRing.rotation.x = Math.PI / 2;
scarfRing.position.set(0, 3.42, 0);
scarfRing.castShadow = true;
snowman.add(scarfRing);

const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.09), scarfMat);
scarfTail.position.set(0.26, 3.05, 0.48);
scarfTail.rotation.set(0.14, 0.25, -0.16);
scarfTail.castShadow = true;
snowman.add(scarfTail);

// シルクハット
const hatMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.1 });
const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });

const hatGroup = new THREE.Group();
hatGroup.position.set(0, 4.38, 0);
hatGroup.rotation.set(0.08, 0, -0.08);

const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.07, 36), hatMat);
brim.castShadow = true;
const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.62, 36), hatMat);
crown.position.y = 0.33;
crown.castShadow = true;
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.11, 36), hatBandMat);
band.position.y = 0.09;

hatGroup.add(brim, crown, band);
snowman.add(hatGroup);

// 腕（木の枝）
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });

function createArm(side) {
  const armGroup = new THREE.Group();
  armGroup.position.set(side * 0.76, 2.95, 0);

  const mainBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.35, 12), branchMat);
  mainBranch.rotation.z = -side * 1.05;
  mainBranch.position.set(side * 0.62, 0.25, 0);
  mainBranch.castShadow = true;
  armGroup.add(mainBranch);

  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.45, 10), branchMat);
  twig.rotation.z = -side * 0.45;
  twig.position.set(side * 0.92, 0.56, 0.04);
  twig.castShadow = true;
  armGroup.add(twig);

  snowman.add(armGroup);
}

createArm(-1);
createArm(1);

// 降る雪
const snowCount = 1200;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);

for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 22;
  snowPositions[i * 3 + 1] = Math.random() * 14;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 22;
  snowSpeeds[i] = 0.6 + Math.random() * 1.1;
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

const snowPointsMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.11,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
});

const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
scene.add(snowPoints);

// リサイズ対応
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

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  const posAttr = snowGeo.getAttribute('position');
  for (let i = 0; i < snowCount; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);

    y -= snowSpeeds[i] * delta;
    x += Math.sin(elapsed * 0.8 + i) * 0.18 * delta;

    if (y < 0) {
      y = 14;
      x = (Math.random() - 0.5) * 22;
      z = (Math.random() - 0.5) * 22;
    }

    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

animate();
