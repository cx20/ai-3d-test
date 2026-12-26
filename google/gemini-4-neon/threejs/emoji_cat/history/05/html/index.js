import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6efe5);

const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 2.6;
controls.maxDistance = 11.0;

// Lighting for rich yarn stitch shading
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd8c3a5, 1.05);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.55);
keyLight.position.set(3.2, 4.6, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
const shadowBound = 2.6;
keyLight.shadow.camera.left = -shadowBound;
keyLight.shadow.camera.right = shadowBound;
keyLight.shadow.camera.top = shadowBound;
keyLight.shadow.camera.bottom = -shadowBound;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffeedd, 0.55);
fillLight.position.set(-4.0, 1.2, 3.5);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xfff4d9, 0.65);
rimLight.position.set(0.0, 3.2, -4.5);
scene.add(rimLight);

// Palette matching the classic 🐱 emoji in warm amigurumi yarn tones
const COLORS = {
  yarnYellow: new THREE.Color(0xf7c53b),
  yarnYellowCore: new THREE.Color(0xd99f1e),
  yarnStripe: new THREE.Color(0x9a531d),
  yarnEarInner: new THREE.Color(0xf08ba0),
  yarnEarInnerCore: new THREE.Color(0xd86c84),
  eyeBlack: new THREE.Color(0x171414),
  eyeHighlight: new THREE.Color(0xffffff),
  nosePink: new THREE.Color(0xe66f87),
  mouthDark: new THREE.Color(0x3a2214),
  whiskerDark: new THREE.Color(0x3a2214),
};

const catGroup = new THREE.Group();
scene.add(catGroup);

// Head ellipsoid dimensions
const HEAD_RX = 1.18;
const HEAD_RY = 1.02;
const HEAD_RZ = 0.96;

// Helper: deterministic pseudo-random variation for organic yarn feel
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function jitterColor(baseColor, seed, amount = 0.035) {
  const c = baseColor.clone();
  const hShift = (hash(seed) - 0.5) * amount * 0.4;
  const sShift = (hash(seed + 13.7) - 0.5) * amount;
  const lShift = (hash(seed + 29.3) - 0.5) * amount * 1.4;
  c.offsetHSL(hShift, sShift, lShift);
  return c;
}

// Helper: point and outward normal on the front (+Z) head surface for given (x, y)
function getHeadFrontSurface(x, y, extraOffset = 0) {
  const nxTerm = (x / HEAD_RX) ** 2;
  const nyTerm = (y / HEAD_RY) ** 2;
  const zFactor = Math.sqrt(Math.max(0.0001, 1 - nxTerm - nyTerm));
  const z = HEAD_RZ * zFactor;

  const normal = new THREE.Vector3(
    x / (HEAD_RX * HEAD_RX),
    y / (HEAD_RY * HEAD_RY),
    z / (HEAD_RZ * HEAD_RZ)
  ).normalize();

  const point = new THREE.Vector3(x, y, z).addScaledVector(normal, extraOffset);
  return { point, normal };
}

// Shared yarn stitch material (matte, fuzzy feel via high roughness)
const yarnStitchMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.92,
  metalness: 0.0,
});

// Single yarn loop geometry for V-shaped single crochet stitches
const stitchGeo = new THREE.CapsuleGeometry(0.048, 0.072, 5, 10);

const UP = new THREE.Vector3(0, 1, 0);
const dummy = new THREE.Object3D();

// Build head core so no background peeks between stitches
const headCoreGeo = new THREE.SphereGeometry(1, 36, 28);
headCoreGeo.scale(HEAD_RX * 0.97, HEAD_RY * 0.97, HEAD_RZ * 0.97);
const headCoreMat = new THREE.MeshStandardMaterial({
  color: COLORS.yarnYellowCore,
  roughness: 0.96,
  metalness: 0.0,
});
const headCore = new THREE.Mesh(headCoreGeo, headCoreMat);
headCore.castShadow = true;
headCore.receiveShadow = true;
catGroup.add(headCore);

// Check if a head surface point belongs to the 3 forehead tabby stripes
function isForeheadStripe(p) {
  if (p.z < 0.12 || p.y < 0.34 || p.y > 0.92) return false;

  // Center stripe
  if (Math.abs(p.x) < 0.095 && p.y >= 0.36 && p.y <= 0.89) {
    return true;
  }

  // Left and right slightly angled stripes
  const sideCenterX = 0.27 + (p.y - 0.38) * 0.18;
  if (Math.abs(Math.abs(p.x) - sideCenterX) < 0.082 && p.y >= 0.40 && p.y <= 0.84) {
    return true;
  }

  return false;
}

