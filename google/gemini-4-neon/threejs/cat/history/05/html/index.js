import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf1eadf);
scene.fog = new THREE.Fog(0xf1eadf, 8.5, 22);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.52;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);
camera.position.set(1.12, 1.72, 3.05);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.1, 0.84, 0.16);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.65;
controls.maxDistance = 7.5;
controls.maxPolarAngle = Math.PI * 0.485;
controls.update();

// --- 照明 ---
const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xc3ad93, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff3df, 2.35);
keyLight.position.set(3.2, 5.4, 3.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 14.0;
keyLight.shadow.camera.left = -2.6;
keyLight.shadow.camera.right = 2.6;
keyLight.shadow.camera.top = 2.6;
keyLight.shadow.camera.bottom = -2.2;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.022;
keyLight.shadow.radius = 3.2;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.95);
rimLight.position.set(-3.2, 3.1, -3.4);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xffe6cc, 0.42);
fillLight.position.set(-2.6, 1.4, 2.6);
scene.add(fillLight);

// --- 補助関数 ---
function enableShadows(object, cast = true, receive = true) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createSoftContactShadow(radiusX, radiusZ, layers = 4, maxOpacity = 0.24) {
  const group = new THREE.Group();
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const scale = 0.72 + t * 0.48;
    const geo = new THREE.CircleGeometry(1, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x3b2c1e,
      transparent: true,
      opacity: maxOpacity * (1 - t * 0.72) / layers * 1.9,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(radiusX * scale, 1, radiusZ * scale);
    mesh.position.y = 0.001 + i * 0.0004;
    group.add(mesh);
  }
  return group;
}

// --- 床 ---
const floorGroup = new THREE.Group();
const floorGeo = new THREE.CircleGeometry(14, 72);
floorGeo.rotateX(-Math.PI / 2);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0xe7dccb,
  roughness: 0.9,
  metalness: 0.0,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.receiveShadow = true;
floorGroup.add(floor);

// 薄いラグ風の円形ベースで構図をまとめる
const rugGeo = new THREE.CylinderGeometry(2.15, 2.18, 0.012, 64);
const rugMat = new THREE.MeshStandardMaterial({
  color: 0xdfd2be,
  roughness: 0.96,
  metalness: 0.0,
});
const rug = new THREE.Mesh(rugGeo, rugMat);
rug.position.set(0.18, 0.006, 0.14);
rug.receiveShadow = true;
floorGroup.add(rug);
scene.add(floorGroup);

