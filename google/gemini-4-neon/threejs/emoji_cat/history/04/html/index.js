import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf2f5f9);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 2.4;
controls.maxDistance = 12;
controls.target.set(0, 0, 0);

// Lighting to accentuate large flat-shaded triangular facets
const hemiLight = new THREE.HemisphereLight(0xfff9e6, 0x8d6e4c, 0.9);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
keyLight.position.set(3.5, 4.5, 5.2);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xffe0b2, 0.7);
rimLight.position.set(-4.2, 2.2, -3.5);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xe3f2fd, 0.45);
fillLight.position.set(-3.0, -1.5, 3.5);
scene.add(fillLight);

// Materials (flatShading for crisp low-poly triangles)
const matYellow = new THREE.MeshStandardMaterial({
  color: 0xffca28,
  roughness: 0.62,
  metalness: 0.04,
  flatShading: true,
});

const matEarOuter = new THREE.MeshStandardMaterial({
  color: 0xf9b71c,
  roughness: 0.64,
  metalness: 0.04,
  flatShading: true,
});

const matEarInner = new THREE.MeshStandardMaterial({
  color: 0xf48fb1,
  roughness: 0.68,
  metalness: 0.02,
  flatShading: true,
});

const matStripe = new THREE.MeshStandardMaterial({
  color: 0x9c5518,
  roughness: 0.65,
  metalness: 0.03,
  flatShading: true,
});

const matEye = new THREE.MeshStandardMaterial({
  color: 0x1c1917,
  roughness: 0.35,
  metalness: 0.08,
  flatShading: true,
});

const matNose = new THREE.MeshStandardMaterial({
  color: 0xe86f88,
  roughness: 0.55,
  metalness: 0.03,
  flatShading: true,
});

const matLine = new THREE.MeshStandardMaterial({
  color: 0x3b2314,
  roughness: 0.6,
  metalness: 0.04,
  flatShading: true,
});

const catGroup = new THREE.Group();
scene.add(catGroup);

// 1. Low-poly yellow cat head
const headGeo = new THREE.IcosahedronGeometry(1.0, 1);
const posAttr = headGeo.attributes.position;
const tmp = new THREE.Vector3();

for (let i = 0; i < posAttr.count; i++) {
  tmp.fromBufferAttribute(posAttr, i);
  const cheek = 1 + 0.09 * Math.exp(-Math.pow((tmp.y + 0.16) / 0.48, 2));
  const chin = tmp.y < -0.55 ? 1 - 0.12 * (-tmp.y - 0.55) : 1;
  tmp.x *= 1.18 * cheek * chin;
  tmp.y *= 1.0;
  tmp.z *= 0.88;
  posAttr.setXYZ(i, tmp.x, tmp.y, tmp.z);
}
headGeo.computeVertexNormals();

const headMesh = new THREE.Mesh(headGeo, matYellow);
catGroup.add(headMesh);
headMesh.updateMatrixWorld(true);

// Raycast helper to seat facial parts flush on the low-poly surface
const raycaster = new THREE.Raycaster();
function projectOntoHead(x, y, offset = 0) {
  const origin = new THREE.Vector3(x, y, 4);
  const dir = new THREE.Vector3(0, 0, -1);
  raycaster.set(origin, dir);
  const hits = raycaster.intersectObject(headMesh, false);
  if (hits.length > 0) {
    const hit = hits[0];
    const normal = hit.face.normal
      .clone()
      .transformDirection(headMesh.matrixWorld)
      .normalize();
    const point = hit.point.clone().addScaledVector(normal, offset);
    return { point, normal };
  }
  const fallbackNormal = new THREE.Vector3(x, y, 0.8).normalize();
  return {
    point: new THREE.Vector3(x, y, 0.65).addScaledVector(fallbackNormal, offset),
    normal: fallbackNormal,
  };
}

