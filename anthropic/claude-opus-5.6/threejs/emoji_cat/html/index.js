import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- 基本設定 ----------
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeaf4fb);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(1.6, 0.9, 7);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.25, 0);
controls.enableDamping = true;
controls.minDistance = 3;
controls.maxDistance = 25;

// ---------- ライト ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0xffe2b0, 2.0));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
keyLight.position.set(2, 4, 6);
scene.add(keyLight);

// ---------- 色 ----------
const mat = (color, roughness = 0.65) =>
  new THREE.MeshStandardMaterial({ color, roughness });

const M = {
  fur: mat(0xffc83d),
  stripe: mat(0xe88b1a),
  innerEar: mat(0xff8fa3),
  muzzle: mat(0xfff3d6),
  eye: mat(0x3b2a25, 0.25),
  highlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  nose: mat(0xf4678a, 0.4),
  mouth: mat(0x5a3a2e),
  whisker: mat(0x8a6248),
};

// ---------- ヘルパー ----------
const cat = new THREE.Group();
scene.add(cat);

function add(geometry, material, position, scale = [1, 1, 1], parent = cat) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

const sphere = new THREE.SphereGeometry(1, 64, 48);

// 頭(楕円体)の半径と、正面側の表面の z 座標
const HEAD = { x: 1.6, y: 1.32, z: 1.2 };
const surfaceZ = (x, y) =>
  HEAD.z * Math.sqrt(Math.max(0, 1 - (x / HEAD.x) ** 2 - (y / HEAD.y) ** 2));

// 両端を丸めたチューブ
function roundTube(points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points);
  add(new THREE.TubeGeometry(curve, 32, radius, 12), material, [0, 0, 0]);
  for (const p of [points[0], points[points.length - 1]]) {
    add(sphere, material, p.toArray(), [radius, radius, radius]);
  }
}

// 頭の表面に沿う縞模様
function stripe(x0, y0, x1, y1, radius) {
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const x = THREE.MathUtils.lerp(x0, x1, i / 8);
    const y = THREE.MathUtils.lerp(y0, y1, i / 8);
    points.push(new THREE.Vector3(x, y, surfaceZ(x, y)));
  }
  roundTube(points, radius, M.stripe);
}

// ---------- 頭と額の縞 ----------
add(sphere, M.fur, [0, 0, 0], [HEAD.x, HEAD.y, HEAD.z]);
stripe(0, 1.12, 0, 0.7, 0.075);
stripe(-0.33, 1.08, -0.27, 0.78, 0.065);
stripe(0.33, 1.08, 0.27, 0.78, 0.065);

// ---------- 口元・鼻・口 ----------
for (const s of [-1, 1]) {
  add(sphere, M.muzzle, [s * 0.24, -0.45, 1.02], [0.36, 0.28, 0.27]);
}

// 横長の球と小さな球を重ねて、丸みのある逆三角形の鼻にする
add(sphere, M.nose, [0, -0.23, 1.27], [0.17, 0.11, 0.1]);
add(sphere, M.nose, [0, -0.29, 1.27], [0.09, 0.1, 0.09]);

// 「ω」形の口:鼻の下の線 + 下向きの弧 2 つ
roundTube(
  [new THREE.Vector3(0, -0.34, 1.28), new THREE.Vector3(0, -0.46, 1.285)],
  0.025,
  M.mouth
);
for (const s of [-1, 1]) {
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (Math.PI * i) / 12;
    points.push(
      new THREE.Vector3(
        s * 0.17 + 0.17 * Math.cos(a),
        -0.46 + 0.13 * Math.sin(a),
        1.285
      )
    );
  }
  roundTube(points, 0.025, M.mouth);
}

// ---------- 左右対称の部品 ----------
const earGeometry = new THREE.ConeGeometry(0.62, 1.2, 48);
const innerEarGeometry = new THREE.ConeGeometry(0.4, 0.82, 48);
const whiskerGeometry = new THREE.CylinderGeometry(0.01, 0.024, 1, 12);
const UP = new THREE.Vector3(0, 1, 0);

for (const s of [-1, 1]) {
  // 耳
  const ear = new THREE.Group();
  ear.position.set(s * 0.98, 1.27, 0);
  ear.rotation.z = -s * 0.35;
  cat.add(ear);
  add(earGeometry, M.fur, [0, 0, 0], [1, 1, 0.55], ear);
  add(innerEarGeometry, M.innerEar, [0, -0.06, 0.15], [1, 1, 0.5], ear);

  // 目とハイライト
  const ex = s * 0.62;
  const ey = 0.12;
  const eye = new THREE.Group();
  eye.position.set(ex, ey, surfaceZ(ex, ey));
  eye.rotation.y = s * 0.3;
  cat.add(eye);
  add(sphere, M.eye, [0, 0, 0], [0.17, 0.24, 0.1], eye);
  add(sphere, M.highlight, [-0.05, 0.09, 0.085], [0.05, 0.06, 0.025], eye);

  // ひげ(片側 3 本)
  for (const [y, slope] of [[-0.18, 0.16], [-0.38, 0], [-0.58, -0.16]]) {
    const start = new THREE.Vector3(s, y, surfaceZ(1, y) - 0.03);
    const direction = new THREE.Vector3(s, slope, 0.05).normalize();
    const center = start.addScaledVector(direction, 0.5);
    const whisker = add(whiskerGeometry, M.whisker, center.toArray());
    whisker.quaternion.setFromUnitVectors(UP, direction);
  }
}

// ---------- リサイズ ----------
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  // 縦長画面でもひげまで収まるよう画角を広げる
  const halfTan = Math.tan(THREE.MathUtils.degToRad(20));
  camera.fov = THREE.MathUtils.radToDeg(
    2 * Math.atan(halfTan / Math.min(1, camera.aspect))
  );
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- 描画 ----------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
