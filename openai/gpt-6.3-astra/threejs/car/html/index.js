import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ============================================================
// レンダラー・シーン
// ============================================================

const canvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

Object.assign(document.body.style, {
  margin: '0',
  overflow: 'hidden',
  background: '#e1e5e9'
});

Object.assign(canvas.style, {
  display: 'block',
  width: '100vw',
  height: '100dvh',
  touchAction: 'none'
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe1e5e9);
scene.fog = new THREE.Fog(0xe1e5e9, 14, 32);

const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 100);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.rotateSpeed = 0.72;
controls.zoomSpeed = 0.85;
controls.maxPolarAngle = Math.PI / 2 - 0.025;
controls.minPolarAngle = 0.08;
controls.target.set(0, 0.72, 0);

// 外部画像を使わず、コードで構築された室内環境から反射光を生成
const pmrem = new THREE.PMREMGenerator(renderer);
const room = new RoomEnvironment();
const environment = pmrem.fromScene(room, 0.04);

scene.environment = environment.texture;
scene.environmentIntensity = 1.12;

room.dispose();
pmrem.dispose();

const PI = Math.PI;
const TAU = PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// 車体の座標系：+X が前方、+Y が上方、±Z が左右
const car = new THREE.Group();
scene.add(car);

// ============================================================
// マテリアル
// ============================================================

function standard(color, metalness = 0, roughness = 0.5) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: THREE.DoubleSide
  });
}

const paint = new THREE.MeshPhysicalMaterial({
  color: 0x086b78,
  metalness: 0.68,
  roughness: 0.235,
  clearcoat: 1,
  clearcoatRoughness: 0.105,
  envMapIntensity: 1.35,
  side: THREE.DoubleSide
});

const glass = new THREE.MeshPhysicalMaterial({
  color: 0x142933,
  metalness: 0.28,
  roughness: 0.105,
  clearcoat: 1,
  clearcoatRoughness: 0.055,
  envMapIntensity: 1.55,
  side: THREE.DoubleSide
});

const black = standard(0x101419, 0.22, 0.32);
const dark = standard(0x20272c, 0.48, 0.33);
const rubber = standard(0x17191c, 0.02, 0.76);
const tireSide = standard(0x202225, 0.03, 0.65);
const groove = standard(0x090b0d, 0, 0.9);
const chrome = standard(0xd7dfe4, 0.94, 0.17);
const alloy = standard(0xbac4cc, 0.89, 0.255);
const gunmetal = standard(0x414a52, 0.82, 0.31);
const brakeMetal = standard(0x787d81, 0.77, 0.43);
const caliper = standard(0xd44026, 0.43, 0.31);
const seam = standard(0x08252a, 0.1, 0.58);
const mirrorGlass = standard(0xb4c5ce, 0.96, 0.075);
const lightHousing = standard(0x17232b, 0.61, 0.18);

const led = new THREE.MeshStandardMaterial({
  color: 0xf4fbff,
  emissive: 0xc1eaff,
  emissiveIntensity: 2.1,
  roughness: 0.12,
  side: THREE.DoubleSide
});

const redLens = new THREE.MeshPhysicalMaterial({
  color: 0xa20b17,
  emissive: 0x740008,
  emissiveIntensity: 0.65,
  metalness: 0.25,
  roughness: 0.19,
  clearcoat: 1,
  side: THREE.DoubleSide
});

const redLed = new THREE.MeshStandardMaterial({
  color: 0xff2632,
  emissive: 0xff0714,
  emissiveIntensity: 1.75,
  side: THREE.DoubleSide
});

const amber = new THREE.MeshStandardMaterial({
  color: 0xff9c28,
  emissive: 0xff6600,
  emissiveIntensity: 0.85,
  side: THREE.DoubleSide
});

// ============================================================
// 共通の形状生成関数
// ============================================================

function mesh(geometry, material, parent = car) {
  const object = new THREE.Mesh(geometry, material);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(w, h, d, material, x, y, z, parent = car) {
  const object = mesh(
    new THREE.BoxGeometry(w, h, d),
    material,
    parent
  );
  object.position.set(x, y, z);
  return object;
}

function ellipsoid(x, y, z, rx, ry, rz, material, parent = car) {
  const object = mesh(
    new THREE.SphereGeometry(1, 32, 20),
    material,
    parent
  );
  object.position.set(x, y, z);
  object.scale.set(rx, ry, rz);
  return object;
}

function cylinderZ(radius, depth, material, x, y, z, parent = car, n = 64) {
  const object = mesh(
    new THREE.CylinderGeometry(radius, radius, depth, n),
    material,
    parent
  );
  object.rotation.x = PI / 2;
  object.position.set(x, y, z);
  return object;
}

function torus(radius, tube, material, x, y, z, parent = car, n = 96) {
  const object = mesh(
    new THREE.TorusGeometry(radius, tube, 10, n),
    material,
    parent
  );
  object.position.set(x, y, z);
  return object;
}

// 任意のパラメトリック曲面を生成
function surface(nu, nv, fn, material, parent = car) {
  const positions = [];
  const indices = [];

  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv, i, j);
      positions.push(p.x, p.y, p.z);
    }
  }

  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const c = a + nu + 1;
      const d = c + 1;

      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return mesh(geometry, material, parent);
}

function lineTube(points, radius, material, parent = car, closed = false) {
  const curve = new THREE.CatmullRomCurve3(
    points,
    closed,
    'centripetal'
  );

  const geometry = new THREE.TubeGeometry(
    curve,
    Math.max(16, points.length * 3),
    radius,
    8,
    closed
  );

  return mesh(geometry, material, parent);
}

