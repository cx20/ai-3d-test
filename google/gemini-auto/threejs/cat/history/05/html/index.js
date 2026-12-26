import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Renderer & Scene Setup ---
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4eee6);
scene.fog = new THREE.FogExp2(0xf4eee6, 0.045);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(1.35, 1.55, 3.15);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.05, 0.72, 0.15);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 1.5;
controls.maxDistance = 8.0;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// --- Procedural Textures (No external images) ---
function createFurTexture(type = 'white') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  if (type === 'black') {
    ctx.fillStyle = '#1e2024';
  } else if (type === 'pink') {
    ctx.fillStyle = '#f2a6b3';
  } else {
    ctx.fillStyle = '#f7f5f0';
  }
  ctx.fillRect(0, 0, 512, 512);

  // Fine hair strokes
  const count = type === 'pink' ? 1500 : 12000;
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 6 + Math.random() * 14;
    const angle = (Math.random() - 0.5) * 0.35 + Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);

    if (type === 'black') {
      const shade = 22 + Math.floor(Math.random() * 24);
      ctx.strokeStyle = `rgba(${shade}, ${shade + 2}, ${shade + 6}, 0.55)`;
    } else if (type === 'pink') {
      ctx.strokeStyle = `rgba(225, 135, 150, 0.35)`;
    } else {
      const shade = 232 + Math.floor(Math.random() * 23);
      ctx.strokeStyle = `rgba(${shade}, ${shade - 3}, ${shade - 8}, 0.6)`;
    }
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFurBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 6 + Math.random() * 12;
    const angle = (Math.random() - 0.5) * 0.3 + Math.PI * 0.5;
    const v = Math.floor(Math.random() * 255);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createCardboardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c59b6d';
  ctx.fillRect(0, 0, 512, 512);

  // Corrugation lines & paper fibers
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(155, 112, 68, 0.14)' : 'rgba(225, 190, 145, 0.12)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90,60,30,0.12)' : 'rgba(245,220,185,0.15)';
    ctx.fillRect(x, y, 2 + Math.random() * 6, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e5d3bc';
  ctx.fillRect(0, 0, 1024, 1024);

  const planks = 8;
  const plankH = 1024 / planks;
  for (let p = 0; p < planks; p++) {
    const tone = 215 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${tone}, ${tone - 18}, ${tone - 42})`;
    ctx.fillRect(0, p * plankH, 1024, plankH - 2);

    // Subtle wood grain
    for (let g = 0; g < 45; g++) {
      const gy = p * plankH + Math.random() * plankH;
      ctx.strokeStyle = `rgba(155, 120, 85, ${0.06 + Math.random() * 0.08})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(340, gy + (Math.random() - 0.5) * 8, 680, gy + (Math.random() - 0.5) * 8, 1024, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(130, 98, 68, 0.25)';
    ctx.fillRect(0, (p + 1) * plankH - 2, 1024, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEyeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256, cy = 256;

  // Base amber/gold-green iris
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 240);
  grad.addColorStop(0, '#c8d43b');
  grad.addColorStop(0.55, '#e8a825');
  grad.addColorStop(0.88, '#b86814');
  grad.addColorStop(1, '#3b240c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Iris fibers
  for (let i = 0; i < 420; i++) {
    const a = (i / 420) * Math.PI * 2;
    const r1 = 55 + Math.random() * 25;
    const r2 = 210 + Math.random() * 35;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 235, 130, 0.22)' : 'rgba(95, 45, 5, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a + 0.03) * r2, cy + Math.sin(a + 0.03) * r2);
    ctx.stroke();
  }

  // Vertical almond pupil
  ctx.fillStyle = '#090a0d';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 46, 138, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
  grad.addColorStop(0, 'rgba(35, 22, 12, 0.52)');
  grad.addColorStop(0.55, 'rgba(35, 22, 12, 0.24)');
  grad.addColorStop(1, 'rgba(35, 22, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

const furBump = createFurBumpTexture();
const whiteFurMat = new THREE.MeshStandardMaterial({
  map: createFurTexture('white'),
  bumpMap: furBump,
  bumpScale: 0.012,
  roughness: 0.86,
  metalness: 0.02
});

const blackFurMat = new THREE.MeshStandardMaterial({
  map: createFurTexture('black'),
  bumpMap: furBump,
  bumpScale: 0.012,
  roughness: 0.82,
  metalness: 0.04
});

const pinkSkinMat = new THREE.MeshStandardMaterial({
  map: createFurTexture('pink'),
  roughness: 0.65,
  metalness: 0.02
});

// --- Lighting & Grounding Shadows ---
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd8c3a8, 1.15);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.1);
keyLight.position.set(2.8, 4.6, 3.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 14;
const d = 2.6;
keyLight.shadow.camera.left = -d;
keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d;
keyLight.shadow.camera.bottom = -d;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.018;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xdce8ff, 0.85);
rimLight.position.set(-3.0, 2.8, -2.5);
scene.add(rimLight);

