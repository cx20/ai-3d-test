import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
if (canvas) {
  canvas.style.display = 'block';
}
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfbf2e3);

const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 2.6;
controls.maxDistance = 12;
controls.target.set(0, 0.16, 0);

function frameFrontView() {
  const aspect = window.innerWidth / window.innerHeight;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const halfH = 1.46;
  const halfW = 1.92;
  const distV = halfH / Math.tan(vFov / 2);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const distH = halfW / Math.tan(hFov / 2);
  const distance = Math.max(distV, distH) + 0.85;
  camera.position.set(0, 0.18, distance);
  controls.target.set(0, 0.16, 0);
  controls.update();
}
frameFrontView();

// Lighting designed to bring out soft fur shading and glossy eyes
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd9a15b, 1.15);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.8);
keyLight.position.set(3.2, 4.4, 5.4);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffe7c7, 0.8);
fillLight.position.set(-4.2, 1.4, 3.2);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xfff1cc, 1.15);
rimLight.position.set(0.0, 3.0, -4.6);
scene.add(rimLight);

// Seeded PRNG for consistent natural fur variation
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rand = createRng(202603);

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Sculpted round cat head surface (unit direction -> 3D point)
function getHeadSurface(dir, target = new THREE.Vector3()) {
  const nx = dir.x;
  const ny = dir.y;
  const nz = dir.z;

  let x = nx * 1.15;
  let y = ny * 0.95;
  let z = nz * 0.88;

  const frontMask = smoothstep(-0.35, 0.45, nz);

  // Soft chubby cheeks
  const cheekBand = Math.exp(-Math.pow((ny + 0.17) / 0.38, 2));
  const cheekSide = Math.exp(-Math.pow((Math.abs(nx) - 0.68) / 0.36, 2));
  const cheek = cheekBand * cheekSide * frontMask;
  x *= 1 + 0.065 * cheek;
  z += 0.035 * cheek;

  // Subtle rounded muzzle cushion
  const muzzle =
    Math.exp(-Math.pow(nx / 0.36, 2)) *
    Math.exp(-Math.pow((ny + 0.17) / 0.27, 2)) *
    smoothstep(0.05, 0.75, nz);
  z += 0.075 * muzzle;

  // Gentle chin fullness
  const chin =
    Math.exp(-Math.pow(nx / 0.45, 2)) *
    Math.exp(-Math.pow((ny + 0.62) / 0.3, 2)) *
    frontMask;
  y -= 0.025 * chin;

  return target.set(x, y, z);
}

const _nTmp1 = new THREE.Vector3();
const _nTmp2 = new THREE.Vector3();
const _nTmp3 = new THREE.Vector3();
const _nTmp4 = new THREE.Vector3();
const _nRef = new THREE.Vector3();
const _nTan1 = new THREE.Vector3();
const _nTan2 = new THREE.Vector3();

function getHeadNormal(dir, target = new THREE.Vector3()) {
  const eps = 0.004;
  _nRef.set(Math.abs(dir.y) < 0.9 ? 0 : 1, Math.abs(dir.y) < 0.9 ? 1 : 0, 0);
  _nTan1.crossVectors(_nRef, dir).normalize();
  _nTan2.crossVectors(dir, _nTan1).normalize();

  _nTmp1.copy(dir).addScaledVector(_nTan1, eps).normalize();
  _nTmp2.copy(dir).addScaledVector(_nTan1, -eps).normalize();
  getHeadSurface(_nTmp1, _nTmp3);
  getHeadSurface(_nTmp2, _nTmp4);
  _nTmp3.sub(_nTmp4);

  _nTmp1.copy(dir).addScaledVector(_nTan2, eps).normalize();
  _nTmp2.copy(dir).addScaledVector(_nTan2, -eps).normalize();
  getHeadSurface(_nTmp1, _nTmp4);
  getHeadSurface(_nTmp2, _nTmp1);
  _nTmp4.sub(_nTmp1);

  target.crossVectors(_nTmp3, _nTmp4).normalize();
  if (target.dot(dir) < 0) target.negate();
  return target;
}

