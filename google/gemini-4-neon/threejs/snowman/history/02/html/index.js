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
scene.background = new THREE.Color(0xd9876c);
scene.fog = new THREE.FogExp2(0xd9876c, 0.02);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(-0.3, 2.55, 7.1);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.3, 1.9, 0.0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.5;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// 夕方の空（頂点カラーのドーム）
function createEveningSky() {
  const skyGeo = new THREE.SphereGeometry(65, 32, 24);
  const pos = skyGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const horizonColor = new THREE.Color(0xf59d6e);
  const midColor = new THREE.Color(0x9b5d7a);
  const zenithColor = new THREE.Color(0x28335c);
  const groundFadeColor = new THREE.Color(0xc97b63);
  const tempColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 65;
    if (y < 0) {
      tempColor.copy(horizonColor).lerp(groundFadeColor, Math.min(-y * 3, 1));
    } else if (y < 0.35) {
      tempColor.copy(horizonColor).lerp(midColor, y / 0.35);
    } else {
      tempColor.copy(midColor).lerp(zenithColor, Math.min((y - 0.35) / 0.65, 1));
    }
    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}
scene.add(createEveningSky());

// 沈みかけの夕日
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(2.6, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xffd08a, fog: false })
);
sunMesh.position.set(-18, 6.5, -42);
scene.add(sunMesh);

// ライティング（夕方の暖かい太陽光＋冷たい空の照り返し）
const hemiLight = new THREE.HemisphereLight(0xffb585, 0x3b486b, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xff9e5c, 2.3);
sunLight.position.set(6.5, 5.5, 7.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 28;
sunLight.shadow.camera.left = -7;
sunLight.shadow.camera.right = 7;
sunLight.shadow.camera.top = 7;
sunLight.shadow.camera.bottom = -4;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x7c8fd9, 0.75);
rimLight.position.set(-7, 4.5, -6);
scene.add(rimLight);

// 夕方の野原（雪と枯れ草が混ざる緩やかな起伏）
function createField() {
  const geo = new THREE.PlaneGeometry(70, 70, 80, 80);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snowColor = new THREE.Color(0xf2eff5);
  const warmSnowColor = new THREE.Color(0xf5dfcf);
  const grassTint = new THREE.Color(0x8a7d65);
  const temp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const flatFactor = THREE.MathUtils.smoothstep(dist, 2.8, 12.0);
    const wave =
      (Math.sin(x * 0.18) * Math.cos(z * 0.16) * 0.65 +
        Math.sin(x * 0.07 + z * 0.09) * 0.9) *
      flatFactor;
    pos.setY(i, wave);

    const patch = (Math.sin(x * 0.45) * Math.cos(z * 0.4) + 1) * 0.5;
    temp.copy(snowColor).lerp(warmSnowColor, 0.35);
    if (dist > 4.2 && patch > 0.68) {
      temp.lerp(grassTint, (patch - 0.68) * 1.4);
    }
    colors[i * 3] = temp.r;
    colors[i * 3 + 1] = temp.g;
    colors[i * 3 + 2] = temp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}
scene.add(createField());

