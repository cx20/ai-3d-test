import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const COLORS = {
  face: 0xffc933,
  core: 0xd99a1c,
  stripe: 0xc8741f,
  earInner: 0xff9a9a,
  eye: 0x17120f,
  highlight: 0xffffff,
  nose: 0xf0647c,
  mouth: 0x5b3218,
  whisker: 0x6e4526,
};

// ---------- レンダラー・シーン ----------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdff1fa);

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;

scene.add(new THREE.HemisphereLight(0xffffff, 0xe8c99a, 1.9));

const sun = new THREE.DirectionalLight(0xffffff, 2.1);
sun.position.set(-22, 34, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 130,
});
sun.shadow.normalBias = 0.06;
scene.add(sun);

const rim = new THREE.DirectionalLight(0xffffff, 0.9);
rim.position.set(25, 12, -35);
scene.add(rim);

// ---------- ボクセルデータ ----------
const voxels = new Map();
const keyOf = (x, y, z) => `${x},${y},${z}`;
const put = (x, y, z, color) => voxels.set(keyOf(x, y, z), { x, y, z, color });

// 頭: 正面をやや平たくした丸い立体
const RX = 17;
const RY = 14.8;
const RZ = 11;
const POWER = 2.4;

function insideHead(x, y, z) {
  return (
    Math.pow(Math.abs(x) / RX, POWER) +
    Math.pow(Math.abs(y) / RY, POWER) +
    Math.pow(Math.abs(z) / RZ, POWER)
  ) < 1;
}

for (let x = -17; x <= 17; x++) {
  for (let y = -15; y <= 15; y++) {
    for (let z = -11; z <= 11; z++) {
      if (insideHead(x, y, z)) put(x, y, z, COLORS.face);
    }
  }
}

// 指定した列で最も手前にある頭のブロックの z
function frontZ(x, y) {
  for (let z = 11; z >= 0; z--) {
    if (insideHead(x, y, z)) return z;
  }
  return null;
}

// 顔の表面から手前へ部品を積む
function putOnFace(x, y, color, layers = 1) {
  const z = frontZ(x, y);
  if (z === null) return;
  for (let i = 1; i <= layers; i++) put(x, y, z + i, color);
}

// 耳: 縁を1段高くし、内側のピンクをくぼませる
function inTriangle(px, py, [a, b, c]) {
  const side = (p, q) =>
    (q[0] - p[0]) * (py - p[1]) - (q[1] - p[1]) * (px - p[0]);
  const s1 = side(a, b);
  const s2 = side(b, c);
  const s3 = side(c, a);
  return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
}

const earOuter = [[3, 12], [15.8, 5], [15.1, 23.2]];
const earInner = [[6.5, 13], [13.8, 8], [13.9, 20.5]];

for (const side of [-1, 1]) {
  for (let x = 3; x <= 16; x++) {
    for (let y = 5; y <= 23; y++) {
      if (!inTriangle(x, y, earOuter)) continue;
      const inner = inTriangle(x, y, earInner);
      const front = inner ? 3 : 4;
      for (let z = -3; z <= front; z++) {
        if (insideHead(x, y, z)) continue;
        put(side * x, y, z, inner && z === front ? COLORS.earInner : COLORS.face);
      }
    }
  }
}

// 額の縞: 中央と左右の3本
for (let y = 8; y <= 14; y++) {
  for (let x = -1; x <= 1; x++) {
    if (y === 8 && x !== 0) continue;
    putOnFace(x, y, COLORS.stripe);
  }
}
for (const side of [-1, 1]) {
  for (let y = 9; y <= 13; y++) {
    for (let x = 5; x <= 6; x++) {
      if (y === 9 && x === 5) continue;
      putOnFace(side * x, y, COLORS.stripe);
    }
  }
}

// 目: 角を落とした縦長のブロック
for (const side of [-1, 1]) {
  for (let x = 5; x <= 8; x++) {
    for (let y = -1; y <= 4; y++) {
      const corner = (x === 5 || x === 8) && (y === -1 || y === 4);
      if (!corner) putOnFace(side * x, y, COLORS.eye);
    }
  }
}
putOnFace(-7, 3, COLORS.highlight);
putOnFace(6, 3, COLORS.highlight);

