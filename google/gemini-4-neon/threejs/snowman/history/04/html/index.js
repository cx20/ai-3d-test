import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b1d);
scene.fog = new THREE.FogExp2(0x060b1d, 0.024);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);
camera.position.set(0.95, 2.75, 8.35);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(-0.08, 2.15, 0);
controls.minDistance = 3.2;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// Lighting
const hemiLight = new THREE.HemisphereLight(0x5b7fd4, 0x16223c, 0.85);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xc8deff, 1.35);
moonLight.position.set(5, 9, 6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 25;
moonLight.shadow.camera.left = -5;
moonLight.shadow.camera.right = 5;
moonLight.shadow.camera.top = 6;
moonLight.shadow.camera.bottom = -2;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);

const rimLight = new THREE.DirectionalLight(0x6d93e0, 0.6);
rimLight.position.set(-6, 5.5, -5.5);
scene.add(rimLight);

// Snowy ground & drifts
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xeef4ff,
  roughness: 0.88,
  metalness: 0.02,
});

const ground = new THREE.Mesh(new THREE.CircleGeometry(35, 64), snowMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const driftData = [
  [-4.5, -0.35, -3.5, 4.2, 0.7, 3.2],
  [5.2, -0.4, -4.2, 4.8, 0.85, 3.6],
  [0.2, -0.42, -6.5, 6.0, 0.9, 3.5],
  [-3.8, -0.45, 2.8, 2.6, 0.55, 2.2],
  [3.6, -0.45, 2.2, 2.4, 0.5, 2.0],
];
const driftGeo = new THREE.SphereGeometry(1, 24, 16);
for (const [x, y, z, sx, sy, sz] of driftData) {
  const drift = new THREE.Mesh(driftGeo, snowMat);
  drift.position.set(x, y, z);
  drift.scale.set(sx, sy, sz);
  drift.receiveShadow = true;
  scene.add(drift);
}

// Starry sky (3D stars without textures)
const starCount = 460;
const starGeo = new THREE.IcosahedronGeometry(1, 0);
const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
const dummy = new THREE.Object3D();
const starPalette = [
  new THREE.Color(0xffffff),
  new THREE.Color(0xcce0ff),
  new THREE.Color(0xfff1cc),
  new THREE.Color(0xa8c8ff),
];

for (let i = 0; i < starCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(0.08 + Math.random() * 0.92);
  const radius = 38 + Math.random() * 28;

  dummy.position.set(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  const s = 0.045 + Math.random() * 0.13;
  dummy.scale.setScalar(s);
  dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
  dummy.updateMatrix();
  stars.setMatrixAt(i, dummy.matrix);
  stars.setColorAt(i, starPalette[i % starPalette.length]);
}
stars.instanceMatrix.needsUpdate = true;
stars.instanceColor.needsUpdate = true;
scene.add(stars);

// Subtle glowing moon
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(1.35, 32, 24),
  new THREE.MeshBasicMaterial({ color: 0xf4f7ff })
);
moon.position.set(9.5, 13.5, -28);
scene.add(moon);

const moonHalo = new THREE.Mesh(
  new THREE.SphereGeometry(2.3, 24, 24),
  new THREE.MeshBasicMaterial({
    color: 0x8fb6ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
moonHalo.position.copy(moon.position);
scene.add(moonHalo);

// Snowman group
const snowman = new THREE.Group();
scene.add(snowman);

const snowmanBodyMat = new THREE.MeshStandardMaterial({
  color: 0xf5f8ff,
  roughness: 0.82,
  metalness: 0.02,
});

// Bottom, middle, head
const bottomBody = new THREE.Mesh(
  new THREE.SphereGeometry(1.05, 36, 28),
  snowmanBodyMat
);
bottomBody.scale.set(1, 0.92, 1);
bottomBody.position.set(0, 0.86, 0);
bottomBody.castShadow = true;
bottomBody.receiveShadow = true;
snowman.add(bottomBody);

const midBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.78, 36, 28),
  snowmanBodyMat
);
midBody.scale.set(1, 0.94, 1);
midBody.position.set(0, 2.15, 0);
midBody.castShadow = true;
midBody.receiveShadow = true;
snowman.add(midBody);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.56, 36, 28),
  snowmanBodyMat
);
head.position.set(0, 3.18, 0);
head.castShadow = true;
head.receiveShadow = true;
snowman.add(head);

