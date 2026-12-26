import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン・カメラ・レンダラーの初期化
const canvas = document.querySelector('canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b19);
scene.fog = new THREE.FogExp2(0x060b19, 0.032);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);
// 正方形画面でも顔がよく見え、全体が大きく収まる初期視点
camera.position.set(2.3, 2.35, 4.4);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.05, 1.48, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 2.0;
controls.maxDistance = 18.0;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// ライティング（月明かり・環境光）
const hemiLight = new THREE.HemisphereLight(0x3a5a9c, 0x0e1628, 0.9);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xa8c8ff, 1.35);
moonLight.position.set(-5, 9, 6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 25;
const d = 6;
moonLight.shadow.camera.left = -d;
moonLight.shadow.camera.right = d;
moonLight.shadow.camera.top = d;
moonLight.shadow.camera.bottom = -d;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);

// 星空（星々 + 三日月）
const starCount = 1200;
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
const starPalette = [
  new THREE.Color(0xffffff),
  new THREE.Color(0xcce0ff),
  new THREE.Color(0xffe9c4),
];

for (let i = 0; i < starCount; i++) {
  const radius = 38 + Math.random() * 45;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(Math.random() * 0.92); // 地平線より上に配置
  starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * Math.cos(phi) + 1;
  starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

  const col = starPalette[Math.floor(Math.random() * starPalette.length)];
  const brightness = 0.55 + Math.random() * 0.45;
  starColors[i * 3] = col.r * brightness;
  starColors[i * 3 + 1] = col.g * brightness;
  starColors[i * 3 + 2] = col.b * brightness;
}

const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
const starMat = new THREE.PointsMaterial({
  size: 0.28,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// 遠景の月
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.4, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff4d6 })
);
moonMesh.position.set(-16, 17, -26);
scene.add(moonMesh);

// 雪の地面（なだらかな起伏付き）
const groundGeo = new THREE.PlaneGeometry(46, 46, 72, 72);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const z = gPos.getZ(i);
  const dist = Math.hypot(x, z);
  const mound = Math.max(0, 1 - dist / 14) * 0.08;
  const wave = Math.sin(x * 0.45) * Math.cos(z * 0.45) * 0.06;
  gPos.setY(i, mound + wave * Math.min(1, dist * 0.25));
}
groundGeo.computeVertexNormals();

const snowGroundMat = new THREE.MeshStandardMaterial({
  color: 0xdce8fa,
  roughness: 0.85,
  metalness: 0.02,
});
const ground = new THREE.Mesh(groundGeo, snowGroundMat);
ground.receiveShadow = true;
scene.add(ground);

// 雪だるま本体グループ
const snowman = new THREE.Group();
scene.add(snowman);

const snowBodyMat = new THREE.MeshStandardMaterial({
  color: 0xf4f8ff,
  roughness: 0.72,
  metalness: 0.02,
});

// 下段（胴体）
const bottomRadius = 0.88;
const bottomSphere = new THREE.Mesh(
  new THREE.SphereGeometry(bottomRadius, 40, 32),
  snowBodyMat
);
bottomSphere.scale.set(1.04, 0.94, 1.04);
bottomSphere.position.y = 0.78;
bottomSphere.castShadow = true;
bottomSphere.receiveShadow = true;
snowman.add(bottomSphere);

// 中段（胸）
const middleRadius = 0.64;
const middleSphere = new THREE.Mesh(
  new THREE.SphereGeometry(middleRadius, 40, 32),
  snowBodyMat
);
middleSphere.scale.set(1.02, 0.95, 1.02);
middleSphere.position.y = 1.92;
middleSphere.castShadow = true;
middleSphere.receiveShadow = true;
snowman.add(middleSphere);

// 上段（頭部）
const headRadius = 0.46;
const headGroup = new THREE.Group();
headGroup.position.set(0, 2.78, 0);
snowman.add(headGroup);

const headSphere = new THREE.Mesh(
  new THREE.SphereGeometry(headRadius, 40, 32),
  snowBodyMat
);
headSphere.castShadow = true;
headSphere.receiveShadow = true;
headGroup.add(headSphere);