const fillLight = new THREE.PointLight(0xffebd6, 0.6, 8);
fillLight.position.set(-1.4, 1.2, 2.2);
scene.add(fillLight);

// Floor
const floorGeo = new THREE.CircleGeometry(14, 64);
const floorMat = new THREE.MeshStandardMaterial({
  map: createWoodFloorTexture(),
  roughness: 0.78,
  metalness: 0.02
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Soft Ambient Occlusion Contact Shadows on Floor
const contactShadowTex = createContactShadowTexture();
const boxShadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(2.15, 2.05),
  new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
);
boxShadowPlane.rotation.x = -Math.PI / 2;
boxShadowPlane.position.set(-0.08, 0.002, -0.05);
scene.add(boxShadowPlane);

const yarnShadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(0.68, 0.68),
  new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
);
yarnShadowPlane.rotation.x = -Math.PI / 2;
yarnShadowPlane.position.set(0.86, 0.003, 0.66);
scene.add(yarnShadowPlane);

// --- Cardboard Box ---
const boxGroup = new THREE.Group();
boxGroup.position.set(-0.08, 0, -0.06);
boxGroup.rotation.y = 0.14;
scene.add(boxGroup);

const cardboardTex = createCardboardTexture();
const cardboardMat = new THREE.MeshStandardMaterial({
  map: cardboardTex,
  bumpMap: cardboardTex,
  bumpScale: 0.008,
  roughness: 0.88,
  metalness: 0.01
});

const cardboardInnerMat = new THREE.MeshStandardMaterial({
  color: 0x8a653e,
  map: cardboardTex,
  roughness: 0.94
});

const tapeMat = new THREE.MeshStandardMaterial({
  color: 0xd8be94,
  roughness: 0.45,
  metalness: 0.02,
  transparent: true,
  opacity: 0.88
});

const bw = 1.24, bh = 0.72, bd = 1.14, thick = 0.024;

