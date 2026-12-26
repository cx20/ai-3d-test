import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---- constants ----------------------------------------------------
const A = 1.0, B = 1.08, C = 0.92;          // head ellipsoid semi-axes
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

const FACE   = new THREE.Color(0xffcc4d);   // emoji yellow
const STRIPE = new THREE.Color(0xf4900c);   // darker orange
const INNER  = new THREE.Color(0xf4900c);   // inner ear
const NOSE   = new THREE.Color(0xf4900c);   // nose
const DARK   = new THREE.Color(0x292f33);   // eyes / mouth / whiskers

// ---- helpers ------------------------------------------------------
// surface point + outward normal on the head ellipsoid for a direction
function surf(dir) {
  const s = dir.clone().normalize();
  const p = new THREE.Vector3(A * s.x, B * s.y, C * s.z);
  const n = new THREE.Vector3(s.x / A, s.y / B, s.z / C).normalize();
  return { p, n };
}

function colorAt(p) {
  const yn = p.y / B;
  const xn = p.x / A;
  if (p.z > 0.35 && yn > 0.26 && yn < 0.74) {
    const d = Math.min(Math.abs(xn), Math.abs(xn - 0.30), Math.abs(xn + 0.30));
    if (d < 0.055) return STRIPE;
  }
  return FACE;
}

// ---- scene / renderer ---------------------------------------------
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f5f8);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 0.6));
const key = new THREE.DirectionalLight(0xffffff, 0.9);
key.position.set(1.2, 1.6, 2.0);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.35);
fill.position.set(-1.5, 0.5, 1.0);
scene.add(fill);

const root = new THREE.Group();
scene.add(root);

// ---- head base (gives colour where fur is sparse) -----------------
const headGeo = new THREE.SphereGeometry(0.985, 64, 48);
headGeo.scale(A, B, C);
{
  const pos = headGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const c = colorAt(v);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  headGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
const headMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.0 });
root.add(new THREE.Mesh(headGeo, headMat));

// ---- fur accumulation ---------------------------------------------
const furMatrices = [];
const furColors = [];
const furGeo = new THREE.ConeGeometry(0.013, 1, 4, 1, true);
furGeo.translate(0, 0.5, 0);          // root at origin, tip at +Y
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

function addHair(root3, dir, len, color) {
  if (dir.lengthSq() < 1e-8) return;
  _q.setFromUnitVectors(UP, dir.clone().normalize());
  _s.set(1, len, 1);
  _m.compose(root3, _q, _s);
  furMatrices.push(_m.clone());
  furColors.push(color);
}

// feature footprints to keep clear of fur
const dEyeL  = new THREE.Vector3(-0.32, 0.16, 0.90);
const dEyeR  = new THREE.Vector3(0.32, 0.16, 0.90);
const dNose  = new THREE.Vector3(0.0, -0.08, 1.0);
const dMouth = new THREE.Vector3(0.0, -0.26, 0.90);
const skips = [
  { p: surf(dEyeL).p,  r: 0.26 },
  { p: surf(dEyeR).p,  r: 0.26 },
  { p: surf(dNose).p,  r: 0.17 },
  { p: surf(dMouth).p, r: 0.34 },
];
function buried(p) {
  for (const s of skips) if (p.distanceTo(s.p) < s.r) return true;
  return false;
}

