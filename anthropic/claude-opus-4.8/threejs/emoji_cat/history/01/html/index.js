import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ===== 基本セットアップ =====
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0f0f3);

const camera = new THREE.PerspectiveCamera(
  45, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.set(0, 0.3, 6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.1, 0);

// ===== ライト =====
scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(3, 4, 5);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
fillLight.position.set(-4, -1, 2);
scene.add(fillLight);

// ===== 色の定義 =====
const COLORS = {
  face:     0xf2a03c, // オレンジ系の黄土色
  earInner: 0xf2b6c1, // 内耳のピンク
  eye:      0x2b2420, // 黒
  highlight:0xffffff, // 目のハイライト
  nose:     0xe8846e, // 鼻のピンク
  dark:     0x4a3b30, // 口・ヒゲの暗い茶
};

function mat(color, shininess = 20) {
  return new THREE.MeshPhongMaterial({ color, shininess });
}

// 猫全体をまとめるグループ
const cat = new THREE.Group();
scene.add(cat);

// ===== 顔（頭）：少し横に広い球 =====
const head = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 48), mat(COLORS.face));
head.scale.set(1.15, 1.0, 0.9); // 横に広く、奥行きは少し潰す
cat.add(head);

// ===== 耳：円錐 =====
function makeEar(sign) {
  const ear = new THREE.Group();

  // 外耳
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 4), mat(COLORS.face));
  outer.rotation.y = Math.PI / 4; // 四角錐の面を正面に向ける
  ear.add(outer);

  // 内耳（一回り小さく、少し前へ）
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 4), mat(COLORS.earInner));
  inner.rotation.y = Math.PI / 4;
  inner.position.set(0, -0.05, 0.18);
  ear.add(inner);

  // 位置と傾き
  ear.position.set(sign * 1.05, 1.5, 0);
  ear.rotation.z = sign * -0.35; // 外側に傾ける
  return ear;
}
cat.add(makeEar(1));
cat.add(makeEar(-1));

// ===== 目：縦長の黒い楕円 + 白ハイライト =====
function makeEye(sign) {
  const eye = new THREE.Group();

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 32), mat(COLORS.eye, 60));
  ball.scale.set(0.8, 1.25, 0.8); // 縦長に
  eye.add(ball);

  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), mat(COLORS.highlight, 80));
  hl.position.set(0.08, 0.12, 0.22);
  eye.add(hl);

  eye.position.set(sign * 0.6, 0.25, 1.4);
  return eye;
}
cat.add(makeEye(1));
cat.add(makeEye(-1));

// ===== 鼻：小さな逆三角（下向き円錐）=====
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 3), mat(COLORS.nose, 40));
nose.rotation.x = Math.PI;      // 逆さに
nose.rotation.y = Math.PI / 6;  // 三角の向き調整
nose.position.set(0, -0.2, 1.55);
cat.add(nose);

// ===== 口：「ω」型を2つのトーラス弧で =====
function makeMouthCurve(sign) {
  const curve = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.03, 12, 32, Math.PI),
    mat(COLORS.dark)
  );
  curve.rotation.z = Math.PI;              // 上に膨らむ弧
  curve.position.set(sign * 0.22, -0.52, 1.5);
  return curve;
}
cat.add(makeMouthCurve(1));
cat.add(makeMouthCurve(-1));

// ===== ヒゲ：細い円柱 =====
function makeWhisker(sign, y, angle) {
  const w = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1.3, 8),
    mat(COLORS.dark)
  );
  w.rotation.z = Math.PI / 2 + angle; // 横向き＋傾き
  w.position.set(sign * 1.15, y, 1.25);
  return w;
}
[ 0.12, -0.1, -0.32 ].forEach((y, i) => {
  const angle = (i - 1) * 0.18; // 上は上向き、下は下向き
  cat.add(makeWhisker(1, y, -angle));
  cat.add(makeWhisker(-1, y, angle));
});

// ===== リサイズ対応 =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== アニメーションループ =====
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
