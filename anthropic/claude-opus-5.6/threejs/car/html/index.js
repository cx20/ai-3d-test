import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// 座標系: +X = 車の前方, +Y = 上, ±Z = 左右。単位はメートル。
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const BG = new THREE.Color(0xcdd4dc);
const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200);

/* ---------- 数学ヘルパー ---------- */
const { lerp, clamp, smoothstep, degToRad: rad } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sgnPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

function spline(pts) {
  const last = pts.length - 1;
  const m = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(last, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[last][0]) return pts[last][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0];
    const t = (x - pts[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i]
      + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/* ---------- 環境マップ (スタジオ照明) ---------- */
function createEnvironment() {
  const env = new THREE.Scene();
  const dome = new THREE.SphereGeometry(20, 48, 32);
  const pos = dome.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / 20;
    const c = h < 0
      ? lerp(0.42, 0.2, Math.min(1, -h * 3))
      : lerp(0.62, 0.2, Math.min(1, h * 1.5));
    colors.push(c * 0.95, c, c * 1.07);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  env.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide,
  })));
  const panel = (w, h, x, y, z, power) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(power, power, power), side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  panel(11, 4, 0, 11, 0.01, 7);
  panel(14, 2, 0, 5, 12, 6);
  panel(14, 2, 0, 5, -12, 5);
  panel(7, 2.5, 13, 5, 0, 4);
  panel(7, 2.5, -13, 5, 0, 4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  return texture;
}
scene.environment = createEnvironment();

const sun = new THREE.DirectionalLight(0xfff4e6, 2);
sun.position.set(3.5, 7, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -3.8, right: 3.8, top: 3.8, bottom: -3.8, near: 1, far: 18,
});
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 5;
scene.add(sun);

