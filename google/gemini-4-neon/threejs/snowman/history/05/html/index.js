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
scene.background = new THREE.Color(0xcde5fa);
scene.fog = new THREE.FogExp2(0xddebfa, 0.024);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0.15, 1.85, 6.45);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 1.48, 0.15);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.6;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// 朝の空（頂点カラーによるグラデーションドーム）
function createMorningSky() {
  const geo = new THREE.SphereGeometry(55, 32, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const horizonColor = new THREE.Color(0xffe6d2);
  const midColor = new THREE.Color(0xc2e2fc);
  const zenithColor = new THREE.Color(0x69a7e8);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 55;
    const t = THREE.MathUtils.clamp((y + 0.08) / 1.08, 0, 1);
    if (t < 0.35) {
      c.lerpColors(horizonColor, midColor, t / 0.35);
    } else {
      c.lerpColors(midColor, zenithColor, (t - 0.35) / 0.65);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
  });
  return new THREE.Mesh(geo, mat);
}
scene.add(createMorningSky());

// 朝日（遠くの空に浮かぶ淡い太陽）
const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(2.2, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff5dc, fog: false })
);
sunDisc.position.set(22, 16, -34);
scene.add(sunDisc);

// ライティング（澄んだ朝の光と青みのある影）
const hemiLight = new THREE.HemisphereLight(0xdaf0ff, 0x9ab9db, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d8, 2.15);
sunLight.position.set(8.5, 9.5, 6.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 32;
sunLight.shadow.camera.left = -7;
sunLight.shadow.camera.right = 7;
sunLight.shadow.camera.top = 7;
sunLight.shadow.camera.bottom = -7;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0xaad2ff, 0.6);
rimLight.position.set(-7, 5.5, -6);
scene.add(rimLight);

// 共通マテリアル
const materials = {
  snow: new THREE.MeshStandardMaterial({
    color: 0xf6faff,
    roughness: 0.78,
    metalness: 0.02,
  }),
  groundSnow: new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    roughness: 0.88,
    metalness: 0.0,
  }),
  coal: new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.35,
    metalness: 0.08,
  }),
  carrot: new THREE.MeshStandardMaterial({
    color: 0xf06e18,
    roughness: 0.55,
  }),
  branch: new THREE.MeshStandardMaterial({
    color: 0x5b3b24,
    roughness: 0.9,
  }),
  hatDark: new THREE.MeshStandardMaterial({
    color: 0x263142,
    roughness: 0.72,
  }),
  parentAccent: new THREE.MeshStandardMaterial({
    color: 0xc9363e,
    roughness: 0.68,
  }),
  childAccent: new THREE.MeshStandardMaterial({
    color: 0x2f78b8,
    roughness: 0.7,
  }),
  rabbitEye: new THREE.MeshStandardMaterial({
    color: 0xd91926,
    roughness: 0.2,
    metalness: 0.05,
  }),
  leaf: new THREE.MeshStandardMaterial({
    color: 0x2f6e37,
    roughness: 0.55,
  }),
  trunk: new THREE.MeshStandardMaterial({
    color: 0x5c402c,
    roughness: 0.92,
  }),
  pine: new THREE.MeshStandardMaterial({
    color: 0x2c5c43,
    roughness: 0.82,
  }),
};

// 雪原（中心は平坦、周囲に緩やかな雪の起伏）
function createSnowField() {
  const geo = new THREE.PlaneGeometry(90, 90, 72, 72);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const blend = THREE.MathUtils.smoothstep(dist, 2.2, 12.0);
    const hill =
      Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.95 +
      Math.sin(x * 0.06 + z * 0.08) * 1.4;
    const backSlope = z < -5 ? Math.min(2.6, (-z - 5) * 0.07) : 0;
    pos.setY(i, (hill + backSlope) * blend);
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, materials.groundSnow);
  mesh.receiveShadow = true;
  return mesh;
}
scene.add(createSnowField());

