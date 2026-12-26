import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- 基本セットアップ ----------
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6e7d3);
scene.fog = new THREE.Fog(0xf6e7d3, 10, 22);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(2.8, 2.3, 5.8);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.4, 0);
controls.enableDamping = true;
controls.minDistance = 3;
controls.maxDistance = 12;
controls.maxPolarAngle = Math.PI / 2 - 0.03;

// ---------- ライトと床 ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0xd8b48c, 1.8));

const sun = new THREE.DirectionalLight(0xfff1dd, 2.6);
sun.position.set(3, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -4;
sun.shadow.camera.right = sun.shadow.camera.top = 4;
sun.shadow.normalBias = 0.02;
scene.add(sun);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(30, 64),
  new THREE.MeshStandardMaterial({ color: 0xe9cfae, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ---------- 色とマテリアル ----------
const ORANGE = new THREE.Color(0xe8963e);
const STRIPE = new THREE.Color(0xb0591c);
const WHITE = new THREE.Color(0xfff6e8);

const material = (color, roughness = 0.85) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const orangeMat = material(ORANGE);
const stripeMat = material(STRIPE);
const whiteMat = material(WHITE);
const pinkMat = material(0xe88f8f, 0.6);
const darkMat = material(0x3a2420, 0.6);
const paintedMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
});

// ---------- ヘルパー ----------
const { smoothstep } = THREE.MathUtils;

function addMesh(parent, geometry, mat, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addEllipsoid(parent, mat, position, radii) {
  const geometry = new THREE.SphereGeometry(1, 40, 28);
  geometry.scale(...radii);
  return addMesh(parent, geometry, mat, position);
}

function addTube(parent, mat, points, radius) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p))
  );
  return addMesh(parent, new THREE.TubeGeometry(curve, 24, radius, 8), mat);
}

