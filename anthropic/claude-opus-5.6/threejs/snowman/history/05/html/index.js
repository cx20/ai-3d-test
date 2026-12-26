import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- 基本設定 ----------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';
canvas.style.touchAction = 'none';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6dccb);
scene.fog = new THREE.Fog(0xf3dfd6, 22, 75);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 250);
const controls = new OrbitControls(camera, canvas);
controls.target.set(-0.15, 1.95, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxPolarAngle = 1.5;

// ---------- 材質 ----------
const mat = (color, roughness = 0.85) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const M = {
  snow: mat(0xf3f7ff, 0.92),
  ground: mat(0xeaf1fc, 0.95),
  hill: mat(0xdbe6f7, 1),
  coal: mat(0x0b0c10, 0.3),
  glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  carrot: mat(0xf5761a, 0.6),
  carrotLine: mat(0xc9530c, 0.7),
  cheek: mat(0xf7b9b5, 0.95),
  wood: mat(0x68432b, 0.95),
  red: mat(0xc9303a),
  redLight: mat(0xf0e3d5),
  blue: mat(0x2f77b8),
  blueLight: mat(0xf5cf62),
  hat: mat(0x293349, 0.75),
  berry: mat(0xe0101c, 0.25),
  leaf: mat(0x3f8a45, 0.6),
  leafVein: mat(0x9cc77b, 0.7),
  pine: mat(0x3f6b61, 0.95)
};

// ---------- 共通の部品 ----------
function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// わずかな凹凸のある雪玉
function snowGeometry(radius, seed = 0, bump = 0.012) {
  let geometry = new THREE.IcosahedronGeometry(1, 24);
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  geometry = mergeVertices(geometry, 1e-4);

  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n =
      Math.sin(v.x * 5 + seed) * Math.sin(v.y * 6 + seed * 2) +
      0.5 * Math.sin(v.z * 11 + seed * 3) * Math.sin(v.x * 9 - v.y * 8);
    v.multiplyScalar(radius * (1 + n * bump));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// 球の表面に、外向きで部品を置く(正面は +Z)
function placeOnSphere(mesh, radius, yaw, pitch, centerY = 0) {
  mesh.position.set(
    Math.sin(yaw) * Math.cos(pitch) * radius,
    centerY + Math.sin(pitch) * radius,
    Math.cos(yaw) * Math.cos(pitch) * radius
  );
  mesh.rotation.order = 'YXZ';
  mesh.rotation.set(-pitch, yaw, 0);
  return mesh;
}

const UP = new THREE.Vector3(0, 1, 0);

function limb(parent, from, to, r0, r1) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a);
  const length = direction.length();
  const mesh = add(parent, new THREE.CylinderGeometry(r1, r0, length, 9), M.wood);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, direction.normalize());
  add(parent, new THREE.SphereGeometry(r1, 9, 7), M.wood, ...to);
}

function branch(parent, points, twigs, radius) {
  const count = points.length - 1;
  for (let i = 0; i < count; i++) {
    limb(
      parent,
      points[i],
      points[i + 1],
      radius * (1 - (i / count) * 0.45),
      radius * (1 - ((i + 1) / count) * 0.45)
    );
  }
  for (const [from, to] of twigs) {
    limb(parent, from, to, radius * 0.5, radius * 0.28);
  }
}

// ---------- 顔・マフラー ----------
function addFace(head, r) {
  for (const side of [-1, 1]) {
    const eye = add(head, new THREE.SphereGeometry(r * 0.135, 24, 18), M.coal);
    placeOnSphere(eye, r * 0.98, side * 0.38, 0.17);
    const glint = add(
      eye, new THREE.SphereGeometry(r * 0.032, 12, 8), M.glint,
      r * 0.04, r * 0.05, r * 0.115
    );
    glint.castShadow = false;

    const cheek = add(head, new THREE.SphereGeometry(r * 0.15, 20, 14), M.cheek);
    placeOnSphere(cheek, r * 0.985, side * 0.63, -0.13);
    cheek.scale.set(1, 0.7, 0.16);
    cheek.castShadow = false;
  }

  // 先端が少し横を向いた、にんじんの鼻
  const nose = new THREE.Group();
  nose.position.set(0, -r * 0.02, r * 0.9);
  nose.rotation.set(0.04, 0.2, 0);
  head.add(nose);

  const length = r * 0.95;
  const base = r * 0.155;
  const cone = add(
    nose, new THREE.ConeGeometry(base, length, 24), M.carrot, 0, 0, length / 2
  );
  cone.rotation.x = Math.PI / 2;
  for (const t of [0.27, 0.47, 0.66]) {
    add(
      nose,
      new THREE.TorusGeometry(base * (1 - t), r * 0.009, 6, 24),
      M.carrotLine, 0, 0, length * t
    );
  }

  // 小石を並べた笑顔
  for (let i = -2; i <= 2; i++) {
    const pebble = add(head, new THREE.SphereGeometry(r * 0.043, 14, 10), M.coal);
    placeOnSphere(pebble, r * 0.99, i * 0.145, -0.43 + i * i * 0.035);
  }
}

