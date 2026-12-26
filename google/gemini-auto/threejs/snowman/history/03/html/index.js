import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン・カメラ・レンダラーの初期化
const canvas = document.querySelector('canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x16213e);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.35, 5.4);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

// コントロール設定
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 1.15, 0);
controls.minDistance = 2.5;
controls.maxDistance = 12;

// ライティング
const ambientLight = new THREE.AmbientLight(0xdce8ff, 0.85);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 2.2);
mainLight.position.set(4, 7, 5);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(1024, 1024);
mainLight.shadow.camera.near = 1;
mainLight.shadow.camera.far = 20;
const d = 3;
mainLight.shadow.camera.left = -d;
mainLight.shadow.camera.right = d;
mainLight.shadow.camera.top = d;
mainLight.shadow.camera.bottom = -d;
mainLight.shadow.bias = -0.001;
scene.add(mainLight);

const rimLight = new THREE.DirectionalLight(0x88ccff, 1.1);
rimLight.position.set(-4, 3, -4);
scene.add(rimLight);

// スノードーム全体のグループ
const domeGroup = new THREE.Group();
scene.add(domeGroup);

// 1. 木の台座
const woodMat = new THREE.MeshStandardMaterial({
  color: 0x6b3e26,
  roughness: 0.65,
  metalness: 0.05
});
const woodDarkMat = new THREE.MeshStandardMaterial({
  color: 0x4a2816,
  roughness: 0.7,
  metalness: 0.05
});

const baseBottom = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.62, 0.25, 64), woodDarkMat);
baseBottom.position.y = 0.125;
baseBottom.receiveShadow = true;
baseBottom.castShadow = true;
domeGroup.add(baseBottom);

const baseMiddle = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 0.3, 64), woodMat);
baseMiddle.position.y = 0.4;
baseMiddle.receiveShadow = true;
baseMiddle.castShadow = true;
domeGroup.add(baseMiddle);

const baseRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.06, 16, 64), woodDarkMat);
baseRim.rotation.x = Math.PI / 2;
baseRim.position.y = 0.55;
domeGroup.add(baseRim);

// 2. ドーム内部の雪地面
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf7fbff,
  roughness: 0.85,
  metalness: 0.02
});

const groundRadius = 1.32;
const snowGround = new THREE.Mesh(
  new THREE.SphereGeometry(groundRadius, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.22),
  snowMat
);
snowGround.scale.set(1, 0.35, 1);
snowGround.position.y = 0.23;
snowGround.receiveShadow = true;
domeGroup.add(snowGround);

// 3. 雪だるま
const snowman = new THREE.Group();
snowman.position.y = 0.55;
domeGroup.add(snowman);

// 胴体と頭
const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 32), snowMat);
bodyMesh.position.y = 0.36;
bodyMesh.castShadow = true;
bodyMesh.receiveShadow = true;
snowman.add(bodyMesh);

const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 32), snowMat);
headMesh.position.y = 0.96;
headMesh.castShadow = true;
headMesh.receiveShadow = true;
snowman.add(headMesh);

// 黒い目
const coalMat = new THREE.MeshStandardMaterial({
  color: 0x1a1a1a,
  roughness: 0.4
});
const eyeGeo = new THREE.SphereGeometry(0.032, 16, 16);

const leftEye = new THREE.Mesh(eyeGeo, coalMat);
leftEye.position.set(-0.1, 1.02, 0.275);
snowman.add(leftEye);

const rightEye = new THREE.Mesh(eyeGeo, coalMat);
rightEye.position.set(0.1, 1.02, 0.275);
snowman.add(rightEye);

// 胴体のボタン
for (let i = 0; i < 3; i++) {
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 16), coalMat);
  const angle = (i - 1) * 0.28;
  btn.position.set(0, 0.42 - i * 0.12, Math.cos(angle) * 0.415);
  snowman.add(btn);
}

// にんじんの鼻
const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xff6a00,
  roughness: 0.5
});
const noseGeo = new THREE.ConeGeometry(0.042, 0.24, 20);
noseGeo.rotateX(Math.PI / 2);
const noseMesh = new THREE.Mesh(noseGeo, carrotMat);
noseMesh.position.set(0, 0.95, 0.38);
noseMesh.castShadow = true;
snowman.add(noseMesh);

// 赤いバケツ（帽子）
const bucketGroup = new THREE.Group();
const redBucketMat = new THREE.MeshStandardMaterial({
  color: 0xd62828,
  roughness: 0.35,
  metalness: 0.2,
  side: THREE.DoubleSide
});
const silverMat = new THREE.MeshStandardMaterial({
  color: 0xd9d9d9,
  roughness: 0.3,
  metalness: 0.8
});

const bucketBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.16, 0.28, 32, 1, true),
  redBucketMat
);
bucketBody.castShadow = true;
bucketGroup.add(bucketBody);

const bucketTop = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), redBucketMat);
bucketTop.rotation.x = -Math.PI / 2;
bucketTop.position.y = 0.14;
bucketGroup.add(bucketTop);

const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 12, 32), redBucketMat);
bucketRim.rotation.x = Math.PI / 2;
bucketRim.position.y = -0.14;
bucketGroup.add(bucketRim);

