import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf7f2eb);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0.25, 11.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.15, 0);
controls.minDistance = 4.5;
controls.maxDistance = 22;

// 照明（毛糸の凹凸が立体的に際立つ柔らかいライティング）
const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xd8c8b8, 0.85);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.35);
mainLight.position.set(4.5, 6.5, 7.5);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(2048, 2048);
mainLight.shadow.bias = -0.0005;
scene.add(mainLight);

const rimLight = new THREE.DirectionalLight(0xffeedd, 0.55);
rimLight.position.set(-5, 3, -5);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xfff4e0, 0.4);
fillLight.position.set(0, -4, 5);
scene.add(fillLight);

// カラーパレット（絵文字 🐱 の配色）
const COLORS = {
  yellow: 0xf8c338,
  yellowDark: 0xe6ad24,
  stripe: 0xc27b25,
  earInner: 0xe88974,
  eye: 0x262120,
  eyeShine: 0xffffff,
  nose: 0x563932,
  mouth: 0x3b2824,
  whisker: 0x3a2a24,
  yarnFuzz: 0xffdf7a,
};

// 共通マテリアル（毛糸のマットで温かみのある質感）
const matCache = new Map();
function getYarnMaterial(hex, roughness = 0.88) {
  const key = `${hex}_${roughness}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness: 0.02,
      })
    );
  }
  return matCache.get(key);
}

const catGroup = new THREE.Group();
scene.add(catGroup);

// 顔のベースボリュームの半径定義（楕円球）
const RX = 2.75;
const RY = 2.42;
const RZ = 2.25;

// 顔の内部コア（編み目の隙間から背景が見えないようにする中芯）
const coreGeo = new THREE.SphereGeometry(1, 36, 28);
coreGeo.scale(RX * 0.96, RY * 0.96, RZ * 0.96);
const coreMesh = new THREE.Mesh(coreGeo, getYarnMaterial(COLORS.yellowDark, 0.95));
coreMesh.castShadow = true;
coreMesh.receiveShadow = true;
catGroup.add(coreMesh);

// 1つの「V字型の編み目（細編み・メリヤス編みの1目）」を生成するヘルパー
function createKnitStitch(material, scale = 1.0) {
  const stitch = new THREE.Group();

  // 左右に傾いた2本のふっくらした毛糸ループでV字を構成
  const loopGeo = new THREE.CapsuleGeometry(0.068 * scale, 0.13 * scale, 6, 12);

  const leftLoop = new THREE.Mesh(loopGeo, material);
  leftLoop.position.set(-0.052 * scale, 0, 0);
  leftLoop.rotation.z = 0.34;
  leftLoop.rotation.x = 0.12;
  leftLoop.castShadow = true;
  leftLoop.receiveShadow = true;

  const rightLoop = new THREE.Mesh(loopGeo, material);
  rightLoop.position.set(0.052 * scale, 0, 0);
  rightLoop.rotation.z = -0.34;
  rightLoop.rotation.x = 0.12;
  rightLoop.castShadow = true;
  rightLoop.receiveShadow = true;

  stitch.add(leftLoop, rightLoop);
  return stitch;
}

// 楕円面上の座標と外向き法線を取得する関数
function getFaceSurfacePoint(u, v) {
  // u: 緯度 (-PI/2 ~ PI/2), v: 経度 (-PI ~ PI)
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const cv = Math.cos(v);
  const sv = Math.sin(v);

  const pos = new THREE.Vector3(RX * cu * sv, RY * su, RZ * cu * cv);
  const normal = new THREE.Vector3(
    (cu * sv) / RX,
    su / RY,
    (cu * cv) / RZ
  ).normalize();

  return { pos, normal };
}

// 顔一面に立体的な編み目をらせん・同心円状に並べる
const yarnHeadGroup = new THREE.Group();
catGroup.add(yarnHeadGroup);

const rows = 23;
const upVec = new THREE.Vector3(0, 1, 0);
const dummyObj = new THREE.Object3D();

// 額の縞模様の判定関数（中央1本＋左右2本の縦縞）
function isForeheadStripe(x, y, z) {
  if (z < 0.8 || y < 0.85 || y > 2.28) return false;
  // 中央の縞
  if (Math.abs(x) < 0.17) return true;
  // 左右の縞
  if (Math.abs(Math.abs(x) - 0.56) < 0.15 && y < 2.15) return true;
  return false;
}

for (let i = 0; i <= rows; i++) {
  const t = i / rows;
  // 天頂から底まで均等に近い角度で配置
  const u = (t - 0.5) * Math.PI * 0.96;
  const ringRadiusFactor = Math.cos(u);
  const count = Math.max(6, Math.round(44 * ringRadiusFactor));

  for (let j = 0; j < count; j++) {
    // 編み目らしいレンガ積み（千鳥配置）のオフセット
    const stagger = (i % 2) * 0.5;
    const v = ((j + stagger) / count) * Math.PI * 2 - Math.PI;

    const { pos, normal } = getFaceSurfacePoint(u, v);

    // 額の縞模様の位置なら茶色い毛糸、それ以外は黄色い毛糸
    const isStripe = isForeheadStripe(pos.x, pos.y, pos.z);
    const mat = getYarnMaterial(isStripe ? COLORS.stripe : COLORS.yellow);

    const stitch = createKnitStitch(mat, 1.05);
    stitch.position.copy(pos);

    // 編み目の正面（+Z）を外向き法線に合わせ、上方向を極方向に揃える
    dummyObj.position.copy(pos);
    dummyObj.up.copy(upVec);
    dummyObj.lookAt(pos.clone().add(normal));
    stitch.quaternion.copy(dummyObj.quaternion);

    yarnHeadGroup.add(stitch);
  }
}

// 頭頂部と顎下の編み閉じ目（マジックリングの中心）
for (const signY of [1, -1]) {
  const capGroup = new THREE.Group();
  capGroup.position.set(0, signY * RY * 0.99, 0);
  if (signY < 0) capGroup.rotation.x = Math.PI;
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2;
    const loop = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.14, 6, 10),
      getYarnMaterial(COLORS.yellow)
    );
    loop.position.set(Math.cos(angle) * 0.12, 0, Math.sin(angle) * 0.12);
    loop.rotation.z = Math.PI / 2;
    loop.rotation.y = -angle;
    capGroup.add(loop);
  }
  yarnHeadGroup.add(capGroup);
}

// 顔の周囲にわずかな毛糸のほつれ・ふわふわ感（極細の毛羽立ちリング）
const fuzzGroup = new THREE.Group();
const fuzzGeo = new THREE.SphereGeometry(0.024, 6, 6);
const fuzzMat = getYarnMaterial(COLORS.yarnFuzz, 0.95);
for (let i = 0; i < 90; i++) {
  const angle = (i / 90) * Math.PI * 2;
  const rOffset = 0.08 + ((i * 37) % 10) * 0.008;
  const fx = (RX + rOffset) * Math.sin(angle);
  const fy = (RY + rOffset) * Math.cos(angle);
  const fz = Math.sin(i * 1.7) * 0.35;
  const fuzz = new THREE.Mesh(fuzzGeo, fuzzMat);
  fuzz.position.set(fx, fy, fz);
  fuzzGroup.add(fuzz);
}
catGroup.add(fuzzGroup);

// 三角の耳（編み目の段を重ねて立体的なあみぐるみの耳を作る）
function createKnitEar(side) {
  // side: -1 (左耳), +1 (右耳)
  const earGroup = new THREE.Group();

  const earRows = 9;
  const baseWidth = 1.25;
  const earHeight = 1.55;
  const baseDepth = 0.72;

  // 耳の中芯（隙間防止）
  const earCoreGeo = new THREE.ConeGeometry(0.58, earHeight * 0.92, 16);
  earCoreGeo.scale(1.05, 1, 0.62);
  const earCore = new THREE.Mesh(
    earCoreGeo,
    getYarnMaterial(COLORS.yellowDark, 0.95)
  );
  earCore.position.y = earHeight * 0.46;
  earGroup.add(earCore);

  // 下から先端に向かって1段ずつ編み目を周回配置
  for (let r = 0; r < earRows; r++) {
    const t = r / (earRows - 1); // 0(根元) -> 1(先端)
    const y = t * earHeight;
    // 先端に向かって丸みを帯びながら細くなる三角形プロファイル
    const taper = Math.pow(1 - t * 0.88, 0.85);
    const rx = (baseWidth * 0.5) * taper;
    const rz = (baseDepth * 0.5) * taper;

    const stitchesInRow = Math.max(5, Math.round(18 * taper));

    for (let s = 0; s < stitchesInRow; s++) {
      const theta = ((s + (r % 2) * 0.5) / stitchesInRow) * Math.PI * 2;
      const sx = Math.sin(theta) * rx;
      const sz = Math.cos(theta) * rz;

      // 前面の中央三角エリアはピンクの耳内側毛糸にする
      const isFront = Math.cos(theta) > 0.35;
      const isInnerTriangle =
        isFront &&
        t > 0.14 &&
        t < 0.76 &&
        Math.abs(sx) < rx * 0.62;

      const mat = getYarnMaterial(
        isInnerTriangle ? COLORS.earInner : COLORS.yellow
      );
      const stitch = createKnitStitch(mat, 0.92);

      // 内耳部分は少し窪ませて立体感を出す
      const inset = isInnerTriangle ? 0.92 : 1.0;
      stitch.position.set(sx * inset, y, sz * inset);

      const outNormal = new THREE.Vector3(
        Math.sin(theta) / Math.max(rx, 0.05),
        0.38,
        Math.cos(theta) / Math.max(rz, 0.05)
      ).normalize();

      dummyObj.position.copy(stitch.position);
      dummyObj.up.set(0, 1, 0);
      dummyObj.lookAt(stitch.position.clone().add(outNormal));
      stitch.quaternion.copy(dummyObj.quaternion);

      earGroup.add(stitch);
    }
  }

  // 耳の先端の丸い編み目トップ
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    getYarnMaterial(COLORS.yellow)
  );
  tip.position.set(0, earHeight + 0.02, 0);
  earGroup.add(tip);

  // 頭部の左右上部に配置・傾斜
  earGroup.position.set(side * 1.68, 1.72, -0.05);
  earGroup.rotation.z = -side * 0.42;
  earGroup.rotation.x = 0.08;
  earGroup.rotation.y = side * 0.12;

  return earGroup;
}

catGroup.add(createKnitEar(-1));
catGroup.add(createKnitEar(1));

// 顔の前面表面のZ座標を正確に求めるヘルパー（部品が埋まらないように配置するため）
function getFrontZ(x, y, offset = 0.14) {
  const nx = x / RX;
  const ny = y / RY;
  const val = Math.max(0.01, 1 - nx * nx - ny * ny);
  return RZ * Math.sqrt(val) + offset;
}

// 顔のパーツ（ボタンやフェルト・太い毛糸を縫い付けた立体表現）
const partsGroup = new THREE.Group();
catGroup.add(partsGroup);

// 1. 黒い目（ぷっくりしたボタン風立体パーツ＋編み目ふちどり＋ハイライト）
function createKnitEye(side) {
  const eyeGroup = new THREE.Group();
  const ex = side * 0.96;
  const ey = 0.24;
  const ez = getFrontZ(ex, ey, 0.11);

  // 瞳本体（少し縦長の丸みのある立体ドーム）
  const eyeGeo = new THREE.SphereGeometry(0.38, 24, 20);
  eyeGeo.scale(0.92, 1.12, 0.46);
  const eyeMesh = new THREE.Mesh(eyeGeo, getYarnMaterial(COLORS.eye, 0.35));
  eyeMesh.castShadow = true;
  eyeGroup.add(eyeMesh);

  // 小さな白い毛糸のハイライト（絵文字らしい生き生きした表情）
  const shineGeo = new THREE.SphereGeometry(0.085, 12, 12);
  shineGeo.scale(1, 1, 0.5);
  const shineMesh = new THREE.Mesh(
    shineGeo,
    getYarnMaterial(COLORS.eyeShine, 0.25)
  );
  shineMesh.position.set(-0.11, 0.13, 0.15);
  eyeGroup.add(shineMesh);

  // 目の周りの毛糸のふちどりリング
  const rimGeo = new THREE.TorusGeometry(0.38, 0.045, 10, 24);
  rimGeo.scale(0.92, 1.12, 0.75);
  const rimMesh = new THREE.Mesh(rimGeo, getYarnMaterial(COLORS.yellowDark, 0.9));
  rimMesh.position.z = -0.02;
  eyeGroup.add(rimMesh);

  eyeGroup.position.set(ex, ey, ez);

  // 顔面の法線方向に軽く向ける
  const normal = new THREE.Vector3(ex / RX, ey / RY, ez / RZ).normalize();
  dummyObj.position.copy(eyeGroup.position);
  dummyObj.up.set(0, 1, 0);
  dummyObj.lookAt(eyeGroup.position.clone().add(normal));
  eyeGroup.quaternion.copy(dummyObj.quaternion);

  return eyeGroup;
}

partsGroup.add(createKnitEye(-1));
partsGroup.add(createKnitEye(1));

// 2. 小さな鼻（丸みのある逆三角形の毛糸鼻）
function createKnitNose() {
  const noseGroup = new THREE.Group();
  const ny = -0.34;
  const nz = getFrontZ(0, ny, 0.16);

  // 逆三角形の丸みある形状を ExtrudeGeometry で作成
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0.1);
  shape.quadraticCurveTo(0, 0.15, 0.22, 0.1);
  shape.quadraticCurveTo(0.25, 0.02, 0.08, -0.14);
  shape.quadraticCurveTo(0, -0.2, -0.08, -0.14);
  shape.quadraticCurveTo(-0.25, 0.02, -0.22, 0.1);

  const extrudeSettings = {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  };

  const noseGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  noseGeo.center();
  const noseMesh = new THREE.Mesh(noseGeo, getYarnMaterial(COLORS.nose, 0.72));
  noseMesh.castShadow = true;
  noseGroup.add(noseMesh);

  noseGroup.position.set(0, ny, nz);
  noseGroup.rotation.x = 0.14;
  return noseGroup;
}

partsGroup.add(createKnitNose());

// 3. ω形の口（太い毛糸コードで顔の表面に沿って立体的に配置）
function createKnitMouth() {
  const mouthGroup = new THREE.Group();
  const mouthMat = getYarnMaterial(COLORS.mouth, 0.85);

  // 左半分のカーブ（鼻の下から左へ丸くカーブ）
  const leftPoints = [];
  const rightPoints = [];
  const steps = 20;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // x: 0 -> 0.56
    const x = t * 0.56;
    // ω の美しいおわん型カーブ
    const y = -0.52 - Math.sin(t * Math.PI * 0.86) * 0.27;
    // 顔の楕円表面の少し前方に沿わせる
    const z = getFrontZ(x, y, 0.14);

    rightPoints.push(new THREE.Vector3(x, y, z));
    leftPoints.push(new THREE.Vector3(-x, y, z));
  }

  const leftCurve = new THREE.CatmullRomCurve3(leftPoints);
  const rightCurve = new THREE.CatmullRomCurve3(rightPoints);

  const tubeRadius = 0.062;
  const leftTube = new THREE.Mesh(
    new THREE.TubeGeometry(leftCurve, 24, tubeRadius, 12, false),
    mouthMat
  );
  const rightTube = new THREE.Mesh(
    new THREE.TubeGeometry(rightCurve, 24, tubeRadius, 12, false),
    mouthMat
  );
  leftTube.castShadow = true;
  rightTube.castShadow = true;

  mouthGroup.add(leftTube, rightTube);

  // 鼻と口をつなぐ縦の短い毛糸ステッチ
  const stemTop = new THREE.Vector3(0, -0.42, getFrontZ(0, -0.42, 0.14));
  const stemBot = new THREE.Vector3(0, -0.54, getFrontZ(0, -0.54, 0.14));
  const stemCurve = new THREE.LineCurve3(stemTop, stemBot);
  const stemMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 6, 0.055, 10, false),
    mouthMat
  );
  mouthGroup.add(stemMesh);

  // 口の両端と中央の丸い毛糸ノット（端が突き出ず綺麗に収まるように）
  const endCapGeo = new THREE.SphereGeometry(tubeRadius, 10, 10);
  for (const pt of [
    leftPoints[leftPoints.length - 1],
    rightPoints[rightPoints.length - 1],
    leftPoints[0],
  ]) {
    const cap = new THREE.Mesh(endCapGeo, mouthMat);
    cap.position.copy(pt);
    mouthGroup.add(cap);
  }

  return mouthGroup;
}

partsGroup.add(createKnitMouth());

// 4. 左右のひげ（上下2本ずつ、計4本の太い毛糸コードを頬の表面から外へ伸ばす）
function createKnitWhiskers() {
  const whiskerGroup = new THREE.Group();
  const whiskerMat = getYarnMaterial(COLORS.whisker, 0.85);

  const configs = [
    // 上段のひげ
    { yStart: -0.22, yEnd: -0.08, xStart: 1.78, xEnd: 3.35, zEndOffset: -0.15 },
    // 下段のひげ
    { yStart: -0.56, yEnd: -0.68, xStart: 1.72, xEnd: 3.25, zEndOffset: -0.22 },
  ];

  for (const side of [-1, 1]) {
    for (const cfg of configs) {
      const p0 = new THREE.Vector3(
        side * cfg.xStart,
        cfg.yStart,
        getFrontZ(cfg.xStart, cfg.yStart, 0.13)
      );
      const midX = (cfg.xStart + cfg.xEnd) * 0.52;
      const midY = (cfg.yStart + cfg.yEnd) * 0.5 + 0.05;
      const p1 = new THREE.Vector3(
        side * midX,
        midY,
        getFrontZ(Math.min(midX, RX * 0.95), midY, 0.14)
      );
      const p2 = new THREE.Vector3(
        side * cfg.xEnd,
        cfg.yEnd,
        p1.z + cfg.zEndOffset
      );

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
      const radius = 0.054;
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, radius, 10, false),
        whiskerMat
      );
      tube.castShadow = true;
      whiskerGroup.add(tube);

      // ひげの根元と先端の丸い毛糸キャップ
      const capGeo = new THREE.SphereGeometry(radius, 10, 10);
      const startCap = new THREE.Mesh(capGeo, whiskerMat);
      startCap.position.copy(p0);
      const endCap = new THREE.Mesh(capGeo, whiskerMat);
      endCap.position.copy(p2);
      whiskerGroup.add(startCap, endCap);
    }
  }

  return whiskerGroup;
}

partsGroup.add(createKnitWhiskers());

// ウィンドウリサイズ対応（正面から耳とひげの先まで画面内に大きく収める）
function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;

  camera.aspect = aspect;

  // 猫の横幅（ひげの先まで約 7.0）と高さ（耳の先まで約 6.2）が画面内にしっかり収まる距離を計算
  const targetWidth = 7.4;
  const targetHeight = 6.5;
  const fovRad = THREE.MathUtils.degToRad(camera.fov);

  const distV = targetHeight / (2 * Math.tan(fovRad / 2));
  const distH = targetWidth / (2 * Math.tan(fovRad / 2) * aspect);
  const idealDist = Math.max(distV, distH) * 1.12;

  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
  camera.position.copy(controls.target).addScaledVector(dir, idealDist);

  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

window.addEventListener('resize', handleResize);
handleResize();

// アニメーションループ（あみぐるみらしいわずかな呼吸・揺れ）
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  catGroup.position.y = Math.sin(elapsed * 1.6) * 0.05;
  catGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.018;

  controls.update();
  renderer.render(scene, camera);
}

animate();