// Low-poly faceted tube/rod builder for stripes, mouth, and whiskers
function createFacetedStroke(points, radii, material, radialSegments = 4) {
  const positions = [];
  const indices = [];
  const tangents = [];

  for (let i = 0; i < points.length; i++) {
    let t;
    if (i === 0) {
      t = new THREE.Vector3().subVectors(points[1], points[0]);
    } else if (i === points.length - 1) {
      t = new THREE.Vector3().subVectors(points[i], points[i - 1]);
    } else {
      t = new THREE.Vector3().subVectors(points[i + 1], points[i - 1]);
    }
    tangents.push(t.normalize());
  }

  let ref = Math.abs(tangents[0].z) < 0.9
    ? new THREE.Vector3(0, 0, 1)
    : new THREE.Vector3(0, 1, 0);
  let u = new THREE.Vector3().crossVectors(ref, tangents[0]).normalize();
  let v = new THREE.Vector3().crossVectors(tangents[0], u).normalize();

  for (let i = 0; i < points.length; i++) {
    if (i > 0) {
      const t = tangents[i];
      u = u.clone().addScaledVector(t, -u.dot(t));
      if (u.lengthSq() < 1e-6) {
        ref = Math.abs(t.z) < 0.9
          ? new THREE.Vector3(0, 0, 1)
          : new THREE.Vector3(0, 1, 0);
        u = new THREE.Vector3().crossVectors(ref, t);
      }
      u.normalize();
      v = new THREE.Vector3().crossVectors(t, u).normalize();
    }

    const r = radii[i];
    for (let k = 0; k < radialSegments; k++) {
      const angle = (k / radialSegments) * Math.PI * 2 + Math.PI / radialSegments;
      const p = points[i]
        .clone()
        .addScaledVector(u, Math.cos(angle) * r)
        .addScaledVector(v, Math.sin(angle) * r);
      positions.push(p.x, p.y, p.z);
    }
  }

  for (let i = 0; i < points.length - 1; i++) {
    const ringA = i * radialSegments;
    const ringB = (i + 1) * radialSegments;
    for (let k = 0; k < radialSegments; k++) {
      const kn = (k + 1) % radialSegments;
      const a0 = ringA + k;
      const a1 = ringA + kn;
      const b0 = ringB + k;
      const b1 = ringB + kn;
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  const startTipIndex = positions.length / 3;
  const startTip = points[0]
    .clone()
    .addScaledVector(tangents[0], -radii[0] * 0.65);
  positions.push(startTip.x, startTip.y, startTip.z);
  for (let k = 0; k < radialSegments; k++) {
    const kn = (k + 1) % radialSegments;
    indices.push(startTipIndex, kn, k);
  }

  const endTipIndex = positions.length / 3;
  const last = points.length - 1;
  const endTip = points[last]
    .clone()
    .addScaledVector(tangents[last], radii[last] * 0.65);
  positions.push(endTip.x, endTip.y, endTip.z);
  const lastRing = last * radialSegments;
  for (let k = 0; k < radialSegments; k++) {
    const kn = (k + 1) % radialSegments;
    indices.push(endTipIndex, lastRing + k, lastRing + kn);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

// 2. Triangular low-poly ears (outer yellow + inner pink)
for (const side of [-1, 1]) {
  const earGroup = new THREE.Group();
  earGroup.position.set(side * 0.72, 0.96, 0.02);
  earGroup.rotation.set(0.08, side * 0.14, -side * 0.36);

  const outerEarGeo = new THREE.ConeGeometry(0.46, 0.92, 4);
  outerEarGeo.scale(1.0, 1.0, 0.56);
  const outerEar = new THREE.Mesh(outerEarGeo, matEarOuter);
  earGroup.add(outerEar);

  const innerEarGeo = new THREE.ConeGeometry(0.28, 0.6, 4);
  innerEarGeo.scale(1.0, 1.0, 0.42);
  const innerEar = new THREE.Mesh(innerEarGeo, matEarInner);
  innerEar.position.set(0, -0.06, 0.11);
  earGroup.add(innerEar);

  catGroup.add(earGroup);
}

// 3. Forehead stripes (3 tabby stripes following the head surface)
const stripeSpecs = [
  { xTop: 0.0, xBot: 0.0, yTop: 0.87, yBot: 0.46, width: 0.055 },
  { xTop: -0.27, xBot: -0.21, yTop: 0.81, yBot: 0.5, width: 0.046 },
  { xTop: 0.27, xBot: 0.21, yTop: 0.81, yBot: 0.5, width: 0.046 },
];

for (const s of stripeSpecs) {
  const pts = [];
  const rads = [];
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(s.xTop, s.xBot, t);
    const y = THREE.MathUtils.lerp(s.yTop, s.yBot, t);
    const { point } = projectOntoHead(x, y, 0.025);
    pts.push(point);
    const taper = Math.sin(t * Math.PI) * 0.45 + 0.55;
    rads.push(s.width * taper);
  }
  catGroup.add(createFacetedStroke(pts, rads, matStripe, 4));
}

// 4. Black low-poly eyes seated on the surface
const zAxis = new THREE.Vector3(0, 0, 1);
for (const side of [-1, 1]) {
  const { point, normal } = projectOntoHead(side * 0.43, 0.09, 0.035);
  const eyeGeo = new THREE.IcosahedronGeometry(0.145, 1);
  eyeGeo.scale(0.88, 1.15, 0.52);
  const eye = new THREE.Mesh(eyeGeo, matEye);
  eye.position.copy(point);
  eye.quaternion.setFromUnitVectors(zAxis, normal);
  catGroup.add(eye);
}

// 5. Small inverted-triangle pink nose
{
  const { point, normal } = projectOntoHead(0, -0.13, 0.045);
  const noseGeo = new THREE.ConeGeometry(0.13, 0.145, 3);
  noseGeo.rotateZ(Math.PI);
  noseGeo.scale(1.15, 0.9, 0.65);
  const nose = new THREE.Mesh(noseGeo, matNose);
  nose.position.copy(point);
  nose.quaternion.setFromUnitVectors(zAxis, normal);
  catGroup.add(nose);
}

// 6. Omega-shaped mouth (ω) following the lower face curvature
for (const side of [-1, 1]) {
  const curve2D = [
    [0.0, -0.19],
    [0.0, -0.32],
    [side * 0.08, -0.41],
    [side * 0.2, -0.42],
    [side * 0.31, -0.34],
  ];
  const pts = curve2D.map(([x, y]) => projectOntoHead(x, y, 0.03).point);
  const rads = [0.028, 0.032, 0.033, 0.032, 0.026];
  catGroup.add(createFacetedStroke(pts, rads, matLine, 4));
}

// 7. Left and right whiskers (3 per side, angled outward)
const whiskerSpecs = [
  { yStart: -0.08, yEnd: 0.02, zEnd: 0.36, length: 0.78 },
  { yStart: -0.2, yEnd: -0.22, zEnd: 0.38, length: 0.84 },
  { yStart: -0.32, yEnd: -0.44, zEnd: 0.34, length: 0.74 },
];

for (const side of [-1, 1]) {
  for (const w of whiskerSpecs) {
    const startHit = projectOntoHead(side * 0.88, w.yStart, 0.01);
    const start = startHit.point;
    const end = new THREE.Vector3(
      start.x + side * w.length,
      w.yEnd,
      Math.max(start.z + 0.08, w.zEnd)
    );
    const mid = start.clone().lerp(end, 0.5);
    mid.z += 0.04;
    catGroup.add(
      createFacetedStroke([start, mid, end], [0.026, 0.02, 0.011], matLine, 4)
    );
  }
}

// Center the cat head + ears vertically in the frame
catGroup.position.y = -0.18;

// Frame ears and whisker tips generously from the front
function fitCameraToSubject() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();

  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const halfHeight = 1.42;
  const halfWidth = 1.92;
  const distV = halfHeight / Math.tan(vFov / 2);
  const distH = halfWidth / (Math.tan(vFov / 2) * aspect);
  const dist = Math.max(distV, distH);

  camera.position.set(0, 0.04, dist);
  controls.update();
}

fitCameraToSubject();

window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
