import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f1ea);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(3.6, 2.1, 4.6);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.85, 0);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xfff8ee, 0x8a7564, 1.15));
const key = new THREE.DirectionalLight(0xffffff, 1.7);
key.position.set(4, 7, 3);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(7, 48),
  new THREE.MeshStandardMaterial({ color: 0xe8dccb, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const fur = new THREE.MeshStandardMaterial({ color: 0xf0a15c, roughness: 0.72 });
const cream = new THREE.MeshStandardMaterial({ color: 0xfff6ee, roughness: 0.6 });
const dark = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.7 });
const pink = new THREE.MeshStandardMaterial({ color: 0xff8aa3, roughness: 0.45 });
const ink = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.3 });

const cat = new THREE.Group();
scene.add(cat);

const body = new THREE.Mesh(new THREE.SphereGeometry(0.82, 40, 28), fur);
body.scale.set(1.25, 0.82, 0.72);
body.position.y = 0.72;
body.castShadow = true;
cat.add(body);

const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), cream);
chest.scale.set(0.9, 1.15, 0.65);
chest.position.set(0, 0.58, 0.38);
chest.castShadow = true;
cat.add(chest);

for (const y of [0.12, -0.08, -0.26]) {
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.03, 8, 24), dark);
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1.35, 0.85, 1);
  stripe.position.y = y;
  body.add(stripe);
}

const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 28), fur);
head.position.set(0, 1.42, 0.52);
head.castShadow = true;
cat.add(head);

function ear(x) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 16), fur);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 12), pink);
  inner.position.y = -0.05;
  outer.castShadow = true;
  g.add(outer, inner);
  g.position.set(x, 1.88, 0.46);
  g.rotation.z = x < 0 ? 0.18 : -0.18;
  return g;
}
cat.add(ear(-0.26), ear(0.26));

function eye(x) {
  const g = new THREE.Group();
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), cream);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), ink);
  pupil.scale.set(0.7, 1.25, 1);
  pupil.position.z = 0.055;
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), cream);
  glint.position.set(0.02, 0.03, 0.085);
  g.add(white, pupil, glint);
  g.position.set(x, 1.48, 0.96);
  return g;
}
cat.add(eye(-0.15), eye(0.15));

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), pink);
nose.scale.set(1.15, 0.7, 0.75);
nose.position.set(0, 1.34, 1.0);
cat.add(nose);

const mouth = new THREE.MeshBasicMaterial({ color: 0x5c3b34 });
[-1, 1].forEach((side) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.007, 6, 12, Math.PI), mouth);
  m.rotation.set(Math.PI / 2, 0, side * -0.35);
  m.position.set(side * 0.04, 1.26, 0.99);
  cat.add(m);
});

const whisker = new THREE.LineBasicMaterial({ color: 0x4a342c });
[-1, 1].forEach((side) => {
  for (let i = -1; i <= 1; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.42, i * 0.035, -0.03)
    ]);
    const line = new THREE.Line(geo, whisker);
    line.position.set(side * 0.12, 1.33, 0.98);
    cat.add(line);
  }
});

function leg(x, z, back) {
  const g = new THREE.Group();
  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(back ? 0.12 : 0.11, 0.22, 4, 12), fur);
  limb.position.y = 0.32;
  limb.castShadow = true;
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), cream);
  paw.scale.set(1.05, 0.5, 1.2);
  paw.position.set(0, 0.07, 0.02);
  paw.castShadow = true;
  g.add(limb, paw);
  g.position.set(x, 0, z);
  return g;
}
cat.add(leg(-0.34, 0.38, false), leg(0.34, 0.38, false), leg(-0.4, -0.32, true), leg(0.4, -0.32, true));

const tail = new THREE.Group();
for (let i = 0; i < 9; i++) {
  const t = i / 8;
  const seg = new THREE.Mesh(
    new THREE.SphereGeometry(0.11 - t * 0.04, 12, 10),
    i > 6 ? cream : fur
  );
  seg.position.set(Math.sin(t * 1.1) * 0.28, 0.78 + Math.sin(t * Math.PI) * 0.62, -0.62 - t * 0.48);
  seg.castShadow = true;
  tail.add(seg);
}
cat.add(tail);

function frame() {
  requestAnimationFrame(frame);
  const t = performance.now() * 0.001;
  tail.rotation.y = Math.sin(t * 1.5) * 0.28;
  cat.rotation.y = Math.sin(t * 0.4) * 0.08;
  controls.update();
  renderer.render(scene, camera);
}
frame();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
