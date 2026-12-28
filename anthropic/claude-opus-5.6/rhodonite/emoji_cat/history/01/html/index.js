import Rn from "rhodonite";

// ---------------------------------------------------------------- 数学ヘルパー
const { PI, sin, cos, sqrt, abs, min, max, hypot } = Math;
const TAU = PI * 2;
const clamp = (x, a, b) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const round = (x) => sqrt(max(0, 1 - x * x)); // 円弧の断面
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// ---------------------------------------------------------------- 配色
const COLOR = {
  fur: [1.0, 0.72, 0.1],
  furShade: [0.9, 0.5, 0.05],
  cream: [1.0, 0.9, 0.62],
  blush: [1.0, 0.46, 0.27],
  stripe: [0.96, 0.4, 0.04],
  innerEar: [1.0, 0.52, 0.56],
  eye: [0.025, 0.02, 0.03],
  eyeGlow: [0.2, 0.1, 0.08],
  nose: [1.0, 0.38, 0.45],
  noseShine: [1.0, 0.78, 0.8],
  line: [0.22, 0.08, 0.05],
  mouth: [0.42, 0.06, 0.08],
  tongue: [1.0, 0.45, 0.48],
  whisker: [0.36, 0.17, 0.08],
  white: [1, 1, 1],
};

// ---------------------------------------------------------------- 頭の形状
// 下ぶくれの楕円体に、左右の口元のふくらみを滑らかに足した曲面
const HEAD = { x: 1.55, y: 1.3, z: 1.2, taper: 0.06 };

function muzzleBump(x, y) {
  const g = (cx) =>
    Math.exp(-((x - cx) ** 2) / (2 * 0.17 ** 2) - (y + 0.4) ** 2 / (2 * 0.2 ** 2));
  return 0.13 * (g(-0.22) + g(0.22));
}

// 単位球上の点を頭の表面へ写す
function headPoint(ux, uy, uz) {
  const x = HEAD.x * (1 - HEAD.taper * uy) * ux;
  const y = HEAD.y * uy;
  return [x, y, HEAD.z * uz + muzzleBump(x, y) * smooth(0, 0.5, uz)];
}

// 正面から見た位置 (x, y) における顔表面の z
function faceZ(x, y) {
  const uy = y / HEAD.y;
  const ux = x / (HEAD.x * (1 - HEAD.taper * uy));
  const uz = sqrt(max(0, 1 - ux * ux - uy * uy));
  return HEAD.z * uz + muzzleBump(x, y) * smooth(0, 0.5, uz);
}

function faceNormal(x, y) {
  const e = 0.002;
  return normalize([
    (faceZ(x - e, y) - faceZ(x + e, y)) / (2 * e),
    (faceZ(x, y - e) - faceZ(x, y + e)) / (2 * e),
    1,
  ]);
}

const facePoint = (x, y, lift = 0) => add([x, y, faceZ(x, y)], faceNormal(x, y), lift);

// 顔表面に沿ったローカル座標系
function faceFrame(x, y, lift = 0) {
  const n = faceNormal(x, y);
  const tx = normalize(cross([0, 1, 0], n));
  const ty = cross(n, tx);
  const origin = facePoint(x, y, lift);
  return (px, py, pz) => add(add(add(origin, tx, px), ty, py), n, pz);
}