function path(fn, count = 32) {
  return Array.from(
    { length: count + 1 },
    (_, i) => fn(i / count)
  );
}

// 非等間隔の制御点を滑らかにつなぐエルミート補間
function interpolate(table, x, column) {
  const last = table.length - 1;

  if (x <= table[0][0]) return table[0][column];
  if (x >= table[last][0]) return table[last][column];

  let i = 0;
  while (i < last - 1 && x > table[i + 1][0]) i++;

  const p0 = table[Math.max(0, i - 1)];
  const p1 = table[i];
  const p2 = table[i + 1];
  const p3 = table[Math.min(last, i + 2)];

  const dx = p2[0] - p1[0];
  const t = (x - p1[0]) / dx;
  const t2 = t * t;
  const t3 = t2 * t;

  const m1 = (p2[column] - p0[column]) /
    (p2[0] - p0[0]) * dx;

  const m2 = (p3[column] - p1[column]) /
    (p3[0] - p1[0]) * dx;

  return (
    (2 * t3 - 3 * t2 + 1) * p1[column] +
    (t3 - 2 * t2 + t) * m1 +
    (-2 * t3 + 3 * t2) * p2[column] +
    (t3 - t2) * m2
  );
}

// ============================================================
// ボディ
// ============================================================

const wheelRadius = 0.345;
const wheelY = wheelRadius;
const wheelZ = 0.788;
const wheelXs = [-1.365, 1.365];
const archRadius = 0.389;
const halfLength = 2.26;
const bottomY = 0.155;

// X位置、車体半幅、ボンネット／デッキ中央の高さ
const bodyTable = [
  [-2.260, 0.837, 0.919],
  [-2.210, 0.871, 0.974],
  [-2.090, 0.902, 1.009],
  [-1.830, 0.930, 1.033],
  [-1.480, 0.948, 1.046],
  [-1.170, 0.938, 1.040],
  [-0.730, 0.918, 1.024],
  [-0.100, 0.908, 1.012],
  [ 0.490, 0.913, 1.004],
  [ 0.850, 0.927, 0.995],
  [ 1.240, 0.942, 0.965],
  [ 1.510, 0.945, 0.937],
  [ 1.780, 0.925, 0.899],
  [ 2.020, 0.899, 0.863],
  [ 2.180, 0.870, 0.833],
  [ 2.260, 0.836, 0.782]
];

const bodyWidth = x => interpolate(bodyTable, x, 1);
const bodyHeight = x => interpolate(bodyTable, x, 2);

function fender(x) {
  const d = Math.min(
    Math.abs(x - wheelXs[0]),
    Math.abs(x - wheelXs[1])
  );

  return Math.exp(-Math.pow(d / 0.49, 2));
}

// バンパーの両端を平面ではなく曲面にする
function bodyX(x, y, z) {
  const end = smoothstep(1.79, halfLength, Math.abs(x));

  return x - Math.sign(x) * end * (
    0.19 * z * z +
    0.105 * Math.pow(y - 0.48, 2)
  );
}

// タイヤの上に実際の切り欠きを形成
function archHeight(x) {
  const d = Math.min(
    Math.abs(x - wheelXs[0]),
    Math.abs(x - wheelXs[1])
  );

  if (d <= archRadius) {
    return wheelY + Math.sqrt(
      Math.max(0, archRadius ** 2 - d ** 2)
    );
  }

  if (d < archRadius + 0.024) {
    return mix(
      wheelY,
      bottomY,
      smoothstep(archRadius, archRadius + 0.024, d)
    );
  }

  return bottomY;
}

function shoulderHeight(x) {
  return bodyHeight(x) - 0.161 + 0.067 * fender(x);
}

function sideWidth(x, y) {
  const lo = archHeight(x);
  const hi = shoulderHeight(x);
  const t = clamp((y - lo) / Math.max(hi - lo, 0.001), 0, 1);

  const lift = smoothstep(bottomY, 0.39, lo);
  const lowerInset = 0.044 * (1 - lift);

  return bodyWidth(x)
    - lowerInset * (1 - t)
    - 0.016 * Math.pow(Math.sin(PI * t), 2)
    + 0.009 * Math.sin(PI * t * 2);
}

function sidePoint(x, y, s, offset = 0) {
  const z = s * (sideWidth(x, y) + offset);
  return V(bodyX(x, y, z), y, z);
}

// ホイールアーチ付近の頂点密度を上げる
const xSamples = [];

for (let i = 0; i <= 180; i++) {
  xSamples.push(mix(-halfLength, halfLength, i / 180));
}

for (const wx of wheelXs) {
  for (let i = 0; i <= 72; i++) {
    xSamples.push(wx + archRadius * Math.cos(PI * i / 72));
  }

  for (const s of [-1, 1]) {
    for (let i = 1; i <= 8; i++) {
      xSamples.push(wx + s * (archRadius + 0.024 * i / 8));
    }
  }
}

xSamples.sort((a, b) => a - b);

const xs = xSamples.filter(
  (x, i) => i === 0 || x - xSamples[i - 1] > 0.000001
);