// バケツの持ち手
const handleGeo = new THREE.TorusGeometry(0.18, 0.008, 8, 32, Math.PI);
const handleMesh = new THREE.Mesh(handleGeo, silverMat);
handleMesh.rotation.x = Math.PI * 0.65;
handleMesh.position.set(0, -0.04, 0.04);
bucketGroup.add(handleMesh);

bucketGroup.position.set(0.05, 1.32, -0.02);
bucketGroup.rotation.set(-0.08, 0, -0.18);
snowman.add(bucketGroup);

// 枝の腕
const branchMat = new THREE.MeshStandardMaterial({
  color: 0x4a2f1d,
  roughness: 0.85
});

function createBranchArm(side) {
  const armGroup = new THREE.Group();

  const mainBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.48, 12), branchMat);
  mainBranch.position.y = 0.24;
  mainBranch.castShadow = true;
  armGroup.add(mainBranch);

  const twig1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.16, 10), branchMat);
  twig1.position.set(side * 0.04, 0.36, 0.02);
  twig1.rotation.z = -side * 0.55;
  twig1.rotation.x = 0.25;
  armGroup.add(twig1);

  const twig2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.13, 10), branchMat);
  twig2.position.set(-side * 0.03, 0.42, -0.02);
  twig2.rotation.z = side * 0.5;
  twig2.rotation.x = -0.2;
  armGroup.add(twig2);

  armGroup.position.set(side * 0.36, 0.48, 0.04);
  armGroup.rotation.z = -side * 0.95;
  armGroup.rotation.x = 0.22;
  return armGroup;
}

snowman.add(createBranchArm(-1));
snowman.add(createBranchArm(1));

// 4. 舞う雪のパーティクル
const snowCount = 260;
const snowPositions = new Float32Array(snowCount * 3);
const snowVelocities = [];
const domeRadius = 1.48;
const domeCenterY = 1.38;

for (let i = 0; i < snowCount; i++) {
  // 球体内部のランダム座標を生成
  let x, y, z;
  do {
    x = (Math.random() * 2 - 1) * (domeRadius - 0.12);
    y = domeCenterY + (Math.random() * 2 - 1) * (domeRadius - 0.12);
    z = (Math.random() * 2 - 1) * (domeRadius - 0.12);
  } while (
    Math.hypot(x, y - domeCenterY, z) > domeRadius - 0.14 ||
    y < 0.62
  );

  snowPositions[i * 3] = x;
  snowPositions[i * 3 + 1] = y;
  snowPositions[i * 3 + 2] = z;

  snowVelocities.push({
    speedY: 0.18 + Math.random() * 0.25,
    phase: Math.random() * Math.PI * 2,
    swayAmp: 0.08 + Math.random() * 0.12,
    swayFreq: 0.8 + Math.random() * 1.2
  });
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

const snowParticleMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.032,
  transparent: true,
  opacity: 0.92
});

const snowParticles = new THREE.Points(snowGeo, snowParticleMat);
domeGroup.add(snowParticles);

// 5. 透明なガラス球
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transmission: 0.94,
  opacity: 1,
  transparent: true,
  roughness: 0.06,
  metalness: 0,
  ior: 1.45,
  thickness: 0.18,
  specularIntensity: 1,
  envMapIntensity: 1.2,
  depthWrite: false
});

const glassSphere = new THREE.Mesh(new THREE.SphereGeometry(domeRadius, 64, 64), glassMat);
glassSphere.position.y = domeCenterY;
domeGroup.add(glassSphere);

// ガラス表面のハイライト用インナーグロウ球（奥行き強調）
const innerRimMat = new THREE.MeshBasicMaterial({
  color: 0xbce0ff,
  transparent: true,
  opacity: 0.08,
  side: THREE.BackSide,
  depthWrite: false
});
const innerRim = new THREE.Mesh(new THREE.SphereGeometry(domeRadius * 0.992, 48, 48), innerRimMat);
innerRim.position.y = domeCenterY;
domeGroup.add(innerRim);

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// アニメーションループ
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  // 雪パーティクルの更新
  const posAttr = snowGeo.attributes.position;
  for (let i = 0; i < snowCount; i++) {
    const v = snowVelocities[i];
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);

    y -= v.speedY * delta;
    x += Math.sin(elapsed * v.swayFreq + v.phase) * v.swayAmp * delta;
    z += Math.cos(elapsed * v.swayFreq + v.phase) * v.swayAmp * delta;

    // 地面に到達または球の外に出たら上部へ再配置
    const distFromCenter = Math.hypot(x, y - domeCenterY, z);
    if (y < 0.62 || distFromCenter > domeRadius - 0.12) {
      const r = Math.random() * (domeRadius - 0.35);
      const theta = Math.random() * Math.PI * 2;
      x = Math.cos(theta) * r;
      z = Math.sin(theta) * r;
      const maxH = Math.sqrt(Math.max(0, (domeRadius - 0.15) ** 2 - r * r));
      y = domeCenterY + maxH * (0.4 + Math.random() * 0.55);
    }

    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;

  // 雪だるまのわずかな揺れ
  snowman.rotation.z = Math.sin(elapsed * 1.4) * 0.025;

  controls.update();
  renderer.render(scene, camera);
}

animate();
