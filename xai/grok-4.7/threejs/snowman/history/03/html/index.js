import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6e8aa6);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
camera.position.set(0.12, 2.02, 5.15);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.72, 0);
controls.enableDamping = true;
controls.minDistance = 2.4;
controls.maxDistance = 12;

scene.add(new THREE.AmbientLight(0xffffff, 0.62));
const key = new THREE.DirectionalLight(0xfff6ea, 1.45);
key.position.set(2.2, 4.5, 5);
scene.add(key);
const fill = new THREE.DirectionalLight(0xb7d0ff, 0.4);
fill.position.set(-4, 2.2, -2);
scene.add(fill);

const wood = new THREE.MeshStandardMaterial({ color: 0x8d5a30, roughness: 0.74 });
const woodDark = new THREE.MeshStandardMaterial({ color: 0x68401f, roughness: 0.82 });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xfffefe, roughness: 0.9 });
const coal = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35 });
const carrot = new THREE.MeshStandardMaterial({ color: 0xff7414, roughness: 0.5 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
const red = new THREE.MeshStandardMaterial({ color: 0xd01818, roughness: 0.42 });
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xd4ecff, transparent: true, opacity: 0.2, roughness: 0.04,
  metalness: 0.02, side: THREE.DoubleSide, depthWrite: false,
});

function mesh(geo, mat, x, y, z, parent = scene) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// 木の台座
mesh(new THREE.CylinderGeometry(1.62, 1.78, 0.24, 40), woodDark, 0, 0.12, 0);
mesh(new THREE.CylinderGeometry(1.16, 1.26, 0.32, 32), wood, 0, 0.4, 0);
mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.14, 40), woodDark, 0, 0.63, 0);
const groove = mesh(new THREE.TorusGeometry(1.2, 0.022, 6, 28), woodDark, 0, 0.4, 0);
groove.rotation.x = Math.PI / 2;

// ガラス球と中の雪
const glass = mesh(new THREE.SphereGeometry(1.55, 48, 36), glassMat, 0, 1.9, 0);
glass.renderOrder = 2;
mesh(new THREE.CylinderGeometry(0.98, 1.05, 0.22, 32), snowMat, 0, 1.0, 0);
const mound = mesh(new THREE.SphereGeometry(1.0, 28, 18), snowMat, 0, 1.05, 0);
mound.scale.y = 0.32;

// 雪だるま（正面は +Z）
mesh(new THREE.SphereGeometry(0.42, 28, 22), snowMat, 0, 1.32, 0);
mesh(new THREE.SphereGeometry(0.29, 28, 22), snowMat, 0, 1.88, 0);
mesh(new THREE.SphereGeometry(0.045, 12, 10), coal, -0.1, 1.96, 0.25);
mesh(new THREE.SphereGeometry(0.045, 12, 10), coal, 0.1, 1.96, 0.25);
const nose = mesh(new THREE.ConeGeometry(0.05, 0.3, 10), carrot, 0, 1.86, 0.4);
nose.rotation.x = Math.PI / 2;
mesh(new THREE.SphereGeometry(0.038, 10, 8), coal, 0, 1.4, 0.39);
mesh(new THREE.SphereGeometry(0.038, 10, 8), coal, 0, 1.22, 0.4);

function arm(s) {
  const g = new THREE.Group();
  g.position.set(s * 0.32, 1.38, 0.04);
  g.rotation.z = -s * 0.85;
  g.rotation.y = s * 0.3;
  mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.62, 5), branchMat, 0, 0.28, 0, g);
  const twig = mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.22, 5), branchMat, 0, 0.4, 0, g);
  twig.rotation.z = 0.85;
  scene.add(g);
}
arm(1);
arm(-1);

// 赤いバケツ
const hat = new THREE.Group();
mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 24), red, 0, 0, 0, hat);
mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 24), red, 0, 0.16, 0, hat);
const handle = mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 16), red, 0.3, 0.16, 0, hat);
handle.rotation.y = Math.PI / 2;
hat.position.set(0, 2.12, 0);
hat.rotation.set(0.06, 0.2, -0.1);
scene.add(hat);

// 舞う雪
const COUNT = 320;
const pos = new Float32Array(COUNT * 3);
const vel = new Float32Array(COUNT);
const CY = 1.9;
const GR = 1.36;

function place(i, top) {
  const y = top ? CY + GR * 0.72 + Math.random() * 0.28 : CY + (Math.random() * 2 - 1) * GR * 0.92;
  const lim = Math.sqrt(Math.max(0, GR * GR - (y - CY) ** 2));
  const a = Math.random() * Math.PI * 2;
  const rad = Math.sqrt(Math.random()) * lim * 0.94;
  pos[i * 3] = Math.cos(a) * rad;
  pos[i * 3 + 1] = y;
  pos[i * 3 + 2] = Math.sin(a) * rad;
  vel[i] = 0.28 + Math.random() * 0.75;
}
for (let i = 0; i < COUNT; i++) place(i, false);

const flakeGeo = new THREE.BufferGeometry();
flakeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({
  color: 0xffffff, size: 0.045, sizeAttenuation: true,
}));
flakes.frustumCulled = false;
scene.add(flakes);

function resize() {
  const s = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(s, s);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
document.body.style.cssText = 'margin:0;background:#1c2833;display:grid;place-items:center;min-height:100vh';
resize();
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  for (let i = 0; i < COUNT; i++) {
    const y = pos[i * 3 + 1] - vel[i] * dt;
    const x = pos[i * 3] + Math.sin(t * 0.7 + i) * dt * 0.06;
    const z = pos[i * 3 + 2] + Math.cos(t * 0.55 + i * 0.7) * dt * 0.04;
    const dy = y - CY;
    if (y < 0.95 || x * x + dy * dy + z * z > GR * GR) place(i, true);
    else { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
  }
  flakeGeo.attributes.position.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
