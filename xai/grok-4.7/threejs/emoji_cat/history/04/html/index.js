import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe7eef5);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
camera.position.set(0, 0.32, 7.6);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 0.28, 0);
controls.minDistance = 3.4;
controls.maxDistance = 16;

const R = 1.52;
const mat = (color, roughness = 0.62) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness, metalness: 0.02 });

const faceMat = mat(0xffcc4d);
const innerMat = mat(0xf0a090, 0.7);
const stripeMat = mat(0xe39a2d, 0.66);
const eyeMat = mat(0x1c1c1c, 0.45);
const noseMat = mat(0xe07a62, 0.55);
const lineMat = mat(0x5c4636, 0.58);

scene.add(new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), faceMat));

function onSurface(x, y, lift = 0.08) {
  const seat = R * 0.94;
  const z = Math.sqrt(Math.max(0.05, seat * seat - x * x - y * y));
  return new THREE.Vector3(x, y, z + lift);
}

function addEar(sign) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.32, 3), faceMat);
  outer.scale.z = 0.4;
  outer.rotation.y = Math.PI;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 3), innerMat);
  inner.position.set(0, -0.08, 0.12);
  inner.scale.z = 0.5;
  inner.rotation.y = Math.PI;
  g.add(outer, inner);
  g.position.set(sign * 0.8, 1.4, 0.04);
  g.rotation.set(-0.1, sign * 0.12, -sign * 0.48);
  scene.add(g);
}
addEar(1);
addEar(-1);

function addStripe(x, y, zRot, len) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, len, 0.1), stripeMat);
  m.position.copy(onSurface(x, y, 0.1));
  m.rotation.set(-0.42, 0, zRot);
  scene.add(m);
}
addStripe(0, 0.98, 0, 0.58);
addStripe(-0.34, 0.82, 0.58, 0.46);
addStripe(0.34, 0.82, -0.58, 0.46);

function addEye(sign) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.21, 6, 5), eyeMat);
  m.position.copy(onSurface(sign * 0.46, 0.26, 0.16));
  m.scale.set(1.05, 1.16, 0.7);
  scene.add(m);
}
addEye(1);
addEye(-1);

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 3), noseMat);
nose.position.copy(onSurface(0, -0.04, 0.14));
nose.rotation.set(Math.PI / 2, Math.PI, 0);
scene.add(nose);

const mouth = new THREE.Mesh(
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, -0.26, 0.02),
      new THREE.Vector3(-0.2, -0.46, 0.05),
      new THREE.Vector3(-0.1, -0.5, 0.06),
      new THREE.Vector3(0, -0.32, 0.08),
      new THREE.Vector3(0.1, -0.5, 0.06),
      new THREE.Vector3(0.2, -0.46, 0.05),
      new THREE.Vector3(0.34, -0.26, 0.02),
    ]),
    14,
    0.036,
    3,
    false
  ),
  lineMat
);
mouth.position.copy(onSurface(0, -0.38, 0.12));
mouth.position.x = 0;
scene.add(mouth);

function addWhisker(sign, dy, ang) {
  const len = 1.22;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.014, len, 4), lineMat);
  const cheek = onSurface(sign * 0.58, -0.2 + dy, 0.08);
  m.position.set(
    cheek.x + sign * Math.cos(ang) * len * 0.5,
    cheek.y + Math.sin(ang) * len * 0.5,
    cheek.z
  );
  m.rotation.z = -sign * (Math.PI / 2 - ang);
  scene.add(m);
}
for (const s of [1, -1]) {
  addWhisker(s, 0.14, 0.34);
  addWhisker(s, 0.0, 0.02);
  addWhisker(s, -0.14, -0.32);
}

scene.add(new THREE.AmbientLight(0xfff4e6, 0.4));
scene.add(new THREE.HemisphereLight(0xfffaf2, 0x93a8be, 0.42));
const key = new THREE.DirectionalLight(0xffffff, 1.65);
key.position.set(3.2, 4.4, 5.6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xc5d4ff, 0.28);
fill.position.set(-4, 0.5, 3);
scene.add(fill);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
resize();
window.addEventListener('resize', resize);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
