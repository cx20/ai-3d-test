import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcebf2);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;

// ---------- ライト ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0xe0a870, 1.35));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(-3.5, 4.5, 5);
scene.add(key);
const fill = new THREE.DirectionalLight(0xfff0d8, 0.45);
fill.position.set(5, -1, 3);
scene.add(fill);
const back = new THREE.DirectionalLight(0xffffff, 0.9);
back.position.set(2, 3, -5);
scene.add(back);

// ---------- マテリアル ----------
const makeMaterial = (color, options = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.75,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    ...options,
  });

const YELLOW = 0xffc83d;
const mat = {
  yellow: makeMaterial(YELLOW),
  pink: makeMaterial(0xf58f8a),
  stripe: makeMaterial(0xc87420),
  black: makeMaterial(0x1d1a1c, { roughness: 0.35 }),
  white: makeMaterial(0xffffff, { emissive: 0x777777 }),
  nose: makeMaterial(0xec6f7f),
  line: makeMaterial(0x4a2c20),
};

const cat = new THREE.Group();
cat.position.y = -0.4;
scene.add(cat);

// ---------- 頭 ----------
const A = 2.2;
const B = 1.9;
const C = 1.7;

const headGeometry = new THREE.IcosahedronGeometry(1, 2);
headGeometry.scale(A, B, C);

// 面ごとにわずかな明度差を付け、三角形を見やすくする
{
  const count = headGeometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 3) {
    const wave = Math.sin((i / 3) * 12.9898) * 43758.5453;
    const random = wave - Math.floor(wave);
    color.set(YELLOW).multiplyScalar(0.93 + random * 0.09);
    for (let j = 0; j < 3; j++) color.toArray(colors, (i + j) * 3);
  }
  headGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const head = new THREE.Mesh(
  headGeometry,
  makeMaterial(0xffffff, { vertexColors: true, side: THREE.FrontSide })
);

// シーンへ追加する前に、ローカル座標のまま表面位置を調べる
head.updateMatrixWorld(true);
const raycaster = new THREE.Raycaster();
const rayOrigin = new THREE.Vector3();
const rayDirection = new THREE.Vector3(0, 0, -1);

function surface(x, y, lift = 0) {
  let z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2));
  // 三角形の境界線上での取りこぼしを避けるため、微小にずらして再試行する
  for (const e of [0, 0.0002, -0.0002]) {
    rayOrigin.set(x + e, y + e * 0.7, 10);
    raycaster.set(rayOrigin, rayDirection);
    const hit = raycaster.intersectObject(head, false)[0];
    if (hit) {
      z = hit.point.z;
      break;
    }
  }
  const normal = new THREE.Vector3(x / A ** 2, y / B ** 2, z / C ** 2).normalize();
  const point = new THREE.Vector3(x, y, z).addScaledVector(normal, lift);
  return { point, normal };
}

function addMesh(geometry, material, parent = cat) {
  const mesh = new THREE.Mesh(geometry, material);
  parent.add(mesh);
  return mesh;
}

function geometryFromTriangles(triangles) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(triangles.flatMap((p) => [p.x, p.y, p.z]), 3)
  );
  geometry.computeVertexNormals();
  return geometry;
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);

function placeOnSurface(object, x, y, lift) {
  const { point, normal } = surface(x, y, lift);
  object.position.copy(point);
  object.quaternion.setFromUnitVectors(Z_AXIS, normal);
}

// ---------- 顔の表面に沿う、厚みのある帯 ----------
function addStroke(path, halfWidth, segments, material) {
  const profile = [
    [-1, -0.05],
    [-0.8, 0.035],
    [0, 0.075],
    [0.8, 0.035],
    [1, -0.05],
  ];
  const rows = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const [x, y] = path(t);
    const [x0, y0] = path(Math.max(0, t - 0.01));
    const [x1, y1] = path(Math.min(1, t + 0.01));
    const length = Math.hypot(x1 - x0, y1 - y0);
    const px = -(y1 - y0) / length;
    const py = (x1 - x0) / length;
    const w = halfWidth(t);
    rows.push(
      profile.map(([side, lift]) => surface(x + px * w * side, y + py * w * side, lift).point)
    );
  }

  const triangles = [];
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < profile.length - 1; j++) {
      const a = rows[i][j];
      const b = rows[i][j + 1];
      const c = rows[i + 1][j];
      const d = rows[i + 1][j + 1];
      triangles.push(a, c, b, b, c, d);
    }
  }
  for (const row of [rows[0], rows[segments]]) {
    for (let j = 1; j < row.length - 1; j++) triangles.push(row[0], row[j], row[j + 1]);
  }
  addMesh(geometryFromTriangles(triangles), material);
}