/* ---------- マテリアル ---------- */
const std = (color, roughness, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const DS = { side: THREE.DoubleSide };
const glow = (color, power) =>
  std(0x111111, 0.3, 0, { emissive: color, emissiveIntensity: power });

const M = {
  paint: phys({
    color: 0x0a55a0, metalness: 0.5, roughness: 0.33,
    clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide,
  }),
  glass: phys({
    color: 0x0c1419, roughness: 0.03, transparent: true, opacity: 0.6,
    envMapIntensity: 1.5, depthWrite: false,
  }),
  lens: phys({
    color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.16,
    envMapIntensity: 1.6, depthWrite: false,
  }),
  gloss: phys({ color: 0x07080a, roughness: 0.18, clearcoat: 1 }),
  plastic: std(0x15171a, 0.65),
  under: std(0x08090a, 0.95, 0, DS),
  seam: std(0x030405, 0.9, 0, DS),
  chrome: std(0xdfe4e8, 0.13, 1),
  alloy: std(0xc3c9cf, 0.24, 1),
  barrel: std(0x43484e, 0.35, 0.9, DS),
  rubber: std(0x141415, 0.85, 0, DS),
  disc: std(0x8d9195, 0.38, 1),
  caliper: phys({ color: 0xc41a10, roughness: 0.35, clearcoat: 1 }),
  interior: std(0x1b1d21, 0.85, 0, DS),
  seat: std(0x554a42, 0.75),
  plate: std(0xe9ebe8, 0.5),
  redLens: phys({ color: 0x4a0206, roughness: 0.12, clearcoat: 1 }),
  white: glow(0xe9f4ff, 2.6),
  red: glow(0xff0a10, 2.3),
  amber: glow(0xff7a08, 0.9),
};

const car = new THREE.Group();
scene.add(car);

function add(geometry, material, parent = car) {
  const mesh = new THREE.Mesh(geometry, material);
  const clear = material === M.glass || material === M.lens;
  mesh.castShadow = !clear;
  mesh.receiveShadow = !clear;
  if (clear) mesh.renderOrder = material === M.glass ? 2 : 3;
  parent.add(mesh);
  return mesh;
}

function roundedBox(w, h, d, r, material, x, y, z, parent = car) {
  const mesh = add(new RoundedBoxGeometry(w, h, d, 4, r), material, parent);
  mesh.position.set(x, y, z);
  return mesh;
}

/* ---------- ボディ形状の定義 ---------- */
const HALF_LENGTH = 2.25;
const HALF_WIDTH = 0.92;
const PLAN_N = 4.6;
const TIRE_R = 0.34;
const ARCH_R = 0.385;
const AXLES = [1.4, -1.36];
const TRACK_Z = 0.765;
const REF = V(-0.3, 0.6, 0);

const beltY = spline([
  [-2.25, 0.965], [-2.1, 0.95], [-1.8, 0.945], [-1, 0.945], [0, 0.925],
  [0.9, 0.895], [1.4, 0.85], [1.9, 0.775], [2.25, 0.71],
]);
const crown = spline([[-2.25, 0.02], [-1, 0.04], [0.4, 0.045], [1.3, 0.05], [2.25, 0.02]]);
const sideInset = spline([
  [0.18, -0.05], [0.28, -0.016], [0.42, -0.013], [0.56, 0], [0.69, 0],
  [0.76, -0.02], [0.85, -0.043], [0.96, -0.072],
]);
const frontInset = spline([
  [0.18, -0.05], [0.28, -0.012], [0.42, 0], [0.55, -0.015], [0.68, -0.055], [0.8, -0.1],
]);
const rearInset = spline([
  [0.22, -0.1], [0.35, -0.03], [0.5, 0], [0.62, -0.015],
  [0.78, -0.05], [0.9, -0.035], [1, -0.03],
]);

// ボンネット・トランクの上面
function topY(x, z) {
  const ridge = 0.012 * Math.exp(-(((Math.abs(z) - 0.42) / 0.06) ** 2))
    * smoothstep(x, 0.95, 1.25) * (1 - smoothstep(x, 1.65, 2.1));
  return beltY(x) + crown(x) * (1 - (z / 0.86) ** 2) + ridge;
}

// 角の丸い平面形 (スーパー楕円)
function plan(phi) {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const r = Math.pow(Math.abs(c) ** PLAN_N + Math.abs(s) ** PLAN_N, -1 / PLAN_N);
  return [c * r, s * r];
}

const phiAtX = (x) => {
  const X = x / HALF_LENGTH;
  return Math.atan2(Math.pow(1 - Math.abs(X) ** PLAN_N, 1 / PLAN_N), X);
};

// 側面・前面・後面をつなぐ外板
function shell(phi, y) {
  const [X, Z] = plan(phi);
  const end = smoothstep(Math.abs(X), 0.8, 1);
  const x = X * HALF_LENGTH + Math.sign(X) * end * (X > 0 ? frontInset(y) : rearInset(y));
  let flare = 0;
  for (const cx of AXLES) {
    const d = Math.hypot(x - cx, y - TIRE_R);
    flare += 0.022 * Math.exp(-(((d - 0.39) / 0.13) ** 2));
  }
  return V(x, y, Z * (HALF_WIDTH + sideInset(y) + flare));
}

function shellNormal(phi, y) {
  const a = shell(phi + 0.001, y).sub(shell(phi - 0.001, y));
  const b = shell(phi, y + 0.002).sub(shell(phi, y - 0.002));
  const n = a.cross(b).normalize();
  const p = shell(phi, y);
  return n.x * p.x + n.z * p.z < 0 ? n.negate() : n;
}

const sillY = (x) => 0.2 + 0.05 * smoothstep(-x, 1.7, 2.25);

function bottomY(x) {
  for (const cx of AXLES) {
    const d = x - cx;
    if (Math.abs(d) < ARCH_R) return TIRE_R + Math.sqrt(ARCH_R ** 2 - d * d);
  }
  return sillY(x);
}

/* ---------- ジオメトリ生成 ---------- */
function orient(index, positions) {
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
  let sum = 0;
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(positions, index[i] * 3);
    b.fromArray(positions, index[i + 1] * 3);
    c.fromArray(positions, index[i + 2] * 3);
    b.sub(a);
    c.sub(a);
    sum += b.cross(c).dot(a.sub(REF));
  }
  if (sum < 0) {
    for (let i = 0; i < index.length; i += 3) {
      [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    }
  }
}

function gridGeometry(positions, cols, rows, closed, normals) {
  const index = [];
  for (let i = 0; i < (closed ? cols : cols - 1); i++) {
    const k = (i + 1) % cols;
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j;
      const b = k * rows + j;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  orient(index, positions);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

function surfaceNormal(f, u, v) {
  const e = 0.002;
  const a = f(Math.min(1, u + e), v).sub(f(Math.max(0, u - e), v));
  const b = f(u, Math.min(1, v + e)).sub(f(u, Math.max(0, v - e)));
  const n = a.cross(b);
  if (n.lengthSq() < 1e-18) return V(0, 1, 0);
  n.normalize();
  return n.dot(f(u, v).sub(REF)) < 0 ? n.negate() : n;
}

// f(u,v) で表した曲面の一部。offset だけ外側へ浮かせる。
function patch(f, nu, nv, material, offset = 0) {
  const positions = [];
  const normals = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const u = i / nu;
      const v = j / nv;
      const n = surfaceNormal(f, u, v);
      const d = typeof offset === 'function' ? offset(u, v) : offset;
      positions.push(...f(u, v).addScaledVector(n, d).toArray());
      normals.push(...n.toArray());
    }
  }
  return add(gridGeometry(positions, nu + 1, nv + 1, false, normals), material);
}

const sub = (f, u0, u1, v0, v1) => (u, v) => f(lerp(u0, u1, u), lerp(v0, v1, v));

function tube(points, radius, material, closed = false, segments = 120) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return add(new THREE.TubeGeometry(curve, segments, radius, 8, closed), material);
}