// 胴体のボタン（炭）
const coalMat = new THREE.MeshStandardMaterial({
  color: 0x16181d,
  roughness: 0.55,
  metalness: 0.05,
});

const buttonPositions = [
  [0, 2.12, 0.61],
  [0, 1.88, 0.63],
  [0, 1.64, 0.58],
];
buttonPositions.forEach(([bx, by, bz]) => {
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), coalMat);
  btn.position.set(bx, by, bz);
  btn.scale.set(1, 1, 0.65);
  btn.castShadow = true;
  snowman.add(btn);
});

// 黒い目（ハイライトの小さな白粒付きで表情豊かに）
const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
[-1, 1].forEach((side) => {
  const eyeGroup = new THREE.Group();
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 18), coalMat);
  eye.scale.set(0.95, 1.1, 0.7);
  eyeGroup.add(eye);

  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 10, 10),
    eyeHighlightMat
  );
  glint.position.set(side * 0.014, 0.018, 0.032);
  eyeGroup.add(glint);

  eyeGroup.position.set(side * 0.165, 0.09, 0.415);
  eyeGroup.rotation.y = side * 0.34;
  eyeGroup.rotation.x = -0.15;
  headGroup.add(eyeGroup);
});

// にんじんの鼻（段差のある円錐形状）
const carrotGroup = new THREE.Group();
carrotGroup.position.set(0, -0.01, 0.44);
carrotGroup.rotation.x = 0.06;
headGroup.add(carrotGroup);

const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xf26419,
  roughness: 0.55,
});
const carrotMain = new THREE.Mesh(
  new THREE.ConeGeometry(0.068, 0.42, 20),
  carrotMat
);
carrotMain.rotation.x = Math.PI / 2;
carrotMain.position.z = 0.19;
carrotMain.castShadow = true;
carrotGroup.add(carrotMain);

// にんじんの節リング
for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.052 - i * 0.012, 0.006, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xc94a0c, roughness: 0.7 })
  );
  ring.position.z = 0.07 + i * 0.085;
  carrotGroup.add(ring);
}

// 口（小さな炭の粒をアーチ状に配置）
const smileCount = 5;
for (let i = 0; i < smileCount; i++) {
  const t = (i / (smileCount - 1)) * 2 - 1; // -1 .. 1
  const mx = t * 0.145;
  const my = -0.165 + t * t * 0.042;
  const mz = Math.sqrt(Math.max(0.01, headRadius * headRadius - mx * mx - my * my)) - 0.005;
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 12), coalMat);
  pebble.position.set(mx, my, mz);
  headGroup.add(pebble);
}

// 紺のシルクハット
const hatGroup = new THREE.Group();
hatGroup.position.set(-0.04, 0.41, -0.02);
hatGroup.rotation.set(-0.06, 0, 0.11); // 少し斜めに被せて粋な印象に
headGroup.add(hatGroup);

const navyFeltMat = new THREE.MeshStandardMaterial({
  color: 0x132247,
  roughness: 0.82,
  metalness: 0.05,
});
const hatRibbonMat = new THREE.MeshStandardMaterial({
  color: 0x264385,
  roughness: 0.5,
  metalness: 0.1,
});

// つば（Brim）
const brim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.47, 0.032, 36),
  navyFeltMat
);
brim.castShadow = true;
brim.receiveShadow = true;
hatGroup.add(brim);

// クラウン（胴部分）
const crown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.31, 0.285, 0.46, 36),
  navyFeltMat
);
crown.position.y = 0.24;
crown.castShadow = true;
hatGroup.add(crown);

// トップの縁取り（滑らかな丸み）
const crownTop = new THREE.Mesh(
  new THREE.TorusGeometry(0.295, 0.018, 12, 36),
  navyFeltMat
);
crownTop.rotation.x = Math.PI / 2;
crownTop.position.y = 0.468;
hatGroup.add(crownTop);

// リボンバンド
const ribbon = new THREE.Mesh(
  new THREE.CylinderGeometry(0.293, 0.29, 0.075, 36),
  hatRibbonMat
);
ribbon.position.y = 0.055;
hatGroup.add(ribbon);

