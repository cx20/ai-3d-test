import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4efe6);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.4;
controls.maxDistance = 14;
controls.target.set(0, 0.2, 0);

const HEAD = 1.02;
const cat = new THREE.Group();
scene.add(cat);

scene.add(new THREE.AmbientLight(0xfff6ea, 0.42));
scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd9c2a2, 0.72));
const key = new THREE.DirectionalLight(0xffffff, 1.45);
key.position.set(2.4, 3.6, 5.2);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe4c4, 0.48);
fill.position.set(-3.2, 1.1, 2.4);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 0.32);
rim.position.set(-0.4, 2.2, -3.4);
scene.add(rim);

const yarn = new THREE.MeshStandardMaterial({ color: 0xffcc4d, roughness: 0.94, metalness: 0 });
const yarnDeep = new THREE.MeshStandardMaterial({ color: 0xe2ae36, roughness: 0.96, metalness: 0 });
const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xd9842e, roughness: 0.92, metalness: 0 });
const stripeMat = new THREE.MeshStandardMaterial({ color: 0x8a5528, roughness: 0.78, metalness: 0 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.38, metalness: 0.02 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xe07a34, roughness: 0.58, metalness: 0 });
const threadMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.72, metalness: 0 });

cat.add(new THREE.Mesh(new THREE.SphereGeometry(HEAD - 0.012, 48, 36), yarnDeep));

const stitchGeo = new THREE.TorusGeometry(0.034, 0.016, 5, 8, Math.PI * 1.5);
stitchGeo.rotateX(Math.PI / 2);
const stitchMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 });

const dummy = new THREE.Object3D();
const matrices = [];
const colors = [];
const yarnColor = new THREE.Color(0xffcc4d);
const rows = 36;
for (let i = 0; i < rows; i++) {
  const theta = ((i + 0.5) / rows) * Math.PI;
  const ring = Math.sin(theta);
  const count = Math.max(1, Math.round(ring * 42));
  for (let j = 0; j < count; j++) {
    const phi = ((j + (i % 2) * 0.5) / count) * Math.PI * 2;
    const normal = new THREE.Vector3(
      Math.sin(theta) * Math.sin(phi),
      Math.cos(theta),
      Math.sin(theta) * Math.cos(phi)
    );
    const jitter = 0.004 * Math.sin(i * 2.7 + j * 1.9);
    dummy.position.copy(normal).multiplyScalar(HEAD + 0.016 + jitter);
    const tangent = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi));
    if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
    tangent.normalize();
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize();
    dummy.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, normal, bitangent));
    dummy.rotateY(i * 0.45 + j * 0.62);
    dummy.scale.setScalar(0.9 + 0.12 * (0.5 + 0.5 * Math.sin(i * 1.7 + j * 2.2)));
    dummy.updateMatrix();
    matrices.push(dummy.matrix.clone());
    const col = yarnColor.clone();
    col.offsetHSL(0.012 * Math.sin(i * 0.8 + j), -0.04, 0.045 * Math.sin(j * 1.3 + i * 0.6));
    colors.push(col);
  }
}

const stitches = new THREE.InstancedMesh(stitchGeo, stitchMat, matrices.length);
for (let i = 0; i < matrices.length; i++) {
  stitches.setMatrixAt(i, matrices[i]);
  stitches.setColorAt(i, colors[i]);
}
stitches.instanceMatrix.needsUpdate = true;
stitches.instanceColor.needsUpdate = true;
stitches.frustumCulled = false;
cat.add(stitches);

function shellPoint(x, y, z, lift) {
  return new THREE.Vector3(x, y, z).normalize().multiplyScalar(HEAD + lift);
}

function faceObject(object, normal) {
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal.clone().normalize());
}

