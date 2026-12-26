import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン・レンダラー・カメラの初期設定
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();

// 夕暮れの空（グラデーションドーム）とフォグ
const fogColor = new THREE.Color(0xc87a6b);
scene.fog = new THREE.FogExp2(fogColor, 0.022);

const skyGeo = new THREE.SphereGeometry(80, 32, 24);
const posAttr = skyGeo.attributes.position;
const skyColors = [];
const topColor = new THREE.Color(0x1b294b);     // 天頂の深い群青
const midColor = new THREE.Color(0x7c4d6b);     // 中間の紫がかった茜色
const horizonColor = new THREE.Color(0xf28c52); // 地平線付近の夕焼け橙色
const groundSkyColor = new THREE.Color(0x4a3b52);

for (let i = 0; i < posAttr.count; i++) {
  const y = posAttr.getY(i) / 80;
  const c = new THREE.Color();
  if (y >= 0.35) {
    c.lerpColors(midColor, topColor, (y - 0.35) / 0.65);
  } else if (y >= 0.0) {
    c.lerpColors(horizonColor, midColor, y / 0.35);
  } else {
    c.lerpColors(horizonColor, groundSkyColor, Math.min(1, -y * 4));
  }
  skyColors.push(c.r, c.g, c.b);
}
skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(skyColors, 3));
const skyMat = new THREE.MeshBasicMaterial({
  vertexColors: true,
  side: THREE.BackSide,
  depthWrite: false,
  fog: false
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// カメラ（正方形画面で顔がよく見え、全体が大きく収まる初期視点）
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(1.3, 2.35, 6.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-0.35, 1.85, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 2.5;
controls.maxDistance = 18;
controls.update();

// ライティング（夕方の低い太陽＋空からの冷たい環境光）
const hemiLight = new THREE.HemisphereLight(0x8fa8d6, 0x6b5868, 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xff9d5c, 2.4);
sunLight.position.set(8, 5.5, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 30;
const d = 7;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// 輪郭を浮かび上がらせる逆光リムライト
const rimLight = new THREE.DirectionalLight(0x7c9ce0, 0.7);
rimLight.position.set(-6, 4, -7);
scene.add(rimLight);

// 夕方の太陽球体
const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xffb36b, fog: false })
);
sunDisc.position.set(32, 11, -38);
scene.add(sunDisc);

// 共通マテリアル
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xf4f7fc,
  roughness: 0.78,
  metalness: 0.02
});
const groundSnowMat = new THREE.MeshStandardMaterial({
  color: 0xe6ecf5,
  roughness: 0.88,
  metalness: 0.0
});
const redKnitMat = new THREE.MeshStandardMaterial({
  color: 0xc9242b,
  roughness: 0.88,
  metalness: 0.02
});
const redRibMat = new THREE.MeshStandardMaterial({
  color: 0xa61920,
  roughness: 0.92,
  metalness: 0.02
});
const greenScarfMat = new THREE.MeshStandardMaterial({
  color: 0x1e6b3a,
  roughness: 0.85,
  metalness: 0.02
});
const greenAccentMat = new THREE.MeshStandardMaterial({
  color: 0x144d29,
  roughness: 0.9,
  metalness: 0.02
});
const charcoalMat = new THREE.MeshStandardMaterial({
  color: 0x1c1d21,
  roughness: 0.65
});
const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xe86417,
  roughness: 0.55
});
const woodMat = new THREE.MeshStandardMaterial({
  color: 0x4a2f1d,
  roughness: 0.92
});
const firLeafMat = new THREE.MeshStandardMaterial({
  color: 0x1b4228,
  roughness: 0.85
});

// 1. 夕方の雪原（起伏のある野原）
const groundGeo = new THREE.PlaneGeometry(90, 90, 96, 96);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const z = gPos.getZ(i);
  const distFromCenter = Math.hypot(x + 0.3, z);
  // 中心付近は平坦にし、周囲の野原に緩やかな雪のうねりを作る
  const blend = THREE.MathUtils.smoothstep(distFromCenter, 2.2, 12.0);
  const wave =
    Math.sin(x * 0.22) * Math.cos(z * 0.22) * 0.55 +
    Math.sin(x * 0.5 + z * 0.35) * 0.2;
  gPos.setY(i, wave * blend);
}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo, groundSnowMat);
ground.receiveShadow = true;
scene.add(ground);