function createBoxPanel(w, h, depth, mat = cardboardMat) {
  const geo = new THREE.BoxGeometry(w, h, depth);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Bottom & Dark Interior Base
const boxBottom = createBoxPanel(bw, thick, bd);
boxBottom.position.y = thick / 2;
boxGroup.add(boxBottom);

const innerDark = new THREE.Mesh(
  new THREE.PlaneGeometry(bw - thick * 2, bd - thick * 2),
  new THREE.MeshStandardMaterial({ color: 0x2e2115, roughness: 1 })
);
innerDark.rotation.x = -Math.PI / 2;
innerDark.position.y = thick + 0.002;
boxGroup.add(innerDark);

// 4 Walls
const frontWall = createBoxPanel(bw, bh, thick);
frontWall.position.set(0, bh / 2, bd / 2 - thick / 2);
boxGroup.add(frontWall);

const backWall = createBoxPanel(bw, bh, thick);
backWall.position.set(0, bh / 2, -bd / 2 + thick / 2);
boxGroup.add(backWall);

const leftWall = createBoxPanel(thick, bh, bd - thick * 2);
leftWall.position.set(-bw / 2 + thick / 2, bh / 2, 0);
boxGroup.add(leftWall);

const rightWall = createBoxPanel(thick, bh, bd - thick * 2);
rightWall.position.set(bw / 2 - thick / 2, bh / 2, 0);
boxGroup.add(rightWall);

// Packing tape on front seam
const frontTape = new THREE.Mesh(new THREE.BoxGeometry(0.11, bh * 0.86, 0.004), tapeMat);
frontTape.position.set(0, bh * 0.44, bd / 2 + 0.002);
boxGroup.add(frontTape);

// Box Flaps (Open outward naturally)
const flapDepth = 0.42;

// Front Flap (angled down slightly, paws rest near it)
const frontFlapPivot = new THREE.Group();
frontFlapPivot.position.set(0, bh, bd / 2);
frontFlapPivot.rotation.x = Math.PI * 0.72;
const frontFlap = createBoxPanel(bw - 0.01, thick, flapDepth);
frontFlap.position.set(0, 0, flapDepth / 2);
frontFlapPivot.add(frontFlap);
boxGroup.add(frontFlapPivot);

// Back Flap (standing open backward)
const backFlapPivot = new THREE.Group();
backFlapPivot.position.set(0, bh, -bd / 2);
backFlapPivot.rotation.x = -Math.PI * 0.24;
const backFlap = createBoxPanel(bw - 0.01, thick, flapDepth);
backFlap.position.set(0, 0, -flapDepth / 2);
backFlapPivot.add(backFlap);
boxGroup.add(backFlapPivot);

// Left Flap
const leftFlapPivot = new THREE.Group();
leftFlapPivot.position.set(-bw / 2, bh, 0);
leftFlapPivot.rotation.z = Math.PI * 0.68;
const leftFlap = createBoxPanel(flapDepth, thick, bd - 0.02);
leftFlap.position.set(-flapDepth / 2, 0, 0);
leftFlapPivot.add(leftFlap);
boxGroup.add(leftFlapPivot);

// Right Flap
const rightFlapPivot = new THREE.Group();
rightFlapPivot.position.set(bw / 2, bh, 0);
rightFlapPivot.rotation.z = -Math.PI * 0.64;
const rightFlap = createBoxPanel(flapDepth, thick, bd - 0.02);
rightFlap.position.set(flapDepth / 2, 0, 0);
rightFlapPivot.add(rightFlap);
boxGroup.add(rightFlapPivot);

// --- Hachiware (Tuxedo / Bi-color) Cat ---
const catRoot = new THREE.Group();
catRoot.position.set(-0.02, 0, 0.08);
scene.add(catRoot);

// Torso inside the box (partially visible from high angles)
const torsoGeo = new THREE.SphereGeometry(0.42, 32, 28);
torsoGeo.scale(0.95, 1.25, 1.15);
const torso = new THREE.Mesh(torsoGeo, blackFurMat);
torso.position.set(0, 0.48, -0.06);
torso.castShadow = true;
torso.receiveShadow = true;
catRoot.add(torso);

// White chest bib
const chestGeo = new THREE.SphereGeometry(0.32, 28, 24);
chestGeo.scale(0.88, 1.15, 0.85);
const chest = new THREE.Mesh(chestGeo, whiteFurMat);
chest.position.set(0, 0.54, 0.16);
chest.castShadow = true;
catRoot.add(chest);

// Neck pivot for natural head tilt & breathing
const headPivot = new THREE.Group();
headPivot.position.set(0, 0.94, 0.22);
catRoot.add(headPivot);

// Sculpted Cat Head with Hachiware (Eight-shaped split black/white pattern)
// Base White Head
const headGeo = new THREE.SphereGeometry(0.34, 48, 40);
const posAttr = headGeo.attributes.position;
const v = new THREE.Vector3();
for (let i = 0; i < posAttr.count; i++) {
  v.fromBufferAttribute(posAttr, i);
  // Widen cheeks, flatten top slightly, taper chin
  const cheekFactor = Math.exp(-Math.pow((v.y + 0.06) / 0.16, 2)) * (v.z > -0.05 ? 1 : 0.4);
  v.x *= 1.14 + cheekFactor * 0.13;
  v.y *= 0.94;
  if (v.y < -0.15) {
    v.x *= 0.82;
    v.z *= 0.88;
  }
  if (v.z > 0.18 && v.y < 0.02) {
    v.z += 0.045; // Muzzle projection
  }
  posAttr.setXYZ(i, v.x, v.y, v.z);
}
headGeo.computeVertexNormals();

const headWhiteMesh = new THREE.Mesh(headGeo, whiteFurMat);
headWhiteMesh.castShadow = true;
headWhiteMesh.receiveShadow = true;
headPivot.add(headWhiteMesh);

// Hachiware Black Hood / Cap (custom sculpted shell leaving inverted-V '八' on forehead & white muzzle/cheeks)
const capGeo = new THREE.SphereGeometry(0.346, 56, 48);
const capPos = capGeo.attributes.position;
for (let i = 0; i < capPos.count; i++) {
  v.fromBufferAttribute(capPos, i);
  const cheekFactor = Math.exp(-Math.pow((v.y + 0.06) / 0.16, 2)) * (v.z > -0.05 ? 1 : 0.4);
  v.x *= 1.14 + cheekFactor * 0.13;
  v.y *= 0.94;
  if (v.y < -0.15) {
    v.x *= 0.82;
    v.z *= 0.88;
  }
  if (v.z > 0.18 && v.y < 0.02) {
    v.z += 0.045;
  }

  // Inverted V (八) cutout logic on front face
  const absX = Math.abs(v.x);
  // Boundary line: starts near top-center (y ~ 0.19, x = 0) and sweeps down-outward past outer eyes toward lower cheeks
  const hachiBoundaryY = 0.185 - absX * 1.12;
  const isFront = v.z > 0.02;

  if (isFront && v.y < hachiBoundaryY) {
    // Tuck inside white base head so white fur shows cleanly
    v.multiplyScalar(0.95);
  } else {
    // Slight fur thickness offset
    v.multiplyScalar(1.008);
  }
  capPos.setXYZ(i, v.x, v.y, v.z);
}
capGeo.computeVertexNormals();

const headBlackCap = new THREE.Mesh(capGeo, blackFurMat);
headBlackCap.castShadow = true;
headBlackCap.receiveShadow = true;
headPivot.add(headBlackCap);

// Soft Cheek Puffs (Whisker Pads)
const padGeo = new THREE.SphereGeometry(0.082, 24, 20);
padGeo.scale(1.15, 0.85, 0.95);

const leftPad = new THREE.Mesh(padGeo, whiteFurMat);
leftPad.position.set(-0.056, -0.088, 0.325);
leftPad.rotation.y = -0.22;
headPivot.add(leftPad);

const rightPad = new THREE.Mesh(padGeo, whiteFurMat);
rightPad.position.set(0.056, -0.088, 0.325);
rightPad.rotation.y = 0.22;
headPivot.add(rightPad);

// Chin
const chinGeo = new THREE.SphereGeometry(0.068, 20, 16);
chinGeo.scale(1.1, 0.72, 0.95);
const chin = new THREE.Mesh(chinGeo, whiteFurMat);
chin.position.set(0, -0.145, 0.285);
headPivot.add(chin);

// Cute Pink Nose
const noseGeo = new THREE.ConeGeometry(0.032, 0.028, 16);
noseGeo.rotateX(Math.PI * 0.62);
noseGeo.scale(1.25, 0.85, 0.85);
const noseMat = new THREE.MeshStandardMaterial({
  color: 0xf498a8,
  roughness: 0.38,
  metalness: 0.05
});
const nose = new THREE.Mesh(noseGeo, noseMat);
nose.position.set(0, -0.052, 0.382);
headPivot.add(nose);

// Mouth line (subtle dark 'ω' curve)
const mouthMat = new THREE.MeshBasicMaterial({ color: 0x3a282c });
[-1, 1].forEach((side) => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.072, 0.378),
    new THREE.Vector3(side * 0.024, -0.098, 0.376),
    new THREE.Vector3(side * 0.055, -0.092, 0.362)
  ]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0032, 6, false), mouthMat);
  headPivot.add(tube);
});