// --- 段ボール箱 ---
function createCardboardBox() {
  const group = new THREE.Group();
  const W = 1.56;
  const D = 1.32;
  const H = 0.86;
  const T = 0.044;

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xc59660,
    roughness: 0.92,
    metalness: 0.0,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xa47746,
    roughness: 0.95,
    metalness: 0.0,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x8e6337,
    roughness: 0.96,
    metalness: 0.0,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xd5b282,
    roughness: 0.58,
    metalness: 0.0,
  });

  // 底面
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), outerMat);
  bottom.position.y = T / 2;
  group.add(bottom);

  // 内底（少し暗くして奥行き感を出す）
  const innerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(W - T * 2, 0.01, D - T * 2),
    innerMat
  );
  innerFloor.position.y = T + 0.004;
  group.add(innerFloor);

  // 前後左右の壁
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), outerMat);
  frontWall.position.set(0, H / 2, D / 2 - T / 2);
  group.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), outerMat);
  backWall.position.set(0, H / 2, -D / 2 + T / 2);
  group.add(backWall);

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(T, H, D - T * 2),
    outerMat
  );
  leftWall.position.set(-W / 2 + T / 2, H / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(T, H, D - T * 2),
    outerMat
  );
  rightWall.position.set(W / 2 - T / 2, H / 2, 0);
  group.add(rightWall);

  // 壁の内側ライナー（影を深く見せる）
  const innerBack = new THREE.Mesh(
    new THREE.PlaneGeometry(W - T * 2, H - T),
    innerMat
  );
  innerBack.position.set(0, H / 2 + T * 0.4, -D / 2 + T + 0.002);
  group.add(innerBack);

  const innerLeft = new THREE.Mesh(
    new THREE.PlaneGeometry(D - T * 2, H - T),
    innerMat
  );
  innerLeft.rotation.y = Math.PI / 2;
  innerLeft.position.set(-W / 2 + T + 0.002, H / 2 + T * 0.4, 0);
  group.add(innerLeft);

  const innerRight = new THREE.Mesh(
    new THREE.PlaneGeometry(D - T * 2, H - T),
    innerMat
  );
  innerRight.rotation.y = -Math.PI / 2;
  innerRight.position.set(W / 2 - T - 0.002, H / 2 + T * 0.4, 0);
  group.add(innerRight);

  // 上縁の段ボール切断面ライン
  const frontRim = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.004, 0.008, T * 0.65),
    edgeMat
  );
  frontRim.position.set(0, H + 0.002, D / 2 - T / 2);
  group.add(frontRim);

  // フラップ（開いたフタ）
  const flapThickness = 0.032;

  // 左フラップ（外側に開く）
  const leftFlapPivot = new THREE.Group();
  leftFlapPivot.position.set(-W / 2 + T / 2, H, 0);
  leftFlapPivot.rotation.z = 2.25;
  const leftFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, flapThickness, D - 0.05),
    outerMat
  );
  leftFlap.position.set(0.28, 0, 0);
  leftFlapPivot.add(leftFlap);
  group.add(leftFlapPivot);

  // 右フラップ（外側に開く）
  const rightFlapPivot = new THREE.Group();
  rightFlapPivot.position.set(W / 2 - T / 2, H, 0);
  rightFlapPivot.rotation.z = -2.18;
  const rightFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, flapThickness, D - 0.05),
    outerMat
  );
  rightFlap.position.set(-0.28, 0, 0);
  rightFlapPivot.add(rightFlap);
  group.add(rightFlapPivot);

  // 後ろフラップ（後ろ側へ倒れる）
  const backFlapPivot = new THREE.Group();
  backFlapPivot.position.set(0, H, -D / 2 + T / 2);
  backFlapPivot.rotation.x = -2.1;
  const backFlap = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.04, flapThickness, 0.56),
    outerMat
  );
  backFlap.position.set(0, 0, 0.28);
  backFlapPivot.add(backFlap);
  group.add(backFlapPivot);

  // 前フラップ（前側へ大きく折り返して猫の前足が乗るように）
  const frontFlapPivot = new THREE.Group();
  frontFlapPivot.position.set(0, H - 0.01, D / 2 - T * 0.2);
  frontFlapPivot.rotation.x = 1.44;
  const frontFlap = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.04, flapThickness, 0.52),
    outerMat
  );
  frontFlap.position.set(0, 0, 0.26);
  frontFlapPivot.add(frontFlap);
  group.add(frontFlapPivot);

  // クラフトテープのディテール
  const frontTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.075, 0.006),
    tapeMat
  );
  frontTape.position.set(-0.26, 0.26, D / 2 + 0.003);
  frontTape.rotation.z = -0.04;
  group.add(frontTape);

  const sideTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.08, 0.62),
    tapeMat
  );
  sideTape.position.set(W / 2 + 0.003, 0.52, -0.05);
  group.add(sideTape);

  // 右側面に小さな配送ラベル風の立体パーツ
  const labelGroup = new THREE.Group();
  const labelBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, 0.24, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.85 })
  );
  labelGroup.add(labelBase);
  const labelStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.007, 0.032, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xc94a3d, roughness: 0.8 })
  );
  labelStripe.position.set(0.001, 0.072, 0);
  labelGroup.add(labelStripe);
  for (let i = 0; i < 7; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.055, i % 2 === 0 ? 0.012 : 0.022),
      new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 })
    );
    bar.position.set(0.001, -0.05, -0.1 + i * 0.032);
    labelGroup.add(bar);
  }
  labelGroup.position.set(W / 2 + 0.004, 0.34, 0.22);
  labelGroup.rotation.x = 0.03;
  group.add(labelGroup);

  // 側面の持ち手穴風くぼみ
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x5d4126,
    roughness: 0.98,
  });
  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.038, 0.16, 6, 12),
      handleMat
    );
    handle.rotation.x = Math.PI / 2;
    handle.scale.set(0.25, 1, 1);
    handle.position.set(side * (W / 2 + 0.001), 0.62, 0);
    group.add(handle);
  });

  enableShadows(group, true, true);

  // 接地影
  const boxShadow = createSoftContactShadow(W * 0.62, D * 0.62, 5, 0.28);
  boxShadow.position.y = 0.012;
  group.add(boxShadow);

  return { group, boxH: H, boxD: D, wallT: T };
}

const cardboard = createCardboardBox();
cardboard.group.position.set(-0.08, 0.012, -0.04);
cardboard.group.rotation.y = 0.14;
scene.add(cardboard.group);

