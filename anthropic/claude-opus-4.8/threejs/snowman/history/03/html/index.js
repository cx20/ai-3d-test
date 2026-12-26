import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ===== 基本セットアップ =====
const canvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101522);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
// 正方形画面で雪だるまの顔がよく見え、全体が大きく収まる初期視点
camera.position.set(0, 2.6, 7.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 1.9, 0);
controls.minDistance = 4;
controls.maxDistance = 18;
controls.update();

// ===== ライト =====
scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const keyLight = new THREE.DirectionalLight(0xfff3e0, 1.6);
keyLight.position.set(4, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x88aaff, 0.4);
fillLight.position.set(-5, 3, -4);
scene.add(fillLight);

const globeRoot = new THREE.Group();
scene.add(globeRoot);

// ===== 木の台座 =====
const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8, metalness: 0.05 });
const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.85, metalness: 0.05 });

// 下段の広い土台
const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.55, 48), woodDark);
baseBottom.position.y = 0.275;
baseBottom.castShadow = true;
baseBottom.receiveShadow = true;
globeRoot.add(baseBottom);

// 上段の台座（ガラス球を受ける）
const baseTop = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.45, 48), wood);
baseTop.position.y = 0.6;
baseTop.castShadow = true;
baseTop.receiveShadow = true;
globeRoot.add(baseTop);

// 装飾のリング
const rim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.08, 16, 48), woodDark);
rim.rotation.x = Math.PI / 2;
rim.position.y = 0.83;
rim.castShadow = true;
globeRoot.add(rim);

// ===== スノードーム内部の雪原（地面） =====
const groundY = 0.85;
const snowGround = new THREE.Mesh(
  new THREE.SphereGeometry(1.7, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 1.0, metalness: 0 })
);
snowGround.scale.set(1, 0.18, 1);
snowGround.position.y = groundY;
snowGround.receiveShadow = true;
globeRoot.add(snowGround);

// ===== 雪だるま =====
const snowman = new THREE.Group();
snowman.position.y = groundY;
globeRoot.add(snowman);

const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });

// 胴体（下）
const bodyLower = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 32), snowMat);
bodyLower.position.y = 0.52;
bodyLower.castShadow = true;
bodyLower.receiveShadow = true;
snowman.add(bodyLower);

// 胴体（中）
const bodyMid = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 32), snowMat);
bodyMid.position.y = 1.18;
bodyMid.castShadow = true;
bodyMid.receiveShadow = true;
snowman.add(bodyMid);

// 頭
const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 32), snowMat);
head.position.y = 1.72;
head.castShadow = true;
head.receiveShadow = true;
snowman.add(head);

// 黒い目
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.1 });
const eyeGeo = new THREE.SphereGeometry(0.045, 16, 16);
// 顔は +Z 方向を向く
const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
eyeL.position.set(-0.11, 1.80, 0.30);
snowman.add(eyeL);
const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
eyeR.position.set(0.11, 1.80, 0.30);
snowman.add(eyeR);

// にんじんの鼻
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.06, 0.32, 20),
  new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6, metalness: 0.05 })
);
nose.position.set(0, 1.70, 0.33);
nose.rotation.x = Math.PI / 2; // 前方へ突き出す
nose.castShadow = true;
snowman.add(nose);

// 石ボタン（黒）
const buttonMat = eyeMat;
for (let i = 0; i < 3; i++) {
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), buttonMat);
  btn.position.set(0, 1.28 - i * 0.18, 0.42 - i * 0.03);
  snowman.add(btn);
}

// 口（小さな黒い石を弧状に）
for (let i = 0; i < 5; i++) {
  const t = (i / 4 - 0.5) * 1.4;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), buttonMat);
  dot.position.set(t * 0.14, 1.64 - Math.cos(t) * 0.02, 0.325);
  snowman.add(dot);
}

// ===== 枝の腕 =====
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95, metalness: 0 });

function makeArm(side) {
  const arm = new THREE.Group();
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 8), branchMat);
  main.position.y = 0.35;
  main.castShadow = true;
  arm.add(main);
  // 小枝2本
  const twigA = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.28, 6), branchMat);
  twigA.position.set(0, 0.6, 0);
  twigA.rotation.z = 0.7;
  twigA.geometry.translate(0, 0.14, 0);
  twigA.position.set(0, 0.5, 0);
  arm.add(twigA);
  const twigB = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.24, 6), branchMat);
  twigB.geometry.translate(0, 0.12, 0);
  twigB.position.set(0, 0.58, 0);
  twigB.rotation.z = -0.6;
  arm.add(twigB);

  arm.position.set(0.42 * side, 1.18, 0);
  arm.rotation.z = -Math.PI / 2.3 * side; // 斜め上へ広げる
  return arm;
}
snowman.add(makeArm(1));
snowman.add(makeArm(-1));

