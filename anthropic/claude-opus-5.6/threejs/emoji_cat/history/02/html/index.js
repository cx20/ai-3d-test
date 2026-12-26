import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- 基本設定 ----------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color('#dceff5');

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;

scene.add(new THREE.HemisphereLight('#ffffff', '#ffe2b8', 1.55));
const keyLight = new THREE.DirectionalLight('#fff8ea', 1.75);
keyLight.position.set(-2.5, 4, 5);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight('#ffffff', 0.45);
fillLight.position.set(4, 0.5, 2);
scene.add(fillLight);
const backLight = new THREE.DirectionalLight('#ffffff', 0.9);
backLight.position.set(1, 3, -5);
scene.add(backLight);

const cat = new THREE.Group();
cat.position.y = -0.165;
scene.add(cat);

const COLORS = {
  fur: new THREE.Color('#ffc52e'),
  muzzle: new THREE.Color('#ffd768'),
  stripe: new THREE.Color('#c9651b'),
  innerEar: new THREE.Color('#f58f93'),
  eye: new THREE.Color('#17120f'),
  nose: new THREE.Color('#e9637c'),
  line: new THREE.Color('#4a2a1c')
};

// ---------- ユーティリティ ----------
let seed = 20240607;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const { smoothstep, lerp } = THREE.MathUtils;

// ---------- 顔の曲面(楕円体 + 口元のふくらみ) ----------
const A = 1.3;
const B = 1.1;
const C = 0.95;
const MUZZLE = { y: -0.33, sx: 0.4, sy: 0.24, h: 0.1 };

function bump(x, y) {
  const u = x / MUZZLE.sx;
  const v = (y - MUZZLE.y) / MUZZLE.sy;
  return MUZZLE.h * Math.exp(-(u * u + v * v));
}

function headPoint(dir) {
  const p = new THREE.Vector3(dir.x * A, dir.y * B, dir.z * C);
  if (dir.z > 0) p.z += bump(p.x, p.y);
  return p;
}

function headNormal(p) {
  let gx = p.x / (A * A);
  let gy = p.y / (B * B);
  let gz = p.z / (C * C);
  if (p.z > 0) {
    const b = bump(p.x, p.y);
    gz = Math.max(0, p.z - b) / (C * C);
    gx += gz * b * (2 * p.x) / (MUZZLE.sx * MUZZLE.sx);
    gy += gz * b * (2 * (p.y - MUZZLE.y)) / (MUZZLE.sy * MUZZLE.sy);
  }
  return new THREE.Vector3(gx, gy, gz).normalize();
}

// 正面の (x, y) に対応する曲面上の点を、法線方向に offset だけ浮かせて返す
function onFace(x, y, offset = 0) {
  const q = Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2);
  const p = new THREE.Vector3(x, y, C * Math.sqrt(q) + bump(x, y));
  return p.addScaledVector(headNormal(p), offset);
}

// ---------- 額の縞 ----------
const STRIPES = [
  { x0: 0, y0: 0.5, x1: 0, y1: 1.12, w: 0.068 },
  { x0: 0.25, y0: 0.6, x1: 0.36, y1: 1.1, w: 0.06 },
  { x0: -0.25, y0: 0.6, x1: -0.36, y1: 1.1, w: 0.06 }
];

function isStripe(p) {
  if (p.z < -0.35 || p.y < 0.4) return false;
  return STRIPES.some((s) => {
    const dx = s.x1 - s.x0;
    const dy = s.y1 - s.y0;
    const t = THREE.MathUtils.clamp(
      ((p.x - s.x0) * dx + (p.y - s.y0) * dy) / (dx * dx + dy * dy), 0, 1
    );
    const distance = Math.hypot(p.x - s.x0 - dx * t, p.y - s.y0 - dy * t);
    return distance < s.w * (0.4 + 0.6 * smoothstep(t, 0, 0.45));
  });
}

