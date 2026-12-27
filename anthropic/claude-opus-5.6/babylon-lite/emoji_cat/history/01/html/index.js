import {
  createEngine, createSceneContext, createArcRotateCamera, attachControl,
  setCameraLimits, createHemisphericLight, createDirectionalLight,
  createStandardMaterial, createMeshFromData, addToScene, registerScene,
  startEngine, resizeEngine,
} from "@babylonjs/lite";

// ---------------------------------------------------------------- ベクトル
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

// ------------------------------------------------------------ 曲面ジオメトリ
// fn(u, v) を格子状に評価し、同じ位置の頂点を溶接して滑らかな法線を作る。
// 開いた面では hint に外向きの方向を渡す。閉じた面は体積の符号で判定する。
function buildSurface(rows, cols, fn, hint = null) {
  const points = [];
  const welded = new Map();
  const grid = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const p = fn(i / rows, j / cols);
      const key = p.map((v) => Math.round(v * 1e5)).join(",");
      if (!welded.has(key)) {
        welded.set(key, points.length);
        points.push(p);
      }
      grid.push(welded.get(key));
    }
  }

  const triangles = [];
  const normals = points.map(() => [0, 0, 0]);
  let orientation = 0;
  const addTriangle = (a, b, c) => {
    if (a === b || b === c || c === a) return;
    const n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    orientation += dot(n, hint || points[a]);
    for (const index of [a, b, c]) normals[index] = add(normals[index], n);
    triangles.push([a, b, c]);
  };
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = grid[i * (cols + 1) + j];
      const b = grid[i * (cols + 1) + j + 1];
      const c = grid[(i + 1) * (cols + 1) + j];
      const d = grid[(i + 1) * (cols + 1) + j + 1];
      addTriangle(a, b, c);
      addTriangle(b, d, c);
    }
  }

  // Babylon の表面は、幾何学的な外積が外向き法線と逆になる巻き順。
  const sign = orientation >= 0 ? 1 : -1;
  const indices = triangles.flatMap(([a, b, c]) => (sign > 0 ? [a, c, b] : [a, b, c]));
  return {
    positions: new Float32Array(points.flat()),
    normals: new Float32Array(
      normals.flatMap((n) => normalize(n).map((v) => v * sign)),
    ),
    indices: new Uint32Array(indices),
  };
}

// ---------------------------------------------------------------- 頭の形状
const HEAD = { x: 1.52, y: 1.3, z: 1.2, power: 2.2 };
const BUMPS = [
  { dir: normalize([-0.24, -0.4, -1]), height: 0.075, width: 0.06 },
  { dir: normalize([0.24, -0.4, -1]), height: 0.075, width: 0.06 },
  { dir: normalize([-0.95, -0.38, -0.4]), height: 0.045, width: 0.2 },
  { dir: normalize([0.95, -0.38, -0.4]), height: 0.045, width: 0.2 },
];

// 中心から単位方向 d に進んだときの表面までの距離。
function headRadius(d) {
  const n = HEAD.power;
  const width = HEAD.x * (1 - 0.05 * d[1]);
  const base = (
    (Math.abs(d[0]) / width) ** n +
    (Math.abs(d[1]) / HEAD.y) ** n +
    (Math.abs(d[2]) / HEAD.z) ** n
  ) ** (-1 / n);
  let swell = 1;
  for (const bump of BUMPS) {
    const offset = sub(d, bump.dir);
    swell += bump.height * Math.exp(-dot(offset, offset) / bump.width);
  }
  return base * swell;
}

const headDistance = (p) => Math.hypot(p[0], p[1], p[2]) - headRadius(normalize(p));

function headNormal(p) {
  const e = 0.002;
  return normalize([[e, 0, 0], [0, e, 0], [0, 0, e]].map(
    (axis) => headDistance(add(p, axis)) - headDistance(sub(p, axis)),
  ));
}

// 正面から見た (x, y) を頭の表面へ投影する。
function onFace(x, y) {
  let near = 0;
  let far = 3;
  for (let i = 0; i < 36; i++) {
    const middle = (near + far) / 2;
    if (headDistance([x, y, -middle]) < 0) near = middle;
    else far = middle;
  }
  const p = [x, y, -(near + far) / 2];
  return { p, n: headNormal(p) };
}

// 額から頭頂へ回り込む角度座標。縞模様に使う。
function onForehead(x, elevation) {
  const d = [
    Math.sin(x),
    Math.cos(x) * Math.sin(elevation),
    -Math.cos(x) * Math.cos(elevation),
  ];
  const r = headRadius(d);
  const p = [d[0] * r, d[1] * r, d[2] * r];
  return { p, n: headNormal(p) };
}