function surfaceFromFrontXY(x, y, offset = 0, outPos = new THREE.Vector3(), outNormal = new THREE.Vector3()) {
  const rx = 1.15;
  const ry = 0.95;
  const nx = THREE.MathUtils.clamp(x / rx, -0.96, 0.96);
  const ny = THREE.MathUtils.clamp(y / ry, -0.96, 0.96);
  const nzSq = Math.max(0.01, 1 - nx * nx - ny * ny);
  const dir = new THREE.Vector3(nx, ny, Math.sqrt(nzSq)).normalize();
  getHeadSurface(dir, outPos);
  getHeadNormal(dir, outNormal);
  outPos.addScaledVector(outNormal, offset);
  return outPos;
}

function getForeheadStripeStrength(p) {
  if (p.z < 0.12 || p.y < 0.34 || p.y > 0.89) return 0;

  // Center stripe
  let s = 0;
  if (p.y > 0.36 && p.y < 0.87) {
    const v = (p.y - 0.36) / (0.87 - 0.36);
    const width = 0.068 * Math.sin(v * Math.PI) * 0.8 + 0.018;
    const dx = Math.abs(p.x) / width;
    if (dx < 1) s = Math.max(s, 1 - dx * dx);
  }

  // Left & right forehead stripes
  if (p.y > 0.4 && p.y < 0.83) {
    const v = (p.y - 0.4) / (0.83 - 0.4);
    const centerX = 0.245 + 0.055 * v;
    const width = 0.058 * Math.sin(v * Math.PI) * 0.8 + 0.016;
    const dx = Math.abs(Math.abs(p.x) - centerX) / width;
    if (dx < 1) s = Math.max(s, 1 - dx * dx);
  }
  return s;
}

// Create a soft curved fur tuft mesh (root at y=0, tip at y=1 curving toward +z)
function createFurTuftGeometry() {
  const geo = new THREE.ConeGeometry(0.036, 1.0, 5, 3, false);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const bend = 0.22 * y * y;
    const pinch = 1 - 0.25 * Math.pow(y, 1.4);
    pos.setXYZ(i, x * pinch, y, z * 0.72 * pinch + bend);
  }
  geo.computeVertexNormals();
  return geo;
}

function createTaperedTubeGeometry(curve, tubularSegments, rStart, rEnd, radialSegments = 10) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const indices = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, p);
    const radius = THREE.MathUtils.lerp(rStart, rEnd, u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = -Math.cos(v);
      const sin = Math.sin(v);
      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      normals.push(n.x, n.y, n.z);
      positions.push(p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

// Root group for the cat face
const catGroup = new THREE.Group();
scene.add(catGroup);

// 1. Base sculpted yellow head mesh (undercoat beneath the fur)
const headGeo = new THREE.SphereGeometry(1, 64, 48);
const headPos = headGeo.attributes.position;
const headColors = new Float32Array(headPos.count * 3);
const tmpDir = new THREE.Vector3();
const tmpPt = new THREE.Vector3();
const tmpColor = new THREE.Color();

const colYellowBase = new THREE.Color(0xf8c33c);
const colYellowLight = new THREE.Color(0xffe796);
const colYellowWarm = new THREE.Color(0xeea126);
const colStripe = new THREE.Color(0xc56218);

for (let i = 0; i < headPos.count; i++) {
  tmpDir.fromBufferAttribute(headPos, i).normalize();
  getHeadSurface(tmpDir, tmpPt);
  headPos.setXYZ(i, tmpPt.x, tmpPt.y, tmpPt.z);

  const muzzleMask =
    Math.exp(-Math.pow(tmpPt.x / 0.52, 2)) *
    Math.exp(-Math.pow((tmpPt.y + 0.24) / 0.36, 2)) *
    smoothstep(0.15, 0.7, tmpPt.z);
  const edgeShade = smoothstep(0.25, -0.8, tmpPt.z) * 0.45;
  const stripe = getForeheadStripeStrength(tmpPt);

  tmpColor.copy(colYellowBase);
  tmpColor.lerp(colYellowLight, muzzleMask * 0.55);
  tmpColor.lerp(colYellowWarm, edgeShade);
  tmpColor.lerp(colStripe, stripe * 0.92);

  headColors[i * 3] = tmpColor.r;
  headColors[i * 3 + 1] = tmpColor.g;
  headColors[i * 3 + 2] = tmpColor.b;
}
headGeo.setAttribute('color', new THREE.BufferAttribute(headColors, 3));
headGeo.computeVertexNormals();

const headMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  metalness: 0.0,
});
const headMesh = new THREE.Mesh(headGeo, headMat);
catGroup.add(headMesh);

