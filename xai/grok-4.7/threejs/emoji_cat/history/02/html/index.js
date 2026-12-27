import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd5e4f2);

const FOV = 32;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0.22, 0);
controls.minDistance = 2.4;
controls.maxDistance = 14;

scene.add(new THREE.HemisphereLight(0xfff8ee, 0xc9b69a, 0.72));
const key = new THREE.DirectionalLight(0xfffaf3, 1.55);
key.position.set(1.6, 3.4, 4.8);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd7e4ff, 0.38);
fill.position.set(-3.2, 0.6, 2.4);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffe2b0, 0.28);
rim.position.set(0.2, 1.5, -3.5);
scene.add(rim);

const FACE = 0xf4c534;
const STRIPE = 0xc4842c;
const INNER = 0xf3a09a;
const NOSE = 0xe07a68;
const EYE = 0x1a1a1a;
const MOUTH = 0x5a3d30;
const WHISKER = 0xfff8f0;
const HEAD_R = 1.02;

const head = new THREE.Mesh(
  new THREE.SphereGeometry(HEAD_R, 72, 56),
  new THREE.MeshStandardMaterial({ color: FACE, roughness: 0.78, metalness: 0 })
);
scene.add(head);

const furGeo = new THREE.CylinderGeometry(0.0016, 0.0075, 0.072, 5);
furGeo.translate(0, 0.036, 0);
const furMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.86,
  metalness: 0,
});

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function fibDir(i, n) {
  const y = 1 - (i / (n - 1)) * 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = Math.PI * (3 - Math.sqrt(5)) * i;
  return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
}

function hairDirection(dir) {
  const flow = new THREE.Vector3(dir.x * 0.85, -0.72, -0.18);
  if (dir.y > 0.42) flow.set(dir.x * 0.45, -0.22, -0.55);
  if (Math.abs(dir.x) > 0.42 && dir.y < 0.25) {
    flow.set(Math.sign(dir.x) * 1.15, -0.28, 0.02);
  }
  if (dir.y < -0.35) flow.set(dir.x * 0.2, -1.1, 0.05);
  return dir.clone().multiplyScalar(0.62).add(flow.normalize().multiplyScalar(0.75)).normalize();
}

function featureBlocked(dir) {
  const spots = [
    [new THREE.Vector3(-0.33, 0.11, 0.9), 0.2],
    [new THREE.Vector3(0.33, 0.11, 0.9), 0.2],
    [new THREE.Vector3(0, -0.02, 1), 0.13],
    [new THREE.Vector3(0, -0.2, 0.92), 0.15],
  ];
  for (const [p, ang] of spots) {
    if (dir.angleTo(p.normalize()) < ang) return true;
  }
  return false;
}

const yAxis = new THREE.Vector3(0, 1, 0);
const faceCount = 4600;
const faceFur = new THREE.InstancedMesh(furGeo, furMat, faceCount);
const dummy = new THREE.Object3D();
const q = new THREE.Quaternion();
const color = new THREE.Color();
let placed = 0;
const samples = 9000;
for (let i = 0; i < samples && placed < faceCount; i++) {
  const dir = fibDir(i, samples);
  dir.x += (hash(i + 1) - 0.5) * 0.03;
  dir.y += (hash(i + 2) - 0.5) * 0.03;
  dir.normalize();
  if (dir.z < -0.22) continue;
  if (featureBlocked(dir)) continue;
  const hair = hairDirection(dir);
  const len = 0.034 + hash(i + 4) * 0.04;
  const thick = 0.55 + hash(i + 5) * 0.7;
  q.setFromUnitVectors(yAxis, hair);
  dummy.position.copy(dir).multiplyScalar(HEAD_R + 0.004);
  dummy.quaternion.copy(q);
  dummy.rotateY(hash(i + 6) * Math.PI);
  dummy.scale.set(thick, len / 0.072, thick);
  dummy.updateMatrix();
  faceFur.setMatrixAt(placed, dummy.matrix);
  color.setHSL(0.11, 0.72 + hash(i + 7) * 0.12, 0.46 + hash(i + 8) * 0.14);
  faceFur.setColorAt(placed, color);
  placed++;
}
faceFur.count = placed;
faceFur.instanceMatrix.needsUpdate = true;
faceFur.instanceColor.needsUpdate = true;
scene.add(faceFur);

