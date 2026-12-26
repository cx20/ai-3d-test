import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeef3f8);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 28;
controls.target.set(0, 0, 0);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffe4b5, 0.95);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.35);
mainLight.position.set(7, 11, 14);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(2048, 2048);
mainLight.shadow.camera.near = 2;
mainLight.shadow.camera.far = 40;
mainLight.shadow.camera.left = -8;
mainLight.shadow.camera.right = 8;
mainLight.shadow.camera.top = 8;
mainLight.shadow.camera.bottom = -8;
mainLight.shadow.bias = -0.0005;
scene.add(mainLight);

const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
rimLight.position.set(-10, -4, -12);
scene.add(rimLight);

const PALETTE = {
  yellow: 0xffcc33,
  earInner: 0xf48fb1,
  stripe: 0xc67b1e,
  eye: 0x1a1a1a,
  eyeHighlight: 0xffffff,
  nose: 0xee6c8a,
  mouth: 0x2b1d14,
  whisker: 0x2b1d14,
};

const voxels = new Map();
const keyOf = (x, y, z) => `${x},${y},${z}`;

function setVoxel(x, y, z, colorKey) {
  voxels.set(keyOf(x, y, z), { x, y, z, colorKey });
}

function deleteVoxel(x, y, z) {
  voxels.delete(keyOf(x, y, z));
}

function hasVoxel(x, y, z) {
  return voxels.has(keyOf(x, y, z));
}

// 1. 黄色い丸顔（頬を少しふっくらさせた楕円体）
const ry = 10.4;
const rz = 9.0;
const faceSurfaceZ = new Map();
const faceTopY = new Map();

for (let x = -14; x <= 14; x++) {
  for (let y = -11; y <= 11; y++) {
    const rx = 12.5 + 0.9 * Math.exp(-((y + 2.5) ** 2) / 18);
    for (let z = -10; z <= 10; z++) {
      const d = (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2;
      if (d <= 1.0) {
        setVoxel(x, y, z, 'yellow');
        if (z >= 0) {
          const xyKey = `${x},${y}`;
          const prevZ = faceSurfaceZ.get(xyKey);
          if (prevZ === undefined || z > prevZ) {
            faceSurfaceZ.set(xyKey, z);
          }
        }
        if (y >= 0) {
          const xzKey = `${x},${z}`;
          const prevY = faceTopY.get(xzKey);
          if (prevY === undefined || y > prevY) {
            faceTopY.set(xzKey, y);
          }
        }
      }
    }
  }
}

function getFrontZ(x, y) {
  return faceSurfaceZ.get(`${x},${y}`);
}

// 2. 三角の耳（外側は黄色、内側は1段くぼんだピンク）
for (const side of [-1, 1]) {
  for (let y = 7; y <= 16; y++) {
    const t = (y - 7) / 9;
    const xMin = Math.round(3.5 + t * 5.5);
    const xMax = Math.round(12.2 - t * 2.2);
    const zFront = Math.round(3.5 - t * 1.2);
    const zBack = Math.round(-3.5 + t * 1.5);

    for (let sx = xMin; sx <= xMax; sx++) {
      const x = side * sx;
      for (let z = zBack; z <= zFront; z++) {
        if (!hasVoxel(x, y, z)) {
          setVoxel(x, y, z, 'yellow');
        }
      }
    }
  }

  for (let y = 9; y <= 14; y++) {
    const t = (y - 7) / 9;
    const xMin = Math.round(3.5 + t * 5.5);
    const xMax = Math.round(12.2 - t * 2.2);
    const zFront = Math.round(3.5 - t * 1.2);

    const innerMin = xMin + 1;
    const innerMax = xMax - 1;
    for (let sx = innerMin; sx <= innerMax; sx++) {
      const x = side * sx;
      const faceZ = getFrontZ(x, y);
      if (faceZ !== undefined && faceZ >= zFront) continue;
      deleteVoxel(x, y, zFront);
      setVoxel(x, y, zFront - 1, 'earInner');
    }
  }
}

// 3. 額の縞（表面に沿って中央・左右の3本縞）
function paintStripe(x, y) {
  const fz = getFrontZ(x, y);
  if (fz !== undefined) {
    setVoxel(x, y, fz, 'stripe');
  }
}

for (let y = 6; y <= 10; y++) {
  paintStripe(0, y);
  if (y >= 8) {
    paintStripe(-1, y);
    paintStripe(1, y);
  }
}

for (const side of [-1, 1]) {
  for (let y = 7; y <= 10; y++) {
    paintStripe(side * 3, y);
    if (y >= 9) {
      paintStripe(side * 4, y);
    }
  }
}

for (let z = -1; z <= 6; z++) {
  for (const x of [-4, -3, -1, 0, 1, 3, 4]) {
    if ((Math.abs(x) === 1 || Math.abs(x) === 4) && z > 3) continue;
    const topY = faceTopY.get(`${x},${z}`);
    if (topY !== undefined && topY >= 9) {
      setVoxel(x, topY, z, 'stripe');
    }
  }
}

// 4. 黒い目（表面より1ブロック前に配置して埋まらないように）
for (const side of [-1, 1]) {
  for (let sx = 4; sx <= 6; sx++) {
    const x = side * sx;
    for (let y = 0; y <= 3; y++) {
      const fz = getFrontZ(x, y);
      if (fz === undefined) continue;
      const isHighlight = y === 3 && ((side === -1 && sx === 4) || (side === 1 && sx === 6));
      setVoxel(x, y, fz + 1, isHighlight ? 'eyeHighlight' : 'eye');
    }
  }
}

// 5. 小さな鼻（ピンクの角ばった逆三角）
const noseCoords = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [0, -2],
];
for (const [x, y] of noseCoords) {
  const fz = getFrontZ(x, y);
  if (fz !== undefined) {
    setVoxel(x, y, fz + 1, 'nose');
  }
}