// ボディ上面の横断面。フェンダー部分だけ緩やかに盛り上げる
function upperProfile(x, t) {
  const w = bodyWidth(x);
  const h = bodyHeight(x);
  const f = fender(x);

  const section = [
    [0.000, 0.000, h],
    [0.180, 0.245, h - 0.001],
    [0.350, 0.480, h - 0.005 + 0.006 * f],
    [0.520, 0.680, h - 0.012 + 0.028 * f],
    [0.660, 0.817, h - 0.025 + 0.052 * f],
    [0.780, 0.911, h - 0.048 + 0.068 * f],
    [0.890, 0.975, h - 0.089 + 0.071 * f],
    [0.955, 0.995, h - 0.126 + 0.069 * f],
    [1.000, 1.000, shoulderHeight(x)]
  ];

  return {
    z: w * interpolate(section, t, 1),
    y: interpolate(section, t, 2)
  };
}

function upperPoint(x, t) {
  const q = upperProfile(x, Math.abs(t));
  const z = Math.sign(t) * q.z;
  return V(bodyX(x, q.y, z), q.y, z);
}

surface(
  xs.length - 1,
  64,
  (u, v, i) => upperPoint(xs[i], v * 2 - 1),
  paint
);

for (const s of [-1, 1]) {
  // ボディ側面
  surface(
    xs.length - 1,
    24,
    (u, v, i) => {
      const x = xs[i];
      const y = mix(archHeight(x), shoulderHeight(x), v);
      return sidePoint(x, y, s);
    },
    paint
  );

  // フェンダー内側の折り返し
  surface(
    xs.length - 1,
    4,
    (u, v, i) => {
      const x = xs[i];
      const p = sidePoint(x, archHeight(x), s);

      p.z -= s * v * 0.078;
      p.y -= 0.009 * Math.sin(PI * v);

      return p;
    },
    dark
  );
}

// 前後のバンパーを閉じる曲面
function endBoundary(sign, t) {
  const x = sign * halfLength;
  const end = Math.abs(t);
  const s = Math.sign(t) || 1;

  if (end <= 0.72) {
    return upperPoint(x, s * end / 0.72);
  }

  const y = mix(
    shoulderHeight(x),
    bottomY,
    (end - 0.72) / 0.28
  );

  return sidePoint(x, y, s);
}

for (const sign of [-1, 1]) {
  surface(
    104,
    24,
    (u, v) => {
      const p = endBoundary(sign, u * 2 - 1);
      const z = p.z * v;
      const y = mix(bottomY, p.y, v);

      return V(
        bodyX(sign * halfLength, y, z),
        y,
        z
      );
    },
    paint
  );
}

// フロアとアンダーパネル
box(3.98, 0.105, 1.38, black, 0, 0.163, 0);

surface(
  xs.length - 1,
  12,
  (u, v, i) => {
    const x = xs[i];
    const w = (bodyWidth(x) - 0.05) *
      (1 - 0.23 * smoothstep(bottomY, 0.26, archHeight(x)));
    const z = (v * 2 - 1) * w;

    return V(bodyX(x, bottomY, z), bottomY, z);
  },
  black
);

// ============================================================
// ホイールアーチ・サイドスカート
// ============================================================

for (const s of [-1, 1]) {
  for (const wx of wheelXs) {
    // 暗いホイールハウス
    surface(
      72,
      8,
      (u, v) => {
        const a = PI * u;
        const x = wx + archRadius * Math.cos(a);
        const y = wheelY + archRadius * Math.sin(a);

        return V(
          x,
          y,
          s * mix(0.586, sideWidth(x, y) - 0.018, v)
        );
      },
      black
    );

    surface(
      72,
      8,
      (u, v) => {
        const a = PI * u;
        const x = wx + archRadius * Math.cos(a);
        const y = wheelY + archRadius * Math.sin(a);

        return V(x, mix(bottomY, y, v), s * 0.596);
      },
      groove
    );

    // フェンダーリップ
    const lip = [];

    for (let i = 0; i <= 80; i++) {
      const a = PI * i / 80;
      const x = wx + archRadius * Math.cos(a);
      const y = wheelY + archRadius * Math.sin(a);

      lip.push(sidePoint(x, y, s, 0.001));
    }

    lip.unshift(sidePoint(wx + archRadius + 0.024, bottomY, s));
    lip.push(sidePoint(wx - archRadius - 0.024, bottomY, s));

    lineTube(lip, 0.009, paint);
  }

  // サイドスカート
  surface(
    64,
    10,
    (u, v) => {
      const x = mix(-0.942, 0.942, u);
      const a = PI * v;

      return V(
        x,
        0.182 + 0.041 * Math.cos(a),
        s * (
          bodyWidth(x) - 0.049 +
          0.052 * Math.sin(a) +
          0.018 * Math.sin(PI * u)
        )
      );
    },
    paint
  );

  lineTube(
    path(t => {
      const x = mix(-0.935, 0.935, t);
      return V(x, 0.142, s * (bodyWidth(x) - 0.028));
    }),
    0.012,
    dark
  );
}

// ============================================================
// キャビン・ルーフ・ガラス
// ============================================================

// u=0 がベルトライン、u=1 がルーフ
function cabinWidth(u) {
  return 0.874 - 0.222 * u - 0.008 * Math.sin(PI * u);
}

function cabinRise(u) {
  return 1 - Math.pow(1 - u, 1.85);
}

function glassEndX(front, u, lateral) {
  const k = lateral * lateral;

  if (front) {
    return mix(1.034, 0.072, u)
      - mix(0.208, 0.066, u) * k
      + 0.045 * Math.sin(PI * u);
  }

  return mix(-1.863, -0.960, u)
    + mix(0.202, 0.066, u) * k
    - 0.043 * Math.sin(PI * u);
}