function outline(f, radius, material, offset = 0.002) {
  const points = [];
  const N = 24;
  const put = (u, v) => points.push(
    f(u, v).addScaledVector(surfaceNormal(f, clamp(u, 0.01, 0.99), v), offset),
  );
  for (let i = 0; i < N; i++) put(i / N, 0);
  for (let i = 0; i < N; i++) put(1, i / N);
  for (let i = 0; i < N; i++) put(1 - i / N, 1);
  for (let i = 0; i < N; i++) put(0, 1 - i / N);
  tube(points, radius, material, true, 260);
}

function ribbon(samples, width, material) {
  const positions = [];
  const normals = [];
  samples.forEach(({ p, n }, i) => {
    const t = samples[Math.min(samples.length - 1, i + 1)].p.clone()
      .sub(samples[Math.max(0, i - 1)].p);
    const side = t.cross(n).normalize().multiplyScalar(width / 2);
    const q = p.clone().addScaledVector(n, 0.0018);
    positions.push(...q.clone().add(side).toArray(), ...q.sub(side).toArray());
    normals.push(...n.toArray(), ...n.toArray());
  });
  const mesh = add(gridGeometry(positions, samples.length, 2, false, normals), material);
  mesh.castShadow = false;
}

/* ---------- ボディ本体・床・ホイールハウス ---------- */
function buildBody() {
  let half = [];
  for (let i = 0; i <= 240; i++) half.push((Math.PI * i) / 240);
  for (const cx of AXLES) {
    for (let i = 0; i <= 48; i++) {
      half.push(phiAtX(cx + ARCH_R * 0.9999 * Math.cos((Math.PI * i) / 48)));
    }
    half.push(phiAtX(cx + ARCH_R + 0.0006), phiAtX(cx - ARCH_R - 0.0006));
  }
  half.sort((a, b) => a - b);
  half = half.filter((p, i) => i === 0 || p - half[i - 1] > 1e-6);
  const phis = half.concat(half.slice(1, -1).reverse().map((p) => 2 * Math.PI - p));

  const SIDE = 38, FILLET = 9, TOP = 30;
  const rows = SIDE + FILLET + TOP + 1;
  const positions = [];
  const sideNormals = [];
  const under = [];

  phis.forEach((phi, col) => {
    const [X, Z] = plan(phi);
    let nx = sgnPow(X, PLAN_N - 1) / HALF_LENGTH;
    let nz = sgnPow(Z, PLAN_N - 1) / HALF_WIDTH;
    const len = Math.hypot(nx, nz);
    nx /= len;
    nz /= len;
    const radius = nx > 0 ? lerp(0.05, 0.07, nx * nx) : 0.05;

    let edgeY = 0.85;
    for (let k = 0; k < 8; k++) {
      const p = shell(phi, edgeY);
      edgeY = topY(p.x, p.z);
    }
    const Q = shell(phi, edgeY);
    const y0 = bottomY(X * HALF_LENGTH);
    const y1 = edgeY - radius;
    for (let j = 0; j <= SIDE; j++) {
      const y = lerp(y0, y1, j / SIDE);
      positions.push(...shell(phi, y).toArray());
      sideNormals.push([col * rows + j, shellNormal(phi, y)]);
    }
    const A = shell(phi, y1);
    const R = V(Q.x - nx * radius * 1.3, 0, Q.z - nz * radius * 1.3);
    if (Math.abs(Z) < 1e-6) R.z = 0;
    R.y = topY(R.x, R.z);
    for (let j = 1; j <= FILLET; j++) {
      const t = j / FILLET;
      const p = V(0, 0, 0)
        .addScaledVector(A, (1 - t) ** 2)
        .addScaledVector(Q, 2 * t * (1 - t))
        .addScaledVector(R, t * t);
      positions.push(...p.toArray());
    }
    for (let j = 1; j <= TOP; j++) {
      const z = R.z * (1 - j / TOP);
      positions.push(R.x, topY(R.x, z), z);
    }

    const e = shell(phi, y0);
    const zi = Math.sign(e.z) * Math.min(Math.abs(e.z), 0.5);
    const floor = sillY(e.x);
    under.push(e.x, e.y, e.z, e.x, e.y, zi, e.x, floor, zi, e.x, floor, 0);
  });

  const g = gridGeometry(positions, phis.length, rows, true);
  for (const [i, n] of sideNormals) g.attributes.normal.setXYZ(i, n.x, n.y, n.z);
  add(gridGeometry(under, phis.length, 4, true), M.under);
  return add(g, M.paint);
}
const body = buildBody();

