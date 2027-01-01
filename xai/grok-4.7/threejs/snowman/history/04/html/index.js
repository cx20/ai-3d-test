import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071022);
scene.fog = new THREE.Fog(0x071022, 22, 48);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
camera.position.set(0.4, 2.2, 8);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.3, 0);
controls.enableDamping = true;
controls.minDistance = 4.2;
controls.maxDistance = 18;

scene.add(new THREE.AmbientLight(0x8eabff, 0.28));
const moon = new THREE.DirectionalLight(0xc9d6ff, 0.55);
moon.position.set(-5, 8, 6);
scene.add(moon);
const lanternLight = new THREE.PointLight(0xff8a2a, 70, 0, 2);
lanternLight.position.set(1.35, 0.42, 1.15);
scene.add(lanternLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(18, 48),
  new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const starGeo = new THREE.SphereGeometry(0.045, 6, 4);
const starMat = new THREE.MeshBasicMaterial({ color: 0xfff6cf });
for (let i = 0; i < 80; i++) {
  const s = new THREE.Mesh(starGeo, starMat);
  const a = Math.random() * Math.PI * 2;
  const r = 9 + Math.random() * 14;
  s.position.set(Math.cos(a) * r, 4 + Math.random() * 12, Math.sin(a) * r - 2);
  s.scale.setScalar(0.45 + Math.random());
  scene.add(s);
}

function add(parent, geo, color, x, y, z, rx = 0, ry = 0, rz = 0, mat = {}) {
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...mat })
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

const man = new THREE.Group();
scene.add(man);
const white = 0xf7fbff;
add(man, new THREE.SphereGeometry(1.12, 32, 24), white, 0, 1.12, 0);
add(man, new THREE.SphereGeometry(0.84, 32, 24), white, 0, 2.68, 0);
add(man, new THREE.SphereGeometry(0.56, 32, 24), white, 0, 3.78, 0);

const eye = new THREE.SphereGeometry(0.055, 12, 8);
add(man, eye, 0x111111, -0.16, 3.9, 0.48);
add(man, eye, 0x111111, 0.16, 3.9, 0.48);
add(man, new THREE.ConeGeometry(0.08, 0.42, 12), 0xff7a18, 0, 3.7, 0.72, Math.PI / 2, 0, 0, { roughness: 0.4 });

const hat = new THREE.Group();
hat.position.set(0, 4.24, -0.02);
hat.rotation.set(-0.06, 0.1, -0.1);
man.add(hat);
const silk = { roughness: 0.25, metalness: 0.55 };
add(hat, new THREE.CylinderGeometry(0.72, 0.72, 0.05, 28), 0x0c1d4d, 0, 0, 0, 0, 0, 0, silk);
add(hat, new THREE.CylinderGeometry(0.38, 0.4, 0.56, 24), 0x0c1d4d, 0, 0.29, 0, 0, 0, 0, silk);
add(hat, new THREE.CylinderGeometry(0.41, 0.41, 0.07, 24), 0xd4af57, 0, 0.08, 0, 0, 0, 0, { roughness: 0.35, metalness: 0.6 });

add(man, new THREE.TorusGeometry(0.4, 0.09, 8, 20), 0xff6500, 0, 3.26, 0.02, 1.25, 0, 0.2, { roughness: 0.55 });
add(man, new THREE.BoxGeometry(0.16, 0.58, 0.07), 0xff6500, 0.28, 2.94, 0.32, 0.2, 0.15, 0.4);
add(man, new THREE.BoxGeometry(0.14, 0.18, 0.06), 0xff6500, 0.38, 2.62, 0.36, 0.45, 0, 0.85);

function arm(side) {
  const g = new THREE.Group();
  g.position.set(side * 0.68, 2.84, 0.02);
  g.rotation.set(0.15, side * 0.3, side * -1.05);
  const wood = 0x6b4423;
  add(g, new THREE.CylinderGeometry(0.04, 0.055, 1.05, 7), wood, 0, 0.46, 0);
  add(g, new THREE.CylinderGeometry(0.02, 0.03, 0.34, 6), wood, 0.02, 0.68, 0, 0, 0, -0.8);
  add(g, new THREE.CylinderGeometry(0.018, 0.026, 0.28, 6), wood, -0.02, 0.78, 0.02, 0.2, 0, 0.65);
  return g;
}
man.add(arm(1), arm(-1));

const lamp = new THREE.Group();
lamp.position.set(1.28, 0, 1.12);
scene.add(lamp);
const iron = { color: 0x2a241c, metalness: 0.65, roughness: 0.4 };
add(lamp, new THREE.CylinderGeometry(0.18, 0.2, 0.05, 12), iron.color, 0, 0.05, 0, 0, 0, 0, iron);
add(lamp, new THREE.CylinderGeometry(0.125, 0.125, 0.28, 10), 0xffb15e, 0, 0.22, 0, 0, 0, 0, {
  emissive: 0xff7418, emissiveIntensity: 1.5, roughness: 0.3
});
add(lamp, new THREE.CylinderGeometry(0.16, 0.16, 0.035, 12), iron.color, 0, 0.38, 0, 0, 0, 0, iron);
add(lamp, new THREE.TorusGeometry(0.07, 0.012, 6, 14), 0xd7c39a, 0, 0.45, 0, Math.PI / 2, 0, 0, { metalness: 0.7, roughness: 0.3 });
add(lamp, new THREE.CircleGeometry(0.62, 24), 0xffc48a, 0, 0.015, 0, -Math.PI / 2, 0, 0, {
  emissive: 0xff8a2a, emissiveIntensity: 0.4, roughness: 1
});

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  document.body.style.cssText = 'margin:0;background:#05070f;display:grid;place-items:center;min-height:100vh';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