// ---------------------------------------------------------------- メッシュ生成
function createBuilder(engine) {
  const materials = new Map();

  function material(color, glow = false) {
    const key = color.join() + glow;
    if (!materials.has(key)) {
      const m = Rn.MaterialHelper.createClassicUberMaterial(engine, {
        isLighting: true,
        isSkinning: false,
      });
      m.params.shadingModel = glow
        ? Rn.ShadingModel.Constant.index
        : Rn.ShadingModel.Lambert.index;
      m.params.diffuseColorFactor = Rn.Vector4.fromCopy4(color[0], color[1], color[2], 1);
      materials.set(key, m);
    }
    return materials.get(key);
  }

  // 同じ位置の頂点をまとめて法線を平均し、継ぎ目や極も滑らかにする
  function weldedNormals(points, triangles) {
    const sums = new Map();
    const keys = points.map((p) => p.map((c) => Math.round(c * 20000)).join());
    for (const [a, b, c] of triangles) {
      const n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
      for (const i of [a, b, c]) sums.set(keys[i], add(sums.get(keys[i]) || [0, 0, 0], n));
    }
    return keys.map((k) => {
      const n = sums.get(k) || [0, 0, 1];
      return hypot(n[0], n[1], n[2]) > 0 ? normalize(n) : [0, 0, 1];
    });
  }

  // fn(u, v) -> [x, y, z] の格子面。
  // open: 正面向きの開いた面 / それ以外は体積の符号で表裏を決める
  function surface(nu, nv, fn, mat, { open = false, normal = null } = {}) {
    const points = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) points.push(fn(i / nu, j / nv));
    }
    let triangles = [];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const c = a + nu + 1;
        triangles.push([a, a + 1, c + 1], [a, c + 1, c]);
      }
    }
    let orientation = 0;
    for (const [a, b, c] of triangles) {
      const n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
      orientation += open ? n[2] : dot(points[a], n);
    }
    if (orientation < 0) triangles = triangles.map(([a, b, c]) => [a, c, b]);

    const normals = normal
      ? points.map((p) => normal(p[0], p[1]))
      : weldedNormals(points, triangles);

    const prim = new Rn.Primitive(engine);
    prim.copyVertexData({
      attributes: [new Float32Array(points.flat()), new Float32Array(normals.flat())],
      attributeSemantics: [Rn.VertexAttribute.Position.XYZ, Rn.VertexAttribute.Normal.XYZ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(triangles.flat()),
      material: mat,
    });
    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(prim);
    const entity = Rn.createMeshEntity(engine);
    entity.getMesh().setMesh(mesh);
    return entity;
  }

  // ローカル座標系に置く楕円体。outline(θ) で輪郭を変形できる
  function blob(frame, rx, ry, rz, mat, outline = () => 1) {
    return surface(40, 28, (u, v) => {
      const a = u * TAU;
      const r = sin(v * PI) * outline(a);
      return frame(rx * r * cos(a), ry * r * sin(a), rz * cos(v * PI));
    }, mat);
  }

  // 両端が丸いチューブ。path(t) は曲線、radius(t) は太さ
  function tube(path, radius, mat, segments = 40, cap = 0.05) {
    return surface(12, segments, (u, v) => {
      const t = (1 - cos(v * PI)) / 2;
      const e = 0.001;
      const tangent = normalize(sub(path(min(1, t + e)), path(max(0, t - e))));
      const side = normalize(cross(tangent, [0, 0, 1]));
      const up = cross(side, tangent);
      const d = min(t, 1 - t);
      const r = radius(t) * (d < cap ? round(1 - d / cap) : 1);
      const a = u * TAU;
      return add(add(path(t), side, r * cos(a)), up, r * sin(a));
    }, mat);
  }

  // 顔表面に沿う同心円状のグラデーション（ほお紅や柔らかな陰に使用）
  function gradient(cx, cy, rx, ry, inner, outer, steps) {
    for (let k = 0; k < steps; k++) {
      const t = smooth(0, 1, (k + 0.5) / steps);
      const color = inner.map((c, i) => mix(c, outer[i], t));
      surface(56, 2, (u, v) => {
        const r = (k + v) / steps;
        return facePoint(cx + rx * r * cos(u * TAU), cy + ry * r * sin(u * TAU), 0.006);
      }, material(color), { open: true, normal: faceNormal });
    }
  }

  return { material, surface, blob, tube, gradient };
}

// ---------------------------------------------------------------- 各パーツ
function buildHead({ surface, gradient, material }) {
  surface(128, 96, (u, v) => {
    const r = sin(v * PI);
    return headPoint(r * sin(u * TAU), cos(v * PI), r * cos(u * TAU));
  }, material(COLOR.fur));

  gradient(0, -0.42, 0.62, 0.4, COLOR.cream, COLOR.fur, 16);
  for (const side of [-1, 1]) {
    gradient(side * 0.86, -0.28, 0.24, 0.17, COLOR.blush, COLOR.fur, 12);
    gradient(side * 0.56, 0.2, 0.3, 0.37, COLOR.furShade, COLOR.fur, 12);
  }
}

function buildEars({ surface, material }) {
  const tilt = 0.3;
  const width = 0.6;
  const height = 1.45;
  const pinkEnd = 0.84;

  // 先端だけ少し丸い三角形
  const profile = (t) => 0.65 * (1 - t) + 0.35 * round(t);

  // t: 根元→先端、q: 横方向 -1〜1
  const earPoint = (side, t, q, depth) => {
    const x = width * profile(t) * q;
    const y = height * t;
    return [
      side * (0.86 + sin(tilt) * y + cos(tilt) * x),
      0.55 + cos(tilt) * y - sin(tilt) * x,
      0.06 + depth - 0.12 * x,
    ];
  };

  // 前面は縁を残して内側をくぼませる
  const frontDepth = (t, q) => {
    const dish = (1 - smooth(0.4, 0.85, abs(q))) * (1 - smooth(0.7, 0.92, t));
    return profile(t) * (0.18 * round(q) - 0.24 * dish);
  };

  for (const side of [-1, 1]) {
    surface(96, 48, (u, v) => {
      const a = u * TAU;
      const t = sin((v * PI) / 2);
      const q = clamp(cos(a), -1, 1);
      const depth = sin(a) >= 0 ? frontDepth(t, q) : 0.26 * profile(t) * sin(a);
      return earPoint(side, t, q, depth);
    }, material(COLOR.fur));

    surface(40, 40, (u, v) => {
      const t = pinkEnd * sin((v * PI) / 2);
      const q = (2 * u - 1) * 0.66 * sqrt(max(0, 1 - (t / pinkEnd) ** 3));
      return earPoint(side, t, q, frontDepth(t, q) + 0.015);
    }, material(COLOR.innerEar), { open: true });
  }
}