function windPoint(front, u, lateral) {
  const x = glassEndX(front, u, lateral);
  const z = lateral * cabinWidth(u);
  const bx = glassEndX(front, 0, lateral);

  const y0 = bodyHeight(bx) - 0.107;
  const y1 = 1.415 + 0.061 * (1 - lateral * lateral);

  return V(x, mix(y0, y1, cabinRise(u)), z);
}

function cabinSidePoint(u, t, s, offset = 0) {
  const rear = windPoint(false, u, s);
  const front = windPoint(true, u, s);

  return V(
    mix(rear.x, front.x, t),
    mix(rear.y, front.y, t) +
      0.014 * Math.sin(PI * t) * cabinRise(u),
    s * (
      cabinWidth(u) +
      0.012 * Math.sin(PI * t) * Math.sin(PI * u) +
      offset
    )
  );
}

// 前後ガラスとピラーをひと続きの曲面として構築
for (const front of [true, false]) {
  const bottom = front ? 0.125 : 0.117;
  const top = front ? 0.936 : 0.918;
  const edge = front ? 0.948 : 0.917;

  surface(
    44,
    30,
    (u, v) => windPoint(
      front,
      mix(bottom, top, v),
      mix(-edge, edge, u)
    ),
    glass
  );

  for (const [a, b] of [[0, bottom], [top, 1]]) {
    surface(
      44,
      6,
      (u, v) => windPoint(front, mix(a, b, v), u * 2 - 1),
      paint
    );
  }

  for (const s of [-1, 1]) {
    surface(
      8,
      30,
      (u, v) => windPoint(
        front,
        mix(bottom, top, v),
        s * mix(edge, 1, u)
      ),
      paint
    );

    lineTube(
      path(t => windPoint(front, mix(bottom, top, t), s * edge)),
      0.009,
      black
    );
  }

  for (const u of [bottom, top]) {
    lineTube(
      path(t => windPoint(front, u, mix(-edge, edge, t)), 44),
      0.008,
      black
    );
  }
}

// ルーフ
surface(
  44,
  36,
  (u, v) => {
    const lateral = v * 2 - 1;
    const rear = windPoint(false, 1, lateral);
    const front = windPoint(true, 1, lateral);

    return V(
      mix(rear.x, front.x, u),
      mix(rear.y, front.y, u) +
        (0.014 + 0.009 * (1 - lateral * lateral)) *
        Math.sin(PI * u),
      lateral * cabinWidth(1)
    );
  },
  paint
);

for (const s of [-1, 1]) {
  const u0 = 0.118;
  const u1 = 0.867;
  const rearPillar = 0.105;
  const frontPillar = 0.958;

  // 側窓
  surface(
    60,
    28,
    (u, v) => cabinSidePoint(
      mix(u0, u1, v),
      mix(rearPillar, frontPillar, u),
      s
    ),
    glass
  );

  // ベルトライン下部とルーフサイド
  for (const [a, b] of [[0, u0], [u1, 1]]) {
    surface(
      60,
      10,
      (u, v) => cabinSidePoint(mix(a, b, v), u, s),
      paint
    );
  }

  // A・Cピラー
  for (const [a, b] of [[0, rearPillar], [frontPillar, 1]]) {
    surface(
      12,
      28,
      (u, v) => cabinSidePoint(
        mix(u0, u1, v),
        mix(a, b, u),
        s
      ),
      paint
    );
  }

  // Bピラー
  function bPillarT(u) {
    const x0 = glassEndX(false, u, 1);
    const x1 = glassEndX(true, u, 1);
    const x = mix(-0.545, -0.493, u);
    return (x - x0) / (x1 - x0);
  }

  surface(
    6,
    24,
    (u, v) => {
      const h = mix(u0, u1, v);
      const length = glassEndX(true, h, 1) -
        glassEndX(false, h, 1);

      return cabinSidePoint(
        h,
        bPillarT(h) + (u - 0.5) * 0.066 / length,
        s,
        0.004
      );
    },
    black
  );

  // 窓枠
  for (const u of [u0, u1]) {
    lineTube(
      path(t => cabinSidePoint(
        u,
        mix(rearPillar, frontPillar, t),
        s,
        0.003
      ), 44),
      0.009,
      black
    );
  }

  for (const t of [rearPillar, frontPillar]) {
    lineTube(
      path(u => cabinSidePoint(mix(u0, u1, u), t, s, 0.003)),
      0.009,
      black
    );
  }

  // 窓下の細い金属モール
  lineTube(
    path(t => cabinSidePoint(
      u0 - 0.009,
      mix(rearPillar, frontPillar, t),
      s,
      0.006
    ), 44),
    0.005,
    chrome
  );

  // ルーフのキャラクターライン
  lineTube(
    path(t => cabinSidePoint(0.976, t, s, 0.001)),
    0.004,
    seam
  );
}

// ============================================================
// ドア・ボンネット・トランクのパネルライン
// ============================================================