function headColor(p) {
  if (isStripe(p)) return COLORS.stripe.clone();
  const m = p.z > 0 ? bump(p.x, p.y) / MUZZLE.h : 0;
  return COLORS.fur.clone().lerp(COLORS.muzzle, m);
}

// ---------- 顔の下地 ----------
{
  const geometry = new THREE.SphereGeometry(1, 128, 96);
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3);
  const dir = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    dir.fromBufferAttribute(position, i).normalize();
    const p = headPoint(dir);
    const n = headNormal(p);
    position.setXYZ(i, p.x, p.y, p.z);
    normal.setXYZ(i, n.x, n.y, n.z);
    headColor(p).multiplyScalar(0.82).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  cat.add(new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ vertexColors: true })
  ));
}

// ---------- 耳 ----------
const EAR = { w: 0.42, h: 0.95, d: 0.2 };

// v: 根元0→先端1 / a: 断面の角度(sin > 0 が正面のくぼんだ側)
function earPoint(v, a) {
  const w = EAR.w * Math.pow(Math.max(0, 1 - v), 0.72);
  const d = EAR.d * Math.pow(Math.max(0, 1 - v), 0.6);
  const s = Math.sin(a);
  const z = s > 0 ? d * (0.45 * s - 0.9 * s ** 4) : d * s;
  return new THREE.Vector3(w * Math.cos(a), EAR.h * v, z);
}

function earFrame(v, a) {
  const e = 0.004;
  const vv = Math.min(v, 0.985);
  const along = earPoint(vv + e, a).sub(earPoint(vv - e, a)).normalize();
  const around = earPoint(vv, a + e).sub(earPoint(vv, a - e));
  const normal = new THREE.Vector3().crossVectors(along, around).normalize();
  return { along, normal };
}

const isInnerEar = (v, a) => Math.sin(a) > 0.6 + 0.12 * v && v < 0.8;

const earMatrices = [-1, 1].map((side) =>
  new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0, side * 0.18, -side * 0.42, 'ZYX'))
    .setPosition(side * 0.78, 0.6, 0.05)
);

{
  const rows = 40;
  const cols = 72;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const v = i / rows;
      const a = -Math.PI / 2 + (j / cols) * Math.PI * 2;
      const color = (isInnerEar(v, a) ? COLORS.innerEar : COLORS.fur)
        .clone().multiplyScalar(0.84);
      positions.push(...earPoint(v, a).toArray());
      normals.push(...earFrame(v, a).normal.toArray());
      colors.push(color.r, color.g, color.b);
      if (i < rows && j < cols) {
        const p = i * (cols + 1) + j;
        const q = p + cols + 1;
        indices.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide
  });
  for (const matrix of earMatrices) {
    const ear = new THREE.Mesh(geometry, material);
    ear.applyMatrix4(matrix);
    cat.add(ear);
  }
}

// ---------- 目・鼻(曲面に沿うドーム) ----------
const EYE = { x: 0.47, y: 0.1, rx: 0.125, ry: 0.165, h: 0.1 };
const NOSE = { x: 0, y: -0.17, rx: 0.105, ry: 0.07, h: 0.105 };

function createDome({ x, y, rx, ry, h }, outline = () => 1) {
  const rings = 20;
  const segments = 56;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rings; i++) {
    const r = Math.sin((i / rings) * Math.PI / 2);
    const offset = -0.012 + (h + 0.012) * Math.sqrt(Math.max(0, 1 - r ** 2.5));
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      const k = r * outline(a);
      const p = onFace(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, offset);
      positions.push(p.x, p.y, p.z);
      if (i < rings) {
        const j2 = (j + 1) % segments;
        const p0 = i * segments + j;
        const p1 = i * segments + j2;
        const q0 = p0 + segments;
        const q1 = p1 + segments;
        if (i > 0) indices.push(p0, q1, p1);
        indices.push(p0, q0, q1);
      }
    }
  }
  // 中心の重複頂点を1つにまとめ、法線を滑らかにする
  const merged = indices.map((index) => (index < segments ? 0 : index));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(merged);
  geometry.computeVertexNormals();
  return geometry;
}

