import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

// ===== Renderer =====
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

// ===== Scene =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070f);
scene.fog = new THREE.FogExp2(0x05070f, 0.012);

// ===== Camera (正方形・顔がよく見え全体が大きく収まる) =====
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
camera.position.set(2.6, 4.2, 10.5);

// ===== Controls =====
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 3.0, 0);
controls.minDistance = 4;
controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI * 0.95;

// ===== 星空 (Points) =====
function makeStars() {
  const count = 1500;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // 上半球ドーム状に配置
    const r = 120 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random()); // 0..PI/2 (上空寄り)
    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) + 5;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const t = Math.random();
    col.setHSL(0.6, 0.15, 0.6 + t * 0.4);
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.9,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false
  });
  return new THREE.Points(geo, mat);
}
scene.add(makeStars());

// 大きな満月風の光る球
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(6, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xcdd6ff })
);
moon.position.set(-55, 45, -90);
scene.add(moon);

// ===== ライト =====
const ambient = new THREE.AmbientLight(0x4a5a80, 0.6);
scene.add(ambient);

// 月光 (冷たい青)
const moonLight = new THREE.DirectionalLight(0x9fb4ff, 0.8);
moonLight.position.set(-30, 40, -20);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 120;
moonLight.shadow.camera.left = -20;
moonLight.shadow.camera.right = 20;
moonLight.shadow.camera.top = 20;
moonLight.shadow.camera.bottom = -20;
moonLight.shadow.bias = -0.0004;
scene.add(moonLight);

// ランタンの暖色ポイントライト
const lanternLight = new THREE.PointLight(0xffb24d, 2.4, 22, 2.0);
lanternLight.position.set(2.4, 0.9, 2.4);
lanternLight.castShadow = true;
lanternLight.shadow.mapSize.set(1024, 1024);
lanternLight.shadow.bias = -0.0005;
scene.add(lanternLight);

// ===== マテリアル =====
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.85, metalness: 0.0 });
const blackMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4, metalness: 0.1 });
const hatMat = new THREE.MeshStandardMaterial({ color: 0x1a2250, roughness: 0.35, metalness: 0.2 }); // 紺のシルクハット
const scarfMat = new THREE.MeshStandardMaterial({ color: 0xff7b1a, roughness: 0.7 });               // オレンジのマフラー
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.5 });               // にんじんの鼻
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 });              // 枝

// ===== 地面 (雪原) =====
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(60, 64),
  new THREE.MeshStandardMaterial({ color: 0xdfe6f5, roughness: 1.0 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ===== 雪だるま本体 =====
const snowman = new THREE.Group();
scene.add(snowman);

// 下の玉
const bottom = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 48), snowMat);
bottom.position.y = 1.6;
bottom.castShadow = true; bottom.receiveShadow = true;
snowman.add(bottom);

// 中の玉
const middle = new THREE.Mesh(new THREE.SphereGeometry(1.15, 48, 48), snowMat);
middle.position.y = 3.55;
middle.castShadow = true; middle.receiveShadow = true;
snowman.add(middle);

// 頭
const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 48, 48), snowMat);
head.position.y = 5.0;
head.castShadow = true; head.receiveShadow = true;
snowman.add(head);

// ===== 目 (黒) =====
function makeEye(x) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), blackMat);
  eye.position.set(x, 5.18, 0.72);
  eye.castShadow = true;
  snowman.add(eye);
}
makeEye(-0.28);
makeEye(0.28);

// ===== にんじんの鼻 =====
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 20), carrotMat);
nose.position.set(0, 5.0, 0.85);
nose.rotation.x = Math.PI / 2;
nose.castShadow = true;
snowman.add(nose);

// ===== 口 (黒い石を並べて笑顔) =====
for (let i = 0; i < 5; i++) {
  const a = (i / 4 - 0.5) * 1.1;              // -0.55..0.55
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), blackMat);
  dot.position.set(Math.sin(a) * 0.55, 4.72 - Math.cos(a) * 0.08, 0.80);
  snowman.add(dot);
}

// ===== ボタン (胴の黒い石) =====
for (let i = 0; i < 3; i++) {
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 20), blackMat);
  btn.position.set(0, 3.85 - i * 0.55, 1.05 - i * 0.08);
  btn.castShadow = true;
  snowman.add(btn);
}

