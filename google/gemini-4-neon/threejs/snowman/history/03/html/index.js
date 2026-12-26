import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x131e33);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
pmremGenerator.dispose();

const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);
camera.position.set(0.32, 2.04, 5.85);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.72, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 2.8;
controls.maxDistance = 12;
controls.maxPolarAngle = Math.PI * 0.58;
controls.update();

// ライティング
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b2618, 0.7);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
keyLight.position.set(3.8, 6.2, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -2.6;
keyLight.shadow.camera.right = 2.6;
keyLight.shadow.camera.top = 4.2;
keyLight.shadow.camera.bottom = -0.8;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
rimLight.position.set(-4.2, 4.0, -3.5);
scene.add(rimLight);

// スノードーム全体グループ
const snowGlobe = new THREE.Group();
scene.add(snowGlobe);

const DOME_RADIUS = 1.65;
const DOME_CENTER_Y = 1.75;

// 1. 木の台座
const woodMat = new THREE.MeshStandardMaterial({
  color: 0x6f4324,
  roughness: 0.48,
  metalness: 0.05
});
const darkWoodMat = new THREE.MeshStandardMaterial({
  color: 0x4b2b16,
  roughness: 0.55,
  metalness: 0.05
});
const brassMat = new THREE.MeshStandardMaterial({
  color: 0xd4a64a,
  roughness: 0.28,
  metalness: 0.85
});

const baseProfile = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(1.42, 0.0),
  new THREE.Vector2(1.45, 0.06),
  new THREE.Vector2(1.41, 0.14),
  new THREE.Vector2(1.33, 0.20),
  new THREE.Vector2(1.26, 0.35),
  new THREE.Vector2(1.30, 0.45),
  new THREE.Vector2(1.28, 0.55),
  new THREE.Vector2(1.22, 0.64),
  new THREE.Vector2(1.18, 0.66),
  new THREE.Vector2(0.0, 0.66)
];
const woodBase = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 64), woodMat);
woodBase.castShadow = true;
woodBase.receiveShadow = true;
snowGlobe.add(woodBase);

const lowerBand = new THREE.Mesh(
  new THREE.TorusGeometry(1.37, 0.025, 16, 64),
  darkWoodMat
);
lowerBand.rotation.x = Math.PI / 2;
lowerBand.position.y = 0.17;
snowGlobe.add(lowerBand);

const collarRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.245, 0.026, 16, 64),
  brassMat
);
collarRing.rotation.x = Math.PI / 2;
collarRing.position.y = 0.625;
snowGlobe.add(collarRing);

// 2. ドーム内の雪の地面
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.82,
  metalness: 0.02
});

const moundProfile = [
  new THREE.Vector2(0.0, 0.58),
  new THREE.Vector2(1.18, 0.58),
  new THREE.Vector2(1.20, 0.64),
  new THREE.Vector2(0.95, 0.70),
  new THREE.Vector2(0.55, 0.74),
  new THREE.Vector2(0.0, 0.75)
];
const snowGround = new THREE.Mesh(new THREE.LatheGeometry(moundProfile, 48), snowMat);
snowGround.receiveShadow = true;
snowGlobe.add(snowGround);

const driftPositions = [
  [-0.68, 0.66, 0.42, 0.34, 0.12, 0.28],
  [0.72, 0.65, 0.35, 0.30, 0.11, 0.26],
  [-0.35, 0.66, -0.72, 0.42, 0.14, 0.32],
  [0.45, 0.66, -0.68, 0.36, 0.13, 0.30]
];
const driftGeo = new THREE.SphereGeometry(1, 20, 14);
for (const [x, y, z, sx, sy, sz] of driftPositions) {
  const drift = new THREE.Mesh(driftGeo, snowMat);
  drift.position.set(x, y, z);
  drift.scale.set(sx, sy, sz);
  drift.receiveShadow = true;
  snowGlobe.add(drift);
}

