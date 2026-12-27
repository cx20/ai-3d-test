import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const FACE = 0xffcc4d;
const PINK = 0xf6a0b8;
const STRIPE = 0xd9842e;
const EYE = 0x2b2b2b;
const HIGHLIGHT = 0xffffff;
const NOSE = 0xe07a45;
const MOUTH = 0x8a4b2f;
const WHISKER = 0xc4924a;

const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
document.body.style.margin = '0';
document.body.style.height = '100%';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';
canvas.style.width = '100%';
canvas.style.height = '100%';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3f0ea);

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xfff6e8, 0xc8bba8, 0.62));
const key = new THREE.DirectionalLight(0xffffff, 1.35);
key.position.set(4, 7, 12);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe6c4, 0.28);
fill.position.set(-7, 1, 6);
scene.add(fill);

const cells = new Map();
function put(x, y, z, color) {
  cells.set(`${x}|${y}|${z}`, { x, y, z, color });
}

const R = 6.6;
function frontZ(x, y) {
  const d = Math.hypot(x, y);
  if (d > R) return 1;
  if (d <= 2.3) return 2;
  if (d <= 4.7) return 1;
  return 0;
}

for (let y = -8; y <= 8; y++) {
  for (let x = -8; x <= 8; x++) {
    if (Math.hypot(x, y) <= R) {
      const top = frontZ(x, y);
      for (let z = 0; z <= top; z++) put(x, y, z, FACE);
    }
  }
}

function addEar(sign) {
  const cx = 4 * sign;
  const rows = [
    [11, [0]],
    [10, [-1, 0, 1]],
    [9, [-2, -1, 0, 1, 2]],
    [8, [-2, -1, 0, 1, 2]],
    [7, [-2, -1, 0, 1, 2]],
    [6, [-2, -1, 0, 1, 2]],
    [5, [-1, 0, 1]],
  ];
  for (const [y, dxs] of rows) {
    for (const dx of dxs) {
      const x = cx + dx * sign;
      for (let z = 0; z <= 2; z++) put(x, y, z, FACE);
    }
  }
  const inner = [
    [10, [0]],
    [9, [-1, 0, 1]],
    [8, [-1, 0, 1]],
    [7, [0]],
  ];
  for (const [y, dxs] of inner) {
    for (const dx of dxs) put(cx + dx * sign, y, 3, PINK);
  }
}
addEar(-1);
addEar(1);

const stripes = [
  [0, 6], [0, 5], [0, 4], [0, 3],
  [-2, 5], [-2, 4], [-2, 3], [-3, 6],
  [2, 5], [2, 4], [2, 3], [3, 6],
];
for (const [x, y] of stripes) put(x, y, 3, STRIPE);

function addEye(sign) {
  const cx = 3 * sign;
  for (const y of [0, 1, 2]) {
    for (const o of [0, 1]) put(cx + o * sign, y, 3, EYE);
  }
  put(cx, 2, 4, HIGHLIGHT);
}
addEye(-1);
addEye(1);

for (const [x, y] of [[0, -1], [-1, -2], [0, -2], [1, -2]]) put(x, y, 3, NOSE);

const mouth = [
  [-3, -3], [-2, -3], [0, -3], [2, -3], [3, -3],
  [-2, -4], [-1, -4], [1, -4], [2, -4],
  [-1, -5], [1, -5],
];
for (const [x, y] of mouth) put(x, y, 3, MOUTH);

function addWhiskers(sign) {
  const lines = [
    { y: 0, slope: 0.45 },
    { y: -1, slope: 0 },
    { y: -3, slope: -0.45 },
  ];
  for (const line of lines) {
    for (let i = 0; i < 7; i++) {
      put(sign * (6 + i), line.y + Math.round(line.slope * i), 3, WHISKER);
    }
  }
}
addWhiskers(-1);
addWhiskers(1);

const byColor = new Map();
for (const cell of cells.values()) {
  const list = byColor.get(cell.color) ?? [];
  list.push(cell);
  byColor.set(cell.color, list);
}

const group = new THREE.Group();
const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
const matrix = new THREE.Matrix4();
for (const [color, list] of byColor) {
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.MeshLambertMaterial({ color }),
    list.length
  );
  list.forEach((cell, i) => {
    matrix.makeTranslation(cell.x, cell.y, cell.z);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
}
scene.add(group);

const fit = {
  center: new THREE.Vector3(),
  size: new THREE.Vector3(),
};

function measure() {
  new THREE.Box3().setFromObject(group).getCenter(fit.center);
  new THREE.Box3().setFromObject(group).getSize(fit.size);
}

function fitDistance() {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const distY = fit.size.y / 2 / Math.tan(vFov / 2);
  const distX = fit.size.x / 2 / Math.tan(hFov / 2);
  return Math.max(distX, distY) * 1.1;
}

function frame(resetDirection) {
  const dist = fitDistance();
  if (resetDirection) {
    camera.position.set(fit.center.x, fit.center.y, fit.center.z + dist);
  } else {
    const offset = camera.position.clone().sub(controls.target);
    if (offset.lengthSq() < 1e-8) offset.set(0, 0, 1);
    camera.position.copy(fit.center).add(offset.setLength(dist));
  }
  camera.near = Math.max(0.1, dist / 80);
  camera.far = dist * 20;
  camera.updateProjectionMatrix();
  controls.target.copy(fit.center);
  controls.minDistance = dist * 0.35;
  controls.maxDistance = dist * 4;
  controls.update();
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(h, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  frame(false);
}

measure();
camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
renderer.setSize(window.innerWidth, window.innerHeight, false);
frame(true);
window.addEventListener('resize', resize);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
