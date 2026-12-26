import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
if (!canvas) {
  throw new Error('Canvas element not found.');
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f4ef);

const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0.25, 4.6);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.05, 0);
controls.update();

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.4);
keyLight.position.set(2.5, 4.0, 4.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
rimLight.position.set(-3.0, -1.5, -2.5);
scene.add(rimLight);

// Materials (no textures, emoji-inspired colors)
const furMat = new THREE.MeshStandardMaterial({
  color: 0xf4b63f,
  roughness: 0.65,
  metalness: 0.02,
});

const innerEarMat = new THREE.MeshStandardMaterial({
  color: 0xf3a8b8,
  roughness: 0.7,
  metalness: 0.0,
});

const darkMat = new THREE.MeshStandardMaterial({
  color: 0x2b2420,
  roughness: 0.4,
  metalness: 0.05,
});

const noseMat = new THREE.MeshStandardMaterial({
  color: 0xe28b9c,
  roughness: 0.55,
  metalness: 0.0,
});

const catGroup = new THREE.Group();
scene.add(catGroup);

// Head base (slightly wide sphere)
const headGeo = new THREE.SphereGeometry(1.05, 40, 32);
const head = new THREE.Mesh(headGeo, furMat);
head.scale.set(1.14, 0.96, 0.86);
head.castShadow = true;
head.receiveShadow = true;
catGroup.add(head);

// Cheek puffs (subtle volume for emoji silhouette)
const cheekGeo = new THREE.SphereGeometry(0.36, 24, 20);
const leftCheek = new THREE.Mesh(cheekGeo, furMat);
leftCheek.position.set(-0.52, -0.18, 0.62);
leftCheek.scale.set(1.15, 0.85, 0.7);
catGroup.add(leftCheek);

const rightCheek = leftCheek.clone();
rightCheek.position.x = 0.52;
catGroup.add(rightCheek);

// Ears (outer cones + inner pink cones)
function createEar(side) {
  const earGroup = new THREE.Group();

  const outerGeo = new THREE.ConeGeometry(0.46, 0.86, 24);
  const outer = new THREE.Mesh(outerGeo, furMat);
  outer.castShadow = true;
  earGroup.add(outer);

  const innerGeo = new THREE.ConeGeometry(0.27, 0.56, 20);
  const inner = new THREE.Mesh(innerGeo, innerEarMat);
  inner.position.set(0, -0.06, 0.14);
  inner.scale.set(1.0, 1.0, 0.45);
  earGroup.add(inner);

  earGroup.position.set(side * 0.76, 0.86, -0.02);
  earGroup.rotation.z = -side * 0.42;
  earGroup.rotation.x = 0.12;
  return earGroup;
}

catGroup.add(createEar(-1));
catGroup.add(createEar(1));

// Eyes (vertical almond-like capsules)
const eyeGeo = new THREE.CapsuleGeometry(0.095, 0.24, 8, 16);
const leftEye = new THREE.Mesh(eyeGeo, darkMat);
leftEye.position.set(-0.42, 0.08, 0.84);
leftEye.rotation.y = -0.36;
leftEye.scale.set(0.95, 1.0, 0.55);
catGroup.add(leftEye);

const rightEye = new THREE.Mesh(eyeGeo, darkMat);
rightEye.position.set(0.42, 0.08, 0.84);
rightEye.rotation.y = 0.36;
rightEye.scale.set(0.95, 1.0, 0.55);
catGroup.add(rightEye);

// Nose (inverted triangle prism)
const noseGeo = new THREE.ConeGeometry(0.14, 0.15, 3);
const nose = new THREE.Mesh(noseGeo, noseMat);
nose.position.set(0, -0.14, 0.96);
nose.rotation.z = Math.PI;
nose.scale.set(1.25, 0.85, 0.75);
catGroup.add(nose);

// Mouth (omega / w-shaped arcs)
const mouthArcGeo = new THREE.TorusGeometry(0.16, 0.032, 12, 24, Math.PI);
const leftMouth = new THREE.Mesh(mouthArcGeo, darkMat);
leftMouth.position.set(-0.155, -0.25, 0.92);
leftMouth.rotation.z = Math.PI;
leftMouth.rotation.y = -0.14;
catGroup.add(leftMouth);

const rightMouth = new THREE.Mesh(mouthArcGeo, darkMat);
rightMouth.position.set(0.155, -0.25, 0.92);
rightMouth.rotation.z = Math.PI;
rightMouth.rotation.y = 0.14;
catGroup.add(rightMouth);

// Whiskers (3 cylinders per side)
const whiskerGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8);
whiskerGeo.rotateZ(Math.PI / 2);

function createWhiskers(side) {
  const group = new THREE.Group();
  const angles = [0.16, 0.0, -0.16];
  const yOffsets = [-0.04, -0.18, -0.32];

  for (let i = 0; i < 3; i++) {
    const whisker = new THREE.Mesh(whiskerGeo, darkMat);
    whisker.position.set(side * 1.18, yOffsets[i], 0.56);
    whisker.rotation.z = side * angles[i];
    whisker.rotation.y = -side * 0.22;
    group.add(whisker);
  }
  return group;
}

catGroup.add(createWhiskers(-1));
catGroup.add(createWhiskers(1));

// Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
