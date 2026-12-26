import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");
if (!canvas) throw new Error("canvas 要素が見つかりません");

document.body.style.margin = "0";
document.body.style.overflow = "hidden";

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7d4ec);
scene.fog = new THREE.Fog(0xb7d4ec, 14, 32);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(5.4, 3.1, 7.4);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.8, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 3.2;
controls.maxDistance = 16;

scene.add(new THREE.HemisphereLight(0xe7f2ff, 0xd5ddd0, 0.9));

const sun = new THREE.DirectionalLight(0xfff3df, 1.7);
sun.position.set(7, 11, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 28;
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
sun.shadow.bias = -0.00035;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(16, 72),
  new THREE.MeshStandardMaterial({ color: 0xf5f8fc, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const snowman = new THREE.Group();
scene.add(snowman);

const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.86 });
const coalMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.4 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff7414, roughness: 0.5 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x6a4322, roughness: 0.85 });
const hatMat = new THREE.MeshStandardMaterial({ color: 0x24282d, roughness: 0.42, metalness: 0.12 });
const redMat = new THREE.MeshStandardMaterial({ color: 0xc43737, roughness: 0.55 });

function addMesh(geometry, material, position, rotation, parent = snowman) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

addMesh(new THREE.SphereGeometry(1.05, 48, 32), snowMat, [0, 1.05, 0]);
addMesh(new THREE.SphereGeometry(0.72, 48, 32), snowMat, [0, 2.45, 0]);
addMesh(new THREE.SphereGeometry(0.48, 48, 32), snowMat, [0, 3.4, 0]);

addMesh(new THREE.SphereGeometry(0.055, 16, 12), coalMat, [-0.16, 3.5, 0.42]);
addMesh(new THREE.SphereGeometry(0.055, 16, 12), coalMat, [0.16, 3.5, 0.42]);
addMesh(new THREE.ConeGeometry(0.075, 0.46, 20), carrotMat, [0, 3.36, 0.58], [Math.PI / 2, 0, 0]);

for (let i = 0; i < 5; i++) {
  const a = THREE.MathUtils.lerp(-0.55, 0.55, i / 4);
  addMesh(new THREE.SphereGeometry(0.03, 12, 8), coalMat, [
    Math.sin(a) * 0.22,
    3.18 - Math.abs(a) * 0.1,
    0.4 + Math.cos(a) * 0.05,
  ]);
}

for (const y of [2.18, 2.46, 2.74]) {
  addMesh(new THREE.SphereGeometry(0.055, 16, 12), coalMat, [0, y, 0.7]);
}

function addArm(side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.62, 2.58, 0.05);
  arm.rotation.z = side * -1.05;
  arm.rotation.y = side * 0.15;
  snowman.add(arm);
  addMesh(new THREE.CylinderGeometry(0.03, 0.045, 1.05, 8), woodMat, [0, 0.42, 0], null, arm);
  addMesh(new THREE.CylinderGeometry(0.014, 0.02, 0.28, 6), woodMat, [side * 0.1, 0.72, 0], [0, 0, side * 0.9], arm);
  addMesh(new THREE.CylinderGeometry(0.012, 0.018, 0.22, 6), woodMat, [-side * 0.02, 0.62, 0.05], [0.5, 0, side * -0.45], arm);
}
addArm(1);
addArm(-1);

const hat = new THREE.Group();
hat.position.set(0.02, 3.8, -0.02);
hat.rotation.set(0.06, 0, -0.1);
snowman.add(hat);
addMesh(new THREE.CylinderGeometry(0.64, 0.64, 0.045, 40), hatMat, [0, 0, 0], null, hat);
addMesh(new THREE.CylinderGeometry(0.36, 0.39, 0.5, 32), hatMat, [0, 0.27, 0], null, hat);
addMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 32), redMat, [0, 0.1, 0], null, hat);

addMesh(new THREE.TorusGeometry(0.46, 0.065, 12, 28), redMat, [0, 3.02, 0], [1.35, 0.2, 0]);
addMesh(new THREE.BoxGeometry(0.12, 0.55, 0.05), redMat, [0.2, 2.7, 0.42], [0.25, 0, 0.15]);
addMesh(new THREE.BoxGeometry(0.12, 0.4, 0.05), redMat, [0.34, 2.76, 0.38], [0.1, 0.3, -0.2]);

const snowCount = 900;
const snowGeo = new THREE.BufferGeometry();
const origins = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount; i++) {
  origins[i * 3] = (Math.random() - 0.5) * 26;
  origins[i * 3 + 1] = Math.random() * 12;
  origins[i * 3 + 2] = (Math.random() - 0.5) * 26;
}
snowGeo.setAttribute("position", new THREE.BufferAttribute(origins.slice(), 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.08,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  })
);
scene.add(snow);

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
}

window.addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const elapsed = clock.getElapsedTime();
  const pos = snowGeo.attributes.position;
  for (let i = 0; i < snowCount; i++) {
    const fall = (origins[i * 3 + 1] - elapsed * (0.55 + (i % 7) * 0.08)) % 12;
    pos.setXYZ(
      i,
      origins[i * 3] + Math.sin(elapsed * 0.6 + i) * 0.35,
      fall < 0 ? fall + 12 : fall,
      origins[i * 3 + 2] + Math.cos(elapsed * 0.35 + i * 0.2) * 0.2
    );
  }
  pos.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
});