// 枝の腕（主枝＋分岐する小枝）
function createBranchArm(length, radius, side) {
  const arm = new THREE.Group();

  const mainGeo = new THREE.CylinderGeometry(radius * 0.62, radius, length, 8);
  const main = new THREE.Mesh(mainGeo, materials.branch);
  main.rotation.z = -side * (Math.PI / 2);
  main.position.x = side * (length * 0.5);
  main.castShadow = true;
  arm.add(main);

  const twigSpecs = [
    { offset: 0.66, len: length * 0.34, r: radius * 0.58, rz: side * 0.65, ry: 0.2 },
    { offset: 0.86, len: length * 0.26, r: radius * 0.48, rz: -side * 0.55, ry: -0.15 },
    { offset: 0.94, len: length * 0.22, r: radius * 0.42, rz: side * 0.18, ry: 0.35 },
  ];

  for (const spec of twigSpecs) {
    const twigPivot = new THREE.Group();
    twigPivot.position.x = side * (length * spec.offset);
    twigPivot.rotation.z = spec.rz;
    twigPivot.rotation.y = spec.ry;

    const twig = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.55, spec.r, spec.len, 7),
      materials.branch
    );
    twig.rotation.z = -side * (Math.PI / 2);
    twig.position.x = side * (spec.len * 0.5);
    twig.castShadow = true;
    twigPivot.add(twig);
    arm.add(twigPivot);
  }

  return arm;
}

// 顔パーツ（黒い目・にんじんの鼻・にっこり口）
function createFace(headRadius) {
  const face = new THREE.Group();

  const eyeRadius = headRadius * 0.125;
  const eyeGeo = new THREE.SphereGeometry(eyeRadius, 16, 16);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, materials.coal);
    eye.position.set(
      side * headRadius * 0.35,
      headRadius * 0.19,
      headRadius * 0.88
    );
    eye.castShadow = true;
    face.add(eye);
  }

  const noseLength = headRadius * 0.85;
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(headRadius * 0.14, noseLength, 16),
    materials.carrot
  );
  nose.rotation.x = Math.PI / 2 - 0.08;
  nose.position.set(0, -headRadius * 0.02, headRadius * 0.92 + noseLength * 0.35);
  nose.castShadow = true;
  face.add(nose);

  const mouthGeo = new THREE.SphereGeometry(headRadius * 0.068, 12, 12);
  const mouthCount = 5;
  for (let i = 0; i < mouthCount; i++) {
    const t = (i / (mouthCount - 1)) * 2 - 1;
    const angle = t * 0.42;
    const smile = new THREE.Mesh(mouthGeo, materials.coal);
    smile.position.set(
      Math.sin(angle) * headRadius * 0.72,
      -headRadius * 0.34 + t * t * headRadius * 0.12,
      Math.cos(angle) * headRadius * 0.91
    );
    face.add(smile);
  }

  return face;
}

// 背の高い親雪だるま（3段）
function createParentSnowman() {
  const group = new THREE.Group();

  const bottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.78, 32, 24),
    materials.snow
  );
  bottom.scale.set(1, 0.9, 1);
  bottom.position.y = 0.64;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  group.add(bottom);

  const middle = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 32, 24),
    materials.snow
  );
  middle.position.y = 1.62;
  middle.castShadow = true;
  middle.receiveShadow = true;
  group.add(middle);

  const headRadius = 0.42;
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.4;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius, 32, 24),
    materials.snow
  );
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);
  headGroup.add(createFace(headRadius));

  // シルクハット
  const hat = new THREE.Group();
  hat.position.set(0, 0.35, 0);
  hat.rotation.z = 0.06;
  hat.rotation.x = -0.05;

  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.05, 32),
    materials.hatDark
  );
  brim.castShadow = true;
  brim.receiveShadow = true;
  hat.add(brim);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.31, 0.5, 32),
    materials.hatDark
  );
  crown.position.y = 0.27;
  crown.castShadow = true;
  hat.add(crown);

  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.325, 0.318, 0.1, 32),
    materials.parentAccent
  );
  ribbon.position.y = 0.08;
  hat.add(ribbon);

  headGroup.add(hat);
  group.add(headGroup);

  // マフラー
  const scarfRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.085, 16, 32),
    materials.parentAccent
  );
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 2.02;
  scarfRing.castShadow = true;
  group.add(scarfRing);

  const tail1 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.36, 8, 12),
    materials.parentAccent
  );
  tail1.position.set(0.24, 1.76, 0.36);
  tail1.rotation.set(-0.22, 0, 0.16);
  tail1.castShadow = true;
  group.add(tail1);

  const tail2 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.058, 0.24, 8, 12),
    materials.parentAccent
  );
  tail2.position.set(0.14, 1.82, 0.4);
  tail2.rotation.set(-0.28, 0, -0.1);
  tail2.castShadow = true;
  group.add(tail2);

  // ボタン
  const buttonGeo = new THREE.SphereGeometry(0.052, 16, 16);
  [1.76, 1.56, 1.36].forEach((by, idx) => {
    const btn = new THREE.Mesh(buttonGeo, materials.coal);
    btn.position.set(0, by, 0.52 + (idx === 1 ? 0.03 : 0));
    btn.castShadow = true;
    group.add(btn);
  });

  // 枝の腕（右腕は子雪だるまへ優しく寄り添う角度）
  const leftArm = createBranchArm(0.86, 0.036, -1);
  leftArm.position.set(-0.48, 1.72, 0.02);
  leftArm.rotation.set(0.08, 0.15, -0.32);
  group.add(leftArm);

  const rightArm = createBranchArm(0.82, 0.036, 1);
  rightArm.position.set(0.48, 1.7, 0.06);
  rightArm.rotation.set(0.18, -0.18, -0.36);
  group.add(rightArm);

  return group;
}