// 背景の小さな針葉樹（雪だるまの後ろに配置）
function createSnowTree(scale = 1) {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.22, 10), trunkMat);
  trunk.position.y = 0.11;
  trunk.castShadow = true;
  tree.add(trunk);

  const layers = [
    { y: 0.34, r: 0.28, h: 0.36 },
    { y: 0.56, r: 0.22, h: 0.32 },
    { y: 0.76, r: 0.15, h: 0.26 }
  ];
  for (const layer of layers) {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(layer.r, layer.h, 16), leafMat);
    foliage.position.y = layer.y;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    tree.add(foliage);

    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(layer.r * 0.72, layer.h * 0.45, 16),
      snowMat
    );
    snowCap.position.y = layer.y + layer.h * 0.28;
    tree.add(snowCap);
  }

  tree.scale.setScalar(scale);
  return tree;
}

const leftTree = createSnowTree(0.86);
leftTree.position.set(-0.76, 0.65, -0.52);
snowGlobe.add(leftTree);

const rightTree = createSnowTree(0.74);
rightTree.position.set(0.80, 0.65, -0.46);
snowGlobe.add(rightTree);

// 3. 雪だるま
const snowman = new THREE.Group();
snowGlobe.add(snowman);

// 下段（体）
const bodyRadius = 0.60;
const bodyScaleY = 0.90;
const bodyCenterY = 1.16;
const body = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius, 36, 28), snowMat);
body.scale.set(1, bodyScaleY, 1);
body.position.y = bodyCenterY;
body.castShadow = true;
body.receiveShadow = true;
snowman.add(body);

// 上段（頭）
const headRadius = 0.44;
const headScaleY = 0.94;
const headCenterY = 1.98;
const head = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 36, 28), snowMat);
head.scale.set(1, headScaleY, 1);
head.position.y = headCenterY;
head.castShadow = true;
head.receiveShadow = true;
snowman.add(head);

// マフラー（頭と体の境目）
const scarfMat = new THREE.MeshStandardMaterial({
  color: 0x1b6b4c,
  roughness: 0.85
});
const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.072, 16, 36), scarfMat);
scarfRing.rotation.x = Math.PI / 2;
scarfRing.position.y = 1.63;
scarfRing.castShadow = true;
snowman.add(scarfRing);

const scarfTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.045), scarfMat);
scarfTail1.position.set(0.24, 1.46, 0.35);
scarfTail1.rotation.set(-0.25, 0.45, 0.16);
scarfTail1.castShadow = true;
snowman.add(scarfTail1);

const scarfTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.28, 0.04), scarfMat);
scarfTail2.position.set(0.33, 1.44, 0.28);
scarfTail2.rotation.set(-0.2, 0.65, 0.30);
scarfTail2.castShadow = true;
snowman.add(scarfTail2);

// 黒い目・口・ボタン
const coalMat = new THREE.MeshStandardMaterial({
  color: 0x151518,
  roughness: 0.25,
  metalness: 0.08
});

const eyeGeo = new THREE.SphereGeometry(0.052, 18, 16);
const eyeY = 2.05;
const eyeX = 0.15;
const eyeDy = (eyeY - headCenterY) / headScaleY;
const eyeZ = Math.sqrt(headRadius * headRadius - eyeX * eyeX - eyeDy * eyeDy);

for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(eyeGeo, coalMat);
  eye.position.set(side * eyeX, eyeY, eyeZ - 0.005);
  eye.castShadow = true;
  snowman.add(eye);
}

// 笑顔の小さな石
const smileGeo = new THREE.SphereGeometry(0.022, 12, 10);
for (let i = -2; i <= 2; i++) {
  const sx = i * 0.064;
  const sy = 1.81 + i * i * 0.01;
  const sdy = (sy - headCenterY) / headScaleY;
  const sz = Math.sqrt(Math.max(0, headRadius * headRadius - sx * sx - sdy * sdy));
  const pebble = new THREE.Mesh(smileGeo, coalMat);
  pebble.position.set(sx, sy, sz - 0.003);
  snowman.add(pebble);
}