for (const s of [-1, 1]) {
  const doorPoints = [
    [0.795, 0.891],
    [0.848, 0.813],
    [0.875, 0.670],
    [0.863, 0.470],
    [0.809, 0.285],
    [0.734, 0.245],
    [0.140, 0.234],
    [-0.470, 0.239],
    [-0.770, 0.257],
    [-0.832, 0.306],
    [-0.869, 0.498],
    [-0.887, 0.716],
    [-0.855, 0.881]
  ];

  lineTube(
    doorPoints.map(([x, y]) =>
      sidePoint(x, Math.min(y, shoulderHeight(x)), s, 0.003)
    ),
    0.004,
    seam
  );

  // ドアハンドル
  const handleX = -0.611;
  const handleY = 0.778;
  const handleZ = sideWidth(handleX, handleY);

  ellipsoid(
    handleX, handleY, s * (handleZ + 0.002),
    0.108, 0.025, 0.009, seam
  );

  ellipsoid(
    handleX, handleY + 0.004, s * (handleZ + 0.011),
    0.092, 0.014, 0.014, paint
  );

  // ボンネットのプレスライン
  lineTube(
    path(t => {
      const x = mix(0.951, 2.108, t);
      const p = upperPoint(x, s * mix(0.616, 0.480, t));
      p.y += 0.003;
      return p;
    }, 42),
    0.004,
    seam
  );

  // トランクのパネルライン
  lineTube(
    path(t => {
      const x = mix(-2.175, -1.751, t);
      const p = upperPoint(x, s * mix(0.68, 0.755, t));
      p.y += 0.003;
      return p;
    }),
    0.004,
    seam
  );
}

lineTube(
  path(t => {
    const p = upperPoint(2.108, mix(-0.48, 0.48, t));
    p.y += 0.003;
    return p;
  }),
  0.004,
  seam
);

// ============================================================
// サイドミラー
// ============================================================

for (const s of [-1, 1]) {
  lineTube(
    [
      V(0.682, 0.967, s * 0.842),
      V(0.697, 0.984, s * 0.912),
      V(0.683, 1.002, s * 0.996)
    ],
    0.026,
    black
  );

  ellipsoid(
    0.659, 1.028, s * 1.028,
    0.129, 0.066, 0.103,
    black
  );

  ellipsoid(
    0.673, 1.046, s * 1.031,
    0.122, 0.055, 0.102,
    paint
  );

  const mirror = ellipsoid(
    0.550, 1.027, s * 1.028,
    0.009, 0.046, 0.078,
    mirrorGlass
  );

  mirror.rotation.y = s * 0.16;

  lineTube(
    path(t => {
      const a = mix(-0.74, 0.80, t);
      return V(
        0.688 + 0.090 * Math.sin(a),
        1.022,
        s * (1.027 + 0.100 * Math.cos(a))
      );
    }),
    0.004,
    led
  );
}

// ============================================================
// ライト・グリル・バンパー
// ============================================================

function fasciaPoint(sign, z, y, offset = 0) {
  return V(
    bodyX(sign * halfLength, y, z) + sign * offset,
    y,
    z
  );
}

// バンパー曲面に沿った角丸パネル
function fasciaPanel(sign, centerZ, centerY, width, height,
  radius, offset, material, slope = 0) {

  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  return surface(
    40,
    16,
    (u, v) => {
      const localY = (v * 2 - 1) * hh;
      const q = Math.max(0, Math.abs(localY) - (hh - r));

      const extent = hw - r +
        Math.sqrt(Math.max(0, r * r - q * q));

      const z = centerZ + (u * 2 - 1) * extent;
      const y = centerY + localY + slope * (z - centerZ);

      return fasciaPoint(sign, z, y, offset);
    },
    material
  );
}

function fasciaLine(sign, z0, z1, yFn, offset, radius, material) {
  return lineTube(
    path(t => {
      const z = mix(z0, z1, t);
      return fasciaPoint(sign, z, yFn(t, z), offset);
    }, 40),
    radius,
    material
  );
}

// フロント中央グリル
surface(
  48,
  18,
  (u, v) => {
    const y = mix(0.243, 0.492, v);
    const w = mix(0.486, 0.404, v) -
      0.019 * Math.pow(Math.abs(v * 2 - 1), 6);

    return fasciaPoint(1, (u * 2 - 1) * w, y, 0.009);
  },
  groove
);

for (let i = 0; i < 7; i++) {
  const t = (i + 0.5) / 7;
  const w = mix(0.469, 0.394, t);

  fasciaLine(
    1, -w, w,
    () => mix(0.248, 0.486, t),
    0.016, 0.007,
    gunmetal
  );
}

for (let i = -7; i <= 7; i++) {
  const z = i * 0.052;

  lineTube(
    path(t => fasciaPoint(
      1, z, mix(0.253, 0.481, t), 0.013
    ), 8),
    0.003,
    black
  );
}

// グリルのフレーム
lineTube(
  [
    fasciaPoint(1, -0.383, 0.495, 0.018),
    fasciaPoint(1, -0.414, 0.471, 0.018),
    fasciaPoint(1, -0.482, 0.273, 0.018),
    fasciaPoint(1, -0.456, 0.238, 0.018),
    fasciaPoint(1, 0, 0.235, 0.018),
    fasciaPoint(1, 0.456, 0.238, 0.018),
    fasciaPoint(1, 0.482, 0.273, 0.018),
    fasciaPoint(1, 0.414, 0.471, 0.018),
    fasciaPoint(1, 0.383, 0.495, 0.018),
    fasciaPoint(1, 0, 0.499, 0.018)
  ],
  0.009,
  dark,
  car,
  true
);

