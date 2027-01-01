import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.style.cssText = 'margin:0;background:#070b16;overflow:hidden';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b16);
scene.fog = new THREE.Fog(0x070b16, 12, 32);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
camera.position.set(0.1, 1.92, 4.45);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.82, 0);
controls.enableDamping = true;
controls.minDistance = 2.2;
controls.maxDistance = 12;

function resize() {
  const s = Math.min(innerWidth, innerHeight);
  renderer.setSize(s, s, false);
  canvas.style.cssText = `position:absolute;left:${(innerWidth - s) / 2}px;top:${(innerHeight - s) / 2}px;width:${s}px;height:${s}px`;
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

scene.add(new THREE.HemisphereLight(0x243056, 0x09090c, 0.5));
const key = new THREE.DirectionalLight(0xc5d4ff, 1.85);
key.position.set(-3.5, 6.5, 2.5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3 });
key.shadow.camera.updateProjectionMatrix();
key.shadow.bias = -0.0004;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xffe6b0, 3.6);
rim.position.set(2, 3.5, -5);
scene.add(rim);

const moon = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 20), new THREE.MeshBasicMaterial({ color: 0xfff6dc }));
moon.position.set(-2.8, 4.15, -8);
scene.add(moon);
const glow = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.9, 40), new THREE.MeshBasicMaterial({
  color: 0xffefc2, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
}));
glow.position.copy(moon.position);
scene.add(glow);
const starPos = new Float32Array(90 * 3);
for (let i = 0; i < 90; i++) starPos.set([(Math.random() - 0.5) * 16, 2.2 + Math.random() * 5, -4 - Math.random() * 8], i * 3);
const sg = new THREE.BufferGeometry();
sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8eeff, size: 0.03 })));

const stone = new THREE.MeshStandardMaterial({ color: 0x59647a, roughness: 0.9 });
const roofM = new THREE.MeshStandardMaterial({ color: 0x241820, roughness: 0.82 });
const wallM = new THREE.MeshStandardMaterial({ color: 0x34384a, roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0c1016, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 1.28, 0.46), stone);
wall.position.y = 0.64;
wall.castShadow = wall.receiveShadow = true;
scene.add(wall);

function house(x, z, w, d, h) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM);
  b.position.set(x, h / 2, z);
  b.castShadow = b.receiveShadow = true;
  const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, h * 0.5, 4), roofM);
  r.position.set(x, h + h * 0.2, z);
  r.rotation.y = Math.PI / 4;
  r.castShadow = true;
  scene.add(b, r);
}
house(-3.6, -3.2, 2.2, 1.8, 1.35);
house(-0.8, -4.1, 2.8, 2.1, 1.85);
house(2.2, -3.3, 2.3, 1.9, 1.25);
house(4.4, -4.4, 2.6, 2.0, 2.05);

const fur = new THREE.MeshPhysicalMaterial({
  color: 0x0d0d12, roughness: 0.58, metalness: 0.14, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xa9bce0),
});
const rimMat = new THREE.MeshBasicMaterial({ color: 0xd5e2ff, side: THREE.BackSide });
const cat = new THREE.Group();
scene.add(cat);

function mesh(geo, mat, x, y, z, sx = 1, sy = sx, sz = sx) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = true;
  cat.add(m);
  return m;
}
function shell(m, s = 1.08) {
  const r = new THREE.Mesh(m.geometry, rimMat);
  r.position.copy(m.position);
  r.rotation.copy(m.rotation);
  r.scale.copy(m.scale).multiplyScalar(s);
  cat.add(r);
}
const body = mesh(new THREE.SphereGeometry(0.36, 26, 18), fur, 0, 1.86, 0, 1.35, 0.78, 0.7);
const chest = mesh(new THREE.SphereGeometry(0.22, 16, 12), fur, 0.36, 1.74, 0.02, 1.05, 0.88, 0.8);
const hip = mesh(new THREE.SphereGeometry(0.26, 16, 12), fur, -0.38, 1.84, 0, 1, 0.92, 0.78);
const head = mesh(new THREE.SphereGeometry(0.26, 22, 16), fur, 0.78, 2.1, 0.02, 1.05, 0.92, 0.95);
mesh(new THREE.SphereGeometry(0.1, 10, 8), fur, 0.55, 1.96, 0, 0.7, 0.6, 0.6);
[body, chest, hip, head].forEach((m) => shell(m));
mesh(new THREE.SphereGeometry(0.09, 10, 8), fur, 0.98, 2.0, 0.03, 1.1, 0.68, 0.8);
mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a2428 }), 1.08, 2.02, 0.04);