// --- ハチワレ猫 ---
function createHachiwareCat() {
  const catRoot = new THREE.Group();

  const blackFurColor = new THREE.Color(0x1f2128);
  const whiteFurColor = new THREE.Color(0xf8f5ef);
  const warmShadowWhite = new THREE.Color(0xebe5da);

  const blackFurMat = new THREE.MeshStandardMaterial({
    color: blackFurColor,
    roughness: 0.86,
    metalness: 0.02,
  });
  const whiteFurMat = new THREE.MeshStandardMaterial({
    color: whiteFurColor,
    roughness: 0.88,
    metalness: 0.0,
  });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xe9a3ac,
    roughness: 0.58,
    metalness: 0.0,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xe5929d,
    roughness: 0.36,
    metalness: 0.02,
  });

  // 1. 胴体（箱の中に収まる丸い体と白い胸毛）
  const bodyGroup = new THREE.Group();
  catRoot.add(bodyGroup);

  const torsoGeo = new THREE.SphereGeometry(0.46, 40, 32);
  const torsoPos = torsoGeo.attributes.position;
  const torsoColors = new Float32Array(torsoPos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < torsoPos.count; i++) {
    let x = torsoPos.getX(i);
    let y = torsoPos.getY(i);
    let z = torsoPos.getZ(i);

    // 猫の丸まった胴体シルエット
    x *= 1.06;
    y *= 0.96;
    z *= 1.24;
    if (y < 0) y *= 0.78;
    torsoPos.setXYZ(i, x, y, z);

    // 前胸は白、背中・肩は黒
    const chestMask =
      z > 0.12
        ? THREE.MathUtils.smoothstep(z - Math.abs(x) * 0.45, 0.08, 0.28)
        : 0;
    c.copy(blackFurColor).lerp(whiteFurColor, chestMask);
    torsoColors[i * 3] = c.r;
    torsoColors[i * 3 + 1] = c.g;
    torsoColors[i * 3 + 2] = c.b;
  }
  torsoGeo.setAttribute('color', new THREE.BufferAttribute(torsoColors, 3));
  torsoGeo.computeVertexNormals();

  const torsoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.set(0, 0.56, 0.06);
  bodyGroup.add(torso);

  // 首とふわふわした白い胸毛タフト
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 0.34, 28),
    whiteFurMat
  );
  neck.position.set(0, 0.9, 0.32);
  neck.rotation.x = 0.22;
  bodyGroup.add(neck);

  // 胸のふっくら白い毛束
  const chestFluffCoords = [
    [0, 0.84, 0.52, 0.2, 0.17, 0.16],
    [-0.14, 0.86, 0.48, 0.15, 0.14, 0.14],
    [0.14, 0.86, 0.48, 0.15, 0.14, 0.14],
    [0, 0.76, 0.56, 0.16, 0.13, 0.12],
  ];
  for (const [x, y, z, sx, sy, sz] of chestFluffCoords) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), whiteFurMat);
    tuft.position.set(x, y, z);
    tuft.scale.set(sx, sy, sz);
    bodyGroup.add(tuft);
  }

  // 2. 頭部グループ（ハチワレ模様の立体スカルプト）
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0.43);
  catRoot.add(headPivot);

  const headGeo = new THREE.SphereGeometry(0.41, 64, 48);
  const hPos = headGeo.attributes.position;
  const hColors = new Float32Array(hPos.count * 3);

  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);

    const nx = x / 0.41;
    const ny = y / 0.41;
    const nz = z / 0.41;

    // 猫の頭蓋骨とふっくらした頬の造形
    x *= 1.12;
    y *= 0.94;
    z *= 0.96;

    // 頬のふくらみ（下横方向）
    const cheekFactor =
      Math.exp(-Math.pow((ny + 0.18) / 0.45, 2)) *
      Math.pow(Math.abs(nx), 1.4) *
      THREE.MathUtils.clamp(nz + 0.65, 0, 1);
    x += Math.sign(x) * cheekFactor * 0.065;
    z += cheekFactor * 0.025;

    // 鼻筋〜マズルを前方へ少し出す
    const muzzleFactor =
      Math.exp(-Math.pow(nx / 0.48, 2)) *
      Math.exp(-Math.pow((ny + 0.22) / 0.42, 2)) *
      THREE.MathUtils.clamp(nz, 0, 1);
    z += muzzleFactor * 0.085;

    // 額をわずかに丸くなだらかに
    if (ny > 0.25 && nz > 0.2) {
      z -= (ny - 0.25) * nz * 0.03;
    }

    // 顎先を小さくまとめる
    if (ny < -0.45) {
      x *= 0.92;
      y += (-0.45 - ny) * 0.03;
    }

    hPos.setXYZ(i, x, y, z);

    // ハチワレ模様の計算（額中央から「八」の字に左右へ広がる）
    const furNoise =
      Math.sin(nx * 26 + ny * 18) * 0.012 +
      Math.cos(ny * 34 - nz * 20) * 0.008;

    let whiteAmount = 0;
    if (nz > -0.05) {
      // 額の頂点（ny ≈ 0.56）から下へ八の字に広がる白い領域
      const drop = Math.max(0, 0.56 - ny);
      const halfWidth = 0.045 + Math.pow(drop, 1.18) * 0.88 + furNoise;
      const distFromEdge = halfWidth - Math.abs(nx);
      const hachiMask = THREE.MathUtils.smoothstep(distFromEdge, -0.045, 0.045);

      // 口元〜顎の下は広く白く
      const chinMask = THREE.MathUtils.smoothstep(-ny + furNoise, 0.22, 0.42);
      const frontFade = THREE.MathUtils.smoothstep(nz, -0.05, 0.22);

      whiteAmount = Math.max(hachiMask, chinMask) * frontFade;
    }

    // 顎のほんの少しの陰影色
    const whiteTone = c
      .copy(whiteFurColor)
      .lerp(warmShadowWhite, THREE.MathUtils.clamp(-ny * 0.5, 0, 0.45));
    const finalColor = new THREE.Color()
      .copy(blackFurColor)
      .lerp(whiteTone, whiteAmount);

    hColors[i * 3] = finalColor.r;
    hColors[i * 3 + 1] = finalColor.g;
    hColors[i * 3 + 2] = finalColor.b;
  }

  headGeo.setAttribute('color', new THREE.BufferAttribute(hColors, 3));
  headGeo.computeVertexNormals();

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
  });
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headPivot.add(headMesh);

  // 頬のふわふわ毛束（シルエットを柔らかくする）
  [-1, 1].forEach((side) => {
    const cheekTuft1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      whiteFurMat
    );
    cheekTuft1.scale.set(1.25, 0.65, 0.8);
    cheekTuft1.position.set(side * 0.43, -0.1, 0.06);
    cheekTuft1.rotation.z = side * -0.25;
    headPivot.add(cheekTuft1);

    const cheekTuft2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 16, 12),
      blackFurMat
    );
    cheekTuft2.scale.set(1.15, 0.62, 0.85);
    cheekTuft2.position.set(side * 0.42, 0.02, -0.02);
    cheekTuft2.rotation.z = side * -0.1;
    headPivot.add(cheekTuft2);
  });

  // マズル（ω型のふっくらした白い口元）
  [-1, 1].forEach((side) => {
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 24, 20),
      whiteFurMat
    );
    pad.scale.set(1.08, 0.86, 0.92);
    pad.position.set(side * 0.088, -0.125, 0.375);
    headPivot.add(pad);
  });

  // 下顎
  const chin = new THREE.Mesh(
    new THREE.SphereGeometry(0.082, 20, 16),
    whiteFurMat
  );
  chin.scale.set(1.12, 0.72, 0.92);
  chin.position.set(0, -0.215, 0.345);
  headPivot.add(chin);

  // 鼻（丸みのある逆三角形）
  const noseShape = new THREE.Shape();
  noseShape.moveTo(0, -0.036);
  noseShape.bezierCurveTo(0.044, -0.012, 0.056, 0.028, 0.036, 0.036);
  noseShape.bezierCurveTo(0.014, 0.043, -0.014, 0.043, -0.036, 0.036);
  noseShape.bezierCurveTo(-0.056, 0.028, -0.044, -0.012, 0, -0.036);

  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 5,
  });
  noseGeo.center();
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, -0.068, 0.455);
  nose.rotation.x = 0.14;
  headPivot.add(nose);

  // 口のライン（ω形）
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x5c4347,
    roughness: 0.65,
  });
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.108, 0.452),
      new THREE.Vector3(side * 0.018, -0.148, 0.448),
      new THREE.Vector3(side * 0.065, -0.165, 0.432),
      new THREE.Vector3(side * 0.112, -0.145, 0.405),
    ]);
    const mouthLine = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.0065, 8, false),
      mouthMat
    );
    headPivot.add(mouthLine);
  });

  // 目（虹彩グラデーション＋縦長瞳孔＋透明角膜＋キャッチライト＋まぶた）
  const eyelids = [];
  function createEye(side) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.168, 0.048, 0.345);
    eyeGroup.rotation.y = side * 0.27;
    eyeGroup.rotation.z = side * -0.08;
    eyeGroup.rotation.x = -0.04;

    // 虹彩（黄金〜アンバーグリーンの頂点カラー）
    const irisGeo = new THREE.SphereGeometry(0.088, 32, 24);
    const iPos = irisGeo.attributes.position;
    const iColors = new Float32Array(iPos.count * 3);
    const innerAmber = new THREE.Color(0xe6a825);
    const midGreenGold = new THREE.Color(0x9fb838);
    const outerRim = new THREE.Color(0x2d3b1b);

    for (let i = 0; i < iPos.count; i++) {
      const vx = iPos.getX(i);
      const vy = iPos.getY(i);
      const vz = iPos.getZ(i);
      const radial = Math.sqrt(vx * vx + vy * vy) / 0.088;
      const col = new THREE.Color().copy(innerAmber);
      if (vz > 0) {
        col.lerp(midGreenGold, THREE.MathUtils.smoothstep(radial, 0.28, 0.72));
        col.lerp(outerRim, THREE.MathUtils.smoothstep(radial, 0.76, 0.96));
      } else {
        col.copy(outerRim);
      }
      iColors[i * 3] = col.r;
      iColors[i * 3 + 1] = col.g;
      iColors[i * 3 + 2] = col.b;
    }
    irisGeo.setAttribute('color', new THREE.BufferAttribute(iColors, 3));
    const iris = new THREE.Mesh(
      irisGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.25,
        metalness: 0.05,
      })
    );
    iris.scale.set(1.04, 0.96, 0.72);
    eyeGroup.add(iris);

    // 縦長の黒目（瞳孔）
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 24, 20),
      new THREE.MeshStandardMaterial({
        color: 0x090a0d,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    pupil.scale.set(0.66, 1.08, 0.42);
    pupil.position.z = 0.044;
    eyeGroup.add(pupil);

    // 透明な角膜ドーム（濡れた艶と環境反射）
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(0.094, 28, 22),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
        roughness: 0.03,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        ior: 1.45,
      })
    );
    cornea.scale.set(1.05, 0.97, 0.78);
    cornea.position.z = 0.008;
    eyeGroup.add(cornea);

    // キャッチライト（大小2点）
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hlMain = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), hlMat);
    hlMain.position.set(0.028, 0.028, 0.072);
    eyeGroup.add(hlMain);

    const hlSub = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), hlMat);
    hlSub.position.set(-0.024, -0.022, 0.069);
    eyeGroup.add(hlSub);

    // 黒いアイライン（目の縁取り）
    const rimMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.013, 12, 32),
      blackFurMat
    );
    rimMesh.scale.set(1.08, 0.97, 0.65);
    rimMesh.position.z = 0.022;
    eyeGroup.add(rimMesh);

    // まばたき用の上まぶた
    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.098,
        24,
        16,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.56
      ),
      blackFurMat
    );
    upperLid.scale.set(1.08, 1.0, 0.84);
    upperLid.rotation.x = -Math.PI * 0.42; // 開いている状態
    eyeGroup.add(upperLid);
    eyelids.push(upperLid);

    return eyeGroup;
  }

  headPivot.add(createEye(-1));
  headPivot.add(createEye(1));

  // 耳（外側黒・内側ピンク・白い耳毛）
  const ears = [];
  function createEar(side) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.255, 0.31, -0.02);
    earPivot.rotation.z = side * -0.34;
    earPivot.rotation.x = 0.12;
    earPivot.rotation.y = side * 0.18;

    // 外耳（丸みのある三角形コーンを成形）
    const outerGeo = new THREE.ConeGeometry(0.165, 0.38, 24, 8);
    const ePos = outerGeo.attributes.position;
    for (let i = 0; i < ePos.count; i++) {
      let x = ePos.getX(i);
      let y = ePos.getY(i);
      let z = ePos.getZ(i);
      const t = (y + 0.19) / 0.38; // 0:根元, 1:先端
      // 前後を少し扁平にし、先端をわずかに丸く後ろへそらす
      z *= 0.62;
      if (z > 0) z *= 0.55;
      x *= 1.0 - Math.pow(t, 3) * 0.15;
      z -= Math.pow(t, 2) * 0.03;
      ePos.setXYZ(i, x, y, z);
    }
    outerGeo.computeVertexNormals();
    const outerEar = new THREE.Mesh(outerGeo, blackFurMat);
    outerEar.position.y = 0.16;
    earPivot.add(outerEar);

    // 内耳（ピンク）
    const innerGeo = new THREE.ConeGeometry(0.115, 0.28, 20, 4);
    innerGeo.scale(0.95, 1, 0.32);
    const innerEar = new THREE.Mesh(innerGeo, pinkMat);
    innerEar.position.set(0, 0.145, 0.036);
    innerEar.rotation.x = -0.06;
    earPivot.add(innerEar);

    // 白い耳毛（内側の付け根にふわっと数本）
    for (let i = 0; i < 3; i++) {
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.016, 0.095, 8),
        whiteFurMat
      );
      tuft.position.set(side * (-0.035 + i * 0.016), 0.055 + i * 0.028, 0.062);
      tuft.rotation.z = side * (0.92 - i * 0.14);
      tuft.rotation.x = 0.25;
      earPivot.add(tuft);
    }

    ears.push({
      pivot: earPivot,
      baseRotZ: earPivot.rotation.z,
      baseRotX: earPivot.rotation.x,
      side,
    });
    return earPivot;
  }

  headPivot.add(createEar(-1));
  headPivot.add(createEar(1));

  // ひげ（左右の頬ひげ＋眉ひげ）
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: 0xfbfaf7,
    roughness: 0.5,
  });

  function addWhisker(points, radius = 0.0034) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 14, radius, 6, false);
    const mesh = new THREE.Mesh(geo, whiskerMat);
    headPivot.add(mesh);
  }

  [-1, 1].forEach((side) => {
    const configs = [
      { y0: -0.095, yEnd: -0.06, len: 0.48, zEnd: 0.29 },
      { y0: -0.115, yEnd: -0.115, len: 0.54, zEnd: 0.26 },
      { y0: -0.135, yEnd: -0.17, len: 0.5, zEnd: 0.24 },
      { y0: -0.152, yEnd: -0.215, len: 0.42, zEnd: 0.26 },
    ];
    for (const cfg of configs) {
      addWhisker([
        new THREE.Vector3(side * 0.14, cfg.y0, 0.415),
        new THREE.Vector3(
          side * (0.14 + cfg.len * 0.48),
          (cfg.y0 + cfg.yEnd) * 0.5 + 0.015,
          0.39
        ),
        new THREE.Vector3(side * (0.14 + cfg.len), cfg.yEnd, cfg.zEnd),
      ]);
    }
    // 眉ひげ
    for (let i = 0; i < 2; i++) {
      addWhisker(
        [
          new THREE.Vector3(side * (0.13 + i * 0.03), 0.175, 0.34),
          new THREE.Vector3(side * (0.21 + i * 0.04), 0.265, 0.36),
          new THREE.Vector3(side * (0.29 + i * 0.05), 0.31, 0.33),
        ],
        0.0026
      );
    }
  });

  // 3. 白い前足（段ボール箱の前縁からちょこんと出す）
  const paws = [];
  function createFrontPaw(side) {
    const armPivot = new THREE.Group();
    // 肩付近にピボットを置く
    armPivot.position.set(side * 0.28, 0.84, 0.34);

    // 上腕（箱の内側〜肩：黒毛）
    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.22, 10, 18),
      blackFurMat
    );
    upperArm.position.set(0, -0.02, 0.1);
    upperArm.rotation.x = Math.PI * 0.42;
    armPivot.add(upperArm);

    // 前腕（箱の縁を越えて前に出る：真っ白）
    const foreArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.105, 0.24, 12, 20),
      whiteFurMat
    );
    foreArm.position.set(side * 0.01, 0.05, 0.26);
    foreArm.rotation.x = Math.PI * 0.56;
    armPivot.add(foreArm);

    // 手首から先（箱の前面に少し垂れ下がる可愛い猫手）
    const pawGroup = new THREE.Group();
    pawGroup.position.set(side * 0.015, -0.015, 0.415);
    pawGroup.rotation.x = 0.45;
    pawGroup.rotation.y = side * -0.08;
    armPivot.add(pawGroup);

    const pawBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 24, 20),
      whiteFurMat
    );
    pawBase.scale.set(1.06, 0.78, 1.18);
    pawGroup.add(pawBase);

    // 4本の指先の丸み
    const toeX = [-0.068, -0.024, 0.024, 0.068];
    const toeZ = [0.072, 0.095, 0.095, 0.072];
    for (let i = 0; i < 4; i++) {
      const toe = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 16, 12),
        whiteFurMat
      );
      toe.scale.set(0.95, 0.85, 1.15);
      toe.position.set(toeX[i], -0.012, toeZ[i]);
      pawGroup.add(toe);

      // 裏側の小さなピンクの指球
      const toePad = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 12, 10),
        pinkMat
      );
      toePad.scale.set(1.0, 0.5, 1.1);
      toePad.position.set(toeX[i], -0.052, toeZ[i] - 0.01);
      pawGroup.add(toePad);
    }

    // 裏側のピンクの掌球
    const mainPad = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 16, 12),
      pinkMat
    );
    mainPad.scale.set(1.15, 0.45, 0.95);
    mainPad.position.set(0, -0.062, -0.01);
    pawGroup.add(mainPad);

    paws.push({
      pivot: armPivot,
      pawGroup,
      baseRotX: armPivot.rotation.x,
      side,
    });
    return armPivot;
  }

  catRoot.add(createFrontPaw(-1));
  catRoot.add(createFrontPaw(1));

  // 4. しっぽ（箱の奥の縁から少しだけ見えて揺れる黒いしっぽ）
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.28, 0.72, -0.44);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 0.24, -0.1),
    new THREE.Vector3(-0.18, 0.46, -0.04),
    new THREE.Vector3(-0.12, 0.58, 0.05),
  ]);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 24, 0.052, 12, false),
    blackFurMat
  );
  tailPivot.add(tailMesh);
  const tailTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 14, 12),
    blackFurMat
  );
  tailTip.position.set(-0.12, 0.58, 0.05);
  tailPivot.add(tailTip);
  catRoot.add(tailPivot);

  enableShadows(catRoot, true, true);

  return {
    root: catRoot,
    bodyGroup,
    headPivot,
    eyelids,
    ears,
    paws,
    tailPivot,
  };
}