// 体のボタン
const buttonGeo = new THREE.SphereGeometry(0.042, 14, 12);
for (const by of [1.38, 1.20, 1.02]) {
  const bdy = (by - bodyCenterY) / bodyScaleY;
  const bz = Math.sqrt(Math.max(0, bodyRadius * bodyRadius - bdy * bdy));
  const button = new THREE.Mesh(buttonGeo, coalMat);
  button.position.set(0, by, bz - 0.005);
  button.castShadow = true;
  snowman.add(button);
}

// にんじんの鼻
const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xf97316,
  roughness: 0.55
});
const noseLength = 0.34;
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.062, noseLength, 20), carrotMat);
nose.rotation.x = Math.PI / 2 + 0.06;
nose.position.set(0, 1.96, headRadius + noseLength * 0.38);
nose.castShadow = true;
snowman.add(nose);

// 赤いバケツの帽子
const bucketGroup = new THREE.Group();
bucketGroup.position.set(0.04, 2.32, -0.02);
bucketGroup.rotation.set(-0.08, 0.18, -0.18);
snowman.add(bucketGroup);

const bucketMat = new THREE.MeshStandardMaterial({
  color: 0xd62828,
  roughness: 0.32,
  metalness: 0.18
});
const metalMat = new THREE.MeshStandardMaterial({
  color: 0xd1d5db,
  roughness: 0.25,
  metalness: 0.85
});

const bucketBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.34, 0.46, 32),
  bucketMat
);
bucketBody.position.y = 0.23;
bucketBody.castShadow = true;
bucketBody.receiveShadow = true;
bucketGroup.add(bucketBody);

const bucketRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.342, 0.022, 12, 36),
  bucketMat
);
bucketRim.rotation.x = Math.PI / 2;
bucketRim.position.y = 0.01;
bucketGroup.add(bucketRim);

const bucketTopBead = new THREE.Mesh(
  new THREE.TorusGeometry(0.24, 0.012, 10, 32),
  bucketMat
);
bucketTopBead.rotation.x = Math.PI / 2;
bucketTopBead.position.y = 0.455;
bucketGroup.add(bucketTopBead);

const bucketHandle = new THREE.Mesh(
  new THREE.TorusGeometry(0.355, 0.011, 10, 32, Math.PI),
  metalMat
);
bucketHandle.position.y = 0.05;
bucketHandle.rotation.x = 2.05;
bucketGroup.add(bucketHandle);

for (const side of [-1, 1]) {
  const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), metalMat);
  lug.rotation.z = Math.PI / 2;
  lug.position.set(side * 0.345, 0.05, 0);
  bucketGroup.add(lug);
}

// 枝の腕
const branchMat = new THREE.MeshStandardMaterial({
  color: 0x5b371e,
  roughness: 0.88
});

function createBranchArm(side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.48, 1.44, 0.04);
  arm.rotation.set(0.08, side * -0.18, side * -1.08);

  const mainLen = 0.72;
  const mainBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.020, 0.034, mainLen, 10),
    branchMat
  );
  mainBranch.position.y = mainLen * 0.5;
  mainBranch.castShadow = true;
  arm.add(mainBranch);

  const twig1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.018, 0.24, 8),
    branchMat
  );
  twig1.position.set(side * 0.05, mainLen * 0.78, 0.03);
  twig1.rotation.set(0.25, 0, side * -0.58);
  twig1.castShadow = true;
  arm.add(twig1);

  const twig2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.016, 0.21, 8),
    branchMat
  );
  twig2.position.set(side * -0.05, mainLen * 0.90, -0.02);
  twig2.rotation.set(-0.2, 0, side * 0.52);
  twig2.castShadow = true;
  arm.add(twig2);

  const twig3 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.014, 0.16, 8),
    branchMat
  );
  twig3.position.set(0.01, mainLen * 0.98, 0.04);
  twig3.rotation.set(0.45, 0, side * -0.12);
  twig3.castShadow = true;
  arm.add(twig3);

  return arm;
}

