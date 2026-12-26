import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
// 朝の澄んだ空と雪原の霧
const skyColor = new THREE.Color(0xc9e4f8);
scene.background = skyColor;
scene.fog = new THREE.FogExp2(0xd8ecfa, 0.018);

// 正方形の画面（1:1アスペクト）を基準に全体が大きく収まり顔がよく見える初期視点
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(0.3, 2.35, 6.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.05, 1.55, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2.5;
controls.maxDistance = 18;
controls.update();

// --- ライティング（朝の斜光と雪の照り返し） ---
const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x9ab4d6, 0.9);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const morningSun = new THREE.DirectionalLight(0xfff1dc, 2.1);
morningSun.position.set(7, 6.5, 5.5);
morningSun.castShadow = true;
morningSun.shadow.mapSize.set(2048, 2048);
morningSun.shadow.camera.near = 1;
morningSun.shadow.camera.far = 30;
const d = 7;
morningSun.shadow.camera.left = -d;
morningSun.shadow.camera.right = d;
morningSun.shadow.camera.top = d;
morningSun.shadow.camera.bottom = -d;
morningSun.shadow.bias = -0.0005;
scene.add(morningSun);

// 朝の冷たい空気感の補助光
const rimLight = new THREE.DirectionalLight(0xa3c9f5, 0.65);
rimLight.position.set(-6, 4, -5);
scene.add(rimLight);

// --- 共通マテリアル ---
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf7fbff,
  roughness: 0.78,
  metalness: 0.02
});

const coalMat = new THREE.MeshStandardMaterial({
  color: 0x1b1e23,
  roughness: 0.45,
  metalness: 0.1
});

const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xf26419,
  roughness: 0.55
});

const branchMat = new THREE.MeshStandardMaterial({
  color: 0x4e3524,
  roughness: 0.9
});

const redEyeMat = new THREE.MeshStandardMaterial({
  color: 0xd91e2a,
  roughness: 0.25,
  metalness: 0.1
});

const leafMat = new THREE.MeshStandardMaterial({
  color: 0x2e6f40,
  roughness: 0.6
});

const hatMat = new THREE.MeshStandardMaterial({
  color: 0x22262e,
  roughness: 0.75
});

const ribbonMat = new THREE.MeshStandardMaterial({
  color: 0xc82838,
  roughness: 0.6
});

const scarfParentMat = new THREE.MeshStandardMaterial({
  color: 0xc82838,
  roughness: 0.8
});

const scarfChildMat = new THREE.MeshStandardMaterial({
  color: 0x2d7a53,
  roughness: 0.8
});

// --- 朝の雪原（起伏のある地面と遠くの雪山） ---
const groundGeo = new THREE.PlaneGeometry(120, 120, 96, 96);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const dist = Math.hypot(x, z);
  // 中央付近は平らにし、周囲に緩やかな雪のうねりを作る
  const flatFactor = THREE.MathUtils.smoothstep(dist, 2.2, 12.0);
  const undulation =
    Math.sin(x * 0.18) * Math.cos(z * 0.18) * 0.65 +
    Math.sin(x * 0.45 + z * 0.3) * 0.22;
  posAttr.setY(i, undulation * flatFactor);
}
groundGeo.computeVertexNormals();

const ground = new THREE.Mesh(groundGeo, snowMat);
ground.receiveShadow = true;
scene.add(ground);

// 遠くの雪丘（地平線の奥行き）
function createSnowHill(x, z, rx, ry, rz) {
  const geo = new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, snowMat);
  mesh.position.set(x, -0.2, z);
  mesh.scale.set(rx, ry, rz);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
createSnowHill(-18, -26, 16, 4.5, 12);
createSnowHill(16, -30, 20, 5.8, 14);
createSnowHill(0, -38, 26, 6.5, 15);

// --- パーツ生成ヘルパー ---
function createCarrot(length, radius) {
  const geo = new THREE.ConeGeometry(radius, length, 16);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, length * 0.45);
  const mesh = new THREE.Mesh(geo, carrotMat);
  mesh.castShadow = true;
  return mesh;
}

function createBranchArm(length, thickness, flip = 1) {
  const group = new THREE.Group();

  // メインの枝
  const mainGeo = new THREE.CylinderGeometry(thickness * 0.65, thickness, length, 8);
  mainGeo.translate(0, length * 0.5, 0);
  const mainBranch = new THREE.Mesh(mainGeo, branchMat);
  mainBranch.castShadow = true;
  group.add(mainBranch);

  // 小枝1（指先のような分岐）
  const twig1Geo = new THREE.CylinderGeometry(thickness * 0.35, thickness * 0.55, length * 0.36, 6);
  twig1Geo.translate(0, length * 0.18, 0);
  const twig1 = new THREE.Mesh(twig1Geo, branchMat);
  twig1.position.set(0, length * 0.68, 0);
  twig1.rotation.z = flip * 0.55;
  twig1.rotation.x = 0.2;
  twig1.castShadow = true;
  group.add(twig1);

  // 小枝2
  const twig2Geo = new THREE.CylinderGeometry(thickness * 0.3, thickness * 0.48, length * 0.28, 6);
  twig2Geo.translate(0, length * 0.14, 0);
  const twig2 = new THREE.Mesh(twig2Geo, branchMat);
  twig2.position.set(0, length * 0.78, 0);
  twig2.rotation.z = -flip * 0.48;
  twig2.rotation.x = -0.15;
  twig2.castShadow = true;
  group.add(twig2);

  return group;
}

