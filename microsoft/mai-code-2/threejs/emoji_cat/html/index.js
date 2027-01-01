import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/*
🐱の認識と特徴
- 顔全体：丸みのある黄金色の猫顔。左右対称で、頬がふくらんだ輪郭。
- 耳：頭の左右上方にある大きな三角形の立ち耳。外側は黄金色、内側は薄いピンク。
- 目：顔の前面にある縦長の黒い楕円形と、小さな白いハイライト。
- 鼻：中央下部にある小さなピンクの逆三角形。
- 口・頬：鼻から下へ短い線が伸び、左右へ曲がる小さな口。頬は淡いクリーム色。
- ひげ：左右3本ずつ、外側へ伸びる細い黒い線。
- 額：トラ猫らしさを出す濃い黄金色の短い縞。
- 3D表現：楕円体、丸みを付けた押し出し三角形、曲線状のチューブなどを組み合わせる。
*/

const canvas = document.querySelector("canvas");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0.35, 8.5);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.35, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 5.5;
controls.maxDistance = 13;
controls.minPolarAngle = Math.PI * 0.18;
controls.maxPolarAngle = Math.PI * 0.82;
controls.update();

scene.add(new THREE.HemisphereLight(0xfff6dc, 0x76513f, 1.8));

const keyLight = new THREE.DirectionalLight(0xfff1d2, 3.4);
keyLight.position.set(-4, 6, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 4;
keyLight.shadow.camera.bottom = -4;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.bias = -0.0003;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xbfdcff, 1.1);
fillLight.position.set(5, 1, 4);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffd18a, 1.3);
rimLight.position.set(0, 4, -4);
scene.add(rimLight);

const material = (color, roughness = 0.72) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

const fur = material(0xf6b83b);
const stripe = material(0xd8871f);
const innerEar = material(0xf39a9f, 0.88);
const muzzle = material(0xfff0c8, 0.9);
const dark = material(0x2b211d, 0.48);
const nose = material(0xe98691, 0.62);
const highlight = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.22,
});

const cat = new THREE.Group();
cat.rotation.x = -0.025;
scene.add(cat);

function ellipsoid(parent, mat, position, scale, rotationZ = 0) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    mat
  );
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.z = rotationZ;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function tube(parent, points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "catmullrom",
    0.25
  );
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, radius, 8, false),
    mat
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function extrudedShape(parent, shape, depth, mat, position, scale = 1) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.055,
    bevelThickness: 0.045,
    curveSegments: 16,
  });
  geometry.translate(0, 0, -depth / 2);

  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 顔本体
ellipsoid(cat, fur, [0, 0, 0], [1.82, 1.55, 0.76]);

// 耳
const outerEarShape = new THREE.Shape();
outerEarShape.moveTo(-0.76, 0);
outerEarShape.lineTo(-0.05, 1.48);
outerEarShape.quadraticCurveTo(0, 1.57, 0.08, 1.48);
outerEarShape.lineTo(0.76, 0);
outerEarShape.quadraticCurveTo(0, -0.12, -0.76, 0);
outerEarShape.closePath();

const innerEarShape = new THREE.Shape();
innerEarShape.moveTo(-0.39, 0.2);
innerEarShape.lineTo(0, 1.08);
innerEarShape.quadraticCurveTo(0.04, 1.13, 0.08, 1.06);
innerEarShape.lineTo(0.4, 0.2);
innerEarShape.quadraticCurveTo(0, 0.1, -0.39, 0.2);
innerEarShape.closePath();

for (const side of [-1, 1]) {
  const ear = new THREE.Group();
  ear.position.set(side * 1.03, 0.98, -0.03);
  ear.rotation.z = side * -0.19;
  cat.add(ear);

  extrudedShape(ear, outerEarShape, 0.38, fur, [0, 0, 0]);
  extrudedShape(ear, innerEarShape, 0.08, innerEar, [0, 0, 0.25]);
}

// 額の縞
ellipsoid(cat, stripe, [0, 1.12, 0.545], [0.09, 0.34, 0.035]);
ellipsoid(cat, stripe, [-0.34, 1.03, 0.515], [0.085, 0.29, 0.035], -0.28);
ellipsoid(cat, stripe, [0.34, 1.03, 0.515], [0.085, 0.29, 0.035], 0.28);

// 目とハイライト
for (const side of [-1, 1]) {
  ellipsoid(cat, dark, [side * 0.63, 0.34, 0.705], [0.255, 0.32, 0.13]);
  ellipsoid(cat, highlight, [side * 0.63 - 0.075, 0.45, 0.827], [0.075, 0.09, 0.025]);
  ellipsoid(cat, highlight, [side * 0.63 + 0.055, 0.285, 0.828], [0.035, 0.04, 0.018]);
}

// クリーム色のほおと口まわり
for (const side of [-1, 1]) {
  ellipsoid(cat, muzzle, [side * 0.37, -0.34, 0.69], [0.52, 0.36, 0.19]);
}

// 鼻
const noseShape = new THREE.Shape();
noseShape.moveTo(-0.23, 0.08);
noseShape.quadraticCurveTo(0, 0.18, 0.23, 0.08);
noseShape.quadraticCurveTo(0.18, -0.03, 0.055, -0.18);
noseShape.quadraticCurveTo(0, -0.24, -0.055, -0.18);
noseShape.quadraticCurveTo(-0.18, -0.03, -0.23, 0.08);
noseShape.closePath();
extrudedShape(cat, noseShape, 0.11, nose, [0, -0.27, 0.915]);

// 口
tube(cat, [
  [0, -0.43, 0.965],
  [0, -0.54, 0.965],
  [0, -0.61, 0.93],
], 0.025, dark);

tube(cat, [
  [0, -0.605, 0.94],
  [-0.12, -0.69, 0.92],
  [-0.29, -0.655, 0.86],
], 0.025, dark);

tube(cat, [
  [0, -0.605, 0.94],
  [0.12, -0.69, 0.92],
  [0.29, -0.655, 0.86],
], 0.025, dark);

// ひげ
for (const side of [-1, 1]) {
  const whiskers = [
    [
      [side * 0.92, -0.02, 0.7],
      [side * 1.55, 0.02, 0.58],
      [side * 2.25, 0.24, 0.42],
    ],
    [
      [side * 0.94, -0.24, 0.78],
      [side * 1.56, -0.24, 0.59],
      [side * 2.35, -0.2, 0.4],
    ],
    [
      [side * 0.92, -0.44, 0.72],
      [side * 1.55, -0.53, 0.56],
      [side * 2.22, -0.72, 0.38],
    ],
  ];

  for (const points of whiskers) {
    tube(cat, points, 0.023, dark);
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width || canvas.clientWidth || window.innerWidth);
  const height = Math.max(1, rect.height || canvas.clientHeight || window.innerHeight);

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