// Expressive Eyes with Glossy Cornea & Eyelids
const eyeTex = createEyeTexture();
const eyeMat = new THREE.MeshStandardMaterial({
  map: eyeTex,
  roughness: 0.18,
  metalness: 0.05
});
const corneaMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.26,
  roughness: 0.04,
  metalness: 0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03
});
const rimEyeMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.5 });

const eyelids = [];

[-1, 1].forEach((side) => {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(side * 0.138, 0.018, 0.292);
  eyeGroup.rotation.y = side * 0.24;
  eyeGroup.rotation.x = -0.06;
  headPivot.add(eyeGroup);

  // Eyeball
  const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.068, 28, 24), eyeMat);
  eyeball.rotation.y = -Math.PI / 2;
  eyeball.scale.set(0.95, 1.0, 1.04);
  eyeGroup.add(eyeball);

  // Glossy cornea dome + catchlight
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0705, 24, 20), corneaMat);
  eyeGroup.add(cornea);

  const catchlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  catchlight.position.set(side * 0.018, 0.024, 0.066);
  eyeGroup.add(catchlight);

  // Eyeliner rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.067, 0.006, 10, 28), rimEyeMat);
  rim.scale.set(1.06, 0.96, 1);
  rim.position.z = 0.008;
  eyeGroup.add(rim);

  // Animated Upper Eyelid for Blinking
  const lidGeo = new THREE.SphereGeometry(0.0725, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const lid = new THREE.Mesh(lidGeo, blackFurMat);
  lid.rotation.x = -Math.PI * 0.46; // Open position
  eyeGroup.add(lid);
  eyelids.push(lid);
});