function buildStripes({ surface, material }) {
  // center: 横位置、spread: 上へ向かう広がり、from/to: 仰角（度）
  const stripes = [
    { center: 0, spread: 0, half: 0.06, from: 31, to: 96 },
    { center: -0.21, spread: -0.06, half: 0.052, from: 41, to: 88 },
    { center: 0.21, spread: 0.06, half: 0.052, from: 41, to: 88 },
  ];
  for (const s of stripes) {
    surface(18, 48, (u, v) => {
      const t = (1 - cos(v * PI)) / 2;
      const taper = t ** 0.55 * sqrt(max(0, 1 - t ** 8));
      const ux = s.center + s.spread * t - s.half * taper * cos(u * PI);
      const angle = (mix(s.from, s.to, t) * PI) / 180;
      const k = round(ux);
      const uy = k * sin(angle);
      const uz = k * cos(angle);
      const n = normalize([ux / HEAD.x, uy / HEAD.y, uz / HEAD.z]);
      return add(headPoint(ux, uy, uz), n, -0.012 + 0.055 * sin(u * PI) * taper);
    }, material(COLOR.stripe), { open: true });
  }
}

function buildEyes({ surface, blob, material }) {
  const rx = 0.2;
  const ry = 0.27;
  const rz = 0.14;

  for (const side of [-1, 1]) {
    const frame = faceFrame(side * 0.56, 0.2, -0.03);
    blob(frame, rx, ry, rz, material(COLOR.eye));

    // 眼球の丸みに沿って貼り付く光
    const reflection = (cx, cy, w, h, lift, mat) =>
      surface(32, 6, (u, v) => {
        const x = cx + w * v * cos(u * TAU);
        const y = cy + h * v * sin(u * TAU);
        const z = rz * sqrt(max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2));
        return frame(x, y, z + lift);
      }, mat, { open: true });

    // 下側にほのかな映り込み
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const size = 1 - k * 0.13;
      const color = COLOR.eye.map((c, i) => mix(c, COLOR.eyeGlow[i], (k + 1) / steps));
      reflection(0, -0.13, 0.12 * size, 0.085 * size, 0.003 + k * 0.0012, material(color));
    }
    reflection(-0.062, 0.1, 0.064, 0.076, 0.012, material(COLOR.white, true));
    reflection(0.07, -0.1, 0.028, 0.034, 0.014, material(COLOR.white, true));
  }
}

function buildNoseAndMouth({ surface, blob, tube, material }) {
  // 下向きの丸い三角形の鼻
  const nose = faceFrame(0, -0.17, 0);
  blob(nose, 0.17, 0.13, 0.1, material(COLOR.nose),
    (a) => 1 + 0.12 * cos(3 * (a + PI / 2)));
  blob((x, y, z) => nose(x - 0.05, y + 0.045, z + 0.082),
    0.036, 0.018, 0.012, material(COLOR.noseShine, true));

  // 「ω」型の上唇と、開いて笑う下唇
  const lipWidth = 0.4;
  const openWidth = 0.23;
  const upperLip = (x) => {
    const t = abs(x) / lipWidth;
    return -0.42 - 0.13 * sin(PI * t) + 0.06 * t * t;
  };
  const corner = upperLip(openWidth);
  const lowerLip = (x) => corner - 0.24 * round(x / openWidth);

  surface(40, 16, (u, v) => {
    const x = -openWidth * cos(u * PI);
    return facePoint(x, mix(lowerLip(x), upperLip(x), v), 0.012);
  }, material(COLOR.mouth), { open: true });

  const tongueWidth = 0.16;
  const tongueBase = lowerLip(tongueWidth);
  surface(32, 16, (u, v) => {
    const x = -tongueWidth * cos(u * PI);
    const arch = sin(u * PI);
    const y = mix(lowerLip(x), tongueBase + 0.1 * arch, v);
    return facePoint(x, y, 0.016 + 0.03 * sin(v * PI) * arch);
  }, material(COLOR.tongue), { open: true });

  const line = material(COLOR.line);
  const thickness = () => 0.021;
  tube((t) => facePoint(0, mix(-0.27, -0.42, t), 0.012), thickness, line, 20, 0.12);
  for (const side of [-1, 1]) {
    tube((t) => facePoint(side * lipWidth * t, upperLip(lipWidth * t), 0.012),
      thickness, line, 48);
  }
  tube((t) => {
    const x = -openWidth * cos(t * PI);
    return facePoint(x, corner - 0.24 * sin(t * PI), 0.012);
  }, thickness, line, 56, 0.03);
}