// 野原の小さな枯れ草の束と小石
function createFieldDetails() {
  const group = new THREE.Group();
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x7d6b4b, roughness: 0.95 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6b73, roughness: 0.9 });

  const tuftPositions = [
    [-2.4, 0, 1.3],
    [-3.1, 0, -1.5],
    [0.5, 0, 2.3],
    [3.2, 0, 1.1],
    [2.7, 0, -2.4],
    [-1.4, 0, -2.8],
  ];

  tuftPositions.forEach(([x, y, z], idx) => {
    const tuft = new THREE.Group();
    tuft.position.set(x, y, z);
    for (let i = 0; i < 5; i++) {
      const h = 0.22 + ((idx + i) % 3) * 0.08;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.025, h, 5), grassMat);
      const angle = (i / 5) * Math.PI * 2 + idx;
      blade.position.set(Math.cos(angle) * 0.05, h * 0.45, Math.sin(angle) * 0.05);
      blade.rotation.z = Math.cos(angle) * 0.35;
      blade.rotation.x = Math.sin(angle) * 0.35;
      blade.castShadow = true;
      tuft.add(blade);
    }
    group.add(tuft);
  });

  const rockCoords = [
    [-1.9, 0.06, 1.8, 0.16],
    [0.9, 0.05, 1.7, 0.12],
    [2.5, 0.07, 1.5, 0.18],
  ];
  rockCoords.forEach(([x, y, z, r]) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    rock.position.set(x, y, z);
    rock.scale.set(1.2, 0.65, 1.0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  return group;
}
scene.add(createFieldDetails());

// 3段の雪だるま
function createSnowman() {
  const snowman = new THREE.Group();

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf7f9ff,
    roughness: 0.82,
    metalness: 0.02,
  });
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x18181d,
    roughness: 0.3,
    metalness: 0.1,
  });
  const carrotMat = new THREE.MeshStandardMaterial({
    color: 0xef6a1f,
    roughness: 0.58,
  });
  const twigMat = new THREE.MeshStandardMaterial({
    color: 0x593a24,
    roughness: 0.92,
  });
  const hatRedMat = new THREE.MeshStandardMaterial({
    color: 0xc9242b,
    roughness: 0.88,
  });
  const hatCuffMat = new THREE.MeshStandardMaterial({
    color: 0xa81c22,
    roughness: 0.9,
  });
  const pomMat = new THREE.MeshStandardMaterial({
    color: 0xfff3e6,
    roughness: 0.92,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0x1e7a43,
    roughness: 0.88,
  });
  const scarfAccentMat = new THREE.MeshStandardMaterial({
    color: 0x145930,
    roughness: 0.9,
  });

  // 3段の雪玉（下・中・上）
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 24), snowMat);
  bottom.scale.set(1.0, 0.9, 1.0);
  bottom.position.y = 0.78;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  snowman.add(bottom);

  const middle = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 24), snowMat);
  middle.scale.set(1.0, 0.92, 1.0);
  middle.position.y = 1.9;
  middle.castShadow = true;
  middle.receiveShadow = true;
  snowman.add(middle);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 32, 24), snowMat);
  head.scale.set(1.0, 0.96, 1.0);
  head.position.y = 2.83;
  head.castShadow = true;
  head.receiveShadow = true;
  snowman.add(head);

  // 黒い目
  const eyeGeo = new THREE.SphereGeometry(0.056, 16, 16);
  [-0.16, 0.16].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(x, 2.94, 0.43);
    eye.castShadow = true;
    snowman.add(eye);
  });

  // にんじんの鼻
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.44, 16), carrotMat);
  nose.rotation.x = Math.PI / 2 + 0.06;
  nose.position.set(0, 2.81, 0.65);
  nose.castShadow = true;
  snowman.add(nose);

  // 笑顔の口（小さな黒い石）
  const mouthGeo = new THREE.SphereGeometry(0.03, 12, 12);
  for (let i = -2; i <= 2; i++) {
    const angle = i * 0.22;
    const dot = new THREE.Mesh(mouthGeo, coalMat);
    dot.position.set(
      Math.sin(angle) * 0.36,
      2.65 + Math.abs(i) * Math.abs(i) * 0.012,
      Math.cos(angle) * 0.44
    );
    snowman.add(dot);
  }

  // 中段のボタン
  const buttonGeo = new THREE.SphereGeometry(0.055, 16, 16);
  [2.12, 1.9, 1.68].forEach((y, idx) => {
    const btn = new THREE.Mesh(buttonGeo, coalMat);
    const zOffset = idx === 1 ? 0.66 : 0.62;
    btn.position.set(0, y, zOffset);
    btn.castShadow = true;
    snowman.add(btn);
  });

  // 緑のマフラー
  const scarfGroup = new THREE.Group();
  scarfGroup.position.set(0, 2.39, 0);

  const neckWrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.115, 16, 36),
    scarfMat
  );
  neckWrap.rotation.x = Math.PI / 2;
  neckWrap.rotation.y = 0.06;
  neckWrap.castShadow = true;
  neckWrap.receiveShadow = true;
  scarfGroup.add(neckWrap);

  const neckKnot = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 16, 16),
    scarfAccentMat
  );
  neckKnot.scale.set(1.1, 0.85, 0.9);
  neckKnot.position.set(0.28, -0.02, 0.42);
  neckKnot.castShadow = true;
  scarfGroup.add(neckKnot);

  // 垂れ下がるマフラーの端（2本）
  const createScarfTail = (length, x, y, z, rotZ, rotX) => {
    const tailGroup = new THREE.Group();
    tailGroup.position.set(x, y, z);
    tailGroup.rotation.set(rotX, 0, rotZ);

    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, length, 0.065),
      scarfMat
    );
    cloth.position.y = -length / 2;
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    tailGroup.add(cloth);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.215, 0.06, 0.07),
      scarfAccentMat
    );
    stripe.position.y = -length + 0.1;
    tailGroup.add(stripe);

    for (let i = -2; i <= 2; i++) {
      const fringe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.11, 6),
        scarfAccentMat
      );
      fringe.position.set(i * 0.042, -length - 0.05, 0);
      tailGroup.add(fringe);
    }

    return tailGroup;
  };

  scarfGroup.add(createScarfTail(0.68, 0.3, -0.05, 0.46, 0.18, -0.26));
  scarfGroup.add(createScarfTail(0.5, 0.42, -0.05, 0.35, 0.42, -0.18));
  snowman.add(scarfGroup);

  // 赤いニット帽
  const hatGroup = new THREE.Group();
  hatGroup.position.set(-0.03, 3.16, -0.02);
  hatGroup.rotation.set(-0.1, 0, 0.16);

  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.095, 16, 36),
    hatCuffMat
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.castShadow = true;
  cuff.receiveShadow = true;
  hatGroup.add(cuff);

  // リブの凹凸表現
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.025, 0.11, 4, 8),
      hatRedMat
    );
    rib.position.set(Math.cos(a) * 0.48, 0.0, Math.sin(a) * 0.48);
    hatGroup.add(rib);
  }

  // ニット帽の本体（丸みのあるシルエット）
  const crownPoints = [
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.43, 0.18),
    new THREE.Vector2(0.36, 0.38),
    new THREE.Vector2(0.22, 0.54),
    new THREE.Vector2(0.07, 0.62),
    new THREE.Vector2(0.0, 0.64),
  ];
  const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPoints, 32), hatRedMat);
  crown.castShadow = true;
  crown.receiveShadow = true;
  hatGroup.add(crown);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 18), pomMat);
  pom.position.set(0, 0.68, 0);
  pom.castShadow = true;
  hatGroup.add(pom);

  snowman.add(hatGroup);

  // 枝の腕（左右）
  function createBranchArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.58, 2.02, 0.04);

    const mainBranch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.046, 1.05, 8),
      twigMat
    );
    mainBranch.position.set(side * 0.42, 0.24, 0.08);
    mainBranch.rotation.z = -side * 1.05;
    mainBranch.rotation.y = side * 0.18;
    mainBranch.castShadow = true;
    arm.add(mainBranch);

    const twig1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.026, 0.36, 7),
      twigMat
    );
    twig1.position.set(side * 0.78, 0.55, 0.16);
    twig1.rotation.z = -side * 0.52;
    twig1.rotation.x = 0.25;
    twig1.castShadow = true;
    arm.add(twig1);

    const twig2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.024, 0.32, 7),
      twigMat
    );
    twig2.position.set(side * 0.92, 0.38, 0.22);
    twig2.rotation.z = -side * 1.38;
    twig2.rotation.y = side * 0.35;
    twig2.castShadow = true;
    arm.add(twig2);

    const twig3 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 0.25, 7),
      twigMat
    );
    twig3.position.set(side * 0.62, 0.43, 0.0);
    twig3.rotation.z = -side * 0.28;
    twig3.rotation.x = -0.35;
    twig3.castShadow = true;
    arm.add(twig3);

    return arm;
  }

  snowman.add(createBranchArm(-1));
  const rightArm = createBranchArm(1);
  rightArm.rotation.z = -0.14;
  snowman.add(rightArm);

  return snowman;
}

