import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#d5e6f2');
scene.fog = new THREE.Fog('#d5e6f2', 9, 18);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
camera.position.set(3.1, 1.7, 4.0);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.85, 0.05);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 2.2;
controls.maxDistance = 9;
controls.update();

scene.add(new THREE.HemisphereLight('#fff7ec', '#8ea4bb', 0.75));

const key = new THREE.DirectionalLight('#fff3e4', 2.3);
key.position.set(4.2, 7.5, 3.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 22;
key.shadow.camera.left = -4;
key.shadow.camera.right = 4;
key.shadow.camera.top = 4;
key.shadow.camera.bottom = -4;
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.02;
key.shadow.camera.updateProjectionMatrix();
scene.add(key);

const fill = new THREE.DirectionalLight('#c5d7ff', 0.45);
fill.position.set(-3.5, 2.5, -2);
scene.add(fill);

const fur = new THREE.MeshStandardMaterial({ color: '#e39a52', roughness: 0.74 });
const furDark = new THREE.MeshStandardMaterial({ color: '#b86a32', roughness: 0.76 });
const cream = new THREE.MeshStandardMaterial({ color: '#f4dec0', roughness: 0.7 });
const pink = new THREE.MeshStandardMaterial({ color: '#f0a0b0', roughness: 0.5 });
const dark = new THREE.MeshStandardMaterial({ color: '#241c18', roughness: 0.4 });
const eyeWhite = new THREE.MeshStandardMaterial({ color: '#f8f5ef', roughness: 0.3 });
const shineMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  emissive: '#ffffff',
  emissiveIntensity: 0.35,
  roughness: 0.15
});

const cat = new THREE.Group();
scene.add(cat);

function addMesh(geometry, material, parent = cat) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const body = addMesh(new THREE.SphereGeometry(0.72, 48, 32), fur);
body.scale.set(1.02, 0.9, 1.22);
body.position.set(0, 0.68, -0.02);

const chest = addMesh(new THREE.SphereGeometry(0.36, 32, 24), cream);
chest.scale.set(0.95, 0.85, 0.72);
chest.position.set(0, 0.6, 0.42);

const haunch = addMesh(new THREE.SphereGeometry(0.4, 32, 24), fur);
haunch.scale.set(1.2, 0.78, 0.95);
haunch.position.set(0, 0.46, -0.38);

const head = new THREE.Group();
head.position.set(0, 1.24, 0.4);
cat.add(head);

const skull = addMesh(new THREE.SphereGeometry(0.46, 48, 32), fur, head);
skull.scale.set(1.06, 0.98, 0.98);

const muzzle = addMesh(new THREE.SphereGeometry(0.22, 32, 24), cream, head);
muzzle.scale.set(1.15, 0.72, 0.72);
muzzle.position.set(0, -0.1, 0.3);

const ears = [];
function addEar(x) {
  const ear = new THREE.Group();
  ear.position.set(x, 0.34, -0.02);
  ear.userData.baseZ = x > 0 ? -0.32 : 0.32;
  ear.rotation.z = ear.userData.baseZ;
  ear.rotation.x = 0.12;
  head.add(ear);
  ears.push(ear);

  const outer = addMesh(new THREE.ConeGeometry(0.16, 0.4, 28), fur, ear);
  outer.position.y = 0.12;

  const inner = addMesh(new THREE.ConeGeometry(0.085, 0.22, 20), pink, ear);
  inner.position.set(0, 0.1, 0.035);
  inner.scale.z = 0.45;
}
addEar(-0.22);
addEar(0.22);

const eyes = [];
function addEye(x) {
  const eye = new THREE.Group();
  eye.position.set(x, 0.05, 0.4);
  head.add(eye);
  eyes.push(eye);

  const white = addMesh(new THREE.SphereGeometry(0.09, 24, 16), eyeWhite, eye);
  white.scale.set(1, 1.18, 0.45);

  const pupil = addMesh(new THREE.SphereGeometry(0.05, 20, 12), dark, eye);
  pupil.scale.set(0.62, 1.28, 0.35);
  pupil.position.set(0, -0.008, 0.035);

  const shine = addMesh(new THREE.SphereGeometry(0.018, 12, 8), shineMat, eye);
  shine.position.set(0.028, 0.032, 0.055);
}
addEye(-0.16);
addEye(0.16);