// オレンジのマフラー
const scarfGroup = new THREE.Group();
scarfGroup.position.set(0, 2.38, 0);
snowman.add(scarfGroup);

const scarfMainMat = new THREE.MeshStandardMaterial({
  color: 0xf46b1a,
  roughness: 0.85,
});
const scarfStripeMat = new THREE.MeshStandardMaterial({
  color: 0xffb347,
  roughness: 0.85,
});

// 首元のメインリング
const neckWrap = new THREE.Mesh(
  new THREE.TorusGeometry(0.44, 0.105, 18, 36),
  scarfMainMat
);
neckWrap.rotation.x = Math.PI / 2 + 0.06;
neckWrap.castShadow = true;
neckWrap.receiveShadow = true;
scarfGroup.add(neckWrap);

// 二重巻き風のサブリング
const neckWrapUpper = new THREE.Mesh(
  new THREE.TorusGeometry(0.415, 0.075, 16, 36),
  scarfMainMat
);
neckWrapUpper.rotation.x = Math.PI / 2 - 0.04;
neckWrapUpper.position.y = 0.065;
neckWrapUpper.castShadow = true;
scarfGroup.add(neckWrapUpper);

// 結び目
const knot = new THREE.Mesh(
  new THREE.SphereGeometry(0.115, 18, 18),
  scarfMainMat
);
knot.scale.set(1.15, 0.95, 0.95);
knot.position.set(0.26, -0.02, 0.39);
knot.castShadow = true;
scarfGroup.add(knot);

// 垂れ下がるマフラーの端（2本）とフリンジ
function createScarfTail(length, width, x, y, z, rotX, rotY, rotZ) {
  const tailGroup = new THREE.Group();
  tailGroup.position.set(x, y, z);
  tailGroup.rotation.set(rotX, rotY, rotZ);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, length, 0.048),
    scarfMainMat
  );
  body.position.y = -length / 2;
  body.castShadow = true;
  tailGroup.add(body);

  // 縞模様のアクセント
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.004, 0.055, 0.052),
    scarfStripeMat
  );
  stripe.position.y = -length + 0.1;
  tailGroup.add(stripe);

  // フリンジ（房）
  const fringeCount = 5;
  for (let i = 0; i < fringeCount; i++) {
    const fx = ((i / (fringeCount - 1)) - 0.5) * (width - 0.025);
    const fringe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.09, 8),
      scarfStripeMat
    );
    fringe.position.set(fx, -length - 0.04, 0);
    tailGroup.add(fringe);
  }

  return tailGroup;
}

scarfGroup.add(createScarfTail(0.62, 0.17, 0.3, -0.04, 0.43, -0.18, 0.25, -0.16));
scarfGroup.add(createScarfTail(0.48, 0.16, 0.21, -0.05, 0.45, -0.24, 0.12, -0.04));

// 枝の腕（左右それぞれ枝分かれ付き）
const branchMat = new THREE.MeshStandardMaterial({
  color: 0x4a2e1b,
  roughness: 0.92,
});

function createBranchArm(side) {
  const armGroup = new THREE.Group();
  armGroup.position.set(side * 0.56, 2.02, 0.04);
  armGroup.rotation.set(0.08, side * -0.18, side * 0.52);

  // メインの枝
  const mainLen = 0.78;
  const mainBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.042, mainLen, 12),
    branchMat
  );
  mainBranch.position.set(side * (mainLen / 2), 0, 0);
  mainBranch.rotation.z = -side * (Math.PI / 2);
  mainBranch.castShadow = true;
  armGroup.add(mainBranch);

  // 小枝1（上向き）
  const twig1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.022, 0.26, 10),
    branchMat
  );
  twig1.position.set(side * 0.62, 0.09, 0.02);
  twig1.rotation.set(0.15, 0, -side * 0.85);
  twig1.castShadow = true;
  armGroup.add(twig1);

  // 小枝2（前向き）
  const twig2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.02, 0.22, 10),
    branchMat
  );
  twig2.position.set(side * 0.74, -0.03, 0.06);
  twig2.rotation.set(0.55, 0, -side * 1.35);
  twig2.castShadow = true;
  armGroup.add(twig2);

  // 小枝3（下向き）
  const twig3 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.018, 0.18, 10),
    branchMat
  );
  twig3.position.set(side * 0.52, -0.07, -0.03);
  twig3.rotation.set(-0.2, 0, -side * 2.15);
  twig3.castShadow = true;
  armGroup.add(twig3);

  return armGroup;
}