const headGeometry = () => buildSurface(80, 120, (u, v) => {
  const theta = u * Math.PI;
  const phi = v * TAU;
  const d = [
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi),
  ];
  const r = headRadius(d);
  return [d[0] * r, d[1] * r, d[2] * r];
});

// ------------------------------------------------ 表面に沿うふくらんだパーツ
// outline(angle) は中心からの輪郭、lift は埋め込み量、height は盛り上がり。
function pad(place, center, outline, height, lift = -0.01) {
  const hint = place(center[0], center[1]).n;
  return buildSurface(14, 56, (u, v) => {
    const t = u * Math.PI / 2;
    const [ox, oy] = outline(v * TAU);
    const s = Math.sin(t);
    const { p, n } = place(center[0] + ox * s, center[1] + oy * s);
    return add(p, n, lift + height * Math.cos(t));
  }, hint);
}

const ellipse = (rx, ry) => (a) => [rx * Math.cos(a), ry * Math.sin(a)];

// ------------------------------------------------------ 先細りのチューブ
function sweep(path, radius, steps = 40, sides = 12) {
  return buildSurface(steps, sides, (u, v) => {
    const e = 0.004;
    const tangent = normalize(sub(path(Math.min(1, u + e)), path(Math.max(0, u - e))));
    const side = normalize(cross(tangent, [0, 0, 1]));
    const up = cross(tangent, side);
    const r = u === 0 || u === 1 ? 0 : radius(u);
    const a = v * TAU;
    return add(add(path(u), side, Math.cos(a) * r), up, Math.sin(a) * r);
  });
}

// -------------------------------------------------------------------- 耳
const EAR = { x: 0.82, y: 0.66, z: 0.02, width: 0.62, height: 1.25, depth: 0.32, tilt: 0.42 };
const earProfile = (s) => 0.85 * (1 - s) + 0.15 * Math.sqrt(Math.max(0, 1 - s));

function earPoint(side, across, s, z) {
  const x = EAR.width * earProfile(s) * across;
  const y = EAR.height * s;
  const c = Math.cos(EAR.tilt);
  const n = Math.sin(EAR.tilt);
  return [side * (EAR.x + x * c + y * n), EAR.y - x * n + y * c, EAR.z + z];
}

// 縁を残して中央をくぼませた、耳の前面。
function earFront(across, s) {
  const q = Math.max(0, 1 - across * across);
  const hollow = 1.5 * (1 - smoothstep(0.6, 0.95, s));
  return -EAR.depth * earProfile(s) * (Math.sqrt(q) - hollow * q * q);
}

const earGeometry = (side) => buildSurface(44, 64, (u, v) => {
  if (u === 0) return earPoint(side, 0, 0, 0);
  const s = 1 - (1 - u) ** 2;
  const a = v * TAU;
  const across = Math.cos(a);
  const z = Math.sin(a) >= 0
    ? EAR.depth * earProfile(s) * Math.sin(a)
    : earFront(across, s);
  return earPoint(side, across, s, z);
});

const innerEarGeometry = (side) => buildSurface(32, 28, (u, v) => {
  const k = Math.sin(u * Math.PI / 2);
  const s = 0.12 + 0.7 * k;
  const edge = v * 2 - 1;
  const across = edge * 0.68 * Math.sqrt(Math.max(0, 1 - k ** 4));
  const lift = -0.008 + 0.03 * (1 - edge ** 4);
  return earPoint(side, across, s, earFront(across, s) - lift);
}, [0, 0, -1]);

// ---------------------------------------------------------------- 口の曲線
const MOUTH_WIDTH = 0.42;
function smileY(x) {
  const t = Math.min(1, Math.abs(x) / MOUTH_WIDTH);
  return -0.47 - 0.155 * Math.sin(Math.PI * t ** 0.8) + 0.06 * t * t;
}

function createMaterial(diffuse, specular = 0.1, power = 32, emissive = [0, 0, 0]) {
  const material = createStandardMaterial();
  material.diffuseColor = diffuse;
  material.specularColor = [specular, specular, specular];
  material.specularPower = power;
  material.emissiveColor = emissive;
  return material;
}