// 小さな子雪だるま（2段）
function createChildSnowman() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 32, 24),
    materials.snow
  );
  body.scale.set(1, 0.92, 1);
  body.position.y = 0.4;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const headRadius = 0.34;
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.07;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius, 32, 24),
    materials.snow
  );
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);
  headGroup.add(createFace(headRadius));

  // ニット帽
  const beanie = new THREE.Group();
  beanie.position.set(0, 0.1, 0);
  beanie.rotation.z = -0.12;
  beanie.rotation.x = -0.06;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    materials.childAccent
  );
  dome.castShadow = true;
  beanie.add(dome);

  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.325, 0.062, 14, 32),
    materials.childAccent
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = 0.02;
  cuff.castShadow = true;
  beanie.add(cuff);

  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 16, 16),
    materials.snow
  );
  pom.position.y = 0.39;
  pom.castShadow = true;
  beanie.add(pom);

  headGroup.add(beanie);
  group.add(headGroup);

  // マフラー
  const scarfRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.065, 14, 28),
    materials.childAccent
  );
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 0.77;
  scarfRing.castShadow = true;
  group.add(scarfRing);

  const scarfTail = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.048, 0.22, 8, 12),
    materials.childAccent
  );
  scarfTail.position.set(-0.18, 0.58, 0.29);
  scarfTail.rotation.set(-0.24, 0, -0.18);
  scarfTail.castShadow = true;
  group.add(scarfTail);

  // ボタン
  const buttonGeo = new THREE.SphereGeometry(0.042, 14, 14);
  [0.54, 0.38].forEach((by) => {
    const btn = new THREE.Mesh(buttonGeo, materials.coal);
    btn.position.set(0, by, 0.45);
    btn.castShadow = true;
    group.add(btn);
  });

  // 枝の腕
  const leftArm = createBranchArm(0.56, 0.026, -1);
  leftArm.position.set(-0.4, 0.56, 0.02);
  leftArm.rotation.set(0.08, 0.12, -0.25);
  group.add(leftArm);

  const rightArm = createBranchArm(0.58, 0.026, 1);
  rightArm.position.set(0.4, 0.56, 0.02);
  rightArm.rotation.set(0.06, -0.15, 0.42);
  group.add(rightArm);

  return group;
}

