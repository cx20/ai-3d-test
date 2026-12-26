import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
if (!canvas) {
  throw new Error('Canvas element not found.');
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4efe8);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(2.8, 1.8, 3.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.85, 0);
controls.minDistance = 1.5;
controls.maxDistance = 10;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// Lighting
const ambientLight = new THREE.HemisphereLight(0xffffff, 0xd8cfc4, 0.85);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff7eb, 1.6);
dirLight.position.set(3.5, 5.5, 4);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 18;
const d = 3.2;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0xc8dcf8, 0.55);
rimLight.position.set(-4, 2.5, -3);
scene.add(rimLight);

// Ground
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(8, 64),
  new THREE.MeshStandardMaterial({ color: 0xe6dfd5, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Materials
const furMat = new THREE.MeshStandardMaterial({
  color: 0xe59a52,
  roughness: 0.82,
  metalness: 0.02,
});
const creamMat = new THREE.MeshStandardMaterial({
  color: 0xfaf4ec,
  roughness: 0.85,
  metalness: 0.02,
});
const innerEarMat = new THREE.MeshStandardMaterial({
  color: 0xf2b5b8,
  roughness: 0.7,
});
const noseMat = new THREE.MeshStandardMaterial({
  color: 0xe0828b,
  roughness: 0.45,
});
const eyeMat = new THREE.MeshStandardMaterial({
  color: 0x2b5c3f,
  roughness: 0.2,
});
const pupilMat = new THREE.MeshStandardMaterial({
  color: 0x111111,
  roughness: 0.1,
});
const collarMat = new THREE.MeshStandardMaterial({
  color: 0xc94a4a,
  roughness: 0.4,
});
const bellMat = new THREE.MeshStandardMaterial({
  color: 0xf2c94c,
  roughness: 0.25,
  metalness: 0.85,
});
const whiskerMat = new THREE.MeshBasicMaterial({ color: 0x4a433d });

// Cat Root
const cat = new THREE.Group();
scene.add(cat);

const setShadow = (obj, cast = true, receive = false) => {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
  return obj;
};

// Body
const body = setShadow(
  new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 28), furMat)
);
body.scale.set(0.88, 1.12, 1.18);
body.position.set(0, 0.76, -0.05);
cat.add(body);

// Chest patch
const chest = setShadow(
  new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), creamMat)
);
chest.scale.set(0.82, 1.0, 0.65);
chest.position.set(0, 0.78, 0.42);
cat.add(chest);

// Collar & Bell
const collar = setShadow(
  new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 14, 32), collarMat)
);
collar.rotation.x = Math.PI * 0.44;
collar.position.set(0, 1.24, 0.12);
cat.add(collar);

const bell = setShadow(
  new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), bellMat)
);
bell.position.set(0, 1.14, 0.44);
cat.add(bell);

// Head Group
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.56, 0.22);
cat.add(headGroup);

const head = setShadow(
  new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 28), furMat)
);
head.scale.set(1.08, 0.96, 1.0);
headGroup.add(head);

// Muzzle
const muzzle = setShadow(
  new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), creamMat)
);
muzzle.scale.set(1.15, 0.82, 0.9);
muzzle.position.set(0, -0.1, 0.4);
headGroup.add(muzzle);

// Nose
const nose = setShadow(
  new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.065, 3), noseMat)
);
nose.rotation.x = Math.PI * 0.55;
nose.rotation.z = Math.PI;
nose.position.set(0, -0.04, 0.51);
headGroup.add(nose);

// Ears
const earGeo = new THREE.ConeGeometry(0.19, 0.36, 4);
const innerEarGeo = new THREE.ConeGeometry(0.11, 0.22, 4);

[-1, 1].forEach((side) => {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.28, 0.35, -0.02);
  earGroup.rotation.z = -side * 0.32;
  earGroup.rotation.x = 0.1;

  const ear = setShadow(new THREE.Mesh(earGeo, furMat));
  ear.rotation.y = Math.PI * 0.25;
  earGroup.add(ear);

  const innerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
  innerEar.rotation.y = Math.PI * 0.25;
  innerEar.position.set(0, -0.03, 0.045);
  innerEar.scale.set(0.85, 0.85, 0.4);
  earGroup.add(innerEar);

  headGroup.add(earGroup);
});