// 頂点の位置から「縞」と「白」の割合を求めて着色する
function paint(geometry, pattern) {
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < position.count; i++) {
    const { stripe, white } = pattern(
      position.getX(i),
      position.getY(i),
      position.getZ(i)
    );
    color.copy(ORANGE).lerp(STRIPE, stripe).lerp(WHITE, white);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// ---------- 猫（正面は +Z） ----------
const cat = new THREE.Group();
scene.add(cat);

// 胴体
const profile = new THREE.SplineCurve(
  [
    [0, 0], [0.5, 0.02], [0.64, 0.3], [0.62, 0.65], [0.52, 1.05],
    [0.41, 1.4], [0.34, 1.7], [0.2, 1.9], [0, 1.95],
  ].map(([x, y]) => new THREE.Vector2(x, y))
)
  .getPoints(120)
  .map((p) => new THREE.Vector2(Math.max(p.x, 0), Math.max(p.y, 0)));

const bodyGeometry = new THREE.LatheGeometry(profile, 128);
bodyGeometry.scale(1, 1, 1.05);
paint(bodyGeometry, (x, y, z) => {
  const wave = Math.sin(y * 17 + Math.abs(x) * 4);
  const backAndSides = 1 - smoothstep(z, 0.05, 0.3);
  const chest = Math.hypot(x / 0.36, (y - 1.05) / 0.75);
  return {
    stripe: smoothstep(wave, 0.35, 0.6) * backAndSides,
    white: z > 0 ? 1 - smoothstep(chest, 0.85, 1) : 0,
  };
});
const body = addMesh(cat, bodyGeometry, paintedMat);

// 脚と足先
for (const side of [-1, 1]) {
  addEllipsoid(cat, orangeMat, [side * 0.47, 0.42, 0.05], [0.3, 0.42, 0.5]);
  addEllipsoid(cat, whiteMat, [side * 0.5, 0.1, 0.5], [0.15, 0.1, 0.24]);

  const leg = addMesh(
    cat,
    new THREE.CapsuleGeometry(0.14, 0.72, 12, 24),
    orangeMat,
    [side * 0.2, 0.52, 0.58]
  );
  leg.rotation.x = -0.12;
  addEllipsoid(cat, whiteMat, [side * 0.2, 0.11, 0.72], [0.16, 0.11, 0.22]);
}

// 首輪と鈴
const collar = addMesh(
  cat,
  new THREE.TorusGeometry(0.39, 0.045, 16, 64),
  material(0xc8323c, 0.5),
  [0, 1.6, 0.05]
);
collar.rotation.x = Math.PI / 2;
addMesh(
  cat,
  new THREE.SphereGeometry(0.075, 24, 16),
  new THREE.MeshStandardMaterial({
    color: 0xffc83d,
    metalness: 0.4,
    roughness: 0.3,
  }),
  [0, 1.52, 0.47]
);

// 頭
const head = new THREE.Group();
head.position.set(0, 2.17, 0.12);
cat.add(head);

const headGeometry = new THREE.SphereGeometry(1, 160, 120);
headGeometry.scale(0.68, 0.59, 0.59);
paint(headGeometry, (x, y, z) => {
  const ax = Math.abs(x);
  const forehead =
    smoothstep(Math.cos(x * 38), 0.3, 0.65) *
    smoothstep(y, 0.24, 0.3) *
    (1 - smoothstep(ax, 0.22, 0.26)) *
    smoothstep(z, -0.35, -0.2);
  const cheeks =
    smoothstep(Math.sin(y * 28), 0.4, 0.7) *
    smoothstep(ax, 0.46, 0.54) *
    (1 - smoothstep(y, 0.12, 0.2));
  const muzzle = Math.hypot(x / 0.32, (y + 0.25) / 0.27);
  return {
    stripe: Math.max(forehead, cheeks),
    white: z > 0 ? 1 - smoothstep(muzzle, 0.85, 1) : 0,
  };
});
addMesh(head, headGeometry, paintedMat);

const ears = [];
const eyes = [];
const eyeMat = material(0x8fc64a, 0.2);
const pupilMat = material(0x0d0d0d, 0.15);
const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

for (const side of [-1, 1]) {
  // 耳
  const ear = new THREE.Group();
  ear.position.set(side * 0.38, 0.38, 0);
  ear.rotation.z = -side * 0.28;
  head.add(ear);
  ears.push(ear);

  const outerEar = new THREE.ConeGeometry(0.26, 0.52, 40);
  outerEar.scale(1, 1, 0.5);
  addMesh(ear, outerEar, orangeMat, [0, 0.24, 0]);

  const innerEar = new THREE.ConeGeometry(0.17, 0.38, 40);
  innerEar.scale(1, 1, 0.4);
  addMesh(ear, innerEar, pinkMat, [0, 0.21, 0.085]);

  // 目
  const eye = new THREE.Group();
  eye.position.set(side * 0.25, 0.08, 0.52);
  eye.rotation.y = side * 0.32;
  head.add(eye);
  eyes.push(eye);

  addEllipsoid(eye, eyeMat, [0, 0, 0], [0.125, 0.125, 0.06]);
  addEllipsoid(eye, pupilMat, [0, 0, 0.045], [0.048, 0.095, 0.03]);
  addEllipsoid(eye, glintMat, [0.025, 0.045, 0.071], [0.02, 0.02, 0.01]);

  // 口元とひげ
  addEllipsoid(head, whiteMat, [side * 0.1, -0.14, 0.54], [0.15, 0.11, 0.1]);
  addTube(
    head,
    darkMat,
    [
      [0, -0.15, 0.622],
      [side * 0.05, -0.2, 0.622],
      [side * 0.11, -0.195, 0.626],
      [side * 0.16, -0.165, 0.63],
    ],
    0.008
  );
  for (const row of [-1, 0, 1]) {
    addTube(
      head,
      whiteMat,
      [
        [side * 0.16, -0.13 + row * 0.03, 0.61],
        [side * 0.42, -0.1 + row * 0.07, 0.64],
        [side * 0.72, -0.14 + row * 0.12, 0.56],
      ],
      0.005
    );
  }
}

// 鼻、鼻下の線、あご
addEllipsoid(head, pinkMat, [0, -0.05, 0.605], [0.055, 0.038, 0.04]);
addTube(head, darkMat, [[0, -0.08, 0.62], [0, -0.15, 0.622]], 0.008);
addEllipsoid(head, whiteMat, [0, -0.25, 0.48], [0.1, 0.07, 0.08]);

// しっぽ：関節を入れ子にして、しなやかに曲げる
const tail = [];
const TAIL_COUNT = 28;
let tailParent = cat;
for (let i = 0; i < TAIL_COUNT; i++) {
  const joint = new THREE.Group();
  if (i === 0) joint.position.set(0, 0.16, -0.55);
  else joint.position.z = -0.065;
  joint.rotation.x = i < 15 ? 0.105 : -0.11;
  tailParent.add(joint);

  const radius = 0.12 - 0.035 * (i / (TAIL_COUNT - 1));
  let mat = i % 6 >= 4 ? stripeMat : orangeMat;
  if (i >= TAIL_COUNT - 4) mat = whiteMat;
  addMesh(joint, new THREE.SphereGeometry(radius, 28, 20), mat);

  tail.push(joint);
  tailParent = joint;
}

// ---------- リサイズ対応 ----------
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();

// ---------- アニメーション ----------
renderer.setAnimationLoop((time) => {
  const t = time / 1000;

  // 呼吸
  const breath = 1 + Math.sin(t * 2) * 0.008;
  body.scale.set(breath, 1, breath);

  // 首の動き
  head.rotation.y = Math.sin(t * 0.6) * 0.2;
  head.rotation.z = Math.sin(t * 0.8) * 0.05;

  // 約4秒ごとのまばたき
  const blink = (t % 4) / 0.2;
  const openness = blink < 1 ? 1 - Math.sin(blink * Math.PI) * 0.92 : 1;
  eyes.forEach((eye) => (eye.scale.y = openness));

  // 片耳をときどきピクッと動かす
  const twitch = t % 5;
  ears[1].rotation.x =
    twitch < 0.4 ? Math.sin((twitch / 0.4) * Math.PI * 2) * 0.12 : 0;

  // しっぽの揺れ
  tail.forEach((joint, i) => {
    joint.rotation.y = Math.sin(t * 1.8 - i * 0.16) * 0.045;
  });

  controls.update();
  renderer.render(scene, camera);
});
