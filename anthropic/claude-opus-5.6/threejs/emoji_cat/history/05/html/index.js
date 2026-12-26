import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- 基本設定 ----------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
document.body.style.cssText += ';margin:0;height:100%;overflow:hidden;';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe4ea');

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;

scene.add(new THREE.HemisphereLight('#ffffff', '#d9b48a', 1.25));
const key = new THREE.DirectionalLight('#fff6e6', 2.3);
key.position.set(-3.5, 5, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, {
  left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 1, far: 16
});
key.shadow.normalBias = 0.02;
key.shadow.radius = 4;
scene.add(key);
const fill = new THREE.DirectionalLight('#e4f0ff', 0.5);
fill.position.set(5, 0, 4);
scene.add(fill);
const rim = new THREE.DirectionalLight('#ffffff', 1.1);
rim.position.set(2, 4, -6);
scene.add(rim);

const cat = new THREE.Group();
cat.position.y = -0.3;
scene.add(cat);

// ---------- 配色・素材 ----------
const COLORS = {
  yellow: '#ffc42e',
  yellowDeep: '#c98208',
  pink: '#f79aa5',
  pinkDeep: '#c9606f',
  stripe: '#b9651b',
  nose: '#f27c8d',
  line: '#3b2920',
  whisker: '#65432c'
};

function woolMaterial(color = '#ffffff') {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.95,
    sheen: 0.3,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#fff0d0'),
    side: THREE.DoubleSide
  });
}

function addMesh(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  cat.add(mesh);
  return mesh;
}

// 再現性のある乱数
let seed = 20;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

// ---------- 頭の曲面 ----------
const A = 1.5;
const B = 1.28;
const C = 1.15;

function headPoint(u, v) {
  const p = -Math.PI / 2 + Math.PI * v;
  return new THREE.Vector3(
    A * Math.cos(p) * Math.sin(u),
    B * Math.sin(p),
    C * Math.cos(p) * Math.cos(u)
  );
}

function headNormal(p) {
  return new THREE.Vector3(p.x / (A * A), p.y / (B * B), p.z / (C * C)).normalize();
}

function headLevel(p) {
  return (p.x / A) ** 2 + (p.y / B) ** 2 + (p.z / C) ** 2;
}

// 正面の (x, y) を頭の表面へ投影し、法線方向へ浮かせる
function onFace(x, y, offset = 0) {
  const z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2));
  const p = new THREE.Vector3(x, y, z);
  return p.addScaledVector(headNormal(p), offset);
}

// ---------- 毛糸の形状 ----------
// 円周の継ぎ目にある重複頂点の法線をそろえる
function smoothSeam(geometry, rows, cols) {
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= rows; i++) {
    const first = i * (cols + 1);
    const last = first + cols;
    a.fromBufferAttribute(normals, first);
    b.fromBufferAttribute(normals, last);
    a.add(b).normalize();
    normals.setXYZ(first, a.x, a.y, a.z);
    normals.setXYZ(last, a.x, a.y, a.z);
  }
}

// 編み目の片側になる、撚り溝の入ったふっくらした粒
function createLobeGeometry() {
  const cols = 15;
  const rows = 11;
  const geometry = new THREE.SphereGeometry(1, cols, rows);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const angle = Math.atan2(z, x);
    const groove = 1 + 0.11 * Math.cos(3 * angle + 5.5 * y);
    position.setXYZ(i, x * groove, y, z * groove);
  }
  smoothSeam(geometry, rows, cols);
  return geometry;
}

// 撚りのある毛糸を曲線に沿って作る
function yarn(points, radius, color) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const length = curve.getLength();
  const segments = Math.max(16, Math.ceil(length / 0.018));
  const radial = 15;
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const center = curve.getPointAt(i / segments);
    const twist = (i / segments) * length * (0.95 / radius);
    for (let j = 0; j <= radial; j++) {
      const index = i * (radial + 1) + j;
      const groove = 1 + 0.15 * Math.cos((3 * j * Math.PI * 2) / radial + twist);
      vertex.fromBufferAttribute(position, index).sub(center).multiplyScalar(groove).add(center);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  smoothSeam(geometry, segments, radial);

  const material = woolMaterial(color);
  addMesh(geometry, material);
  for (const end of [points[0], points[points.length - 1]]) {
    const cap = addMesh(new THREE.SphereGeometry(radius * 1.04, 14, 10), material);
    cap.position.copy(end);
  }
}

// ---------- V字の編み目 ----------
const lobes = [];