const snowman = createSnowman();
snowman.position.set(-0.62, 0, 0.3);
snowman.rotation.y = 0.15;
scene.add(snowman);

// 雪をかぶったモミの木
function createSnowyFirTree(scale = 1.0) {
  const tree = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4d3320,
    roughness: 0.95,
  });
  const needleMat = new THREE.MeshStandardMaterial({
    color: 0x1c4b31,
    roughness: 0.86,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7ff,
    roughness: 0.85,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.25, 1.15, 12),
    trunkMat
  );
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const layers = [
    { y: 1.55, r: 1.32, h: 1.45 },
    { y: 2.38, r: 1.05, h: 1.32 },
    { y: 3.12, r: 0.78, h: 1.15 },
    { y: 3.76, r: 0.5, h: 0.95 },
  ];

  layers.forEach((layer, idx) => {
    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(layer.r, layer.h, 14),
      needleMat
    );
    foliage.position.y = layer.y;
    foliage.rotation.y = idx * 0.45;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    tree.add(foliage);

    // 枝の上の雪の冠
    const snowCone = new THREE.Mesh(
      new THREE.ConeGeometry(layer.r * 0.84, layer.h * 0.66, 14),
      snowCapMat
    );
    snowCone.position.y = layer.y + layer.h * 0.19;
    snowCone.rotation.y = idx * 0.45;
    snowCone.castShadow = true;
    snowCone.receiveShadow = true;
    tree.add(snowCone);

    // 枝先にこんもり積もった雪の丸み
    const puffCount = 8 - idx;
    for (let i = 0; i < puffCount; i++) {
      const a = (i / puffCount) * Math.PI * 2 + idx * 0.5;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 - idx * 0.015, 10, 10),
        snowCapMat
      );
      puff.scale.set(1.35, 0.55, 1.15);
      puff.position.set(
        Math.cos(a) * layer.r * 0.72,
        layer.y - layer.h * 0.14,
        Math.sin(a) * layer.r * 0.72
      );
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    }
  });

  // 頂点の雪玉
  const topSnow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), snowCapMat);
  topSnow.position.y = 4.24;
  topSnow.scale.set(1.0, 0.85, 1.0);
  tree.add(topSnow);

  tree.scale.setScalar(scale);
  return tree;
}