/* ---------- キャビン ---------- */
const roofY = (x, z) => {
  const d = x + 0.35;
  return 1.43 - (d < 0 ? 0.2 : 0.16) * d * d - 0.19 * z * z;
};

// s: 0-1 ガラス面, 1-2 屋根の肩, 2-3 屋根
function cabin(phi, s) {
  const [X, Z] = plan(phi);
  const B = V(-0.385 + 1.335 * X, 0, 0.775 * Z);
  B.y = topY(B.x, B.z) - 0.015;
  const H = V(-0.35 + 0.57 * X, 0, 0.575 * Z);
  H.y = roofY(H.x, H.z);
  const G = B.clone().lerp(H, 0.84);
  if (s <= 1) {
    const bulge = 0.018 * 6.75 * s * (1 - s) ** 2;
    return B.lerp(G, s).add(V(X * 0.7, 0.45, Z * 0.7).multiplyScalar(bulge));
  }
  const roof = (q) => {
    const x = lerp(H.x, -0.35, q);
    const z = lerp(H.z, 0, q);
    return V(x, roofY(x, z), z);
  };
  if (s >= 2) return roof(lerp(0.2, 1, Math.min(1, s - 2)));
  const t = s - 1;
  return G.multiplyScalar((1 - t) ** 2)
    .addScaledVector(H, 2 * t * (1 - t))
    .addScaledVector(roof(0.2), t * t);
}

const cabinArea = (a0, a1, s0, s1) => (u, v) =>
  cabin(rad(lerp(a0, a1, u)), lerp(s0, s1, v));

const roofMesh = patch(cabinArea(0, 360, 0.97, 3), 200, 48, M.paint);
patch(cabinArea(-40, 40, 0, 0.97), 48, 20, M.glass);
patch(cabinArea(138, 222, 0, 0.97), 48, 20, M.glass);
patch(cabinArea(0, 360, 0, 0.045), 200, 2, M.gloss, 0.003);
patch(cabinArea(-40, 40, 0.92, 0.985), 48, 2, M.gloss, 0.002);
patch(cabinArea(138, 222, 0.92, 0.985), 48, 2, M.gloss, 0.002);
for (const s of [1, -1]) {
  patch(cabinArea(40 * s, 47 * s, 0, 0.97), 8, 20, M.paint);
  patch(cabinArea(47 * s, 121 * s, 0, 0.97), 60, 20, M.glass);
  patch(cabinArea(121 * s, 138 * s, 0, 0.97), 16, 20, M.paint);
  patch(cabinArea(88.3 * s, 92.3 * s, 0.03, 0.96), 4, 16, M.gloss, 0.003);
  outline(cabinArea(47 * s, 121 * s, 0.055, 0.955), 0.0065, M.chrome, 0.003);
}

// ワイパー
for (const [a0, a1] of [[-4, 29], [-34, -5]]) {
  const points = [];
  for (let i = 0; i <= 12; i++) {
    const p = cabin(rad(lerp(a0, a1, i / 12)), lerp(0.03, 0.13, i / 12));
    points.push(p.add(V(0.008, 0.014, 0)));
  }
  tube(points, 0.006, M.plastic, false, 40);
}

// シャークフィンアンテナ
const fin = add(new THREE.SphereGeometry(1, 24, 16), M.paint);
fin.scale.set(0.085, 0.045, 0.02);
fin.position.set(-0.72, roofY(-0.72, 0) + 0.005, 0);

