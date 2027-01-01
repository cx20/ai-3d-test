import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe7f2);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;
controls.target.set(0, 0.12, 0);
controls.minDistance = 3.2;
controls.maxDistance = 24;

scene.add(new THREE.AmbientLight(0xfff8ee, 0.7));
const key = new THREE.DirectionalLight(0xfff3e2, 1.3);
key.position.set(2.6, 4.4, 5.2);
scene.add(key);
const fill = new THREE.DirectionalLight(0xd5e2ff, 0.4);
fill.position.set(-4.2, 1.2, 2.4);
scene.add(fill);
const bounce = new THREE.DirectionalLight(0xffe4c4, 0.34);
bounce.position.set(0.4, -3.2, 3.4);
scene.add(bounce);

const YARN = 0xffcc4d, STRIPE = 0xd88a28, PINK = 0xf3a8b8;
const EYE = 0x2a2118, NOSE = 0xee8f9e, MOUTH = 0x5c4032, WHISK = 0xfff8ee;
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0 });
const cat = new THREE.Group();
scene.add(cat);

const loopGeo = new THREE.TorusGeometry(0.078, 0.032, 5, 8);
const dummy = new THREE.Object3D();
const tmp = new THREE.Vector3();

function loops(list, color, scale = 1) {
  const mesh = new THREE.InstancedMesh(loopGeo, mat(color), list.length);
  mesh.frustumCulled = false;
  list.forEach((p, i) => {
    const n = p.n;
    dummy.position.copy(p.pos);
    dummy.up.copy(Math.abs(n.y) > 0.92 ? tmp.set(1, 0, 0) : tmp.set(0, 1, 0));
    dummy.lookAt(p.pos.x + n.x, p.pos.y + n.y, p.pos.z + n.z);
    dummy.rotateZ(p.twist || 0);
    dummy.scale.setScalar((p.s || 1) * scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  cat.add(mesh);
}

function onFace(x, y, lift) {
  const R = 1.16;
  const z = Math.sqrt(Math.max(0.05, R * R - x * x - y * y));
  return new THREE.Vector3(x, y, z + lift);
}

const face = [];
for (let lat = 0; lat < 18; lat++) {
  const phi = ((lat + 0.5) / 18) * Math.PI;
  const y = Math.cos(phi), rad = Math.sin(phi);
  const count = Math.max(7, Math.round((2 * Math.PI * rad * 1.08) / 0.155));
  for (let i = 0; i < count; i++) {
    const th = (i / count) * Math.PI * 2 + lat * 0.42;
    const n = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad);
    face.push({ pos: n.clone().multiplyScalar(1.08), n, twist: lat * 0.55, s: 0.9 + (i % 4) * 0.04 });
  }
}
cat.add(new THREE.Mesh(new THREE.SphereGeometry(0.98, 28, 20), mat(YARN)));
loops(face, YARN);

function ear(sign) {
  const g = new THREE.Group();
  g.position.set(sign * 0.5, 0.9, 0.16);
  g.rotation.z = -sign * 0.5;
  const front = [], pink = [];
  for (let row = 0; row < 6; row++) {
    const t = row / 5, y = 0.02 + t * 1.08, half = 0.34 * (1 - t * 0.92);
    const cols = Math.max(1, 5 - row);
    for (let c = 0; c < cols; c++) {
      const x = cols === 1 ? 0 : (c / (cols - 1) - 0.5) * 2 * half;
      front.push(new THREE.Vector3(x, y, 0.05));
      if (row < 5) front.push(new THREE.Vector3(x * 0.65, y, -0.07));
    }
  }
  for (let row = 0; row < 4; row++) {
    const t = row / 3, y = 0.22 + t * 0.55, half = 0.14 * (1 - t * 0.75);
    for (let c = 0; c < (row === 3 ? 1 : 2); c++) {
      pink.push(new THREE.Vector3(row === 3 ? 0 : (c - 0.5) * 2 * half, y, 0.13));
    }
  }
  const addLayer = (pts, color, s) => {
    const mesh = new THREE.InstancedMesh(loopGeo, mat(color), pts.length);
    mesh.frustumCulled = false;
    pts.forEach((p, i) => {
      dummy.position.copy(p);
      dummy.rotation.set(0, 0, i * 0.7);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    g.add(mesh);
  };
  addLayer(front, YARN, 0.72);
  addLayer(pink, PINK, 0.5);
  cat.add(g);
}
ear(1); ear(-1);

const stripes = [];
[-0.2, 0, 0.2].forEach((x) => {
  for (let i = 0; i < 3; i++) {
    const p = onFace(x, 0.4 + i * 0.16, 0.14);
    stripes.push({ pos: p, n: tmp.set(x, 0.4 + i * 0.16, 1).normalize().clone(), twist: 0.4, s: 1.12 });
  }
});
loops(stripes, STRIPE);

function eye(sign) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat(EYE));
  m.scale.set(1.02, 1.3, 0.62);
  m.position.copy(onFace(sign * 0.4, 0.06, 0.2));
  m.rotation.z = -sign * 0.12;
  cat.add(m);
}
eye(1); eye(-1);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mat(NOSE));
nose.scale.set(1.15, 0.78, 0.72);
nose.position.copy(onFace(0, -0.18, 0.24));
cat.add(nose);

function tube(pts, radius, color, seg = 12) {
  cat.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, radius, 5, false),
    mat(color)
  ));
}
const mouth = [];
for (let i = 0; i <= 20; i++) {
  const t = i / 20;
  mouth.push(onFace((t - 0.5) * 0.66, -0.4 + Math.cos(t * Math.PI * 4) * 0.085, 0.22));
}
tube(mouth, 0.03, MOUTH, 16);
tube([onFace(0, -0.23, 0.22), onFace(0, -0.32, 0.22)], 0.026, MOUTH, 4);

function whiskers(sign) {
  [[-0.02, 0.22], [-0.14, -0.02], [-0.26, -0.28]].forEach(([y, tip]) => {
    tube([
      onFace(sign * 0.66, y, 0.2),
      new THREE.Vector3(sign * 1.38, y + tip * 0.35, 1.14),
      new THREE.Vector3(sign * 2.2, y + tip, 0.9)
    ], 0.02, WHISK, 8);
  });
}
whiskers(1); whiskers(-1);

function resize() {
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
function fitFront() {
  resize();
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const tanH = tanV * camera.aspect;
  camera.position.set(0, 0.2, Math.max(1.85 / (tanV * 0.84), 1.05 + 2.35 / (tanH * 0.84)));
  controls.update();
}
fitFront();
window.addEventListener('resize', resize);
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