// 2. Fluffy fur coat on the head (InstancedMesh following natural hair flow)
const furTuftGeo = createFurTuftGeometry();
const furMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.82,
  metalness: 0.0,
});

function computeHeadFurFlow(p, normal, outFlow = new THREE.Vector3()) {
  if (p.z > 0.0) {
    // Radiate softly outward from the bridge of the nose, sweeping up over the forehead
    // and outward/downward along the cheeks and chin
    const dx = p.x;
    const dy = p.y + 0.08;
    const signX = dx >= 0 ? 1 : -1;

    if (p.y > 0.18) {
      // Forehead & crown flow upward and gently back
      outFlow.set(dx * 0.45, 0.88, -0.35);
    } else if (p.y > -0.45) {
      // Cheeks flow outward and slightly downward
      outFlow.set(signX * (0.72 + 0.35 * Math.abs(dx)), -0.32 + dy * 0.25, -0.22);
    } else {
      // Chin flows downward and slightly outward
      outFlow.set(dx * 0.35, -0.92, -0.18);
    }
  } else {
    // Back of head flows downward along the coat
    outFlow.set(p.x * 0.25, -0.92, -0.15);
  }

  // Project onto tangent plane of the head surface
  outFlow.addScaledVector(normal, -outFlow.dot(normal));
  if (outFlow.lengthSq() < 1e-5) {
    outFlow.set(0, 1, 0).addScaledVector(normal, -normal.y);
  }
  return outFlow.normalize();
}

const headFurSamples = [];
const totalSphereSamples = 6800;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const normalVec = new THREE.Vector3();
const flowVec = new THREE.Vector3();

for (let i = 0; i < totalSphereSamples; i++) {
  const y = 1 - (i / (totalSphereSamples - 1)) * 2;
  const radius = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = goldenAngle * i + (rand() - 0.5) * 0.18;

  tmpDir.set(
    Math.cos(theta) * radius + (rand() - 0.5) * 0.04,
    y + (rand() - 0.5) * 0.04,
    Math.sin(theta) * radius + (rand() - 0.5) * 0.04
  ).normalize();

  getHeadSurface(tmpDir, tmpPt);
  getHeadNormal(tmpDir, normalVec);

  let lengthScale = 1.0;
  let widthScale = 1.0;

  // Keep eyes, nose, and ω mouth completely clear & unburied
  if (tmpPt.z > 0.25) {
    const dEye = Math.hypot((Math.abs(tmpPt.x) - 0.4) / 0.135, (tmpPt.y - 0.09) / 0.175);
    if (dEye < 0.96) continue;
    if (dEye < 1.38) {
      lengthScale *= THREE.MathUtils.lerp(0.35, 1.0, (dEye - 0.96) / 0.42);
    }

    const dNose = Math.hypot(tmpPt.x / 0.12, (tmpPt.y + 0.11) / 0.09);
    if (dNose < 1.0) continue;
    if (dNose < 1.45) {
      lengthScale *= THREE.MathUtils.lerp(0.38, 1.0, (dNose - 1.0) / 0.45);
    }

    const dMouth = Math.hypot(tmpPt.x / 0.34, (tmpPt.y + 0.28) / 0.15);
    if (dMouth < 1.05) {
      lengthScale *= THREE.MathUtils.lerp(0.32, 0.72, dMouth / 1.05);
      widthScale *= 0.85;
    }
  }

  // Extra plushness on the outer cheek silhouette
  const cheekRuff =
    Math.exp(-Math.pow((tmpPt.y + 0.16) / 0.34, 2)) *
    smoothstep(0.65, 1.1, Math.abs(tmpPt.x));
  lengthScale *= 1 + 0.48 * cheekRuff;
  widthScale *= 1 + 0.25 * cheekRuff;

  computeHeadFurFlow(tmpPt, normalVec, flowVec);

  const stripe = getForeheadStripeStrength(tmpPt);
  const muzzleMask =
    Math.exp(-Math.pow(tmpPt.x / 0.48, 2)) *
    Math.exp(-Math.pow((tmpPt.y + 0.23) / 0.34, 2)) *
    smoothstep(0.2, 0.75, tmpPt.z);

  const col = new THREE.Color(0xfbc843);
  col.lerp(colYellowLight, muzzleMask * 0.62);
  col.lerp(colYellowWarm, smoothstep(0.2, -0.8, tmpPt.z) * 0.4 + cheekRuff * 0.12);
  col.lerp(colStripe, stripe * 0.95);
  col.offsetHSL((rand() - 0.5) * 0.014, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.07);

  headFurSamples.push({
    pos: tmpPt.clone().addScaledVector(normalVec, -0.014),
    normal: normalVec.clone(),
    flow: flowVec.clone(),
    length: (0.125 + rand() * 0.045) * lengthScale,
    width: (0.9 + rand() * 0.35) * widthScale,
    tilt: 0.56 + rand() * 0.14 - cheekRuff * 0.08,
    color: col,
  });
}

