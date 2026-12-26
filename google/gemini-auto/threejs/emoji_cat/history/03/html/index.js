import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f6f9);

const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.5, 42);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1, 0);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
dirLight.position.set(16, 28, 32);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 100;
const d = 22;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0xfff5e0, 0.45);
rimLight.position.set(-20, 12, -22);
scene.add(rimLight);

// Palette matching 🐱 emoji
const PALETTE = {
  yellow: 0xffcc4d,
  yellowDark: 0xf4ab26,
  brown: 0x99571d,
  pink: 0xf4900c,
  earPink: 0xff85a2,
  nosePink: 0xea596e,
  black: 0x292f33,
};

const materials = {};
for (const [key, hex] of Object.entries(PALETTE)) {
  materials[key] = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.48,
    metalness: 0.04,
  });
}

// Voxel storage using integer grid coordinates
const voxelSize = 1.0;
const boxGeo = new THREE.BoxGeometry(voxelSize * 0.96, voxelSize * 0.96, voxelSize * 0.96);
const voxelMap = new Map();

function setVoxel(x, y, z, colorKey) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iz = Math.round(z);
  voxelMap.set(`${ix},${iy},${iz}`, { x: ix, y: iy, z: iz, colorKey });
}

function getVoxel(x, y, z) {
  return voxelMap.get(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
}

// 1. Round Yellow Cat Head (slightly wider ellipsoid in voxel space)
const rx = 10.5;
const ry = 9.2;
const rz = 8.2;

for (let x = -11; x <= 11; x++) {
  for (let y = -10; y <= 10; y++) {
    for (let z = -9; z <= 9; z++) {
      // Slightly flatten cheeks at lower half for classic emoji silhouette
      const cheekFactor = y < 0 ? 1.04 : 0.98;
      const nx = x / (rx * cheekFactor);
      const ny = y / ry;
      const nz = z / rz;
      if (nx * nx + ny * ny + nz * nz <= 1.0) {
        setVoxel(x, y, z, 'yellow');
      }
    }
  }
}

// Helper to find front-most Z surface at (x, y)
function getFrontZ(x, y) {
  for (let z = 12; z >= -12; z--) {
    if (getVoxel(x, y, z)) return z;
  }
  return 0;
}

// 2. Triangular Ears (left and right)
for (const side of [-1, 1]) {
  for (let h = 0; h <= 6; h++) {
    const halfWidth = Math.max(0, Math.floor((6 - h) * 0.68));
    const cx = side * (6 + Math.floor(h * 0.15));
    const cy = 7 + h;
    for (let dx = -halfWidth; dx <= halfWidth; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const vx = cx + dx;
        const vy = cy;
        const vz = dz;
        // Inner pink ear on front face
        const isInner =
          dz === 2 &&
          h >= 1 &&
          h <= 4 &&
          Math.abs(dx) <= Math.max(0, halfWidth - 1);
        setVoxel(vx, vy, vz, isInner ? 'earPink' : 'yellow');
      }
    }
  }
}

// 3. Forehead Stripes (3 vertical brown stripes at top center)
const stripeXs = [-2, 0, 2];
for (const sx of stripeXs) {
  const yStart = sx === 0 ? 5 : 5;
  const yEnd = sx === 0 ? 8 : 7;
  for (let y = yStart; y <= yEnd; y++) {
    const fz = getFrontZ(sx, y);
    if (fz > 0) {
      setVoxel(sx, y, fz + 1, 'brown');
    }
  }
}

// 4. Side Cheek Stripes (2 short brown stripes on each side edge)
for (const side of [-1, 1]) {
  for (const sy of [1, -1]) {
    for (let step = 0; step < 2; step++) {
      const targetX = side * (10 - step);
      const fz = getFrontZ(targetX, sy);
      if (fz > 0) {
        setVoxel(targetX, sy, fz + 1, 'brown');
      }
      // Also wrap slightly around the side contour
      setVoxel(side * 11, sy, 1 - step, 'brown');
    }
  }
}

// 5. Eyes (expressive tall dark voxel ovals on left and right)
for (const side of [-1, 1]) {
  const eyeCenterX = side * 4;
  const eyeCoords = [
    [eyeCenterX, 2],
    [eyeCenterX, 1],
    [eyeCenterX, 0],
    [eyeCenterX - side, 1],
  ];
  for (const [ex, ey] of eyeCoords) {
    const fz = getFrontZ(ex, ey);
    setVoxel(ex, ey, fz + 1, 'black');
  }
}

// 6. Small Pink Triangle Nose
const noseCoords = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [0, -2],
];
for (const [nx, ny] of noseCoords) {
  const fz = getFrontZ(nx, ny);
  setVoxel(nx, ny, fz + 1, 'nosePink');
}

// 7. ω-Shaped Mouth (placed proud on the front surface)
const mouthCoords = [
  // Center vertical stem from nose
  [0, -3],
  // Left curve of ω
  [-1, -4],
  [-2, -5],
  [-3, -4],
  // Right curve of ω
  [1, -4],
  [2, -5],
  [3, -4],
];
for (const [mx, my] of mouthCoords) {
  const fz = getFrontZ(mx, my);
  setVoxel(mx, my, fz + 1, 'black');
}

// 8. Whiskers (2 rows extending outward on left and right, clear of the face)
for (const side of [-1, 1]) {
  // Upper whisker (angled slightly up)
  const upperWhisker = [
    [side * 8, -1, 7],
    [side * 9, -1, 6],
    [side * 10, 0, 5],
    [side * 11, 0, 4],
    [side * 12, 0, 4],
    [side * 13, 1, 3],
    [side * 14, 1, 3],
  ];
  // Lower whisker (angled slightly down)
  const lowerWhisker = [
    [side * 8, -3, 7],
    [side * 9, -3, 6],
    [side * 10, -4, 5],
    [side * 11, -4, 4],
    [side * 12, -4, 4],
    [side * 13, -5, 3],
    [side * 14, -5, 3],
  ];

  for (const [wx, wy, wz] of [...upperWhisker, ...lowerWhisker]) {
    // Ensure whisker never sinks inside the yellow face
    const surfaceZ = getFrontZ(wx, wy);
    const finalZ = surfaceZ > 0 ? Math.max(wz, surfaceZ + 1) : wz;
    setVoxel(wx, wy, finalZ, 'black');
  }
}

// Group voxels by color and build InstancedMeshes for crisp, fast rendering
const catGroup = new THREE.Group();
const groupedVoxels = {};

for (const voxel of voxelMap.values()) {
  if (!groupedVoxels[voxel.colorKey]) {
    groupedVoxels[voxel.colorKey] = [];
  }
  groupedVoxels[voxel.colorKey].push(voxel);
}

const dummy = new THREE.Object3D();

for (const [colorKey, list] of Object.entries(groupedVoxels)) {
  const instMesh = new THREE.InstancedMesh(boxGeo, materials[colorKey], list.length);
  instMesh.castShadow = true;
  instMesh.receiveShadow = true;

  list.forEach((v, idx) => {
    dummy.position.set(v.x * voxelSize, v.y * voxelSize, v.z * voxelSize);
    dummy.updateMatrix();
    instMesh.setMatrixAt(idx, dummy.matrix);
  });

  instMesh.instanceMatrix.needsUpdate = true;
  catGroup.add(instMesh);
}

scene.add(catGroup);

// Responsive resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();