// Eyes (with eyelid mesh for blinking)
const eyeMeshes = [];
const eyelids = [];

[-1, 1].forEach((side) => {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(side * 0.17, 0.07, 0.39);

  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), eyeMat);
  iris.scale.set(1, 1.05, 0.55);
  eyeGroup.add(iris);

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 16), pupilMat);
  pupil.scale.set(0.55, 1.15, 0.6);
  pupil.position.set(0, 0, 0.032);
  eyeGroup.add(pupil);

  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.082, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    furMat
  );
  lid.rotation.x = -Math.PI * 0.52;
  eyeGroup.add(lid);

  headGroup.add(eyeGroup);
  eyeMeshes.push(eyeGroup);
  eyelids.push(lid);
});

// Whiskers
const whiskerGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6);
whiskerGeo.rotateZ(Math.PI * 0.5);

[-1, 1].forEach((side) => {
  [-0.08, 0, 0.08].forEach((tilt, idx) => {
    const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
    whisker.position.set(side * 0.34, -0.09 + idx * 0.035, 0.4);
    whisker.rotation.y = -side * 0.25;
    whisker.rotation.z = side * tilt;
    headGroup.add(whisker);
  });
});

// Front Legs
const legGeo = new THREE.CapsuleGeometry(0.11, 0.46, 8, 16);
const pawGeo = new THREE.SphereGeometry(0.125, 16, 12);

[-1, 1].forEach((side) => {
  const leg = setShadow(new THREE.Mesh(legGeo, furMat));
  leg.position.set(side * 0.24, 0.36, 0.32);
  cat.add(leg);

  const paw = setShadow(new THREE.Mesh(pawGeo, creamMat));
  paw.scale.set(1, 0.68, 1.25);
  paw.position.set(side * 0.24, 0.08, 0.36);
  cat.add(paw);
});

// Back Haunches
[-1, 1].forEach((side) => {
  const haunch = setShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), furMat)
  );
  haunch.scale.set(0.78, 1.15, 1.15);
  haunch.position.set(side * 0.36, 0.35, -0.26);
  cat.add(haunch);

  const hindPaw = setShadow(new THREE.Mesh(pawGeo, creamMat));
  hindPaw.scale.set(1.05, 0.65, 1.3);
  hindPaw.position.set(side * 0.34, 0.08, -0.08);
  cat.add(hindPaw);
});

// Tail (pivot at base for wagging)
const tailPivot = new THREE.Group();
tailPivot.position.set(0, 0.42, -0.62);
cat.add(tailPivot);

const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0.18, -0.35),
  new THREE.Vector3(0.08, 0.52, -0.58),
  new THREE.Vector3(0.18, 0.85, -0.46),
]);
const tailMesh = setShadow(
  new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.085, 12, false), furMat)
);
tailPivot.add(tailMesh);

// Resize Handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const t = clock.getElapsedTime();

  // Gentle tail sway
  tailPivot.rotation.y = Math.sin(t * 2.1) * 0.35;
  tailPivot.rotation.x = Math.cos(t * 1.3) * 0.08;

  // Subtle head tilt & breathing
  headGroup.rotation.z = Math.sin(t * 0.9) * 0.06;
  headGroup.rotation.y = Math.sin(t * 0.55) * 0.12;
  body.scale.y = 1.12 + Math.sin(t * 2.2) * 0.02;

  // Periodic blink
  const blinkCycle = t % 4.5;
  const blinkAmount =
    blinkCycle > 4.28 ? Math.sin(((blinkCycle - 4.28) / 0.22) * Math.PI) : 0;
  eyelids.forEach((lid) => {
    lid.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.52, 0.15, blinkAmount);
  });

  controls.update();
  renderer.render(scene, camera);
}

animate();