// 鼻: 小さな逆台形
for (let x = -2; x <= 2; x++) putOnFace(x, -3, COLORS.nose, 2);
for (let x = -1; x <= 1; x++) putOnFace(x, -4, COLORS.nose, 2);

// ω形の口
putOnFace(0, -5, COLORS.mouth);
putOnFace(0, -6, COLORS.mouth);
for (const side of [-1, 1]) {
  for (const [x, y] of [[1, -7], [2, -8], [3, -8], [4, -7], [5, -6]]) {
    putOnFace(side * x, y, COLORS.mouth);
  }
}

// ひげ: 頬の表面をたどり、輪郭の外まで伸ばす
for (const side of [-1, 1]) {
  for (const { y0, slope } of [
    { y0: -1, slope: 0.2 },
    { y0: -4, slope: 0 },
    { y0: -7, slope: -0.2 },
  ]) {
    let previousZ = null;
    for (let x = 11; x <= 23; x++) {
      const y = Math.round(y0 + (x - 11) * slope);
      const surface = frontZ(x, y);
      const z = surface !== null ? surface + 1 : previousZ;
      const top = previousZ === null ? z : Math.max(z, previousZ - 1);
      for (let k = z; k <= top; k++) put(side * x, y, k, COLORS.whisker);
      previousZ = z;
    }
  }
}

// ---------- ボクセルをインスタンス化 ----------
const DIRECTIONS = [
  [1, 0, 0], [-1, 0, 0],
  [0, 1, 0], [0, -1, 0],
  [0, 0, 1], [0, 0, -1],
];

const surfaceKeys = new Set();
for (const [key, v] of voxels) {
  if (DIRECTIONS.some(([x, y, z]) => !voxels.has(keyOf(v.x + x, v.y + y, v.z + z)))) {
    surfaceKeys.add(key);
  }
}

// 表面のすぐ内側だけを残し、ブロックの隙間から向こう側が透けるのを防ぐ
const visible = [];
for (const [key, v] of voxels) {
  const isSurface = surfaceKeys.has(key);
  const isBacking = !isSurface && DIRECTIONS.some(
    ([x, y, z]) => surfaceKeys.has(keyOf(v.x + x, v.y + y, v.z + z)),
  );
  if (isSurface || isBacking) visible.push({ ...v, isSurface });
}

const cat = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0 }),
  visible.length,
);
cat.castShadow = true;
cat.receiveShadow = true;

const dummy = new THREE.Object3D();
const color = new THREE.Color();
const bounds = new THREE.Box3();
const point = new THREE.Vector3();

visible.forEach((v, i) => {
  dummy.position.set(v.x, v.y, v.z);
  dummy.scale.setScalar(v.isSurface ? 0.94 : 1);
  dummy.updateMatrix();
  cat.setMatrixAt(i, dummy.matrix);

  color.set(v.isSurface ? v.color : COLORS.core);
  if (v.isSurface && v.color === COLORS.face) {
    const noise = Math.sin(v.x * 12.99 + v.y * 78.23 + v.z * 37.72) * 43758.55;
    color.multiplyScalar(0.95 + (noise - Math.floor(noise)) * 0.08);
  }
  cat.setColorAt(i, color);
  bounds.expandByPoint(point.set(v.x, v.y, v.z));
});

bounds.expandByScalar(0.5);
const center = bounds.getCenter(new THREE.Vector3());
const size = bounds.getSize(new THREE.Vector3());
cat.position.set(-center.x, -center.y, 0);
cat.instanceMatrix.needsUpdate = true;
cat.instanceColor.needsUpdate = true;
cat.computeBoundingSphere();
scene.add(cat);

// ---------- 画面サイズに合わせたカメラ ----------
let fitDistance = null;

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const nextDistance =
    Math.max(size.y / 2 / tan, size.x / 2 / (tan * camera.aspect)) * 1.08 + 6;

  controls.minDistance = Math.max(30, nextDistance * 0.4);
  controls.maxDistance = nextDistance * 2.5;
  camera.far = nextDistance * 4;
  camera.updateProjectionMatrix();

  if (fitDistance === null) {
    camera.position.set(0, 0, nextDistance);
  } else {
    // 現在の回転とズーム倍率を保つ
    camera.position.sub(controls.target)
      .multiplyScalar(nextDistance / fitDistance)
      .add(controls.target);
  }
  fitDistance = nextDistance;
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