// 足元の赤い目の雪うさぎ
function createSnowRabbit() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 20),
    materials.snow
  );
  body.scale.set(0.95, 0.82, 1.25);
  body.position.y = 0.17;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 赤い目（南天の実）
  const eyeGeo = new THREE.SphereGeometry(0.038, 16, 16);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, materials.rabbitEye);
    eye.position.set(side * 0.095, 0.23, 0.25);
    eye.castShadow = true;
    group.add(eye);
  }

  // 葉っぱの耳
  const leafGeo = new THREE.SphereGeometry(0.08, 16, 12);
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.055, 0.34, 0.04);
    earPivot.rotation.set(0.32, side * 0.28, -side * 0.22);

    const ear = new THREE.Mesh(leafGeo, materials.leaf);
    ear.scale.set(0.75, 0.18, 2.2);
    ear.position.z = -0.13;
    ear.castShadow = true;
    earPivot.add(ear);
    group.add(earPivot);
  }

  // 丸いしっぽ
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 14),
    materials.snow
  );
  tail.position.set(0, 0.15, -0.29);
  tail.castShadow = true;
  group.add(tail);

  return group;
}

// 背景の雪をかぶった針葉樹
function createSnowyPine(scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10),
    materials.trunk
  );
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const tiers = [
    { y: 1.5, r: 1.25, h: 1.65 },
    { y: 2.55, r: 0.98, h: 1.45 },
    { y: 3.45, r: 0.7, h: 1.2 },
  ];

  for (const tier of tiers) {
    const foliage = new THREE.Mesh(
      new THREE.ConeGeometry(tier.r, tier.h, 12),
      materials.pine
    );
    foliage.position.y = tier.y;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    tree.add(foliage);

    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(tier.r * 0.76, tier.h * 0.52, 12),
      materials.snow
    );
    snowCap.position.y = tier.y + tier.h * 0.26;
    snowCap.castShadow = true;
    snowCap.receiveShadow = true;
    tree.add(snowCap);
  }

  tree.scale.setScalar(scale);
  return tree;
}

// 親子の雪だるまと雪うさぎを配置
const parentSnowman = createParentSnowman();
parentSnowman.position.set(-0.6, 0, -0.08);
parentSnowman.rotation.y = 0.22;
scene.add(parentSnowman);

const childSnowman = createChildSnowman();
childSnowman.position.set(0.68, 0, 0.22);
childSnowman.rotation.y = -0.24;
scene.add(childSnowman);

const snowRabbit = createSnowRabbit();
snowRabbit.position.set(-0.04, 0, 1.02);
snowRabbit.rotation.y = 0.24;
scene.add(snowRabbit);

// 背景の針葉樹
const treePlacements = [
  { x: -6.5, z: -7.5, s: 1.15 },
  { x: -3.6, z: -9.8, s: 0.95 },
  { x: 4.2, z: -8.6, s: 1.2 },
  { x: 7.4, z: -6.8, s: 0.9 },
  { x: 1.2, z: -13.5, s: 1.35 },
  { x: -9.5, z: -4.2, s: 0.85 },
];
for (const p of treePlacements) {
  const tree = createSnowyPine(p.s);
  tree.position.set(p.x, 0, p.z);
  scene.add(tree);
}

// 朝日に舞う細かな立体雪粒
const flakeCount = 70;
const flakeGeo = new THREE.SphereGeometry(0.026, 6, 6);
const flakeMesh = new THREE.InstancedMesh(flakeGeo, materials.snow, flakeCount);
const flakeData = [];
const dummy = new THREE.Object3D();

for (let i = 0; i < flakeCount; i++) {
  flakeData.push({
    x: (Math.random() - 0.5) * 14,
    y: Math.random() * 7 + 0.5,
    z: (Math.random() - 0.5) * 12 - 1.5,
    speed: 0.25 + Math.random() * 0.35,
    drift: Math.random() * Math.PI * 2,
    scale: 0.6 + Math.random() * 0.8,
  });
}
scene.add(flakeMesh);

// リサイズ対応
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  for (let i = 0; i < flakeCount; i++) {
    const f = flakeData[i];
    f.y -= f.speed * dt;
    if (f.y < 0.1) {
      f.y = 7.5;
    }
    dummy.position.set(
      f.x + Math.sin(elapsed * 0.7 + f.drift) * 0.25,
      f.y,
      f.z + Math.cos(elapsed * 0.5 + f.drift) * 0.15
    );
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    flakeMesh.setMatrixAt(i, dummy.matrix);
  }
  flakeMesh.instanceMatrix.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

animate();
