import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ec8ee);
scene.fog = new THREE.Fog(0xc9ddb8, 7, 18);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
camera.position.set(1.7, 1.05, 2.9);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.55, 0.15);
controls.enableDamping = true;

const sun = new THREE.DirectionalLight(0xfff1cc, 2.6);
sun.position.set(3.4, 6.2, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { near: 1, far: 16, left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 });
scene.add(sun, new THREE.AmbientLight(0x8eb0d0, 0.35), new THREE.HemisphereLight(0xb9d7ff, 0x6d9148, 0.5));

const M = (c, r = 0.82) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const fur = M(0xc78442), stripe = M(0x5a3016), cream = M(0xf3d7b0);
const put = (g, m, x, y, z, p = scene) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};

put(new THREE.BoxGeometry(6.4, 0.12, 3.2), M(0xc4a06a, 0.7), 0, -0.06, 0.2);
put(new THREE.BoxGeometry(9, 0.08, 8), M(0x6ea34a), 0, -0.16, -2.8);
for (let i = 0; i < 7; i++) put(new THREE.SphereGeometry(0.26 + (i % 3) * 0.07, 10, 8), M(0x3e7a34), -2.2 + i * 0.72, 0.12, -1.5 - (i % 2) * 0.4);
put(new THREE.BoxGeometry(1.35, 0.12, 1.15), M(0x2f6fd6, 0.62), 0, 0.06, 0.15);

const cup = new THREE.Group();
cup.position.set(0.98, 0.12, 0.42);
scene.add(cup);
put(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 16), M(0xf4efe6, 0.35), 0, 0.08, 0, cup);
put(new THREE.CylinderGeometry(0.085, 0.07, 0.09, 14), M(0x6a9a4a, 0.4), 0, 0.1, 0, cup);
put(new THREE.TorusGeometry(0.055, 0.012, 6, 12), M(0xf4efe6, 0.35), 0.13, 0.08, 0, cup).rotation.y = Math.PI / 2;

const cat = new THREE.Group();
scene.add(cat);
const body = put(new THREE.SphereGeometry(0.58, 28, 18), fur, 0, 0.48, 0.05, cat);
body.scale.set(1.05, 0.62, 1.35);
put(new THREE.SphereGeometry(0.28, 16, 12), cream, 0, 0.4, 0.5, cat).scale.set(1.15, 0.65, 0.75);
const head = put(new THREE.SphereGeometry(0.32, 24, 16), fur, 0, 0.82, 0.52, cat);
const ears = [-0.14, 0.14].map((x) => {
  const ear = put(new THREE.ConeGeometry(0.11, 0.2, 7), fur, x, 1.1, 0.46, cat);
  ear.rotation.z = x < 0 ? 0.28 : -0.28;
  put(new THREE.ConeGeometry(0.055, 0.1, 6), M(0xee9a9a), 0, -0.02, 0.02, ear);
  return ear;
});
const eyes = [-0.1, 0.1].map((x) => {
  const e = put(new THREE.SphereGeometry(0.045, 12, 10), M(0xd6e04a, 0.3), x, 0.84, 0.8, cat);
  put(new THREE.SphereGeometry(0.02, 8, 8), M(0x1a120c, 0.4), 0, 0, 0.03, e);
  return e;
});
put(new THREE.SphereGeometry(0.035, 10, 8), M(0xe08998, 0.45), 0, 0.74, 0.82, cat);
[-1, 1].forEach((s) => [0.35, 0.02, -0.3].forEach((rz, i) => {
  const w = put(new THREE.CylinderGeometry(0.0035, 0.0035, 0.36, 4), M(0xf7f1e6, 0.5), s * 0.28, 0.76 - i * 0.04, 0.74, cat);
  w.rotation.set(0, s * -0.45, s * rz);
}));
put(new THREE.SphereGeometry(0.15, 12, 10), fur, -0.22, 0.28, 0.55, cat).scale.set(1.35, 0.5, 0.85);
put(new THREE.SphereGeometry(0.15, 12, 10), fur, 0.22, 0.28, 0.55, cat).scale.set(1.35, 0.5, 0.85);
for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(0.07, 0.018, 0.4), stripe, 0, 0.64, -0.18 + i * 0.14, cat).rotation.x = 0.35;
const tail = put(new THREE.TorusGeometry(0.28, 0.055, 8, 18, Math.PI * 1.25), fur, -0.12, 0.32, -0.22, cat);
tail.rotation.set(1.15, 0.35, 0.55);

function resize() {
  const s = Math.min(innerWidth, innerHeight);
  renderer.setSize(s, s);
  canvas.style.display = 'block';
  canvas.style.margin = '0 auto';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function tick(t) {
  const b = Math.sin(t * 0.0016);
  body.scale.y = 0.62 + b * 0.012;
  head.position.y = 0.82 + b * 0.008;
  tail.rotation.z = 0.55 + Math.sin(t * 0.0011) * 0.12;
  ears.forEach((e, i) => e.rotation.x = Math.sin(t * 0.001 + i) * 0.04);
  const blink = Math.sin(t * 0.0022) > 0.985 ? 0.08 : 1;
  eyes.forEach((e) => e.scale.y = blink);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