for (const s of [-1, 1]) {
  // フロントのサイドインテーク
  fasciaPanel(1, s * 0.650, 0.366, 0.216, 0.247,
    0.050, 0.012, black);

  for (let i = 0; i < 3; i++) {
    const z = s * (0.594 + i * 0.053);

    lineTube(
      path(t => fasciaPoint(
        1,
        z + s * 0.017 * t,
        mix(0.273, 0.454, t),
        0.023
      )),
      0.009,
      gunmetal
    );
  }

  // ヘッドライトのハウジング
  fasciaPanel(
    1, s * 0.581, 0.619,
    0.416, 0.133,
    0.043, 0.013,
    lightHousing, s * 0.137
  );

  // プロジェクターレンズ
  for (const zAbs of [0.499, 0.625]) {
    const z = s * zAbs;
    const y = 0.610 + 0.137 * (zAbs - 0.581);
    const p = fasciaPoint(1, z, y, 0.024);

    const ring = torus(
      0.035, 0.006, chrome,
      p.x, p.y, p.z
    );

    ring.rotation.y = PI / 2;

    ellipsoid(
      p.x + 0.004, p.y, p.z,
      0.013, 0.028, 0.028,
      led
    );
  }

  // シグネチャーLED
  fasciaLine(
    1,
    s * 0.398,
    s * 0.766,
    t => 0.640 + 0.055 * t + 0.006 * Math.sin(PI * t),
    0.033, 0.008,
    led
  );

  fasciaLine(
    1,
    s * 0.721,
    s * 0.766,
    t => 0.607 + 0.058 * t,
    0.031, 0.007,
    led
  );

  fasciaLine(
    1,
    s * 0.733,
    s * 0.759,
    () => 0.619,
    0.027, 0.005,
    amber
  );
}

// フロントリップ
fasciaLine(
  1, -0.765, 0.765,
  (t, z) => 0.177 + 0.018 * z * z,
  0.024, 0.021,
  dark
);

// リアライトの黒いガーニッシュ
fasciaPanel(
  -1, 0, 0.736,
  1.568, 0.128,
  0.052, 0.012,
  black
);

fasciaLine(
  -1, -0.745, 0.745,
  (t, z) => 0.751 + 0.023 * z * z,
  0.023, 0.010,
  redLens
);

for (const s of [-1, 1]) {
  fasciaPanel(
    -1, s * 0.563, 0.736,
    0.432, 0.105,
    0.040, 0.021,
    redLens, s * 0.052
  );

  for (const dy of [-0.018, 0.021]) {
    fasciaLine(
      -1,
      s * 0.371,
      s * 0.748,
      t => 0.733 + dy + 0.023 * t,
      0.032, 0.008,
      redLed
    );
  }

  fasciaLine(
    -1,
    s * 0.736,
    s * 0.756,
    t => 0.719 + 0.049 * t,
    0.033, 0.008,
    redLed
  );

  // リアリフレクター
  fasciaPanel(
    -1, s * 0.663, 0.388,
    0.149, 0.028,
    0.013, 0.016,
    redLens
  );
}

// リアディフューザー
fasciaPanel(
  -1, 0, 0.251,
  1.469, 0.171,
  0.053, 0.011,
  dark
);

for (let i = -3; i <= 3; i++) {
  const z = i * 0.118;
  const p = fasciaPoint(-1, z, 0.225, 0.024);

  const fin = box(
    0.114, 0.104, 0.015,
    black, p.x + 0.025, p.y, p.z
  );

  fin.rotation.z = -0.12;
}

// 左右のマフラー
for (const s of [-1, 1]) {
  const p = fasciaPoint(-1, s * 0.573, 0.244, 0.044);

  const rim = torus(
    0.057, 0.009, chrome,
    p.x, p.y, p.z
  );

  rim.rotation.y = PI / 2;
  rim.scale.x = 1.34;

  const outlet = ellipsoid(
    p.x + 0.002, p.y, p.z,
    0.012, 0.050, 0.070,
    groove
  );

  outlet.castShadow = false;
}

// ============================================================
// タイヤ・ホイール
// ============================================================

// Z軸を回転軸とする回転体
function latheZ(profile, material, parent, segments = 112) {
  const points = profile.map(
    ([radius, z]) => new THREE.Vector2(radius, z)
  );

  const geometry = new THREE.LatheGeometry(points, segments);
  geometry.rotateX(PI / 2);

  return mesh(geometry, material, parent);
}

// ホイールの分岐スポーク
function makeSpoke(parent, angle, branch) {
  const shape = new THREE.Shape();

  shape.moveTo(0.046, -0.022);
  shape.lineTo(0.113, -0.019);
  shape.lineTo(0.215, branch * 0.042 - 0.012);
  shape.lineTo(0.222, branch * 0.042 + 0.012);
  shape.lineTo(0.104, 0.020);
  shape.lineTo(0.046, 0.023);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.0035,
    bevelThickness: 0.0035,
    curveSegments: 8
  });

  const position = geometry.getAttribute('position');

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const t = clamp((x - 0.046) / 0.176, 0, 1);

    position.setZ(
      i,
      z + 0.075 + 0.026 * t +
      0.008 * Math.sin(PI * t)
    );
  }

  geometry.computeVertexNormals();

  const spoke = mesh(geometry, alloy, parent);
  spoke.rotation.z = angle;
}