function addStitch(center, right, up, normal, width, height, color, lift) {
  const tint = new THREE.Color(color).multiplyScalar(0.93 + random() * 0.1);
  const thickness = Math.max(width, 0.1) * 0.34;
  for (const side of [-1, 1]) {
    const direction = up.clone().multiplyScalar(0.9)
      .addScaledVector(right, side * 0.43)
      .addScaledVector(normal, -0.2)
      .normalize();
    const zAxis = normal.clone()
      .addScaledVector(direction, -normal.dot(direction))
      .normalize();
    const xAxis = new THREE.Vector3().crossVectors(direction, zAxis);
    const position = center.clone()
      .addScaledVector(right, side * width * 0.25)
      .addScaledVector(normal, lift);
    const matrix = new THREE.Matrix4()
      .makeBasis(xAxis, direction, zAxis)
      .scale(new THREE.Vector3(width * 0.29, height * 0.86, thickness))
      .setPosition(position);
    lobes.push({ matrix, color: tint });
  }
}

// 曲面 P(u, v) に編み目を敷き詰める
function knit(P, { rows, gauge, u0, u1, closed, color, skip }) {
  const epsilon = 0.001;
  const span = u1 - u0;
  for (let row = 0; row < rows; row++) {
    const v = (row + 0.5) / rows;

    let length = 0;
    let previous = P(u0, v);
    for (let i = 1; i <= 40; i++) {
      const next = P(u0 + (span * i) / 40, v);
      length += next.distanceTo(previous);
      previous = next;
    }
    const count = closed
      ? Math.max(4, Math.round(length / gauge / 4) * 4)
      : Math.max(1, Math.round(length / gauge));

    for (let i = 0; i < count; i++) {
      const u = u0 + (span * (closed ? i : i + 0.5)) / count;
      const center = P(u, v);
      if (skip && skip(center)) continue;
      const right = P(u + epsilon, v).sub(P(u - epsilon, v)).divideScalar(2 * epsilon);
      const up = P(u, v + epsilon).sub(P(u, v - epsilon)).divideScalar(2 * epsilon);
      const width = (right.length() * span) / count;
      const height = up.length() / rows;
      right.normalize();
      up.normalize();
      const normal = new THREE.Vector3().crossVectors(right, up).normalize();
      addStitch(center, right, up, normal, width, height, color, 0.025);
    }
  }
}

// 編み目の隙間から見える下地
function underlay(P, u0, u1, color) {
  const nu = 64;
  const nv = 32;
  const positions = [];
  const indices = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = P(u0 + ((u1 - u0) * i) / nu, j / nv);
      positions.push(p.x, p.y, p.z);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        const b = a + 1;
        const d = a + nu + 1;
        const c = d + 1;
        indices.push(a, b, c, a, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  addMesh(geometry, woolMaterial(color));
}

// ---------- 丸顔 ----------
underlay(headPoint, -Math.PI, Math.PI, COLORS.yellowDeep);
knit(headPoint, {
  rows: 28, gauge: 0.19, u0: 0, u1: Math.PI * 2, closed: true, color: COLORS.yellow
});

// ---------- 三角の耳 ----------
for (const side of [-1, 1]) {
  const transform = new THREE.Matrix4()
    .makeRotationZ(-side * 0.38)
    .setPosition(side * 0.8, 0.74, -0.05);

  const localEar = (u, v) => {
    const taper = Math.pow(Math.max(0, 1 - v), 0.75);
    return new THREE.Vector3(
      0.56 * taper * Math.sin(u),
      1.25 * v,
      0.3 * taper * Math.cos(u)
    );
  };
  const ear = (u, v) => localEar(u, v).applyMatrix4(transform);
  const innerEar = (u, v) => {
    const p = localEar(u, 0.12 + 0.72 * v);
    p.z += 0.085;
    return p.applyMatrix4(transform);
  };
  const hidden = (p) => headLevel(p) < 0.9;

  underlay(ear, -Math.PI, Math.PI, COLORS.yellowDeep);
  knit(ear, {
    rows: 9, gauge: 0.18, u0: 0, u1: Math.PI * 2, closed: true,
    color: COLORS.yellow, skip: hidden
  });

  underlay(innerEar, -0.67, 0.67, COLORS.pinkDeep);
  knit(innerEar, {
    rows: 7, gauge: 0.15, u0: -0.67, u1: 0.67, closed: false,
    color: COLORS.pink, skip: hidden
  });
}

// ---------- 額の縞(盛り上がった鎖状の編み目) ----------
function stripe(xTop, yTop, xBottom, yBottom, count) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = THREE.MathUtils.lerp(xTop, xBottom, t);
    const y = THREE.MathUtils.lerp(yTop, yBottom, t);
    const center = onFace(x, y);
    const normal = headNormal(center);
    const dx = (xTop - xBottom) * 0.01;
    const dy = (yTop - yBottom) * 0.01;
    const up = onFace(x + dx, y + dy).sub(center);
    up.addScaledVector(normal, -up.dot(normal)).normalize();
    const right = new THREE.Vector3().crossVectors(up, normal).normalize();
    const width = THREE.MathUtils.lerp(0.22, 0.14, t);
    addStitch(center, right, up, normal, width, 0.16, COLORS.stripe, 0.13);
  }
}
stripe(0, 1.1, 0, 0.54, 6);
stripe(-0.36, 1.03, -0.29, 0.66, 4);
stripe(0.36, 1.03, 0.29, 0.66, 4);

