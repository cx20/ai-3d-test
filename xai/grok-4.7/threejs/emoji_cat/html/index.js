import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COLOR = {
  face: 0xffcc4d,
  innerEar: 0xf4a0a0,
  eye: 0x2b2b2b,
  highlight: 0xffffff,
  nose: 0xe25d6a,
  mouth: 0x6d4c41,
  whisker: 0xb08968,
};

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f7fb);

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0.85, 0.32, 4.6);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.05, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.4;
controls.maxDistance = 12;
controls.update();

scene.add(new THREE.AmbientLight(0xffffff, 0.62));
const key = new THREE.DirectionalLight(0xffffff, 0.55);
key.position.set(1.6, 2.4, 4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xfff6ea, 0.22);
fill.position.set(-2.2, -0.4, 3.2);
scene.add(fill);

const cat = new THREE.Group();
scene.add(cat);

function lambert(color) {
  return new THREE.MeshLambertMaterial({ color });
}

const faceMat = lambert(COLOR.face);
const innerEarMat = lambert(COLOR.innerEar);
const eyeMat = lambert(COLOR.eye);
const highlightMat = lambert(COLOR.highlight);
const noseMat = lambert(COLOR.nose);
const mouthMat = lambert(COLOR.mouth);
const whiskerMat = lambert(COLOR.whisker);

const head = new THREE.Mesh(new THREE.SphereGeometry(1.18, 48, 32), faceMat);
head.scale.set(1.05, 0.96, 0.88);
cat.add(head);

function addEar(side) {
  const ear = new THREE.Group();
  ear.position.set(side * 0.68, 0.96, -0.04);
  ear.rotation.x = -0.16;
  ear.rotation.z = side * -0.4;

  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.76, 3), faceMat);
  outer.rotation.y = Math.PI;
  ear.add(outer);

  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3), innerEarMat);
  inner.rotation.y = Math.PI;
  inner.position.set(0, -0.05, 0.07);
  ear.add(inner);

  cat.add(ear);
}
addEar(-1);
addEar(1);

const eyeGeo = new THREE.SphereGeometry(0.17, 24, 16);
const shineGeo = new THREE.SphereGeometry(0.045, 12, 8);

function addEye(side) {
  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.scale.set(0.82, 1.12, 0.48);
  eye.position.set(side * 0.42, 0.16, 1.05);
  eye.rotation.z = side * -0.14;
  cat.add(eye);

  const shine = new THREE.Mesh(shineGeo, highlightMat);
  shine.position.set(side * 0.42 - 0.05, 0.23, 1.14);
  cat.add(shine);
}
addEye(-1);
addEye(1);

const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 3), noseMat);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, -0.02, 1.16);
cat.add(nose);

const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8), mouthMat);
stem.position.set(0, -0.14, 1.14);
cat.add(stem);

for (const side of [-1, 1]) {
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.016, 8, 18, Math.PI),
    mouthMat
  );
  arc.rotation.z = Math.PI;
  arc.position.set(side * 0.1, -0.2, 1.13);
  cat.add(arc);
}

const whiskerGeo = new THREE.CylinderGeometry(0.012, 0.007, 1.02, 6);
whiskerGeo.translate(0, 0.51, 0);
const whiskers = [
  { y: 0.02, droop: -0.28 },
  { y: -0.1, droop: 0.02 },
  { y: -0.22, droop: 0.26 },
];
for (const side of [-1, 1]) {
  for (const item of whiskers) {
    const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
    whisker.rotation.z = side === 1
      ? -Math.PI / 2 - item.droop
      : Math.PI / 2 + item.droop;
    whisker.position.set(side * 0.7, item.y, 0.98);
    cat.add(whisker);
  }
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

resize();
window.addEventListener('resize', resize);
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
