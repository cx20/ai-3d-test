import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc96a4a);
scene.fog = new THREE.Fog(0xc96a4a, 16, 36);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
camera.position.set(0.35, 2.25, 7.3);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.15, 2.15, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 3.2;
controls.maxDistance = 14;

scene.add(new THREE.AmbientLight(0xffd0b0, 0.42));
scene.add(new THREE.HemisphereLight(0xffb080, 0x9aa8b8, 0.65));
const sun = new THREE.DirectionalLight(0xff9448, 1.45);
sun.position.set(-7, 5.5, 3);
sun.castShadow = true;
scene.add(sun);

const sunDisk = new THREE.Mesh(
  new THREE.SphereGeometry(1.1, 20, 12),
  new THREE.MeshBasicMaterial({ color: 0xffb15e })
);
sunDisk.position.set(-9, 4.2, -14);
scene.add(sunDisk);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(22, 48),
  new THREE.MeshLambertMaterial({ color: 0xf2f5f8 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function mound(x, z, rx, ry, color) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 12),
    new THREE.MeshLambertMaterial({ color })
  );
  m.scale.set(rx, ry, rx);
  m.position.set(x, ry * 0.15, z);
  m.receiveShadow = true;
  scene.add(m);
}
mound(-6, -4, 4.2, 0.7, 0xd7c4a4);
mound(6.5, -6, 5, 0.8, 0xe6d3b0);
mound(-1.2, 1.4, 1.3, 0.22, 0xf7fbff);
mound(1.6, 0.8, 1.1, 0.18, 0xf7fbff);

const white = new THREE.MeshLambertMaterial({ color: 0xf7fbff });
const black = new THREE.MeshLambertMaterial({ color: 0x161616 });
const man = new THREE.Group();
const rb = 1.05, rm = 0.75, rh = 0.5;
const yb = rb;
const ym = yb + rb + rm - 0.32;
const yh = ym + rm + rh - 0.2;

function ball(y, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22), white);
  m.position.y = y;
  m.castShadow = m.receiveShadow = true;
  return m;
}
man.add(ball(yb, rb), ball(ym, rm), ball(yh, rh));

for (const x of [-0.15, 0.15]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), black);
  eye.position.set(x, yh + 0.08, rh - 0.01);
  man.add(eye);
}
for (let i = 0; i < 5; i++) {
  const t = -1 + i * 0.5;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), black);
  dot.position.set(t * 0.12, yh - 0.14 - Math.abs(t) * 0.03, rh * 0.9);
  man.add(dot);
}

const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.065, 0.4, 10),
  new THREE.MeshLambertMaterial({ color: 0xf07818 })
);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, yh - 0.02, rh + 0.16);
nose.castShadow = true;
man.add(nose);

for (const y of [-0.18, 0.05, 0.28]) {
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), black);
  button.position.set(0, ym + y, rm * 0.92);
  man.add(button);
}

const scarfMat = new THREE.MeshLambertMaterial({ color: 0x2e8b46 });
const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 18), scarfMat);
scarf.rotation.x = Math.PI / 2.15;
scarf.position.y = yh - rh + 0.06;
const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.07), scarfMat);
tail.position.set(0.32, yh - rh - 0.16, 0.22);
tail.rotation.z = 0.35;
man.add(scarf, tail);

const red = new THREE.MeshLambertMaterial({ color: 0xc62828 });
const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.1, 18), red);
brim.position.y = yh + rh - 0.06;
const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 0.48, 18), red);
cap.position.y = yh + rh + 0.16;
const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), red);
pom.position.y = yh + rh + 0.44;
man.add(brim, cap, pom);

const wood = new THREE.MeshLambertMaterial({ color: 0x6a4324 });
function arm(side) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.05, 7), wood);
  stick.rotation.z = side * 1.05;
  stick.position.set(side * 0.48, 0.05, 0.05);
  const twigA = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.34, 6), wood);
  twigA.position.set(side * 0.82, 0.28, 0.08);
  twigA.rotation.z = side * 0.15;
  const twigB = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.28, 6), wood);
  twigB.position.set(side * 0.7, 0.02, 0.16);
  twigB.rotation.set(0.7, 0, side * 1.3);
  g.add(stick, twigA, twigB);
  g.position.set(side * (rm - 0.02), ym + 0.12, 0);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
man.add(arm(-1), arm(1));
man.position.set(-0.55, 0, 0);
scene.add(man);

const tree = new THREE.Group();
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.55, 8), wood);
trunk.position.y = 0.28;
tree.add(trunk);
const leafMat = new THREE.MeshLambertMaterial({ color: 0x1f6b34 });
[[0.82, 1.05, 0.85], [0.64, 0.9, 1.55], [0.46, 0.75, 2.15], [0.28, 0.55, 2.7]]
  .forEach(([r, h, y]) => {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafMat);
    leaf.position.y = y;
    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, 0.22, 9), white);
    capSnow.position.y = y + h * 0.32;
    tree.add(leaf, capSnow);
  });
tree.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
tree.position.set(1.45, 0, -0.15);
scene.add(tree);

function resize() {
  const s = Math.min(innerWidth, innerHeight);
  renderer.setSize(s, s);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