/* ---------- 室内 ---------- */
{
  const positions = [];
  for (let i = 0; i < 96; i++) {
    const p = cabin((i / 96) * Math.PI * 2, 0);
    for (let j = 0; j <= 14; j++) {
      const k = 0.985 * (1 - j / 14);
      const x = lerp(-0.385, p.x, k);
      const z = p.z * k;
      positions.push(x, topY(x, z) + 0.005, z);
    }
  }
  add(gridGeometry(positions, 96, 15, true), M.interior);
  roundedBox(0.28, 0.1, 1.1, 0.04, M.interior, 0.5, 0.96, 0);
  for (const z of [-0.36, 0.36]) {
    roundedBox(0.14, 0.36, 0.44, 0.06, M.seat, -0.22, 0.98, z).rotation.z = 0.18;
    roundedBox(0.08, 0.13, 0.24, 0.035, M.seat, -0.27, 1.245, z).rotation.z = 0.15;
    roundedBox(0.07, 0.09, 0.22, 0.03, M.seat, -0.99, 1.14, z);
  }
  roundedBox(0.16, 0.28, 1.14, 0.06, M.seat, -0.96, 0.96, 0);
  const steering = add(new THREE.TorusGeometry(0.17, 0.014, 12, 48), M.interior);
  steering.position.set(0.24, 1.0, 0.36);
  steering.rotation.y = Math.PI / 2;
}

/* ---------- パネルの継ぎ目 ---------- */
const smoothPath = (pts, n = 60) =>
  new THREE.CatmullRomCurve3(pts.map(([a, b]) => V(a, b, 0)), false, 'centripetal').getPoints(n);

function sideLine(pts, s) {
  ribbon(smoothPath(pts).map(({ x, y }) => {
    const phi = phiAtX(x) * s;
    return { p: shell(phi, y), n: shellNormal(phi, y) };
  }), 0.007, M.seam);
}

function topLine(pts) {
  ribbon(smoothPath(pts, 90).map(({ x, y: z }) => {
    const e = 0.003;
    const n = V(
      -(topY(x + e, z) - topY(x - e, z)) / (2 * e), 1,
      -(topY(x, z + e) - topY(x, z - e)) / (2 * e),
    ).normalize();
    return { p: V(x, topY(x, z), z), n };
  }), 0.007, M.seam);
}

for (const s of [1, -1]) {
  sideLine([[0.8, 0.86], [0.84, 0.7], [0.86, 0.45], [0.84, 0.268]], s);
  sideLine([[-0.385, 0.87], [-0.39, 0.6], [-0.385, 0.268]], s);
  sideLine([[-1.17, 0.88], [-1.12, 0.75], [-0.97, 0.5], [-0.9, 0.268]], s);
  sideLine([[0.84, 0.268], [0, 0.268], [-0.9, 0.268]], s);
  topLine([[1.0, 0.7 * s], [1.4, 0.68 * s], [1.75, 0.635 * s], [1.94, 0.56 * s]]);
  topLine([[-1.76, 0.66 * s], [-1.9, 0.62 * s], [-2.02, 0.54 * s]]);
}
const across = (x0, bend, w) => Array.from({ length: 13 }, (_, i) => {
  const z = lerp(-w, w, i / 12);
  return [x0 + bend * (z / w) ** 2, z];
});
topLine(across(2.05, -0.11, 0.56));
topLine(across(-2.11, 0.09, 0.54));

/* ---------- 外装の細部 ---------- */
// 角度は 0度 = 正面, 180度 = 真後ろ
const shellArea = (a0, a1, lo, hi) => (u, v) => {
  const l = typeof lo === 'function' ? lo(u) : lo;
  const h = typeof hi === 'function' ? hi(u) : hi;
  return shell(rad(lerp(a0, a1, u)), lerp(l, h, v));
};
const roundEnds = (lo, hi, power = 10) => {
  const mid = (lo + hi) / 2;
  const size = (u) => ((hi - lo) / 2)
    * Math.max(0.15, Math.sqrt(1 - Math.abs(2 * u - 1) ** power));
  return [(u) => mid - size(u), (u) => mid + size(u)];
};

const Z_AXIS = V(0, 0, 1);
function mount(mesh, p, n, lift = 0) {
  mesh.position.copy(p).addScaledVector(n, lift);
  mesh.quaternion.setFromUnitVectors(Z_AXIS, n);
  return mesh;
}

// 前面: グリル、スプリッター、ナンバープレート (無地)
const grille = shellArea(-25, 25, ...roundEnds(0.27, 0.465));
patch(grille, 72, 10, M.seam, 0.002);
for (let k = 1; k <= 6; k++) {
  patch(sub(grille, 0.025, 0.975, k / 7 - 0.022, k / 7 + 0.022), 60, 1, M.barrel, 0.01);
}
outline(grille, 0.007, M.chrome, 0.004);
patch(shellArea(-14, 14, 0.584, 0.634), 40, 4, M.gloss, 0.003);
patch(shellArea(-48, 48, 0.202, 0.238), 100, 2, M.plastic, 0.005);
roundedBox(0.014, 0.165, 0.33, 0.006, M.plate, shell(0, 0.365).x + 0.02, 0.365, 0);