// head fur via Fibonacci sampling
{
  const N = 42000;
  const GA = Math.PI * (3 - Math.sqrt(5));
  const nose = new THREE.Vector3(0, -0.1, C * 0.9);
  for (let i = 0; i < N; i++) {
    const yy = 1 - (i + 0.5) / N * 2;
    const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
    const phi = i * GA;
    const sx = Math.cos(phi) * rr, sz = Math.sin(phi) * rr, sy = yy;
    const p = new THREE.Vector3(A * sx, B * sy, C * sz);
    if (buried(p)) continue;
    const n = new THREE.Vector3(sx / A, sy / B, sz / C).normalize();

    // flow: tangent component of "away from nose"
    const v = new THREE.Vector3().subVectors(p, nose).normalize();
    let tang = v.sub(n.clone().multiplyScalar(v.dot(n)));
    if (tang.lengthSq() < 1e-6) {
      tang = new THREE.Vector3(0, 1, 0).sub(n.clone().multiplyScalar(n.y));
    }
    tang.normalize();

    const jitter = new THREE.Vector3(
      Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5
    ).multiplyScalar(0.22);
    const dir = n.clone().multiplyScalar(1.0).add(tang.multiplyScalar(0.35)).add(jitter);

    const len = 0.055 + Math.random() * 0.045;
    addHair(p, dir, len, colorAt(p));
  }
}

// ---- ears ---------------------------------------------------------
const matFace  = new THREE.MeshStandardMaterial({ color: FACE,  roughness: 0.85 });
const matInner = new THREE.MeshStandardMaterial({ color: INNER, roughness: 0.8 });
const matNose  = new THREE.MeshStandardMaterial({ color: NOSE,  roughness: 0.7 });
const matDark  = new THREE.MeshStandardMaterial({ color: DARK,  roughness: 0.6 });

const outerConeGeo = new THREE.ConeGeometry(0.42, 0.85, 4, 1, false);
outerConeGeo.translate(0, 0.425, 0);
const innerConeGeo = new THREE.ConeGeometry(0.24, 0.6, 4, 1, false);
innerConeGeo.translate(0, 0.3, 0);

const insideHead = (p) =>
  (p.x * p.x) / (A * A) + (p.y * p.y) / (B * B) + (p.z * p.z) / (C * C) < 1.0;

function makeEar(side) {
  const ear = new THREE.Group();
  const outer = new THREE.Mesh(outerConeGeo, matFace);
  ear.add(outer);
  const inner = new THREE.Mesh(innerConeGeo, matInner);
  inner.position.set(0, 0.05, 0.06);
  ear.add(inner);

  ear.position.set(side * 0.46, 0.66, 0.05);
  ear.quaternion.setFromUnitVectors(UP, new THREE.Vector3(side * 0.42, 1, 0.12).normalize());
  ear.scale.set(1, 1, 0.42);
  ear.updateMatrix();
  root.add(ear);

  // ear fur sampled on the outer cone's lateral surface (local space)
  const R = 0.42, H = 0.85;
  const nmat = new THREE.Matrix3().getNormalMatrix(ear.matrix);
  const apexDir = new THREE.Vector3(0, 1, 0).transformDirection(ear.matrix).normalize();
  const COUNT = 3200;
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random() * 0.95;
    const theta = Math.random() * Math.PI * 2;
    const r = R * (1 - u);
    const y = u * H;
    const lp = new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));
    // keep the inner ear (front-centre) clear
    if (lp.z > 0.02 && r < 0.3 && y > 0.08 && y < 0.6) continue;
    const ln = new THREE.Vector3(Math.cos(theta), R / H, Math.sin(theta)).normalize();

    const wp = lp.clone().applyMatrix4(ear.matrix);
    if (insideHead(wp)) continue;
    const wn = ln.clone().applyMatrix3(nmat).normalize();

    const jitter = new THREE.Vector3(
      Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5
    ).multiplyScalar(0.2);
    const dir = wn.clone().add(apexDir.clone().multiplyScalar(0.4)).add(jitter);
    addHair(wp, dir, 0.04 + Math.random() * 0.03, FACE);
  }
}
makeEar(-1);
makeEar(1);

// ---- build the fur InstancedMesh ----------------------------------
{
  const count = furMatrices.length;
  const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 });
  const fur = new THREE.InstancedMesh(furGeo, furMat, count);
  fur.frustumCulled = false;
  for (let i = 0; i < count; i++) {
    fur.setMatrixAt(i, furMatrices[i]);
    fur.setColorAt(i, furColors[i]);
  }
  fur.instanceMatrix.needsUpdate = true;
  if (fur.instanceColor) fur.instanceColor.needsUpdate = true;
  root.add(fur);
}