// Coal buttons
const coalMat = new THREE.MeshStandardMaterial({
  color: 0x161920,
  roughness: 0.35,
  metalness: 0.1,
});
const buttonGeo = new THREE.SphereGeometry(0.065, 16, 12);
for (const [y, z] of [
  [2.38, 0.72],
  [2.1, 0.77],
  [1.82, 0.71],
]) {
  const btn = new THREE.Mesh(buttonGeo, coalMat);
  btn.position.set(0, y, z);
  btn.castShadow = true;
  snowman.add(btn);
}

// Black eyes
const eyeMat = new THREE.MeshStandardMaterial({
  color: 0x0d0f14,
  roughness: 0.18,
  metalness: 0.15,
});
const eyeGeo = new THREE.SphereGeometry(0.072, 20, 16);
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.position.set(side * 0.2, 3.3, 0.49);
  eye.castShadow = true;
  snowman.add(eye);
}

// Coal smile
const smileGeo = new THREE.SphereGeometry(0.036, 12, 10);
const smilePoints = [
  [-0.19, 3.04, 0.5],
  [-0.1, 2.99, 0.515],
  [0, 2.97, 0.522],
  [0.1, 2.99, 0.515],
  [0.19, 3.04, 0.5],
];
for (const [x, y, z] of smilePoints) {
  const pebble = new THREE.Mesh(smileGeo, coalMat);
  pebble.position.set(x, y, z);
  snowman.add(pebble);
}

// Carrot nose
const carrotMat = new THREE.MeshStandardMaterial({
  color: 0xf46c1c,
  roughness: 0.52,
  metalness: 0.02,
});
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.5, 20), carrotMat);
nose.rotation.x = Math.PI / 2 - 0.08;
nose.position.set(0, 3.17, 0.74);
nose.castShadow = true;
snowman.add(nose);

// Navy top hat
const hatGroup = new THREE.Group();
hatGroup.position.set(0.05, 3.63, -0.02);
hatGroup.rotation.set(-0.06, 0, -0.12);
snowman.add(hatGroup);

const navyHatMat = new THREE.MeshStandardMaterial({
  color: 0x16264d,
  roughness: 0.72,
  metalness: 0.08,
});
const hatBandMat = new THREE.MeshStandardMaterial({
  color: 0x243f7a,
  roughness: 0.38,
  metalness: 0.15,
});
const buckleMat = new THREE.MeshStandardMaterial({
  color: 0xd9ad4e,
  roughness: 0.3,
  metalness: 0.75,
});

const hatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.76, 0.78, 0.075, 40),
  navyHatMat
);
hatBrim.castShadow = true;
hatBrim.receiveShadow = true;
hatGroup.add(hatBrim);

const hatCrown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.47, 0.41, 0.78, 40),
  navyHatMat
);
hatCrown.position.y = 0.42;
hatCrown.castShadow = true;
hatCrown.receiveShadow = true;
hatGroup.add(hatCrown);

const hatBand = new THREE.Mesh(
  new THREE.CylinderGeometry(0.432, 0.422, 0.14, 40),
  hatBandMat
);
hatBand.position.y = 0.11;
hatGroup.add(hatBand);

const hatBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.04), buckleMat);
hatBuckle.position.set(0, 0.11, 0.42);
hatGroup.add(hatBuckle);

// Orange scarf
const scarfGroup = new THREE.Group();
snowman.add(scarfGroup);

const scarfMat = new THREE.MeshStandardMaterial({
  color: 0xe8641a,
  roughness: 0.85,
  metalness: 0.02,
});
const scarfStripeMat = new THREE.MeshStandardMaterial({
  color: 0xc2440d,
  roughness: 0.85,
  metalness: 0.02,
});

const scarfNeck = new THREE.Mesh(
  new THREE.TorusGeometry(0.51, 0.135, 18, 42),
  scarfMat
);
scarfNeck.rotation.x = Math.PI / 2;
scarfNeck.scale.set(1.06, 1.04, 0.95);
scarfNeck.position.set(0, 2.74, 0.02);
scarfNeck.castShadow = true;
scarfNeck.receiveShadow = true;
scarfGroup.add(scarfNeck);

const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), scarfMat);
scarfKnot.scale.set(1.1, 0.95, 0.9);
scarfKnot.position.set(0.34, 2.7, 0.44);
scarfKnot.castShadow = true;
scarfGroup.add(scarfKnot);