for (const s of [1, -1]) {
  const lamp = shellArea(
    13 * s, 46 * s,
    (u) => 0.58 + 0.022 * u,
    (u) => 0.638 + 0.048 * u,
  );
  patch(lamp, 44, 8, M.gloss, 0.003);
  patch(sub(lamp, 0.03, 0.97, 0.07, 0.2), 44, 1, M.white, 0.006);
  for (const u of [0.24, 0.45, 0.66]) {
    const p = lamp(u, 0.6);
    const n = surfaceNormal(lamp, u, 0.6);
    const bulb = mount(add(new THREE.SphereGeometry(0.0175, 24, 16), M.white), p, n, 0.004);
    bulb.scale.z = 0.5;
    mount(add(new THREE.TorusGeometry(0.02, 0.003, 10, 36), M.chrome), p, n, 0.007);
  }
  patch(sub(lamp, 0.86, 0.96, 0.35, 0.8), 6, 3, M.amber, 0.006);
  patch(lamp, 44, 8, M.lens,
    (u, v) => 0.005 + 0.014 * Math.sin(Math.PI * u) ** 0.5 * Math.sin(Math.PI * v) ** 0.5);
  outline(lamp, 0.003, M.seam, 0.003);

  const intake = shellArea(30 * s, 41 * s, ...roundEnds(0.285, 0.445));
  patch(intake, 20, 8, M.seam, 0.002);
  outline(intake, 0.005, M.gloss, 0.003);
  patch(sub(intake, 0.78, 0.9, 0.1, 0.9), 3, 8, M.white, 0.008);
}

// 後面: 横一文字のテールランプ、ディフューザー、排気口
const tail = shellArea(136, 224, ...roundEnds(0.765, 0.842, 14));
patch(tail, 110, 8, M.redLens, 0.004);
patch(sub(tail, 0.03, 0.97, 0.43, 0.57), 100, 1, M.red, 0.007);
outline(tail, 0.0035, M.gloss, 0.004);
for (let k = 0; k < 6; k++) {
  const u = 0.045 + k * 0.034;
  for (const [v0, v1] of [[0.14, 0.34], [0.66, 0.86]]) {
    patch(sub(tail, u, u + 0.024, v0, v1), 4, 2, M.red, 0.007);
    patch(sub(tail, 1 - u - 0.024, 1 - u, v0, v1), 4, 2, M.red, 0.007);
  }
}
patch(shellArea(166, 194, ...roundEnds(0.5, 0.7)), 36, 8, M.gloss, 0.002);
roundedBox(0.014, 0.165, 0.33, 0.006, M.plate, shell(Math.PI, 0.6).x - 0.012, 0.6, 0);
patch(shellArea(143, 217, ...roundEnds(0.262, 0.395)), 80, 8, M.plastic, 0.004);
for (const z of [-0.3, -0.15, 0, 0.15, 0.3]) {
  roundedBox(0.1, 0.095, 0.012, 0.004, M.plastic,
    shell(Math.PI, 0.32).x + 0.025, 0.315, z);
}
ribbon(Array.from({ length: 90 }, (_, i) => {
  const phi = rad(lerp(133, 227, i / 89));
  return { p: shell(phi, 0.475), n: shellNormal(phi, 0.475) };
}), 0.006, M.seam);

