import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.setClearColor(0x071018, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.08, 80);
camera.position.set(0, 2.15, 6.4);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 3.6;
controls.maxDistance = 12;
controls.maxPolarAngle = Math.PI * 0.96;
controls.update();

scene.add(new THREE.HemisphereLight(0xd7e7ff, 0x6a4a32, 1.15));
const key = new THREE.DirectionalLight(0xfff4e8, 2.5);
key.position.set(3.2, 6.4, 4.6);
scene.add(key);
const fill = new THREE.DirectionalLight(0x9ecbff, 0.85);
fill.position.set(-4.2, 3.2, 2.4);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.15);
rim.position.set(-0.6, 4.2, -4.2);
scene.add(rim);
const inside = new THREE.PointLight(0xfff6ea, 1.35, 7, 2);
inside.position.set(0.2, 2.15, 0.55);
scene.add(inside);

const wood = new THREE.MeshStandardMaterial({ color: 0x8d5a32, roughness: 0.72, metalness: 0.04 });
const woodDark = new THREE.MeshStandardMaterial({ color: 0x6b4124, roughness: 0.8, metalness: 0.03 });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.92 });
const coal = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.45 });
const carrot = new THREE.MeshStandardMaterial({ color: 0xff7a18, roughness: 0.55 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.86 });
const bucketMat = new THREE.MeshStandardMaterial({ color: 0xd3122a, roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide });
const bucketDark = new THREE.MeshStandardMaterial({ color: 0x9e0e20, roughness: 0.5, metalness: 0.06 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.04,
  transmission: 0.94,
  thickness: 0.28,
  ior: 1.16,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  attenuationColor: new THREE.Color(0xd7ecff),
  attenuationDistance: 2.5
});

const globeY = 1.98;
const globeR = 1.55;

const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.28, 48), woodDark);
foot.position.y = 0.14;
scene.add(foot);
const footTop = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.64, 0.06, 48), wood);
footTop.position.y = 0.3;
scene.add(footTop);
const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.22, 40), wood);
neck.position.y = 0.42;
scene.add(neck);
const lip = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.32, 0.16, 48), woodDark);
lip.position.y = 0.58;
scene.add(lip);
const groove = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.022, 8, 40), woodDark);
groove.rotation.x = Math.PI / 2;
groove.position.y = 0.4;
scene.add(groove);

const glass = new THREE.Mesh(new THREE.SphereGeometry(globeR, 64, 48), glassMat);
glass.position.y = globeY;
scene.add(glass);

const mound = new THREE.Mesh(new THREE.SphereGeometry(1.36, 40, 24, 0, Math.PI * 2, 0, 1.15), snowMat);
mound.scale.y = 0.4;
mound.position.y = 0.8;
scene.add(mound);
const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.22, 0.1, 40), snowMat);
floorDisc.position.y = 0.74;
scene.add(floorDisc);
[[-0.55, 0.08], [0.48, -0.22], [0.1, 0.55]].forEach(([x, z], i) => {
  const bump = new THREE.Mesh(new THREE.SphereGeometry(0.1 - i * 0.012, 10, 8), snowMat);
  bump.position.set(x, 0.82, z);
  bump.scale.y = 0.55;
  scene.add(bump);
});

const man = new THREE.Group();
scene.add(man);

const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.48, 32, 24), snowMat);
bottom.position.y = 1.16;
bottom.scale.y = 0.92;
man.add(bottom);

const mid = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 24), snowMat);
mid.position.y = 1.82;
mid.scale.y = 0.94;
man.add(mid);

const head = new THREE.Group();
head.position.y = 2.32;
man.add(head);
head.add(new THREE.Mesh(new THREE.SphereGeometry(0.29, 32, 24), snowMat));

const eyeGeo = new THREE.SphereGeometry(0.045, 12, 10);
const leftEye = new THREE.Mesh(eyeGeo, coal);
leftEye.position.set(-0.1, 0.055, 0.25);
head.add(leftEye);
const rightEye = leftEye.clone();
rightEye.position.x = 0.1;
head.add(rightEye);

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 10), carrot);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, -0.015, 0.4);
head.add(nose);

