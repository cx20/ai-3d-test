import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ============================================================
   🐱 絵文字の顔 ― ボクセル(積み木)アート
   小さな立方体をグリッド上に積んで立体で表現する
   ============================================================ */

// --- 配色(元の絵文字に近い色) ---
const COL = {
  face:     0xFFC83D, // 黄色い顔
  stripe:   0xE39B2E, // 額の縞(濃いオレンジ)
  earInner: 0xF49DB0, // 耳の内側(ピンク)
  eye:      0x292F33, // 黒い目
  nose:     0xE5758B, // 小さな鼻(ピンク)
  mouth:    0x292F33, // ω形の口
  whisker:  0xF2F2F2, // ひげ(白)
};

// --- ボクセル格納用 Map ("x,y,z" -> {x,y,z,color}) 後勝ちで上書き ---
const voxels = new Map();
function set(x, y, z, color) {
  voxels.set(`${x},${y},${z}`, { x, y, z, color });
}

// --- 頭:つぶした回転楕円体をボクセル化 ---
const R = 12;   // 顔の半径(xy)
const RZ = 7;   // 奥行き半径
const frontMap = new Map(); // "x,y" -> 一番手前のz(表面の高さ)

for (let x = -R; x <= R; x++) {
  for (let y = -R; y <= R; y++) {
    const d2 = x * x + y * y;
    if (d2 > R * R) continue;
    const t = 1 - d2 / (R * R);
    const zr = Math.round(RZ * Math.sqrt(t));
    for (let z = -zr; z <= zr; z++) set(x, y, z, COL.face);
    frontMap.set(`${x},${y}`, zr);
  }
}
function frontZ(x, y) {
  const v = frontMap.get(`${x},${y}`);
  return v === undefined ? null : v;
}
// 表面の1つ手前にパーツを置く(埋まらないように)
function place(x, y, color, dz = 1) {
  const f = frontZ(x, y);
  if (f === null) return;
  set(x, y, f + dz, color);
}

// --- 三角の耳(段々のボクセル三角形, 厚みあり) ---
function buildEar(cx) {
  // 外側(黄色)
  for (let r = 0; r <= 6; r++) {
    const y = 8 + r;
    const half = 3 - Math.floor(r / 2); // 3,3,2,2,1,1,0
    for (let x = -half; x <= half; x++) {
      for (let z = -2; z <= 2; z++) set(cx + x, y, z, COL.face);
    }
  }
  // 内側(ピンク)― 表面より手前に
  for (let r = 1; r <= 4; r++) {
    const y = 8 + r;
    const half = Math.max(0, (3 - Math.floor(r / 2)) - 1);
    for (let x = -half; x <= half; x++) {
      const gx = cx + x;
      const f = frontZ(gx, y);
      set(gx, y, f !== null ? f + 1 : 3, COL.earInner);
    }
  }
}
buildEar(-7);
buildEar(7);

// --- 額の縞(縦3本) ---
for (const sx of [-3, 0, 3]) {
  for (let y = 8; y <= 10; y++) place(sx, y, COL.stripe);
}

// --- 黒い目(左右対称の角ばったブロック) ---
for (const s of [-1, 1]) {
  for (let x = 5; x <= 6; x++) {
    for (let y = 1; y <= 3; y++) place(s * x, y, COL.eye);
  }
}

// --- 小さな鼻(逆三角形, 中央は少し突き出す) ---
[[-1, -1], [0, -1], [1, -1], [0, -2]].forEach(([x, y]) => place(x, y, COL.nose));
place(0, -1, COL.nose, 2); // 鼻先を前に

// --- ω形の口(2つのカップが中央で繋がる) ---
const mouth = [
  [-3, -3], [-3, -4], [-2, -5], [-1, -4], [-1, -3], // 左カップ
  [0, -3],                                          // 中央の山
  [1, -3], [1, -4], [2, -5], [3, -4], [3, -3],      // 右カップ
];
mouth.forEach(([x, y]) => place(x, y, COL.mouth));

// --- 左右のひげ(頬から外側へ, 輪郭の外まで伸ばす) ---
function whisker(dir, startY, slope) {
  const startX = 7;
  let zAnchor = null;
  for (let i = 0; i <= 11; i++) {
    const x = dir * (startX + i);
    const y = Math.round(startY + slope * i);
    const f = frontZ(x, y);
    if (zAnchor === null && f !== null) zAnchor = f + 1;
    const base = zAnchor !== null ? zAnchor : RZ + 1;
    const z = f !== null ? Math.max(base, f + 1) : base;
    set(x, y, z, COL.whisker);
  }
}
whisker(1, -1, 0.25);  whisker(1, -3, 0);  whisker(1, -5, -0.25);
whisker(-1, -1, 0.25); whisker(-1, -3, 0); whisker(-1, -5, -0.25);

/* ============================================================
   three.js セットアップ
   ============================================================ */
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x5b6b7e); // 黄・黒・白が映える配色

// --- ボクセルを1つの InstancedMesh にまとめて描画 ---
const list = [...voxels.values()];
const geo = new THREE.BoxGeometry(0.94, 0.94, 0.94); // 隙間で積み木感
const mat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.0 });
const mesh = new THREE.InstancedMesh(geo, mat, list.length);

const mtx = new THREE.Matrix4();
const col = new THREE.Color();
const min = new THREE.Vector3(Infinity, Infinity, Infinity);
const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);

list.forEach((v, i) => {
  mtx.makeTranslation(v.x, v.y, v.z);
  mesh.setMatrixAt(i, mtx);
  mesh.setColorAt(i, col.set(v.color));
  min.min(new THREE.Vector3(v.x, v.y, v.z));
  max.max(new THREE.Vector3(v.x, v.y, v.z));
});
mesh.instanceMatrix.needsUpdate = true;
mesh.instanceColor.needsUpdate = true;
scene.add(mesh);

// バウンディングボックス(耳・ひげの先端を含む)
const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
const sizeX = max.x - min.x;
const sizeY = max.y - min.y;
const sizeZ = max.z - min.z;

// --- ライト(黄色がくすまないよう十分な明るさ) ---
scene.add(new THREE.HemisphereLight(0xffffff, 0x404858, 1.0));
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const dir = new THREE.DirectionalLight(0xffffff, 1.1);
dir.position.set(0.6, 0.8, 1.0);
scene.add(dir);

// --- カメラ & コントロール ---
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.copy(center);

function frameCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const fov = camera.fov * Math.PI / 180;
  const fitH = (sizeY / 2) / Math.tan(fov / 2);
  const fitW = (sizeX / 2) / Math.tan(fov / 2) / aspect;
  const dist = (Math.max(fitH, fitW) + sizeZ / 2) * 1.2;
  camera.position.set(center.x, center.y, center.z + dist);
  camera.updateProjectionMatrix();
  controls.update();
}
frameCamera();

// --- リサイズ対応 ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- 描画ループ ---
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