// Generate crochet stitches arranged in concentric rounds across the entire head
function buildHeadStitches() {
  const rows = 24;
  const stitchWidth = 0.135;
  const transforms = [];
  const colors = [];
  let seed = 1;

  for (let r = 0; r < rows; r++) {
    const phi = ((r + 0.5) / rows) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const ringRadius = 0.5 * (HEAD_RX + HEAD_RZ) * sinPhi;
    const cols = Math.max(8, Math.round((2 * Math.PI * ringRadius) / stitchWidth));

    for (let c = 0; c < cols; c++) {
      const theta = ((c + (r % 2) * 0.5) / cols) * Math.PI * 2;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      const pos = new THREE.Vector3(
        HEAD_RX * sinPhi * sinTheta,
        HEAD_RY * cosPhi,
        HEAD_RZ * sinPhi * cosTheta
      );

      const normal = new THREE.Vector3(
        pos.x / (HEAD_RX * HEAD_RX),
        pos.y / (HEAD_RY * HEAD_RY),
        pos.z / (HEAD_RZ * HEAD_RZ)
      ).normalize();

      const tPhiRaw = new THREE.Vector3(
        HEAD_RX * cosPhi * sinTheta,
        -HEAD_RY * sinPhi,
        HEAD_RZ * cosPhi * cosTheta
      ).normalize();

      const tTheta = new THREE.Vector3().crossVectors(tPhiRaw, normal).normalize();
      const tPhi = new THREE.Vector3().crossVectors(normal, tTheta).normalize();

      const stripe = isForeheadStripe(pos);
      const baseColor = stripe ? COLORS.yarnStripe : COLORS.yarnYellow;
      const lift = stripe ? 0.022 : 0.012;
      const scaleBoost = stripe ? 1.07 : 1.0;

      // Each single crochet stitch has a V-pair of plump yarn legs
      for (const side of [-1, 1]) {
        const legPos = pos
          .clone()
          .addScaledVector(tTheta, side * 0.026)
          .addScaledVector(normal, lift);

        const legDir = tPhi
          .clone()
          .addScaledVector(tTheta, side * 0.44)
          .addScaledVector(normal, 0.14)
          .normalize();

        dummy.position.copy(legPos);
        dummy.quaternion.setFromUnitVectors(UP, legDir);
        const s = scaleBoost * (0.95 + hash(seed * 3.1) * 0.1);
        dummy.scale.set(s, s, s * 0.92);
        dummy.updateMatrix();

        transforms.push(dummy.matrix.clone());
        colors.push(jitterColor(baseColor, seed++));
      }
    }
  }

  // Magic-ring caps at the top and bottom poles
  for (const poleY of [HEAD_RY, -HEAD_RY]) {
    const ringCount = 8;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const dir = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      dummy.position.set(Math.cos(a) * 0.06, poleY + Math.sign(poleY) * 0.01, Math.sin(a) * 0.06);
      dummy.quaternion.setFromUnitVectors(UP, dir);
      dummy.scale.set(0.95, 0.95, 0.95);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
      colors.push(jitterColor(COLORS.yarnYellow, seed++));
    }
  }

  const instanced = new THREE.InstancedMesh(stitchGeo, yarnStitchMaterial, transforms.length);
  instanced.castShadow = true;
  instanced.receiveShadow = true;

  for (let i = 0; i < transforms.length; i++) {
    instanced.setMatrixAt(i, transforms[i]);
    instanced.setColorAt(i, colors[i]);
  }
  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  catGroup.add(instanced);
}

buildHeadStitches();

