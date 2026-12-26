import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---- renderer / scene / camera -------------------------------------------
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14141f);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 2.5;
controls.maxDistance = 14;

// ---- lights ---------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2e1a, 1.5));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
keyLight.position.set(3.5, 4.5, 5.5);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xfff0dd, 0.9);
fillLight.position.set(-4, 1.5, -2.5);
scene.add(fillLight);

// ---- palette (cat emoji colours) -----------------------------------------
const yellowMat   = new THREE.MeshStandardMaterial({ color: 0xf4c13b, roughness: 0.95, metalness: 0.0 });
const baseMat     = new THREE.MeshStandardMaterial({ color: 0xc9951f, roughness: 1.0,  metalness: 0.0 });
const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xeea0a0, roughness: 1.0,  metalness: 0.0 });
const eyeMat      = new THREE.MeshStandardMaterial({ color: 0x282521, roughness: 0.55, metalness: 0.0 });
const noseMat     = new THREE.MeshStandardMaterial({ color: 0xc66b49, roughness: 0.8,  metalness: 0.0 });
const mouthMat    = new THREE.MeshStandardMaterial({ color: 0x4a3a2e, roughness: 0.85, metalness: 0.0 });
const stripeMat   = new THREE.MeshStandardMaterial({ color: 0xd98a33, roughness: 0.95, metalness: 0.0 });
const whiskerMat  = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.9,  metalness: 0.0 });

// ---- head ellipsoid geometry constants -----------------------------------
const A = 1.15, B = 1.0, C = 0.98;   // half extents (wider than tall)
const STITCH_OUT = 0.08;             // how far a stitch pokes past the surface

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// Point + true outward normal on the base ellipsoid front surface.
function surf(x, y) {
  const z2 = 1 - (x * x) / (A * A) - (y * y) / (B * B);
  const z = C * Math.sqrt(Math.max(0, z2));
  const pos = new THREE.Vector3(x, y, z);
  const n = new THREE.Vector3(x / (A * A), y / (B * B), z / (C * C)).normalize();
  return { pos, n };
}

// extents tracking (for analytic camera framing)
let maxX = 0, topY = -Infinity, botY = Infinity;
function track(v) {
  maxX = Math.max(maxX, Math.abs(v.x));
  topY = Math.max(topY, v.y);
  botY = Math.min(botY, v.y);
}
// seed with head silhouette extremes (incl. stitch bumps)
track(new THREE.Vector3(A + STITCH_OUT, 0, 0));
track(new THREE.Vector3(-(A + STITCH_OUT), 0, 0));
track(new THREE.Vector3(0, B + STITCH_OUT, 0));
track(new THREE.Vector3(0, -(B + STITCH_OUT), 0));

// Seat a facing-+Z mesh on top of the stitch layer, oriented to the normal.
function placeOnSurface(mesh, x, y, lift) {
  const { pos, n } = surf(x, y);
  mesh.position.copy(pos).addScaledVector(n, STITCH_OUT + lift);
  mesh.quaternion.setFromUnitVectors(Z_AXIS, n);
  scene.add(mesh);
  return mesh;
}

// ---- inner darker ellipsoid so stitch gaps read as shadow -----------------
const underHead = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), baseMat);
underHead.scale.set(A * 0.97, B * 0.97, C * 0.97);
scene.add(underHead);

// ---- knitted stitches: instanced V-pairs over the whole ellipsoid ---------
const stitchMatrices = [];
const stitchLen = 0.185;             // stitch size (also sets protrusion depth)
const rows = 22;
for (let i = 0; i < rows; i++) {
  const u = -Math.PI / 2 + Math.PI * (i + 0.5) / rows;   // latitude
  const ringR = A * Math.cos(u);
  const cnt = Math.max(4, Math.round((2 * Math.PI * ringR) / stitchLen));
  const rowOffset = (i % 2) * 0.5;
  for (let j = 0; j < cnt; j++) {
    const v = (2 * Math.PI * (j + rowOffset)) / cnt;      // longitude
    const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
    const pos = new THREE.Vector3(A * cu * cv, B * su, C * cu * sv);
    const n = new THREE.Vector3(pos.x / (A * A), pos.y / (B * B), pos.z / (C * C)).normalize();
    const t = new THREE.Vector3(-A * cu * sv, 0, C * cu * cv).normalize();   // tangent (d/dv)
    const bi = new THREE.Vector3().crossVectors(n, t).normalize();
    for (const s of [-1, 1]) {                            // two halves -> "V"
      const basis = new THREE.Matrix4().makeBasis(t, bi, n);
      basis.setPosition(pos);
      const q = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, s * 0.5);
      const local = new THREE.Matrix4().compose(
        new THREE.Vector3(s * 0.035, 0, 0), q,
        new THREE.Vector3(stitchLen, 0.1, 2 * STITCH_OUT));
      stitchMatrices.push(basis.multiply(local));
    }
  }
}
const stitchMesh = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.5, 8, 6), yellowMat, stitchMatrices.length);
stitchMatrices.forEach((m, i) => stitchMesh.setMatrixAt(i, m));
stitchMesh.instanceMatrix.needsUpdate = true;
stitchMesh.frustumCulled = false;
scene.add(stitchMesh);

