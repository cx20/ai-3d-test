import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd7d1c8);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
const target = new THREE.Vector3(0, 0.1, 0);
camera.position.set(0, 0.22, 9);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.copy(target);
controls.minDistance = 3.6;
controls.maxDistance = 18;

scene.add(new THREE.HemisphereLight(0xfff7ee, 0x6d5c54, 0.46));
const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(3.1, 4.4, 5.2);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd5e2ff, 0.26);
fill.position.set(-4.2, 1.1, 2.4);
scene.add(fill);

const R = 1.46;
const mat = (color, roughness = 0.66) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading: true });

const faceMat = mat(0xffcc4d, 0.72);
const innerEarMat = mat(0xf09968, 0.64);
const stripeMat = mat(0xe08a2c, 0.68);
const eyeMat = mat(0x141414, 0.4);
const noseMat = mat(0xe07a3a, 0.52);
const lineMat = mat(0x5c3c28, 0.56);

scene.add(new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), faceMat));

function frontBasis(dir) {
  const z = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z);
  if (x.lengthSq() < 1e-8) x = new THREE.Vector3(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

function triPrism(width, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(0, height * 0.5);
  shape.lineTo(width * 0.5, -height * 0.5);
  shape.lineTo(-width * 0.5, -height * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function addEar(side) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(triPrism(1.02, 1.22, 0.26), faceMat));
  const inner = new THREE.Mesh(triPrism(0.56, 0.68, 0.08), innerEarMat);
  inner.position.set(0, -0.1, 0.17);
  group.add(inner);
  const n = new THREE.Vector3(0.62 * side, 1.28, 0.22).normalize();
  const zHint = new THREE.Vector3(0.12 * side, -0.2, 1);
  let x = new THREE.Vector3().crossVectors(n, zHint);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  let z = new THREE.Vector3().crossVectors(x, n).normalize();
  if (z.z < 0) {
    x.negate();
    z.negate();
  }
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, z));
  group.position.copy(n.multiplyScalar(R + 0.5));
  scene.add(group);
}

addEar(-1);
addEar(1);

function addStripe(dx, dy, dz, tx, ty) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.04, 0.46, 3), stripeMat);
  const n = new THREE.Vector3(dx, dy, dz).normalize();
  const hint = new THREE.Vector3(tx, ty, 0);
  const tangent = hint.sub(n.clone().multiplyScalar(hint.dot(n))).normalize();
  const x = new THREE.Vector3().crossVectors(tangent, n).normalize();
  const z = new THREE.Vector3().crossVectors(x, tangent).normalize();
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, tangent, z));
  mesh.position.copy(n.multiplyScalar(R + 0.1));
  scene.add(mesh);
}

addStripe(0, 0.8, 0.7, 0, -1);
addStripe(-0.34, 0.72, 0.66, -0.5, -1);
addStripe(0.34, 0.72, 0.66, 0.5, -1);

function addEye(side) {
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), eyeMat);
  eye.scale.set(0.96, 1.24, 0.9);
  const n = new THREE.Vector3(0.4 * side, 0.05, 0.96).normalize();
  eye.quaternion.copy(frontBasis(n));
  eye.position.copy(n.multiplyScalar(R + 0.2));
  scene.add(eye);
}

addEye(-1);
addEye(1);

const nose = new THREE.Mesh(new THREE.IcosahedronGeometry(0.125, 0), noseMat);
nose.scale.set(1.2, 0.86, 0.82);
{
  const n = new THREE.Vector3(0, -0.24, 0.98).normalize();
  nose.quaternion.copy(frontBasis(n));
  nose.position.copy(n.multiplyScalar(R + 0.16));
  scene.add(nose);
}

{
  const mouth = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, 0.06, 0),
    new THREE.Vector3(-0.26, -0.15, 0.02),
    new THREE.Vector3(-0.1, 0.0, 0.03),
    new THREE.Vector3(0, 0.11, 0.04),
    new THREE.Vector3(0.1, 0.0, 0.03),
    new THREE.Vector3(0.26, -0.15, 0.02),
    new THREE.Vector3(0.38, 0.06, 0),
  ]);
  mouth.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.042, 3, false), lineMat));
  const n = new THREE.Vector3(0, -0.58, 0.86).normalize();
  mouth.quaternion.copy(frontBasis(n));
  mouth.position.copy(n.multiplyScalar(R + 0.12));
  scene.add(mouth);
}

function addWhisker(ox, oy, oz, tx, ty, tz) {
  const origin = new THREE.Vector3(ox, oy, oz).normalize().multiplyScalar(R + 0.12);
  const tip = new THREE.Vector3(tx, ty, tz);
  const dir = new THREE.Vector3().subVectors(tip, origin);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.011, len, 3), lineMat);
  mesh.position.copy(origin).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  scene.add(mesh);
}

addWhisker(-0.78, 0.04, 0.78, -2.62, 0.34, 1.38);
addWhisker(-0.84, -0.15, 0.72, -2.78, -0.06, 1.3);
addWhisker(-0.74, -0.34, 0.68, -2.5, -0.52, 1.2);
addWhisker(0.78, 0.04, 0.78, 2.62, 0.34, 1.38);
addWhisker(0.84, -0.15, 0.72, 2.78, -0.06, 1.3);
addWhisker(0.74, -0.34, 0.68, 2.5, -0.52, 1.2);

const FIT = 3.2;

function fitDistance() {
  const v = THREE.MathUtils.degToRad(camera.fov);
  const h = 2 * Math.atan(Math.tan(v * 0.5) * camera.aspect);
  return FIT / Math.sin(Math.min(v, h) * 0.5);
}

function resize() {
  const w = window.innerWidth;
  const h = Math.max(window.innerHeight, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  const need = fitDistance();
  const offset = camera.position.clone().sub(controls.target);
  if (offset.length() < need) camera.position.copy(controls.target).add(offset.setLength(need));
}

window.addEventListener('resize', resize);
resize();

(function tick() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
})();