// ===== 枝の腕 =====
function makeArm(side) {
  const arm = new THREE.Group();
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 8), branchMat);
  upper.position.y = 0.75;
  upper.castShadow = true;
  arm.add(upper);

  // 枝分かれ
  const twig1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.6, 6), branchMat);
  twig1.position.set(0, 1.35, 0);
  twig1.rotation.z = 0.7;
  twig1.castShadow = true;
  arm.add(twig1);

  const twig2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.5, 6), branchMat);
  twig2.position.set(0, 1.2, 0);
  twig2.rotation.z = -0.6;
  twig2.castShadow = true;
  arm.add(twig2);

  arm.position.set(side * 1.0, 3.55, 0);
  arm.rotation.z = side * -1.05; // 外側・上向きに
  snowman.add(arm);
}
makeArm(1);
makeArm(-1);

// ===== 紺のシルクハット =====
const hat = new THREE.Group();
const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 40), hatMat);
brim.castShadow = true;
hat.add(brim);
const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 1.0, 40), hatMat);
crown.position.y = 0.54;
crown.castShadow = true;
hat.add(crown);
const topLid = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 40), hatMat);
topLid.position.y = 1.04;
hat.add(topLid);
// ハットのリボン
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.615, 0.18, 40),
  new THREE.MeshStandardMaterial({ color: 0x0c0f26, roughness: 0.5 }));
band.position.y = 0.2;
hat.add(band);
hat.position.set(0, 5.62, 0);
hat.rotation.z = 0.08;
snowman.add(hat);

// ===== オレンジのマフラー =====
const scarf = new THREE.Group();
// 首に巻く輪 (トーラス)
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.22, 20, 40), scarfMat);
ring.rotation.x = Math.PI / 2;
ring.scale.set(1, 1, 0.65);
ring.position.y = 4.35;
ring.castShadow = true;
scarf.add(ring);
// 垂れ下がる部分
const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.2, 0.18), scarfMat);
tail.position.set(0.45, 3.7, 0.65);
tail.rotation.z = 0.12;
tail.castShadow = true;
scarf.add(tail);
const tailEnd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.2), scarfMat);
tailEnd.position.set(0.5, 3.1, 0.68);
tailEnd.castShadow = true;
scarf.add(tailEnd);
snowman.add(scarf);

// ===== ランタン (足元) =====
const lantern = new THREE.Group();
// 底・天板
const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 16), blackMat);
lantern.add(lanternBase);
const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 16), blackMat);
lanternTop.position.y = 0.95;
lantern.add(lanternTop);
// 柱4本
for (let i = 0; i < 4; i++) {
  const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), blackMat);
  post.position.set(Math.cos(ang) * 0.24, 0.42, Math.sin(ang) * 0.24);
  lantern.add(post);
}
// 光るガラス部分
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xffb24d,
  emissive: 0xffa033,
  emissiveIntensity: 2.2,
  roughness: 0.3,
  transparent: true,
  opacity: 0.85
});
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 16), glassMat);
glass.position.y = 0.45;
lantern.add(glass);
// 吊り手
const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 24), blackMat);
handle.position.y = 1.12;
handle.rotation.x = Math.PI / 2;
handle.scale.set(1, 1, 1);
lantern.add(handle);

lantern.position.set(2.4, 0.06, 2.4);
lantern.traverse((o) => { if (o.isMesh) o.castShadow = true; });
lanternLight.position.set(2.4, 0.5, 2.4);
scene.add(lantern);

// ランタンの淡い光のハロ
const halo = new THREE.Mesh(
  new THREE.SphereGeometry(0.45, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.18 })
);
halo.position.copy(lanternLight.position);
scene.add(halo);

// ===== リサイズ対応 (正方形を維持) =====
function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  // CSSで中央寄せ
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  canvas.style.display = 'block';
  canvas.style.margin = 'auto';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ===== アニメーション =====
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  // ランタンのゆらぎ
  lanternLight.intensity = 2.4 + Math.sin(t * 6.0) * 0.25 + Math.sin(t * 13.3) * 0.12;
  glassMat.emissiveIntensity = 2.2 + Math.sin(t * 6.0) * 0.3;
  controls.update();
  renderer.render(scene, camera);
}
animate();