const headFurMesh = new THREE.InstancedMesh(furTuftGeo, furMat, headFurSamples.length);
const basisX = new THREE.Vector3();
const basisY = new THREE.Vector3();
const basisZ = new THREE.Vector3();
const rotMat = new THREE.Matrix4();
const scaleVec = new THREE.Vector3();
const instMat = new THREE.Matrix4();

for (let i = 0; i < headFurSamples.length; i++) {
  const s = headFurSamples[i];
  // Main tuft axis blends surface normal and combed flow direction
  basisY
    .copy(s.normal)
    .multiplyScalar(1 - s.tilt)
    .addScaledVector(s.flow, s.tilt)
    .normalize();
  // Curve axis points along the fur flow perpendicular to basisY
  basisZ.copy(s.flow).addScaledVector(basisY, -s.flow.dot(basisY));
  if (basisZ.lengthSq() < 1e-5) {
    basisZ.copy(s.normal).addScaledVector(basisY, -s.normal.dot(basisY));
  }
  basisZ.normalize();
  basisX.crossVectors(basisY, basisZ).normalize();

  rotMat.makeBasis(basisX, basisY, basisZ);
  scaleVec.set(s.width, s.length, s.width);
  instMat.copy(rotMat).scale(scaleVec).setPosition(s.pos);

  headFurMesh.setMatrixAt(i, instMat);
  headFurMesh.setColorAt(i, s.color);
}
headFurMesh.instanceMatrix.needsUpdate = true;
if (headFurMesh.instanceColor) headFurMesh.instanceColor.needsUpdate = true;
catGroup.add(headFurMesh);

// 3. Triangular Ears with pink inner ear and directional ear fur
function createRoundedTriangleShape(halfWidth, height, tipRadius) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth, 0);
  shape.quadraticCurveTo(-halfWidth * 0.92, height * 0.56, -tipRadius, height - tipRadius * 0.9);
  shape.quadraticCurveTo(0, height + tipRadius * 0.45, tipRadius, height - tipRadius * 0.9);
  shape.quadraticCurveTo(halfWidth * 0.92, height * 0.56, halfWidth, 0);
  shape.quadraticCurveTo(0, -0.08, -halfWidth, 0);
  return shape;
}