// ---------- 三角の耳(内側はくぼんだ立体) ----------
function addEar(side) {
  const v = (x, y, z) => new THREE.Vector3(x * side, y, z);
  const outer = [v(0.45, 1.55, 0.5), v(1.8, 0.6, 0.5), v(1.8, 2.68, 0.05)];
  const rear = v(1.0, 1.0, -0.7);

  const center = new THREE.Vector3()
    .add(outer[0])
    .add(outer[1])
    .add(outer[2])
    .divideScalar(3);
  const inner = outer.map((p) => p.clone().lerp(center, 0.36));
  const hollow = center.clone();
  hollow.z -= 0.25;

  const yellow = [];
  const pink = [];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    yellow.push(outer[i], outer[j], inner[i], inner[i], outer[j], inner[j]);
    yellow.push(outer[i], rear, outer[j]);
    pink.push(inner[i], inner[j], hollow);
  }
  addMesh(geometryFromTriangles(yellow), mat.yellow);
  addMesh(geometryFromTriangles(pink), mat.pink);
}
addEar(-1);
addEar(1);

// ---------- 額の縞 ----------
const line = (x0, y0, x1, y1) => (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
const stripeWidth = (t) => 0.115 * (1 - t) + 0.025;
addStroke(line(0, 1.65, 0, 0.88), stripeWidth, 18, mat.stripe);
addStroke(line(-0.47, 1.52, -0.36, 0.98), stripeWidth, 14, mat.stripe);
addStroke(line(0.47, 1.52, 0.36, 0.98), stripeWidth, 14, mat.stripe);

// ---------- 目 ----------
for (const side of [-1, 1]) {
  const eye = new THREE.Group();
  const ball = addMesh(new THREE.IcosahedronGeometry(1, 1), mat.black, eye);
  ball.scale.set(0.25, 0.35, 0.15);
  const glint = addMesh(new THREE.IcosahedronGeometry(0.055, 0), mat.white, eye);
  glint.position.set(-0.075, 0.14, 0.13);
  placeOnSurface(eye, side * 0.84, 0.24, 0.03);
  cat.add(eye);
}

// ---------- 鼻(下向きの三角) ----------
const noseGeometry = new THREE.CylinderGeometry(0.13, 0.25, 0.2, 3);
noseGeometry.rotateX(Math.PI / 2);
noseGeometry.scale(1.1, 0.8, 1);
const nose = addMesh(noseGeometry, mat.nose);
placeOnSurface(nose, 0, -0.26, 0.05);

// ---------- ω形の口 ----------
const mouthWidth = () => 0.045;
addStroke(line(0, -0.42, 0, -0.63), mouthWidth, 6, mat.line);
for (const side of [-1, 1]) {
  addStroke(
    (t) => {
      const angle = Math.PI * (1 + t);
      return [side * (0.28 + 0.28 * Math.cos(angle)), -0.61 + 0.25 * Math.sin(angle)];
    },
    mouthWidth,
    18,
    mat.line
  );
}

// ---------- ひげ(根元は頬に接し、先は顔の外へ伸びる) ----------
const Y_AXIS = new THREE.Vector3(0, 1, 0);
for (const side of [-1, 1]) {
  for (const [rootY, tipX, tipY] of [
    [-0.15, 2.98, 0.16],
    [-0.4, 3.05, -0.42],
    [-0.65, 2.92, -1.0],
  ]) {
    const start = surface(side * 1.3, rootY, 0.01).point;
    const end = new THREE.Vector3(side * tipX, tipY, start.z - 0.25 * (tipX - 1.3));
    const direction = end.clone().sub(start);
    const length = direction.length();
    const whisker = addMesh(new THREE.CylinderGeometry(0.014, 0.048, length, 5), mat.line);
    whisker.position.copy(start).add(end).multiplyScalar(0.5);
    whisker.quaternion.setFromUnitVectors(Y_AXIS, direction.normalize());
  }
}

cat.add(head);

// ---------- 画面サイズに合わせて全体を収める ----------
let fittedDistance = 0;

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const distance = Math.max(2.4 / tangent, 3.1 / (tangent * camera.aspect)) * 1.06 + 1;

  controls.minDistance = Math.min(4, distance * 0.5);
  controls.maxDistance = distance * 2.5;

  if (fittedDistance === 0) {
    camera.position.set(0, 0, distance);
  } else {
    // 回転角とズーム率を保ったまま距離を調整する
    camera.position
      .sub(controls.target)
      .multiplyScalar(distance / fittedDistance)
      .add(controls.target);
  }
  fittedDistance = distance;
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