for (let i = 0; i < 5; i++) {
  const a = -0.55 + i * 0.275;
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), coal);
  mouth.position.set(Math.sin(a) * 0.15, -0.105, 0.248);
  head.add(mouth);
}

for (let i = 0; i < 3; i++) {
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), coal);
  button.position.set(0, 1.64 - i * 0.16, 0.34 - i * 0.015);
  man.add(button);
}

function addArm(side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.32, 1.88, 0.02);
  arm.rotation.z = side * -0.95;
  arm.rotation.y = side * 0.25;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.036, 0.6, 6), branchMat);
  stick.position.y = 0.26;
  arm.add(stick);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.26, 5), branchMat);
  fork.position.set(side * 0.08, 0.4, 0.02);
  fork.rotation.z = side * 0.9;
  arm.add(fork);
  const fork2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.18, 5), branchMat);
  fork2.position.set(side * -0.02, 0.48, 0.04);
  fork2.rotation.z = side * -0.55;
  fork2.rotation.x = -0.4;
  arm.add(fork2);
  man.add(arm);
}
addArm(1);
addArm(-1);

const bucket = new THREE.Group();
bucket.position.y = 0.42;
head.add(bucket);
bucket.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 24, 1, true), bucketMat));
const lid = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), bucketMat);
lid.rotation.x = -Math.PI / 2;
lid.position.y = 0.18;
bucket.add(lid);
const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 8, 28), bucketDark);
rimBand.rotation.x = Math.PI / 2;
rimBand.position.y = -0.18;
bucket.add(rimBand);
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.246, 0.04, 24), bucketDark);
band.position.y = 0.06;
bucket.add(band);
const clump = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), snowMat);
clump.position.set(0.06, 0.2, 0.05);
clump.scale.y = 0.5;
bucket.add(clump);

const flakeCount = 240;
const flakes = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 6, 5),
  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }),
  flakeCount
);
flakes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(flakes);

const dummy = new THREE.Object3D();
const flakesData = [];
const innerR = globeR - 0.14;
const floorY = 0.86;

function resetFlake(data, fromTop) {
  const ang = Math.random() * Math.PI * 2;
  const rad = Math.sqrt(Math.random()) * innerR * 0.9;
  const rise = Math.sqrt(Math.max(0, innerR * innerR - rad * rad));
  const yMax = globeY + rise - 0.06;
  data.x = Math.cos(ang) * rad;
  data.z = Math.sin(ang) * rad;
  data.y = fromTop ? yMax - Math.random() * 0.12 : floorY + Math.random() * Math.max(0.2, yMax - floorY);
  data.speed = 0.16 + Math.random() * 0.4;
  data.drift = 0.15 + Math.random() * 0.5;
  data.phase = Math.random() * Math.PI * 2;
  data.scale = 0.016 + Math.random() * 0.03;
}

for (let i = 0; i < flakeCount; i++) {
  const data = {};
  resetFlake(data, false);
  flakesData.push(data);
}

const clock = new THREE.Clock();

function layout() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  canvas.style.position = 'absolute';
  canvas.style.left = `${(window.innerWidth - size) / 2}px`;
  canvas.style.top = `${(window.innerHeight - size) / 2}px`;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
}

document.body.style.margin = '0';
document.body.style.background = '#071018';
document.body.style.overflow = 'hidden';
layout();
window.addEventListener('resize', layout);

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  for (let i = 0; i < flakeCount; i++) {
    const data = flakesData[i];
    data.y -= data.speed * dt;
    data.x += Math.sin(t * data.drift + data.phase) * 0.12 * dt;
    data.z += Math.cos(t * data.drift * 0.8 + data.phase) * 0.12 * dt;
    const dy = data.y - globeY;
    if (data.y < floorY || data.x * data.x + dy * dy + data.z * data.z > innerR * innerR) resetFlake(data, true);
    dummy.position.set(data.x, data.y, data.z);
    dummy.scale.setScalar(data.scale);
    dummy.updateMatrix();
    flakes.setMatrixAt(i, dummy.matrix);
  }
  flakes.instanceMatrix.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