function addScarfTail(points, radius) {
  const curve = new THREE.CatmullRomCurve3(points);
  const tailGeo = new THREE.TubeGeometry(curve, 24, radius, 12, false);
  const tail = new THREE.Mesh(tailGeo, scarfMat);
  tail.castShadow = true;
  tail.receiveShadow = true;
  scarfGroup.add(tail);

  // Accent stripe near the end
  const stripePos = curve.getPoint(0.84);
  const stripeTangent = curve.getTangent(0.84);
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.06, 14),
    scarfStripeMat
  );
  stripe.position.copy(stripePos);
  stripe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stripeTangent);
  scarfGroup.add(stripe);

  // Fringe tassels
  const endPos = curve.getPoint(1);
  const endTangent = curve.getTangent(1);
  const tasselGeo = new THREE.CylinderGeometry(0.015, 0.012, 0.12, 8);
  for (let i = -1; i <= 1; i++) {
    const tassel = new THREE.Mesh(tasselGeo, scarfStripeMat);
    tassel.position.copy(endPos).addScaledVector(endTangent, 0.05);
    tassel.position.x += i * 0.036;
    tassel.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), endTangent);
    scarfGroup.add(tassel);
  }
}

addScarfTail(
  [
    new THREE.Vector3(0.34, 2.7, 0.44),
    new THREE.Vector3(0.49, 2.38, 0.68),
    new THREE.Vector3(0.55, 2.02, 0.75),
    new THREE.Vector3(0.6, 1.72, 0.71),
  ],
  0.082
);

addScarfTail(
  [
    new THREE.Vector3(0.28, 2.68, 0.46),
    new THREE.Vector3(0.31, 2.36, 0.73),
    new THREE.Vector3(0.29, 2.06, 0.78),
  ],
  0.072
);

// Branch arms
const branchMat = new THREE.MeshStandardMaterial({
  color: 0x4d3321,
  roughness: 0.92,
  metalness: 0.02,
});

function createBranchSegment(start, end, rStart, rEnd) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rEnd, rStart, length, 10),
    branchMat
  );
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

function buildBranchArm(side) {
  const arm = new THREE.Group();
  const p0 = new THREE.Vector3(side * 0.66, 2.25, 0.04);
  const p1 = new THREE.Vector3(side * 1.28, 2.48, 0.16);
  const p2 = new THREE.Vector3(side * 1.78, 2.86, 0.28);

  arm.add(createBranchSegment(p0, p1, 0.048, 0.036));
  arm.add(createBranchSegment(p1, p2, 0.036, 0.022));

  // Forked twigs
  const twig1End = new THREE.Vector3(side * 2.04, 3.12, 0.36);
  const twig2End = new THREE.Vector3(side * 2.06, 2.74, 0.38);
  const twig3Start = p1.clone().lerp(p2, 0.55);
  const twig3End = new THREE.Vector3(side * 1.66, 3.04, 0.12);

  arm.add(createBranchSegment(p2, twig1End, 0.02, 0.01));
  arm.add(createBranchSegment(p2, twig2End, 0.018, 0.009));
  arm.add(createBranchSegment(twig3Start, twig3End, 0.022, 0.01));

  return arm;
}

snowman.add(buildBranchArm(-1));
snowman.add(buildBranchArm(1));

// Warmly glowing lantern at the snowman's feet
const lantern = new THREE.Group();
lantern.position.set(-1.08, 0, 0.96);
lantern.rotation.y = 0.45;
scene.add(lantern);

const ironMat = new THREE.MeshStandardMaterial({
  color: 0x252830,
  roughness: 0.45,
  metalness: 0.72,
});

const lanternBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.21, 0.25, 0.09, 8),
  ironMat
);
lanternBase.position.y = 0.045;
lanternBase.castShadow = true;
lanternBase.receiveShadow = true;
lantern.add(lanternBase);

const lanternLowerTrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.2, 0.05, 8),
  ironMat
);
lanternLowerTrim.position.y = 0.11;
lantern.add(lanternLowerTrim);

const glassMat = new THREE.MeshStandardMaterial({
  color: 0xffd78a,
  emissive: 0xff9d2e,
  emissiveIntensity: 1.75,
  roughness: 0.2,
  metalness: 0.05,
  transparent: true,
  opacity: 0.8,
});
const lanternGlass = new THREE.Mesh(
  new THREE.CylinderGeometry(0.17, 0.145, 0.36, 8),
  glassMat
);
lanternGlass.position.y = 0.31;
lantern.add(lanternGlass);