function createWheel(x, side) {
  const wheel = new THREE.Group();
  wheel.position.set(x, wheelY, side * wheelZ);

  // 個々のホイールはローカル+Z側が外側
  if (side < 0) wheel.rotation.y = PI;

  car.add(wheel);

  // 実半径0.345、幅0.238のタイヤ
  latheZ([
    [0.235, -0.099],
    [0.251, -0.111],
    [0.280, -0.118],
    [0.302, -0.119],
    [0.318, -0.114],
    [0.332, -0.105],
    [0.341, -0.091],
    [0.345, -0.075],
    [0.345, -0.058],
    [0.341, -0.055],
    [0.341, -0.051],
    [0.345, -0.048],
    [0.345, -0.022],
    [0.341, -0.019],
    [0.341, -0.015],
    [0.345, -0.012],
    [0.345,  0.012],
    [0.341,  0.015],
    [0.341,  0.019],
    [0.345,  0.022],
    [0.345,  0.048],
    [0.341,  0.051],
    [0.341,  0.055],
    [0.345,  0.058],
    [0.345,  0.075],
    [0.341,  0.091],
    [0.332,  0.105],
    [0.318,  0.114],
    [0.302,  0.119],
    [0.280,  0.118],
    [0.251,  0.111],
    [0.235,  0.099],
    [0.228,  0.082],
    [0.228, -0.082],
    [0.235, -0.099]
  ], rubber, wheel);

  // サイドウォールの細い成形ライン
  torus(0.308, 0.0021, tireSide, 0, 0, 0.117, wheel);
  torus(0.269, 0.0018, tireSide, 0, 0, 0.117, wheel);
  torus(0.249, 0.0024, groove, 0, 0, 0.110, wheel);

  // トレッドの斜め溝を一つのジオメトリにまとめる
  const treadPositions = [];
  const treadIndices = [];

  for (let i = 0; i < 72; i++) {
    const a = TAU * i / 72;

    for (const s of [-1, 1]) {
      const base = treadPositions.length / 3;

      for (let j = 0; j <= 4; j++) {
        const t = j / 4;
        const z = s * mix(0.025, 0.101, t);
        const angle = a + 0.048 * t;
        const r = 0.3452 - 0.009 * smoothstep(0.075, 0.101, Math.abs(z));

        for (const edge of [-1, 1]) {
          const q = angle + edge * 0.004;

          treadPositions.push(
            r * Math.cos(q),
            r * Math.sin(q),
            z
          );
        }

        if (j < 4) {
          const k = base + j * 2;
          treadIndices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    }
  }

  const treadGeometry = new THREE.BufferGeometry();
  treadGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(treadPositions, 3)
  );
  treadGeometry.setIndex(treadIndices);
  treadGeometry.computeVertexNormals();

  mesh(treadGeometry, groove, wheel);

  // リムの断面
  latheZ([
    [0.216, -0.101],
    [0.235, -0.101],
    [0.242, -0.095],
    [0.242,  0.096],
    [0.239,  0.109],
    [0.231,  0.115],
    [0.221,  0.115],
    [0.216,  0.108],
    [0.216, -0.101]
  ], gunmetal, wheel);

  torus(0.231, 0.006, alloy, 0, 0, 0.111, wheel);
  torus(0.219, 0.003, chrome, 0, 0, 0.110, wheel);

  // ブレーキディスク
  cylinderZ(0.193, 0.019, brakeMetal, 0, 0, 0.041, wheel);
  cylinderZ(0.105, 0.023, gunmetal, 0, 0, 0.045, wheel);

  for (const r of [0.123, 0.146, 0.171, 0.187]) {
    torus(r, 0.0008, gunmetal, 0, 0, 0.051, wheel);
  }

  // ディスクのドリル穴
  const holes = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.0034, 0.0034, 0.0018, 8),
    groove,
    48
  );

  const dummy = new THREE.Object3D();

  for (let i = 0; i < 48; i++) {
    const a = TAU * (i % 24) / 24 + (i >= 24 ? 0.075 : 0);
    const r = i >= 24 ? 0.174 : 0.150;

    dummy.position.set(
      r * Math.cos(a),
      r * Math.sin(a),
      0.0512
    );

    dummy.rotation.set(PI / 2, 0, 0);
    dummy.updateMatrix();
    holes.setMatrixAt(i, dummy.matrix);
  }

  holes.instanceMatrix.needsUpdate = true;
  wheel.add(holes);

  // ブレーキキャリパー
  const brake = ellipsoid(
    -0.151, 0.021, 0.059,
    0.036, 0.085, 0.024,
    caliper, wheel
  );

  brake.rotation.z = -0.18;

  // 5組のY字スポーク
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5 + PI / 2;

    makeSpoke(wheel, a, -1);
    makeSpoke(wheel, a, 1);
  }

  // センターハブ
  cylinderZ(0.070, 0.029, alloy, 0, 0, 0.091, wheel);
  cylinderZ(0.039, 0.013, gunmetal, 0, 0, 0.110, wheel);
  cylinderZ(0.031, 0.008, chrome, 0, 0, 0.118, wheel);

  torus(0.039, 0.002, alloy, 0, 0, 0.117, wheel);

  // ホイールナット
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5 + PI / 2;
    const x = 0.053 * Math.cos(a);
    const y = 0.053 * Math.sin(a);

    cylinderZ(0.010, 0.005, black, x, y, 0.107, wheel, 12);
    cylinderZ(0.007, 0.009, chrome, x, y, 0.112, wheel, 6);
  }
}

for (const x of wheelXs) {
  for (const s of [-1, 1]) {
    createWheel(x, s);
  }
}

// ============================================================
// スタジオ照明
// ============================================================

const hemisphere = new THREE.HemisphereLight(
  0xf5f9ff,
  0xb8bdc3,
  1.05
);

scene.add(hemisphere);

function directional(color, intensity, x, y, z) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(x, y, z);
  light.target.position.set(0, 0, 0);
  scene.add(light, light.target);
  return light;
}