function createScarf(neckRadius, scarfMat) {
  const group = new THREE.Group();
  const torusGeo = new THREE.TorusGeometry(neckRadius, neckRadius * 0.24, 14, 32);
  torusGeo.rotateX(Math.PI / 2);
  const ring = new THREE.Mesh(torusGeo, scarfMat);
  ring.castShadow = true;
  group.add(ring);

  // 垂れ下がる端
  const tailGeo = new THREE.BoxGeometry(neckRadius * 0.42, neckRadius * 1.15, neckRadius * 0.16);
  const tail = new THREE.Mesh(tailGeo, scarfMat);
  tail.position.set(neckRadius * 0.55, -neckRadius * 0.55, neckRadius * 0.72);
  tail.rotation.set(0.18, -0.25, -0.18);
  tail.castShadow = true;
  group.add(tail);

  return group;
}

// --- 雪だるま本体（親と子） ---
function createSnowman({
  bodyRadius,
  headRadius,
  scarfMat,
  withHat = false,
  headTiltZ = 0,
  headTurnY = 0
}) {
  const snowman = new THREE.Group();

  // 胴体（少し縦につぶした雪玉）
  const bodyGeo = new THREE.SphereGeometry(bodyRadius, 32, 24);
  const body = new THREE.Mesh(bodyGeo, snowMat);
  body.scale.set(1.03, 0.94, 1.03);
  body.position.y = bodyRadius * 0.88;
  body.castShadow = true;
  body.receiveShadow = true;
  snowman.add(body);

  // 胴体のボタン（炭）
  for (let i = 0; i < 2; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.075, 12, 12), coalMat);
    const angleY = (i === 0 ? 0.22 : -0.12);
    btn.position.set(
      0,
      body.position.y + Math.sin(angleY) * bodyRadius * 0.92,
      Math.cos(angleY) * bodyRadius * 1.01
    );
    btn.castShadow = true;
    snowman.add(btn);
  }

  // マフラー
  const neckY = body.position.y + bodyRadius * 0.84;
  const scarf = createScarf(headRadius * 0.82, scarfMat);
  scarf.position.y = neckY;
  snowman.add(scarf);

  // 頭部グループ
  const headGroup = new THREE.Group();
  headGroup.position.y = neckY + headRadius * 0.78;
  headGroup.rotation.z = headTiltZ;
  headGroup.rotation.y = headTurnY;
  snowman.add(headGroup);

  const headGeo = new THREE.SphereGeometry(headRadius, 32, 24);
  const head = new THREE.Mesh(headGeo, snowMat);
  head.scale.set(1.02, 0.97, 1.0);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // 黒い目（2つ）
  const eyeRadius = headRadius * 0.11;
  const eyeGeo = new THREE.SphereGeometry(eyeRadius, 16, 16);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(
      side * headRadius * 0.34,
      headRadius * 0.18,
      headRadius * 0.91
    );
    eye.scale.set(1, 1.08, 0.75);
    eye.castShadow = true;
    headGroup.add(eye);
  });

  // にんじんの鼻
  const carrot = createCarrot(headRadius * 0.78, headRadius * 0.13);
  carrot.position.set(0, -headRadius * 0.02, headRadius * 0.92);
  carrot.rotation.x = 0.06;
  headGroup.add(carrot);

  // 笑顔の口（小さな炭の粒を並べる）
  const mouthCount = 5;
  for (let i = 0; i < mouthCount; i++) {
    const t = (i / (mouthCount - 1)) * 2 - 1; // -1 〜 1
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 0.045, 10, 10),
      coalMat
    );
    const mx = t * headRadius * 0.32;
    const my = -headRadius * 0.36 + (t * t) * headRadius * 0.11;
    const mz = Math.sqrt(Math.max(0, headRadius * headRadius - mx * mx - my * my)) * 0.98;
    dot.position.set(mx, my, mz);
    headGroup.add(dot);
  }

  // バケツ帽（親雪だるま用）
  if (withHat) {
    const hatGroup = new THREE.Group();
    hatGroup.position.set(-headRadius * 0.08, headRadius * 0.86, 0);
    hatGroup.rotation.z = 0.12;

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 0.85, headRadius * 0.85, headRadius * 0.08, 28),
      hatMat
    );
    brim.castShadow = true;
    hatGroup.add(brim);

    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 0.56, headRadius * 0.62, headRadius * 0.75, 28),
      hatMat
    );
    crown.position.y = headRadius * 0.4;
    crown.castShadow = true;
    hatGroup.add(crown);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 0.61, headRadius * 0.63, headRadius * 0.14, 28),
      ribbonMat
    );
    band.position.y = headRadius * 0.11;
    hatGroup.add(band);

    headGroup.add(hatGroup);
  }

  // 枝の腕（左右）
  const leftArm = createBranchArm(bodyRadius * 1.15, bodyRadius * 0.06, 1);
  leftArm.position.set(-bodyRadius * 0.86, body.position.y + bodyRadius * 0.25, 0.05);
  leftArm.rotation.set(0.15, 0, 1.05);
  snowman.add(leftArm);

  const rightArm = createBranchArm(bodyRadius * 1.15, bodyRadius * 0.06, -1);
  rightArm.position.set(bodyRadius * 0.86, body.position.y + bodyRadius * 0.25, 0.05);
  rightArm.rotation.set(0.15, 0, -1.05);
  snowman.add(rightArm);

  return { group: snowman, leftArm, rightArm, headGroup };
}

