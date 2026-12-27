import {
  createEngine,
  createSceneContext,
  createArcRotateCamera,
  attachControl,
  setCameraLimits,
  createHemisphericLight,
  createDirectionalLight,
  createStandardMaterial,
  createSphere,
  createCylinder,
  createTorus,
  createMeshFromData,
  addToScene,
  registerScene,
  startEngine,
  resizeEngine
} from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";

  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.69, g: 0.825, b: 0.835, a: 1 };

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, abs, pow, min, max, exp } = Math;

  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
  const smooth = t => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };

  const camera = createArcRotateCamera(
    -PI / 2 + 0.105,
    1.365,
    7.15,
    { x: 0.035, y: 2.08, z: -0.08 }
  );

  camera.fov = 0.72;
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, {
    lowerRadiusLimit: 3.2,
    upperRadiusLimit: 22,
    lowerBetaLimit: 0.12,
    upperBetaLimit: PI * 0.495
  }, scene);

  function frameCamera() {
    const aspect = canvas.clientWidth / max(1, canvas.clientHeight);
    camera.fov = 2 * Math.atan(
      Math.tan(0.72 / 2) / min(1, aspect)
    );
  }

  frameCamera();

  addToScene(scene, createHemisphericLight([0, 1, -0.2], 0.69));
  addToScene(scene, createDirectionalLight([0.48, -1, 0.72], 0.82));
  addToScene(scene, createDirectionalLight([-0.65, -0.45, -0.85], 0.38));

  // Materials
  function material(rgb, gloss = 0.045, power = 36, glow = 0) {
    const m = createStandardMaterial();
    m.diffuseColor = rgb;
    m.specularColor = Array.isArray(gloss)
      ? gloss
      : [gloss, gloss, gloss];
    m.specularPower = power;
    m.emissiveColor = mul(rgb, glow);
    return m;
  }

  const fur = material([0.945, 0.435, 0.105], 0.048, 28, 0.025);
  const honey = material([1, 0.565, 0.175], 0.045, 28, 0.025);
  const lightFur = material([1, 0.68, 0.295], 0.035, 30, 0.025);
  const stripe = material([0.515, 0.158, 0.045], 0.03, 28, 0.018);
  const stripeSoft = material([0.68, 0.235, 0.055], 0.035, 28, 0.02);
  const cream = material([1, 0.913, 0.755], 0.045, 32, 0.045);
  const white = material([1, 0.972, 0.895], 0.045, 32, 0.045);
  const toeShade = material([0.795, 0.625, 0.475], 0.018);
  const earRose = material([0.97, 0.405, 0.345], 0.055, 28, 0.035);
  const earDeep = material([0.79, 0.235, 0.195], 0.035);
  const earLight = material([1, 0.635, 0.505], 0.035);
  const nosePink = material([0.845, 0.255, 0.235], 0.3, 60, 0.035);
  const noseShine = material([1, 0.65, 0.565], 0.12, 48, 0.12);
  const mouth = material([0.26, 0.079, 0.05], 0.02);
  const whisker = material([1, 0.955, 0.815], 0.12, 40, 0.13);
  const freckles = material([0.565, 0.31, 0.17], 0.018);

  const eyeLine = material([0.115, 0.052, 0.025], 0.085, 45);
  const eyeEdge = material([0.025, 0.135, 0.088], 0.22, 75);
  const iris = material([0.085, 0.455, 0.245], 0.23, 80, 0.045);
  const irisGreen = material([0.245, 0.69, 0.345], 0.2, 72, 0.06);
  const irisLime = material([0.59, 0.825, 0.335], 0.17, 65, 0.09);
  const irisGold = material([0.805, 0.785, 0.285], 0.18, 65, 0.055);
  const pupil = material(
    [0.008, 0.017, 0.021],
    [0.115, 0.145, 0.15],
    100
  );
  const sparkle = material([1, 1, 0.985], 0.2, 80, 0.52);

  const collar = material([0.77, 0.028, 0.045], 0.23, 52, 0.035);
  const collarEdge = material([0.435, 0.012, 0.023], 0.14, 42);
  const collarLight = material([1, 0.125, 0.105], 0.17, 48, 0.03);
  const gold = material(
    [1, 0.635, 0.075],
    [0.95, 0.72, 0.32],
    82,
    0.055
  );
  const paleGold = material(
    [1, 0.835, 0.285],
    [1, 0.92, 0.62],
    92,
    0.06
  );
  const darkGold = material([0.45, 0.205, 0.018], 0.36, 48);
  const bellHole = material([0.15, 0.058, 0.012], 0.025);

  const yarnBase = material([0.035, 0.375, 0.4], 0.035);
  const yarnColors = [
    material([0.065, 0.505, 0.52], 0.045, 28, 0.025),
    material([0.095, 0.585, 0.575], 0.045, 28, 0.025),
    material([0.16, 0.65, 0.62], 0.045, 28, 0.025),
    material([0.045, 0.445, 0.48], 0.045, 28, 0.025),
    material([0.225, 0.72, 0.665], 0.045, 28, 0.025)
  ];

  const porcelain = material([0.93, 0.885, 0.75], 0.09, 42, 0.035);
  const plinth = material([0.29, 0.555, 0.555], 0.16, 52, 0.03);
  const plinthEdge = material([0.47, 0.735, 0.695], 0.16, 54, 0.035);
  const trim = material([0.95, 0.715, 0.335], 0.43, 65, 0.045);

  // Basic mesh helpers
  function place(mesh, mat, p, scale = [1, 1, 1], rot = [0, 0, 0]) {
    mesh.material = mat;
    mesh.position.x = p[0];
    mesh.position.y = p[1];
    mesh.position.z = p[2];
    mesh.scaling.x = scale[0];
    mesh.scaling.y = scale[1];
    mesh.scaling.z = scale[2];
    mesh.rotation.x = rot[0];
    mesh.rotation.y = rot[1];
    mesh.rotation.z = rot[2];
    addToScene(scene, mesh);
    return mesh;
  }

  function ball(mat, p, radii, rot = [0, 0, 0], segments = 32) {
    return place(
      createSphere(engine, { diameter: 2, segments }),
      mat, p, radii, rot
    );
  }

  function cylinder(mat, y, height, top, bottom, z = 0) {
    return place(
      createCylinder(engine, {
        height,
        diameterTop: top,
        diameterBottom: bottom,
        tessellation: 128
      }),
      mat, [0, y, z]
    );
  }

  function ring(mat, p, diameter, thickness, scale = [1, 1, 1], rot = [0, 0, 0]) {
    return place(
      createTorus(engine, { diameter, thickness, tessellation: 80 }),
      mat, p, scale, rot
    );
  }

  // Parametric surfaces are batched by material.
  const batches = new Map();

  function batch(mat) {
    if (!batches.has(mat)) {
      batches.set(mat, { positions: [], normals: [], indices: [] });
    }
    return batches.get(mat);
  }

  function surface(mat, nu, nv, point, outward, normalAt = null) {
    const b = batch(mat);
    const start = b.positions.length / 3;
    const h = 0.0001;

    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const p = point(u, v);
        let n;

        if (normalAt) {
          n = unit(normalAt(u, v, p));
        } else {
          const a = clamp(u, h, 1 - h);
          const c = clamp(v, h, 1 - h);
          const du = sub(point(a + h, c), point(a - h, c));
          const dv = sub(point(a, c + h), point(a, c - h));
          n = unit(cross(du, dv));
          if (dot(n, outward(p, u, v)) < 0) n = mul(n, -1);
        }

        b.positions.push(...p);
        b.normals.push(...n);
      }
    }

    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = start + j * (nu + 1) + i;
        const c = a + nu + 1;
        const d = c + 1;
        const e = a + 1;

        // Both windings keep thin ornamental surfaces visible.
        b.indices.push(a, c, e, e, c, d, a, e, c, e, d, c);
      }
    }
  }

  function spline(points, t) {
    const count = points.length - 1;
    const q = clamp(t) * count;
    const i = min(count - 1, Math.floor(q));
    const f = q - i;
    const a = points[max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[min(count, i + 2)];

    return b.map((v, k) => 0.5 * (
      2 * v +
      (-a[k] + c[k]) * f +
      (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f +
      (-a[k] + 3 * v - 3 * c[k] + d[k]) * f * f * f
    ));
  }

  // Swept circular sections with parallel-transport frames.
  function sweep(mat, path, radius, steps = 36, sides = 10, closed = false) {
    const centers = [];
    const axes = [];
    const crosses = [];
    const radials = [];
    let previous;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = path(t);
      const delta = 0.00025;
      const tangent = unit(sub(
        path(closed ? (t + delta) % 1 : min(1, t + delta)),
        path(closed ? (t - delta + 1) % 1 : max(0, t - delta))
      ));

      let axis;
      if (!previous) {
        const reference = abs(tangent[1]) < 0.89 ? [0, 1, 0] : [1, 0, 0];
        axis = unit(cross(tangent, reference));
      } else {
        axis = unit(sub(previous, mul(tangent, dot(previous, tangent))));
      }

      previous = axis;
      centers.push(p);
      axes.push(axis);
      crosses.push(unit(cross(tangent, axis)));
      radials.push(typeof radius === "function" ? radius(t) : radius);
    }

    if (closed) {
      axes[steps] = axes[0];
      crosses[steps] = crosses[0];
      centers[steps] = centers[0];
    }

    const b = batch(mat);
    const start = b.positions.length / 3;

    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= sides; j++) {
        const a = TAU * j / sides;
        const n = add(mul(axes[i], cos(a)), mul(crosses[i], sin(a)));
        b.positions.push(...add(centers[i], mul(n, radials[i])));
        b.normals.push(...n);
      }
    }

    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < sides; j++) {
        const a = start + i * (sides + 1) + j;
        const c = a + sides + 1;
        b.indices.push(
          a, c, a + 1, a + 1, c, c + 1,
          a, a + 1, c, a + 1, c + 1, c
        );
      }
    }

    if (!closed) {
      for (const i of [0, steps]) {
        const center = b.positions.length / 3;
        const tangent = unit(sub(
          centers[i],
          centers[i === 0 ? 1 : steps - 1]
        ));
        b.positions.push(...centers[i]);
        b.normals.push(...tangent);
        for (let j = 0; j < sides; j++) {
          const a = start + i * (sides + 1) + j;
          b.indices.push(center, a, a + 1, center, a + 1, a);
        }
      }
    }
  }

  function stroke(mat, points, radius, steps = 32, sides = 9) {
    sweep(mat, t => spline(points, t), radius, steps, sides);
  }

  function flushGeometry() {
    let id = 0;
    for (const [mat, b] of batches) {
      const mesh = createMeshFromData(
        engine,
        `sculpt-${id++}`,
        new Float32Array(b.positions),
        new Float32Array(b.normals),
        new Uint32Array(b.indices)
      );
      mesh.material = mat;
      addToScene(scene, mesh);
    }
  }

  // Display base
  cylinder(plinth, -0.145, 0.23, 5.08, 4.91);
  cylinder(plinthEdge, -0.055, 0.085, 5.12, 5.08);
  cylinder(porcelain, -0.019, 0.038, 5.04, 5.08);

  ring(trim, [0, -0.095, 0], 5.045, 0.035);
  ring(plinthEdge, [0, -0.235, 0], 4.9, 0.048);
  ring(trim, [0, 0.002, 0], 4.87, 0.015);
  ring(cream, [0, 0.002, 0], 4.79, 0.012);

  // Soft, layered contact shadows on the display surface.
  const shadowPalette = Array.from({ length: 12 }, (_, i) => {
    const t = (i + 1) / 12;
    const color = mix(
      [0.93, 0.885, 0.75],
      [0.455, 0.335, 0.23],
      t * 0.67
    );
    return material(color, 0.015, 30, 0.025);
  });

  function shadow(x, z, rx, rz, darkness = 1, level = 0) {
    for (let i = 0; i < 12; i++) {
      const t = i / 12;
      const k = 1 - 0.68 * t;
      const mat = shadowPalette[
        min(11, Math.floor((i + 1) * darkness))
      ];
      const y = 0.003 + level * 0.0015 + i * 0.000105;

      surface(
        mat, 64, 1,
        (u, v) => [
          x + rx * k * v * sin(TAU * u),
          y,
          z + rz * k * v * cos(TAU * u)
        ],
        () => [0, 1, 0],
        () => [0, 1, 0]
      );
    }
  }

  shadow(0.09, 0.12, 1.53, 1.03, 0.72);
  shadow(0, 0.16, 1.18, 0.8, 0.95, 1);
  shadow(-1.415, -0.815, 0.56, 0.43, 0.9, 2);
  shadow(1.28, 0.38, 0.82, 0.48, 0.61, 1);
  shadow(1.77, 0.22, 0.43, 0.31, 0.49, 2);

  for (const s of [-1, 1]) {
    shadow(s * 0.39, -0.595, 0.42, 0.4, 0.98, 3);
    shadow(s * 0.82, -0.035, 0.43, 0.51, 0.85, 2);
  }

  // Pear-shaped torso
  const bodyCenter = [0, 1.13, 0.145];

  function bodyPoint(a, b, offset = 0) {
    const h = sin(b);
    const w = cos(b);
    const taper = 1 - 0.205 * h;
    return [
      (0.835 + offset) * w * taper * sin(a),
      1.13 + (1.105 + offset) * h,
      0.145 + 0.105 * (1 - h) -
        (0.785 + offset) * w * (1 - 0.13 * h) * cos(a)
    ];
  }

  surface(
    fur, 88, 52,
    (u, v) => bodyPoint(TAU * u, PI * (v - 0.5)),
    p => sub(p, bodyCenter)
  );

  // White chest and belly
  surface(
    cream, 44, 46,
    (u, v) => {
      const b = -1.27 + 2.54 * v;
      const width = 0.69 + 0.24 * v +
        0.075 * sin(PI * v) + 0.022 * sin(17 * v);
      const a = (u * 2 - 1) * width;
      return bodyPoint(a, b, 0.009);
    },
    p => sub(p, bodyCenter)
  );

  // A softly scalloped chest ruff.
  ball(cream, [0, 1.475, -0.455], [0.545, 0.55, 0.255]);
  ball(white, [0, 1.49, -0.575], [0.42, 0.455, 0.171]);
  ball(cream, [0, 1.165, -0.55], [0.292, 0.31, 0.145]);

  for (const s of [-1, 1]) {
    ball(cream, [s * 0.284, 1.4, -0.517],
      [0.212, 0.325, 0.145], [0, 0, s * 0.28]);
  }

  // Stripes following the curved sides and back.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      surface(
        k % 2 ? stripeSoft : stripe, 32, 9,
        (u, v) => {
          const a = s * (0.94 + 2.23 * u);
          const center = -0.57 + k * 0.313 +
            0.15 * sin(PI * u) - 0.06 * cos(2 * PI * u + k);
          const width = (0.05 + 0.028 * (1 - u)) *
            pow(max(0, sin(PI * u)), 0.53);
          return bodyPoint(a, center + (2 * v - 1) * width, 0.012);
        },
        p => sub(p, bodyCenter)
      );
    }
  }

  // Haunches, hind paws and their curved markings.
  for (const s of [-1, 1]) {
    const hip = [s * 0.685, 0.69, 0.235];
    const hipR = [0.509, 0.668, 0.612];

    function hipPoint(a, b, lift = 0) {
      return [
        hip[0] + s * (hipR[0] + lift) * cos(b) * sin(a),
        hip[1] + (hipR[1] + lift) * sin(b),
        hip[2] - (hipR[2] + lift) * cos(b) * cos(a)
      ];
    }

    surface(
      honey, 60, 38,
      (u, v) => hipPoint(TAU * u, PI * (v - 0.5)),
      p => sub(p, hip)
    );

    for (let k = 0; k < 3; k++) {
      surface(
        stripeSoft, 30, 8,
        (u, v) => {
          const a = 0.22 + 2.75 * u;
          const b = -0.09 + k * 0.32 + 0.13 * sin(PI * u) +
            (v * 2 - 1) * 0.089 * pow(max(0, sin(PI * u)), 0.55);
          return hipPoint(a, b, 0.009);
        },
        p => sub(p, hip)
      );
    }

    ball(cream, [s * 0.852, 0.184, -0.163],
      [0.343, 0.181, 0.407], [0, -s * 0.19, 0]);

    for (let i = -1; i <= 1; i++) {
      ball(white, [s * (0.851 + i * 0.143), 0.152, -0.386 + 0.03 * abs(i)],
        [0.137, 0.146, 0.184], [0, -s * 0.15, 0], 24);
    }
  }

  // Rounded front legs with white socks.
  for (const s of [-1, 1]) {
    function legPoint(a, t, lift = 0) {
      const y = 0.185 + 1.34 * t;
      const x = s * (0.387 + 0.045 * sin(PI * t) + 0.044 * t);
      const z = -0.545 + 0.325 * t;
      const width = 0.225 + 0.048 * t + 0.045 * t * t;
      const depth = 0.236 + 0.077 * t;

      return [
        x + (width + lift) * sin(a),
        y,
        z - (depth + lift) * cos(a)
      ];
    }

    surface(
      honey, 48, 30,
      (u, v) => legPoint(TAU * u, v),
      (p, u, v) => [sin(TAU * u), 0.04, -cos(TAU * u)]
    );

    for (let k = 0; k < 3; k++) {
      surface(
        k === 2 ? stripe : stripeSoft, 40, 7,
        (u, v) => {
          const a = -1.9 + 4.5 * u;
          const t = 0.28 + k * 0.165 +
            0.03 * sin(a + 0.9 * k) +
            (v * 2 - 1) * 0.035 * pow(max(0, sin(PI * u)), 0.45);
          return legPoint(s * a, t, 0.008);
        },
        (p, u) => {
          const a = s * (-1.9 + 4.5 * u);
          return [sin(a), 0, -cos(a)];
        }
      );
    }

    surface(
      white, 48, 16,
      (u, v) => {
        const a = TAU * u;
        const t = v * (0.238 + 0.035 * cos(a) + 0.012 * sin(3 * a));
        return legPoint(a, t, 0.012);
      },
      (p, u) => [sin(TAU * u), 0, -cos(TAU * u)]
    );

    const px = s * 0.387;

    ball(white, [px, 0.215, -0.646], [0.301, 0.21, 0.375]);

    for (let i = -1; i <= 1; i++) {
      ball(
        white,
        [px + i * 0.153, 0.164, -0.856 + 0.028 * abs(i)],
        [0.142, 0.16, 0.185],
        [0, -i * 0.115, 0],
        28
      );
    }

    for (const i of [-1, 1]) {
      stroke(toeShade, [
        [px + i * 0.077, 0.091, -1.009],
        [px + i * 0.079, 0.158, -1.014],
        [px + i * 0.084, 0.226, -0.989],
        [px + i * 0.088, 0.269, -0.941]
      ], t => 0.0075 * pow(max(0, sin(PI * t)), 0.5), 16, 7);
    }
  }

  // Curved, ringed tail.
  const tailPoints = [
    [0.19, 0.57, 0.74],
    [0.66, 0.39, 0.91],
    [1.137, 0.25, 0.784],
    [1.62, 0.244, 0.482],
    [1.897, 0.39, 0.151],
    [1.986, 0.711, -0.043],
    [1.935, 1.047, -0.086],
    [1.758, 1.292, -0.024],
    [1.531, 1.357, 0.066],
    [1.398, 1.256, 0.123]
  ];

  const tailPath = t => spline(tailPoints, t);
  const tailRadius = t =>
    (0.213 - 0.052 * t + 0.029 * sin(PI * t)) *
    (t > 0.927 ? sqrt(max(0, 1 - pow((t - 0.927) / 0.073, 2))) : 1);

  sweep(fur, tailPath, tailRadius, 152, 30);

  for (const [start, end] of [
    [0.145, 0.198],
    [0.27, 0.326],
    [0.392, 0.453],
    [0.519, 0.58],
    [0.645, 0.71],
    [0.773, 0.838],
    [0.898, 0.9998]
  ]) {
    sweep(
      start > 0.89 ? stripe : stripeSoft,
      t => tailPath(start + (end - start) * t),
      t => tailRadius(start + (end - start) * t) + 0.004,
      20, 30
    );
  }

  // Collar wraps around the neck, with rolled leather edges.
  function collarPoint(a, v, lift = 0) {
    const y = 1.817 + 0.199 * v - 0.053 * cos(a);
    const width = 0.718 - 0.01 * v + 0.014 * sin(PI * v);
    const depth = 0.726 + 0.012 * sin(PI * v);
    return [
      (width + lift) * sin(a),
      y,
      -0.064 - (depth + lift) * cos(a)
    ];
  }

  surface(
    collar, 100, 12,
    (u, v) => collarPoint(TAU * u, v),
    (p, u) => [sin(TAU * u), 0, -cos(TAU * u)]
  );

  for (const v of [0, 1]) {
    sweep(
      collarEdge,
      t => collarPoint(TAU * t, v, 0.004),
      0.024, 104, 12, true
    );
  }

  sweep(
    collarLight,
    t => collarPoint(TAU * t, 0.19, 0.014),
    0.009, 104, 8, true
  );

  // Golden bell and attachment.
  ring(gold, [0, 1.789, -0.835], 0.145, 0.033,
    [1, 1, 1], [PI / 2, 0, 0]);

  ball(gold, [0, 1.595, -0.909], [0.185, 0.19, 0.176]);
  ball(paleGold, [0, 1.731, -0.89], [0.095, 0.056, 0.089]);
  ring(darkGold, [0, 1.575, -0.909], 0.363, 0.021, [1, 1, 0.953]);
  ring(paleGold, [0, 1.592, -0.909], 0.368, 0.016, [1, 1, 0.953]);

  ball(bellHole, [0, 1.532, -1.075], [0.032, 0.033, 0.012], [0, 0, 0], 20);
  stroke(bellHole, [
    [0, 1.533, -1.076],
    [0, 1.501, -1.064],
    [0, 1.46, -1.035],
    [0, 1.424, -0.987]
  ], 0.009, 16, 8);

  ball(paleGold, [-0.075, 1.671, -1.056],
    [0.025, 0.045, 0.009], [0, 0.24, -0.45], 20);

  // Broad kitten head with fuller cheeks and a gently flattened face.
  const headCenter = [0, 2.845, -0.319];

  function headPoint(a, b, lift = 0) {
    const h = sin(b);
    const c = cos(b);
    const cheeks = 1 + 0.086 * exp(-pow((h + 0.28) / 0.36, 2));
    const forward = max(0, cos(a));

    return [
      (1.153 + lift) * c * cheeks * sin(a),
      2.845 + (0.997 + lift) * h,
      -0.319 -
        (0.978 + lift) * c * cos(a) *
        (1 + 0.035 * forward * exp(-pow((h + 0.14) / 0.45, 2)))
    ];
  }

  surface(
    honey, 112, 76,
    (u, v) => headPoint(TAU * u, PI * (v - 0.5)),
    p => sub(p, headCenter)
  );

  function headNormal(a, b) {
    const du = sub(headPoint(a + 0.0005, b), headPoint(a - 0.0005, b));
    const dv = sub(headPoint(a, b + 0.0005), headPoint(a, b - 0.0005));
    let n = unit(cross(du, dv));
    if (dot(n, sub(headPoint(a, b), headCenter)) < 0) n = mul(n, -1);
    return n;
  }

  function headPatch(mat, fn, lift = 0.009, nu = 36, nv = 10) {
    surface(
      mat, nu, nv,
      (u, v) => {
        const [a, b] = fn(u, v);
        return headPoint(a, b, lift);
      },
      p => sub(p, headCenter),
      (u, v) => {
        const [a, b] = fn(u, v);
        return headNormal(a, b);
      }
    );
  }

  // Cream chin, lower cheeks and central blaze.
  headPatch(cream, (u, v) => {
    const a = (u * 2 - 1) * 1.26;
    const upper = -0.14 - 0.27 * pow(abs(a) / 1.26, 1.35)
      + 0.045 * cos(a * 5);
    return [a, -1.48 + (upper + 1.48) * v];
  }, 0.007, 68, 30);

  // Rounded triangular ears, with recessed rose-colored interiors.
  for (const s of [-1, 1]) {
    function earPoint(a, t, lift = 0) {
      const q = pow(max(0, 1 - t), 0.64);
      const width = (0.428 - 0.072 * t) * q;
      const depth = (0.31 - 0.065 * t) * q;
      const x = 0.744 + 0.25 * t - 0.018 * sin(PI * t);
      const y = 3.238 + 1.104 * t;
      const z = -0.248 + 0.154 * t;
      const inner = max(0, cos(a));

      return [
        s * (x + (width + lift) * sin(a)),
        y - 0.059 * sin(a) * (1 - t),
        z - (depth + lift) * cos(a) +
          0.046 * inner * inner * sin(PI * t)
      ];
    }

    function earOut(p, u, v) {
      return [
        p[0] - s * (0.744 + 0.25 * v),
        0.165,
        p[2] - (-0.248 + 0.154 * v)
      ];
    }

    surface(
      fur, 64, 46,
      (u, v) => earPoint(TAU * u, v),
      earOut
    );

    function innerEar(u, v, lift) {
      const t = 0.158 + 0.729 * v;
      const width = 0.99 * pow(max(0, sin(PI * v)), 0.37) *
        (1 - 0.23 * v);
      const a = (u * 2 - 1) * width - 0.16;
      return earPoint(a, t, lift);
    }

    surface(
      earDeep, 32, 35,
      (u, v) => innerEar(u, v, 0.01),
      () => [0, 0.15, -1]
    );

    surface(
      earRose, 30, 32,
      (u, v) => innerEar(0.075 + 0.85 * u, 0.057 + 0.866 * v, 0.017),
      () => [0, 0.15, -1]
    );

    for (const side of [0, 1]) {
      sweep(
        lightFur,
        t => innerEar(side, t, 0.021),
        t => 0.008 + 0.034 * pow(max(0, sin(PI * t)), 0.62),
        38, 10
      );
    }

    for (let i = 0; i < 4; i++) {
      const x = 0.656 + i * 0.076;
      stroke(i === 1 ? earLight : cream, [
        [s * x, 3.47 + 0.015 * i, -0.503],
        [s * (x + 0.035), 3.555 + 0.023 * i, -0.515],
        [s * (x + 0.066), 3.655 + 0.026 * i, -0.47]
      ], t => 0.018 * (1 - t) + 0.001, 18, 7);
    }

    ball(fur, [s * 0.994, 4.325, -0.096],
      [0.03, 0.03, 0.024], [0, 0, 0], 18);
  }

  // Tabby forehead M and tapered crown stripes.
  for (const s of [-1, 1]) {
    headPatch(stripe, (u, v) => {
      const a = s * (0.015 + 0.365 * u);
      const b = 0.498 - 0.163 * sin(PI * u) + 0.018 * u;
      const w = 0.044 * (0.72 + 0.28 * sin(PI * u));
      return [a, b + (2 * v - 1) * w];
    }, 0.015);

    for (let k = 0; k < 3; k++) {
      headPatch(k === 2 ? stripeSoft : stripe, (u, v) => {
        const a = s * (
          0.105 + k * 0.29 +
          (0.11 + 0.07 * k) * u +
          0.046 * sin(PI * u)
        );
        const b = 0.365 + k * 0.04 + (1.115 - 0.082 * k) * u;
        const w = (0.048 + 0.029 * k + 0.045 * u) *
          pow(max(0, sin(PI * u)), 0.42);
        return [a + (2 * v - 1) * w, b];
      }, 0.012, 45, 12);
    }

    // Temple and cheek stripes.
    for (let k = 0; k < 3; k++) {
      headPatch(k === 0 ? stripe : stripeSoft, (u, v) => {
        const a = s * (0.77 + 0.08 * k + 1.91 * u);
        const b = 0.147 - 0.229 * k +
          0.177 * sin(PI * u) + 0.119 * u +
          0.028 * sin(TAU * u + 0.55 * k);
        const w = (0.056 + 0.022 * sin(PI * u)) *
          pow(max(0, sin(PI * u)), 0.46);
        return [a, b + (2 * v - 1) * w];
      }, 0.013, 54, 10);
    }

    // Small markings beside the eyes.
    headPatch(stripe, (u, v) => {
      const a = s * (0.63 + 0.48 * u);
      const b = 0.19 + 0.161 * u + 0.032 * sin(PI * u);
      const w = 0.036 * pow(max(0, sin(PI * u)), 0.5);
      return [a, b + (2 * v - 1) * w];
    }, 0.014);

    // Back of the head.
    for (let k = 0; k < 3; k++) {
      headPatch(stripeSoft, (u, v) => {
        const a = s * (PI - 0.16 - 0.36 * k + 0.19 * sin(PI * u));
        const b = -0.365 + 1.69 * u;
        const w = (0.068 + 0.02 * k) *
          pow(max(0, sin(PI * u)), 0.5);
        return [a + (2 * v - 1) * w, b];
      }, 0.011, 43, 9);
    }
  }

  headPatch(stripe, (u, v) => {
    const b = 0.33 + 1.23 * u;
    const w = (0.055 + 0.113 * u) *
      pow(max(0, sin(PI * u)), 0.4);
    return [(2 * v - 1) * w, b];
  }, 0.014, 40, 10);

  // Eyes: curved layers, green irises, dark pupils and catchlights.
  for (const s of [-1, 1]) {
    const eyeCenter = [s * 0.494, 2.875, -1.179];
    const angle = s * 0.365;
    const right = [cos(angle), 0, sin(angle)];
    const front = [sin(angle), 0, -cos(angle)];
    const up = [0, 1, 0];

    function eyePos(x, y, depth) {
      return add(
        eyeCenter,
        add(mul(right, x), add(mul(up, y), mul(front, depth)))
      );
    }

    function eyeDepth(x, y) {
      return 0.171 * sqrt(max(0.008,
        1 - (x / 0.333) ** 2 - (y / 0.362) ** 2
      ));
    }

    function eyeNormal(x, y) {
      return unit(add(
        mul(right, x / (0.333 ** 2)),
        add(
          mul(up, y / (0.362 ** 2)),
          mul(front, eyeDepth(x, y) / (0.171 ** 2))
        )
      ));
    }

    ball(
      eyeLine, eyeCenter,
      [0.34, 0.368, 0.163],
      [0, -angle, 0], 48
    );

    function eyeLayer(mat, rx, ry, offset, cx = 0, cy = 0) {
      function coords(u, v) {
        const a = TAU * u;
        return [cx + rx * v * cos(a), cy + ry * v * sin(a)];
      }

      surface(
        mat, 72, 18,
        (u, v) => {
          const [x, y] = coords(u, v);
          return eyePos(x, y, eyeDepth(x, y) + offset);
        },
        () => front,
        (u, v) => eyeNormal(...coords(u, v))
      );
    }

    eyeLayer(eyeEdge, 0.313, 0.338, 0.003);
    eyeLayer(iris, 0.29, 0.313, 0.006);
    eyeLayer(irisGreen, 0.265, 0.28, 0.009, 0, -0.012);

    function irisArc(mat, start, end, inner, outer, offset) {
      function coords(u, v) {
        const a = start + (end - start) * u;
        const r = inner + (outer - inner) * v;
        return [0.282 * r * cos(a), 0.301 * r * sin(a)];
      }

      surface(
        mat, 40, 6,
        (u, v) => {
          const [x, y] = coords(u, v);
          return eyePos(x, y, eyeDepth(x, y) + offset);
        },
        () => front,
        (u, v) => eyeNormal(...coords(u, v))
      );
    }

    irisArc(irisLime, PI * 1.055, PI * 1.946, 0.59, 0.91, 0.012);
    irisArc(irisGold, PI * 1.205, PI * 1.795, 0.63, 0.755, 0.015);

    for (let i = 0; i < 34; i++) {
      const a = TAU * i / 34 + 0.031 * sin(i * 7.3);
      const r0 = 0.66 + 0.045 * cos(i * 3.8);
      const r1 = 0.89 + 0.045 * sin(i * 4.7);
      const mat = sin(a) < 0
        ? (i % 3 === 0 ? irisGold : irisLime)
        : (i % 2 === 0 ? irisGreen : iris);

      sweep(mat, t => {
        const r = r0 + (r1 - r0) * t;
        const x = 0.282 * r * cos(a + 0.026 * t);
        const y = 0.301 * r * sin(a + 0.026 * t);
        return eyePos(x, y, eyeDepth(x, y) + 0.016);
      }, t => 0.001 + 0.005 * sin(PI * t), 7, 5);
    }

    eyeLayer(pupil, 0.166, 0.245, 0.023, -s * 0.026, 0.018);

    const shineX = -0.083;
    const shineY = 0.133;

    ball(
      sparkle,
      eyePos(shineX, shineY, eyeDepth(shineX, shineY) + 0.035),
      [0.063, 0.073, 0.025],
      [0, -angle, -0.26], 28
    );

    ball(
      sparkle,
      eyePos(0.102, -0.104, eyeDepth(0.102, -0.104) + 0.032),
      [0.027, 0.03, 0.013],
      [0, -angle, 0], 22
    );

    ball(
      sparkle,
      eyePos(-0.018, 0.208, eyeDepth(-0.018, 0.208) + 0.031),
      [0.018, 0.02, 0.01],
      [0, -angle, 0], 18
    );

    // Upper eyelid.
    sweep(eyeLine, t => {
      const a = 0.12 + (PI - 0.24) * t;
      return eyePos(
        0.326 * cos(a),
        0.348 * sin(a),
        0.046
      );
    }, t => 0.009 + 0.016 * sin(PI * t), 42, 10);
  }

  // Muzzle, chin and rounded triangular nose.
  ball(cream, [0, 2.302, -1.107], [0.292, 0.175, 0.193]);

  for (const s of [-1, 1]) {
    ball(white, [s * 0.189, 2.49, -1.192],
      [0.283, 0.214, 0.19], [0, -s * 0.105, s * 0.06], 44);
  }

  const noseCenter = [0, 2.627, -1.396];

  surface(
    nosePink, 52, 30,
    (u, v) => {
      const a = TAU * u;
      const b = PI * (v - 0.5);
      const y = sin(b);
      return [
        0.119 * cos(b) * sin(a) * (1 + 0.47 * y),
        2.625 + 0.084 * y,
        -1.393 - 0.065 * cos(b) * cos(a)
      ];
    },
    p => sub(p, noseCenter)
  );

  ball(noseShine, [-0.035, 2.659, -1.448],
    [0.034, 0.014, 0.009], [0, 0, -0.1], 20);

  for (const s of [-1, 1]) {
    ball(mouth, [s * 0.064, 2.62, -1.446],
      [0.012, 0.007, 0.004], [0, 0, s * 0.22], 16);
  }

  stroke(mouth, [
    [0, 2.557, -1.42],
    [0, 2.518, -1.392],
    [0, 2.477, -1.365]
  ], 0.011, 16, 9);

  for (const s of [-1, 1]) {
    stroke(mouth, [
      [0, 2.477, -1.365],
      [s * 0.045, 2.427, -1.363],
      [s * 0.106, 2.409, -1.366],
      [s * 0.166, 2.425, -1.375],
      [s * 0.201, 2.459, -1.383]
    ], t => 0.0115 * (1 - 0.6 * t), 28, 9);

    const spots = [
      [0.241, 2.533],
      [0.301, 2.502],
      [0.254, 2.46],
      [0.353, 2.548],
      [0.366, 2.466]
    ];

    for (const [x, y] of spots) {
      const z = -1.192 - 0.19 * sqrt(max(0,
        1 - ((x - 0.189) / 0.283) ** 2 - ((y - 2.49) / 0.214) ** 2
      )) - 0.006;

      ball(freckles, [s * x, y, z],
        [0.015, 0.014, 0.009], [0, 0, 0], 14);
    }

    // Fine tapered whiskers, spreading in three dimensions.
    const whiskers = [
      [
        [0.31, 2.545, -1.35],
        [0.616, 2.622, -1.428],
        [1.032, 2.731, -1.365],
        [1.484, 2.778, -1.218]
      ],
      [
        [0.361, 2.499, -1.33],
        [0.707, 2.526, -1.397],
        [1.144, 2.542, -1.352],
        [1.596, 2.477, -1.185]
      ],
      [
        [0.327, 2.447, -1.342],
        [0.693, 2.413, -1.406],
        [1.077, 2.336, -1.348],
        [1.49, 2.19, -1.172]
      ],
      [
        [0.276, 2.416, -1.354],
        [0.551, 2.323, -1.387],
        [0.872, 2.19, -1.302],
        [1.169, 2.028, -1.126]
      ]
    ];

    for (const points of whiskers) {
      stroke(
        whisker,
        points.map(([x, y, z]) => [s * x, y, z]),
        t => 0.0015 + 0.0095 * pow(1 - t, 0.74),
        42, 8
      );
    }

    for (let i = 0; i < 2; i++) {
      stroke(whisker, [
        [s * (0.58 + i * 0.085), 3.222, -1.059],
        [s * (0.697 + i * 0.102), 3.372, -1.143],
        [s * (0.785 + i * 0.135), 3.478, -1.108],
        [s * (0.843 + i * 0.151), 3.51, -1.034]
      ], t => 0.0065 * (1 - t) + 0.0007, 23, 7);
    }
  }

  // Yarn ball: overlapping families of individually modeled strands.
  const yarnCenter = [-1.409, 0.408, -0.843];
  const yarnRadius = 0.404;

  ball(yarnBase, yarnCenter, [0.392, 0.392, 0.392], [0, 0, 0], 48);

  function windingFrame(normal) {
    const n = unit(normal);
    const ref = abs(n[1]) < 0.88 ? [0, 1, 0] : [1, 0, 0];
    const a = unit(cross(n, ref));
    return [a, unit(cross(n, a)), n];
  }

  const windings = [
    [[0.28, 0.93, -0.23], 13, 0.026, 0.394, 0],
    [[0.87, 0.31, 0.39], 12, 0.027, 0.398, 1],
    [[-0.49, 0.68, 0.55], 12, 0.025, 0.401, 2],
    [[0.55, -0.41, 0.73], 11, 0.026, 0.404, 3],
    [[0.94, -0.26, -0.21], 10, 0.026, 0.408, 1],
    [[0.16, 0.57, 0.81], 10, 0.026, 0.411, 0],
    [[-0.64, 0.75, -0.15], 9, 0.026, 0.414, 2],
    [[0.55, 0.8, 0.23], 8, 0.026, 0.417, 1]
  ];

  windings.forEach(([normal, count, spacing, radius, shade], group) => {
    const [a, b, n] = windingFrame(normal);

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spacing;
      const phase = group * 1.738 + i * 0.143;

      function strand(t) {
        const theta = TAU * t;
        const h = offset + 0.008 * sin(2 * theta + phase);
        const r = sqrt(max(0, radius * radius - h * h)) +
          0.0022 * sin(3 * theta + phase);
        const radial = add(mul(a, cos(theta)), mul(b, sin(theta)));

        return add(yarnCenter, add(mul(radial, r), mul(n, h)));
      }

      const colorIndex = (shade + (i % 4 === 0 ? 1 : 0)) % yarnColors.length;

      sweep(yarnColors[colorIndex], strand, 0.0136, 76, 7, true);
    }
  });

  // Loose strand curling across the pedestal.
  const looseYarn = [
    [-1.712, 0.293, -1.084],
    [-1.789, 0.167, -1.073],
    [-1.814, 0.068, -1.047],
    [-1.775, 0.024, -1.148],
    [-1.602, 0.024, -1.338],
    [-1.325, 0.024, -1.468],
    [-1.061, 0.024, -1.468],
    [-0.858, 0.024, -1.361],
    [-0.795, 0.024, -1.231],
    [-0.872, 0.024, -1.154],
    [-1.017, 0.024, -1.209],
    [-1.012, 0.024, -1.361],
    [-0.866, 0.024, -1.536],
    [-0.619, 0.024, -1.617],
    [-0.362, 0.024, -1.576],
    [-0.177, 0.024, -1.475],
    [-0.018, 0.024, -1.473],
    [0.105, 0.024, -1.541]
  ];

  stroke(yarnColors[1], looseYarn, 0.018, 150, 10);

  sweep(
    yarnColors[4],
    t => {
      const p = spline(looseYarn, t);
      return [
        p[0] + 0.007 * sin(92 * PI * t),
        p[1] + 0.011,
        p[2] + 0.007 * cos(92 * PI * t)
      ];
    },
    0.0043, 360, 6
  );

  ball(yarnColors[1], looseYarn[looseYarn.length - 1],
    [0.019, 0.018, 0.019], [0, 0, 0], 16);

  for (let i = -1; i <= 1; i++) {
    stroke(yarnColors[i + 2], [
      [0.102, 0.024, -1.539],
      [0.131, 0.022 + 0.004 * i, -1.549 + i * 0.007],
      [0.157 + 0.009 * i, 0.018, -1.561 + i * 0.016]
    ], t => 0.006 * (1 - 0.75 * t), 10, 6);
  }

  flushGeometry();

  await registerScene(scene);
  await startEngine(engine);

  function resize() {
    resizeEngine(engine);
    frameCamera();
  }

  window.addEventListener("resize", resize);
  resize();
}

main().catch(console.error);