function alignY(obj, yDir, zHint) {
  const y = yDir.clone().normalize();
  const hint = zHint.clone();
  const x = new THREE.Vector3().crossVectors(y, hint);
  if (x.lengthSq() < 1e-8) x.crossVectors(y, new THREE.Vector3(1, 0, 0));
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

function earGeometry(halfW, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(0, height);
  shape.quadraticCurveTo(halfW * 0.92, height * 0.42, halfW * 0.82, 0);
  shape.quadraticCurveTo(0, -0.05, -halfW * 0.82, 0);
  shape.quadraticCurveTo(-halfW * 0.92, height * 0.42, 0, height);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.28,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function addEarFur(group) {
  const count = 520;
  const mesh = new THREE.InstancedMesh(furGeo, furMat, count);
  let n = 0;
  for (let i = 0; i < count; i++) {
    const u = hash(i * 3 + 20);
    const v = hash(i * 3 + 21);
    const y = Math.sqrt(v) * 0.56;
    const half = 0.26 * (1 - y / 0.64);
    const x = (u - 0.5) * 2 * half;
    const front = hash(i + 40) > 0.28;
    const flow = new THREE.Vector3(x * 0.55, 1, front ? 0.28 : -0.22).normalize();
    q.setFromUnitVectors(yAxis, flow);
    const len = 0.028 + hash(i + 50) * 0.034;
    dummy.position.set(x, y + 0.02, front ? 0.1 : -0.09);
    dummy.quaternion.copy(q);
    dummy.scale.set(0.5 + hash(i + 60) * 0.35, len / 0.072, 0.5);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
    color.setHSL(0.105, 0.7, 0.48 + hash(i + 70) * 0.12);
    mesh.setColorAt(n, color);
    n++;
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  group.add(mesh);
}

function addEar(side) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(
    earGeometry(0.3, 0.64, 0.12),
    new THREE.MeshStandardMaterial({ color: FACE, roughness: 0.74 })
  );
  const inner = new THREE.Mesh(
    earGeometry(0.16, 0.36, 0.045),
    new THREE.MeshStandardMaterial({ color: INNER, roughness: 0.52 })
  );
  inner.position.set(0, 0.08, 0.075);
  group.add(outer, inner);
  addEarFur(group);
  const base = new THREE.Vector3(side * 0.46, 0.86, 0.1).normalize().multiplyScalar(HEAD_R * 0.97);
  const tipDir = new THREE.Vector3(side * 0.58, 1.22, -0.02);
  group.position.copy(base);
  alignY(group, tipDir, new THREE.Vector3(side * 0.08, 0.15, 1));
  scene.add(group);
}
addEar(-1);
addEar(1);

function addStripe(x0, y0, x1, y1, lift, radius) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = THREE.MathUtils.lerp(x0, x1, t);
    const y = THREE.MathUtils.lerp(y0, y1, t) + Math.sin(t * Math.PI) * 0.035;
    pts.push(new THREE.Vector3(x, y, 0.62).normalize().multiplyScalar(HEAD_R + lift));
  }
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, radius, 6, false),
    new THREE.MeshStandardMaterial({ color: STRIPE, roughness: 0.5 })
  );
  scene.add(mesh);
}
addStripe(-0.035, 0.4, 0.035, 0.78, 0.09, 0.034);
addStripe(-0.1, 0.46, -0.4, 0.74, 0.088, 0.03);
addStripe(0.1, 0.46, 0.4, 0.74, 0.088, 0.03);

function addEye(side) {
  const dir = new THREE.Vector3(side * 0.34, 0.1, 0.88).normalize();
  const pos = dir.clone().multiplyScalar(HEAD_R + 0.03);
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 28, 20),
    new THREE.MeshStandardMaterial({ color: EYE, roughness: 0.22, metalness: 0.04 })
  );
  eye.scale.set(0.72, 1.18, 0.38);
  eye.position.copy(pos);
  eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  eye.rotateZ(side * 0.22);
  scene.add(eye);
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 })
  );
  shine.position.copy(pos).add(dir.clone().multiplyScalar(0.07)).add(new THREE.Vector3(-side * 0.035, 0.055, 0));
  scene.add(shine);
}
addEye(-1);
addEye(1);

const noseShape = new THREE.Shape();
noseShape.moveTo(0, -0.085);
noseShape.quadraticCurveTo(0.1, 0.0, 0.062, 0.07);
noseShape.quadraticCurveTo(0, 0.1, -0.062, 0.07);
noseShape.quadraticCurveTo(-0.1, 0.0, 0, -0.085);
const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
  depth: 0.07,
  bevelEnabled: true,
  bevelThickness: 0.018,
  bevelSize: 0.012,
  bevelSegments: 2,
});
noseGeo.translate(0, 0, -0.03);
const nose = new THREE.Mesh(
  noseGeo,
  new THREE.MeshStandardMaterial({ color: NOSE, roughness: 0.42 })
);
const noseDir = new THREE.Vector3(0, -0.03, 1).normalize();
nose.position.copy(noseDir).multiplyScalar(HEAD_R + 0.075);
nose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), noseDir);
scene.add(nose);

const mouthPts = [];
for (let i = 0; i <= 32; i++) {
  const t = i / 32;
  const x = (t - 0.5) * 0.38;
  const y = -0.2 + Math.cos(t * Math.PI * 4) * 0.046;
  mouthPts.push(new THREE.Vector3(x, y, 0.74).normalize().multiplyScalar(HEAD_R + 0.078));
}
scene.add(new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 40, 0.015, 6, false),
  new THREE.MeshStandardMaterial({ color: MOUTH, roughness: 0.42 })
));

function addWhiskers(side) {
  const specs = [
    { y: 0.08, tipY: 0.42 },
    { y: -0.02, tipY: 0.02 },
    { y: -0.12, tipY: -0.38 },
  ];
  for (const spec of specs) {
    const origin = new THREE.Vector3(side * 0.32, spec.y, 0.8)
      .normalize()
      .multiplyScalar(HEAD_R + 0.09);
    const tip = new THREE.Vector3(side * 2.2, spec.tipY, 0.42);
    const mid = origin.clone().lerp(tip, 0.48);
    mid.z += 0.18;
    const curve = new THREE.CatmullRomCurve3([origin, mid, tip]);
    scene.add(new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.0085, 5, false),
      new THREE.MeshStandardMaterial({ color: WHISKER, roughness: 0.35 })
    ));
  }
}
addWhiskers(-1);
addWhiskers(1);

const FIT_H = 1.7;
const FIT_W = 2.42;
function frame(keepDirection) {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const dist = Math.max(FIT_H / th, FIT_W / (th * aspect)) * 1.08;
  const offset = camera.position.clone().sub(controls.target);
  if (!keepDirection || offset.lengthSq() < 1e-6) offset.set(0, 0.08, 1);
  offset.setLength(dist);
  camera.position.copy(controls.target).add(offset);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
frame(false);
window.addEventListener('resize', () => frame(true));

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