for (const s of [1, -1]) {
  patch(shellArea(145 * s, 152 * s, 0.42, 0.44), 10, 2, M.redLens, 0.005);
  const p = shell(rad(150 * s), 0.325);
  const pipe = add(new THREE.CylinderGeometry(0.043, 0.043, 0.13, 40, 1, true),
    std(0xcfd4d8, 0.16, 1, DS));
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(p.x + 0.025, p.y, p.z);
  const rim = add(new THREE.TorusGeometry(0.042, 0.005, 12, 40), M.chrome);
  rim.rotation.y = Math.PI / 2;
  rim.position.set(p.x - 0.04, p.y, p.z);
  const hole = add(new THREE.CircleGeometry(0.041, 32), M.seam);
  hole.rotation.y = -Math.PI / 2;
  hole.position.set(p.x - 0.018, p.y, p.z);

  // サイドシル
  const a = phiAtX(AXLES[0] - ARCH_R - 0.01) * s;
  const b = phiAtX(AXLES[1] + ARCH_R + 0.01) * s;
  patch((u, v) => shell(lerp(a, b, u), lerp(0.201, 0.25, v)), 70, 3, M.plastic, 0.005);

  // ホイールアーチの縁
  for (const cx of AXLES) {
    const pts = [shell(phiAtX(cx + ARCH_R) * s, sillY(cx + ARCH_R) + 0.004)];
    for (let i = 0; i <= 40; i++) {
      const t = (Math.PI * i) / 40;
      pts.push(shell(phiAtX(cx + ARCH_R * Math.cos(t)) * s, TIRE_R + ARCH_R * Math.sin(t)));
    }
    pts.push(shell(phiAtX(cx - ARCH_R) * s, sillY(cx - ARCH_R) + 0.004));
    tube(pts, 0.008, M.plastic, false, 140);
  }

  // ドアハンドル
  for (const [x, y] of [[-0.21, 0.775], [-0.96, 0.79]]) {
    const phi = phiAtX(x) * s;
    const q = shell(phi, y);
    const base = roundedBox(0.2, 0.034, 0.008, 0.003, M.seam, q.x, q.y, q.z);
    base.rotation.x = -0.25 * s;
    roundedBox(0.18, 0.02, 0.024, 0.009, M.chrome, q.x, q.y + 0.003, q.z + 0.013 * s);
  }

  // ドアミラー
  roundedBox(0.055, 0.03, 0.2, 0.012, M.gloss, 0.63, 0.95, 0.81 * s).rotation.x = -0.2 * s;
  roundedBox(0.13, 0.125, 0.21, 0.055, M.paint, 0.63, 1.01, 0.935 * s);
  roundedBox(0.01, 0.095, 0.17, 0.004, M.chrome, 0.566, 1.01, 0.935 * s);
  roundedBox(0.008, 0.01, 0.12, 0.003, M.amber, 0.695, 1.005, 0.95 * s);
}

/* ---------- ホイール ---------- */
function lathe(profile, material, parent, segments = 96) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)), segments,
  );
  g.rotateX(Math.PI / 2);
  return add(g, material, parent);
}

function disk(radius, depth, z, material, parent, segments = 48) {
  const g = new THREE.CylinderGeometry(radius, radius, depth, segments);
  g.rotateX(Math.PI / 2);
  const mesh = add(g, material, parent);
  mesh.position.z = z;
  return mesh;
}

const spokeShape = new THREE.Shape();
spokeShape.moveTo(0.04, -0.014);
spokeShape.lineTo(0.226, -0.0085);
spokeShape.lineTo(0.226, 0.0085);
spokeShape.lineTo(0.04, 0.014);
spokeShape.closePath();
const spokeGeometry = new THREE.ExtrudeGeometry(spokeShape, {
  depth: 0.018, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 3,
});

const caliperShape = new THREE.Shape();
caliperShape.absarc(0, 0, 0.182, -0.55, 0.55, false);
caliperShape.absarc(0, 0, 0.112, 0.55, -0.55, true);
caliperShape.closePath();
const caliperGeometry = new THREE.ExtrudeGeometry(caliperShape, {
  depth: 0.06, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004,
  bevelSegments: 3, curveSegments: 24,
});

// ローカル +Z がホイールの外側
function buildWheel(x, side) {
  const wheel = new THREE.Group();
  wheel.position.set(x, TIRE_R, TRACK_Z * side);
  if (side < 0) wheel.rotation.y = Math.PI;
  car.add(wheel);

  const tire = [
    [0.233, -0.094], [0.25, -0.106], [0.28, -0.11], [0.305, -0.108],
    [0.325, -0.1], [0.336, -0.087], [TIRE_R, -0.07],
  ];
  for (const g of [-0.045, -0.015, 0.015, 0.045]) {
    tire.push([TIRE_R, g - 0.005], [0.333, g - 0.004], [0.333, g + 0.004], [TIRE_R, g + 0.005]);
  }
  tire.push(
    [TIRE_R, 0.07], [0.336, 0.087], [0.325, 0.1], [0.305, 0.108],
    [0.28, 0.11], [0.25, 0.106], [0.233, 0.094],
  );
  lathe(tire, M.rubber, wheel, 128);
  lathe([[0.236, -0.096], [0.22, -0.085], [0.212, -0.04], [0.212, 0.03],
    [0.222, 0.07], [0.228, 0.094]], M.barrel, wheel);
  const lip = add(new THREE.TorusGeometry(0.233, 0.0065, 14, 112), M.alloy, wheel);
  lip.position.z = 0.097;

  disk(0.205, 0.006, -0.08, M.under, wheel);
  disk(0.168, 0.022, 0, M.disc, wheel, 72);
  disk(0.09, 0.034, 0, M.barrel, wheel);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = [0.115, 0.133, 0.151][i % 3];
    const hole = disk(0.0035, 0.024, 0, M.seam, wheel, 8);
    hole.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
  }
  const caliper = add(caliperGeometry, M.caliper, wheel);
  caliper.position.z = -0.03;
  const towardCenter = x > 0 ? -1 : 1;
  caliper.rotation.z = towardCenter * side > 0 ? 0.25 : Math.PI - 0.25;

  for (let i = 0; i < 5; i++) {
    for (const d of [-0.17, 0.17]) {
      const spoke = add(spokeGeometry, M.alloy, wheel);
      spoke.position.z = 0.058;
      spoke.rotation.z = (i / 5) * Math.PI * 2 + Math.PI / 2 + d;
    }
  }
  disk(0.062, 0.05, 0.06, M.alloy, wheel);
  disk(0.027, 0.012, 0.089, M.gloss, wheel);
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI * 2 + Math.PI / 2;
    const nut = disk(0.0075, 0.012, 0.088, M.barrel, wheel, 6);
    nut.position.x = Math.cos(a) * 0.044;
    nut.position.y = Math.sin(a) * 0.044;
  }
  const valve = disk(0.003, 0.02, 0.09, M.seam, wheel, 8);
  valve.position.y = -0.215;
}
for (const x of AXLES) for (const side of [1, -1]) buildWheel(x, side);