// 2. 3段の雪だるま
const snowman = new THREE.Group();
snowman.position.set(-0.95, 0, 0.25);
snowman.rotation.y = 0.24; // 顔がカメラ側を自然に向く角度
scene.add(snowman);

// 下段・中段・上段の雪玉
const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(0.92, 36, 28), snowMat);
bottomBall.scale.set(1.04, 0.94, 1.04);
bottomBall.position.y = 0.82;
bottomBall.castShadow = true;
bottomBall.receiveShadow = true;
snowman.add(bottomBall);

const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.68, 36, 28), snowMat);
midBall.scale.set(1.02, 0.96, 1.02);
midBall.position.y = 2.02;
midBall.castShadow = true;
midBall.receiveShadow = true;
snowman.add(midBall);

const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.49, 36, 28), snowMat);
headBall.position.y = 2.95;
headBall.castShadow = true;
headBall.receiveShadow = true;
snowman.add(headBall);

// 炭のボタン（中段の前面）
[2.22, 1.98, 1.74].forEach((by, idx) => {
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), charcoalMat);
  const angle = (idx - 1) * 0.04;
  btn.position.set(Math.sin(angle) * 0.67, by, 0.64 - Math.abs(by - 2.02) * 0.22);
  btn.scale.z = 0.65;
  btn.castShadow = true;
  snowman.add(btn);
});

// 顔のパーツ（頭部のローカルグループ）
const headGroup = new THREE.Group();
headGroup.position.set(0, 2.95, 0);
snowman.add(headGroup);

// 黒い目（左右）
[-1, 1].forEach((side) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 18), charcoalMat);
  eye.position.set(side * 0.165, 0.09, 0.455);
  eye.scale.set(1.0, 1.1, 0.7);
  eye.castShadow = true;
  headGroup.add(eye);
});

// にんじんの鼻（複数の節を重ねて自然な円錐形状に）
const carrotGroup = new THREE.Group();
carrotGroup.position.set(0, -0.01, 0.47);
carrotGroup.rotation.x = 0.08;
carrotGroup.rotation.y = 0.05;
const carrotGeo = new THREE.ConeGeometry(0.068, 0.44, 20);
carrotGeo.rotateX(Math.PI / 2);
carrotGeo.translate(0, 0, 0.2);
const carrotMesh = new THREE.Mesh(carrotGeo, carrotMat);
carrotMesh.castShadow = true;
carrotGroup.add(carrotMesh);

// にんじんの節リング
for (let i = 1; i <= 4; i++) {
  const t = i / 5;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.066 * (1 - t * 0.85), 0.008, 8, 18),
    carrotMat
  );
  ring.position.z = t * 0.36;
  carrotGroup.add(ring);
}
headGroup.add(carrotGroup);

// 赤いニット帽
const hatGroup = new THREE.Group();
hatGroup.position.set(-0.03, 0.36, -0.02);
hatGroup.rotation.set(-0.14, 0, 0.14);

// ニット帽の折り返しリブ（縦筋表現）
const cuffGroup = new THREE.Group();
const cuffBase = new THREE.Mesh(
  new THREE.TorusGeometry(0.37, 0.085, 16, 36),
  redRibMat
);
cuffBase.rotation.x = Math.PI / 2;
cuffBase.castShadow = true;
cuffGroup.add(cuffBase);

const ribCount = 28;
for (let i = 0; i < ribCount; i++) {
  const a = (i / ribCount) * Math.PI * 2;
  const rib = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, 0.11, 6, 10),
    redKnitMat
  );
  rib.position.set(Math.cos(a) * 0.445, 0, Math.sin(a) * 0.445);
  rib.rotation.y = -a;
  rib.rotation.z = 0.12;
  cuffGroup.add(rib);
}
hatGroup.add(cuffGroup);

// ニット帽の本体ドーム
const hatCrown = new THREE.Mesh(
  new THREE.SphereGeometry(0.38, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
  redKnitMat
);
hatCrown.scale.set(1.0, 1.25, 1.0);
hatCrown.position.y = 0.03;
hatCrown.castShadow = true;
hatGroup.add(hatCrown);

// ニット帽のポンポン（毛糸玉風の集合球）
const pomGroup = new THREE.Group();
pomGroup.position.set(0.02, 0.53, -0.02);
const pomCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), snowMat);
pomCore.castShadow = true;
pomGroup.add(pomCore);
for (let i = 0; i < 18; i++) {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), snowMat);
  tuft.position.set(
    Math.sin(phi) * Math.cos(theta) * 0.095,
    Math.cos(phi) * 0.095,
    Math.sin(phi) * Math.sin(theta) * 0.095
  );
  pomGroup.add(tuft);
}
hatGroup.add(pomGroup);
headGroup.add(hatGroup);