const earG = new THREE.ConeGeometry(0.09, 0.24, 5);
const e1 = mesh(earG, fur, 0.68, 2.32, 0.1);
const e2 = mesh(earG, fur, 0.68, 2.32, -0.08);
e1.rotation.set(-0.15, 0, -0.22);
e2.rotation.set(0.15, 0, -0.22);
shell(e1, 1.12);
shell(e2, 1.12);
const inner = new THREE.MeshStandardMaterial({ color: 0x4a2836, roughness: 0.5 });
mesh(new THREE.ConeGeometry(0.04, 0.11, 4), inner, 0.7, 2.3, 0.1).rotation.copy(e1.rotation);
mesh(new THREE.ConeGeometry(0.04, 0.11, 4), inner, 0.7, 2.3, -0.08).rotation.copy(e2.rotation);

const eyeM = new THREE.MeshStandardMaterial({ color: 0xffc14d, emissive: 0xffb000, emissiveIntensity: 2.1, roughness: 0.18 });
const pupil = new THREE.MeshStandardMaterial({ color: 0x140e00 });
mesh(new THREE.SphereGeometry(0.042, 12, 8), eyeM, 0.94, 2.14, 0.12);
mesh(new THREE.SphereGeometry(0.036, 12, 8), eyeM, 0.92, 2.14, -0.08);
mesh(new THREE.SphereGeometry(0.015, 8, 6), pupil, 0.975, 2.14, 0.13);
mesh(new THREE.SphereGeometry(0.012, 8, 6), pupil, 0.95, 2.14, -0.08);
mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff8e8 }), 0.982, 2.155, 0.138);

for (let i = 0; i < 6; i++) {
  const tuft = mesh(new THREE.ConeGeometry(0.03, 0.1, 4), fur, -0.2 + i * 0.1, 2.12, 0, 1, 1, 0.45);
  tuft.rotation.z = 0.45;
}
const tail = new THREE.Group();
tail.position.set(-0.62, 1.9, 0);
cat.add(tail);
[[0, 0], [-0.05, 0.12], [-0.08, 0.26], [-0.05, 0.4], [0.0, 0.54], [0.06, 0.66]].forEach(([x, y], i) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.08 - i * 0.008, 10, 8), fur);
  s.position.set(x, y, 0);
  s.castShadow = true;
  tail.add(s);
  const o = new THREE.Mesh(s.geometry, rimMat);
  o.position.copy(s.position);
  o.scale.setScalar(1.12);
  tail.add(o);
});

const up = new THREE.Vector3(0, 1, 0);
const wMat = new THREE.MeshStandardMaterial({ color: 0xe6e6f0, roughness: 0.3 });
function whisker(x, y, z, dx, dy, dz) {
  const len = Math.hypot(dx, dy, dz);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0012, len, 4), wMat);
  w.position.set(x + dx / 2, y + dy / 2, z + dz / 2);
  w.quaternion.setFromUnitVectors(up, new THREE.Vector3(dx, dy, dz).normalize());
  cat.add(w);
}
[[0.06, 0.12], [0.0, 0.08], [-0.045, 0.04]].forEach(([dy, dz], i) => {
  whisker(1.05, 2.04 - i * 0.028, 0.04, 0.28, dy, dz);
  whisker(1.03, 2.04 - i * 0.028, -0.01, 0.26, dy, -dz);
});

const legs = [];
function addLeg(x, z, phase) {
  const pivot = new THREE.Group();
  pivot.position.set(x, 1.7, z);
  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 3, 6), fur);
  limb.position.y = -0.18;
  limb.castShadow = true;
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), fur);
  paw.scale.set(1.15, 0.42, 0.78);
  paw.position.set(0.02, -0.37, 0);
  paw.castShadow = true;
  pivot.add(limb, paw);
  cat.add(pivot);
  legs.push({ pivot, phase });
}
addLeg(0.32, 0.1, 0);
addLeg(0.32, -0.1, Math.PI);
addLeg(-0.3, 0.11, Math.PI);
addLeg(-0.3, -0.11, 0);

const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({
  color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false,
}));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 1.292;
blob.scale.y = 0.4;
scene.add(blob);

let prevX = 0;
cat.rotation.y = -0.4;
function tick(now) {
  requestAnimationFrame(tick);
  const t = now * 0.001;
  const x = Math.sin(t * 0.42) * 1.35;
  const dir = Math.cos(t * 0.42) >= 0 ? 1 : -1;
  const amp = 0.18 + Math.abs(Math.cos(t * 0.42)) * 0.48;
  cat.position.set(x, Math.abs(Math.sin(t * 7.5)) * 0.016, 0);
  cat.rotation.y = dir > 0 ? -0.4 : Math.PI + 0.4;
  legs.forEach(({ pivot, phase }) => {
    const s = Math.sin(t * 7.5 + phase);
    pivot.rotation.z = s * amp;
    pivot.position.y = 1.7 + Math.max(0, s) * 0.04;
  });
  tail.rotation.set(0, Math.sin(t * 2.2) * 0.3, Math.sin(t * 3) * 0.05);
  blob.position.x = x;
  glow.lookAt(camera.position);
  controls.target.x += x - prevX;
  camera.position.x += x - prevX;
  prevX = x;
  controls.update();
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);
