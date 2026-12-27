import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b18);
scene.fog = new THREE.Fog(0x0a1024, 18, 42);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
camera.position.set(2.35, 1.55, 6.4);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.35, 0);
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

scene.add(new THREE.AmbientLight(0x8ea4d8, 0.28));
const moon = new THREE.DirectionalLight(0xc5d4ff, 0.85);
moon.position.set(-6, 10, 4);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.camera.near = 1;
moon.shadow.camera.far = 28;
moon.shadow.camera.left = -8;
moon.shadow.camera.right = 8;
moon.shadow.camera.top = 8;
moon.shadow.camera.bottom = -8;
scene.add(moon);

const lanternLight = new THREE.PointLight(0xffb15a, 18, 9, 2);
lanternLight.position.set(1.15, 0.42, 1.05);
lanternLight.castShadow = true;
scene.add(lanternLight);
scene.add(new THREE.HemisphereLight(0x1a2748, 0x1c140c, 0.35));

function mesh(geometry, color, opts = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.02,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  if (opts.pos) m.position.set(...opts.pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  if (opts.scale) m.scale.set(...opts.scale);
  return m;
}

const ground = mesh(
  new THREE.CircleGeometry(16, 64),
  0xf4f7ff,
  { roughness: 0.95, receiveShadow: true, castShadow: false, rot: [-Math.PI / 2, 0, 0] }
);
scene.add(ground);

const snowman = new THREE.Group();
scene.add(snowman);

const bottom = mesh(new THREE.SphereGeometry(1.05, 48, 32), 0xf7fbff, { pos: [0, 1.05, 0], roughness: 0.86 });
const middle = mesh(new THREE.SphereGeometry(0.78, 48, 32), 0xf8fcff, { pos: [0, 2.42, 0], roughness: 0.84 });
const head = mesh(new THREE.SphereGeometry(0.52, 48, 32), 0xffffff, { pos: [0, 3.42, 0], roughness: 0.8 });
snowman.add(bottom, middle, head);

const buttons = [2.05, 2.42, 2.78];
for (const y of buttons) {
  snowman.add(mesh(new THREE.SphereGeometry(0.055, 16, 12), 0x1a120c, { pos: [0, y, 0.74], roughness: 0.4 }));
}

const eyeGeo = new THREE.SphereGeometry(0.055, 16, 12);
snowman.add(
  mesh(eyeGeo, 0x111111, { pos: [-0.16, 3.52, 0.44], roughness: 0.35 }),
  mesh(eyeGeo, 0x111111, { pos: [0.16, 3.52, 0.44], roughness: 0.35 })
);

const nose = mesh(new THREE.ConeGeometry(0.07, 0.42, 12), 0xff7a1a, {
  pos: [0, 3.4, 0.68],
  rot: [Math.PI / 2, 0, 0],
  roughness: 0.55,
});
snowman.add(nose);

const smile = new THREE.Group();
for (let i = 0; i < 5; i++) {
  const a = -0.55 + i * 0.275;
  smile.add(mesh(new THREE.SphereGeometry(0.028, 10, 8), 0x1c140f, {
    pos: [Math.sin(a) * 0.22, -0.08 + Math.cos(a) * 0.04, 0.48],
    roughness: 0.4,
  }));
}
smile.position.set(0, 3.28, 0);
snowman.add(smile);

function branchArm(side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.72, 2.55, 0.05);
  arm.rotation.z = side * -0.85;
  arm.rotation.y = side * 0.15;
  const wood = 0x5a3a22;
  arm.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 8), wood, {
    pos: [0, 0.42, 0],
    rot: [0.15, 0, 0],
    roughness: 0.9,
  }));
  arm.add(mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.38, 6), wood, {
    pos: [side * 0.12, 0.72, 0.08],
    rot: [0.4, 0, side * 0.7],
  }));
  arm.add(mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.32, 6), wood, {
    pos: [side * -0.02, 0.78, -0.06],
    rot: [-0.5, 0, side * -0.45],
  }));
  return arm;
}
snowman.add(branchArm(-1), branchArm(1));

const hat = new THREE.Group();
hat.position.set(0, 3.82, 0);
hat.rotation.z = -0.06;
hat.rotation.x = 0.04;
hat.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.045, 40), 0x0b1a3a, { metalness: 0.35, roughness: 0.35 }));
hat.add(mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.52, 32), 0x0c1d42, {
  pos: [0, 0.28, 0],
  metalness: 0.4,
  roughness: 0.32,
}));
hat.add(mesh(new THREE.TorusGeometry(0.37, 0.035, 10, 32), 0xc4521a, {
  pos: [0, 0.1, 0],
  rot: [Math.PI / 2, 0, 0],
  roughness: 0.55,
}));
snowman.add(hat);

const scarf = new THREE.Group();
scarf.position.set(0, 3.02, 0.02);
scarf.rotation.y = 0.35;
const orange = 0xe85d04;
scarf.add(mesh(new THREE.TorusGeometry(0.4, 0.07, 12, 28, Math.PI * 1.7), orange, {
  rot: [Math.PI / 2, 0, 0.4],
  roughness: 0.7,
}));
scarf.add(mesh(new THREE.BoxGeometry(0.14, 0.55, 0.05), orange, {
  pos: [0.22, -0.28, 0.32],
  rot: [0.15, 0.2, 0.15],
}));
scarf.add(mesh(new THREE.BoxGeometry(0.14, 0.42, 0.05), orange, {
  pos: [0.36, -0.2, 0.28],
  rot: [0.1, -0.3, -0.2],
}));
snowman.add(scarf);

const lantern = new THREE.Group();
lantern.position.set(1.15, 0, 1.05);
const brass = 0xc9893a;
lantern.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), brass, { pos: [0, 0.08, 0], metalness: 0.6, roughness: 0.35 }));
lantern.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 16), 0xffc56a, {
  pos: [0, 0.26, 0],
  emissive: 0xff8a2a,
  emissiveIntensity: 1.4,
  roughness: 0.4,
}));
lantern.add(mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.03, 16), brass, { pos: [0, 0.4, 0], metalness: 0.65, roughness: 0.3 }));
lantern.add(mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 16), brass, {
  pos: [0, 0.46, 0],
  rot: [Math.PI / 2, 0, 0],
  metalness: 0.7,
}));
scene.add(lantern);

const glow = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xffb15a, transparent: true, opacity: 0.28 })
);
glow.position.copy(lanternLight.position);
scene.add(glow);

const starGeo = new THREE.BufferGeometry();
const starCount = 700;
const positions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 22 + Math.random() * 16;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.45;
  positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
  positions[i * 3 + 1] = Math.cos(phi) * r * 0.55 + 6;
  positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
}
starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
  color: 0xfff6d8,
  size: 0.06,
  sizeAttenuation: true,
})));

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  const left = Math.floor((window.innerWidth - size) / 2);
  const top = Math.floor((window.innerHeight - size) / 2);
  renderer.setSize(size, size, false);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.style.position = "absolute";
  canvas.style.left = `${left}px`;
  canvas.style.top = `${top}px`;
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  lanternLight.intensity = 16 + Math.sin(t * 3.2) * 2.2;
  glow.scale.setScalar(1 + Math.sin(t * 3.2) * 0.06);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