// Triangular Sculpted Cat Ears
const earGroups = [];
[-1, 1].forEach((side) => {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.215, 0.255, 0.02);
  earGroup.rotation.z = -side * 0.34;
  earGroup.rotation.x = 0.14;
  earGroup.rotation.y = side * 0.18;
  headPivot.add(earGroup);

  // Outer black fur ear
  const outerEarGeo = new THREE.ConeGeometry(0.135, 0.28, 24, 8);
  const ePos = outerEarGeo.attributes.position;
  for (let i = 0; i < ePos.count; i++) {
    v.fromBufferAttribute(ePos, i);
    v.z *= 0.52; // Flatten front-to-back
    if (v.z > 0) v.z *= 0.65;
    ePos.setXYZ(i, v.x, v.y, v.z);
  }
  outerEarGeo.computeVertexNormals();
  const outerEar = new THREE.Mesh(outerEarGeo, blackFurMat);
  outerEar.position.y = 0.11;
  outerEar.castShadow = true;
  earGroup.add(outerEar);

  // Inner pink ear
  const innerEarGeo = new THREE.ConeGeometry(0.092, 0.21, 20, 4);
  innerEarGeo.scale(1.0, 1.0, 0.45);
  const innerEar = new THREE.Mesh(innerEarGeo, pinkSkinMat);
  innerEar.position.set(0, 0.095, 0.026);
  earGroup.add(innerEar);

  // Ear tuft hairs
  for (let t = 0; t < 5; t++) {
    const tuftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3((t - 2) * 0.022, 0.02, 0.03),
      new THREE.Vector3((t - 2) * 0.028, 0.06, 0.045),
      new THREE.Vector3((t - 2) * 0.034, 0.095, 0.05)
    ]);
    const tuft = new THREE.Mesh(
      new THREE.TubeGeometry(tuftCurve, 6, 0.0025, 4, false),
      whiteFurMat
    );
    earGroup.add(tuft);
  }

  earGroups.push({ group: earGroup, baseZ: -side * 0.34, side });
});

// Whiskers & Eyebrow Whiskers
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.3,
  emissive: 0x222222
});