const cat = createHachiwareCat();
// 箱のローカル座標に合わせて配置（箱と一緒に回転・接地）
cardboard.group.add(cat.root);

// --- 赤い毛糸玉とほどけた毛糸 ---
function createRedYarnBall() {
  const group = new THREE.Group();
  const radius = 0.24;

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x8d1622,
    roughness: 0.96,
  });
  const yarnMats = [
    new THREE.MeshStandardMaterial({ color: 0xc92635, roughness: 0.91 }),
    new THREE.MeshStandardMaterial({ color: 0xb51d2b, roughness: 0.93 }),
    new THREE.MeshStandardMaterial({ color: 0xd93544, roughness: 0.89 }),
  ];

  const ballGroup = new THREE.Group();
  ballGroup.position.y = radius;
  group.add(ballGroup);

  // 芯の球体
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.86, 24, 20), coreMat);
  ballGroup.add(core);

  // 幾重にも巻かれた毛糸バンドを立体的に重ねる
  const strandCount = 34;
  for (let i = 0; i < strandCount; i++) {
    const phi = (i * 2.39996) % (Math.PI * 2);
    const tilt = Math.acos(1 - (2 * (i + 0.5)) / strandCount);
    const rLayer = radius * (0.88 + (i % 5) * 0.026);
    const tubeR = 0.021 + (i % 3) * 0.003;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rLayer, tubeR, 10, 40),
      yarnMats[i % yarnMats.length]
    );
    ring.rotation.set(tilt, phi, (i % 7) * 0.35);
    ring.scale.set(1.0, 0.96 + (i % 4) * 0.02, 1.0);
    ballGroup.add(ring);
  }

  // ほどけて床を這う赤い毛糸の紐
  const trailPoints = [
    new THREE.Vector3(-0.18, 0.05, 0.14),
    new THREE.Vector3(-0.34, 0.018, 0.28),
    new THREE.Vector3(-0.56, 0.016, 0.36),
    new THREE.Vector3(-0.82, 0.016, 0.32),
    new THREE.Vector3(-0.98, 0.016, 0.44),
    new THREE.Vector3(-0.86, 0.016, 0.54),
    new THREE.Vector3(-1.12, 0.016, 0.56),
  ];
  const trailCurve = new THREE.CatmullRomCurve3(trailPoints);
  const trailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(trailCurve, 64, 0.015, 8, false),
    yarnMats[0]
  );
  group.add(trailMesh);

  enableShadows(group, true, true);

  // 毛糸玉の接地影
  const yarnShadow = createSoftContactShadow(radius * 1.15, radius * 1.15, 4, 0.28);
  yarnShadow.position.y = 0.002;
  group.add(yarnShadow);

  return { group, ballGroup };
}