// 6. ω形の口（表面に沿って1ブロック前に配置）
const mouthCoords = [
  [0, -3],
  [-1, -4],
  [1, -4],
  [-2, -5],
  [-3, -5],
  [2, -5],
  [3, -5],
  [-4, -4],
  [4, -4],
];
for (const [x, y] of mouthCoords) {
  const fz = getFrontZ(x, y);
  if (fz !== undefined) {
    setVoxel(x, y, fz + 1, 'mouth');
  }
}

// 7. 左右のひげ（頬の表面から外側へ3本ずつ立体的に伸ばす）
const whiskerSpecs = [
  { y0: -1, dy: (step) => (step >= 7 ? 2 : step >= 4 ? 1 : 0) },
  { y0: -3, dy: () => 0 },
  { y0: -5, dy: (step) => (step >= 7 ? -2 : step >= 4 ? -1 : 0) },
];

for (const side of [-1, 1]) {
  for (const spec of whiskerSpecs) {
    const startSx = 10;
    const baseFrontZ = getFrontZ(side * startSx, spec.y0) ?? 5;
    const zBase = baseFrontZ + 1;

    for (let step = 0; step <= 8; step++) {
      const sx = startSx + step;
      const x = side * sx;
      const y = spec.y0 + spec.dy(step);
      const fz = getFrontZ(x, y);
      const targetZ = zBase - Math.floor(step * 0.35);
      const z = fz !== undefined ? Math.max(fz + 1, targetZ) : targetZ;
      setVoxel(x, y, z, 'whisker');
    }
  }
}

// 内部の完全に見えないボクセルを除外して InstancedMesh 化
const dirs = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const grouped = new Map();
let minX = Infinity, maxX = -Infinity;
let minY = Infinity, maxY = -Infinity;
let minZ = Infinity, maxZ = -Infinity;

for (const v of voxels.values()) {
  let exposed = false;
  for (const [dx, dy, dz] of dirs) {
    if (!hasVoxel(v.x + dx, v.y + dy, v.z + dz)) {
      exposed = true;
      break;
    }
  }
  if (!exposed) continue;

  if (!grouped.has(v.colorKey)) {
    grouped.set(v.colorKey, []);
  }
  grouped.get(v.colorKey).push(v);

  if (v.x < minX) minX = v.x;
  if (v.x > maxX) maxX = v.x;
  if (v.y < minY) minY = v.y;
  if (v.y > maxY) maxY = v.y;
  if (v.z < minZ) minZ = v.z;
  if (v.z > maxZ) maxZ = v.z;
}

const VOXEL_SIZE = 0.2;
const BLOCK_GAP = 0.95;
const boxGeo = new THREE.BoxGeometry(
  VOXEL_SIZE * BLOCK_GAP,
  VOXEL_SIZE * BLOCK_GAP,
  VOXEL_SIZE * BLOCK_GAP
);

const centerX = ((minX + maxX) / 2) * VOXEL_SIZE;
const centerY = ((minY + maxY) / 2) * VOXEL_SIZE;
const centerZ = ((minZ + maxZ) / 2) * VOXEL_SIZE;

const catGroup = new THREE.Group();
const dummy = new THREE.Object3D();

for (const [colorKey, list] of grouped.entries()) {
  const mat = new THREE.MeshStandardMaterial({
    color: PALETTE[colorKey],
    roughness: colorKey === 'eye' || colorKey === 'eyeHighlight' ? 0.3 : 0.55,
    metalness: 0.04,
  });

  const mesh = new THREE.InstancedMesh(boxGeo, mat, list.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    dummy.position.set(
      v.x * VOXEL_SIZE - centerX,
      v.y * VOXEL_SIZE - centerY,
      v.z * VOXEL_SIZE - centerZ
    );
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  catGroup.add(mesh);
}

scene.add(catGroup);

const modelWidth = (maxX - minX + 1) * VOXEL_SIZE;
const modelHeight = (maxY - minY + 1) * VOXEL_SIZE;
const modelHalfDepth = ((maxZ - minZ + 1) * VOXEL_SIZE) / 2;

function setInitialCamera() {
  const vFov = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hFov = Math.atan(Math.tan(vFov) * camera.aspect);
  const distV = (modelHeight / 2) / Math.tan(vFov);
  const distH = (modelWidth / 2) / Math.tan(hFov);
  const dist = Math.max(distV, distH) * 1.15 + modelHalfDepth;
  camera.position.set(0, 0.1, dist);
  controls.update();
}

setInitialCamera();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