// ---- ears (flattened cones sunk into the head) ----------------------------
function buildEar(side) {
  const base = surf(side * 0.52, 0.70);
  const dir = new THREE.Vector3(side * 0.48, 0.90, 0.30).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir);
  const h = 1.1, r = 0.58;

  const outer = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), yellowMat);
  outer.quaternion.copy(q);
  outer.scale.z = 0.45;
  outer.position.copy(base.pos).addScaledVector(dir, h / 2 - 0.25);
  scene.add(outer);

  const inner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.58, h * 0.6, 22), innerEarMat);
  inner.quaternion.copy(q);
  inner.scale.z = 0.28;
  inner.position.copy(base.pos)
    .addScaledVector(dir, (h * 0.6) / 2 - 0.12)
    .addScaledVector(base.n, 0.14);
  scene.add(inner);

  track(base.pos.clone().addScaledVector(dir, h - 0.25));  // ear tip
}
buildEar(-1);
buildEar(1);

// ---- forehead stripes (horizontal yarn dashes) ----------------------------
[[0, 0.52], [-0.27, 0.47], [0.27, 0.47]].forEach(([x, y]) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), stripeMat);
  s.scale.set(0.46, 0.1, 0.12);
  placeOnSurface(s, x, y, 0.1);
});

// ---- eyes -----------------------------------------------------------------
[-0.40, 0.40].forEach((x) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), eyeMat);
  eye.scale.set(0.3, 0.42, 0.24);
  placeOnSurface(eye, x, 0.12, 0.15);
});

// ---- nose -----------------------------------------------------------------
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), noseMat);
nose.scale.set(0.26, 0.18, 0.18);
placeOnSurface(nose, 0, -0.13, 0.14);

// ---- mouth: two upward "U" arcs meeting under the nose (ω) -----------------
const mouth = new THREE.Group();
const mr = 0.16, mt = 0.028;
for (const side of [-1, 1]) {
  const arc = new THREE.Mesh(new THREE.TorusGeometry(mr, mt, 10, 28, Math.PI), mouthMat);
  arc.rotation.z = Math.PI;        // flip arch -> smile (opens upward)
  arc.position.x = side * mr;      // the two arcs share the centre endpoint
  mouth.add(arc);
}
const mb = surf(0, -0.36);
mouth.position.copy(mb.pos).addScaledVector(mb.n, STITCH_OUT + 0.04);
mouth.quaternion.setFromUnitVectors(Z_AXIS, mb.n);
scene.add(mouth);

// ---- whiskers (thin cylinders fanning past the silhouette) ----------------
function buildWhiskers(side) {
  const rows2 = [[0.72, 0.10, 0.32], [0.80, -0.04, 0.0], [0.72, -0.19, -0.30]];
  for (const [x, y, slope] of rows2) {
    const base = surf(side * x, y);
    const dir = new THREE.Vector3(side * 1.0, slope, 0)
      .normalize().addScaledVector(base.n, 0.18).normalize();
    const len = 1.3;
    const inner = base.pos.clone().addScaledVector(base.n, STITCH_OUT);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, len, 8), whiskerMat);
    cyl.quaternion.setFromUnitVectors(Y_AXIS, dir);
    cyl.position.copy(inner).addScaledVector(dir, len / 2);
    scene.add(cyl);
    track(inner.clone().addScaledVector(dir, len));   // whisker tip
  }
}
buildWhiskers(-1);
buildWhiskers(1);

// ---- analytic framing + resize -------------------------------------------
function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  const aspect = w / h;
  camera.aspect = aspect;

  const fov = THREE.MathUtils.degToRad(camera.fov);
  const centerY = (topY + botY) / 2;
  const hH = (topY - botY) / 2;
  const hW = maxX;
  const d = Math.max(hH / Math.tan(fov / 2), hW / (Math.tan(fov / 2) * aspect)) * 1.14 + C;

  camera.position.set(0, centerY, d);
  camera.updateProjectionMatrix();
  controls.target.set(0, centerY, 0);
  controls.update();
}
fit();
window.addEventListener('resize', fit);

// ---- render loop ----------------------------------------------------------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