function buildEar(side) {
  const earGroup = new THREE.Group();

  const outerShape = createRoundedTriangleShape(0.39, 0.84, 0.085);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.085,
    bevelSize: 0.065,
    bevelSegments: 6,
    curveSegments: 16,
  });
  outerGeo.translate(0, 0, -0.07);

  // Taper ear thickness gracefully toward the tip and cup slightly forward
  const oPos = outerGeo.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    const x = oPos.getX(i);
    const y = oPos.getY(i);
    const z = oPos.getZ(i);
    const v = THREE.MathUtils.clamp(y / 0.9, 0, 1);
    const zTaper = 1 - 0.52 * v;
    const cup = 0.045 * Math.sin(v * Math.PI) * (1 - Math.min(1, Math.abs(x) / 0.45));
    oPos.setXYZ(i, x, y, z * zTaper - cup);
  }
  outerGeo.computeVertexNormals();

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xf4bd34,
    roughness: 0.86,
    metalness: 0.0,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  earGroup.add(outerMesh);

  // Pink inner ear cushion
  const innerShape = createRoundedTriangleShape(0.245, 0.56, 0.055);
  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 14,
  });
  innerGeo.translate(0, 0.11, 0.065);
  const iPos = innerGeo.attributes.position;
  for (let i = 0; i < iPos.count; i++) {
    const y = iPos.getY(i);
    const z = iPos.getZ(i);
    const v = THREE.MathUtils.clamp((y - 0.11) / 0.6, 0, 1);
    iPos.setZ(i, z * (1 - 0.35 * v));
  }
  innerGeo.computeVertexNormals();

  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xf3989c,
    roughness: 0.72,
    metalness: 0.0,
  });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  earGroup.add(innerMesh);

  // Sample outer ear surface uniformly by triangle area to place directional fur
  const nonIndexed = outerGeo.index ? outerGeo.toNonIndexed() : outerGeo;
  const posAttr = nonIndexed.attributes.position;
  const normAttr = nonIndexed.attributes.normal;
  const triCount = posAttr.count / 3;
  const areas = new Float32Array(triCount);
  let totalArea = 0;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    vA.fromBufferAttribute(posAttr, t * 3);
    vB.fromBufferAttribute(posAttr, t * 3 + 1);
    vC.fromBufferAttribute(posAttr, t * 3 + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    const area = cross.crossVectors(e1, e2).length() * 0.5;
    totalArea += area;
    areas[t] = totalArea;
  }

  const earTip = new THREE.Vector3(0, 0.96, 0.0);
  const earSamples = [];
  const targetCount = 1050;
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const pSample = new THREE.Vector3();
  const nSample = new THREE.Vector3();
  const fSample = new THREE.Vector3();

  for (let k = 0; k < targetCount; k++) {
    const r = rand() * totalArea;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < r) lo = mid + 1;
      else hi = mid;
    }

    const baseIdx = lo * 3;
    vA.fromBufferAttribute(posAttr, baseIdx);
    vB.fromBufferAttribute(posAttr, baseIdx + 1);
    vC.fromBufferAttribute(posAttr, baseIdx + 2);
    nA.fromBufferAttribute(normAttr, baseIdx);
    nB.fromBufferAttribute(normAttr, baseIdx + 1);
    nC.fromBufferAttribute(normAttr, baseIdx + 2);

    let r1 = rand();
    let r2 = rand();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;

    pSample
      .copy(vA)
      .multiplyScalar(r0)
      .addScaledVector(vB, r1)
      .addScaledVector(vC, r2);
    nSample
      .copy(nA)
      .multiplyScalar(r0)
      .addScaledVector(nB, r1)
      .addScaledVector(nC, r2)
      .normalize();

    if (pSample.y < -0.02) continue;

    // Keep the front pink inner ear triangle clear of yellow fur
    const inInnerZone =
      nSample.z > 0.35 &&
      pSample.y > 0.14 &&
      pSample.y < 0.68 &&
      Math.abs(pSample.x) < 0.25 * (1 - (pSample.y - 0.14) / 0.62);
    if (inInnerZone) continue;

    fSample.subVectors(earTip, pSample);
    fSample.addScaledVector(nSample, -fSample.dot(nSample));
    if (fSample.lengthSq() < 1e-5) fSample.set(0, 1, 0);
    fSample.normalize();

    const heightRatio = THREE.MathUtils.clamp(pSample.y / 0.9, 0, 1);
    const col = new THREE.Color(0xf9c642);
    col.lerp(colYellowWarm, heightRatio * 0.42 + (nSample.z < 0 ? 0.15 : 0));
    col.offsetHSL((rand() - 0.5) * 0.012, (rand() - 0.5) * 0.04, (rand() - 0.5) * 0.06);

    earSamples.push({
      pos: pSample.clone().addScaledVector(nSample, -0.01),
      normal: nSample.clone(),
      flow: fSample.clone(),
      length: THREE.MathUtils.lerp(0.115, 0.072, heightRatio) * (0.85 + rand() * 0.3),
      width: (0.75 + rand() * 0.28) * THREE.MathUtils.lerp(1.0, 0.72, heightRatio),
      tilt: 0.64 + rand() * 0.12,
      color: col,
    });
  }

  // Fluffy light-cream ear furnishings at the inner lower base of the ear
  for (let i = 0; i < 42; i++) {
    const t = rand();
    const px = -side * (0.14 + rand() * 0.14);
    const py = 0.08 + t * 0.24;
    const pz = 0.095 + rand() * 0.025;
    const n = new THREE.Vector3(side * 0.35, 0.25, 0.9).normalize();
    const f = new THREE.Vector3(side * 0.85, 0.48, 0.22).normalize();
    const col = new THREE.Color(0xfff0be);
    col.offsetHSL(0, 0, (rand() - 0.5) * 0.05);

    earSamples.push({
      pos: new THREE.Vector3(px, py, pz),
      normal: n,
      flow: f,
      length: 0.11 + rand() * 0.055,
      width: 0.72 + rand() * 0.25,
      tilt: 0.68,
      color: col,
    });
  }

  const earFurMesh = new THREE.InstancedMesh(furTuftGeo, furMat, earSamples.length);
  for (let i = 0; i < earSamples.length; i++) {
    const s = earSamples[i];
    basisY
      .copy(s.normal)
      .multiplyScalar(1 - s.tilt)
      .addScaledVector(s.flow, s.tilt)
      .normalize();
    basisZ.copy(s.flow).addScaledVector(basisY, -s.flow.dot(basisY));
    if (basisZ.lengthSq() < 1e-5) basisZ.set(0, 0, 1);
    basisZ.normalize();
    basisX.crossVectors(basisY, basisZ).normalize();

    rotMat.makeBasis(basisX, basisY, basisZ);
    scaleVec.set(s.width, s.length, s.width);
    instMat.copy(rotMat).scale(scaleVec).setPosition(s.pos);

    earFurMesh.setMatrixAt(i, instMat);
    earFurMesh.setColorAt(i, s.color);
  }
  earFurMesh.instanceMatrix.needsUpdate = true;
  if (earFurMesh.instanceColor) earFurMesh.instanceColor.needsUpdate = true;
  earGroup.add(earFurMesh);

  if (nonIndexed !== outerGeo) nonIndexed.dispose();

  earGroup.position.set(side * 0.66, 0.61, -0.02);
  earGroup.rotation.set(0.11, -side * 0.17, -side * 0.41);
  return earGroup;
}