// 背の高い親の雪だるま（左側に配置し、少し子に寄り添う角度）
const parent = createSnowman({
  bodyRadius: 1.02,
  headRadius: 0.66,
  scarfMat: scarfParentMat,
  withHat: true,
  headTiltZ: -0.07,
  headTurnY: 0.18
});
parent.group.position.set(-0.78, 0, -0.1);
parent.group.rotation.y = 0.16;
// 右腕を少し下げて子どもの肩に寄り添わせる
parent.rightArm.rotation.set(0.25, 0.1, -1.32);
scene.add(parent.group);

// 小さな子の雪だるま（右側に寄り添う）
const child = createSnowman({
  bodyRadius: 0.68,
  headRadius: 0.46,
  scarfMat: scarfChildMat,
  withHat: false,
  headTiltZ: 0.09,
  headTurnY: -0.2
});
child.group.position.set(0.76, 0, 0.15);
child.group.rotation.y = -0.18;
// 左腕を親側へ軽く伸ばす
child.leftArm.rotation.set(0.2, -0.1, 1.28);
scene.add(child.group);

// --- 足元の赤い目の雪うさぎ ---
function createSnowRabbit() {
  const rabbit = new THREE.Group();

  // ふっくらした体（半楕円球）
  const bodyGeo = new THREE.SphereGeometry(0.32, 28, 20);
  const body = new THREE.Mesh(bodyGeo, snowMat);
  body.scale.set(0.92, 0.82, 1.18);
  body.position.set(0, 0.21, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  rabbit.add(body);

  // 丸いしっぽ
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), snowMat);
  tail.position.set(0, 0.2, -0.36);
  tail.castShadow = true;
  rabbit.add(tail);

  // 長い耳（2本・葉っぱや雪の造形風）
  [-1, 1].forEach((side) => {
    const earGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const ear = new THREE.Mesh(earGeo, snowMat);
    ear.scale.set(0.85, 2.7, 0.45);
    ear.position.set(side * 0.095, 0.48, -0.05);
    ear.rotation.set(-0.38, side * 0.15, -side * 0.18);
    ear.castShadow = true;
    rabbit.add(ear);
  });

  // 赤い目（南天の実のようなつやのある赤）
  const eyeGeo = new THREE.SphereGeometry(0.042, 16, 16);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, redEyeMat);
    eye.position.set(side * 0.145, 0.26, 0.27);
    eye.scale.set(0.85, 1.05, 1.05);
    eye.castShadow = true;
    rabbit.add(eye);
  });

  // 頭頂の小さな緑の葉（雪うさぎの定番アクセント）
  [-1, 1].forEach((side) => {
    const leafGeo = new THREE.SphereGeometry(0.045, 12, 10);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(1.5, 0.22, 0.75);
    leaf.position.set(side * 0.045, 0.455, 0.08);
    leaf.rotation.set(0.25, side * 0.4, -side * 0.25);
    leaf.castShadow = true;
    rabbit.add(leaf);
  });

  return rabbit;
}

const rabbit = createSnowRabbit();
rabbit.position.set(0.18, 0, 1.18);
rabbit.rotation.y = -0.25;
scene.add(rabbit);

// --- リサイズ対応 ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// --- アニメーションループ ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // ごく控えめな朝の空気の揺らぎ
  parent.headGroup.rotation.z = -0.07 + Math.sin(t * 1.1) * 0.015;
  child.headGroup.rotation.z = 0.09 + Math.cos(t * 1.3) * 0.02;
  rabbit.position.y = Math.abs(Math.sin(t * 2.2)) * 0.012;

  controls.update();
  renderer.render(scene, camera);
}

animate();