// ===== 赤いバケツ（帽子） =====
const bucket = new THREE.Group();
const redMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.5, metalness: 0.1 });

// バケツ本体（上が広く、底が狭い逆さバケツ）
const bucketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 32, 1, true), redMat);
bucketBody.position.y = 0.21;
bucketBody.castShadow = true;
bucket.add(bucketBody);
// 底（かぶっているので上面が天面）
const bucketTop = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), redMat);
bucketTop.rotation.x = -Math.PI / 2;
bucketTop.position.y = 0.42;
bucketTop.castShadow = true;
bucket.add(bucketTop);
// 縁のリム
const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 12, 32), redMat);
bucketRim.rotation.x = Math.PI / 2;
bucketRim.position.y = 0;
bucket.add(bucketRim);
// 持ち手
const handle = new THREE.Mesh(
  new THREE.TorusGeometry(0.27, 0.012, 8, 24, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4, metalness: 0.6 })
);
handle.position.y = 0.21;
handle.rotation.y = Math.PI / 2;
bucket.add(handle);

bucket.position.set(0, 1.90, 0);
bucket.rotation.z = 0.12; // 少し傾けてかぶせる
snowman.add(bucket);

// ===== 舞う雪（ドーム内のパーティクル） =====
const SNOW_COUNT = 400;
const snowR = 1.62;
const snowCenterY = groundY + 0.9;
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowVel = new Float32Array(SNOW_COUNT);

function randomInSphere() {
  let x, y, z;
  do {
    x = Math.random() * 2 - 1;
    y = Math.random() * 2 - 1;
    z = Math.random() * 2 - 1;
  } while (x * x + y * y + z * z > 1);
  return [x, y, z];
}

for (let i = 0; i < SNOW_COUNT; i++) {
  const [x, y, z] = randomInSphere();
  snowPositions[i * 3] = x * snowR;
  snowPositions[i * 3 + 1] = snowCenterY + y * snowR * 0.85;
  snowPositions[i * 3 + 2] = z * snowR;
  snowVel[i] = 0.2 + Math.random() * 0.5;
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowFlakeMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.05,
  sizeAttenuation: true,
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
});
const snowPoints = new THREE.Points(snowGeo, snowFlakeMat);
globeRoot.add(snowPoints);

// ===== 透明なガラス球 =====
const glassGeo = new THREE.SphereGeometry(1.7, 64, 48);
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  roughness: 0.02,
  metalness: 0,
  transmission: 1.0,
  thickness: 0.4,
  transparent: true,
  opacity: 0.25,
  ior: 1.45,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
  envMapIntensity: 1.0,
});
const glass = new THREE.Mesh(glassGeo, glassMat);
glass.position.y = groundY;
glass.renderOrder = 2;
globeRoot.add(glass);

// ===== 簡易環境（ガラスの反射用） =====
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.background = new THREE.Color(0x334466);
const envLight = new THREE.HemisphereLight(0xffffff, 0x223344, 1.0);
envScene.add(envLight);
const envTex = pmrem.fromScene(envScene, 0.04).texture;
scene.environment = envTex;
pmrem.dispose();

// ===== アニメーション =====
const clock = new THREE.Clock();
const bottomY = snowCenterY - snowR * 0.85;
const topY = snowCenterY + snowR * 0.85;

function animate() {
  const dt = clock.getDelta();
  const pos = snowGeo.attributes.position.array;

  for (let i = 0; i < SNOW_COUNT; i++) {
    const iy = i * 3 + 1;
    pos[iy] -= snowVel[i] * dt;
    // 左右にゆらぎ
    pos[i * 3] += Math.sin(clock.elapsedTime * 1.5 + i) * dt * 0.08;

    if (pos[iy] < bottomY) {
      // 上から再投入（球内に収める）
      const [x, , z] = randomInSphere();
      pos[i * 3] = x * snowR;
      pos[iy] = topY;
      pos[i * 3 + 2] = z * snowR;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

// ===== リサイズ対応（正方形キャンバス） =====
function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