// ---------------------------------------------------------------- 猫の顔
function buildCat(put) {
  const fur = createMaterial([0.98, 0.7, 0.12], 0.16, 36, [0.13, 0.075, 0.01]);
  const cream = createMaterial([1.0, 0.87, 0.55], 0.1, 28, [0.1, 0.075, 0.035]);
  const orange = createMaterial([0.95, 0.37, 0.05], 0.14, 32, [0.08, 0.025, 0]);
  const pink = createMaterial([0.98, 0.48, 0.54], 0.12, 28, [0.09, 0.035, 0.045]);
  const nosePink = createMaterial([0.96, 0.34, 0.43], 0.5, 70, [0.08, 0.02, 0.03]);
  const blush = createMaterial([1.0, 0.52, 0.24], 0.08, 24, [0.09, 0.035, 0.015]);
  const black = createMaterial([0.018, 0.014, 0.018], 0.9, 120);
  const shine = createMaterial([1, 1, 1], 0.3, 60, [0.75, 0.75, 0.75]);
  const brown = createMaterial([0.24, 0.1, 0.05], 0.2, 40, [0.02, 0.008, 0.004]);
  const mouthRed = createMaterial([0.42, 0.06, 0.08], 0.15, 32, [0.03, 0, 0.005]);

  put("head", headGeometry(), fur);

  for (const side of [-1, 1]) {
    put("ear", earGeometry(side), fur);
    put("innerEar", innerEarGeometry(side), pink);
  }

  // 額の縞。頭頂へ回り込み、上ほど太い。
  for (const stripe of [
    { x: -0.31, y: 1.0, length: 0.34, slope: -0.1 },
    { x: 0, y: 0.98, length: 0.45, slope: 0 },
    { x: 0.31, y: 1.0, length: 0.34, slope: 0.1 },
  ]) {
    put("stripe", pad(onForehead, [stripe.x, stripe.y], (a) => {
      const along = Math.sin(a);
      const across = 0.078 * Math.cos(a) * (1 + 0.35 * along);
      return [across + stripe.slope * along, stripe.length * along];
    }, 0.045), orange);
  }

  // 口元と頬
  put("muzzle", pad(onFace, [0, -0.45], (a) => {
    const c = Math.cos(a);
    const waist = 1 - 0.18 * Math.exp(-((c / 0.35) ** 2));
    return [0.6 * c, 0.33 * Math.sin(a) * waist];
  }, 0.035), cream);
  for (const side of [-1, 1]) {
    put("blush", pad(onFace, [side * 0.95, -0.2], ellipse(0.15, 0.095), 0.025), blush);
  }

  // 目: 黒い光沢のドームに、曲面に沿った映り込みを重ねる。
  const eye = { x: 0.56, y: 0.1, rx: 0.19, ry: 0.255, height: 0.14, lift: -0.012 };
  for (const side of [-1, 1]) {
    const cx = side * eye.x;
    put("eye", pad(onFace, [cx, eye.y], ellipse(eye.rx, eye.ry), eye.height, eye.lift), black);

    const onEye = (x, y) => {
      const { p, n } = onFace(x, y);
      const rho2 = ((x - cx) / eye.rx) ** 2 + ((y - eye.y) / eye.ry) ** 2;
      const dome = eye.height * Math.sqrt(Math.max(0, 1 - rho2));
      return { p: add(p, n, eye.lift + dome), n };
    };
    put("eyeShine", pad(onEye, [cx - 0.058, eye.y + 0.1], ellipse(0.055, 0.068), 0.02, -0.004), shine);
    put("eyeShineSmall", pad(onEye, [cx + 0.065, eye.y - 0.1], ellipse(0.025, 0.03), 0.016, -0.004), shine);
  }

  // 鼻: 丸みのある逆三角形
  put("nose", pad(onFace, [0, -0.2], (a) => [
    0.145 * Math.cos(a) * (1 + 0.32 * Math.sin(a)),
    0.095 * Math.sin(a),
  ], 0.11), nosePink);

  // 開いた口は、上側が口の線、下側が丸い弧。
  const openWidth = 0.17;
  const openCenter = -0.65;
  put("openMouth", pad(onFace, [0, openCenter], (a) => {
    const x = openWidth * Math.cos(a);
    const y = Math.sin(a) >= 0 ? smileY(x) : smileY(openWidth) + 0.15 * Math.sin(a);
    return [x, y - openCenter];
  }, 0.03, 0.012), mouthRed);
  put("tongue", pad(onFace, [0, -0.708], ellipse(0.095, 0.046), 0.035, 0.026), pink);

  const lineOnFace = (x, y) => {
    const { p, n } = onFace(x, y);
    return add(p, n, 0.034);
  };
  put("philtrum", sweep((u) => lineOnFace(0, -0.27 - 0.2 * u), () => 0.02, 16), brown);
  for (const side of [-1, 1]) {
    put("smile", sweep((u) => {
      const x = side * MOUTH_WIDTH * u;
      return lineOnFace(x, smileY(x));
    }, (u) => 0.023 * Math.sqrt(1 - u ** 10 * 0.8), 44), brown);
  }

  // ひげ: 頬から前へ張り出し、外側へしなる。
  for (const side of [-1, 1]) {
    for (const whisker of [
      { rootX: 0.7, rootY: -0.27, midY: -0.15, endY: -0.06, endX: 1.86 },
      { rootX: 0.74, rootY: -0.4, midY: -0.37, endY: -0.4, endX: 1.92 },
      { rootX: 0.7, rootY: -0.53, midY: -0.6, endY: -0.75, endX: 1.84 },
    ]) {
      const root = onFace(side * whisker.rootX, whisker.rootY).p;
      const middle = [side * 1.3, whisker.midY, -1.16];
      const end = [side * whisker.endX, whisker.endY, -0.82];
      put("whisker", sweep((u) => mix(mix(root, middle, u), mix(middle, end, u), u),
        (u) => 0.02 * (1 - 0.8 * u), 36, 10), brown);
      put("whiskerRoot", pad(onFace, [side * whisker.rootX, whisker.rootY],
        ellipse(0.032, 0.032), 0.032), brown);
    }
  }
}

