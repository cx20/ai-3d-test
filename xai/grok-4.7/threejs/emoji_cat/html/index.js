import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f1ec);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0.35, 0.3, 5.2);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 0.05, 0);

scene.add(new THREE.HemisphereLight(0xfff8ef, 0xe7d7c4, 0.72));
const key = new THREE.DirectionalLight(0xffffff, 1.15);
key.position.set(2.6, 4.2, 3.4);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe0c2, 0.32);
fill.position.set(-3.2, 0.8, 2);
scene.add(fill);

const yellow = new THREE.MeshStandardMaterial({ color: 0xFFCC4D, roughness: 0.62 });
const pinkEar = new THREE.MeshStandardMaterial({ color: 0xF5A3B8, roughness: 0.58 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3A2A22, roughness: 0.35 });
const white = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.2 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xE56B88, roughness: 0.42 });
const mouthMat = new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.5 });
const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x8D6E63, roughness: 0.45 });

const cat = new THREE.Group();
scene.add(cat);

cat.add(new THREE.Mesh(new THREE.SphereGeometry(1.22, 48, 36), yellow));

function addEar(sign) {
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.98, 24), yellow);
  outer.scale.set(0.78, 1, 0.48);
  outer.position.set(sign * 0.74, 1.08, -0.02);
  outer.rotation.set(-0.18, 0, sign * -0.42);
  cat.add(outer);

  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 20), pinkEar);
  inner.scale.set(0.72, 1, 0.4);
  inner.position.set(sign * 0.69, 1.0, 0.2);
  inner.rotation.set(-0.18, 0, sign * -0.42);
  cat.add(inner);
}
addEar(-1);
addEar(1);

function addEye(sign) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 18), eyeMat);
  eye.scale.set(0.9, 1.22, 0.46);
  eye.position.set(sign * 0.46, 0.16, 1.04);
  eye.rotation.z = sign * -0.1;
  cat.add(eye);

  const hi = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), white);
  hi.position.set(sign * 0.46 - 0.07, 0.27, 1.17);
  cat.add(hi);

  const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), white);
  hi2.position.set(sign * 0.46 + 0.07, 0.08, 1.16);
  cat.add(hi2);
}
addEye(-1);
addEye(1);

const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.58, 32, 24), yellow);
muzzle.scale.set(1.2, 0.75, 0.7);
muzzle.position.set(0, -0.32, 0.8);
cat.add(muzzle);

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 3), noseMat);
nose.scale.set(1.15, 1, 0.62);
nose.rotation.set(0, Math.PI / 6, Math.PI);
nose.position.set(0, -0.12, 1.3);
cat.add(nose);

const philtrum = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), mouthMat);
philtrum.position.set(0, -0.28, 1.25);
cat.add(philtrum);

const arcGeo = new THREE.TorusGeometry(0.16, 0.024, 8, 22, Math.PI);
[-1, 1].forEach((sign) => {
  const arc = new THREE.Mesh(arcGeo, mouthMat);
  arc.rotation.set(0.15, sign * -0.35, Math.PI);
  arc.position.set(sign * 0.14, -0.4, 1.18);
  cat.add(arc);
});

function addWhiskers(sign) {
  const origin = new THREE.Vector3(sign * 0.58, -0.08, 1.12);
  [-0.32, 0, 0.3].forEach((tilt) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.007, 0.9, 6), whiskerMat);
    const rotZ = sign < 0 ? Math.PI / 2 - tilt : -Math.PI / 2 + tilt;
    w.rotation.z = rotZ;
    w.position.set(
      origin.x - Math.sin(rotZ) * 0.45,
      origin.y + Math.cos(rotZ) * 0.45,
      origin.z
    );
    cat.add(w);
  });
}
addWhiskers(-1);
addWhiskers(1);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