/* ---------- 床と接地影 ---------- */
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.ShaderMaterial({
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      bg: { value: BG },
      ground: { value: new THREE.Color(0xa9b2bc) },
      axles: { value: new THREE.Vector2(AXLES[0], AXLES[1]) },
      track: { value: TRACK_Z },
    },
    vertexShader: /* glsl */`
      varying vec2 vPos;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vPos = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 bg;
      uniform vec3 ground;
      uniform vec2 axles;
      uniform float track;
      varying vec2 vPos;
      float box(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }
      float tire(float x) {
        float d = box(vec2(vPos.x - x, abs(vPos.y) - track), vec2(0.1, 0.1), 0.04);
        return 1.0 - smoothstep(-0.03, 0.17, d);
      }
      void main() {
        vec3 color = mix(ground, bg, smoothstep(1.5, 9.0, length(vPos)));
        float d = box(vPos, vec2(2.15, 0.86), 0.35);
        float shade = 0.72 * (1.0 - smoothstep(-0.4, 0.32, d));
        shade = 1.0 - (1.0 - shade) * (1.0 - 0.8 * max(tire(axles.x), tire(axles.y)));
        gl_FragColor = vec4(color * (1.0 - shade), 1.0);
        #include <colorspace_fragment>
      }`,
  }),
);
floor.rotation.x = -Math.PI / 2;
floor.renderOrder = -2;
scene.add(floor);

const sunShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.ShadowMaterial({ opacity: 0.26, depthWrite: false }),
);
sunShadow.rotation.x = -Math.PI / 2;
sunShadow.position.y = 0.001;
sunShadow.receiveShadow = true;
scene.add(sunShadow);

/* ---------- カメラと操作 ---------- */
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.66, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.03;

const viewDirection = V(1, 0.4, 0.85).normalize();
const fitPoints = [];
for (const [mesh, step] of [[body, 7], [roofMesh, 11]]) {
  const p = mesh.geometry.attributes.position;
  for (let i = 0; i < p.count; i += step) {
    fitPoints.push(V(0, 0, 0).fromBufferAttribute(p, i).sub(controls.target));
  }
}
for (const s of [1, -1]) {
  for (const x of AXLES) {
    for (const d of [-0.2, 0.2]) fitPoints.push(V(x + d, 0, 0.88 * s).sub(controls.target));
  }
  fitPoints.push(V(0.63, 1.07, 1.04 * s).sub(controls.target));
}

// 車の全頂点が画面の約90%以内に入る最短距離
function fitDistance(aspect) {
  const right = V(0, 1, 0).cross(viewDirection).normalize();
  const up = viewDirection.clone().cross(right);
  const tanY = Math.tan(rad(camera.fov / 2)) * 0.9;
  const tanX = tanY * aspect;
  let distance = 0;
  for (const p of fitPoints) {
    distance = Math.max(distance, p.dot(viewDirection)
      + Math.max(Math.abs(p.dot(right)) / tanX, Math.abs(p.dot(up)) / tanY));
  }
  return distance;
}

let fitted = 0;
function resize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  const next = fitDistance(camera.aspect);
  controls.minDistance = Math.min(3.2, next * 0.8);
  controls.maxDistance = next * 2;
  if (fitted === 0) {
    camera.position.copy(controls.target).addScaledVector(viewDirection, next);
  } else {
    // 利用者が選んだ向きとズーム率を保つ
    camera.position.sub(controls.target).multiplyScalar(next / fitted).add(controls.target);
  }
  fitted = next;
  controls.update();
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
