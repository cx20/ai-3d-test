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
  createBox,
  createCylinder,
  createTorus,
  createTube,
  createMeshFromData,
  createTransformNode,
  setParent,
  addToScene,
  registerScene,
  startEngine,
  resizeEngine
} from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);

  scene.clearColor = { r: 0.115, g: 0.225, b: 0.39, a: 1 };

  const PI = Math.PI;
  const TAU = 2 * PI;
  const { sin, cos, sqrt, max, min, atan2, hypot } = Math;

  let seed = 52917;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const range = (a, b) => a + (b - a) * random();
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // Camera
  const camera = createArcRotateCamera(
    -PI / 2 + 0.145,
    1.405,
    8.95,
    { x: -0.03, y: 2.29, z: 0 }
  );

  function fitCamera() {
    const aspect =
      max(1, canvas.clientWidth) / max(1, canvas.clientHeight);
    camera.fov = 2 * Math.atan(0.347 / min(1, aspect));
  }

  fitCamera();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(
    camera,
    { lowerRadiusLimit: 3.6, upperRadiusLimit: 18 },
    scene
  );

  addToScene(scene, createHemisphericLight([0, 1, 0], 0.71));
  addToScene(scene, createDirectionalLight([0.55, -1, 0.65], 0.83));
  addToScene(scene, createDirectionalLight([-0.65, -0.35, -1], 0.32));

  // Materials
  function material(
    diffuse,
    specular = [0.025, 0.025, 0.025],
    power = 28,
    emissive = [0, 0, 0]
  ) {
    const m = createStandardMaterial();
    m.diffuseColor = diffuse;
    m.specularColor = specular;
    m.specularPower = power;
    m.emissiveColor = emissive;
    return m;
  }

  const snow = material(
    [0.79, 0.88, 0.97],
    [0.17, 0.20, 0.23],
    60,
    [0.055, 0.075, 0.105]
  );
  const freshSnow = material(
    [0.86, 0.93, 1.0],
    [0.19, 0.22, 0.25],
    72,
    [0.065, 0.085, 0.11]
  );
  const snowBlue = material(
    [0.61, 0.74, 0.89],
    [0.08, 0.10, 0.13],
    38,
    [0.045, 0.065, 0.095]
  );
  const groundColor = [0.68, 0.79, 0.91];
  const groundSnow = material(
    groundColor,
    [0.08, 0.10, 0.13],
    52,
    [0.04, 0.055, 0.08]
  );

  const coal = material(
    [0.014, 0.019, 0.028],
    [0.12, 0.14, 0.17],
    36
  );
  const coalEdge = material(
    [0.032, 0.042, 0.059],
    [0.18, 0.20, 0.23],
    44
  );
  const glint = material(
    [0.88, 0.95, 1],
    [0.3, 0.3, 0.3],
    80,
    [0.38, 0.44, 0.5]
  );
  const carrot = material(
    [0.98, 0.235, 0.025],
    [0.12, 0.065, 0.025],
    30
  );
  const carrotDark = material([0.67, 0.105, 0.016]);
  const carrotTip = material([1.0, 0.335, 0.045]);
  const blush = material(
    [0.96, 0.485, 0.44],
    [0.035, 0.025, 0.025],
    20
  );

  const hatBlack = material(
    [0.018, 0.025, 0.045],
    [0.13, 0.155, 0.21],
    48
  );
  const hatEdge = material(
    [0.038, 0.05, 0.08],
    [0.18, 0.205, 0.25],
    58
  );
  const velvet = material(
    [0.43, 0.018, 0.036],
    [0.085, 0.035, 0.045],
    25
  );
  const red = material(
    [0.79, 0.025, 0.044],
    [0.085, 0.035, 0.04],
    22,
    [0.025, 0.002, 0.003]
  );
  const redLight = material(
    [0.95, 0.065, 0.072],
    [0.09, 0.035, 0.035],
    24
  );
  const redDark = material([0.49, 0.011, 0.027]);
  const cream = material(
    [0.98, 0.77, 0.43],
    [0.09, 0.075, 0.045],
    30
  );

  const bark = material([0.205, 0.091, 0.047]);
  const barkLight = material([0.33, 0.155, 0.073]);
  const barkDark = material([0.105, 0.045, 0.026]);

  const firDark = material(
    [0.018, 0.115, 0.105],
    [0.025, 0.055, 0.045],
    24
  );
  const fir = material(
    [0.025, 0.225, 0.17],
    [0.035, 0.075, 0.055],
    28
  );
  const firLight = material([0.045, 0.30, 0.205]);
  const holly = material([0.025, 0.275, 0.115]);
  const berry = material(
    [0.83, 0.018, 0.032],
    [0.34, 0.12, 0.12],
    65
  );

  const iron = material(
    [0.045, 0.064, 0.083],
    [0.29, 0.32, 0.35],
    65
  );
  const brass = material(
    [0.64, 0.32, 0.085],
    [0.44, 0.285, 0.105],
    58
  );
  const brassLight = material(
    [0.86, 0.49, 0.135],
    [0.5, 0.34, 0.15],
    75,
    [0.06, 0.025, 0]
  );
  const lampGlass = material(
    [1.0, 0.52, 0.095],
    [0.3, 0.19, 0.045],
    55,
    [0.95, 0.39, 0.055]
  );
  const lampCore = material(
    [1, 0.85, 0.43],
    [0.3, 0.2, 0.1],
    55,
    [1, 0.76, 0.28]
  );

  // Geometry helpers
  function place(mesh, mat, x, y, z, parent = null) {
    mesh.material = mat;
    mesh.position.x = x;
    mesh.position.y = y;
    mesh.position.z = z;
    if (parent) setParent(mesh, parent);
    addToScene(scene, mesh);
    return mesh;
  }

  function node(name, x, y, z, parent = null) {
    const n = createTransformNode(name);
    n.position.x = x;
    n.position.y = y;
    n.position.z = z;
    if (parent) setParent(n, parent);
    return n;
  }

  function ball(mat, x, y, z, rx, ry, rz, segments = 24, parent = null) {
    const mesh = createSphere(engine, { diameter: 2, segments });
    mesh.scaling.x = rx;
    mesh.scaling.y = ry;
    mesh.scaling.z = rz;
    return place(mesh, mat, x, y, z, parent);
  }

  function cylinder(
    mat, x, y, z, height, bottom, top = bottom,
    sides = 40, parent = null
  ) {
    return place(
      createCylinder(engine, {
        height,
        diameterTop: 2 * top,
        diameterBottom: 2 * bottom,
        tessellation: sides
      }),
      mat, x, y, z, parent
    );
  }

  function box(mat, x, y, z, width, height, depth, parent = null) {
    return place(
      createBox(engine, { width, height, depth }),
      mat, x, y, z, parent
    );
  }

  function torus(mat, x, y, z, radius, thickness, parent = null) {
    return place(
      createTorus(engine, {
        diameter: radius * 2,
        thickness,
        tessellation: 56
      }),
      mat, x, y, z, parent
    );
  }

  function tube(mat, points, radius, sides = 10, parent = null) {
    const path = points.map(([x, y, z]) => ({ x, y, z }));
    return place(
      createTube(engine, {
        path, radius, tessellation: sides, cap: 3
      }),
      mat, 0, 0, 0, parent
    );
  }

  function segment(mat, a, b, r0, r1 = r0, sides = 12, parent = null) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const length = hypot(dx, dy, dz);

    const mesh = cylinder(
      mat,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      length, r0, r1, sides, parent
    );

    mesh.rotation.x = atan2(hypot(dx, dz), dy);
    mesh.rotation.y = atan2(dx, dz);
    return mesh;
  }

  // Smooth indexed surfaces, with left-handed triangle winding.
  let meshId = 0;

  function geometry(mat, positions, indices, parent = null) {
    const normals = new Float32Array(positions.length);

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3;
      const b = indices[i + 1] * 3;
      const c = indices[i + 2] * 3;

      const ux = positions[a] - positions[b];
      const uy = positions[a + 1] - positions[b + 1];
      const uz = positions[a + 2] - positions[b + 2];
      const vx = positions[c] - positions[b];
      const vy = positions[c + 1] - positions[b + 1];
      const vz = positions[c + 2] - positions[b + 2];

      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;

      for (const k of [a, b, c]) {
        normals[k] += nx;
        normals[k + 1] += ny;
        normals[k + 2] += nz;
      }
    }

    for (let i = 0; i < normals.length; i += 3) {
      const length =
        hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }

    const mesh = createMeshFromData(
      engine,
      `surface-${meshId++}`,
      new Float32Array(positions),
      normals,
      new Uint32Array(indices)
    );

    return place(mesh, mat, 0, 0, 0, parent);
  }

  function rings(mat, rows, sides, sample, parent = null) {
    const positions = [];
    const indices = [];

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < sides; i++) {
        positions.push(...sample(j, TAU * i / sides));
      }
    }

    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = j * sides + i;
        const b = j * sides + (i + 1) % sides;
        const c = a + sides;
        const d = b + sides;
        indices.push(a, b, c, b, d, c);
      }
    }

    return geometry(mat, positions, indices, parent);
  }

  // Snowfield and soft, layered contact shadows
  cylinder(groundSnow, 0, -0.31, 0, 0.62, 48, 48, 128);

  function contactShadow(x, z, rx, rz, strength, angle = 0) {
    const layers = 9;
    for (let i = 0; i < layers; i++) {
      const t = (i + 1) / layers;
      const scale = 1.15 - 0.63 * t;
      const color = mix(
        groundColor,
        [0.235, 0.36, 0.525],
        strength * t * t
      );

      const mat = material(
        color,
        [0.04, 0.055, 0.08],
        38,
        [0.035, 0.05, 0.075]
      );

      const patch = ball(
        mat, x, 0.0007 + i * 0.00065, z,
        rx * scale, 0.0015, rz * scale, 48
      );
      patch.rotation.y = angle;
    }
  }

  contactShadow(0.56, 0.28, 1.42, 1.02, 0.61, 0.45);
  contactShadow(0.33, -0.015, 1.08, 0.82, 0.72);
  contactShadow(-1.83, 1.08, 1.43, 1.05, 0.62, 0.25);
  contactShadow(1.91, -0.78, 0.5, 0.37, 0.67);

  // Distant, continuous mountain silhouettes
  function mountainRange(radius, base, height, phase, mat) {
    const sides = 180;
    const positions = [];
    const indices = [];

    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      const ridge =
        0.47 +
        0.19 * sin(5 * a + phase) +
        0.13 * sin(9 * a - phase) +
        0.105 * sin(17 * a + 1.3) +
        0.065 * sin(31 * a + phase) +
        range(-0.035, 0.035);

      const r = radius + 0.8 * sin(7 * a + phase);
      const y = base + height * ridge;

      positions.push(
        (r - 3.2) * cos(a), -0.3, (r - 3.2) * sin(a),
        (r - 1.3) * cos(a), y * 0.62, (r - 1.3) * sin(a),
        r * cos(a), y, r * sin(a)
      );
    }

    for (let i = 0; i < sides; i++) {
      const a = i * 3;
      const b = ((i + 1) % sides) * 3;

      for (let j = 0; j < 2; j++) {
        indices.push(
          a + j, a + j + 1, b + j,
          b + j, a + j + 1, b + j + 1
        );
      }
    }

    geometry(mat, positions, indices);
  }

  mountainRange(
    33, 1.4, 8.2, 0.65,
    material(
      [0.225, 0.355, 0.535],
      [0, 0, 0], 8,
      [0.09, 0.14, 0.22]
    )
  );
  mountainRange(
    24, 0.65, 4.65, 2.3,
    material(
      [0.365, 0.51, 0.675],
      [0, 0, 0], 8,
      [0.08, 0.12, 0.17]
    )
  );

  const distantFir = material(
    [0.095, 0.205, 0.255],
    [0, 0, 0], 8,
    [0.025, 0.055, 0.075]
  );
  const distantCap = material(
    [0.49, 0.635, 0.785],
    [0.02, 0.025, 0.03], 16,
    [0.055, 0.085, 0.125]
  );

  // A ring of small evergreens gives depth from every viewing angle.
  for (let i = 0; i < 38; i++) {
    const a = TAU * (i + random() * 0.65) / 38;
    const r = range(13, 20);
    const x = r * cos(a);
    const z = r * sin(a);
    const h = range(1.1, 3.35);
    const w = h * range(0.19, 0.285);

    for (let j = 0; j < 3; j++) {
      const y = h * (0.12 + j * 0.225);
      const radius = w * (1 - j * 0.235);
      const height = h * (0.51 - j * 0.035);

      cylinder(
        distantFir, x, y + height / 2, z,
        height, radius, 0.015, 10
      );
      cylinder(
        distantCap, x, y + height * 0.61, z,
        height * 0.82, radius * 0.91, 0.012, 10
      );
    }
  }

  for (let i = 0; i < 31; i++) {
    const a = TAU * i / 31;
    const r = range(7.5, 12.5);
    const w = range(1.5, 3.8);

    ball(
      i % 3 === 0 ? snowBlue : groundSnow,
      r * cos(a), -0.18, r * sin(a),
      w, range(0.37, 0.95), w * range(0.65, 1.3), 24
    );
  }

  // Snowman
  const body = node("snowman", 0.34, 0, 0);

  function snowball(x, y, z, rx, ry, rz, phase) {
    const rows = 35;

    return rings(snow, rows, 64, (j, a) => {
      const latitude = -PI / 2 + PI * j / (rows - 1);
      const c = cos(latitude);
      const s = sin(latitude);

      const texture =
        1 +
        0.009 * sin(5 * a + phase + 3 * s) * c +
        0.006 * sin(8 * a - 5 * s + phase) * c +
        0.005 * sin(7 * latitude + phase);

      return [
        x + rx * c * cos(a) * texture,
        y + ry * s * texture,
        z + rz * c * sin(a) * texture
      ];
    }, body);
  }

  snowball(0, 0.9, 0, 1.075, 1.015, 1.035, 0.3);
  snowball(0.012, 2.135, 0, 0.835, 0.845, 0.805, 1.9);
  snowball(-0.012, 3.305, -0.012, 0.687, 0.684, 0.665, 3.1);

  // Small snowdrifts naturally bury the bottom of the snowman.
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12 + range(-0.12, 0.12);
    const r = range(0.66, 0.88);
    const w = range(0.15, 0.315);

    ball(
      i % 3 === 0 ? freshSnow : snow,
      r * cos(a), 0.034, r * sin(a),
      w, range(0.075, 0.145), w * 0.81, 18, body
    );
  }

  // Twig arms with tapered forks and snow caught on the upper surfaces.
  function branch(points, radii) {
    for (let i = 0; i < points.length - 1; i++) {
      segment(
        i % 2 ? barkLight : bark,
        points[i], points[i + 1],
        radii[i], radii[i + 1], 11, body
      );

      if (i > 0) {
        const [x, y, z] = points[i];
        const r = radii[i] * 1.075;
        ball(bark, x, y, z, r, r, r, 12, body);
      }
    }

    const [x, y, z] = points[points.length - 1];
    const r = radii[radii.length - 1];
    ball(barkLight, x, y, z, r, r, r, 10, body);
  }

  branch(
    [
      [-0.59, 2.19, 0.015],
      [-0.94, 2.32, 0.005],
      [-1.19, 2.49, -0.055],
      [-1.43, 2.63, -0.09],
      [-1.66, 2.69, -0.125]
    ],
    [0.082, 0.068, 0.054, 0.038, 0.019]
  );
  branch(
    [
      [-1.2, 2.49, -0.055],
      [-1.25, 2.69, -0.07],
      [-1.23, 2.89, -0.035]
    ],
    [0.045, 0.031, 0.014]
  );
  branch(
    [
      [-1.42, 2.63, -0.09],
      [-1.57, 2.81, -0.07],
      [-1.6, 2.94, -0.04]
    ],
    [0.032, 0.022, 0.012]
  );
  branch(
    [
      [-1.01, 2.37, -0.005],
      [-1.16, 2.29, -0.11],
      [-1.32, 2.28, -0.18]
    ],
    [0.036, 0.024, 0.012]
  );

  branch(
    [
      [0.57, 2.18, 0.02],
      [0.94, 2.34, -0.012],
      [1.18, 2.56, -0.04],
      [1.37, 2.85, -0.075],
      [1.51, 3.06, -0.09]
    ],
    [0.083, 0.066, 0.052, 0.036, 0.016]
  );
  branch(
    [
      [1.17, 2.55, -0.04],
      [1.41, 2.62, -0.12],
      [1.63, 2.73, -0.16],
      [1.76, 2.74, -0.18]
    ],
    [0.042, 0.032, 0.022, 0.012]
  );
  branch(
    [
      [1.36, 2.84, -0.075],
      [1.31, 3.04, -0.045],
      [1.35, 3.19, -0.035]
    ],
    [0.031, 0.021, 0.011]
  );
  branch(
    [
      [1.42, 2.625, -0.12],
      [1.55, 2.86, -0.17],
      [1.66, 2.937, -0.18]
    ],
    [0.026, 0.017, 0.01]
  );

  tube(
    snow,
    [[-1.01, 2.397, 0], [-1.19, 2.535, -0.055], [-1.4, 2.667, -0.09]],
    0.023, 9, body
  );
  tube(
    snow,
    [[1.25, 2.618, -0.07], [1.42, 2.657, -0.12], [1.6, 2.754, -0.16]],
    0.019, 9, body
  );

  // Coal buttons with a polished rim.
  function button(x, y, z, r) {
    ball(coalEdge, x, y, z, r, r * 1.02, r * 0.58, 20, body);
    ball(coal, x, y, z - r * 0.24, r * 0.81, r * 0.81, r * 0.48, 18, body);

    for (const s of [-1, 1]) {
      ball(
        barkDark,
        x + s * r * 0.23, y + r * 0.025, z - r * 0.7,
        r * 0.105, r * 0.105, r * 0.06, 9, body
      );
    }

    ball(
      glint,
      x - r * 0.3, y + r * 0.35, z - r * 0.57,
      r * 0.105, r * 0.075, r * 0.05, 9, body
    );
  }

  button(0.105, 2.37, -0.772, 0.096);
  button(0.11, 2.015, -0.8, 0.101);
  button(0.095, 1.64, -0.719, 0.106);
  button(0.072, 1.23, -0.99, 0.112);

  // Knitted scarf: a rounded, undulating collar.
  const collarProfile = [
    [0.545, 2.58],
    [0.656, 2.565],
    [0.723, 2.595],
    [0.751, 2.645],
    [0.754, 2.71],
    [0.738, 2.77],
    [0.726, 2.83],
    [0.717, 2.89],
    [0.68, 2.943],
    [0.628, 2.966],
    [0.55, 2.941],
    [0.522, 2.89],
    [0.525, 2.705],
    [0.545, 2.58]
  ];

  function collarPoint(j, a) {
    const [radius, y] = collarProfile[j];
    const r =
      radius +
      0.014 * sin(3 * a + 0.7) +
      0.008 * sin(6 * a + 0.3);

    return [
      r * cos(a),
      y + 0.042 * sin(a + 0.7) + 0.018 * sin(3 * a),
      r * sin(a) * 0.99
    ];
  }

  rings(red, collarProfile.length, 88, collarPoint, body);

  function collarSeam(row, mat, radius) {
    const points = [];
    for (let i = 0; i <= 88; i++) {
      const a = TAU * i / 88;
      const p = collarPoint(row, a);
      points.push([p[0] * 1.004, p[1], p[2] * 1.004]);
    }
    tube(mat, points, radius, 8, body);
  }

  collarSeam(3, redDark, 0.012);
  collarSeam(5, redLight, 0.012);
  collarSeam(7, redDark, 0.009);
  collarSeam(8, redLight, 0.011);

  // Scarf tails follow the curved surface of the chest.
  function scarfTail(shorter) {
    const length = shorter ? 0.79 : 1.17;

    function center(t) {
      const x = shorter
        ? -0.395 - 0.29 * t - 0.07 * sin(PI * t)
        : -0.30 - 0.065 * sin(PI * t) + 0.065 * t;
      const y = 2.725 - length * t;

      const mid = 0.805 * sqrt(max(
        0,
        1 - ((y - 2.135) / 0.845) ** 2 - ((x - 0.012) / 0.835) ** 2
      ));
      const low = 1.035 * sqrt(max(
        0,
        1 - ((y - 0.9) / 1.015) ** 2 - (x / 1.075) ** 2
      ));

      const z = -max(mid, low, 0.56 - 0.18 * t)
        - (shorter ? 0.066 : 0.105)
        - 0.025 * sin(PI * t)
        - 0.045 * t ** 5;

      return [x, y, z];
    }

    function point(t, a, extra = 0) {
      const [x, y, z] = center(t);
      const width = (shorter ? 0.133 : 0.158) * (1 - 0.08 * t);
      const dx = (width + extra) * cos(a);
      const dz = (0.05 + extra) * sin(a);

      return [
        x + dx,
        y + dx * (shorter ? 0.25 : -0.075),
        z + dz + dx * (shorter ? -0.48 : -0.23)
      ];
    }

    rings(
      shorter ? redDark : red,
      33, 20,
      (j, a) => point(1 - j / 32, a),
      body
    );

    for (const [start, end, mat] of [
      [0.755, 0.792, cream],
      [0.818, 0.846, redLight],
      [0.867, 0.908, cream],
      [0.955, 0.998, redDark]
    ]) {
      rings(
        mat, 4, 20,
        (j, a) => point(end - (end - start) * j / 3, a, 0.003),
        body
      );
    }

    const bottom = center(1);
    ball(
      redDark, ...bottom,
      shorter ? 0.124 : 0.146, 0.035, 0.054, 18, body
    );

    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * (shorter ? 0.034 : 0.041);
      const [x, y, z] = bottom;
      const drop = 0.085 + 0.035 * (0.5 + 0.5 * sin(i * 3.5));

      tube(
        i % 3 === 0 ? redLight : red,
        [
          [x + dx, y - 0.005, z - dx * 0.25],
          [x + dx * 1.05, y - drop * 0.55, z - 0.015 - dx * 0.25],
          [x + dx * 1.12 + 0.012 * sin(i), y - drop, z - 0.028 - dx * 0.25]
        ],
        0.012, 7, body
      );
    }
  }

  scarfTail(true);
  scarfTail(false);

  const knot = ball(
    redLight, -0.39, 2.703, -0.634,
    0.227, 0.19, 0.145, 32, body
  );
  knot.rotation.z = -0.28;

  tube(
    red,
    [
      [-0.54, 2.765, -0.708],
      [-0.46, 2.712, -0.766],
      [-0.345, 2.678, -0.776],
      [-0.247, 2.665, -0.727]
    ],
    0.018, 9, body
  );

  // Face
  function faceZ(x, y) {
    return -0.012 - 0.665 * sqrt(max(
      0.001,
      1 - ((x + 0.012) / 0.687) ** 2 - ((y - 3.305) / 0.684) ** 2
    ));
  }

  for (const s of [-1, 1]) {
    const x = -0.012 + s * 0.252;
    const y = 3.431 + s * 0.008;
    const z = faceZ(x, y);

    const eye = ball(
      coal, x, y, z - 0.022,
      0.091, 0.108, 0.067, 24, body
    );
    eye.rotation.z = s * 0.075;
    eye.rotation.y = -s * 0.31;

    ball(
      glint, x - 0.023, y + 0.034, z - 0.083,
      0.022, 0.025, 0.012, 12, body
    );
    ball(
      coalEdge, x + 0.024, y - 0.035, z - 0.078,
      0.013, 0.014, 0.008, 10, body
    );

    const cheekX = s * 0.425 - 0.012;
    const cheekY = 3.218;
    const cheek = ball(
      blush, cheekX, cheekY, faceZ(cheekX, cheekY) - 0.006,
      0.102, 0.053, 0.022, 20, body
    );
    cheek.rotation.y = -s * 0.67;
    cheek.rotation.z = s * 0.1;
  }

  for (let i = -4; i <= 4; i++) {
    const t = i / 4;
    const x = -0.012 + 0.345 * t;
    const y = 3.013 + 0.155 * t * t;
    const r = 0.037 + 0.007 * (0.5 + 0.5 * cos(i * 3.9));

    const stone = ball(
      i % 2 ? coalEdge : coal,
      x, y, faceZ(x, y) - 0.018,
      r * 1.09, r, r * 0.81, 13, body
    );
    stone.rotation.z = 0.4 * sin(i * 2.7);
    stone.rotation.y = -0.5 * t;
  }

  // Slightly crooked, ridged carrot
  const nose = node("carrot", -0.008, 3.283, -0.625, body);
  nose.rotation.x = -PI / 2 + 0.065;
  nose.rotation.y = 0.225;

  const carrotProfile = [
    [0.0, 0.114],
    [0.035, 0.14],
    [0.075, 0.142],
    [0.125, 0.128],
    [0.18, 0.112],
    [0.245, 0.098],
    [0.31, 0.079],
    [0.38, 0.061],
    [0.445, 0.045],
    [0.505, 0.025],
    [0.545, 0.003]
  ];

  rings(carrot, carrotProfile.length, 32, (j, a) => {
    const [y, radius] = carrotProfile[j];
    const r = radius * (1 + 0.044 * sin(7 * a + y * 8));
    return [
      r * cos(a) + 0.038 * y * y,
      y,
      r * sin(a) + 0.047 * y * y
    ];
  }, nose);

  for (const [y, r, start, end] of [
    [0.112, 0.133, 0.2, 2.7],
    [0.195, 0.11, 2.2, 5.1],
    [0.265, 0.094, -0.55, 1.54],
    [0.355, 0.068, 1.1, 3.3],
    [0.434, 0.048, 3.4, 5.9]
  ]) {
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const a = start + (end - start) * i / 12;
      points.push([
        r * cos(a) + 0.038 * y * y,
        y + 0.005 * sin(2 * a),
        r * sin(a) + 0.047 * y * y
      ]);
    }
    tube(carrotDark, points, 0.0045, 6, nose);
  }

  ball(carrotTip, 0.011, 0.536, 0.014, 0.014, 0.019, 0.014, 12, nose);

  // Tilted silk top hat
  const hat = node("silk-hat", -0.012, 3.865, -0.005, body);
  hat.rotation.z = -0.105;
  hat.rotation.x = -0.028;

  cylinder(hatBlack, 0, 0, 0, 0.105, 0.862, 0.866, 72, hat);
  torus(hatEdge, 0, 0.004, 0, 0.851, 0.045, hat);
  cylinder(hatEdge, 0, 0.061, 0, 0.038, 0.65, 0.615, 64, hat);

  const hatProfile = [
    [0.0, 0.05],
    [0.586, 0.05],
    [0.602, 0.08],
    [0.593, 0.19],
    [0.569, 0.39],
    [0.565, 0.59],
    [0.581, 0.775],
    [0.601, 0.85],
    [0.594, 0.882],
    [0.55, 0.897],
    [0.0, 0.897]
  ];

  rings(hatBlack, hatProfile.length, 72, (j, a) => {
    const [r, y] = hatProfile[j];
    return [r * cos(a), y, r * sin(a)];
  }, hat);

  torus(hatEdge, 0, 0.864, 0, 0.582, 0.038, hat);
  cylinder(velvet, 0, 0.197, 0, 0.196, 0.609, 0.591, 72, hat);
  torus(redDark, 0, 0.107, 0, 0.606, 0.017, hat);
  torus(brass, 0, 0.289, 0, 0.59, 0.013, hat);

  // Snow on the crown and brim
  ball(freshSnow, -0.055, 0.904, 0.015, 0.535, 0.046, 0.514, 40, hat);

  for (let i = 0; i < 8; i++) {
    const a = 0.35 + i * 0.38;
    ball(
      freshSnow,
      0.503 * cos(a), 0.901, 0.503 * sin(a),
      range(0.065, 0.118), range(0.032, 0.057),
      range(0.064, 0.111), 16, hat
    );
  }

  for (let i = 0; i < 6; i++) {
    const a = 3.18 + i * 0.17;
    ball(
      freshSnow,
      0.734 * cos(a), 0.063, 0.734 * sin(a),
      0.105, 0.035 + 0.009 * sin(i), 0.095, 16, hat
    );
  }

  // Holly leaves and berries tucked into the hatband.
  const decoration = node("holly", -0.405, 0.22, -0.447, hat);
  decoration.rotation.y = 0.68;

  function leaf(x, y, angle, length) {
    const root = node("leaf", x, y, -0.022, decoration);
    root.rotation.z = angle;

    const profile = [
      [0, 0.012], [0.13, 0.052], [0.27, 0.075],
      [0.35, 0.051], [0.48, 0.092], [0.59, 0.057],
      [0.73, 0.072], [0.80, 0.038], [1, 0.002]
    ];

    rings(holly, profile.length, 12, (j, a) => {
      const [t, w] = profile[j];
      return [
        w * cos(a),
        length * t,
        0.022 * sin(a) - 0.047 * sin(PI * t)
      ];
    }, root);

    tube(
      firLight,
      [
        [0, 0, -0.014],
        [0, length * 0.48, -0.068],
        [0, length * 0.92, -0.027]
      ],
      0.006, 6, root
    );
  }

  leaf(-0.012, 0.012, 0.98, 0.31);
  leaf(0.012, 0.015, -0.36, 0.35);
  leaf(-0.025, 0, 1.87, 0.265);

  for (const [x, y, z] of [
    [-0.056, 0.025, -0.093],
    [0.048, 0.041, -0.105],
    [0.002, -0.043, -0.122]
  ]) {
    ball(berry, x, y, z, 0.062, 0.062, 0.062, 20, decoration);
    ball(
      glint, x - 0.016, y + 0.021, z - 0.054,
      0.011, 0.011, 0.006, 9, decoration
    );
  }

  // Main fir tree with individually sculpted, drooping boughs.
  const tree = node("snow-covered-fir", -1.94, 0, 1.03);

  cylinder(barkDark, 0, 0.48, 0, 0.96, 0.172, 0.118, 18, tree);

  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7;
    segment(
      bark,
      [0.125 * cos(a), 0.295, 0.125 * sin(a)],
      [0.36 * cos(a), 0.045, 0.36 * sin(a)],
      0.058, 0.024, 9, tree
    );
  }

  function firTier(y, radius, height, lobes, phase, index) {
    function wave(a) {
      return (
        0.57 * cos(lobes * a + phase) +
        0.26 * cos((lobes + 3) * a - phase * 0.65) +
        0.17 * sin(3 * a + phase)
      );
    }

    const greenProfile = [
      [0.025, 0.095],
      [0.45, 0.08],
      [0.81, 0.025],
      [0.982, 0.005],
      [1.0, 0.045],
      [0.92, 0.15],
      [0.76, 0.285],
      [0.55, 0.46],
      [0.34, 0.66],
      [0.15, 0.86],
      [0.018, 1.0]
    ];

    rings(index % 2 ? fir : firDark, greenProfile.length, 96, (j, a) => {
      const [u, v] = greenProfile[j];
      const w = wave(a);
      const r = radius * u * (1 + 0.115 * w);
      return [
        r * cos(a),
        y + height * v - radius * 0.105 * w * u * u,
        r * sin(a)
      ];
    }, tree);

    const capProfile = [
      [0.035, 0.15],
      [0.61, 0.135],
      [0.854, 0.105],
      [0.934, 0.105],
      [0.958, 0.14],
      [0.925, 0.194],
      [0.835, 0.257],
      [0.72, 0.35],
      [0.55, 0.51],
      [0.375, 0.68],
      [0.213, 0.845],
      [0.113, 0.955],
      [0.045, 1.025],
      [0.002, 1.042]
    ];

    rings(index === 4 ? freshSnow : snow, capProfile.length, 96, (j, a) => {
      const [u, v] = capProfile[j];
      const w = wave(a);
      const drift = 0.028 * sin(5 * a + phase) + 0.017 * sin(11 * a);
      const r = radius * u * (1 + 0.105 * w + drift);

      return [
        r * cos(a) - 0.025 * v,
        y + height * v - radius * (0.093 * w + drift) * u * u,
        r * sin(a)
      ];
    }, tree);

    for (let i = 0; i < lobes; i++) {
      const a = (TAU * i - phase) / lobes;
      const w = wave(a);
      const r = radius * (0.912 + 0.068 * w);
      const size = radius * range(0.075, 0.12);

      const tuft = ball(
        index % 2 ? snow : freshSnow,
        r * cos(a),
        y + height * 0.145 - radius * 0.092 * w,
        r * sin(a),
        size * 1.2, size * 0.57, size * 0.84, 16, tree
      );
      tuft.rotation.y = -a + PI / 2;
    }
  }

  firTier(0.47, 1.075, 1.57, 11, 0.35, 0);
  firTier(1.115, 0.925, 1.445, 10, 1.72, 1);
  firTier(1.72, 0.765, 1.34, 9, 0.57, 2);
  firTier(2.275, 0.588, 1.19, 8, 2.17, 3);
  firTier(2.805, 0.426, 1.135, 7, 0.94, 4);

  ball(freshSnow, -0.029, 3.976, 0, 0.052, 0.082, 0.054, 18, tree);

  for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10;
    const r = range(0.43, 0.81);
    const w = range(0.23, 0.43);

    ball(
      i % 2 ? groundSnow : snow,
      r * cos(a), 0.055, r * sin(a),
      w, range(0.105, 0.19), w * 0.87, 18, tree
    );
  }

  // Lantern light reflected in the snow
  const lampX = 1.91;
  const lampZ = -0.81;

  for (let i = 0; i < 12; i++) {
    const t = (i + 1) / 12;
    const radius = 0.95 - 0.7 * t;
    const color = mix(groundColor, [1, 0.655, 0.255], t * t * 0.83);
    const glow = material(
      color,
      [0.085, 0.065, 0.035],
      28,
      [
        0.04 + 0.205 * t * t,
        0.055 + 0.097 * t * t,
        0.08 - 0.043 * t * t
      ]
    );

    ball(
      glow,
      lampX + 0.02, 0.008 + i * 0.00065, lampZ - 0.035,
      radius, 0.0017, radius * 0.89, 48
    );
  }

  const lamp = node("lantern", lampX, 0.017, lampZ);
  lamp.rotation.y = -0.19;

  // Cast-metal base and warm glass chamber
  cylinder(iron, 0, 0.055, 0, 0.105, 0.275, 0.259, 8, lamp);
  cylinder(brass, 0, 0.117, 0, 0.035, 0.251, 0.235, 8, lamp);
  cylinder(iron, 0, 0.158, 0, 0.052, 0.23, 0.213, 8, lamp);
  cylinder(brassLight, 0, 0.191, 0, 0.022, 0.214, 0.214, 8, lamp);

  cylinder(lampGlass, 0, 0.407, 0, 0.418, 0.184, 0.166, 8, lamp);
  cylinder(lampCore, 0, 0.253, 0, 0.065, 0.19, 0.183, 8, lamp);

  for (let i = 0; i < 8; i++) {
    const a = TAU * i / 8;
    const b = a + TAU / 8;

    const lower = [0.208 * cos(a), 0.18, 0.208 * sin(a)];
    const upper = [0.19 * cos(a), 0.631, 0.19 * sin(a)];

    segment(iron, lower, upper, 0.017, 0.014, 10, lamp);
    ball(
      brassLight,
      0.21 * cos(a), 0.199, 0.21 * sin(a),
      0.021, 0.021, 0.021, 10, lamp
    );

    if (i % 2 === 0) {
      segment(
        brass,
        [0.201 * cos(a), 0.202, 0.201 * sin(a)],
        [0.186 * cos(b), 0.601, 0.186 * sin(b)],
        0.0065, 0.0065, 7, lamp
      );
    }
  }

  cylinder(brassLight, 0, 0.621, 0, 0.03, 0.213, 0.213, 8, lamp);
  cylinder(iron, 0, 0.658, 0, 0.054, 0.245, 0.252, 8, lamp);
  cylinder(brass, 0, 0.699, 0, 0.035, 0.263, 0.239, 8, lamp);
  cylinder(iron, 0, 0.775, 0, 0.135, 0.238, 0.106, 8, lamp);

  cylinder(brass, 0, 0.862, 0, 0.058, 0.103, 0.101, 16, lamp);
  cylinder(iron, 0, 0.911, 0, 0.05, 0.121, 0.092, 16, lamp);
  ball(brassLight, 0, 0.95, 0, 0.054, 0.049, 0.054, 16, lamp);

  for (let i = 0; i < 8; i++) {
    const a = TAU * i / 8;
    const vent = box(
      iron,
      0.102 * cos(a), 0.856, 0.102 * sin(a),
      0.022, 0.032, 0.012, lamp
    );
    vent.rotation.y = PI / 2 - a;
  }

  for (const s of [-1, 1]) {
    const pin = cylinder(
      brassLight, s * 0.237, 0.654, 0,
      0.065, 0.034, 0.034, 14, lamp
    );
    pin.rotation.z = PI / 2;
  }

  const handle = [
    [-0.262, 0.65, 0],
    [-0.287, 0.77, 0],
    [-0.283, 0.91, 0]
  ];

  for (let i = 0; i <= 24; i++) {
    const a = PI - PI * i / 24;
    handle.push([0.283 * cos(a), 0.91 + 0.29 * sin(a), 0]);
  }

  handle.push([0.287, 0.77, 0], [0.262, 0.65, 0]);
  tube(iron, handle, 0.017, 10, lamp);

  const grip = [];
  for (let i = 0; i <= 12; i++) {
    const a = PI * (0.35 + 0.3 * i / 12);
    grip.push([0.283 * cos(a), 0.91 + 0.29 * sin(a), 0]);
  }
  tube(brass, grip, 0.023, 10, lamp);

  for (let i = 0; i < 5; i++) {
    const a = 0.25 + 0.47 * i;
    ball(
      freshSnow,
      0.17 * cos(a), 0.765, 0.17 * sin(a),
      0.073, 0.035, 0.063, 14, lamp
    );
  }

  // Small snow clumps and scattered crystals in the foreground.
  const powderClusters = [
    [-1.45, -0.58, 0.27],
    [-1.23, -0.89, 0.13],
    [-2.18, -0.18, 0.19],
    [1.43, 0.31, 0.235],
    [2.34, 0.13, 0.235],
    [2.48, -0.66, 0.135],
    [0.92, -1.39, 0.135],
    [-0.54, -1.45, 0.105],
    [-2.72, 0.59, 0.21]
  ];

  for (const [x, z, size] of powderClusters) {
    for (let i = 0; i < 4; i++) {
      const r = size * range(0.36, 0.95);
      ball(
        i === 0 ? freshSnow : snow,
        x + range(-size, size), 0.018, z + range(-size * 0.65, size * 0.65),
        r, r * range(0.36, 0.58), r * 0.85, 15
      );
    }
  }

  // Batched octahedral snowflakes, all made from geometry.
  const flakeBright = material(
    [0.88, 0.95, 1.0],
    [0.15, 0.18, 0.21],
    40,
    [0.29, 0.35, 0.42]
  );
  const flakeSoft = material(
    [0.62, 0.775, 0.91],
    [0.05, 0.07, 0.09],
    24,
    [0.14, 0.21, 0.31]
  );

  function crystalBatch(mat, count, generate) {
    const positions = [];
    const indices = [];

    for (let i = 0; i < count; i++) {
      const [x, y, z, r] = generate(i);
      const base = positions.length / 3;

      positions.push(
        x + r, y, z,
        x, y, z + r,
        x - r, y, z,
        x, y, z - r,
        x, y + r * 1.2, z,
        x, y - r * 1.2, z
      );

      for (let j = 0; j < 4; j++) {
        const a = base + j;
        const b = base + (j + 1) % 4;
        indices.push(a, b, base + 4, b, a, base + 5);
      }
    }

    geometry(mat, positions, indices);
  }

  crystalBatch(flakeSoft, 400, () => {
    const a = range(0, TAU);
    const r = range(5.5, 23);
    return [
      r * cos(a),
      range(0.3, 13),
      r * sin(a),
      range(0.012, 0.041)
    ];
  });

  crystalBatch(flakeBright, 110, () => {
    const a = range(0, TAU);
    const r = range(3.35, 9.5);
    let x = r * cos(a);
    const y = range(0.4, 7.8);
    let z = r * sin(a);

    if (z < -1.4 && Math.abs(x) < 2.35 && y < 5.1) {
      z = Math.abs(z) + 1.5;
      x += 0.5;
    }

    return [x, y, z, range(0.009, 0.024)];
  });

  crystalBatch(flakeBright, 145, () => {
    const a = range(0, TAU);
    const r = range(1.35, 6.8);
    return [
      r * cos(a),
      0.012,
      r * sin(a),
      range(0.006, 0.019)
    ];
  });

  await registerScene(scene);
  await startEngine(engine);

  window.addEventListener("resize", () => {
    resizeEngine(engine);
    fitCamera();
  });
}

main().catch(console.error);