const eyeMaterial = new THREE.MeshStandardMaterial({
  color: COLORS.eye,
  roughness: 0.22
});
const shineMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const zAxis = new THREE.Vector3(0, 0, 1);

for (const side of [-1, 1]) {
  const eye = { ...EYE, x: EYE.x * side };
  cat.add(new THREE.Mesh(createDome(eye), eyeMaterial));

  const sx = eye.x - 0.035;
  const sy = eye.y + 0.065;
  const shine = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), shineMaterial);
  shine.position.copy(onFace(sx, sy, EYE.h * 0.95));
  shine.quaternion.setFromUnitVectors(zAxis, headNormal(onFace(sx, sy)));
  shine.scale.set(0.03, 0.036, 0.014);
  cat.add(shine);
}

cat.add(new THREE.Mesh(
  createDome(NOSE, (a) => 1 + 0.16 * Math.cos(3 * (a + Math.PI / 2))),
  new THREE.MeshStandardMaterial({ color: COLORS.nose, roughness: 0.38 })
));

// ---------- ω形の口 ----------
const mouthPaths = [[[0, -0.225], [0, -0.26], [0, -0.295], [0, -0.325]]];
for (const side of [-1, 1]) {
  const path = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI + (i / 20) * Math.PI;
    path.push([side * (0.145 + 0.145 * Math.cos(a)), -0.325 + 0.115 * Math.sin(a)]);
  }
  mouthPaths.push(path);
}

const lineMaterial = new THREE.MeshStandardMaterial({
  color: COLORS.line,
  roughness: 0.5
});
const MOUTH_RADIUS = 0.024;
const MOUTH_OFFSET = 0.042;
const capGeometry = new THREE.SphereGeometry(MOUTH_RADIUS, 16, 12);

for (const path of mouthPaths) {
  const points = path.map(([x, y]) => onFace(x, y, MOUTH_OFFSET));
  const curve = new THREE.CatmullRomCurve3(points);
  cat.add(new THREE.Mesh(
    new THREE.TubeGeometry(curve, 56, MOUTH_RADIUS, 12, false),
    lineMaterial
  ));
  for (const point of [points[0], points[points.length - 1]]) {
    const cap = new THREE.Mesh(capGeometry, lineMaterial);
    cap.position.copy(point);
    cat.add(cap);
  }
}

// ---------- ひげ(先細りのチューブ) ----------
function createTaperedTube(curve, r0, r1, segments = 48, sides = 10) {
  const geometry = new THREE.TubeGeometry(curve, segments, 1, sides, false);
  const position = geometry.attributes.position;
  const center = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, center);
    const radius = lerp(r0, r1, t);
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      p.fromBufferAttribute(position, index)
        .sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(index, p.x, p.y, p.z);
    }
  }
  return geometry;
}

const WHISKERS = [
  { y: -0.19, tipX: 1.74, tipY: -0.04 },
  { y: -0.31, tipX: 1.79, tipY: -0.34 },
  { y: -0.43, tipX: 1.7, tipY: -0.65 }
];

for (const side of [-1, 1]) {
  for (const w of WHISKERS) {
    const root = onFace(side * 0.67, w.y, -0.01);
    const lift = root.clone().addScaledVector(headNormal(onFace(side * 0.67, w.y)), 0.22);
    const middle = new THREE.Vector3(side * 1.25, lerp(w.y, w.tipY, 0.5) + 0.06, 0.88);
    const tip = new THREE.Vector3(side * w.tipX, w.tipY, 0.58);
    const curve = new THREE.CubicBezierCurve3(root, lift, middle, tip);
    cat.add(new THREE.Mesh(createTaperedTube(curve, 0.018, 0.005), lineMaterial));
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), lineMaterial);
    end.position.copy(tip);
    cat.add(end);
  }
}

