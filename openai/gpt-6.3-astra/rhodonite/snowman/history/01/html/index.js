import Rn from "rhodonite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas
  });

  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);
  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, exp, abs, max, min } = Math;

  // 再現可能な乱数
  let seed = 270122;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const range = (a, b) => a + (b - a) * random();
  const clamp = (x, a, b) => max(a, min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;

  const add = (a, b) => a.map((n, i) => n + b[i]);
  const sub = (a, b) => a.map((n, i) => n - b[i]);
  const mul = (a, s) => a.map(n => n * s);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

  // ---------------------------------------------------------------------------
  // カメラと照明
  // ---------------------------------------------------------------------------

  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.zNear = 0.05;
  cam.zFar = 120;

  function directional(intensity, x, y) {
    const entity = Rn.createLightEntity(engine);
    const light = entity.getLight();
    light.type = Rn.LightType.Directional;
    light.intensity = intensity;
    entity.localEulerAngles = v(x, y, 0);
  }

  directional(0.78, -0.88, -0.58);
  directional(0.22, -0.35, 2.48);

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.43;

  // ---------------------------------------------------------------------------
  // マテリアル
  // ---------------------------------------------------------------------------

  const materials = new Map();

  function mat(hex, constant = false) {
    const key = hex + (constant ? ":constant" : ":lambert");
    if (materials.has(key)) return materials.get(key);

    const n = parseInt(hex, 16);
    const material = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false
    });

    material.params.shadingModel = constant
      ? Rn.ShadingModel.Constant.index
      : Rn.ShadingModel.Lambert.index;

    material.params.diffuseColorFactor = Rn.Vector4.fromCopy4(
      ((n >> 16) & 255) / 255,
      ((n >> 8) & 255) / 255,
      (n & 255) / 255,
      1
    );

    materials.set(key, material);
    return material;
  }

  const snow = mat("f5fbff");
  const snowSoft = mat("e8f4ff");
  const snowShade = mat("c2d9ed");
  const snowDeep = mat("9ebbd5");
  const snowBright = mat("ffffff");

  const coal = mat("182333");
  const coalEdge = mat("344457");
  const glint = mat("eefaff", true);

  const felt = mat("142031");
  const feltTop = mat("26364a");
  const feltEdge = mat("35465a");

  const red = mat("db2338");
  const redLight = mat("f33b45");
  const redDark = mat("a61930");
  const redDeep = mat("781c32");
  const cream = mat("ffe5ad");

  const carrot = mat("ff8125");
  const carrotLight = mat("ff9e37");
  const carrotDark = mat("d45617");

  const wood = mat("694333");
  const woodLight = mat("916044");
  const woodDark = mat("422f2b");

  const pineDark = mat("113c3c");
  const pine = mat("14574e");
  const pineLight = mat("227564");
  const holly = mat("238052");
  const berry = mat("ed3040");

  const iron = mat("253448");
  const ironEdge = mat("46576a");
  const brass = mat("c78b40");
  const brassLight = mat("f3bd62");
  const glass = mat("ffb83f", true);
  const glassLight = mat("ffe18a", true);
  const flame = mat("fff4bd", true);

  // ---------------------------------------------------------------------------
  // 同じマテリアルの三角形をまとめて描画
  // ---------------------------------------------------------------------------

  const batches = new Map();

  function batch(material) {
    if (!batches.has(material)) {
      batches.set(material, {
        positions: [],
        normals: [],
        indices: []
      });
    }
    return batches.get(material);
  }

  function vertex(b, p, n) {
    const index = b.positions.length / 3;
    b.positions.push(...p);
    b.normals.push(...n);
    return index;
  }

  function buildMeshes() {
    for (const [material, data] of batches) {
      if (!data.indices.length) continue;

      const prim = new Rn.Primitive(engine);
      prim.copyVertexData({
        attributes: [
          new Float32Array(data.positions),
          new Float32Array(data.normals)
        ],
        attributeSemantics: [
          Rn.VertexAttribute.Position.XYZ,
          Rn.VertexAttribute.Normal.XYZ
        ],
        primitiveMode: Rn.PrimitiveMode.Triangles,
        indices: new Uint32Array(data.indices),
        material
      });

      const mesh = new Rn.Mesh(engine);
      mesh.addPrimitive(prim);

      const entity = Rn.createMeshEntity(engine);
      entity.getMesh().setMesh(mesh);
    }

    batches.clear();
  }

  // 円周方向に閉じた滑らかな曲面。下から上へリングを並べる。
  function surface(columns, rows, point, material) {
    const points = [];
    const normals = [];
    const caches = new Map();

    for (let j = 0; j <= rows; j++) {
      const ring = [];
      for (let i = 0; i < columns; i++) {
        ring.push(point(TAU * i / columns, j / rows, j, i));
      }
      points.push(ring);
    }

    for (let j = 0; j <= rows; j++) {
      const ring = [];

      for (let i = 0; i < columns; i++) {
        const left = (i + columns - 1) % columns;
        const right = (i + 1) % columns;
        const lo = max(0, j - 1);
        const hi = min(rows, j + 1);

        let tangent = sub(points[j][right], points[j][left]);

        if (Math.hypot(...tangent) < 1e-7) {
          const k = j === 0 ? hi : lo;
          tangent = sub(points[k][right], points[k][left]);
        }

        const vertical = sub(points[hi][i], points[lo][i]);
        ring.push(unit(cross(tangent, vertical)));
      }

      normals.push(ring);
    }

    function index(m, j, i) {
      if (!caches.has(m)) caches.set(m, new Map());
      const cache = caches.get(m);
      const key = j * columns + i;

      if (!cache.has(key)) {
        cache.set(key, vertex(batch(m), points[j][i], normals[j][i]));
      }

      return cache.get(key);
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const k = (i + 1) % columns;
        const m = typeof material === "function"
          ? material((i + 0.5) * TAU / columns, (j + 0.5) / rows, j)
          : material;

        const a = index(m, j, i);
        const b = index(m, j, k);
        const c = index(m, j + 1, k);
        const d = index(m, j + 1, i);

        batch(m).indices.push(a, b, d, b, c, d);
      }
    }
  }

  function ellipsoid(center, radii, material, columns = 24, rows = 16, deform) {
    surface(columns, rows, (a, t) => {
      const latitude = (t - 0.5) * PI;
      const r = cos(latitude);
      const p = [
        radii[0] * r * sin(a),
        radii[1] * sin(latitude),
        radii[2] * r * cos(a)
      ];
      return add(center, deform ? deform(p, a, latitude) : p);
    }, material);
  }

  function ball(p, r, material, segments = 14) {
    ellipsoid(p, [r, r, r], material, segments, max(6, Math.floor(segments * 0.7)));
  }

  function basis(axis) {
    const y = unit(axis);
    const ref = abs(y[2]) < 0.92 ? [0, 0, 1] : [1, 0, 0];
    const x = unit(cross(y, ref));
    const z = unit(cross(x, y));
    return { x, y, z };
  }

  function transform(origin, frame, x, y, z) {
    return add(origin, add(
      mul(frame.x, x),
      add(mul(frame.y, y), mul(frame.z, z))
    ));
  }

  function lathe(origin, axis, profile, material, segments = 40) {
    const frame = basis(axis);

    surface(segments, profile.length - 1, (a, t, j) => {
      const [radius, height] = profile[j];
      return transform(
        origin, frame,
        radius * sin(a), height, radius * cos(a)
      );
    }, material);
  }

  function rod(a, b, ra, rb, material, segments = 12) {
    const axis = sub(b, a);
    const length = Math.hypot(...axis);
    if (length < 1e-6) return;

    lathe(a, axis, [
      [0, 0],
      [ra * 0.94, 0],
      [ra, length * 0.04],
      [rb, length * 0.96],
      [rb * 0.94, length],
      [0, length]
    ], material, segments);
  }

  function tube(path, radii, material, segments = 12) {
    const frames = [];
    let previousX;

    for (let i = 0; i < path.length; i++) {
      const y = unit(sub(
        path[min(path.length - 1, i + 1)],
        path[max(0, i - 1)]
      ));

      let x = previousX
        ? unit(cross(y, cross(previousX, y)))
        : basis(y).x;

      if (Math.hypot(...x) < 0.1) x = basis(y).x;

      frames.push({ x, y, z: unit(cross(x, y)) });
      previousX = x;
    }

    surface(segments, path.length - 1, (a, t, j) => {
      const r = Array.isArray(radii) ? radii[j] : radii;
      return transform(
        path[j], frames[j],
        r * sin(a), 0, r * cos(a)
      );
    }, material);
  }

  function torus(center, axis, radius, thickness, material, segments = 36) {
    const frame = basis(axis);
    const path = [];

    for (let i = 0; i <= segments; i++) {
      const a = TAU * i / segments;
      path.push(transform(
        center, frame,
        radius * sin(a), 0, radius * cos(a)
      ));
    }

    tube(path, thickness, material, 10);
  }

  // ---------------------------------------------------------------------------
  // 雪原。接地陰影とランタンの暖色を地面の形状に焼き込む。
  // ---------------------------------------------------------------------------

  const sx = -0.39;
  const sz = 0;
  const tx = 1.57;
  const tz = -0.91;
  const lx = -1.82;
  const lz = 0.61;

  function groundHeight(x, z) {
    const d = Math.hypot(x, z);
    const strength = clamp((d - 2.2) / 5, 0, 1);
    return -0.015
      + 0.012 * sin(x * 2.2 + z * 0.9) * cos(z * 2.5)
      + strength * (
        0.15 * sin(x * 0.71 + z * 0.32)
        + 0.12 * cos(z * 0.72 - x * 0.23)
        + 0.09 * sin(x * 1.1 - z * 0.74)
      );
  }

  function colorMix(a, b, t) {
    const rgb = a.map((n, i) => Math.round(mix(n, b[i], t)));
    return rgb.map(n => n.toString(16).padStart(2, "0")).join("");
  }

  const groundColors = Array.from({ length: 22 }, (_, i) =>
    mat(colorMix([112, 146, 181], [224, 239, 251], i / 21), true)
  );

  const warmColors = Array.from({ length: 14 }, (_, i) =>
    mat(colorMix([221, 234, 243], [255, 207, 133], i / 13), true)
  );

  function gaussian(x, z, cx, cz, rx, rz) {
    return exp(-((x - cx) ** 2 / (rx * rx) + (z - cz) ** 2 / (rz * rz)));
  }

  function groundMaterial(x, z) {
    let shade = 0.045;
    shade += 0.83 * gaussian(x, z, sx, sz, 0.99, 0.72);
    shade += 0.24 * gaussian(x, z, sx + 0.65, sz - 0.56, 1.40, 0.72);
    shade += 0.79 * gaussian(x, z, tx, tz, 0.98, 0.79);
    shade += 0.23 * gaussian(x, z, tx + 0.56, tz - 0.58, 1.15, 0.75);
    shade += 0.70 * gaussian(x, z, lx, lz, 0.31, 0.24);
    shade += 0.10 * clamp((Math.hypot(x, z) - 3) / 10, 0, 1);
    shade += 0.018 * sin(3 * x - z) * cos(3.7 * z + x);

    const warm = gaussian(x, z, lx, lz, 0.77, 0.65);

    if (warm > 0.07 && shade < 0.36) {
      return warmColors[Math.round(clamp(warm * 1.08, 0, 1) * 13)];
    }

    return groundColors[Math.round((1 - clamp(shade, 0, 1)) * 21)];
  }

  function makeGround() {
    const coordinates = [];

    for (let i = -98; i <= 98; i++) {
      const a = abs(i);
      const d = a <= 72
        ? a * 0.049
        : 72 * 0.049 + 0.055 * (1.245 ** (a - 72) - 1) / 0.245;
      coordinates.push(Math.sign(i) * d);
    }

    const size = coordinates.length;
    const points = [];
    const caches = new Map();

    for (let j = 0; j < size; j++) {
      const z = coordinates[j];
      for (let i = 0; i < size; i++) {
        const x = coordinates[i];
        points.push([x, groundHeight(x, z), z]);
      }
    }

    function idx(m, k) {
      if (!caches.has(m)) caches.set(m, new Map());
      const cache = caches.get(m);

      if (!cache.has(k)) {
        cache.set(k, vertex(batch(m), points[k], [0, 1, 0]));
      }
      return cache.get(k);
    }

    for (let j = 0; j < size - 1; j++) {
      for (let i = 0; i < size - 1; i++) {
        const x = (coordinates[i] + coordinates[i + 1]) / 2;
        const z = (coordinates[j] + coordinates[j + 1]) / 2;
        const m = groundMaterial(x, z);
        const k = j * size + i;

        const a = idx(m, k);
        const b = idx(m, k + 1);
        const c = idx(m, k + size + 1);
        const d = idx(m, k + size);

        batch(m).indices.push(a, d, b, b, d, c);
      }
    }
  }

  makeGround();

  // ---------------------------------------------------------------------------
  // 遠景の丘と針葉樹林
  // ---------------------------------------------------------------------------

  const farHill = mat("91b1cd", true);
  const middleHill = mat("a9c5dc", true);
  const distantSnow = mat("c0d7e8", true);
  const farForest = mat("7899b4", true);
  const nearForest = mat("648ba3", true);
  const forestSnow = mat("b3cfe0", true);

  function hillRing(radius, height, amplitude, phase, material) {
    const count = 160;
    const b = batch(material);
    const base = b.positions.length / 3;

    for (let i = 0; i < count; i++) {
      const a = TAU * i / count;
      const r = radius + 1.4 * sin(5 * a + phase);
      const h = height + amplitude * (
        0.48 * sin(4 * a + phase)
        + 0.28 * cos(7 * a - phase)
        + 0.17 * sin(13 * a + phase)
        + 0.07 * cos(25 * a)
      );

      const normal = [-sin(a), 0, -cos(a)];
      vertex(b, [r * sin(a), -2, r * cos(a)], normal);
      vertex(b, [r * sin(a), h, r * cos(a)], normal);
    }

    for (let i = 0; i < count; i++) {
      const a = base + 2 * i;
      const b0 = base + 2 * ((i + 1) % count);
      b.indices.push(a, a + 1, b0, b0, a + 1, b0 + 1);
    }
  }

  hillRing(33, 3.9, 2.3, 1.4, farHill);
  hillRing(25, 2.25, 1.55, 3.7, middleHill);
  hillRing(18, 0.95, 0.58, 0.4, distantSnow);

  function distantFir(x, z, height, material) {
    const y = groundHeight(x, z) - 0.1;
    const radius = height * range(0.19, 0.27);

    for (let i = 0; i < 3; i++) {
      const base = y + height * (0.07 + i * 0.22);
      const r = radius * (1 - i * 0.22);
      const h = height * (0.52 - i * 0.025);

      lathe([x, base, z], [0, 1, 0], [
        [0, 0],
        [r, 0.02],
        [r * 0.72, h * 0.32],
        [0, h]
      ], material, 9);

      if (i === 2 || random() > 0.47) {
        lathe([x, base + h * 0.23, z], [0, 1, 0], [
          [0, 0],
          [r * 0.81, 0],
          [r * 0.63, h * 0.15],
          [0, h * 0.82]
        ], forestSnow, 9);
      }
    }
  }

  for (let i = 0; i < 80; i++) {
    const a = TAU * (i + random() * 0.72) / 80;
    const r = range(11.5, 17.8);
    distantFir(
      sin(a) * r,
      cos(a) * r,
      range(1.15, 3.35),
      r > 14.3 ? farForest : nearForest
    );
  }

  // ---------------------------------------------------------------------------
  // 雪だるま
  // ---------------------------------------------------------------------------

  const faceAngle = -0.17;

  function local(x, y, z) {
    return [
      sx + x * cos(faceAngle) + z * sin(faceAngle),
      y,
      sz - x * sin(faceAngle) + z * cos(faceAngle)
    ];
  }

  function packedSnow(center, radii, phase, material) {
    ellipsoid(center, radii, material, 64, 40, (p, a, latitude) => {
      const c = cos(latitude);
      const roughness = 1
        + 0.008 * sin(5 * a + phase) * c ** 2
        + 0.005 * cos(9 * a - 3 * latitude + phase) * c ** 3
        + 0.004 * sin(11 * latitude + phase) * c
        + 0.0025 * sin(17 * a + 8 * latitude) * c ** 2;
      return mul(p, roughness);
    });
  }

  packedSnow([sx, 0.86, sz], [1.015, 0.965, 0.99], 0.2,
    (a, t) => t < 0.15 ? snowShade : t < 0.28 ? snowSoft : snow
  );

  packedSnow([sx, 2.01, sz], [0.80, 0.785, 0.785], 1.8,
    (a, t) => t < 0.19 || t > 0.82 ? snowShade : t < 0.31 ? snowSoft : snow
  );

  packedSnow([sx, 3.105, sz], [0.65, 0.615, 0.64], 3.6,
    (a, t) => t > 0.755 ? snowShade : t > 0.68 || t < 0.24 ? snowSoft : snow
  );

  // 足元の積雪
  for (let i = 0; i < 15; i++) {
    const a = i * TAU / 15 + range(-0.1, 0.1);
    const r = range(0.69, 0.86);
    const x = sx + sin(a) * r;
    const z = sz + cos(a) * r;

    ellipsoid(
      [x, groundHeight(x, z) + 0.025, z],
      [range(0.15, 0.29), range(0.055, 0.105), range(0.13, 0.25)],
      snowSoft, 16, 9
    );
  }

  // 石の目と口
  function facePoint(x, dy, offset = 0) {
    const z = 0.64 * sqrt(max(0, 1 - (x / 0.65) ** 2 - (dy / 0.615) ** 2));
    return local(x, 3.105 + dy, z + offset);
  }

  function pebble(center, radii, phase, material = coal) {
    ellipsoid(center, radii, material, 18, 12, (p, a, latitude) => {
      const s = 1
        + 0.055 * sin(4 * a + phase) * cos(latitude) ** 2
        + 0.035 * sin(5 * latitude + phase);
      return mul(p, s);
    });
  }

  for (const side of [-1, 1]) {
    const x = side * 0.218;
    const dy = side === -1 ? 0.091 : 0.104;

    pebble(facePoint(x, dy, 0.014), [0.078, 0.091, 0.061], side + 2);
    ball(facePoint(x - 0.019, dy + 0.029, 0.071), 0.015, glint, 10);
  }

  for (let i = -4; i <= 4; i++) {
    const u = i / 4;
    const x = u * 0.315;
    const dy = -0.235 + 0.134 * u * u;
    const r = 0.038 + 0.005 * cos(i * 2.8);

    pebble(
      facePoint(x, dy, 0.015),
      [r, r * 0.96, r * 0.85],
      i * 1.7
    );
  }

  // にんじんの鼻
  const noseBase = facePoint(0, -0.018, -0.025);
  const noseAxis = unit([
    sin(faceAngle) - 0.16,
    0.065,
    cos(faceAngle)
  ]);

  lathe(noseBase, noseAxis, [
    [0, 0],
    [0.106, 0.004],
    [0.119, 0.035],
    [0.115, 0.081],
    [0.102, 0.125],
    [0.099, 0.145],
    [0.086, 0.19],
    [0.081, 0.215],
    [0.071, 0.25],
    [0.054, 0.30],
    [0.038, 0.354],
    [0.023, 0.398],
    [0.010, 0.425],
    [0, 0.433]
  ], (a, t, j) => {
    if (j === 4 || j === 7) return carrotDark;
    return j > 9 ? carrotLight : carrot;
  }, 32);

  // 胴体のボタン
  for (const [y, cy, rx, ry, rz, x] of [
    [2.235, 2.01, 0.80, 0.785, 0.785, 0.075],
    [1.845, 2.01, 0.80, 0.785, 0.785, 0.035],
    [1.375, 0.86, 1.015, 0.965, 0.99, -0.012],
    [0.91, 0.86, 1.015, 0.965, 0.99, -0.025]
  ]) {
    const z = rz * sqrt(max(0, 1 - ((y - cy) / ry) ** 2 - (x / rx) ** 2));
    const center = local(x, y, z + 0.016);

    pebble(center, [0.082, 0.082, 0.060], y * 3.1);
    ball(add(center, [-0.021, 0.026, 0.048]), 0.013, coalEdge, 9);
  }

  // ---------------------------------------------------------------------------
  // 枝の腕
  // ---------------------------------------------------------------------------

  function branch(points, radii) {
    const path = points.map(p => local(...p));
    tube(path, radii, wood, 13);

    for (let i = 0; i < path.length; i++) {
      ball(path[i], radii[i] * 1.015, i === path.length - 1 ? woodLight : wood, 11);
    }
  }

  branch([
    [-0.59, 2.12, 0.01],
    [-0.91, 2.22, 0.025],
    [-1.17, 2.38, 0.08],
    [-1.41, 2.47, 0.14],
    [-1.67, 2.68, 0.13]
  ], [0.087, 0.075, 0.062, 0.047, 0.023]);

  branch([
    [-1.17, 2.38, 0.08],
    [-1.24, 2.60, 0.055],
    [-1.22, 2.82, 0.035]
  ], [0.048, 0.037, 0.018]);

  branch([
    [-1.41, 2.47, 0.14],
    [-1.65, 2.45, 0.18],
    [-1.84, 2.52, 0.20]
  ], [0.039, 0.029, 0.015]);

  branch([
    [-1.24, 2.60, 0.055],
    [-1.39, 2.72, 0.015]
  ], [0.028, 0.013]);

  branch([
    [0.59, 2.12, 0.02],
    [0.87, 2.18, 0.025],
    [1.11, 2.34, 0.065],
    [1.33, 2.53, 0.11],
    [1.48, 2.79, 0.15]
  ], [0.087, 0.071, 0.058, 0.042, 0.019]);

  branch([
    [1.11, 2.34, 0.065],
    [1.37, 2.35, 0.125],
    [1.62, 2.45, 0.18]
  ], [0.048, 0.032, 0.016]);

  branch([
    [1.33, 2.53, 0.11],
    [1.28, 2.72, 0.06],
    [1.29, 2.89, 0.055]
  ], [0.035, 0.024, 0.013]);

  branch([
    [1.37, 2.35, 0.125],
    [1.47, 2.24, 0.18]
  ], [0.023, 0.012]);

  for (const [a, b] of [
    [[-1.66, 2.481, 0.18], [-1.43, 2.516, 0.14]],
    [[0.87, 2.245, 0.025], [1.105, 2.399, 0.065]],
    [[-1.16, 2.437, 0.08], [-0.93, 2.29, 0.025]]
  ]) {
    rod(local(...a), local(...b), 0.025, 0.034, snowSoft, 10);
  }

  // ---------------------------------------------------------------------------
  // マフラー：波打つ襟、織り目、縞模様、フリンジ
  // ---------------------------------------------------------------------------

  const collarProfile = [
    [0.428, -0.11],
    [0.541, -0.165],
    [0.609, -0.163],
    [0.651, -0.126],
    [0.659, -0.070],
    [0.649, -0.022],
    [0.654, 0.017],
    [0.627, 0.072],
    [0.601, 0.126],
    [0.571, 0.151],
    [0.519, 0.157],
    [0.451, 0.116],
    [0.415, 0.048],
    [0.428, -0.11]
  ];

  surface(104, collarProfile.length - 1, (a, t, j) => {
    let [r, h] = collarProfile[j];
    r += 0.005 * cos(36 * a) + 0.012 * sin(3 * a + 0.4);
    h += 0.035 * sin(a + 0.72) + 0.020 * cos(2 * a - 0.4);

    return local(r * sin(a), 2.632 + h, r * cos(a));
  }, (a, t, j) => {
    if (j < 2 || j > 10) return redDeep;
    if (j === 2 || j === 5) return redDark;
    if (j === 8 || j === 9) return redLight;
    return red;
  });

  function chestDepth(x, y) {
    const middle = 0.785 * sqrt(max(0,
      1 - (x / 0.80) ** 2 - ((y - 2.01) / 0.785) ** 2
    ));
    const lower = 0.99 * sqrt(max(0,
      1 - (x / 1.015) ** 2 - ((y - 0.86) / 0.965) ** 2
    ));
    return max(middle, lower);
  }

  function scarfEnd(bottom, top, x0, x1, width, phase, extra) {
    const rows = 66;
    const columns = 28;

    function centerAt(t) {
      const y = mix(bottom, top, t);
      const x = mix(x0, x1, t)
        + 0.045 * sin(PI * t + phase)
        + 0.023 * sin(2 * PI * t);

      const z = chestDepth(x, y)
        + 0.068 + extra
        + 0.035 * sin(PI * t)
        + 0.028 * (1 - t);

      return [x, y, z];
    }

    surface(columns, rows, (a, t) => {
      const [x, y, z] = centerAt(t);
      const u = sin(a);
      const w = width * (1 + 0.08 * cos(PI * t));

      return local(
        x + w * u,
        y + 0.026 * u * (1 - t),
        z + 0.039 * cos(a)
          - 0.032 * u * u
          + 0.004 * cos(5 * PI * u)
      );
    }, (a, t) => {
      const d = (top - bottom) * t;
      if (d < 0.028) return redDark;
      if ((d > 0.071 && d < 0.105) || (d > 0.145 && d < 0.171)) {
        return cream;
      }
      if (abs(sin(a)) > 0.95) return redDark;
      return cos(a) > 0.84 ? redLight : red;
    });

    const [x, y, z] = centerAt(0);

    for (let i = -4; i <= 4; i++) {
      const u = i / 4.6;
      const px = x + u * width;
      const py = y + 0.026 * u;
      const pz = z - 0.03 * u * u;

      const start = local(px, py + 0.009, pz);
      const end = local(
        px + 0.014 * sin(i + phase),
        py - range(0.066, 0.111),
        pz + 0.014
      );

      rod(start, end, 0.012, 0.009, i % 3 === 0 ? redLight : red, 8);
      ball(end, 0.009, red, 8);
    }
  }

  scarfEnd(1.91, 2.63, -0.57, -0.36, 0.105, 1.3, 0.012);
  scarfEnd(1.54, 2.61, -0.33, -0.26, 0.132, 0.25, 0.061);

  ellipsoid(local(-0.335, 2.565, 0.548), [0.184, 0.155, 0.127], red, 32, 20);
  ellipsoid(local(-0.376, 2.596, 0.619), [0.105, 0.091, 0.066], redLight, 24, 14);

  // ---------------------------------------------------------------------------
  // 傾いたシルクハットとヒイラギ
  // ---------------------------------------------------------------------------

  const hatOrigin = local(0.025, 3.552, -0.024);
  const hatAxis = unit([-0.117, 1, -0.055]);
  const hatFrame = basis(hatAxis);

  function hatPoint(x, y, z) {
    return transform(hatOrigin, hatFrame, x, y, z);
  }

  lathe(hatOrigin, hatAxis, [
    [0, -0.053],
    [0.57, -0.053],
    [0.756, -0.048],
    [0.799, -0.032],
    [0.816, -0.011],
    [0.814, 0.016],
    [0.789, 0.035],
    [0.65, 0.042],
    [0.45, 0.047],
    [0, 0.047]
  ], (a, t, j) => j >= 3 && j <= 5 ? feltEdge : felt, 72);

  lathe(hatOrigin, hatAxis, [
    [0, 0.017],
    [0.474, 0.017],
    [0.493, 0.044],
    [0.483, 0.143],
    [0.469, 0.34],
    [0.474, 0.533],
    [0.501, 0.691],
    [0.512, 0.735],
    [0.503, 0.762],
    [0.477, 0.781],
    [0.39, 0.786],
    [0, 0.786]
  ], (a, t, j) => j >= 8 ? feltTop : felt, 64);

  lathe(hatOrigin, hatAxis, [
    [0.484, 0.056],
    [0.498, 0.064],
    [0.501, 0.082],
    [0.491, 0.186],
    [0.486, 0.207],
    [0.477, 0.211]
  ], (a, t, j) => j === 0 || j === 4 ? redDark : red, 64);

  torus(hatPoint(0, 0.214, 0), hatAxis, 0.481, 0.008, brass, 52);

  // 帽子の上に残った柔らかい雪
  surface(64, 13, (a, t) => {
    const latitude = t * PI / 2;
    const r = 0.493 * cos(latitude)
      * (1 + 0.024 * sin(5 * a) + 0.014 * cos(9 * a));
    const y = 0.778 + 0.071 * sin(latitude)
      + 0.012 * cos(3 * a + 0.4) * cos(latitude);

    return hatPoint(
      r * sin(a),
      y,
      r * cos(a)
    );
  }, snowSoft);

  for (let i = 0; i < 7; i++) {
    const a = 0.57 + i * 0.125;
    const r = range(0.62, 0.728);
    ellipsoid(
      hatPoint(sin(a) * r, 0.047, cos(a) * r),
      [range(0.055, 0.096), range(0.018, 0.032), range(0.052, 0.091)],
      snowSoft, 14, 8
    );
  }

  function hollyLeaf(start, end, width) {
    const mid = mul(add(start, end), 0.5);
    const direction = unit(sub(end, start));
    const side = unit(cross(direction, [0, 0, 1]));
    const normal = unit(cross(side, direction));

    surface(16, 16, (a, t) => {
      const center = add(start, mul(sub(end, start), t));
      const w = width * sin(PI * t) ** 0.65
        * (0.85 + 0.15 * cos(8 * PI * t));

      return add(center, add(
        mul(side, w * sin(a)),
        mul(normal, 0.019 * cos(a) * sin(PI * t)
          + 0.028 * sin(PI * t))
      ));
    }, holly);

    rod(start, add(mid, mul(normal, 0.028)), 0.007, 0.004, pineLight, 8);
  }

  const sprig = hatPoint(0.322, 0.117, 0.385);

  hollyLeaf(sprig, hatPoint(0.47, 0.34, 0.278), 0.075);
  hollyLeaf(sprig, hatPoint(0.203, 0.337, 0.444), 0.069);
  hollyLeaf(sprig, hatPoint(0.561, 0.153, 0.185), 0.068);

  for (const [x, y, z] of [
    [0.305, 0.105, 0.418],
    [0.372, 0.126, 0.367],
    [0.327, 0.166, 0.405]
  ]) {
    const p = hatPoint(x, y, z);
    ball(p, 0.048, berry, 16);
    ball(add(p, [-0.012, 0.017, 0.038]), 0.009, glint, 8);
  }

  // ---------------------------------------------------------------------------
  // 雪をまとったモミの木
  // ---------------------------------------------------------------------------

  rod([tx, -0.07, tz], [tx, 2.81, tz], 0.16, 0.076, woodDark, 20);

  const tiers = [
    { y: 0.37, r: 1.00, h: 1.16, lobes: 12 },
    { y: 0.96, r: 0.851, h: 1.09, lobes: 11 },
    { y: 1.52, r: 0.704, h: 1.01, lobes: 10 },
    { y: 2.02, r: 0.541, h: 0.91, lobes: 9 },
    { y: 2.47, r: 0.386, h: 0.89, lobes: 8 }
  ];

  function firTier({ y, r, h, lobes }, tier) {
    const phase = tier * 1.79 + 0.3;
    const columns = lobes * 9;

    function contour(a) {
      const large = 0.5 + 0.5 * cos(lobes * a + phase);
      const small = 0.5 + 0.5 * cos(2 * lobes * a + 0.6 + phase * 2);
      const irregular = 0.055 * sin(3 * a + phase) + 0.034 * cos(5 * a - phase);
      return { large, small, irregular };
    }

    const foliage = [
      [0, 0.12],
      [0.33, 0.058],
      [0.68, 0.022],
      [0.91, 0.005],
      [1, 0.024],
      [0.96, 0.088],
      [0.84, 0.185],
      [0.73, 0.30],
      [0.59, 0.448],
      [0.43, 0.61],
      [0.27, 0.78],
      [0.12, 0.93],
      [0, 1.02]
    ];

    surface(columns, foliage.length - 1, (a, t, j) => {
      const [q, level] = foliage[j];
      const { large, small, irregular } = contour(a);
      const edge = q ** 2;

      const radius = r * q * (
        0.908 + edge * (0.109 * large + 0.027 * small + irregular)
      );

      const height = y + h * level
        - r * edge * (0.105 * large + 0.022 * small)
        + 0.025 * sin(a * 3 + phase) * q;

      return [tx + radius * sin(a), height, tz + radius * cos(a)];
    }, (a, t, j) => {
      if (j <= 3) return pineDark;
      if (j === 4 || j === 5) return pine;
      return tier % 2 ? pineLight : pine;
    });

    const cap = [
      [0.38, 0.28],
      [0.65, 0.175],
      [0.81, 0.105],
      [0.894, 0.089],
      [0.931, 0.112],
      [0.933, 0.15],
      [0.89, 0.201],
      [0.799, 0.279],
      [0.685, 0.383],
      [0.554, 0.515],
      [0.426, 0.644],
      [0.297, 0.77],
      [0.181, 0.895],
      [0.092, 0.986],
      [0, 1.06]
    ];

    surface(columns, cap.length - 1, (a, t, j) => {
      const [q, level] = cap[j];
      const { large, small, irregular } = contour(a);
      const edge = q ** 2;
      const drift = 0.033 * sin(4 * a + phase) + 0.019 * cos(7 * a + phase);

      const radius = r * q * (
        0.918 + edge * (0.115 * large + 0.02 * small + irregular)
      );

      const height = y + h * level
        - r * edge * (0.136 * large + 0.024 * small)
        + r * drift * q;

      return [
        tx + radius * sin(a) - 0.035 * (1 - q),
        height,
        tz + radius * cos(a) + 0.024 * (1 - q)
      ];
    }, (a, t, j) => {
      if (j < 3) return snowDeep;
      if (j < 5) return snowShade;
      if (j < 7) return snowSoft;
      return snow;
    });

    // 枝先に丸く垂れ下がる雪
    for (let i = 0; i < lobes; i++) {
      if (random() < 0.25) continue;

      const a = (TAU * i - phase) / lobes;
      const { irregular } = contour(a);
      const radius = r * (0.912 + irregular * 0.75);
      const size = r * range(0.065, 0.106);

      ellipsoid([
        tx + sin(a) * radius,
        y + h * 0.13 - r * 0.112,
        tz + cos(a) * radius
      ], [size, size * 0.71, size * 0.96], snowSoft, 14, 9);
    }
  }

  tiers.forEach(firTier);

  ellipsoid([tx - 0.034, 3.375, tz + 0.026], [0.071, 0.119, 0.073], snow, 20, 14);

  for (let i = 0; i < 11; i++) {
    const a = TAU * i / 11;
    const r = range(0.28, 0.65);
    const x = tx + r * sin(a);
    const z = tz + r * cos(a);

    ellipsoid(
      [x, groundHeight(x, z) + 0.038, z],
      [range(0.19, 0.35), range(0.075, 0.15), range(0.18, 0.31)],
      snowSoft, 18, 10
    );
  }

  // ---------------------------------------------------------------------------
  // 真鍮と鉄で作った小さなランタン
  // ---------------------------------------------------------------------------

  const lanternY = groundHeight(lx, lz) + 0.018;

  function lp(x, y, z) {
    return [lx + x, lanternY + y, lz + z];
  }

  function lanternBody(profile, material, segments = 32) {
    lathe(lp(0, 0, 0), [0, 1, 0], profile, material, segments);
  }

  lanternBody([
    [0, 0],
    [0.209, 0],
    [0.237, 0.024],
    [0.239, 0.053],
    [0.211, 0.078],
    [0.201, 0.113],
    [0.184, 0.126],
    [0, 0.126]
  ], iron);

  lanternBody([
    [0.20, 0.063],
    [0.222, 0.067],
    [0.222, 0.082],
    [0.20, 0.088]
  ], brass);

  lanternBody([
    [0, 0.119],
    [0.146, 0.119],
    [0.165, 0.16],
    [0.177, 0.238],
    [0.176, 0.349],
    [0.158, 0.444],
    [0.133, 0.484],
    [0, 0.484]
  ], (a, t, j) => {
    if (j === 0 || j >= 5) return glass;
    return cos(a * 6 + 0.4) > 0.42 ? glassLight : glass;
  }, 36);

  // ガラス表面に映る炎の光
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6 + PI / 6;
    const r = 0.175;

    ellipsoid(
      lp(sin(a) * r, 0.278, cos(a) * r),
      [0.021, 0.105, 0.021],
      flame, 12, 10
    );
  }

  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6;
    const x = sin(a);
    const z = cos(a);

    tube([
      lp(x * 0.177, 0.106, z * 0.177),
      lp(x * 0.192, 0.205, z * 0.192),
      lp(x * 0.191, 0.361, z * 0.191),
      lp(x * 0.164, 0.479, z * 0.164)
    ], [0.014, 0.012, 0.012, 0.014], iron, 10);
  }

  for (const [y, r] of [[0.143, 0.174], [0.44, 0.164]]) {
    torus(lp(0, y, 0), [0, 1, 0], r, 0.011, brassLight, 32);
  }

  lanternBody([
    [0, 0.461],
    [0.172, 0.461],
    [0.208, 0.476],
    [0.222, 0.496],
    [0.218, 0.513],
    [0.17, 0.53],
    [0.119, 0.577],
    [0.092, 0.612],
    [0.091, 0.647],
    [0, 0.647]
  ], (a, t, j) => j === 3 || j === 7 ? ironEdge : iron);

  lanternBody([
    [0, 0.627],
    [0.105, 0.627],
    [0.117, 0.642],
    [0.105, 0.658],
    [0.063, 0.668],
    [0, 0.668]
  ], brass);

  // ランタンの屋根に積もった雪
  surface(36, 8, (a, t) => {
    const r = 0.21 * (1 - t);
    return lp(
      r * sin(a),
      0.514 + 0.12 * t + 0.015 * sin(PI * t)
        + 0.012 * sin(5 * a) * (1 - t),
      r * cos(a)
    );
  }, snowSoft);

  const handle = [];

  for (let i = 0; i <= 32; i++) {
    const a = PI * i / 32;
    handle.push(lp(
      0.231 * cos(a),
      0.45 + 0.443 * sin(a),
      -0.022 + 0.026 * cos(a)
    ));
  }

  tube(handle, 0.014, iron, 10);

  for (const side of [-1, 1]) {
    rod(lp(side * 0.15, 0.45, 0), lp(side * 0.232, 0.45, 0),
      0.024, 0.021, iron, 12);
    ball(lp(side * 0.231, 0.45, 0), 0.027, brass, 12);
  }

  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7 + 0.4;
    const r = range(0.21, 0.28);
    ellipsoid(
      lp(r * sin(a), 0.012, r * cos(a)),
      [0.075, range(0.025, 0.048), 0.071],
      snowSoft, 12, 8
    );
  }

  // ---------------------------------------------------------------------------
  // 雪原の細かな起伏と空中の雪
  // ---------------------------------------------------------------------------

  for (let i = 0; i < 85; i++) {
    const a = range(0, TAU);
    const r = range(2.9, 9.3);
    const x = r * sin(a);
    const z = r * cos(a);
    const size = range(0.06, 0.33);

    ellipsoid(
      [x, groundHeight(x, z) - 0.012, z],
      [size * 1.5, size * range(0.17, 0.39), size],
      random() > 0.5 ? snowSoft : snowShade, 12, 7
    );
  }

  const flakeWhite = mat("f3faff", true);
  const flakeBlue = mat("d1e5f4", true);
  const flakeFar = mat("a9c7df", true);

  for (let i = 0; i < 270; i++) {
    const a = range(0, TAU);
    const r = range(3.35, 14);
    const x = sin(a) * r;
    const z = cos(a) * r;
    const y = range(0.24, 9.2);

    // 初期視点で顔の前に大粒の雪が重ならないようにする
    if (z > 0 && z < 8 && abs(x) < 2.5 && y < 5.4) continue;

    const size = range(0.009, 0.027) * (r > 9 ? 1.25 : 1);
    const material = r > 10 ? flakeFar : random() < 0.4 ? flakeBlue : flakeWhite;

    ball([x, y, z], size, material, 8);
  }

  // 小さな六角形の雪の結晶
  for (let i = 0; i < 20; i++) {
    const a = range(0, TAU);
    const r = range(3.9, 8.5);
    const center = [sin(a) * r, range(1.3, 6.8), cos(a) * r];

    if (center[2] > 0 && abs(center[0]) < 3) continue;

    const size = range(0.026, 0.051);
    const phase = range(0, TAU);
    const frame = basis(unit([sin(a), range(-0.3, 0.3), cos(a)]));

    for (let k = 0; k < 3; k++) {
      const angle = phase + PI * k / 3;
      const offset = add(
        mul(frame.x, size * cos(angle)),
        mul(frame.z, size * sin(angle))
      );
      rod(sub(center, offset), add(center, offset),
        0.0035, 0.0035, flakeWhite, 6);
    }
  }

  buildMeshes();

  // ---------------------------------------------------------------------------
  // オービットカメラ
  // ---------------------------------------------------------------------------

  const target = [0, 2.14, -0.04];

  let yaw = 0.105;
  let pitch = 0.135;
  let zoom = 1;
  let fitDistance = 7.55;

  function updateCamera() {
    const distance = fitDistance * zoom;
    const direction = [
      sin(yaw) * cos(pitch),
      sin(pitch),
      cos(yaw) * cos(pitch)
    ];

    const position = add(target, mul(direction, distance));

    camera.localPosition = v(...position);
    cam.direction = v(...mul(direction, -1));
  }

  function resize() {
    const width = max(1, canvas.clientWidth);
    const height = max(1, canvas.clientHeight);

    engine.resizeCanvas(width, height);

    const aspect = canvas.width / canvas.height;
    cam.aspect = aspect;
    cam.setFovyAndChangeFocalLength(39);

    const tanHalfFov = Math.tan(39 * PI / 360);
    const verticalFit = 2.52 / tanHalfFov;
    const horizontalFit = 2.62 / (tanHalfFov * aspect);

    fitDistance = max(verticalFit, horizontalFit) + 0.29;
    updateCamera();
  }

  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";

  const pointers = new Map();
  let previousPinch = 0;

  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (pointers.size === 2) previousPinch = pinchDistance();
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;

    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (pointers.size === 1) {
      const scale = PI / max(240, min(canvas.clientWidth, canvas.clientHeight));

      yaw -= dx * scale;
      pitch = clamp(pitch + dy * scale, -0.015, 1.43);
    } else if (pointers.size === 2) {
      const distance = pinchDistance();

      if (previousPinch > 0 && distance > 0) {
        zoom = clamp(zoom * previousPinch / distance, 0.38, 2.65);
      }
      previousPinch = distance;
    }

    updateCamera();
  });

  function releasePointer(event) {
    pointers.delete(event.pointerId);

    if (pointers.size < 2) previousPinch = 0;
    if (pointers.size === 0) canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("lostpointercapture", releasePointer);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();

    const delta = event.deltaY * (
      event.deltaMode === 1 ? 16 :
      event.deltaMode === 2 ? canvas.clientHeight : 1
    );

    zoom = clamp(zoom * exp(clamp(delta, -250, 250) * 0.00115), 0.38, 2.65);
    updateCamera();
  }, { passive: false });

  resize();
  window.addEventListener("resize", resize);

  const background = Rn.Vector4.fromCopy4(0.275, 0.453, 0.625, 1);

  engine.startRenderLoop(() => {
    engine.processAuto(background);
  });
}

main().catch(console.error);