// Build a knitted triangular amigurumi ear with yellow outer stitches and pink inner triangle
function createAmigurumiEar(side) {
  const earGroup = new THREE.Group();
  const height = 0.86;
  const baseRx = 0.37;
  const baseRz = 0.21;

  // Inner solid core shaped like a soft rounded triangle cone
  const coreGeo = new THREE.CylinderGeometry(0.055, 0.94, height, 20, 10, false);
  coreGeo.translate(0, height * 0.5, 0);
  const posAttr = coreGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const taper = Math.pow(1 - t * 0.84, 0.82);
    posAttr.setXYZ(i, x * baseRx * taper, y, z * baseRz * taper);
  }
  coreGeo.computeVertexNormals();

  const coreMesh = new THREE.Mesh(coreGeo, headCoreMat);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  earGroup.add(coreMesh);

  // Pink inner backing so inner ear stitches have matching depth
  const innerCoreGeo = new THREE.CircleGeometry(1, 3);
  innerCoreGeo.rotateZ(Math.PI / 2);
  innerCoreGeo.scale(0.24, 0.34, 1);
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: COLORS.yarnEarInnerCore,
    roughness: 0.95,
    metalness: 0.0,
  });
  const innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  innerCore.position.set(0, height * 0.36, baseRz * 0.62);
  innerCore.rotation.x = -0.18;
  earGroup.add(innerCore);

  // Crochet stitches in rounds up the ear
  const rows = 10;
  const transforms = [];
  const colors = [];
  let seed = side > 0 ? 500 : 900;

  for (let r = 0; r < rows; r++) {
    const t = (r + 0.5) / rows;
    const y = t * height * 0.94;
    const taper = Math.pow(1 - t * 0.85, 0.84);
    const rx = baseRx * taper;
    const rz = baseRz * taper;
    const perimeter = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
    const cols = Math.max(6, Math.round(perimeter / 0.125));

    for (let c = 0; c < cols; c++) {
      const theta = ((c + (r % 2) * 0.5) / cols) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const pos = new THREE.Vector3(rx * sinT, y, rz * cosT);
      const normal = new THREE.Vector3(
        sinT / Math.max(rx, 0.04),
        0.26,
        cosT / Math.max(rz, 0.04)
      ).normalize();

      const tTheta = new THREE.Vector3(rx * cosT, 0, -rz * sinT).normalize();
      const tUp = new THREE.Vector3().crossVectors(normal, tTheta).normalize();

      const isInnerPink =
        cosT > 0.32 &&
        t > 0.08 &&
        t < 0.78 &&
        Math.abs(sinT) < 0.72 * (1 - (t - 0.08) * 0.55);

      const baseColor = isInnerPink ? COLORS.yarnEarInner : COLORS.yarnYellow;
      const lift = isInnerPink ? 0.014 : 0.018;

      for (const legSide of [-1, 1]) {
        const legPos = pos
          .clone()
          .addScaledVector(tTheta, legSide * 0.022)
          .addScaledVector(normal, lift);

        const legDir = tUp
          .clone()
          .addScaledVector(tTheta, legSide * 0.42)
          .addScaledVector(normal, 0.12)
          .normalize();

        dummy.position.copy(legPos);
        dummy.quaternion.setFromUnitVectors(UP, legDir);
        const s = 0.86 + hash(seed * 2.3) * 0.08;
        dummy.scale.set(s, s * 0.92, s * 0.88);
        dummy.updateMatrix();

        transforms.push(dummy.matrix.clone());
        colors.push(jitterColor(baseColor, seed++));
      }
    }
  }

  // Rounded tip stitches at the ear apex
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dir = new THREE.Vector3(-Math.sin(a), 0.25, Math.cos(a)).normalize();
    dummy.position.set(Math.cos(a) * 0.045, height * 0.96, Math.sin(a) * 0.032);
    dummy.quaternion.setFromUnitVectors(UP, dir);
    dummy.scale.set(0.86, 0.82, 0.86);
    dummy.updateMatrix();
    transforms.push(dummy.matrix.clone());
    colors.push(jitterColor(COLORS.yarnYellow, seed++));
  }

  const instanced = new THREE.InstancedMesh(stitchGeo, yarnStitchMaterial, transforms.length);
  instanced.castShadow = true;
  instanced.receiveShadow = true;
  for (let i = 0; i < transforms.length; i++) {
    instanced.setMatrixAt(i, transforms[i]);
    instanced.setColorAt(i, colors[i]);
  }
  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  earGroup.add(instanced);

  // Position ear cleanly onto the upper sides of the head
  earGroup.position.set(side * 0.64, 0.68, -0.02);
  earGroup.rotation.set(0.08, side * -0.14, -side * 0.44);
  return earGroup;
}

catGroup.add(createAmigurumiEar(-1));
catGroup.add(createAmigurumiEar(1));

// Safety eyes (glossy black plastic amigurumi eyes with cute catchlights)
function buildEyes() {
  const eyeGeo = new THREE.SphereGeometry(0.145, 24, 20);
  eyeGeo.scale(0.95, 1.08, 0.72);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: COLORS.eyeBlack,
    roughness: 0.14,
    metalness: 0.08,
  });

  const highlightGeo = new THREE.SphereGeometry(0.034, 14, 12);
  const highlightMat = new THREE.MeshStandardMaterial({
    color: COLORS.eyeHighlight,
    roughness: 0.1,
    metalness: 0.0,
    emissive: 0xffffff,
    emissiveIntensity: 0.2,
  });

  for (const side of [-1, 1]) {
    const { point, normal } = getHeadFrontSurface(side * 0.43, 0.09, 0.068);
    const eyeGroup = new THREE.Group();
    eyeGroup.position.copy(point);
    eyeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

    const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
    eyeMesh.castShadow = true;
    eyeGroup.add(eyeMesh);

    const highlight = new THREE.Mesh(highlightGeo, highlightMat);
    highlight.position.set(0.042, 0.052, 0.088);
    eyeGroup.add(highlight);

    catGroup.add(eyeGroup);
  }
}