// ---------- 毛1本の形(反りのある細い円錐) ----------
function createHairGeometry() {
  const sides = 3;
  const levels = [0, 0.35, 0.7];
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const addVertex = (x, y, z, nx) => {
    positions.push(x, y, z);
    // 不均等スケール時に法線が横へ倒れすぎないよう x 成分を抑える
    normals.push(nx * 0.07, 0.2, 0.85);
    const shade = lerp(0.68, 1.1, Math.pow(y, 0.7));
    colors.push(shade, shade, shade);
  };

  for (const t of levels) {
    const r = Math.pow(1 - t, 0.65);
    const bow = 0.16 * Math.sin(Math.PI * t);
    for (let j = 0; j < sides; j++) {
      const a = Math.PI / 2 + (j / sides) * Math.PI * 2;
      addVertex(Math.cos(a) * r, t, bow + Math.sin(a) * r * 0.06, Math.cos(a));
    }
  }
  addVertex(0, 1, 0, 0);

  for (let i = 0; i < levels.length; i++) {
    for (let j = 0; j < sides; j++) {
      const p = i * sides + j;
      const q = i * sides + ((j + 1) % sides);
      if (i === levels.length - 1) {
        indices.push(p, levels.length * sides, q);
      } else {
        indices.push(p, p + sides, q, q, p + sides, q + sides);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

// ---------- 毛並み ----------
const HEAD_HAIRS = 44000;
const EAR_HAIRS = 6000;
const fur = new THREE.InstancedMesh(
  createHairGeometry(),
  new THREE.MeshLambertMaterial({ vertexColors: true }),
  HEAD_HAIRS + EAR_HAIRS * 2
);
fur.frustumCulled = false;
let hairCount = 0;

const mouthPoints = mouthPaths.flat();

// 目・鼻・口を毛が覆わないようにする領域判定
function coversFeature(p) {
  if (p.z < 0) return false;
  const ex = (Math.abs(p.x) - EYE.x) / (EYE.rx + 0.007);
  const ey = (p.y - EYE.y) / (EYE.ry + 0.007);
  if (ex * ex + ey * ey < 1) return true;
  const nx = (p.x - NOSE.x) / (NOSE.rx + 0.014);
  const ny = (p.y - NOSE.y) / (NOSE.ry + 0.014);
  if (nx * nx + ny * ny < 1) return true;
  if (Math.abs(p.x) > 0.36 || p.y > -0.17 || p.y < -0.5) return false;
  return mouthPoints.some(([x, y]) => Math.hypot(p.x - x, p.y - y) < 0.04);
}

const basisX = new THREE.Vector3();
const basisZ = new THREE.Vector3();
const hairDir = new THREE.Vector3();
const sample = new THREE.Vector3();
const hairMatrix = new THREE.Matrix4();
const hairScale = new THREE.Vector3();

function addHair(root, normal, flow, length, width, lift, color, avoidFeatures) {
  hairDir.copy(flow).addScaledVector(normal, lift).normalize();

  if (avoidFeatures) {
    let fits = false;
    for (const ratio of [1, 0.6, 0.35]) {
      const l = length * ratio;
      fits = [0, 0.5, 1].every((t) =>
        !coversFeature(sample.copy(root).addScaledVector(hairDir, l * t))
      );
      if (fits) {
        length = l;
        break;
      }
    }
    if (!fits) return;
  }

  basisX.crossVectors(hairDir, normal).normalize();
  basisZ.crossVectors(basisX, hairDir);
  hairMatrix.makeBasis(basisX, hairDir, basisZ);
  hairMatrix.scale(hairScale.set(width, length, length));
  hairMatrix.setPosition(
    root.x - normal.x * 0.006,
    root.y - normal.y * 0.006,
    root.z - normal.z * 0.006
  );
  fur.setMatrixAt(hairCount, hairMatrix);
  fur.setColorAt(hairCount, color);
  hairCount++;
}

// 顔:鼻から外側へ放射状に流れる毛
{
  const noseCenter = onFace(0, NOSE.y);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dir = new THREE.Vector3();
  const flow = new THREE.Vector3();
  for (let i = 0; i < HEAD_HAIRS; i++) {
    const y = 1 - (2 * (i + 0.5)) / HEAD_HAIRS;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    dir.set(
      Math.cos(a) * r + (random() - 0.5) * 0.018,
      y + (random() - 0.5) * 0.018,
      Math.sin(a) * r + (random() - 0.5) * 0.018
    ).normalize();

    const root = headPoint(dir);
    const normal = headNormal(root);
    const distance = root.distanceTo(noseCenter);

    flow.copy(root).sub(noseCenter);
    flow.addScaledVector(normal, -flow.dot(normal));
    if (flow.lengthSq() < 1e-5) {
      flow.set(0, -1, 0).addScaledVector(normal, normal.y);
    }
    flow.normalize();

    const wave = 0.26 * Math.sin(root.x * 5.2 + root.y * 3.1)
      * Math.cos(root.y * 4.3 - root.z * 2.7);
    flow.applyAxisAngle(normal, wave + (random() - 0.5) * 0.55);

    const length = lerp(0.065, 0.145, smoothstep(distance, 0.2, 0.95))
      * (0.78 + random() * 0.44);
    const color = headColor(root).multiplyScalar(0.88 + random() * 0.2);
    addHair(
      root, normal, flow, length,
      0.0105 + random() * 0.005,
      0.42 + random() * 0.32,
      color, true
    );
  }
}

// 耳:根元から先端へ流れる毛。内側は短いピンクの毛
for (const matrix of earMatrices) {
  let made = 0;
  while (made < EAR_HAIRS) {
    const v = random() * 0.985;
    if (random() > Math.pow(1 - v, 0.6) + 0.08) continue;
    made++;

    const a = random() * Math.PI * 2;
    const root = earPoint(v, a).applyMatrix4(matrix);
    const inside = (root.x / A) ** 2 + (root.y / B) ** 2 + (root.z / C) ** 2;
    if (inside < 0.97) continue;

    const { along, normal } = earFrame(v, a);
    normal.transformDirection(matrix);
    const flow = along.transformDirection(matrix);
    flow.applyAxisAngle(normal, (random() - 0.5) * 0.6);

    const inner = isInnerEar(v, a);
    const color = (inner ? COLORS.innerEar : COLORS.fur)
      .clone().multiplyScalar(0.88 + random() * 0.2);
    addHair(
      root, normal, flow,
      (inner ? 0.07 : 0.105) * (0.75 + random() * 0.5),
      0.009 + random() * 0.004,
      0.32 + random() * 0.3,
      color, false
    );
  }
}

fur.count = hairCount;
fur.instanceMatrix.needsUpdate = true;
fur.instanceColor.needsUpdate = true;
cat.add(fur);

// ---------- 画面サイズに合わせて耳とひげの先まで収める ----------
const HALF_WIDTH = 1.84;
const HALF_HEIGHT = 1.42;
let fitDistance = 0;

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const next = Math.max(HALF_HEIGHT / tan, HALF_WIDTH / (tan * camera.aspect)) * 1.04 + 0.6;

  controls.minDistance = Math.min(2.6, next * 0.5);
  controls.maxDistance = next * 2.5;
  camera.far = next * 4;
  camera.updateProjectionMatrix();

  if (fitDistance === 0) {
    camera.position.set(0, 0, next);
  } else {
    // 現在の回転とズーム比率を保ったまま距離を調整
    camera.position.sub(controls.target)
      .multiplyScalar(next / fitDistance)
      .add(controls.target);
  }
  fitDistance = next;
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
