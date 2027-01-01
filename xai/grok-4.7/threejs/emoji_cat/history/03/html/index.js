import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfff6ea);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 1.5, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.58));
const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(5, 9, 12);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe2b8, 0.38);
fill.position.set(-7, 2, 8);
scene.add(fill);

const R = 8;
const geo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
const palette = {
  face: 0xffcc4d,
  mark: 0xf4900c,
  eye: 0x141414,
  nose: 0xe08a62,
  mouth: 0x6b4423,
  whisker: 0xc47a32,
};

const buckets = {};
const filled = new Set();
const id = (x, y, z) => `${x},${y},${z}`;

function add(x, y, z, key) {
  const cell = id(x, y, z);
  if (filled.has(cell)) return false;
  filled.add(cell);
  (buckets[key] ??= []).push(x, y, z);
  return true;
}

function putFree(x, y, z, key) {
  while (filled.has(id(x, y, z))) z += 1;
  add(x, y, z, key);
  return z;
}

function onSurface(x, y, key, depth = 1) {
  const remain = R * R - x * x - y * y;
  if (remain < 0) return;
  let z = Math.floor(Math.sqrt(remain)) + 1;
  for (let d = 0; d < depth; d++) z = putFree(x, y, z, key) + 1;
}

for (let x = -R; x <= R; x++) {
  for (let y = -R; y <= R; y++) {
    for (let z = -R; z <= R; z++) {
      if (x * x + y * y + z * z <= R * R) add(x, y, z, 'face');
    }
  }
}

function addEar(sign) {
  for (let row = 0; row < 8; row++) {
    const half = Math.round(2 * (1 - row / 7));
    const y = 6 + row;
    const cx = sign * (6 + Math.round(row * 0.3));
    const depth = Math.max(3, 5 - Math.floor(row / 2));
    for (let dx = -half; dx <= half; dx++) {
      for (let z = 1; z < 1 + depth; z++) add(cx + dx, y, z, 'face');
    }
    if (row >= 2 && row <= 5 && half >= 1) {
      for (let dx = 1 - half; dx <= half - 1; dx++) add(cx + dx, y, 1 + depth, 'mark');
    }
  }
}
addEar(-1);
addEar(1);

for (let y = 5; y <= 7; y++) onSurface(0, y, 'mark');
for (const [x, y] of [[-2, 4], [-3, 5], [-3, 6], [2, 4], [3, 5], [3, 6]]) {
  onSurface(x, y, 'mark');
}

for (const s of [-1, 1]) {
  for (let y = 0; y <= 3; y++) {
    for (let x = 2; x <= 3; x++) onSurface(s * x, y, 'eye', 2);
  }
}

for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [0, -2]]) onSurface(x, y, 'nose', 2);

const mouth = [
  [-3, -3], [0, -3], [3, -3],
  [-3, -4], [-1, -4], [1, -4], [3, -4],
  [-2, -5], [-1, -5], [1, -5], [2, -5],
];
for (const [x, y] of mouth) onSurface(x, y, 'mouth');

function addWhiskers(sign) {
  const rows = [
    { y: 1, slope: 0.28 },
    { y: -1, slope: 0 },
    { y: -3, slope: -0.28 },
  ];
  for (const row of rows) {
    let z = 6;
    for (let i = 0; i < 8; i++) {
      const x = sign * (6 + i);
      const y = Math.round(row.y + row.slope * i);
      const remain = R * R - x * x - y * y;
      if (remain >= 0) z = Math.floor(Math.sqrt(remain)) + 1;
      z = putFree(x, y, z, 'whisker');
    }
  }
}
addWhiskers(-1);
addWhiskers(1);

const dummy = new THREE.Object3D();
for (const [name, cells] of Object.entries(buckets)) {
  const material = name === 'eye'
    ? new THREE.MeshBasicMaterial({ color: palette[name] })
    : new THREE.MeshLambertMaterial({ color: palette[name] });
  const mesh = new THREE.InstancedMesh(geo, material, cells.length / 3);
  mesh.frustumCulled = false;
  for (let i = 0; i < cells.length; i += 3) {
    dummy.position.set(cells[i], cells[i + 1], cells[i + 2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i / 3, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
}

function frame() {
  const w = window.innerWidth;
  const h = Math.max(window.innerHeight, 1);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const half = THREE.MathUtils.degToRad(camera.fov) / 2;
  const dist = Math.max(13 / Math.tan(half), 15.5 / (Math.tan(half) * camera.aspect));
  camera.position.set(0, 1.5, dist * 1.05);
  controls.target.set(0, 1.5, 0);
  controls.update();
}

frame();
window.addEventListener('resize', frame);
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