const nose = addMesh(new THREE.SphereGeometry(0.042, 16, 12), pink, head);
nose.scale.set(1.15, 0.72, 0.65);
nose.position.set(0, -0.07, 0.5);

const smile = new THREE.TorusGeometry(0.04, 0.007, 8, 18, Math.PI);
const smileL = addMesh(smile, dark, head);
smileL.position.set(-0.038, -0.15, 0.46);
smileL.rotation.set(0.35, -0.15, 0.7);
const smileR = addMesh(smile, dark, head);
smileR.position.set(0.038, -0.15, 0.46);
smileR.rotation.set(0.35, 0.15, -0.7);

function addWhiskers(side) {
  const root = new THREE.Vector3(side * 0.12, -0.1, 0.46);
  const tips = [
    new THREE.Vector3(side * 0.58, -0.02, 0.62),
    new THREE.Vector3(side * 0.62, -0.08, 0.66),
    new THREE.Vector3(side * 0.54, -0.15, 0.58)
  ];
  for (const tip of tips) {
    const mid = root.clone().lerp(tip, 0.5);
    mid.y += 0.012;
    const geometry = new THREE.BufferGeometry().setFromPoints([root, mid, tip]);
    head.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#4a372c' })));
  }
}
addWhiskers(1);
addWhiskers(-1);

[[0, 0.3, 0.4, 0.22], [0.05, 0.16, 0.4, 0.16]].forEach(([x, y, z, sy]) => {
  const mark = addMesh(new THREE.SphereGeometry(0.08, 12, 8), furDark, head);
  mark.position.set(x, y, z);
  mark.scale.set(0.28, sy, 0.12);
});

function addFrontLeg(x) {
  const leg = new THREE.Group();
  leg.position.set(x, 0.5, 0.34);
  cat.add(leg);

  const limb = addMesh(new THREE.CapsuleGeometry(0.085, 0.28, 8, 16), fur, leg);
  limb.position.y = -0.16;

  const paw = addMesh(new THREE.SphereGeometry(0.11, 20, 14), fur, leg);
  paw.scale.set(1.05, 0.58, 1.2);
  paw.position.set(0, -0.38, 0.03);

  for (let i = -1; i <= 1; i++) {
    const bean = addMesh(new THREE.SphereGeometry(0.016, 8, 8), pink, leg);
    bean.position.set(i * 0.034, -0.4, 0.1);
  }
}
addFrontLeg(-0.22);
addFrontLeg(0.22);

[-0.28, 0.28].forEach((x) => {
  const paw = addMesh(new THREE.SphereGeometry(0.13, 20, 14), fur);
  paw.scale.set(1.05, 0.5, 1.2);
  paw.position.set(x, 0.08, -0.5);
});

const tailPivot = new THREE.Group();
tailPivot.position.set(0.02, 0.5, -0.62);
cat.add(tailPivot);

const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.08, 0.18, -0.26),
  new THREE.Vector3(0.32, 0.5, -0.12),
  new THREE.Vector3(0.4, 0.9, 0.1),
  new THREE.Vector3(0.12, 1.18, 0.28)
]);
addMesh(new THREE.TubeGeometry(tailCurve, 48, 0.065, 12, false), furDark, tailPivot);
const tailTip = addMesh(new THREE.SphereGeometry(0.07, 16, 12), furDark, tailPivot);
tailTip.position.copy(tailCurve.getPoint(1));

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(6, 72),
  new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.96 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function resize() {
  const width = window.innerWidth;
  const height = Math.max(window.innerHeight, 1);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
}

resize();
window.addEventListener('resize', resize);

const clock = new THREE.Clock();

function tick() {
  const t = clock.getElapsedTime();
  const blink = t % 3.4 > 3.22 ? 0.07 : 1;

  tailPivot.rotation.y = Math.sin(t * 1.5) * 0.38;
  tailPivot.rotation.z = Math.sin(t * 1.5) * 0.06;
  head.rotation.y = Math.sin(t * 0.65) * 0.1;
  head.rotation.x = Math.sin(t * 0.5) * 0.03;
  cat.position.y = Math.sin(t * 1.7) * 0.012;

  for (const ear of ears) {
    ear.rotation.z = ear.userData.baseZ + Math.sin(t * 2.1) * 0.04;
  }
  for (const eye of eyes) {
    eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, blink, 0.4);
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

tick();