function addScarf(group, options) {
  const { y, radius, tube, bodyR, bodyY, yaw, main, stripe } = options;
  const ring = add(group, new THREE.TorusGeometry(radius, tube, 18, 64), main, 0, y);
  ring.rotation.x = Math.PI / 2;

  for (let i = 0; i < 5; i++) {
    const piece = add(
      group,
      new THREE.BoxGeometry(bodyR * 0.27, bodyR * 0.225, 0.055),
      i % 2 ? stripe : main
    );
    placeOnSphere(piece, bodyR + 0.025, yaw, 0.92 - i * 0.2, bodyY);
  }

  const knot = add(group, new THREE.SphereGeometry(tube * 1.2, 20, 14), main);
  knot.position.set(
    Math.sin(yaw) * (radius + tube * 0.45),
    y - tube * 0.2,
    Math.cos(yaw) * (radius + tube * 0.45)
  );
}

// ---------- 親の雪だるま ----------
const adult = new THREE.Group();
adult.position.set(-0.75, 0, 0);
adult.rotation.z = -0.04;
scene.add(adult);

add(adult, snowGeometry(1.0, 1), M.snow, 0, 0.85);
add(adult, snowGeometry(0.74, 2), M.snow, 0, 2.15);

const adultHead = new THREE.Group();
adultHead.position.y = 3.25;
adultHead.rotation.set(0.05, 0.14, -0.04);
adult.add(adultHead);
add(adultHead, snowGeometry(0.56, 3), M.snow);
addFace(adultHead, 0.56);

addScarf(adult, {
  y: 2.8, radius: 0.42, tube: 0.12,
  bodyR: 0.74, bodyY: 2.15, yaw: -0.48,
  main: M.red, stripe: M.redLight
});

for (const pitch of [0.2, -0.17]) {
  placeOnSphere(
    add(adult, new THREE.SphereGeometry(0.06, 18, 12), M.coal),
    0.74, 0, pitch, 2.15
  );
}

const topHat = new THREE.Group();
topHat.position.y = 0.42;
topHat.rotation.z = 0.05;
adultHead.add(topHat);
add(topHat, new THREE.CylinderGeometry(0.54, 0.54, 0.05, 48), M.hat);
add(topHat, new THREE.CylinderGeometry(0.35, 0.38, 0.5, 48), M.hat, 0, 0.26);
add(topHat, new THREE.CylinderGeometry(0.383, 0.391, 0.11, 48), M.red, 0, 0.085);

branch(
  adult,
  [[-0.58, 2.28, 0.05], [-1.02, 2.48, 0.12], [-1.45, 2.86, 0.16]],
  [
    [[-1.02, 2.48, 0.12], [-1.35, 2.46, 0.2]],
    [[-1.25, 2.68, 0.14], [-1.24, 2.98, 0.17]],
    [[-1.38, 2.8, 0.15], [-1.63, 2.85, 0.2]]
  ],
  0.052
);
// 子を見守るように伸びる腕
branch(
  adult,
  [[0.58, 2.28, 0], [1.13, 2.56, 0.02], [1.72, 2.68, 0.08]],
  [
    [[1.13, 2.56, 0.02], [1.35, 2.84, 0.04]],
    [[1.5, 2.635, 0.06], [1.74, 2.86, 0.08]],
    [[1.58, 2.65, 0.07], [1.86, 2.56, 0.14]]
  ],
  0.052
);

// ---------- 子の雪だるま ----------
const child = new THREE.Group();
child.position.set(0.85, 0, 0.2);
child.rotation.z = 0.075;
scene.add(child);