const keyLight = directional(0xfff6e9, 3.15, 3.7, 7.4, 4.5);

keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -4.2;
keyLight.shadow.camera.right = 4.2;
keyLight.shadow.camera.top = 4.2;
keyLight.shadow.camera.bottom = -4.2;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 18;
keyLight.shadow.bias = -0.00018;
keyLight.shadow.normalBias = 0.012;
keyLight.shadow.radius = 4;
keyLight.shadow.camera.updateProjectionMatrix();

directional(0xd7e9ff, 1.35, -4.8, 3.2, -4.5);
directional(0xffffff, 1.05, 1.2, 4.1, -5.6);
directional(0xe5f3ff, 0.66, -4.0, 2.0, 3.5);

// ============================================================
// 地面・接地影
// ============================================================

const ground = mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({
    color: 0xbfc5cb,
    roughness: 0.84,
    metalness: 0.02
  }),
  scene
);

ground.rotation.x = -PI / 2;
ground.position.y = -0.001;
ground.castShadow = false;
ground.receiveShadow = true;

// 画像テクスチャを使わず頂点アルファで柔らかな接地影を作る
function contactShadow(x, z, rx, rz, opacity, y) {
  const positions = [];
  const colors = [];
  const indices = [];

  const radialSegments = 18;
  const angularSegments = 64;

  for (let j = 0; j <= radialSegments; j++) {
    const r = j / radialSegments;
    const alpha = opacity * Math.pow(1 - r * r, 2.3);

    for (let i = 0; i <= angularSegments; i++) {
      const a = TAU * i / angularSegments;

      positions.push(
        rx * r * Math.cos(a),
        0,
        rz * r * Math.sin(a)
      );

      colors.push(0.022, 0.029, 0.038, alpha);

      if (i < angularSegments && j < radialSegments) {
        const k = j * (angularSegments + 1) + i;

        indices.push(
          k, k + angularSegments + 1, k + 1,
          k + 1, k + angularSegments + 1, k + angularSegments + 2
        );
      }
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(colors, 4)
  );

  geometry.setIndex(indices);

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });

  const shadow = new THREE.Mesh(geometry, material);
  shadow.position.set(x, y, z);
  shadow.renderOrder = 1;
  scene.add(shadow);
}

contactShadow(0, 0, 2.67, 1.30, 0.34, 0.001);
contactShadow(0, 0, 2.16, 0.94, 0.29, 0.002);

for (const x of wheelXs) {
  for (const s of [-1, 1]) {
    contactShadow(x, s * wheelZ, 0.332, 0.189, 0.54, 0.003);
    contactShadow(x, s * wheelZ, 0.181, 0.137, 0.58, 0.004);
  }
}

// ============================================================
// カメラの自動フィッティング
// ============================================================

const initialDirection = V(0.865, 0.427, 1.125).normalize();

camera.position.copy(controls.target)
  .addScaledVector(initialDirection, 7);

camera.lookAt(controls.target);

car.updateMatrixWorld(true);

// 実際の形状の頂点を収集し、投影後の画面占有率から距離を求める
const fitVertices = [];
const tempPoint = new THREE.Vector3();

car.traverse(object => {
  if (!object.isMesh || object.isInstancedMesh) return;

  const position = object.geometry.getAttribute('position');
  if (!position) return;

  for (let i = 0; i < position.count; i++) {
    tempPoint.fromBufferAttribute(position, i);
    tempPoint.applyMatrix4(object.matrixWorld);

    fitVertices.push(
      tempPoint.x,
      tempPoint.y,
      tempPoint.z
    );
  }
});

function fittedDistance(direction, aspect) {
  const right = V(0, 1, 0).cross(direction).normalize();
  const up = direction.clone().cross(right).normalize();

  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanX = tanY * aspect;

  // 左右・上下に約5%ずつ余白を確保
  const fill = 0.90;
  let required = 0;

  for (let i = 0; i < fitVertices.length; i += 3) {
    const x = fitVertices[i] - controls.target.x;
    const y = fitVertices[i + 1] - controls.target.y;
    const z = fitVertices[i + 2] - controls.target.z;

    const horizontal = Math.abs(
      x * right.x + y * right.y + z * right.z
    );

    const vertical = Math.abs(
      x * up.x + y * up.y + z * up.z
    );

    const depth = x * direction.x +
      y * direction.y +
      z * direction.z;

    required = Math.max(
      required,
      depth + horizontal / (tanX * fill),
      depth + vertical / (tanY * fill)
    );
  }

  return required;
}

let lastFitDistance = 0;

function resize() {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);

  const direction = camera.position.clone()
    .sub(controls.target)
    .normalize();

  const currentDistance = camera.position.distanceTo(controls.target);

  const zoomRatio = lastFitDistance > 0
    ? currentDistance / lastFitDistance
    : 1;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const fit = fittedDistance(direction, camera.aspect);

  controls.minDistance = 2.65;
  controls.maxDistance = Math.max(24, fit * 3);

  const distance = clamp(
    fit * zoomRatio,
    controls.minDistance,
    controls.maxDistance
  );

  camera.position.copy(controls.target)
    .addScaledVector(direction, distance);

  lastFitDistance = fit;

  camera.lookAt(controls.target);
  controls.update();
}

resize();

window.addEventListener('resize', resize);

const observer = new ResizeObserver(resize);
observer.observe(canvas);

// ============================================================
// 描画ループ
// ============================================================

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