const flameMat = new THREE.MeshStandardMaterial({
  color: 0xfff8d6,
  emissive: 0xffd25a,
  emissiveIntensity: 3.4,
  roughness: 0.1,
});
const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 12), flameMat);
flame.position.y = 0.3;
lantern.add(flame);

const flameBase = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), flameMat);
flameBase.position.y = 0.25;
lantern.add(flameBase);

// Four metal struts around glass
const strutGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.39, 8);
for (let i = 0; i < 4; i++) {
  const angle = (i * Math.PI) / 2 + Math.PI / 4;
  const strut = new THREE.Mesh(strutGeo, ironMat);
  strut.position.set(Math.cos(angle) * 0.17, 0.31, Math.sin(angle) * 0.17);
  strut.castShadow = true;
  lantern.add(strut);
}

const lanternRoofBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.2, 0.06, 8),
  ironMat
);
lanternRoofBase.position.y = 0.51;
lanternRoofBase.castShadow = true;
lantern.add(lanternRoofBase);

const lanternRoof = new THREE.Mesh(
  new THREE.ConeGeometry(0.23, 0.2, 8),
  ironMat
);
lanternRoof.position.y = 0.64;
lanternRoof.castShadow = true;
lantern.add(lanternRoof);

const lanternRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.075, 0.015, 10, 20),
  ironMat
);
lanternRing.position.y = 0.77;
lantern.add(lanternRing);

const lanternGlow = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 20, 16),
  new THREE.MeshBasicMaterial({
    color: 0xffa63d,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
lanternGlow.position.y = 0.32;
lantern.add(lanternGlow);

const lanternLight = new THREE.PointLight(0xff9c3b, 7.5, 13, 1.45);
lanternLight.position.set(0, 0.36, 0);
lanternLight.castShadow = true;
lanternLight.shadow.mapSize.set(512, 512);
lanternLight.shadow.bias = -0.001;
lantern.add(lanternLight);

// Gently falling snow (3D particles without textures)
const snowCount = 150;
const snowFlakeGeo = new THREE.IcosahedronGeometry(0.028, 0);
const snowFlakeMat = new THREE.MeshBasicMaterial({
  color: 0xeaf2ff,
  transparent: true,
  opacity: 0.75,
});
const snowFlakes = new THREE.InstancedMesh(snowFlakeGeo, snowFlakeMat, snowCount);
const flakeState = [];

for (let i = 0; i < snowCount; i++) {
  flakeState.push({
    x: (Math.random() - 0.5) * 14,
    y: Math.random() * 9,
    z: (Math.random() - 0.5) * 12,
    speed: 0.35 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
    scale: 0.6 + Math.random() * 0.8,
  });
}
scene.add(snowFlakes);

// Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
let lastTime = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const t = now * 0.001;
  const dt = Math.min(t - lastTime, 0.05);
  lastTime = t;

  // Warm lantern flicker
  const flicker =
    Math.sin(t * 7.5) * 0.35 +
    Math.sin(t * 13.2 + 1.2) * 0.2 +
    Math.cos(t * 4.1) * 0.25;
  lanternLight.intensity = 7.4 + flicker;
  glassMat.emissiveIntensity = 1.7 + flicker * 0.14;
  flame.scale.set(1, 1 + flicker * 0.08, 1);
  lanternGlow.scale.setScalar(1 + flicker * 0.04);

  // Subtle star sky rotation
  stars.rotation.y = t * 0.005;

  // Falling snow update
  for (let i = 0; i < snowCount; i++) {
    const f = flakeState[i];
    f.y -= f.speed * dt;
    if (f.y < 0.05) {
      f.y = 8.5 + Math.random() * 1.0;
    }
    const driftX = Math.sin(t * 0.9 + f.phase) * 0.22;
    const driftZ = Math.cos(t * 0.7 + f.phase) * 0.18;
    dummy.position.set(f.x + driftX, f.y, f.z + driftZ);
    dummy.scale.setScalar(f.scale);
    dummy.rotation.set(t + f.phase, t * 0.6, 0);
    dummy.updateMatrix();
    snowFlakes.setMatrixAt(i, dummy.matrix);
  }
  snowFlakes.instanceMatrix.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
