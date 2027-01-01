import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0xf4efe8);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
camera.position.set(0.72, 1.18, 2.15);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0.02, 0.68, 0.28);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2.05;
controls.minDistance = 1.2;
controls.maxDistance = 5;

function resize() {
  const s = Math.min(innerWidth, innerHeight);
  renderer.setSize(s, s, false);
  canvas.style.cssText = `display:block;width:${s}px;height:${s}px`;
  document.body.style.cssText = 'margin:0;background:#f4efe8;display:grid;min-height:100vh;place-items:center';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

scene.add(new THREE.HemisphereLight(0xfff7ef, 0xb7a28c, 0.7));
const sun = new THREE.DirectionalLight(0xfff1e0, 2.45);
sun.position.set(2.3, 4.5, 1.7);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 10 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd5e4ff, 0.42);
fill.position.set(-2.2, 1.7, 1.8);
scene.add(fill);

const ground = new THREE.Mesh(new THREE.CircleGeometry(5, 40), new THREE.MeshStandardMaterial({ color: 0xe3dbd0, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const mat = (color, roughness = 0.84, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const white = mat(0xf7f4ef, 0.75);
const black = mat(0x1b1b1b, 0.8);
const pink = mat(0xeea3ad, 0.48);
const card = mat(0xc3986a, 0.94);
const yarnMat = mat(0xd3262c, 0.55);
const iris = mat(0xe2b226, 0.2, { emissive: 0x4a3200, emissiveIntensity: 0.35 });
const whisker = mat(0xcfc6b8, 0.45);

function mesh(geo, material, x, y, z, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function contact(x, z, r) {
  const b = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0x2a211c, transparent: true, opacity: 0.16, depthWrite: false }));
  b.rotation.x = -Math.PI / 2;
  b.position.set(x, 0.004, z);
  scene.add(b);
}

const box = new THREE.Group();
scene.add(box);
const W = 1.42, D = 1.16, th = 0.05;
mesh(new THREE.BoxGeometry(W, 0.06, D), card, 0, 0.03, 0, box);
mesh(new THREE.BoxGeometry(th, 0.68, D), card, -W / 2, 0.37, 0, box);
mesh(new THREE.BoxGeometry(th, 0.68, D), card, W / 2, 0.37, 0, box);
mesh(new THREE.BoxGeometry(W, 0.72, th), card, 0, 0.39, -D / 2, box);
mesh(new THREE.BoxGeometry(W, 0.44, th), card, 0, 0.25, D / 2, box);
[[-0.7, 0.5], [0.7, -0.5]].forEach(([x, rz]) => {
  mesh(new THREE.BoxGeometry(0.3, 0.34, 0.018), card, x, 0.8, 0, box).rotation.z = rz;
});
mesh(new THREE.BoxGeometry(0.86, 0.3, 0.018), card, 0, 0.82, -0.64, box).rotation.x = -0.65;
box.traverse((o) => {
  if (o.isMesh) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0x8d6a42 })));
});
contact(0, 0.02, 0.86);

const cat = new THREE.Group();
scene.add(cat);
mesh(new THREE.SphereGeometry(0.32, 24, 16), black, 0, 0.34, -0.02, cat).scale.set(1.4, 0.76, 1.08);
mesh(new THREE.SphereGeometry(0.17, 16, 12), white, 0, 0.38, 0.24, cat).scale.set(1.15, 0.82, 0.72);

const head = new THREE.Group();
head.position.set(0, 0.84, 0.3);
cat.add(head);
mesh(new THREE.SphereGeometry(0.35, 28, 22), white, 0, 0, 0, head).scale.set(1.06, 0.95, 0.98);
mesh(new THREE.SphereGeometry(0.25, 18, 14), black, 0, 0.15, -0.06, head).scale.set(0.92, 0.38, 0.75);
const patch = mesh(new THREE.SphereGeometry(0.16, 16, 12), black, -0.15, 0.05, 0.05, head);
patch.scale.set(0.72, 0.55, 0.5);
const patchR = patch.clone();
patchR.position.x = 0.15;
head.add(patchR);
mesh(new THREE.SphereGeometry(0.11, 14, 10), white, 0, -0.08, 0.26, head).scale.set(1.3, 0.7, 0.72);
mesh(new THREE.SphereGeometry(0.04, 10, 8), pink, 0, -0.03, 0.34, head).scale.set(1.15, 0.62, 0.7);
mesh(new THREE.CapsuleGeometry(0.006, 0.032, 2, 4), black, -0.015, -0.072, 0.34, head).rotation.z = 0.5;
mesh(new THREE.CapsuleGeometry(0.006, 0.032, 2, 4), black, 0.015, -0.072, 0.34, head).rotation.z = -0.5;