// ---------- 編み目をまとめて描画 ----------
const stitches = new THREE.InstancedMesh(createLobeGeometry(), woolMaterial(), lobes.length);
lobes.forEach((lobe, i) => {
  stitches.setMatrixAt(i, lobe.matrix);
  stitches.setColorAt(i, lobe.color);
});
stitches.castShadow = true;
stitches.receiveShadow = true;
cat.add(stitches);

// ---------- 黒い目(ぬいぐるみ用のボタン目) ----------
const eyeMaterial = new THREE.MeshPhysicalMaterial({
  color: '#0b0a0c', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08
});
const shineMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const forward = new THREE.Vector3(0, 0, 1);

for (const side of [-1, 1]) {
  const x = side * 0.55;
  const y = 0.1;
  const orientation = new THREE.Quaternion()
    .setFromUnitVectors(forward, headNormal(onFace(x, y)));

  const eye = addMesh(new THREE.SphereGeometry(1, 40, 28), eyeMaterial);
  eye.scale.set(0.165, 0.215, 0.1);
  eye.position.copy(onFace(x, y, 0.125));
  eye.quaternion.copy(orientation);

  const shine = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), shineMaterial);
  shine.scale.set(0.038, 0.046, 0.014);
  shine.position.set(-0.05, 0.08, 0.087)
    .applyQuaternion(orientation)
    .add(eye.position);
  shine.quaternion.copy(orientation);
  cat.add(shine);
}

// ---------- 小さな鼻(横糸を重ねた逆三角形) ----------
const nosePad = addMesh(new THREE.SphereGeometry(1, 24, 16), woolMaterial(COLORS.nose));
nosePad.scale.set(0.12, 0.1, 0.07);
nosePad.position.copy(onFace(0, -0.23, 0.11));
nosePad.quaternion.setFromUnitVectors(forward, headNormal(onFace(0, -0.23)));

for (let i = 0; i < 5; i++) {
  const y = -0.15 - i * 0.05;
  const half = 0.17 * (1 - i / 5) + 0.015;
  yarn([
    onFace(-half, y, 0.15),
    onFace(0, y, 0.185),
    onFace(half, y, 0.15)
  ], 0.036, COLORS.nose);
}

// ---------- ω形の口 ----------
yarn([
  onFace(0, -0.37, 0.15),
  onFace(0, -0.41, 0.15),
  onFace(0, -0.45, 0.15)
], 0.035, COLORS.line);

for (const side of [-1, 1]) {
  yarn([
    [0, -0.45], [0.05, -0.55], [0.16, -0.61], [0.28, -0.57], [0.34, -0.46]
  ].map(([x, y]) => onFace(side * x, y, 0.15)), 0.035, COLORS.line);
}

// ---------- 左右のひげ ----------
for (const side of [-1, 1]) {
  for (const [startY, endY] of [[-0.1, 0.1], [-0.27, -0.29], [-0.44, -0.68]]) {
    const at = (t) => THREE.MathUtils.lerp(startY, endY, t);
    yarn([
      onFace(side * 0.87, startY, 0.14),
      onFace(side * 1.14, at(0.2), 0.17),
      new THREE.Vector3(side * 1.56, at(0.55), 0.58),
      new THREE.Vector3(side * 2.12, endY, 0.45)
    ], 0.034, COLORS.whisker);
  }
}

// ---------- 画面への収まりとリサイズ ----------
let fitDistance = 0;

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const nextDistance = Math.max(1.82 / tangent, 2.27 / (tangent * camera.aspect)) + 0.5;

  // 回転方向とズーム倍率を保ったまま距離を補正する
  controls.minDistance = Math.min(3, nextDistance * 0.5);
  controls.maxDistance = nextDistance * 2.5;
  camera.far = nextDistance * 4 + 10;
  camera.updateProjectionMatrix();
  if (fitDistance === 0) {
    camera.position.set(0, 0, nextDistance);
  } else {
    camera.position.sub(controls.target)
      .multiplyScalar(nextDistance / fitDistance)
      .add(controls.target);
  }
  fitDistance = nextDistance;
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