[-1, 1].forEach((side) => {
  // 4 cheek whiskers per side
  for (let w = 0; w < 4; w++) {
    const yOff = -0.072 - w * 0.014;
    const zOff = 0.335 - w * 0.008;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.075, yOff, zOff),
      new THREE.Vector3(side * 0.22, yOff - 0.005 + (w - 1.5) * 0.012, zOff + 0.02),
      new THREE.Vector3(side * 0.39, yOff - 0.035 + (w - 1.5) * 0.024, zOff - 0.02)
    ]);
    const whisker = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.0022 - w * 0.0001, 5, false),
      whiskerMat
    );
    headPivot.add(whisker);
  }

  // 2 brow whiskers per side
  for (let b = 0; b < 2; b++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (0.11 + b * 0.025), 0.11, 0.28),
      new THREE.Vector3(side * (0.15 + b * 0.03), 0.18, 0.29),
      new THREE.Vector3(side * (0.19 + b * 0.035), 0.24, 0.26)
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0018, 4, false), whiskerMat);
    headPivot.add(brow);
  }
});

// White Front Paws Resting Over the Front Edge of the Cardboard Box
function createCatPaw(side) {
  const pawPivot = new THREE.Group();
  // Positioned right on top of the front cardboard rim (y = 0.72, z ~ 0.50)
  pawPivot.position.set(side * 0.21, 0.73, 0.44);
  pawPivot.rotation.y = -side * 0.12;

  // Forearm arching out from inside the box
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.14, -0.22),
    new THREE.Vector3(0, 0.03, -0.05),
    new THREE.Vector3(0, -0.01, 0.12)
  ]);
  const armGeo = new THREE.TubeGeometry(armCurve, 20, 0.088, 16, false);
  const armMesh = new THREE.Mesh(armGeo, whiteFurMat);
  armMesh.castShadow = true;
  armMesh.receiveShadow = true;
  pawPivot.add(armMesh);

  // Main Paw Mitt
  const pawBaseGeo = new THREE.SphereGeometry(0.095, 24, 20);
  pawBaseGeo.scale(1.08, 0.68, 1.25);
  const pawBase = new THREE.Mesh(pawBaseGeo, whiteFurMat);
  pawBase.position.set(0, -0.015, 0.155);
  pawBase.castShadow = true;
  pawBase.receiveShadow = true;
  pawPivot.add(pawBase);

  // 4 Fluffy Toes
  const toeOffsets = [-0.054, -0.019, 0.019, 0.054];
  const toeZ = [0.225, 0.245, 0.245, 0.225];
  toeOffsets.forEach((tx, idx) => {
    const toeGeo = new THREE.SphereGeometry(0.034, 16, 14);
    toeGeo.scale(0.85, 0.78, 1.25);
    const toe = new THREE.Mesh(toeGeo, whiteFurMat);
    toe.position.set(tx, -0.024, toeZ[idx]);
    toe.castShadow = true;
    pawPivot.add(toe);
  });

  return pawPivot;
}

const leftPaw = createCatPaw(-1);
const rightPaw = createCatPaw(1);
catRoot.add(leftPaw);
catRoot.add(rightPaw);

// --- Red Yarn Ball Beside the Box ---
const yarnGroup = new THREE.Group();
yarnGroup.position.set(0.86, 0.19, 0.66);
scene.add(yarnGroup);

const yarnCoreMat = new THREE.MeshStandardMaterial({
  color: 0xb81d24,
  roughness: 0.92,
  metalness: 0.01
});
const yarnCore = new THREE.Mesh(new THREE.SphereGeometry(0.178, 28, 24), yarnCoreMat);
yarnCore.castShadow = true;
yarnCore.receiveShadow = true;
yarnGroup.add(yarnCore);

// Wound Yarn Strands Wrapping in Multiple Great Circles
const strandColors = [0xd62828, 0xc1121f, 0xe63946, 0xa4161a];
const strandMaterials = strandColors.map(
  (col) =>
    new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.85,
      metalness: 0.02
    })
);