function ear(x, tilt) {
  const e = new THREE.Group();
  e.position.set(x, 0.26, -0.02);
  e.rotation.set(-0.22, 0, tilt);
  mesh(new THREE.ConeGeometry(0.11, 0.26, 8), black, 0, 0.07, 0, e);
  mesh(new THREE.ConeGeometry(0.058, 0.13, 8), pink, 0, 0.06, 0.028, e);
  head.add(e);
  return e;
}
const earL = ear(-0.17, 0.36);
const earR = ear(0.17, -0.36);

function eye(x) {
  const g = new THREE.Group();
  g.position.set(x, 0.03, 0.29);
  mesh(new THREE.SphereGeometry(0.066, 14, 12), mat(0xf8f8f8, 0.15), 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(0.039, 12, 10), iris, 0, 0, 0.03, g);
  mesh(new THREE.SphereGeometry(0.015, 8, 6), black, 0, 0, 0.056, g).scale.set(0.48, 1.4, 0.4);
  mesh(new THREE.SphereGeometry(0.01, 6, 6), white, 0.014, 0.015, 0.064, g);
  head.add(g);
  return g;
}
const eyeL = eye(-0.12);
const eyeR = eye(0.12);
for (const s of [-1, 1]) {
  for (let i = -1; i <= 1; i++) {
    mesh(new THREE.CylinderGeometry(0.0035, 0.002, 0.48, 4), whisker, s * 0.15, -0.05 + i * 0.026, 0.3, head).rotation.set(i * 0.2, s * 0.3, s * 1.15);
  }
}
const furGeo = new THREE.ConeGeometry(0.01, 0.06, 4);
for (let i = 0; i < 18; i++) {
  const dir = new THREE.Vector3(Math.sin(i * 2.4), 0.5 + (i % 4) * 0.1, Math.cos(i * 1.7)).normalize();
  if (dir.z > 0.5 && dir.y < 0.4) continue;
  const f = new THREE.Mesh(furGeo, i % 3 === 0 ? black : white);
  f.position.copy(dir).multiplyScalar(0.33);
  f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  f.castShadow = true;
  head.add(f);
}

function paw(x) {
  const p = new THREE.Group();
  p.position.set(x, 0.5, 0.66);
  mesh(new THREE.CapsuleGeometry(0.062, 0.13, 4, 8), white, 0, 0.02, 0.02, p).rotation.x = 1.05;
  mesh(new THREE.SphereGeometry(0.082, 14, 10), white, 0, -0.03, 0.11, p).scale.set(1.05, 0.46, 1.18);
  for (let i = -1; i <= 1; i++) {
    mesh(new THREE.SphereGeometry(0.026, 8, 6), white, i * 0.03, -0.02, 0.17, p).scale.set(0.8, 0.5, 1);
    mesh(new THREE.SphereGeometry(0.014, 6, 6), pink, i * 0.03, -0.03, 0.2, p);
  }
  cat.add(p);
  return p;
}
const pawL = paw(-0.2);
const pawR = paw(0.18);

const yarn = new THREE.Group();
yarn.position.set(0.5, 0.19, 1.08);
scene.add(yarn);
mesh(new THREE.SphereGeometry(0.19, 20, 14), yarnMat, 0, 0, 0, yarn);
for (let i = 0; i < 4; i++) {
  mesh(new THREE.TorusGeometry(0.168, 0.025, 6, 14), yarnMat, 0, 0, 0, yarn).rotation.set(i * 0.9, i * 1.2, i * 0.4);
}
mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.1, -0.02, 0.08), new THREE.Vector3(0.26, -0.08, 0.2),
  new THREE.Vector3(0.38, -0.12, 0.06), new THREE.Vector3(0.48, -0.1, 0.22),
]), 12, 0.01, 5, false), yarnMat, 0, 0, 0, yarn);
contact(0.5, 1.08, 0.2);

const clock = new THREE.Clock();
(function tick() {
  const t = clock.getElapsedTime();
  head.rotation.y = Math.sin(t * 0.5) * 0.22;
  head.rotation.x = Math.sin(t * 0.33) * 0.045;
  head.position.y = 0.84 + Math.sin(t * 1.2) * 0.01;
  const blink = Math.pow(Math.max(0, Math.sin(t * 0.48)), 46);
  eyeL.scale.y = eyeR.scale.y = 1 - blink * 0.9;
  earL.rotation.z = 0.36 + Math.sin(t * 2) * 0.03 + Math.pow(Math.max(0, Math.sin(t * 0.7)), 28) * 0.22;
  earR.rotation.z = -0.36 - Math.sin(t * 1.7) * 0.03;
  pawL.rotation.x = 0.12 + Math.sin(t * 1.6) * 0.1;
  pawR.rotation.x = 0.12 + Math.sin(t * 1.6 + Math.PI) * 0.1;
  yarn.rotation.y = t * 0.28;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
})();