snowman.add(createBranchArm(-1));
snowman.add(createBranchArm(1));

// 足元の暖かく光るランタン
const lanternGroup = new THREE.Group();
lanternGroup.position.set(1.06, 0.04, 0.68);
lanternGroup.rotation.y = -0.35;
scene.add(lanternGroup);

const ironMat = new THREE.MeshStandardMaterial({
  color: 0x1e2229,
  roughness: 0.45,
  metalness: 0.78,
});

// ランタンの台座
const lanternBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.19, 0.06, 8),
  ironMat
);
lanternBase.position.y = 0.03;
lanternBase.castShadow = true;
lanternBase.receiveShadow = true;
lanternGroup.add(lanternBase);

// 暖かいガラス発光部（ホヤ）
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xffb84d,
  emissive: 0xff7b1c,
  emissiveIntensity: 2.2,
  roughness: 0.25,
  transparent: true,
  opacity: 0.92,
});
const lanternGlass = new THREE.Mesh(
  new THREE.CylinderGeometry(0.135, 0.125, 0.3, 8),
  glassMat
);
lanternGlass.position.y = 0.21;
lanternGroup.add(lanternGlass);

// 内部の炎コア
const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff3cc });
const flameCore = new THREE.Mesh(
  new THREE.SphereGeometry(0.055, 16, 16),
  flameMat
);
flameCore.scale.set(0.85, 1.45, 0.85);
flameCore.position.y = 0.2;
lanternGroup.add(flameCore);

// 4本の金属フレーム支柱
for (let i = 0; i < 4; i++) {
  const angle = (i * Math.PI) / 2 + Math.PI / 4;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.31, 8),
    ironMat
  );
  pillar.position.set(Math.cos(angle) * 0.145, 0.21, Math.sin(angle) * 0.145);
  pillar.castShadow = true;
  lanternGroup.add(pillar);
}

// ランタンの屋根（笠）と持ち手リング
const lanternRoof = new THREE.Mesh(
  new THREE.ConeGeometry(0.2, 0.14, 8),
  ironMat
);
lanternRoof.position.y = 0.43;
lanternRoof.castShadow = true;
lanternGroup.add(lanternRoof);

const lanternCap = new THREE.Mesh(
  new THREE.SphereGeometry(0.032, 12, 12),
  ironMat
);
lanternCap.position.y = 0.51;
lanternGroup.add(lanternCap);

const handleRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.055, 0.009, 10, 24),
  ironMat
);
handleRing.position.y = 0.56;
lanternGroup.add(handleRing);

// ランタンの暖色ポイントライト（雪だるまと雪面を下から照らす）
const lanternLight = new THREE.PointLight(0xff8c2b, 5.2, 7.5, 1.5);
lanternLight.position.set(0, 0.24, 0);
lanternLight.castShadow = true;
lanternLight.shadow.mapSize.set(1024, 1024);
lanternLight.shadow.bias = -0.001;
lanternGroup.add(lanternLight);

// ウィンドウリサイズ対応
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}
window.addEventListener('resize', onWindowResize);

// アニメーションループ（ランタンの穏やかな炎の揺らぎ）
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const t = clock.getElapsedTime();
  const flicker =
    Math.sin(t * 7.5) * 0.18 +
    Math.sin(t * 13.2) * 0.08 +
    Math.cos(t * 4.1) * 0.1;

  lanternLight.intensity = 5.2 + flicker;
  glassMat.emissiveIntensity = 2.2 + flicker * 0.22;
  flameCore.scale.y = 1.45 + flicker * 0.15;

  controls.update();
  renderer.render(scene, camera);
}

animate();