// 緑のマフラー（首元の巻き＋垂れ下がり＋フリンジ）
const scarfGroup = new THREE.Group();
scarfGroup.position.set(0, 2.52, 0);

const scarfRing1 = new THREE.Mesh(
  new THREE.TorusGeometry(0.45, 0.095, 18, 36),
  greenScarfMat
);
scarfRing1.rotation.x = Math.PI / 2 + 0.05;
scarfRing1.scale.set(1.04, 1.04, 1.15);
scarfRing1.castShadow = true;
scarfGroup.add(scarfRing1);

const scarfRing2 = new THREE.Mesh(
  new THREE.TorusGeometry(0.43, 0.085, 18, 36),
  greenAccentMat
);
scarfRing2.rotation.x = Math.PI / 2 - 0.04;
scarfRing2.position.y = 0.08;
scarfRing2.castShadow = true;
scarfGroup.add(scarfRing2);

// 結び目
const scarfKnot = new THREE.Mesh(
  new THREE.SphereGeometry(0.125, 16, 16),
  greenScarfMat
);
scarfKnot.scale.set(1.15, 0.95, 0.95);
scarfKnot.position.set(0.24, -0.02, 0.44);
scarfKnot.castShadow = true;
scarfGroup.add(scarfKnot);

// 垂れ下がるマフラーの布部分（カーブに沿って配置）
function createScarfTail(points, width, thickness, mat) {
  const curve = new THREE.CatmullRomCurve3(points);
  const shape = new THREE.Shape();
  const hw = width / 2;
  const ht = thickness / 2;
  shape.moveTo(-hw, -ht);
  shape.lineTo(hw, -ht);
  shape.lineTo(hw, ht);
  shape.lineTo(-hw, ht);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 20,
    bevelEnabled: false,
    extrudePath: curve
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

const tail1 = createScarfTail(
  [
    new THREE.Vector3(0.23, -0.03, 0.45),
    new THREE.Vector3(0.28, -0.26, 0.56),
    new THREE.Vector3(0.31, -0.54, 0.62),
    new THREE.Vector3(0.34, -0.78, 0.61)
  ],
  0.19,
  0.045,
  greenScarfMat
);
scarfGroup.add(tail1);

// フリンジ（房）
for (let i = -2; i <= 2; i++) {
  const fringe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.009, 0.12, 8),
    greenAccentMat
  );
  fringe.position.set(0.34 + i * 0.034, -0.84, 0.61);
  fringe.rotation.z = i * 0.04;
  scarfGroup.add(fringe);
}

const tail2 = createScarfTail(
  [
    new THREE.Vector3(0.21, -0.05, 0.43),
    new THREE.Vector3(0.16, -0.25, 0.52),
    new THREE.Vector3(0.13, -0.46, 0.55)
  ],
  0.16,
  0.04,
  greenAccentMat
);
scarfGroup.add(tail2);

for (let i = -2; i <= 2; i++) {
  const fringe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.008, 0.1, 8),
    greenScarfMat
  );
  fringe.position.set(0.13 + i * 0.028, -0.51, 0.55);
  scarfGroup.add(fringe);
}

snowman.add(scarfGroup);