buildEyes();

// Small rounded inverted-triangle pink nose seated proudly on the surface
function buildNose() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.085, 0.048);
  shape.quadraticCurveTo(0, 0.072, 0.085, 0.048);
  shape.quadraticCurveTo(0.105, 0.025, 0.022, -0.055);
  shape.quadraticCurveTo(0, -0.072, -0.022, -0.055);
  shape.quadraticCurveTo(-0.105, 0.025, -0.085, 0.048);

  const noseGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 6,
    curveSegments: 16,
  });
  noseGeo.center();

  const noseMat = new THREE.MeshStandardMaterial({
    color: COLORS.nosePink,
    roughness: 0.72,
    metalness: 0.0,
  });

  const { point, normal } = getHeadFrontSurface(0, -0.11, 0.085);
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.copy(point);
  nose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  nose.castShadow = true;
  catGroup.add(nose);
}

buildNose();

// Helper to build a yarn-like tube with rounded end caps
function createYarnTube(points, radius, color) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.0,
  });

  const tube = new THREE.Mesh(tubeGeo, mat);
  tube.castShadow = true;
  group.add(tube);

  const capGeo = new THREE.SphereGeometry(radius, 12, 10);
  const startCap = new THREE.Mesh(capGeo, mat);
  startCap.position.copy(points[0]);
  group.add(startCap);

  const endCap = new THREE.Mesh(capGeo, mat);
  endCap.position.copy(points[points.length - 1]);
  group.add(endCap);

  return group;
}

// Embroidered ω-shaped mouth hugging the curved face surface
function buildMouth() {
  const offset = 0.082;
  const radius = 0.03;

  // Short vertical yarn stitch beneath the nose
  const stemPts = [
    getHeadFrontSurface(0, -0.16, offset).point,
    getHeadFrontSurface(0, -0.22, offset).point,
    getHeadFrontSurface(0, -0.27, offset).point,
  ];
  catGroup.add(createYarnTube(stemPts, radius, COLORS.mouthDark));

  // Left and right curved halves forming ω
  for (const side of [-1, 1]) {
    const raw2D = [
      [0, -0.265],
      [side * 0.045, -0.33],
      [side * 0.13, -0.365],
      [side * 0.22, -0.335],
      [side * 0.275, -0.265],
    ];
    const pts3D = raw2D.map(([x, y]) => getHeadFrontSurface(x, y, offset).point);
    catGroup.add(createYarnTube(pts3D, radius, COLORS.mouthDark));
  }
}

buildMouth();

// Three yarn whiskers on each cheek extending clearly outward without clipping the face
function buildWhiskers() {
  const whiskerConfigs = [
    { startY: -0.05, endY: 0.08, endX: 1.72, zBend: 0.12 },
    { startY: -0.17, endY: -0.17, endX: 1.80, zBend: 0.10 },
    { startY: -0.29, endY: -0.40, endX: 1.68, zBend: 0.08 },
  ];

  for (const side of [-1, 1]) {
    for (const cfg of whiskerConfigs) {
      const startX = side * 0.78;
      const { point: root, normal } = getHeadFrontSurface(startX, cfg.startY, 0.072);

      const mid = new THREE.Vector3(
        side * ((0.78 + cfg.endX) * 0.52),
        (cfg.startY + cfg.endY) * 0.5 + 0.015,
        root.z + cfg.zBend * 0.45
      ).addScaledVector(normal, 0.04);

      const tip = new THREE.Vector3(
        side * cfg.endX,
        cfg.endY,
        root.z - 0.12 + cfg.zBend
      );

      catGroup.add(createYarnTube([root, mid, tip], 0.025, COLORS.whiskerDark));
    }
  }
}

buildWhiskers();

// Center and frame the entire cat (ear tips to whisker tips) prominently from the front
const targetCenter = new THREE.Vector3(0, 0.18, 0);
controls.target.copy(targetCenter);

function updateCameraFraming(resetPosition = false) {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();

  if (resetPosition) {
    // Bounding extents: width ~3.68 (whiskers), height ~2.66 (chin to ear tips)
    const halfWidth = 1.98;
    const halfHeight = 1.48;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const distV = halfHeight / Math.tan(vFov * 0.5);
    const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * aspect);
    const distH = halfWidth / Math.tan(hFov * 0.5);
    const dist = Math.max(distV, distH) + 0.9;

    camera.position.set(0, targetCenter.y + 0.05, dist);
    controls.update();
  }
}

updateCameraFraming(true);

window.addEventListener('resize', () => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraFraming(false);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
