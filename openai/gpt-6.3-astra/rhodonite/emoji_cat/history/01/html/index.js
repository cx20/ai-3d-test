import Rn from "rhodonite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas,
  });

  const PI = Math.PI;
  const TAU = 2 * PI;
  const { sin, cos, sqrt, max, min, hypot } = Math;
  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);
  const rgba = (r, g, b) => Rn.Vector4.fromCopy4(r, g, b, 1);
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x, lo, hi) => max(lo, min(hi, x));

  // カメラ
  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(40);
  cam.zNear = 0.05;
  cam.zFar = 100;

  // スタジオ照明
  function directional(intensity, x, y, z = 0) {
    const entity = Rn.createLightEntity(engine);
    const light = entity.getLight();
    light.type = Rn.LightType.Directional;
    light.intensity = intensity;
    entity.localEulerAngles = v(x, y, z);
  }

  directional(0.89, -0.68, -0.52);
  directional(0.29, -0.18, 0.94);
  directional(0.48, -0.72, 2.65);

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.39;

  // マテリアル
  function material(r, g, b, constant = false) {
    const m = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false,
    });
    m.params.shadingModel = constant
      ? Rn.ShadingModel.Constant.index
      : Rn.ShadingModel.Lambert.index;
    m.params.diffuseColorFactor = rgba(r, g, b);
    return m;
  }

  const fur = material(1.0, 0.665, 0.075);
  const earGold = material(1.0, 0.59, 0.055);
  const earRim = material(1.0, 0.735, 0.155);
  const earShadow = material(0.79, 0.205, 0.12);
  const earPink = material(1.0, 0.355, 0.39);
  const earSoft = material(1.0, 0.485, 0.48);
  const orange = material(0.95, 0.27, 0.022);
  const muzzle = material(1.0, 0.825, 0.345);
  const blush = material(1.0, 0.365, 0.205);
  const freckles = material(0.73, 0.29, 0.055);
  const eyeBlack = material(0.025, 0.014, 0.025);
  const eyeBrown = material(0.145, 0.058, 0.036);
  const ink = material(0.105, 0.038, 0.025);
  const whisker = material(0.165, 0.073, 0.035);
  const nosePink = material(1.0, 0.245, 0.315);
  const noseSide = material(0.82, 0.115, 0.165);
  const noseShine = material(1.0, 0.64, 0.66, true);
  const white = material(1.0, 0.995, 0.95, true);
  const softWhite = material(0.92, 0.91, 0.99, true);

  function ellipsoid(mat, x, y, z, rx, ry, rz, ax = 0, ay = 0, az = 0) {
    const entity = Rn.MeshHelper.createSphere(engine, {
      radius: 1,
      widthSegments: 48,
      heightSegments: 32,
      material: mat,
    });
    entity.localPosition = v(x, y, z);
    entity.localScale = v(rx, ry, rz);
    entity.localEulerAngles = v(ax, ay, az);
    return entity;
  }

  // 周方向に閉じたリング列から、滑らかな法線を持つ立体を作る。
  function surface(rows, segments, point, materialAt, reverse = false) {
    const positions = [];
    const normals = [];
    const rings = [];
    const groups = new Map();

    for (let j = 0; j <= rows; j++) {
      const ring = [];
      const pole = j === 0 || j === rows;
      const count = pole ? 1 : segments;

      for (let i = 0; i < count; i++) {
        const p = point(j / rows, TAU * i / segments, j, i);
        ring.push(positions.length / 3);
        positions.push(p[0], p[1], p[2]);
        normals.push(0, 0, 0);
      }
      rings.push(ring);
    }

    function triangle(a, b, c, indices) {
      if (a === b || b === c || c === a) return;
      if (reverse) [b, c] = [c, b];

      indices.push(a, b, c);

      const ia = a * 3;
      const ib = b * 3;
      const ic = c * 3;

      const ux = positions[ib] - positions[ia];
      const uy = positions[ib + 1] - positions[ia + 1];
      const uz = positions[ib + 2] - positions[ia + 2];
      const vx = positions[ic] - positions[ia];
      const vy = positions[ic + 1] - positions[ia + 1];
      const vz = positions[ic + 2] - positions[ia + 2];

      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;

      for (const k of [ia, ib, ic]) {
        normals[k] += nx;
        normals[k + 1] += ny;
        normals[k + 2] += nz;
      }
    }

    for (let j = 0; j < rows; j++) {
      const mat = typeof materialAt === "function"
        ? materialAt(j, (j + 0.5) / rows)
        : materialAt;

      if (!groups.has(mat)) groups.set(mat, []);
      const indices = groups.get(mat);
      const lower = rings[j];
      const upper = rings[j + 1];

      for (let i = 0; i < segments; i++) {
        const k = (i + 1) % segments;
        const a = lower[i % lower.length];
        const b = lower[k % lower.length];
        const c = upper[k % upper.length];
        const d = upper[i % upper.length];

        triangle(a, b, d, indices);
        triangle(b, c, d, indices);
      }
    }

    for (let i = 0; i < normals.length; i += 3) {
      const length = hypot(normals[i], normals[i + 1], normals[i + 2]);
      if (length > 1e-12) {
        normals[i] /= length;
        normals[i + 1] /= length;
        normals[i + 2] /= length;
      } else {
        normals[i + 2] = 1;
      }
    }

    const mesh = new Rn.Mesh(engine);
    const vertexPositions = new Float32Array(positions);
    const vertexNormals = new Float32Array(normals);

    for (const [mat, indices] of groups) {
      const primitive = new Rn.Primitive(engine);
      primitive.copyVertexData({
        attributes: [vertexPositions, vertexNormals],
        attributeSemantics: [
          Rn.VertexAttribute.Position.XYZ,
          Rn.VertexAttribute.Normal.XYZ,
        ],
        primitiveMode: Rn.PrimitiveMode.Triangles,
        indices: new Uint32Array(indices),
        material: mat,
      });
      mesh.addPrimitive(primitive);
    }

    const entity = Rn.createMeshEntity(engine);
    entity.getMesh().setMesh(mesh);
    return entity;
  }

  // 頬に少しふくらみを持たせた丸顔。
  const RX = 1.64;
  const RY = 1.405;
  const RZ = 1.245;

  function widthAt(t) {
    return RX * (1 - 0.095 * t);
  }

  function depthAt(t) {
    return RZ * (1 - 0.045 * t);
  }

  function faceZ(x, y) {
    const t = y / RY;
    const u = x / widthAt(t);
    return depthAt(t) * sqrt(max(0, 1 - t * t - u * u));
  }

  surface(96, 144, (t, a) => {
    const latitude = PI * (t - 0.5);
    const h = sin(latitude);
    const r = cos(latitude);
    return [
      widthAt(h) * r * sin(a),
      RY * h,
      depthAt(h) * r * cos(a),
    ];
  }, fur);

  // 角を二次曲線で丸めた三角形の輪郭。
  function roundedTriangle(vertices, rounding) {
    const result = [];

    function interpolate(a, b, t) {
      return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    }

    for (let i = 0; i < 3; i++) {
      const prev = vertices[(i + 2) % 3];
      const current = vertices[i];
      const next = vertices[(i + 1) % 3];

      const start = interpolate(current, prev, rounding[i]);
      const end = interpolate(current, next, rounding[i]);
      const following = interpolate(next, current, rounding[(i + 1) % 3]);

      for (let k = 0; k < 16; k++) {
        const t = k / 16;
        const a = interpolate(start, current, t);
        const b = interpolate(current, end, t);
        result.push(interpolate(a, b, t));
      }

      for (let k = 0; k < 16; k++) {
        result.push(interpolate(end, following, k / 16));
      }
    }

    return result;
  }

  // 厚みのある耳。外周から内耳へ滑らかに折り返す。
  const earOutline = roundedTriangle(
    [[0.21, 0.83], [1.62, 0.25], [1.51, 1.91]],
    [0.19, 0.19, 0.135],
  );

  const earProfile = [
    [0.00, -0.515],
    [0.22, -0.508],
    [0.44, -0.476],
    [0.63, -0.419],
    [0.78, -0.345],
    [0.89, -0.263],
    [0.96, -0.165],
    [0.995, -0.062],
    [1.00, 0.025],
    [0.984, 0.119],
    [0.949, 0.208],
    [0.895, 0.285],
    [0.830, 0.344],
    [0.775, 0.376],
    [0.725, 0.387],
    [0.690, 0.380],
    [0.664, 0.357],
    [0.642, 0.334],
    [0.605, 0.324],
    [0.530, 0.331],
    [0.410, 0.357],
    [0.270, 0.382],
    [0.130, 0.397],
    [0.00, 0.402],
  ];

  for (const side of [-1, 1]) {
    surface(
      earProfile.length - 1,
      earOutline.length,
      (t, a, j, i) => {
        const [radius, z] = earProfile[j];
        const [px, py] = earOutline[i];
        const x = mix(1.135, px, radius);
        const y = mix(1.045, py, radius);

        return [
          side * x,
          y,
          z - 0.105 * (y - 1) - 0.055 * (x - 1.1),
        ];
      },
      j => {
        if (j < 8) return earGold;
        if (j < 12) return fur;
        if (j < 15) return earRim;
        if (j < 18) return earShadow;
        if (j < 21) return earPink;
        return earSoft;
      },
      side < 0,
    );
  }

  // 額から頭頂部を越え、後頭部まで沿う3本の縞。
  function foreheadStripe(offset, start, end, halfWidth) {
    surface(72, 28, (t, a) => {
      const phi = mix(start, end, t);
      const rounded = sqrt(max(0, 1 - Math.pow(2 * t - 1, 8)));
      const taper = 0.61 + 0.39 * sin(PI * t);
      const center = offset * (1 - 0.22 * sin(PI * t));
      const u = center + halfWidth * rounded * taper * cos(a);

      const h = cos(u) * sin(phi);
      const x = widthAt(h) * sin(u);
      const y = RY * h;
      const z = depthAt(h) * cos(u) * cos(phi);

      let nx = sin(u) / RX;
      let ny = h / RY;
      let nz = cos(u) * cos(phi) / RZ;
      const length = hypot(nx, ny, nz);
      nx /= length;
      ny /= length;
      nz /= length;

      const lift = 0.006 - 0.024 * rounded * sin(a);
      return [x + nx * lift, y + ny * lift, z + nz * lift];
    }, orange);
  }

  foreheadStripe(-0.282, 0.718, 2.01, 0.084);
  foreheadStripe(0, 0.555, 2.21, 0.096);
  foreheadStripe(0.282, 0.718, 2.01, 0.084);

  // 顔の曲面になじむ、薄く盛り上がった楕円。
  function facePatch(mat, cx, cy, rx, ry, height, angle = 0, lift = 0.003) {
    const ca = cos(angle);
    const sa = sin(angle);

    return surface(24, 64, (t, a) => {
      const latitude = PI * (t - 0.5);
      const r = cos(latitude);
      const u = rx * r * cos(a);
      const w = ry * r * sin(a);
      const x = cx + ca * u - sa * w;
      const y = cy + sa * u + ca * w;
      const z = faceZ(x, y) + lift + height * sin(latitude);
      return [x, y, z];
    }, mat);
  }

  // 口元の淡い毛色と頬紅。
  facePatch(muzzle, 0, -0.425, 0.655, 0.367, 0.052);

  for (const side of [-1, 1]) {
    facePatch(blush, side * 0.965, -0.265, 0.245, 0.105, 0.022, side * 0.085);

    const dots = [
      [0.862, -0.246, 0.022],
      [0.96, -0.292, 0.024],
      [1.053, -0.235, 0.021],
    ];

    for (const [x, y, r] of dots) {
      facePatch(freckles, side * x, y, r, r * 0.94, 0.009, 0, 0.028);
    }
  }

  // 黒いガラスのような目。ハイライトも独立した立体。
  for (const side of [-1, 1]) {
    const x = side * 0.655;
    const y = 0.095;
    const z = faceZ(x, y) + 0.038;
    const yaw = side * 0.325;
    const rx = 0.213;
    const ry = 0.276;
    const rz = 0.143;

    const eyePoint = (u, w, lift) => {
      const d = rz * sqrt(max(0, 1 - (u / rx) ** 2 - (w / ry) ** 2)) + lift;
      return [
        x + u * cos(yaw) + d * sin(yaw),
        y + w,
        z - u * sin(yaw) + d * cos(yaw),
      ];
    };

    ellipsoid(eyeBlack, x, y, z, rx, ry, rz, 0, yaw);

    const reflection = eyePoint(0.018, -0.178, 0.001);
    ellipsoid(
      eyeBrown,
      ...reflection,
      0.094, 0.044, 0.016,
      0.52, yaw, 0,
    );

    const primary = eyePoint(-0.059, 0.099, 0.009);
    ellipsoid(white, ...primary, 0.058, 0.071, 0.025, -0.22, yaw, -0.23);

    const secondary = eyePoint(0.074, 0.023, 0.007);
    ellipsoid(softWhite, ...secondary, 0.023, 0.027, 0.014, 0, yaw);

    const glint = eyePoint(-0.008, -0.178, 0.019);
    ellipsoid(softWhite, ...glint, 0.016, 0.011, 0.009, 0, yaw);
  }

  // 先端を丸めた、任意の三次元曲線に沿うチューブ。
  function tube(mat, path, radius, steps = 40, segments = 16) {
    const capFraction = 0.075;

    surface(steps, segments, (t, a) => {
      const u = clamp((t - capFraction) / (1 - 2 * capFraction), 0, 1);
      const center = path(u);
      const prev = path(max(0, u - 0.001));
      const next = path(min(1, u + 0.001));

      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      let tz = next[2] - prev[2];
      const length = hypot(tx, ty, tz);
      tx /= length;
      ty /= length;
      tz /= length;

      const planar = hypot(tx, ty);
      const nx = -ty / planar;
      const ny = tx / planar;

      const bx = -tz * ny;
      const by = tz * nx;
      const bz = tx * ny - ty * nx;

      const baseRadius = typeof radius === "function" ? radius(u) : radius;
      let capAngle = 0;

      if (t < capFraction) {
        capAngle = (t / capFraction - 1) * PI / 2;
      } else if (t > 1 - capFraction) {
        capAngle = (t - 1 + capFraction) / capFraction * PI / 2;
      }

      const r = baseRadius * cos(capAngle);
      const along = baseRadius * sin(capAngle);
      const s = r * cos(a);
      const b = r * sin(a);

      return [
        center[0] + tx * along + nx * s + bx * b,
        center[1] + ty * along + ny * s + by * b,
        center[2] + tz * along + bz * b,
      ];
    }, mat);
  }

  function cubic(a, b, c, d, t) {
    const s = 1 - t;
    return s * s * s * a
      + 3 * s * s * t * b
      + 3 * s * t * t * c
      + t * t * t * d;
  }

  function muzzleZ(x, y) {
    const r2 = (x / 0.655) ** 2 + ((y + 0.425) / 0.367) ** 2;
    return faceZ(x, y) + 0.003 + 0.052 * sqrt(max(0, 1 - r2));
  }

  // 小さな鼻筋と、左右に上がる笑顔。
  tube(ink, t => {
    const y = mix(-0.269, -0.411, t);
    return [0, y, muzzleZ(0, y) + 0.024];
  }, 0.027, 24);

  for (const side of [-1, 1]) {
    tube(ink, t => {
      const x = side * cubic(0, 0.095, 0.31, 0.428, t);
      const y = cubic(-0.402, -0.644, -0.637, -0.42, t);
      return [x, y, muzzleZ(x, y) + 0.026];
    }, t => 0.0315 - 0.0055 * t, 48, 20);
  }

  // 丸みを帯びた逆三角形のピンクの鼻。
  const noseOutline = roundedTriangle(
    [[0, -0.365], [0.208, -0.143], [-0.208, -0.143]],
    [0.285, 0.245, 0.245],
  );

  const noseProfile = [
    [0.00, -0.048],
    [0.45, -0.042],
    [0.77, -0.025],
    [0.94, 0.002],
    [1.00, 0.031],
    [0.97, 0.063],
    [0.87, 0.089],
    [0.70, 0.110],
    [0.46, 0.126],
    [0.23, 0.134],
    [0.00, 0.137],
  ];

  surface(
    noseProfile.length - 1,
    noseOutline.length,
    (t, a, j, i) => {
      const [r, depth] = noseProfile[j];
      const [px, py] = noseOutline[i];
      const x = px * r;
      const y = mix(-0.226, py, r);

      return [x, y, muzzleZ(x, y) + depth];
    },
    j => j < 5 ? noseSide : nosePink,
  );

  ellipsoid(
    noseShine,
    -0.047, -0.196, muzzleZ(-0.047, -0.196) + 0.129,
    0.042, 0.016, 0.008,
    -0.08, -0.12, 0.12,
  );

  // 左右各3本。根元は頬に埋め込み、先に向けて細くする。
  const whiskers = [
    {
      x: [1.135, 1.385, 1.725, 2.015],
      y: [-0.105, -0.035, 0.095, 0.14],
      z: [0.855, 0.825, 0.725, 0.58],
    },
    {
      x: [1.17, 1.445, 1.795, 2.085],
      y: [-0.315, -0.305, -0.31, -0.345],
      z: [0.812, 0.78, 0.68, 0.525],
    },
    {
      x: [1.105, 1.38, 1.68, 1.955],
      y: [-0.493, -0.545, -0.705, -0.815],
      z: [0.80, 0.755, 0.64, 0.485],
    },
  ];

  for (const side of [-1, 1]) {
    for (const w of whiskers) {
      const rootZ = faceZ(w.x[0], w.y[0]) - 0.012;

      tube(whisker, t => [
        side * cubic(...w.x, t),
        cubic(...w.y, t),
        cubic(rootZ, w.z[1], w.z[2], w.z[3], t),
      ], t => 0.031 * (1 - 0.53 * t), 52, 16);
    }
  }

  // ポインターによる周回と、ホイールによるズーム。
  let yaw = 0;
  let pitch = 0.025;
  let zoom = 1;
  let fitDistance = 6.9;

  const targetY = 0.155;
  const halfFov = 20 * PI / 180;

  function updateCamera() {
    const distance = fitDistance * zoom;
    const dx = sin(yaw) * cos(pitch);
    const dy = sin(pitch);
    const dz = cos(yaw) * cos(pitch);

    camera.localPosition = v(
      distance * dx,
      targetY + distance * dy,
      distance * dz,
    );
    cam.direction = v(-dx, -dy, -dz);
  }

  function resize() {
    const width = max(1, canvas.clientWidth);
    const height = max(1, canvas.clientHeight);
    const pixelRatio = min(window.devicePixelRatio || 1, 2);

    engine.resizeCanvas(
      Math.round(width * pixelRatio),
      Math.round(height * pixelRatio),
    );

    cam.aspect = canvas.width / canvas.height;

    const verticalDistance = 1.98 / Math.tan(halfFov) + 0.57;
    const horizontalDistance = 2.29 / (Math.tan(halfFov) * cam.aspect) + 0.58;

    fitDistance = max(verticalDistance, horizontalDistance);
    cam.zFar = max(100, fitDistance * 4);
    updateCamera();
  }

  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";

  let activePointer = null;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener("pointerdown", event => {
    if (activePointer !== null || event.button !== 0) return;

    activePointer = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(activePointer);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== activePointer) return;

    const sensitivity = 4.2 / max(1, min(canvas.clientWidth, canvas.clientHeight));
    yaw -= (event.clientX - lastX) * sensitivity;
    pitch = clamp(
      pitch + (event.clientY - lastY) * sensitivity,
      -PI / 2 + 0.015,
      PI / 2 - 0.015,
    );

    lastX = event.clientX;
    lastY = event.clientY;
    updateCamera();
  });

  function releasePointer(event) {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("lostpointercapture", releasePointer);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();

    const unit = event.deltaMode === 1
      ? 16
      : event.deltaMode === 2
        ? canvas.clientHeight
        : 1;

    zoom = clamp(
      zoom * Math.exp(event.deltaY * unit * 0.001),
      0.48,
      2.5,
    );
    updateCamera();
  }, { passive: false });

  window.addEventListener("resize", resize);
  resize();

  const background = rgba(0.485, 0.745, 0.89);
  engine.startRenderLoop(() => engine.processAuto(background));
}

main().catch(console.error);