// ---- face parts ---------------------------------------------------
function place(obj, dir, out) {
  const { p, n } = surf(dir);
  obj.position.copy(p).addScaledVector(n, out);
  obj.quaternion.setFromUnitVectors(Z, n);   // local +Z -> outward
}

// eyes (tall black ovals)
const eyeGeo = new THREE.SphereGeometry(1, 24, 18);
for (const d of [dEyeL, dEyeR]) {
  const eye = new THREE.Mesh(eyeGeo, matDark);
  eye.scale.set(0.095, 0.15, 0.07);
  place(eye, d, 0.03);
  root.add(eye);
}

// nose (small downward triangle sitting on the muzzle)
{
  const noseGroup = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.085, 3), matNose);
  cone.rotation.x = Math.PI;      // apex points down (local -Y)
  cone.scale.z = 0.5;             // flatten against the face
  noseGroup.add(cone);
  place(noseGroup, dNose, 0.02);
  root.add(noseGroup);
}

// ω mouth + philtrum, built in the local tangent plane
{
  const mouth = new THREE.Group();
  const tubeMat = matDark;
  const arc = (cx, cy, r) => {
    const pts = [];
    const seg = 24;
    for (let i = 0; i <= seg; i++) {
      const t = Math.PI + (Math.PI) * (i / seg);  // lower half
      pts.push(new THREE.Vector3(cx + r * Math.cos(t), cy + r * Math.sin(t), 0));
    }
    return new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, 0.012, 6, false),
      tubeMat
    );
  };
  mouth.add(arc(-0.085, 0.015, 0.085));
  mouth.add(arc(0.085, 0.015, 0.085));
  // philtrum (nose down to the ω meeting point)
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.13, 0),
        new THREE.Vector3(0, 0.015, 0),
      ]), 8, 0.012, 6, false),
    tubeMat
  );
  mouth.add(stem);
  place(mouth, dMouth, 0.02);
  root.add(mouth);
}

// whiskers (extend well past the silhouette)
{
  const wGeo = new THREE.CylinderGeometry(0.004, 0.016, 1, 6);
  wGeo.translate(0, 0.5, 0);
  for (const side of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      const { p, n } = surf(new THREE.Vector3(side * 0.55, -0.05 + k * 0.1, 0.6));
      const dir = new THREE.Vector3(side * 1.0, k * 0.22, 0.12).normalize();
      const w = new THREE.Mesh(wGeo, matDark);
      w.position.copy(p).addScaledVector(n, 0.01);
      w.quaternion.setFromUnitVectors(UP, dir);
      w.scale.set(1, 0.9, 1);
      root.add(w);
    }
  }
}

// ---- framing ------------------------------------------------------
const box = new THREE.Box3().setFromObject(root);
const size = new THREE.Vector3();
const center = new THREE.Vector3();
box.getSize(size);
box.getCenter(center);

function requiredDistance() {
  const fov = camera.fov * Math.PI / 180;
  const dv = (size.y / 2) / Math.tan(fov / 2);
  const dh = (size.x / 2) / (Math.tan(fov / 2) * camera.aspect);
  return Math.max(dv, dh) * 1.18 + size.z / 2;
}

controls.target.copy(center);
const dist0 = requiredDistance();
camera.position.set(center.x, center.y + size.y * 0.05, center.z + dist0);
camera.updateProjectionMatrix();
controls.minDistance = dist0 * 0.4;
controls.maxDistance = dist0 * 3.0;
controls.update();

// ---- resize -------------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  // keep whiskers in frame on narrow (portrait) windows
  const need = requiredDistance();
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
  if (dir.length() < need) {
    camera.position.copy(controls.target).add(dir.setLength(need));
  }
  controls.update();
});

// ---- render loop --------------------------------------------------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
