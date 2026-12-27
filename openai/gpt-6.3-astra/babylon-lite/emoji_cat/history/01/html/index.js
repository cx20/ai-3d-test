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
  createTube,
  createMeshFromData,
  addToScene,
  registerScene,
  startEngine,
  resizeEngine,
} from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.display = "block";
  canvas.style.width = "100vw";
  canvas.style.height = "100dvh";
  canvas.style.touchAction = "none";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";

  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);

  scene.clearColor = { r: 0.53, g: 0.79, b: 0.86, a: 1 };

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, abs, pow } = Math;

  // Camera
  const camera = createArcRotateCamera(
    -PI / 2,
    PI / 2 - 0.035,
    7.85,
    { x: 0, y: 0.075, z: 0 }
  );

  function fitCamera() {
    const aspect =
      Math.max(1, canvas.clientWidth) /
      Math.max(1, canvas.clientHeight);

    camera.fov = 2 * Math.atan(
      Math.tan(0.79 / 2) / Math.min(1, aspect)
    );
  }

  fitCamera();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);

  setCameraLimits(
    camera,
    {
      lowerRadiusLimit: 3.5,
      upperRadiusLimit: 18,
      lowerBetaLimit: 0.05,
      upperBetaLimit: PI - 0.05,
    },
    scene
  );

  // Soft studio lighting
  addToScene(
    scene,
    createHemisphericLight([0, 1, -0.25], 0.64)
  );

  addToScene(
    scene,
    createDirectionalLight([0.48, -0.86, 0.75], 0.83)
  );

  addToScene(
    scene,
    createDirectionalLight([-0.75, -0.42, -0.85], 0.48)
  );

  // Materials
  function material(diffuse, specular, power, emissive = [0, 0, 0]) {
    const mat = createStandardMaterial();
    mat.diffuseColor = diffuse;
    mat.specularColor = specular;
    mat.specularPower = power;
    mat.emissiveColor = emissive;
    return mat;
  }

  const fur = material(
    [1.0, 0.735, 0.105],
    [0.19, 0.135, 0.055],
    38,
    [0.055, 0.028, 0.002]
  );

  const earFur = material(
    [1.0, 0.685, 0.075],
    [0.17, 0.115, 0.045],
    36,
    [0.05, 0.022, 0.001]
  );

  const innerEar = material(
    [1.0, 0.355, 0.405],
    [0.15, 0.075, 0.075],
    32,
    [0.055, 0.009, 0.013]
  );

  const innerEarEdge = material(
    [0.865, 0.215, 0.235],
    [0.09, 0.035, 0.035],
    28
  );

  const orange = material(
    [0.965, 0.335, 0.035],
    [0.13, 0.065, 0.018],
    36,
    [0.035, 0.006, 0.001]
  );

  const muzzle = material(
    [1.0, 0.855, 0.405],
    [0.13, 0.105, 0.055],
    32,
    [0.055, 0.042, 0.012]
  );

  const blush = material(
    [1.0, 0.485, 0.235],
    [0.105, 0.045, 0.025],
    35,
    [0.045, 0.012, 0.003]
  );

  const eye = material(
    [0.024, 0.015, 0.022],
    [0.36, 0.34, 0.36],
    110,
    [0.003, 0.002, 0.003]
  );

  const eyeRim = material(
    [0.205, 0.085, 0.025],
    [0.09, 0.045, 0.02],
    42
  );

  const sparkle = material(
    [1, 1, 1],
    [0.2, 0.2, 0.2],
    64,
    [0.85, 0.89, 0.95]
  );

  const nosePink = material(
    [1.0, 0.285, 0.385],
    [0.38, 0.19, 0.22],
    65,
    [0.055, 0.008, 0.015]
  );

  const noseShadow = material(
    [0.67, 0.155, 0.19],
    [0.12, 0.055, 0.05],
    36
  );

  const ink = material(
    [0.105, 0.046, 0.029],
    [0.095, 0.055, 0.035],
    42,
    [0.006, 0.002, 0.001]
  );

  const whiskerMat = material(
    [0.19, 0.085, 0.042],
    [0.12, 0.075, 0.045],
    44
  );

  // Geometry helpers
  function add(mesh, mat) {
    mesh.material = mat;
    addToScene(scene, mesh);
    return mesh;
  }

  function ellipsoid(x, y, z, rx, ry, rz, mat, segments = 48) {
    const mesh = createSphere(engine, {
      diameter: 2,
      segments,
    });

    mesh.position.x = x;
    mesh.position.y = y;
    mesh.position.z = z;
    mesh.scaling.x = rx;
    mesh.scaling.y = ry;
    mesh.scaling.z = rz;

    return add(mesh, mat);
  }

  function point(x, y, z) {
    return { x, y, z };
  }

  function cubic(a, b, c, d, t) {
    const s = 1 - t;
    return (
      s * s * s * a +
      3 * s * s * t * b +
      3 * s * t * t * c +
      t * t * t * d
    );
  }

  function tube(path, radius, mat, roundEnds = true) {
    const mesh = createTube(engine, {
      path,
      radius,
      tessellation: 20,
      cap: 3,
    });

    add(mesh, mat);

    if (roundEnds) {
      for (const p of [path[0], path[path.length - 1]]) {
        ellipsoid(p.x, p.y, p.z, radius, radius, radius, mat, 20);
      }
    }

    return mesh;
  }

  // Smooth indexed surfaces with explicit outward normals.
  function surface(name, rows, columns, sample, mat, reverse = false) {
    const positions = [];
    const normals = [];
    const indices = [];

    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < columns; i++) {
        const p = sample(i / columns, j / rows);
        positions.push(p.x, p.y, p.z);
        normals.push(0, 0, 0);
      }
    }

    function triangle(a, b, c) {
      if (reverse) {
        const temp = b;
        b = c;
        c = temp;
      }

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

      // Babylon's left-handed triangle winding.
      const nx = vz * uy - vy * uz;
      const ny = vx * uz - vz * ux;
      const nz = vy * ux - vx * uy;

      for (const index of [ia, ib, ic]) {
        normals[index] += nx;
        normals[index + 1] += ny;
        normals[index + 2] += nz;
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const next = (i + 1) % columns;
        const a = j * columns + i;
        const b = j * columns + next;
        const c = a + columns;
        const d = b + columns;

        triangle(a, b, c);
        triangle(b, d, c);
      }
    }

    // Merge coincident pole normals.
    for (const row of [0, rows]) {
      const base = row * columns * 3;
      let collapsed = true;
      let nx = 0;
      let ny = 0;
      let nz = 0;

      for (let i = 0; i < columns; i++) {
        const k = base + i * 3;

        if (
          abs(positions[k] - positions[base]) +
          abs(positions[k + 1] - positions[base + 1]) +
          abs(positions[k + 2] - positions[base + 2]) >
          0.00001
        ) {
          collapsed = false;
          break;
        }

        nx += normals[k];
        ny += normals[k + 1];
        nz += normals[k + 2];
      }

      if (collapsed) {
        for (let i = 0; i < columns; i++) {
          const k = base + i * 3;
          normals[k] = nx;
          normals[k + 1] = ny;
          normals[k + 2] = nz;
        }
      }
    }

    for (let i = 0; i < normals.length; i += 3) {
      const length =
        Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;

      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }

    return add(
      createMeshFromData(
        engine,
        name,
        new Float32Array(positions),
        new Float32Array(normals),
        new Uint32Array(indices)
      ),
      mat
    );
  }

  // Rounded triangular outline with quadratic corner fillets.
  function roundedTriangle(vertices, rounding, u) {
    const k = u * 3;
    const i = Math.floor(k) % 3;
    const t = k - Math.floor(k);

    const previous = vertices[(i + 2) % 3];
    const current = vertices[i];
    const next = vertices[(i + 1) % 3];

    function mix(a, b, f) {
      return {
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
      };
    }

    const start = mix(current, previous, rounding);
    const end = mix(current, next, rounding);
    const nextStart = mix(next, current, rounding);

    if (t < 0.45) {
      const f = t / 0.45;
      const a = mix(start, current, f);
      const b = mix(current, end, f);
      return mix(a, b, f);
    }

    return mix(end, nextStart, (t - 0.45) / 0.55);
  }

  // Puffy triangular ears with a recessed pink center.
  function makeEar(side) {
    const vertices = [
      { x: 0.38, y: 0.72 },
      { x: 2.025, y: 0.20 },
      { x: 1.855, y: 2.35 },
    ];

    const cx = 1.425;
    const cy = 1.155;

    function earPoint(u, scale, depth) {
      const outline = roundedTriangle(vertices, 0.155, u);

      const x = cx + (outline.x - cx) * scale;
      const y = cy + (outline.y - cy) * scale;

      return point(
        side * x,
        y,
        depth + 0.12 * (y - cy) + 0.055 * (x - cx)
      );
    }

    const profile = [
      [0.0, 0.455],
      [0.20, 0.445],
      [0.42, 0.415],
      [0.64, 0.355],
      [0.81, 0.265],
      [0.92, 0.145],
      [0.985, -0.005],
      [1.0, -0.145],
      [0.975, -0.305],
      [0.92, -0.435],
      [0.845, -0.525],
      [0.765, -0.575],
      [0.70, -0.588],
      [0.655, -0.575],
      [0.625, -0.55],
    ];

    surface(
      `ear-${side}`,
      profile.length - 1,
      96,
      (u, v) => {
        const [scale, depth] =
          profile[Math.round(v * (profile.length - 1))];

        return earPoint(u, scale, depth);
      },
      earFur,
      side < 0
    );

    surface(
      `ear-rim-${side}`,
      6,
      96,
      (u, v) => {
        const scale = 0.625 - 0.055 * v;
        const depth = -0.55 + 0.074 * sin(v * PI / 2);
        return earPoint(u, scale, depth);
      },
      innerEarEdge,
      side < 0
    );

    surface(
      `inner-ear-${side}`,
      18,
      96,
      (u, v) => {
        const scale = 0.57 * (1 - v);
        const depth = -0.476 + 0.075 * sin(v * PI / 2);
        return earPoint(u, scale, depth);
      },
      innerEar,
      side < 0
    );
  }

  makeEar(-1);
  makeEar(1);

  // Main head: a soft, slightly cheek-heavy rounded volume.
  const headX = 2.06;
  const headY = 1.765;
  const headZ = 1.535;
  const headCenterY = -0.145;

  function widthFactor(h) {
    return 1 - 0.065 * h - 0.035 * h * h;
  }

  surface(
    "golden-head",
    80,
    144,
    (u, v) => {
      const longitude = TAU * u;
      const latitude = PI * (v - 0.5);
      const h = sin(latitude);
      const r = cos(latitude);

      return point(
        headX * r * cos(longitude) * widthFactor(h),
        headCenterY + headY * h,
        headZ * r * sin(longitude)
      );
    },
    fur
  );

  function faceZ(x, y) {
    const h = (y - headCenterY) / headY;
    const w = headX * widthFactor(h);

    return -headZ * sqrt(
      Math.max(0, 1 - h * h - (x * x) / (w * w))
    );
  }

  // Raised forehead stripes that wrap over the crown.
  function makeStripe(index) {
    const center = index === 0;
    const start = center ? 0.565 : 0.68;
    const end = center ? 2.065 : 1.91;
    const halfWidth = center ? 0.175 : 0.15;

    surface(
      `forehead-stripe-${index}`,
      52,
      32,
      (u, v) => {
        const angle = TAU * u;
        const t = (1 - cos(PI * v)) * 0.5;

        const theta = start + (end - start) * t;
        const taper = pow(Math.max(0, sin(PI * t)), 0.38);
        const centerX = index * (0.565 + 0.20 * sin(theta));

        const x =
          centerX +
          halfWidth * taper * (0.82 + 0.32 * t) * cos(angle);

        let h = sin(theta);

        for (let i = 0; i < 5; i++) {
          const w = headX * widthFactor(h);
          h = sin(theta) * sqrt(Math.max(0, 1 - x * x / (w * w)));
        }

        const w = headX * widthFactor(h);
        const r = sqrt(Math.max(0, 1 - x * x / (w * w)));

        const lift =
          taper * (0.011 + 0.034 * sin(angle)) - 0.003;

        return point(
          x,
          headCenterY + (headY * r + lift) * sin(theta),
          -(headZ * r + lift) * cos(theta)
        );
      },
      orange,
      true
    );
  }

  makeStripe(-1);
  makeStripe(0);
  makeStripe(1);

  // Thin, curved oval pads following the head surface.
  function facePad(name, cx, cy, rx, ry, height, mat, tilt = 0) {
    surface(
      name,
      24,
      64,
      (u, v) => {
        const a = TAU * u;
        const latitude = PI * (v - 0.5);
        const r = cos(latitude);

        const dx = rx * r * cos(a);
        const dy = ry * r * sin(a);

        const x = cx + dx * cos(tilt) - dy * sin(tilt);
        const y = cy + dx * sin(tilt) + dy * cos(tilt);
        const z = faceZ(x, y) - height * sin(latitude) + 0.008;

        return point(x, y, z);
      },
      mat,
      true
    );
  }

  for (const side of [-1, 1]) {
    facePad(
      `cheek-${side}`,
      side * 1.265,
      -0.405,
      0.315,
      0.155,
      0.035,
      blush,
      side * 0.095
    );

    facePad(
      `muzzle-${side}`,
      side * 0.325,
      -0.555,
      0.545,
      0.365,
      0.085,
      muzzle,
      side * 0.08
    );
  }

  // Glossy eyes with two sculpted catchlights each.
  function makeEye(side) {
    const x = side * 0.815;
    const y = 0.115;
    const z = faceZ(x, y) - 0.035;
    const yaw = -side * 0.285;

    const rim = ellipsoid(
      x,
      y - 0.012,
      z + 0.018,
      0.311,
      0.407,
      0.147,
      eyeRim
    );

    rim.rotation.y = yaw;

    const eyeball = ellipsoid(
      x,
      y,
      z - 0.022,
      0.295,
      0.39,
      0.18,
      eye,
      64
    );

    eyeball.rotation.y = yaw;

    function reflection(dx, dy, radius) {
      const dz = -0.18 * sqrt(
        Math.max(0, 1 - (dx / 0.295) ** 2 - (dy / 0.39) ** 2)
      );

      const px = x + dx * cos(yaw) + dz * sin(yaw);
      const pz = z - 0.022 - dx * sin(yaw) + dz * cos(yaw);

      const glint = ellipsoid(
        px,
        y + dy,
        pz - 0.008,
        radius,
        radius * 1.08,
        radius * 0.40,
        sparkle,
        32
      );

      glint.rotation.y = yaw;
    }

    reflection(-0.082, 0.137, 0.075);
    reflection(0.078, -0.092, 0.032);
  }

  makeEye(-1);
  makeEye(1);

  // Rounded triangular candy-pink nose.
  function makeNose(name, scale, offsetY, offsetZ, mat) {
    const vertices = [
      { x: -0.255, y: 0.105 },
      { x: 0.0, y: -0.19 },
      { x: 0.255, y: 0.105 },
    ];

    surface(
      name,
      32,
      72,
      (u, v) => {
        const outline = roundedTriangle(vertices, 0.265, u);
        const latitude = PI * (v - 0.5);
        const r = cos(latitude);

        return point(
          outline.x * scale * r,
          -0.315 + offsetY + outline.y * scale * r,
          -1.625 + offsetZ - 0.132 * sin(latitude)
        );
      },
      mat
    );
  }

  makeNose("nose-base", 1.065, -0.018, 0.027, noseShadow);
  makeNose("nose", 1, 0, 0, nosePink);

  ellipsoid(
    -0.062,
    -0.274,
    -1.748,
    0.041,
    0.019,
    0.013,
    sparkle,
    24
  );

  // A gently curved, symmetrical cat smile.
  function mouthZ(x, y) {
    const dx = (abs(x) - 0.325) / 0.545;
    const dy = (y + 0.555) / 0.365;
    const bulge = 0.085 * sqrt(Math.max(0, 1 - dx * dx - dy * dy));

    return faceZ(x, y) - bulge - 0.028;
  }

  const philtrum = [];

  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = -0.405 - 0.15 * t;

    philtrum.push(
      point(0, y, mouthZ(0, y) - 0.04 * (1 - t))
    );
  }

  tube(philtrum, 0.033, ink);

  for (const side of [-1, 1]) {
    const path = [];

    for (let i = 0; i <= 36; i++) {
      const t = i / 36;

      const x = side * cubic(0, 0.105, 0.395, 0.545, t);
      const y = cubic(-0.555, -0.825, -0.835, -0.565, t);

      path.push(point(x, y, mouthZ(x, y)));
    }

    tube(path, 0.039, ink);
  }

  // Three softly swept, tapered whiskers on each cheek.
  function makeWhisker(side, row) {
    const rootX = 1.185 + (row === 0 ? 0.065 : 0);
    const rootY = -0.505 + row * 0.19;
    const rootZ = faceZ(rootX, rootY) - 0.035;

    const endX = row === 0 ? 2.54 : 2.425;
    const endY = -0.505 + row * 0.535;
    const endZ = -0.935 + row * 0.045;

    function center(t) {
      return point(
        side * cubic(rootX, 1.58, 2.085, endX, t),
        cubic(
          rootY,
          rootY + row * 0.055 + 0.025,
          endY - row * 0.175 + 0.035,
          endY,
          t
        ),
        cubic(rootZ, rootZ - 0.095, -1.115, endZ, t)
      );
    }

    surface(
      `whisker-${side}-${row}`,
      44,
      16,
      (u, v) => {
        const a = TAU * u;
        const t = v;
        const p = center(t);

        const before = center(Math.max(0, t - 0.001));
        const after = center(Math.min(1, t + 0.001));

        let tx = after.x - before.x;
        let ty = after.y - before.y;
        let tz = after.z - before.z;

        const length = Math.hypot(tx, ty, tz);
        tx /= length;
        ty /= length;
        tz /= length;

        const horizontal = Math.hypot(tx, ty);
        const nx = -ty / horizontal;
        const ny = tx / horizontal;

        const bx = -tz * ny;
        const by = tz * nx;
        const bz = tx * ny - ty * nx;

        const radius = 0.036 * (1 - 0.49 * t);
        const ca = radius * cos(a);
        const sa = radius * sin(a);

        return point(
          p.x + nx * ca + bx * sa,
          p.y + ny * ca + by * sa,
          p.z + bz * sa
        );
      },
      whiskerMat,
      true
    );

    const start = center(0);
    const end = center(1);

    ellipsoid(
      start.x,
      start.y,
      start.z,
      0.036,
      0.036,
      0.036,
      whiskerMat,
      20
    );

    ellipsoid(
      end.x,
      end.y,
      end.z,
      0.0184,
      0.0184,
      0.0184,
      whiskerMat,
      20
    );
  }

  for (const side of [-1, 1]) {
    for (const row of [-1, 0, 1]) {
      makeWhisker(side, row);
    }
  }

  await registerScene(scene);
  await startEngine(engine);

  window.addEventListener("resize", () => {
    resizeEngine(engine);
    fitCamera();
  });
}

main().catch(console.error);