const numWraps = 46;
for (let i = 0; i < numWraps; i++) {
  const radius = 0.178 + (i / numWraps) * 0.016;
  const pts = [];
  const segs = 48;
  const tiltX = (i * 0.73) % Math.PI;
  const tiltY = (i * 1.19) % (Math.PI * 2);
  const tiltZ = (i * 0.47) % Math.PI;
  const euler = new THREE.Euler(tiltX, tiltY, tiltZ);

  for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    p.applyEuler(euler);
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.0085, 6, true);
  const strand = new THREE.Mesh(tubeGeo, strandMaterials[i % strandMaterials.length]);
  strand.castShadow = true;
  strand.receiveShadow = true;
  yarnGroup.add(strand);
}

// Trailing Loose Red Yarn Thread on the Floor
const looseThreadCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.82, 0.03, 0.76),
  new THREE.Vector3(0.68, 0.008, 0.88),
  new THREE.Vector3(0.45, 0.007, 0.84),
  new THREE.Vector3(0.24, 0.007, 0.94),
  new THREE.Vector3(0.05, 0.007, 0.86),
  new THREE.Vector3(-0.14, 0.007, 0.96)
]);
const looseThread = new THREE.Mesh(
  new THREE.TubeGeometry(looseThreadCurve, 44, 0.0065, 6, false),
  strandMaterials[0]
);
looseThread.castShadow = true;
looseThread.receiveShadow = true;
scene.add(looseThread);

// --- Resize Handling ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Natural Pose-Matched Animation Loop ---
const clock = new THREE.Clock();
let nextBlinkTime = 2.2;
let blinkProgress = 0;
let isBlinking = false;

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // 1. Gentle breathing motion (torso & subtle paw rise)
  const breath = Math.sin(t * 2.1);
  torso.scale.set(0.95 + breath * 0.015, 1.25 + breath * 0.018, 1.15 + breath * 0.015);
  leftPaw.position.y = 0.73 + breath * 0.003;
  rightPaw.position.y = 0.73 + breath * 0.003;

  // 2. Curious head tilt & slight tracking toward the red yarn ball
  const lookCycle = Math.sin(t * 0.75);
  const microNod = Math.sin(t * 1.9) * 0.025;
  headPivot.position.y = 0.94 + breath * 0.008;
  headPivot.rotation.y = 0.14 + lookCycle * 0.14; // Looks gently between viewer and yarn ball
  headPivot.rotation.x = 0.12 + Math.max(0, lookCycle) * 0.08 + microNod;
  headPivot.rotation.z = -0.06 - lookCycle * 0.075; // Cute curious head tilt

  // 3. Occasional ear twitches
  earGroups.forEach((ear, idx) => {
    const twitchTrigger = Math.sin(t * 3.1 + idx * 4.2);
    const twitch = twitchTrigger > 0.96 ? Math.sin(t * 45) * 0.09 : 0;
    ear.group.rotation.z = ear.baseZ + twitch + Math.sin(t * 1.4 + idx) * 0.02;
  });

  // 4. Natural eye blinking
  if (!isBlinking && t >= nextBlinkTime) {
    isBlinking = true;
    blinkProgress = 0;
  }
  if (isBlinking) {
    blinkProgress += 0.11;
    const closeAmount = Math.sin(Math.min(blinkProgress, Math.PI));
    eyelids.forEach((lid) => {
      lid.rotation.x = -Math.PI * 0.46 + closeAmount * (Math.PI * 0.44);
    });
    if (blinkProgress >= Math.PI) {
      isBlinking = false;
      nextBlinkTime = t + 2.6 + Math.random() * 3.4;
    }
  }

  // 5. Subtle playful nudge on the yarn ball & paw knead
  const yarnSway = Math.sin(t * 1.6) * 0.025;
  yarnGroup.rotation.z = yarnSway;
  yarnGroup.rotation.x = Math.cos(t * 1.3) * 0.015;
  rightPaw.rotation.x = Math.max(0, Math.sin(t * 1.5)) * 0.045;

  controls.update();
  renderer.render(scene, camera);
}

animate();