// 枝の腕（左右それぞれ主幹＋小枝を立体で構築）
function createBranchArm(side) {
  const armGroup = new THREE.Group();
  armGroup.position.set(side * 0.58, 2.15, 0.05);

  const dir = new THREE.Vector3(side * 0.85, 0.48, 0.22).normalize();
  const mainLen = 0.92;
  const mainGeo = new THREE.CylinderGeometry(0.024, 0.044, mainLen, 10);
  mainGeo.translate(0, mainLen / 2, 0);
  const mainMesh = new THREE.Mesh(mainGeo, woodMat);
  mainMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  mainMesh.castShadow = true;
  armGroup.add(mainMesh);

  // 肘の節から分かれる小枝
  const twigs = [
    { t: 0.58, v: new THREE.Vector3(side * 0.4, 0.85, 0.35), len: 0.32, r: 0.018 },
    { t: 0.78, v: new THREE.Vector3(side * 0.8, 0.15, 0.55), len: 0.28, r: 0.015 },
    { t: 0.88, v: new THREE.Vector3(side * 0.65, 0.75, -0.1), len: 0.25, r: 0.014 }
  ];

  twigs.forEach((tw) => {
    const start = dir.clone().multiplyScalar(mainLen * tw.t);
    const tDir = tw.v.normalize();
    const tGeo = new THREE.CylinderGeometry(tw.r * 0.55, tw.r, tw.len, 8);
    tGeo.translate(0, tw.len / 2, 0);
    const tMesh = new THREE.Mesh(tGeo, woodMat);
    tMesh.position.copy(start);
    tMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tDir);
    tMesh.castShadow = true;
    armGroup.add(tMesh);
  });

  return armGroup;
}

snowman.add(createBranchArm(-1));
snowman.add(createBranchArm(1));

// 3. 隣に立つ雪をかぶったモミの木
function createSnowyFirTree(height = 4.6, baseRadius = 1.45) {
  const tree = new THREE.Group();

  // 幹
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.1, baseRadius * 0.16, height * 0.28, 12),
    woodMat
  );
  trunk.position.y = height * 0.14;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 5段の葉層と各段の枝先に積もった雪の塊
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const progress = i / (tiers - 1);
    const yBase = height * (0.18 + progress * 0.58);
    const tierHeight = height * (0.34 - progress * 0.11);
    const tierRadius = baseRadius * (1.0 - progress * 0.64);

    // 緑のモミの葉（円錐）
    const coneGeo = new THREE.ConeGeometry(tierRadius, tierHeight, 16);
    const cone = new THREE.Mesh(coneGeo, firLeafMat);
    cone.position.y = yBase + tierHeight * 0.5;
    cone.rotation.y = i * 0.55;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);

    // 上部にかぶさる雪のキャップ（円錐の上半分を覆う）
    const snowCapGeo = new THREE.ConeGeometry(tierRadius * 0.66, tierHeight * 0.56, 16);
    const snowCap = new THREE.Mesh(snowCapGeo, snowMat);
    snowCap.position.y = yBase + tierHeight * 0.74;
    snowCap.rotation.y = i * 0.55;
    snowCap.castShadow = true;
    snowCap.receiveShadow = true;
    tree.add(snowCap);

    // 枝の縁に垂れ下がる雪の塊（立体の球を楕円変形して配置）
    const blobCount = Math.max(6, Math.round(14 * (1 - progress * 0.5)));
    for (let j = 0; j < blobCount; j++) {
      const angle = (j / blobCount) * Math.PI * 2 + i * 0.4;
      const rDist = tierRadius * (0.82 + (j % 2) * 0.08);
      const blob = new THREE.Mesh(new THREE.SphereGeometry(tierRadius * 0.16, 12, 10), snowMat);
      blob.position.set(
        Math.cos(angle) * rDist,
        yBase + tierHeight * 0.14,
        Math.sin(angle) * rDist
      );
      blob.scale.set(1.2, 0.55, 1.2);
      blob.castShadow = true;
      blob.receiveShadow = true;
      tree.add(blob);
    }
  }

  // 樹頂の雪
  const topSnow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), snowMat);
  topSnow.position.y = height * 0.99;
  topSnow.scale.set(0.9, 1.4, 0.9);
  tree.add(topSnow);

  return tree;
}

const mainFirTree = createSnowyFirTree(4.65, 1.45);
mainFirTree.position.set(1.05, 0, -0.55);
scene.add(mainFirTree);

// 奥行きを出すための遠景の小さなモミの木（野原の広がり）
const distantTrees = [
  { x: -6.5, z: -9.5, h: 3.8, r: 1.15 },
  { x: 5.8, z: -11.0, h: 4.4, r: 1.3 },
  { x: -2.2, z: -14.5, h: 3.2, r: 1.0 }
];
distantTrees.forEach((dt) => {
  const t = createSnowyFirTree(dt.h, dt.r);
  t.position.set(dt.x, 0, dt.z);
  scene.add(t);
});

// ウィンドウリサイズ対応
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// アニメーションループ
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