function makeEar(side) {
  const group = new THREE.Group();
  const outer = new THREE.Shape();
  outer.moveTo(0, 0.66);
  outer.lineTo(-0.34, -0.02);
  outer.quadraticCurveTo(0, 0.1, 0.34, -0.02);
  outer.closePath();
  const outerGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 8
  });
  outerGeo.translate(0, 0, -0.09);
  group.add(new THREE.Mesh(outerGeo, yarn));

  const inner = new THREE.Shape();
  inner.moveTo(0, 0.4);
  inner.lineTo(-0.16, 0.08);
  inner.quadraticCurveTo(0, 0.14, 0.16, 0.08);
  inner.closePath();
  const innerGeo = new THREE.ExtrudeGeometry(inner, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
    curveSegments: 6
  });
  innerGeo.translate(0, 0.03, 0.1);
  group.add(new THREE.Mesh(innerGeo, earInnerMat));

  const bumpGeo = new THREE.TorusGeometry(0.026, 0.012, 4, 7, Math.PI * 1.45);
  bumpGeo.rotateX(Math.PI / 2);
  const spots = [
    [-0.1, 0.12], [0.1, 0.12], [0, 0.24],
    [-0.12, 0.32], [0.12, 0.32], [0, 0.44]
  ];
  for (const [x, y] of spots) {
    const bump = new THREE.Mesh(bumpGeo, yarn);
    bump.position.set(x, y, 0.13);
    bump.rotation.y = x * 2.5;
    group.add(bump);
  }

  group.position.set(side * 0.56, 0.9, -0.02);
  group.rotation.z = -side * 0.46;
  group.rotation.y = -side * 0.22;
  group.rotation.x = 0.22;
  return group;
}

cat.add(makeEar(-1));
cat.add(makeEar(1));

function addStripe(x, y, tilt, length) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, length, 3, 7), stripeMat);
  const n = shellPoint(x, y, 0.8, 0);
  mesh.position.copy(n).multiplyScalar((HEAD + 0.11) / n.length());
  faceObject(mesh, n);
  mesh.rotateZ(tilt);
  cat.add(mesh);
}

addStripe(0, 0.52, 0, 0.26);
addStripe(-0.2, 0.56, 0.62, 0.14);
addStripe(0.2, 0.56, -0.62, 0.14);

function addEye(x) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 14), eyeMat);
  const n = new THREE.Vector3(x, 0.08, 0.94).normalize();
  eye.position.copy(n).multiplyScalar(HEAD + 0.125);
  faceObject(eye, n);
  eye.scale.set(1.02, 1.28, 0.52);
  cat.add(eye);
}

addEye(-0.36);
addEye(0.36);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), noseMat);
const noseN = new THREE.Vector3(0, -0.1, 1).normalize();
nose.position.copy(noseN).multiplyScalar(HEAD + 0.135);
faceObject(nose, noseN);
nose.scale.set(1.15, 0.82, 0.62);
cat.add(nose);

const mouthPts = [
  [-0.3, -0.3, 0.92],
  [-0.18, -0.46, 0.9],
  [-0.07, -0.34, 0.96],
  [0, -0.26, 1],
  [0.07, -0.34, 0.96],
  [0.18, -0.46, 0.9],
  [0.3, -0.3, 0.92]
].map(([x, y, z]) => shellPoint(x, y, z, 0.125));
cat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 40, 0.026, 6, false), threadMat));

function addWhisker(start, end) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.02, length, 6), threadMat);
  mesh.position.copy(start).lerp(end, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  cat.add(mesh);
}

const fan = [
  [0.08, 0.2],
  [-0.05, -0.02],
  [-0.18, -0.24]
];
for (const side of [-1, 1]) {
  for (const [dy, tipDy] of fan) {
    const start = shellPoint(side * 0.58, -0.08 + dy, 0.8, 0.1);
    const end = new THREE.Vector3(side * 1.98, -0.02 + tipDy, 1.02);
    addWhisker(start, end);
  }
}

function frameCamera() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const halfTan = Math.tan(fov / 2);
  const dist = Math.max(3.2 / 2 / halfTan, 4.6 / 2 / (halfTan * aspect)) * 1.05;
  camera.aspect = aspect;
  camera.position.set(0, 0.2, dist);
  camera.updateProjectionMatrix();
  controls.target.set(0, 0.2, 0);
  controls.update();
}

frameCamera();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
