import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---- renderer ---------------------------------------------------------------
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

// ---- scene / camera ---------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x5b6b78);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ---- lights -----------------------------------------------------------------
const key = new THREE.DirectionalLight(0xffffff, 3.0);
key.position.set(2, 3, 4);
scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0x404048, 1.3));
scene.add(new THREE.AmbientLight(0xffffff, 0.3));

// ---- palette (emoji colours) ------------------------------------------------
const COL = {
  face:   0xffc83d,  // yellow
  ear:    0xffc83d,
  inner:  0xe88e3a,  // orange
  stripe: 0xe8932c,  // orange
  eye:    0x2b2b2b,  // black
  nose:   0xc87a5e,  // tan-pink
  mouth:  0x5a3a22,  // dark brown
  whisk:  0x4a4642,  // dark grey
};

const R = 1.2; // head radius
const group = new THREE.Group();
scene.add(group);

const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.75, metalness: 0.0 });

// ---- head (low-poly sphere, big triangles) ----------------------------------
const head = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 1), mat(COL.face));
group.add(head);

// ---- helper: orient an object on the head surface at front-view (x,y) -------
const worldUp = new THREE.Vector3(0, 1, 0);
function placeOnSurface(obj, x, y, lift = 0) {
  const z = Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  const p = new THREE.Vector3(x, y, z);
  const n = p.clone().normalize();
  let right = new THREE.Vector3().crossVectors(worldUp, n);
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(n, right).normalize();
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n));
  obj.position.copy(p).addScaledVector(n, lift);
  group.add(obj);
  return obj;
}

// ---- helper: solid rod between two world points (whiskers) ------------------
function makeRod(root, tip, radius, color) {
  const dir = new THREE.Vector3().subVectors(tip, root);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 4), mat(color));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.position.copy(root).addScaledVector(dir, 0.5);
  group.add(mesh);
}
function surfacePoint(x, y) {
  const z = Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  return new THREE.Vector3(x, y, z);
}

// ---- ears (flattened 3-sided cones; front silhouette = triangle) ------------
function makeEar(side) {
  const ear = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.42 * R, 0.62 * R, 3), mat(COL.ear));
  outer.scale.z = 0.4;
  ear.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.22 * R, 0.34 * R, 3), mat(COL.inner));
  inner.scale.z = 0.4;
  inner.position.set(0, -0.02 * R, 0.14 * R);
  ear.add(inner);
  ear.position.set(side * 0.62 * R, 0.78 * R, 0.25 * R);
  ear.rotation.z = -side * 0.35;
  group.add(ear);
}
makeEar(1);
makeEar(-1);

// ---- forehead stripes -------------------------------------------------------
for (const sx of [-0.24 * R, 0, 0.24 * R]) {
  const stripe = new THREE.Mesh(new THREE.ConeGeometry(0.075 * R, 0.3 * R, 3), mat(COL.stripe));
  stripe.scale.z = 0.35;
  placeOnSurface(stripe, sx, 0.56 * R, 0.0);
}

// ---- eyes (squashed low-poly spheres) ---------------------------------------
for (const ex of [-0.4 * R, 0.4 * R]) {
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 * R, 1), mat(COL.eye));
  eye.scale.set(0.85, 1.25, 0.85);
  placeOnSurface(eye, ex, 0.12 * R, 0.02 * R);
}

// ---- nose (small 3-sided cone pointing down) --------------------------------
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1 * R, 0.13 * R, 3), mat(COL.nose));
nose.geometry.rotateZ(Math.PI); // apex down
placeOnSurface(nose, 0, -0.1 * R, 0.02 * R);

// ---- mouth (two half-torus arcs forming the ω / U-U) ------------------------
for (const mx of [-0.1 * R, 0.1 * R]) {
  const archGeo = new THREE.TorusGeometry(0.1 * R, 0.03 * R, 4, 6, Math.PI);
  archGeo.rotateZ(Math.PI); // open upward (∪)
  const arch = new THREE.Mesh(archGeo, mat(COL.mouth));
  placeOnSurface(arch, mx, -0.34 * R, 0.02 * R);
}

// ---- whiskers ---------------------------------------------------------------
for (const s of [1, -1]) {
  const rootY = [0.02 * R, -0.1 * R, -0.22 * R];
  const tipY  = [0.16 * R, -0.1 * R, -0.36 * R];
  for (let i = 0; i < 3; i++) {
    const root = surfacePoint(s * 0.5 * R, rootY[i]);
    const tip = new THREE.Vector3(s * 1.15 * R, tipY[i], root.z);
    makeRod(root, tip, 0.015 * R, COL.whisk);
  }
}

// ---- framing (fit ears & whisker tips; recompute on resize) -----------------
function frameCamera(reset) {
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3(); box.getSize(size);
  const center = new THREE.Vector3(); box.getCenter(center);
  const fov = camera.fov * Math.PI / 180;
  const distH = (size.y / 2) / Math.tan(fov / 2);
  const distW = (size.x / 2) / (Math.tan(fov / 2) * camera.aspect);
  const dist = Math.max(distH, distW) * 1.12 + size.z / 2;
  const dir = reset
    ? new THREE.Vector3(0, 0, 1)
    : camera.position.clone().sub(controls.target).normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.near = dist / 100;
  camera.far = dist * 10;
  camera.updateProjectionMatrix();
  controls.update();
}
frameCamera(true);

// ---- resize -----------------------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  renderer.setSize(window.innerWidth, window.innerHeight);
  frameCamera(false);
});

// ---- loop -------------------------------------------------------------------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