add(child, snowGeometry(0.65, 4), M.snow, 0, 0.55);

const childHead = new THREE.Group();
childHead.position.y = 1.45;
childHead.rotation.set(-0.06, -0.08, 0.05);
child.add(childHead);
add(childHead, snowGeometry(0.46, 5), M.snow);
addFace(childHead, 0.46);

addScarf(child, {
  y: 1.115, radius: 0.37, tube: 0.095,
  bodyR: 0.65, bodyY: 0.55, yaw: 0.45,
  main: M.blue, stripe: M.blueLight
});

for (const pitch of [0.2, -0.17]) {
  placeOnSphere(
    add(child, new THREE.SphereGeometry(0.048, 18, 12), M.coal),
    0.65, 0, pitch, 0.55
  );
}

// ぼんぼん付きの帽子
const cap = new THREE.Group();
cap.position.y = 0.24;
cap.rotation.x = -0.1;
childHead.add(cap);
const dome = add(
  cap,
  new THREE.SphereGeometry(0.43, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
  M.blue
);
dome.scale.y = 0.82;
const capRim = add(cap, new THREE.TorusGeometry(0.405, 0.062, 16, 56), M.blueLight);
capRim.rotation.x = Math.PI / 2;
add(cap, snowGeometry(0.115, 6, 0.06), M.blueLight, 0, 0.42);

// 親のおなかに触れる手
branch(
  child,
  [[-0.48, 0.79, 0.29], [-0.72, 0.93, 0.48], [-0.93, 1.03, 0.62]],
  [
    [[-0.78, 0.96, 0.52], [-0.82, 1.13, 0.61]],
    [[-0.82, 0.98, 0.55], [-0.96, 0.93, 0.7]]
  ],
  0.036
);
branch(
  child,
  [[0.52, 0.76, 0.08], [0.8, 0.9, 0.12], [1.06, 1.14, 0.16]],
  [
    [[0.8, 0.9, 0.12], [1.04, 0.88, 0.2]],
    [[0.93, 1.02, 0.14], [0.92, 1.22, 0.17]]
  ],
  0.036
);

// ---------- 雪うさぎ ----------
const rabbit = new THREE.Group();
rabbit.position.set(0.12, 0.07, 1.42);
rabbit.rotation.y = -0.38;
scene.add(rabbit);

const rabbitBody = add(rabbit, snowGeometry(1, 7), M.snow);
rabbitBody.scale.set(0.34, 0.33, 0.43);
add(rabbit, snowGeometry(0.095, 8), M.snow, 0, 0.1, -0.42);

for (const side of [-1, 1]) {
  const yaw = side * 0.62;
  const pitch = 0.42;
  add(
    rabbit, new THREE.SphereGeometry(0.052, 24, 16), M.berry,
    Math.sin(yaw) * Math.cos(pitch) * 0.335,
    Math.sin(pitch) * 0.325,
    Math.cos(yaw) * Math.cos(pitch) * 0.425
  );

  // 葉っぱの耳
  const ear = new THREE.Group();
  ear.position.set(side * 0.12, 0.27, 0.04);
  ear.rotation.set(-0.45, 0, -side * 0.3);
  rabbit.add(ear);
  const leaf = add(ear, new THREE.SphereGeometry(1, 24, 18), M.leaf, 0, 0.18);
  leaf.scale.set(0.075, 0.21, 0.02);
  add(ear, new THREE.CylinderGeometry(0.004, 0.007, 0.32, 6), M.leafVein, 0, 0.17, 0.019);
}
add(rabbit, new THREE.SphereGeometry(0.02, 14, 10), M.cheek, 0, 0.065, 0.42);

// ---------- 雪原 ----------
function groundHeight(x, z) {
  const blend = THREE.MathUtils.smoothstep(Math.hypot(x, z), 3.5, 13);
  const waves =
    Math.sin(x * 0.32 + 1) * Math.cos(z * 0.27) * 0.28 +
    Math.sin(x * 0.13 - z * 0.19) * 0.22;
  return blend * waves;
}

const groundGeometry = new THREE.PlaneGeometry(150, 150, 180, 180);
groundGeometry.rotateX(-Math.PI / 2);
const gp = groundGeometry.attributes.position;
for (let i = 0; i < gp.count; i++) {
  gp.setY(i, groundHeight(gp.getX(i), gp.getZ(i)));
}
groundGeometry.computeVertexNormals();
add(scene, groundGeometry, M.ground).castShadow = false;

// 遠くの雪山
for (const [x, z, width, height] of [
  [-24, -46, 22, 7], [2, -54, 26, 5.5], [27, -46, 21, 8],
  [-50, -8, 18, 7], [50, 4, 18, 6], [-22, 52, 24, 6], [24, 54, 25, 7]
]) {
  const hill = add(scene, new THREE.SphereGeometry(1, 48, 24), M.hill, x, -0.5, z);
  hill.scale.set(width, height, 13);
  hill.castShadow = false;
}

// 雪をかぶった針葉樹
function addTree(x, z, scale) {
  const tree = new THREE.Group();
  tree.position.set(x, groundHeight(x, z) - 0.05, z);
  tree.scale.setScalar(scale);
  tree.rotation.y = x * 1.7;
  scene.add(tree);
  add(tree, new THREE.CylinderGeometry(0.11, 0.15, 0.7, 10), M.wood, 0, 0.3);
  for (let i = 0; i < 3; i++) {
    const r = 0.95 - i * 0.24;
    const h = 1.25 - i * 0.12;
    const y = 1.05 + i * 0.68;
    add(tree, new THREE.ConeGeometry(r, h, 18), M.pine, 0, y);
    add(tree, new THREE.ConeGeometry(r * 0.72, h * 0.72, 18), M.snow, 0, y + h * 0.18);
  }
}

for (const [x, z, s] of [
  [-5.2, -13, 1.15], [-7.6, -17, 1.5], [-3.4, -21, 1.2], [-10, -12, 1.4],
  [4.9, -14, 1.2], [7.4, -18, 1.55], [3.2, -23, 1.15], [10.5, -13, 1.35],
  [-14, -22, 1.7], [14, -23, 1.7], [-17, 3, 1.5], [18, -2, 1.5],
  [-13, 26, 1.5], [14, 28, 1.6]
]) {
  addTree(x, z, s);
}

// ---------- 朝の空と光 ----------
const sunDirection = new THREE.Vector3(6, 4.5, 7).normalize();
const sky = new THREE.Group();
scene.add(sky);

const skyGeometry = new THREE.SphereGeometry(110, 48, 48);
const sp = skyGeometry.attributes.position;
const skyColors = new Float32Array(sp.count * 3);
const horizon = new THREE.Color(0xf8dcc8);
const middle = new THREE.Color(0xc9dcef);
const zenith = new THREE.Color(0x78ade0);
const color = new THREE.Color();
for (let i = 0; i < sp.count; i++) {
  const h = Math.max(0, sp.getY(i) / 110);
  if (h < 0.22) color.lerpColors(horizon, middle, h / 0.22);
  else color.lerpColors(middle, zenith, Math.min(1, (h - 0.22) / 0.6));
  color.toArray(skyColors, i * 3);
}
skyGeometry.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
sky.add(new THREE.Mesh(
  skyGeometry,
  new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide,
    fog: false, toneMapped: false, depthWrite: false
  })
));

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(4, 32, 20),
  new THREE.MeshBasicMaterial({ color: 0xfff0bd, fog: false, toneMapped: false })
);
sunDisc.position.copy(sunDirection).multiplyScalar(95);
sky.add(sunDisc);

scene.add(new THREE.HemisphereLight(0xc3d9ff, 0xe3e6f2, 1.15));

const sun = new THREE.DirectionalLight(0xffddb5, 2.15);
sun.target.position.set(0, 1.2, 0);
sun.position.copy(sun.target.position).addScaledVector(sunDirection, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 45
});
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target);

// ---------- 画面サイズへの対応 ----------
let fitDistance = 10.4;
camera.position
  .set(0.06, 0.12, 1)
  .normalize()
  .multiplyScalar(fitDistance)
  .add(controls.target);

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const aspect = width / height;

  // 縦長の画面では距離を延ばし、左右の切れを防ぐ
  const nextDistance = 10.4 / Math.min(1, aspect);
  controls.maxDistance = Math.max(24, nextDistance * 1.6);
  camera.position
    .sub(controls.target)
    .multiplyScalar(nextDistance / fitDistance)
    .add(controls.target);
  fitDistance = nextDistance;

  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
});