catGroup.add(buildEar(-1));
catGroup.add(buildEar(1));

// 4. Forehead Stripes (3 sculpted tabby stripes hugging the forehead surface)
const stripeMat = new THREE.MeshStandardMaterial({
  color: 0xc46016,
  roughness: 0.85,
  metalness: 0.0,
});

function addForeheadStripe(xStart, xEnd, yStart, yEnd, radiusMid) {
  const pts = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(xStart, xEnd, t);
    const y = THREE.MathUtils.lerp(yStart, yEnd, t);
    pts.push(surfaceFromFrontXY(x, y, 0.036));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 22;
  const radialSegs = 10;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions = [];
  const normals = [];
  const indices = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, p);
    const r = radiusMid * (0.28 + 0.72 * Math.sin(u * Math.PI));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const cos = -Math.cos(v);
      const sin = Math.sin(v);
      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      normals.push(n.x, n.y, n.z);
      positions.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  catGroup.add(new THREE.Mesh(geo, stripeMat));
}

addForeheadStripe(0, 0, 0.39, 0.85, 0.044);
addForeheadStripe(-0.245, -0.3, 0.43, 0.81, 0.038);
addForeheadStripe(0.245, 0.3, 0.43, 0.81, 0.038);

// 5. Glossy Black Eyes (positioned cleanly on the sculpted surface)
const eyeMat = new THREE.MeshPhysicalMaterial({
  color: 0x161210,
  roughness: 0.12,
  metalness: 0.04,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,
});
const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const eyeBaseGeo = new THREE.SphereGeometry(1, 28, 24);
const catchGeo = new THREE.SphereGeometry(1, 14, 12);

for (const side of [-1, 1]) {
  const eyePos = new THREE.Vector3();
  const eyeNormal = new THREE.Vector3();
  surfaceFromFrontXY(side * 0.4, 0.09, 0.042, eyePos, eyeNormal);

  const eyeGroup = new THREE.Group();
  eyeGroup.position.copy(eyePos);
  eyeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), eyeNormal);

  const eyeball = new THREE.Mesh(eyeBaseGeo, eyeMat);
  eyeball.scale.set(0.092, 0.132, 0.062);
  eyeGroup.add(eyeball);

  const mainCatch = new THREE.Mesh(catchGeo, catchlightMat);
  mainCatch.scale.set(0.026, 0.032, 0.015);
  mainCatch.position.set(-0.028, 0.048, 0.052);
  eyeGroup.add(mainCatch);

  const subCatch = new THREE.Mesh(catchGeo, catchlightMat);
  subCatch.scale.set(0.012, 0.014, 0.01);
  subCatch.position.set(0.026, -0.04, 0.052);
  eyeGroup.add(subCatch);

  catGroup.add(eyeGroup);
}

