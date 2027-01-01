import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9d7ee);
scene.fog = new THREE.Fog(0xb9d7ee, 16, 40);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(6, 3.2, 8.5);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.9, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.04;

scene.add(new THREE.HemisphereLight(0xeaf4ff, 0xc5d2b8, 0.9));

const sun = new THREE.DirectionalLight(0xfff4e5, 1.4);
sun.position.set(8, 12, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 30;
sun.shadow.camera.left = -8;
sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8;
sun.shadow.camera.bottom = -8;
scene.add(sun);

const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.92 });
const coalMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.55 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff7a18, roughness: 0.5 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.7 });
const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.55 });

const snowman = new THREE.Group();
scene.add(snowman);

const r1 = 1.05;
const r2 = 0.74;
const r3 = 0.5;
const y1 = r1;
const y2 = y1 + r1 + r2 - 0.32;
const y3 = y2 + r2 + r3 - 0.2;

function snowball(radius, y) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), snowMat);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  snowman.add(mesh);
}

function coal(x, y, z, s = 0.05) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), coalMat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  snowman.add(mesh);
}

snowball(r1, y1);
snowball(r2, y2);
snowball(r3, y3);

coal(-0.16, y3 + 0.08, 0.4, 0.05);
coal(0.16, y3 + 0.08, 0.4, 0.05);

for (let i = -2; i <= 2; i++) {
  const t = i / 2;
  coal(t * 0.16, y3 - 0.14 - Math.abs(t) * 0.035, 0.4, 0.028);
}

coal(0, y2 + 0.22, 0.66, 0.05);
coal(0, y2 - 0.02, 0.7, 0.055);
coal(0, y2 - 0.26, 0.64, 0.05);

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 20), carrotMat);
nose.position.set(0, y3 - 0.02, 0.52);
nose.rotation.x = Math.PI / 2;
nose.castShadow = true;
snowman.add(nose);

function arm(side) {
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.15, 8), woodMat);
  stick.position.set(side * (r2 + 0.38), y2 + 0.18, 0);
  stick.rotation.z = side * -0.95;
  stick.castShadow = true;
  snowman.add(stick);

  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.28, 6), woodMat);
  twig.position.set(side * (r2 + 0.78), y2 + 0.5, 0.04);
  twig.rotation.z = side * 0.15;
  twig.rotation.x = 0.7;
  twig.castShadow = true;
  snowman.add(twig);
}
arm(-1);
arm(1);

const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 32), hatMat);
brim.position.set(0, y3 + 0.36, 0);
brim.castShadow = true;
snowman.add(brim);

const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.36, 32), hatMat);
crown.position.set(0, y3 + 0.56, 0);
crown.castShadow = true;
snowman.add(crown);

const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 12, 28), scarfMat);
scarf.position.set(0, y3 - r3 + 0.06, 0);
scarf.rotation.x = Math.PI / 2.15;
scarf.castShadow = true;
snowman.add(scarf);

const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.035), scarfMat);
tail.position.set(0.14, y3 - r3 - 0.14, 0.26);
tail.rotation.z = 0.2;
tail.castShadow = true;
snowman.add(tail);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(18, 64),
  new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