const yarn = createRedYarnBall();
yarn.group.position.set(1.04, 0.012, 0.62);
scene.add(yarn.group);

// --- アニメーション状態 ---
let nextBlinkTime = 2.4;
let blinkProgress = -1;
let nextEarTwitchTime = 3.2;
let twitchEarIndex = 0;
let earTwitchProgress = -1;

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // 1. 呼吸（ゆったりとした胸と体の上下・膨らみ）
  const breath = Math.sin(t * 1.85);
  cat.bodyGroup.scale.set(
    1 + breath * 0.014,
    1 + breath * 0.018,
    1 + breath * 0.014
  );
  cat.bodyGroup.position.y = breath * 0.008;

  // 2. 頭の自然な揺れ・首傾げ（毛糸玉をちらっと見る仕草）
  const lookYaw =
    Math.sin(t * 0.55) * 0.14 + Math.sin(t * 0.23 + 1.1) * 0.08 + 0.06;
  const lookPitch =
    Math.sin(t * 0.72 + 0.4) * 0.055 + breath * 0.015 + 0.03;
  const headTilt = Math.sin(t * 0.41 + 0.8) * 0.085;

  cat.headPivot.position.y = 1.18 + breath * 0.012;
  cat.headPivot.rotation.set(lookPitch, lookYaw, headTilt);

  // 3. まばたき
  if (blinkProgress < 0 && t >= nextBlinkTime) {
    blinkProgress = 0;
  }
  let blinkAmount = 0;
  if (blinkProgress >= 0) {
    blinkProgress += dt * 5.8;
    if (blinkProgress >= Math.PI) {
      blinkProgress = -1;
      nextBlinkTime = t + 2.6 + Math.random() * 3.4;
    } else {
      blinkAmount = Math.sin(blinkProgress);
    }
  }
  for (const lid of cat.eyelids) {
    // 開: -0.42π / 閉: +0.04π
    lid.rotation.x = THREE.MathUtils.lerp(
      -Math.PI * 0.42,
      Math.PI * 0.04,
      blinkAmount
    );
  }

  // 4. 耳のピクつき
  if (earTwitchProgress < 0 && t >= nextEarTwitchTime) {
    earTwitchProgress = 0;
    twitchEarIndex = Math.random() < 0.5 ? 0 : 1;
  }
  let twitchAmount = 0;
  if (earTwitchProgress >= 0) {
    earTwitchProgress += dt * 11.0;
    if (earTwitchProgress >= Math.PI * 2) {
      earTwitchProgress = -1;
      nextEarTwitchTime = t + 3.0 + Math.random() * 4.5;
    } else {
      twitchAmount = Math.sin(earTwitchProgress) * Math.exp(-earTwitchProgress * 0.35);
    }
  }
  cat.ears.forEach((ear, idx) => {
    const idleWiggle = Math.sin(t * 0.9 + idx * 1.7) * 0.025;
    const twitch = idx === twitchEarIndex ? twitchAmount * 0.16 * ear.side : 0;
    ear.pivot.rotation.z = ear.baseRotZ + idleWiggle + twitch;
    ear.pivot.rotation.x = ear.baseRotX + Math.abs(twitch) * 0.4;
  });

  // 5. 白い前足の微細な動き（右前足が少しだけちょいちょい動く）
  cat.paws.forEach((p) => {
    const pawWave =
      p.side > 0
        ? Math.max(0, Math.sin(t * 0.95 - 0.6)) * 0.055 * Math.sin(t * 3.8)
        : 0;
    p.pivot.rotation.x = p.baseRotX + breath * 0.018 - pawWave;
    p.pawGroup.rotation.x = 0.45 + pawWave * 1.6;
  });

  // 6. 箱の後ろから覗く黒いしっぽのゆったりした揺れ
  cat.tailPivot.rotation.z = Math.sin(t * 1.35) * 0.22;
  cat.tailPivot.rotation.x = Math.cos(t * 0.9) * 0.06;

  // 7. 毛糸玉のごくわずかな揺らぎ
  yarn.ballGroup.rotation.z = Math.sin(t * 1.1) * 0.012;

  controls.update();
  renderer.render(scene, camera);
}

animate();

// --- ウィンドウサイズ変更対応 ---
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

window.addEventListener('resize', onResize);