snowman.add(createBranchArm(-1));
snowman.add(createBranchArm(1));

// 4. 舞う雪（ガラス球内部の立体パーティクル）
const SNOW_COUNT = 280;
const snowFlakeGeo = new THREE.IcosahedronGeometry(0.024, 0);
const snowFlakeMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.4,
  metalness: 0.0,
  emissive: 0xdbeafe,
  emissiveIntensity: 0.35
});
const snowMesh = new THREE.InstancedMesh(snowFlakeGeo, snowFlakeMat, SNOW_COUNT);
snowGlobe.add(snowMesh);

const flakes = [];
const maxSnowRadius = DOME_RADIUS - 0.13;
const minSnowY = 0.78;
const dummy = new THREE.Object3D();

function spawnFlake(flake, randomY = false) {
  const y = randomY
    ? minSnowY + Math.random() * (DOME_CENTER_Y + maxSnowRadius - minSnowY)
    : DOME_CENTER_Y + maxSnowRadius * (0.55 + Math.random() * 0.42);
  const dy = y - DOME_CENTER_Y;
  const maxRAtY = Math.sqrt(Math.max(0.01, maxSnowRadius * maxSnowRadius - dy * dy));
  const r = Math.sqrt(Math.random()) * maxRAtY * 0.94;

  flake.y = y;
  flake.r = r;
  flake.angle = Math.random() * Math.PI * 2;
  flake.fallSpeed = 0.16 + Math.random() * 0.22;
  flake.swirlSpeed = (0.25 + Math.random() * 0.45) * (Math.random() < 0.5 ? 1 : -1);
  flake.wobblePhase = Math.random() * Math.PI * 2;
  flake.wobbleAmp = 0.03 + Math.random() * 0.05;
  flake.scale = 0.55 + Math.random() * 0.85;
  flake.rotX = Math.random() * Math.PI;
  flake.rotY = Math.random() * Math.PI;
}

for (let i = 0; i < SNOW_COUNT; i++) {
  const flake = {};
  spawnFlake(flake, true);
  flakes.push(flake);
}

// 5. 透明なガラス球
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xf8fbff,
  transparent: true,
  opacity: 0.16,
  roughness: 0.04,
  metalness: 0.05,
  ior: 1.45,
  reflectivity: 0.95,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  envMapIntensity: 1.8,
  depthWrite: false
});
const glassDome = new THREE.Mesh(
  new THREE.SphereGeometry(DOME_RADIUS, 64, 48),
  glassMat
);
glassDome.position.y = DOME_CENTER_Y;
glassDome.renderOrder = 2;
snowGlobe.add(glassDome);

// リサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// アニメーションループ
let prevTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;
  const elapsed = now * 0.001;

  for (let i = 0; i < SNOW_COUNT; i++) {
    const f = flakes[i];
    f.y -= f.fallSpeed * dt;
    f.angle += f.swirlSpeed * dt;

    if (f.y < minSnowY) {
      spawnFlake(f, false);
    }

    const dy = f.y - DOME_CENTER_Y;
    const maxR = Math.sqrt(Math.max(0.01, maxSnowRadius * maxSnowRadius - dy * dy)) * 0.95;
    const currentR = Math.min(f.r, maxR);
    const wobble = Math.sin(elapsed * 1.8 + f.wobblePhase) * f.wobbleAmp;
    const r = Math.min(Math.max(0, currentR + wobble), maxR);

    dummy.position.set(
      Math.cos(f.angle) * r,
      f.y,
      Math.sin(f.angle) * r
    );
    dummy.rotation.set(f.rotX + elapsed * 0.9, f.rotY + elapsed * 0.7, 0);
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    snowMesh.setMatrixAt(i, dummy.matrix);
  }
  snowMesh.instanceMatrix.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