// ---------------------------------------------------------- 台座と接地影
function buildStand(put) {
  const top = -1.275;
  const radius = 1.3;
  const bevel = 0.05;
  const baseColor = [0.9, 0.93, 0.97];
  const shadowColor = [0.34, 0.4, 0.54];

  const profile = [[0, top]];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10;
    profile.push([radius + bevel * Math.sin(a), top - bevel + bevel * Math.cos(a)]);
  }
  profile.push([0, top - bevel * 2]);
  const rows = profile.length - 1;
  put("stand", buildSurface(rows, 96, (u, v) => {
    const [r, y] = profile[Math.round(u * rows)];
    return [r * Math.cos(v * TAU), y, r * Math.sin(v * TAU)];
  }), createMaterial(baseColor, 0.08, 32, [0.06, 0.07, 0.09]));

  // 色を少しずつ変えた同心リングで、柔らかな影を表す。
  const rings = 24;
  const shadowRadius = 1.18;
  for (let i = 0; i < rings; i++) {
    const color = mix(shadowColor, baseColor, smoothstep(0.1, 1, (i + 0.5) / rings));
    put("contactShadow", buildSurface(1, 72, (u, v) => {
      const r = shadowRadius * (i + u) / rings;
      return [0.06 + r * Math.cos(v * TAU), top + 0.004, 0.05 + r * Math.sin(v * TAU)];
    }, [0, 1, 0]), createMaterial(color, 0.02, 16, [0.06, 0.07, 0.09]));
  }
}

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.touchAction = "none";

  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.6, g: 0.82, b: 0.91, a: 1 };

  const camera = createArcRotateCamera(-Math.PI / 2 - 0.08, 1.47, 5.9, { x: 0, y: 0.08, z: 0 });
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, { lowerRadiusLimit: 3.2, upperRadiusLimit: 14 }, scene);

  // 縦長では垂直画角を広げ、横幅の収まりとユーザーのズーム量を保つ。
  const fitCamera = () => {
    const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    camera.fov = 2 * Math.atan(Math.tan(0.4) / Math.min(1, aspect));
  };
  fitCamera();

  // 空からの環境光、左上手前の主光、右後方のリムライト
  addToScene(scene, createHemisphericLight([0, 1, 0], 0.6));
  addToScene(scene, createDirectionalLight(normalize([0.5, -0.7, 1]), 0.66));
  addToScene(scene, createDirectionalLight(normalize([-0.8, -0.15, -0.65]), 0.35));

  const put = (name, geometry, material) => {
    const mesh = createMeshFromData(
      engine, name, geometry.positions, geometry.normals, geometry.indices,
    );
    mesh.material = material;
    addToScene(scene, mesh);
  };
  buildStand(put);
  buildCat(put);

  await registerScene(scene);
  await startEngine(engine);

  const handleResize = () => {
    fitCamera();
    resizeEngine(engine);
  };
  window.addEventListener("resize", handleResize);
  handleResize();
}

main().catch(console.error);