// 隣のモミの木（主役ペア）
const mainTree = createSnowyFirTree(1.02);
mainTree.position.set(1.42, 0, -0.35);
scene.add(mainTree);

// 遠景の小さなモミの木（夕方の野原の奥行き演出）
const distantTrees = [
  [-6.8, -0.05, -8.5, 0.78],
  [-4.4, -0.05, -11.5, 0.95],
  [5.8, -0.05, -9.8, 0.85],
  [8.6, -0.05, -7.2, 0.65],
];
distantTrees.forEach(([x, y, z, s]) => {
  const t = createSnowyFirTree(s);
  t.position.set(x, y, z);
  scene.add(t);
});

// 舞い落ちる立体雪粒（InstancedMesh）
const snowCount = 110;
const flakeGeo = new THREE.IcosahedronGeometry(0.038, 0);
const flakeMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.7,
  emissive: 0x3b2c33,
  emissiveIntensity: 0.25,
});
const snowInstanced = new THREE.InstancedMesh(flakeGeo, flakeMat, snowCount);
const flakeData = [];
const dummy = new THREE.Object3D();

for (let i = 0; i < snowCount; i++) {
  flakeData.push({
    x: (Math.random() - 0.5) * 14,
    y: Math.random() * 8 + 0.3,
    z: (Math.random() - 0.5) * 12,
    speed: 0.35 + Math.random() * 0.45,
    sway: Math.random() * Math.PI * 2,
    scale: 0.6 + Math.random() * 0.8,
  });
}
scene.add(snowInstanced);

// リサイズ対応
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// アニメーションループ
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  for (let i = 0; i < snowCount; i++) {
    const f = flakeData[i];
    f.y -= f.speed * dt;
    if (f.y < 0.05) {
      f.y = 8.2;
      f.x = (Math.random() - 0.5) * 14;
      f.z = (Math.random() - 0.5) * 12;
    }
    dummy.position.set(
      f.x + Math.sin(elapsed * 0.9 + f.sway) * 0.25,
      f.y,
      f.z + Math.cos(elapsed * 0.7 + f.sway) * 0.2
    );
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    snowInstanced.setMatrixAt(i, dummy.matrix);
  }
  snowInstanced.instanceMatrix.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

animate();