function buildWhiskers({ tube, material }) {
  for (const side of [-1, 1]) {
    for (const row of [-1, 0, 1]) {
      const rootY = -0.24 + row * 0.14;
      const start = facePoint(side * 1.03, rootY, -0.02);
      const middle = [side * 1.48, rootY + row * 0.1 + 0.05, 0.95];
      const end = [side * (2.03 - 0.06 * abs(row)), -0.23 + row * 0.4, 0.74];
      tube(
        (t) => start.map((p, i) =>
          (1 - t) ** 2 * p + 2 * t * (1 - t) * middle[i] + t * t * end[i]),
        (t) => mix(0.024, 0.009, t),
        material(COLOR.whisker), 36, 0.03,
      );
    }
  }
}

// ---------------------------------------------------------------- 照明
function buildLights(engine) {
  const directional = (intensity, x, y) => {
    const entity = Rn.createLightEntity(engine);
    entity.getLight().type = Rn.LightType.Directional;
    entity.getLight().intensity = intensity;
    entity.localEulerAngles = Rn.Vector3.fromCopy3(x, y, 0);
  };
  directional(0.72, -0.6, -0.4); // 主光: 左上手前
  directional(0.16, -0.1, 0.8); // 補助光: 右手前
  directional(0.38, -0.5, 2.7); // 背面光: 後ろから見ても立体的に

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.32;
}

// ---------------------------------------------------------------- 視点操作
function createOrbit(engine, canvas) {
  const FOV = 40;
  const TARGET = [0, 0.32, 0];
  const entity = Rn.createCameraEntity(engine, true);
  const cam = entity.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(FOV);
  cam.zNear = 0.1;
  cam.zFar = 100;

  const goal = { yaw: 0.14, pitch: 0.05, zoom: 1 };
  const view = { ...goal };
  const pointers = new Map();
  let fitDistance = 6.6;
  let lastTime = performance.now();

  const setZoom = (z) => { goal.zoom = clamp(z, 0.55, 2.2); };
  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return hypot(a.x - b.x, a.y - b.y);
  };

  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size === 2 ? pinchLength() : 0;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 1) {
      goal.yaw -= dx * 0.008;
      goal.pitch = clamp(goal.pitch + dy * 0.008, -1.4, 1.4);
    } else if (pointers.size === 2) {
      setZoom((goal.zoom * before) / max(1, pinchLength()));
    }
  });
  const release = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    setZoom(goal.zoom * Math.exp(clamp(e.deltaY * unit, -300, 300) * 0.001));
  }, { passive: false });

  function resize() {
    engine.resizeCanvas(max(1, canvas.clientWidth), max(1, canvas.clientHeight));
    const aspect = canvas.width / canvas.height;
    cam.aspect = aspect;
    // 縦長では横幅（ひげ）、横長では高さ（耳）を基準に全体を収める
    fitDistance = max(1.8, 2.15 / aspect) / Math.tan((FOV * PI) / 360) + 0.7;
  }

  function update() {
    const now = performance.now();
    const ease = 1 - Math.exp(-min(0.1, (now - lastTime) / 1000) * 14);
    lastTime = now;
    for (const key of ["yaw", "pitch", "zoom"]) view[key] = mix(view[key], goal[key], ease);

    const d = [
      sin(view.yaw) * cos(view.pitch),
      sin(view.pitch),
      cos(view.yaw) * cos(view.pitch),
    ];
    const p = add(TARGET, d, fitDistance * view.zoom);
    entity.localPosition = Rn.Vector3.fromCopy3(p[0], p[1], p[2]);
    cam.direction = Rn.Vector3.fromCopy3(-d[0], -d[1], -d[2]);
  }

  resize();
  update();
  window.addEventListener("resize", resize);
  return { update };
}

// ---------------------------------------------------------------- メイン
async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({ backend: Rn.RenderBackend.WebGL2, canvas });

  const orbit = createOrbit(engine, canvas);
  buildLights(engine);

  const builder = createBuilder(engine);
  buildHead(builder);
  buildEars(builder);
  buildStripes(builder);
  buildEyes(builder);
  buildNoseAndMouth(builder);
  buildWhiskers(builder);

  const background = Rn.Vector4.fromCopy4(0.56, 0.8, 0.86, 1);
  engine.startRenderLoop(() => {
    orbit.update();
    engine.processAuto(background);
  });
}

main().catch(console.error);