// 6. Small Cute Pink Nose (inverted rounded triangle on the muzzle)
const noseShape = new THREE.Shape();
noseShape.moveTo(-0.072, 0.044);
noseShape.quadraticCurveTo(0, 0.062, 0.072, 0.044);
noseShape.quadraticCurveTo(0.088, 0.022, 0.022, -0.048);
noseShape.quadraticCurveTo(0, -0.068, -0.022, -0.048);
noseShape.quadraticCurveTo(-0.088, 0.022, -0.072, 0.044);

const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
  depth: 0.03,
  bevelEnabled: true,
  bevelThickness: 0.026,
  bevelSize: 0.02,
  bevelSegments: 5,
  curveSegments: 16,
});
noseGeo.translate(0, 0, -0.015);

const noseMat = new THREE.MeshStandardMaterial({
  color: 0xe87886,
  roughness: 0.36,
  metalness: 0.0,
});
const nosePos = new THREE.Vector3();
const noseNormal = new THREE.Vector3();
surfaceFromFrontXY(0, -0.11, 0.062, nosePos, noseNormal);

const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.copy(nosePos);
noseMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), noseNormal);
catGroup.add(noseMesh);

// 7. ω-Shaped Mouth (hugging the front muzzle surface above the short fur)
const mouthMat = new THREE.MeshStandardMaterial({
  color: 0x3b2416,
  roughness: 0.44,
  metalness: 0.0,
});
const mouthRadius = 0.023;
const capGeo = new THREE.SphereGeometry(mouthRadius, 14, 12);

function addMouthStroke(xyPoints) {
  const pts = xyPoints.map(([x, y]) => surfaceFromFrontXY(x, y, 0.056));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, mouthRadius, 12, false);
  catGroup.add(new THREE.Mesh(tubeGeo, mouthMat));

  const startCap = new THREE.Mesh(capGeo, mouthMat);
  startCap.position.copy(pts[0]);
  catGroup.add(startCap);

  const endCap = new THREE.Mesh(capGeo, mouthMat);
  endCap.position.copy(pts[pts.length - 1]);
  catGroup.add(endCap);
}

// Short philtrum stem from nose to center of ω
addMouthStroke([
  [0, -0.165],
  [0, -0.215],
  [0, -0.258],
]);

// Left and right ω curves
for (const side of [-1, 1]) {
  addMouthStroke([
    [0, -0.258],
    [side * 0.045, -0.312],
    [side * 0.13, -0.342],
    [side * 0.215, -0.318],
    [side * 0.262, -0.268],
  ]);
}

// 8. Left & Right Whiskers (3 tapered curved whiskers per side)
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0x382417,
  roughness: 0.46,
  metalness: 0.0,
});
const whiskerConfigs = [
  { rootY: -0.05, tipX: 1.66, tipY: 0.04, midZ: 0.14, tipZ: 0.04 },
  { rootY: -0.17, tipX: 1.75, tipY: -0.19, midZ: 0.16, tipZ: 0.03 },
  { rootY: -0.29, tipX: 1.62, tipY: -0.42, midZ: 0.13, tipZ: -0.02 },
];

for (const side of [-1, 1]) {
  for (const cfg of whiskerConfigs) {
    const rootPos = surfaceFromFrontXY(side * 0.78, cfg.rootY, 0.01);
    const p1 = new THREE.Vector3(
      THREE.MathUtils.lerp(rootPos.x, side * cfg.tipX, 0.36),
      THREE.MathUtils.lerp(rootPos.y, cfg.tipY, 0.28) + 0.02,
      rootPos.z + cfg.midZ
    );
    const p2 = new THREE.Vector3(
      THREE.MathUtils.lerp(rootPos.x, side * cfg.tipX, 0.72),
      THREE.MathUtils.lerp(rootPos.y, cfg.tipY, 0.68),
      rootPos.z + cfg.midZ * 0.65
    );
    const tipPos = new THREE.Vector3(side * cfg.tipX, cfg.tipY, rootPos.z + cfg.tipZ);

    const curve = new THREE.CatmullRomCurve3([rootPos, p1, p2, tipPos]);
    const whiskerGeo = createTaperedTubeGeometry(curve, 24, 0.021, 0.007, 10);
    catGroup.add(new THREE.Mesh(whiskerGeo, whiskerMat));

    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), whiskerMat);
    tipCap.position.copy(tipPos);
    catGroup.add(tipCap);
  }
}

// Responsive resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop with gentle subtle idle float
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  catGroup.position.y = Math.sin(t * 1.4) * 0.018;
  controls.update();
  renderer.render(scene, camera);
}
animate();
