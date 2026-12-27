(() => {
  "use strict";

  const canvas = document.getElementById("gpu");

  Object.assign(document.documentElement.style, {
    width: "100%",
    height: "100%",
    background: "#e7d9cb",
  });

  Object.assign(document.body.style, {
    margin: "0",
    width: "100%",
    height: "100%",
    overflow: "hidden",
  });

  Object.assign(canvas.style, {
    display: "block",
    width: "100%",
    height: "100%",
    touchAction: "none",
    cursor: "grab",
  });

  function showError(message) {
    canvas.style.display = "none";
    const panel = document.createElement("div");
    Object.assign(panel.style, {
      position: "fixed",
      inset: "0",
      display: "grid",
      placeItems: "center",
      padding: "32px",
      boxSizing: "border-box",
      textAlign: "center",
      whiteSpace: "pre-wrap",
      fontFamily: "sans-serif",
      fontSize: "16px",
      lineHeight: "1.8",
      color: "#563e32",
      background: "#eee4d9",
    });
    panel.textContent = message;
    document.body.appendChild(panel);
  }

  // ------------------------------------------------------------
  // Vector mathematics
  // ------------------------------------------------------------

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, abs, max, min, pow } = Math;

  const add = (a, b) => [
    a[0] + b[0], a[1] + b[1], a[2] + b[2],
  ];

  const sub = (a, b) => [
    a[0] - b[0], a[1] - b[1], a[2] - b[2],
  ];

  const mul = (a, s) => [
    a[0] * s, a[1] * s, a[2] * s,
  ];

  const dot = (a, b) =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];

  const length = a => Math.hypot(...a);

  const normalize = a => mul(a, 1 / (length(a) || 1));

  const mix = (a, b, t) => a + (b - a) * t;

  const mix3 = (a, b, t) => [
    mix(a[0], b[0], t),
    mix(a[1], b[1], t),
    mix(a[2], b[2], t),
  ];

  const clamp = (x, lo, hi) => max(lo, min(hi, x));

  function rotateY(p, angle) {
    return [
      p[0] * cos(angle) + p[2] * sin(angle),
      p[1],
      -p[0] * sin(angle) + p[2] * cos(angle),
    ];
  }

  function rotateX(p, angle) {
    return [
      p[0],
      p[1] * cos(angle) - p[2] * sin(angle),
      p[1] * sin(angle) + p[2] * cos(angle),
    ];
  }

  function rotateZ(p, angle) {
    return [
      p[0] * cos(angle) - p[1] * sin(angle),
      p[0] * sin(angle) + p[1] * cos(angle),
      p[2],
    ];
  }

  function hex(value) {
    return [
      ((value >> 16) & 255) / 255,
      ((value >> 8) & 255) / 255,
      (value & 255) / 255,
    ];
  }

  let seed = 123456789;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // ------------------------------------------------------------
  // Materials
  // ------------------------------------------------------------

  const MAT = {
    MATTE: 0,
    BODY: 1,
    HEAD: 2,
    HIND: 3,
    LEG: 4,
    TAIL: 5,
    EAR: 6,
    FUR: 7,
    EYE: 8,
    GOLD: 9,
    COLLAR: 10,
    YARN: 11,
    FLOOR: 12,
    NOSE: 13,
    DARK: 14,
    WHISKER: 15,
    THREAD: 16,
  };

  const ginger = hex(0xe99442);
  const caramel = hex(0xd77a31);
  const cream = hex(0xffedca);
  const white = hex(0xfff5df);
  const dark = hex(0x3a211d);
  const whiskerColor = hex(0xfff4d9);
  const red = hex(0xc62536);
  const gold = hex(0xffbf36);
  const yarnColor = hex(0x358e91);

  // Each vertex contains position, normal, local coordinates,
  // base color and material: 13 floats, 52 bytes.
  const vertices = [];
  const indices = [];

  function vertex(p, n, q, color, material) {
    const id = vertices.length / 13;
    vertices.push(
      p[0], p[1], p[2],
      n[0], n[1], n[2],
      q[0], q[1], q[2],
      color[0], color[1], color[2],
      material,
    );
    return id;
  }

  function triangle(a, b, c) {
    indices.push(a, b, c);
  }

  // ------------------------------------------------------------
  // Parametric surfaces
  // ------------------------------------------------------------

  function surface(nu, nv, evaluate, color, material, options = {}) {
    const {
      wrap = true,
      reverse = false,
      fur = 0,
      furLength = 0.035,
      furFilter = null,
      groom = null,
    } = options;

    const rows = [];

    for (let j = 0; j <= nv; j++) {
      const row = [];
      for (let i = 0; i <= nu; i++) {
        row.push(evaluate(i / nu, j / nv));
      }
      rows.push(row);
    }

    const ids = [];
    const normals = [];

    for (let j = 0; j <= nv; j++) {
      ids[j] = [];
      normals[j] = [];

      for (let i = 0; i <= nu; i++) {
        const left = wrap ? (i + nu - 1) % nu : max(0, i - 1);
        const right = wrap ? (i + 1) % nu : min(nu, i + 1);
        const bottom = max(0, j - 1);
        const top = min(nv, j + 1);

        let du = sub(rows[j][right].p, rows[j][left].p);
        const dv = sub(rows[top][i].p, rows[bottom][i].p);

        if (length(du) < 1e-7) {
          const k = j === 0 ? 1 : nv - 1;
          du = sub(rows[k][right].p, rows[k][left].p);
        }

        let normal = normalize(cross(du, dv));

        if (reverse) normal = mul(normal, -1);
        if (rows[j][i].n) normal = rows[j][i].n;

        normals[j][i] = normal;

        const item = rows[j][i];
        ids[j][i] = vertex(
          item.p,
          normal,
          item.q,
          item.color || color,
          material,
        );
      }
    }

    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = ids[j][i];
        const b = ids[j][i + 1];
        const c = ids[j + 1][i + 1];
        const d = ids[j + 1][i];

        if (reverse) {
          triangle(a, c, b);
          triangle(a, d, c);
        } else {
          triangle(a, b, c);
          triangle(a, c, d);
        }
      }
    }

    // Short tapered fibers break up the otherwise perfectly smooth
    // silhouette. Their roots inherit the underlying coat pattern.
    for (let k = 0; k < fur; k++) {
      const u = random();
      const v = random();
      const item = evaluate(u, v);

      if (furFilter && !furFilter(item, u, v)) continue;

      const i = min(nu - 1, Math.floor(u * nu));
      const j = min(nv - 1, Math.floor(v * nv));
      const a = u * nu - i;
      const b = v * nv - j;

      const n = normalize(mix3(
        mix3(normals[j][i], normals[j][i + 1], a),
        mix3(normals[j + 1][i], normals[j + 1][i + 1], a),
        b,
      ));

      const axis = abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const t = normalize(cross(n, axis));
      const s = cross(n, t);
      const angle = random() * TAU;
      const side = add(mul(t, cos(angle)), mul(s, sin(angle)));

      const flow = groom
        ? groom(item, n)
        : [item.q[0] * 0.30, -0.85, -0.18];

      const tangent = sub(flow, mul(n, dot(flow, n)));
      const noise = add(
        mul(t, (random() - 0.5) * 0.55),
        mul(s, (random() - 0.5) * 0.55),
      );

      const direction = normalize(
        add(add(mul(n, 0.76), tangent), noise),
      );

      const size = furLength * (0.45 + random() * 0.8);
      const width = size * (0.085 + random() * 0.09);
      const root = sub(item.p, mul(n, 0.004));
      const tip = add(root, mul(direction, size));
      const c = mul(item.color || color, 0.94 + random() * 0.10);

      const v0 = vertex(sub(root, mul(side, width)), n, item.q, c, material);
      const v1 = vertex(add(root, mul(side, width)), n, item.q, c, material);
      const v2 = vertex(tip, n, item.q, c, material);
      triangle(v0, v1, v2);
    }
  }

  function sphere(center, radius, color, material = MAT.MATTE, options = {}) {
    const {
      nu = 48,
      nv = 32,
      deform = null,
      rotate = null,
    } = options;

    surface(nu, nv, (u, v) => {
      const theta = TAU * u;
      const phi = PI * (v - 0.5);

      const q = [
        sin(theta) * cos(phi),
        sin(phi),
        cos(theta) * cos(phi),
      ];

      let p = [
        q[0] * radius[0],
        q[1] * radius[1],
        q[2] * radius[2],
      ];

      if (deform) p = deform(p, q);
      if (rotate) p = rotate(p);

      return { p: add(center, p), q };
    }, color, material, options);
  }

  function catmull(points, t) {
    const x = clamp(t, 0, 1) * (points.length - 1);
    const i = min(points.length - 2, Math.floor(x));
    const f = x - i;

    const p0 = points[max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[min(points.length - 1, i + 2)];

    return [0, 1, 2].map(k => 0.5 * (
      2 * p1[k] +
      (-p0[k] + p2[k]) * f +
      (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f +
      (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f * f * f
    ));
  }

  function tube(path, radius, color, material = MAT.MATTE, options = {}) {
    const {
      steps = 48,
      sides = 12,
      closed = false,
      local = null,
    } = options;

    const curve = typeof path === "function"
      ? path
      : t => catmull(path, t);

    const centers = [];
    const frames = [];
    let previous = null;

    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const delta = 0.25 / steps;

      const a = curve(closed ? (t - delta + 1) % 1 : max(0, t - delta));
      const b = curve(closed ? (t + delta) % 1 : min(1, t + delta));
      const tangent = normalize(sub(b, a));

      let axis;
      if (previous) {
        axis = normalize(sub(previous, mul(tangent, dot(previous, tangent))));
      } else {
        axis = normalize(cross(
          abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
          tangent,
        ));
      }

      if (length(axis) < 0.01) {
        axis = normalize(cross([0, 0, 1], tangent));
      }

      previous = axis;
      centers.push(curve(t));
      frames.push([axis, cross(tangent, axis)]);
    }

    if (closed) {
      frames[steps] = frames[0];
      centers[steps] = centers[0];
    }

    surface(sides, steps, (u, v) => {
      const x = v * steps;
      const j = min(steps - 1, Math.floor(x));
      const f = x - j;
      const angle = TAU * u;

      const axisA = normalize(mix3(frames[j][0], frames[j + 1][0], f));
      const axisB = normalize(mix3(frames[j][1], frames[j + 1][1], f));

      const radial = add(mul(axisA, cos(angle)), mul(axisB, sin(angle)));
      const center = mix3(centers[j], centers[j + 1], f);
      const r = typeof radius === "function" ? radius(v) : radius;

      return {
        p: add(center, mul(radial, r)),
        q: local ? local(u, v) : [cos(angle), sin(angle), v],
      };
    }, color, material, options);
  }

  function ring(center, rx, rz, thickness, color, material, tilt = 0) {
    tube(t => {
      const a = TAU * t;
      return add(center, rotateX([rx * sin(a), 0, rz * cos(a)], tilt));
    }, thickness, color, material, {
      steps: 96,
      sides: 16,
      closed: true,
    });
  }

  // ------------------------------------------------------------
  // Sitting kitten: torso, hindquarters and front legs
  // ------------------------------------------------------------

  sphere([0, 1.29, -0.20], [1.015, 1.245, 0.88], ginger, MAT.BODY, {
    nu: 96,
    nv: 64,
    deform: (p, q) => {
      const pear = 1 - 0.19 * q[1];
      return [
        p[0] * pear,
        p[1],
        p[2] * pear + 0.19 * q[1],
      ];
    },
    fur: 14500,
    furLength: 0.051,
  });

  for (const side of [-1, 1]) {
    sphere(
      [side * 0.795, 0.763, -0.235],
      [0.609, 0.755, 0.71],
      caramel,
      MAT.HIND,
      {
        nu: 64,
        nv: 40,
        rotate: p => rotateZ(p, -side * 0.14),
        fur: 5700,
        furLength: 0.046,
      },
    );

    sphere(
      [side * 0.958, 0.28, 0.197],
      [0.42, 0.282, 0.585],
      cream,
      MAT.FUR,
      {
        nu: 52,
        nv: 32,
        rotate: p => rotateY(p, side * 0.26),
        deform: (p, q) => [
          p[0],
          p[1] * (q[1] < -0.65 ? 0.94 : 1),
          p[2],
        ],
        fur: 1700,
        furLength: 0.028,
      },
    );

    sphere(
      [side * 0.429, 1.103, 0.565],
      [0.353, 0.908, 0.372],
      ginger,
      MAT.LEG,
      {
        nu: 64,
        nv: 48,
        deform: (p, q) => [
          p[0] * (0.95 + 0.09 * q[1]) + side * 0.042 * q[1],
          p[1],
          p[2] - 0.136 * q[1],
        ],
        fur: 4900,
        furLength: 0.033,
      },
    );

    sphere(
      [side * 0.44, 0.281, 0.822],
      [0.438, 0.285, 0.515],
      white,
      MAT.FUR,
      {
        nu: 64,
        nv: 36,
        deform: (p, q) => [
          p[0] * (1 + 0.055 * q[2]),
          p[1] * (q[1] < -0.68 ? 0.93 : 1),
          p[2],
        ],
        fur: 2600,
        furLength: 0.029,
      },
    );

    // Rounded toes and the fine creases between them.
    for (let k = -1; k <= 1; k++) {
      sphere(
        [side * 0.44 + k * 0.206, 0.217, 1.101 - abs(k) * 0.034],
        [0.177, 0.18, 0.235],
        white,
        MAT.FUR,
        { nu: 32, nv: 20, fur: 400, furLength: 0.021 },
      );
    }

    for (const k of [-1, 1]) {
      const x = side * 0.44 + k * 0.105;
      tube([
        [x, 0.169, 1.293],
        [x, 0.231, 1.307],
        [x, 0.303, 1.275],
        [x, 0.353, 1.21],
      ], t => 0.009 * pow(sin(PI * t), 0.45),
      hex(0xcda980), MAT.FUR, { steps: 14, sides: 6 });
    }
  }

  // Fluffy white bib, tucked into the torso.
  sphere([0, 1.485, 0.521], [0.608, 0.792, 0.223], white, MAT.FUR, {
    nu: 68,
    nv: 48,
    deform: (p, q) => [
      p[0] * (0.94 + 0.19 * q[1]),
      p[1],
      p[2] - 0.075 * q[1],
    ],
    fur: 6400,
    furLength: 0.065,
    groom: (item, n) => [n[0] * 0.45, -1, 0.1],
  });

  // ------------------------------------------------------------
  // Tail: a thick, striped, curling three-dimensional sweep
  // ------------------------------------------------------------

  const tailPath = [
    [0.35, 0.62, -0.75],
    [0.98, 0.47, -0.99],
    [1.55, 0.319, -0.78],
    [1.948, 0.294, -0.302],
    [2.074, 0.334, 0.24],
    [2.014, 0.524, 0.689],
    [1.865, 0.856, 0.897],
    [1.674, 1.096, 0.879],
    [1.53, 1.134, 0.734],
  ];

  function tailRadius(t) {
    const body = 0.236 - 0.031 * t + 0.019 * sin(PI * t);
    const cap = clamp((1 - t) / 0.101, 0, 1);
    return body * sqrt(max(0.00001, 1 - (1 - cap) ** 2));
  }

  tube(tailPath, tailRadius, ginger, MAT.TAIL, {
    steps: 144,
    sides: 40,
    fur: 9300,
    furLength: 0.048,
    groom: (item, n) => {
      const t = item.q[2];
      return normalize(sub(
        catmull(tailPath, min(1, t + 0.01)),
        catmull(tailPath, max(0, t - 0.01)),
      ));
    },
  });

  // ------------------------------------------------------------
  // Collar and bell
  // ------------------------------------------------------------

  const collarY = 2.067;

  surface(112, 24, (u, v) => {
    const a = TAU * u;
    const b = TAU * v;
    const bulge = 0.053 * cos(b);

    return {
      p: [
        (0.854 + bulge) * sin(a),
        collarY + 0.118 * sin(b) - 0.04 * cos(a),
        0.027 + (0.79 + bulge) * cos(a),
      ],
      q: [sin(a), sin(b), cos(a)],
    };
  }, red, MAT.COLLAR);

  for (const offset of [-0.079, 0.079]) {
    tube(t => {
      const a = TAU * t;
      return [
        0.895 * sin(a),
        collarY + offset - 0.04 * cos(a),
        0.027 + 0.831 * cos(a),
      ];
    }, 0.009, hex(0xff8d75), MAT.COLLAR, {
      sides: 7,
      steps: 112,
      closed: true,
    });
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = side * (0.21 + i * 0.165);
      sphere(
        [0.911 * sin(a), collarY - 0.04 * cos(a), 0.027 + 0.85 * cos(a)],
        [0.019, 0.019, 0.019],
        gold,
        MAT.GOLD,
        { nu: 16, nv: 10 },
      );
    }
  }

  tube(t => [
    0.085 * cos(TAU * t),
    1.964 + 0.098 * sin(TAU * t),
    0.914,
  ], 0.024, gold, MAT.GOLD, {
    steps: 52, sides: 12, closed: true,
  });

  const bellCenter = [0, 1.776, 0.963];

  sphere(bellCenter, [0.207, 0.211, 0.207], gold, MAT.GOLD, {
    nu: 64, nv: 42,
  });

  ring([0, 1.768, 0.963], 0.205, 0.205, 0.014,
    hex(0xffce59), MAT.GOLD);

  sphere([0, 1.724, 1.162], [0.04, 0.04, 0.015],
    hex(0x593316), MAT.DARK, { nu: 24, nv: 16 });

  tube([
    [0, 1.724, 1.167],
    [0, 1.68, 1.15],
    [0, 1.635, 1.117],
    [0, 1.599, 1.068],
    [0, 1.571, 0.976],
  ], 0.009, hex(0x694218), MAT.DARK, {
    steps: 24, sides: 8,
  });

  // ------------------------------------------------------------
  // Head and ears
  // ------------------------------------------------------------

  const headCenter = [0, 3.035, 0.145];

  function headShape(p, q) {
    const cheek = 1 + 0.095 * Math.exp(-((q[1] + 0.29) ** 2) * 6.8);
    return [
      p[0] * cheek,
      p[1],
      p[2] + 0.041 * (1 - q[1] * q[1]),
    ];
  }

  sphere(headCenter, [1.299, 1.119, 1.033], ginger, MAT.HEAD, {
    nu: 144,
    nv: 96,
    deform: headShape,
    fur: 28500,
    furLength: 0.044,
    furFilter: item => {
      const [x, y, z] = item.q;
      if (z > 0.55 && abs(x) < 0.72 && y > -0.58 && y < 0.35) {
        return random() < 0.13;
      }
      return true;
    },
    groom: (item, n) => {
      const [x, y, z] = item.q;
      return [
        x * (z > 0 ? 1.05 : 0.35),
        y > 0.3 ? -0.25 : -0.72,
        -0.48,
      ];
    },
  });

  for (const side of [-1, 1]) {
    // Convex outer ear with a recessed pink interior.
    surface(80, 62, (u, v) => {
      const a = TAU * u;
      const x = sin(a);
      const z = cos(a);
      const taper = pow(max(0.00001, 1 - v), 0.79);
      const width = 0.562 * taper * (1 + 0.13 * sin(PI * v));
      const depth = 0.388 * taper * (1 + 0.16 * sin(PI * v));
      const centerX = 0.83 + 0.286 * v + 0.039 * sin(PI * v);
      const bowl = z > 0
        ? 0.17 * pow(z, 1.4) * sin(PI * v) * (1 - x * x)
        : 0;

      return {
        p: [
          side * centerX + width * x,
          3.505 + 1.098 * v - 0.167 * side * x * (1 - v),
          0.076 - 0.119 * v + depth * z - bowl,
        ],
        q: [x, v, z],
      };
    }, ginger, MAT.EAR, {
      fur: 5300,
      furLength: 0.041,
      furFilter: item => item.q[2] < 0.58 || abs(item.q[0]) > 0.7,
      groom: (item, n) => [side * 0.4, 0.78, -0.24],
    });

    // Small tufts emerging from the inner ear.
    for (let k = 0; k < 32; k++) {
      const f = random();
      const x = side * (0.693 + 0.31 * f);
      const y = 3.756 + random() * 0.17;
      const z = 0.365 - f * 0.09;
      const h = 0.065 + random() * 0.159;

      tube([
        [x, y, z - 0.04],
        [x + side * 0.023, y + h * 0.52, z],
        [x + side * (random() - 0.3) * 0.12, y + h, z - 0.052],
      ], t => 0.009 * (1 - t) + 0.0004,
      cream, MAT.FUR, { steps: 6, sides: 4 });
    }

    for (let k = 0; k < 8; k++) {
      const x = side * (1.105 + (random() - 0.5) * 0.041);
      const y = 4.515 + random() * 0.035;

      tube([
        [x, y, -0.048],
        [x + side * 0.018, y + 0.055, -0.04],
        [x + side * (0.018 + random() * 0.042),
          y + 0.084 + random() * 0.036, -0.079],
      ], t => 0.008 * (1 - t) + 0.0003,
      caramel, MAT.FUR, { steps: 6, sides: 4 });
    }
  }

  // ------------------------------------------------------------
  // Eyes, eyelids and brows
  // ------------------------------------------------------------

  for (const side of [-1, 1]) {
    const angle = side * 0.304;
    const eyeCenter = [side * 0.535, 3.077, 1.082];
    const turn = p => rotateY(rotateX(p, -0.052), angle);

    const eyePoint = p => add(eyeCenter, turn(p));

    sphere(
      eyePoint([0, 0.008, -0.056]),
      [0.412, 0.438, 0.174],
      hex(0xffda93),
      MAT.FUR,
      {
        nu: 72,
        nv: 44,
        rotate: turn,
        fur: 800,
        furLength: 0.018,
      },
    );

    sphere(
      eyePoint([0, 0.008, -0.008]),
      [0.377, 0.402, 0.181],
      hex(0x45241b),
      MAT.DARK,
      { nu: 80, nv: 56, rotate: turn },
    );

    sphere(
      eyeCenter,
      [0.354, 0.377, 0.192],
      hex(0x83bd51),
      MAT.EYE,
      { nu: 112, nv: 72, rotate: turn },
    );

    tube(t => {
      const a = PI * (0.04 + 0.92 * t);
      return eyePoint([
        0.361 * cos(a),
        0.375 * sin(a) + 0.008,
        0.055 - 0.028 * abs(cos(a)),
      ]);
    }, t => 0.009 + 0.019 * pow(sin(PI * t), 0.7),
    hex(0x45251d), MAT.DARK, { steps: 48, sides: 10 });

    tube(t => {
      const a = PI * (1.16 + 0.68 * t);
      return eyePoint([
        0.374 * cos(a),
        0.397 * sin(a) - 0.016,
        -0.001,
      ]);
    }, t => 0.007 + 0.012 * sin(PI * t),
    cream, MAT.FUR, { steps: 38, sides: 8 });

    // Delicate pale eyebrow hairs.
    for (let i = 0; i < 3; i++) {
      const x = side * (0.485 + i * 0.104);
      const y = 3.516 + i * 0.016;
      const z = 1.032 - i * 0.052;

      tube([
        [x, y, z],
        [x + side * 0.037, y + 0.13, z + 0.065],
        [x + side * (0.097 + i * 0.034), y + 0.231, z + 0.045],
      ], t => 0.0065 * pow(1 - t, 0.8) + 0.0005,
      cream, MAT.WHISKER, { steps: 16, sides: 5 });
    }
  }

  // ------------------------------------------------------------
  // Muzzle, chin, nose, mouth and whiskers
  // ------------------------------------------------------------

  sphere([0, 2.383, 1.004], [0.373, 0.224, 0.257],
    white, MAT.FUR, {
      nu: 56, nv: 36, fur: 2100, furLength: 0.025,
    });

  for (const side of [-1, 1]) {
    sphere(
      [side * 0.222, 2.632, 1.088],
      [0.367, 0.278, 0.282],
      white,
      MAT.FUR,
      {
        nu: 68,
        nv: 44,
        fur: 2800,
        furLength: 0.021,
        groom: () => [side * 0.8, -0.5, 0.2],
      },
    );
  }

  sphere([0, 2.824, 1.334], [0.163, 0.106, 0.091],
    hex(0xe58378), MAT.NOSE, {
      nu: 64,
      nv: 40,
      deform: (p, q) => [
        p[0] * (0.84 + 0.46 * q[1]),
        p[1],
        p[2],
      ],
    });

  for (const side of [-1, 1]) {
    sphere([side * 0.079, 2.811, 1.403],
      [0.032, 0.015, 0.012], hex(0x8d403d), MAT.DARK, {
        nu: 24, nv: 16, rotate: p => rotateZ(p, side * 0.29),
      });
  }

  tube([
    [0, 2.747, 1.364],
    [0, 2.698, 1.336],
    [0, 2.639, 1.317],
    [0, 2.592, 1.317],
  ], t => 0.012 - 0.002 * t, dark, MAT.DARK, {
    steps: 20, sides: 8,
  });

  for (const side of [-1, 1]) {
    tube([
      [0, 2.594, 1.317],
      [side * 0.064, 2.537, 1.333],
      [side * 0.141, 2.507, 1.335],
      [side * 0.225, 2.515, 1.349],
      [side * 0.285, 2.552, 1.35],
    ], t => 0.0125 * (1 - 0.63 * t),
    dark, MAT.DARK, { steps: 32, sides: 8 });

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 0.26 + col * 0.087 + (row % 2) * 0.028;
        const y = 2.72 - row * 0.077 - col * 0.014;
        const dx = (x - 0.222) / 0.367;
        const dy = (y - 2.632) / 0.278;
        const z = 1.088 + 0.282 * sqrt(max(0, 1 - dx * dx - dy * dy));

        sphere([side * x, y, z + 0.002],
          [0.012, 0.010, 0.009], hex(0xb78357), MAT.FUR, {
            nu: 12, nv: 8,
          });
      }
    }

    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const x = 0.345 + 0.038 * sin(i * 1.7);
      const y = 2.749 - f * 0.243;
      const dx = (x - 0.222) / 0.367;
      const dy = (y - 2.632) / 0.278;
      const z = 1.088 + 0.282 * sqrt(max(0, 1 - dx * dx - dy * dy));

      const reach = 1.405 + 0.19 * sin(f * PI) + random() * 0.066;
      const lift = 0.259 - f * 0.466;

      tube([
        [side * x, y, z],
        [side * 0.624, y + lift * 0.35, 1.399 + 0.033 * f],
        [side * 1.031, y + lift * 0.78, 1.417 - 0.122 * f],
        [side * reach, y + lift - 0.062, 1.268 - 0.237 * f],
      ], t => 0.0092 * pow(1 - t, 0.7) + 0.00055,
      whiskerColor, MAT.WHISKER, {
        steps: 36,
        sides: 7,
      });
    }
  }

  // ------------------------------------------------------------
  // Wound yarn ball and loose strand
  // ------------------------------------------------------------

  const ball = [-1.625, 0.534, 1.013];
  const ballRadius = 0.517;

  sphere(ball, [0.509, 0.509, 0.509],
    hex(0x246d75), MAT.YARN, {
      nu: 80, nv: 52, fur: 3100, furLength: 0.022,
    });

  // A series of differently oriented bundles of parallel windings.
  const bundles = [
    [0.20, 0.61, 0.13],
    [1.28, 0.08, 0.52],
    [2.16, 0.93, 0.18],
    [0.72, 1.56, 0.86],
    [2.74, 0.35, 1.18],
    [1.81, 1.12, 1.96],
    [0.08, 1.01, 2.43],
    [2.09, 0.23, 2.82],
  ];

  for (let b = 0; b < bundles.length; b++) {
    const [ax, ay, az] = bundles[b];

    for (let k = -5; k <= 5; k++) {
      const offset = k * 0.035;
      const r = ballRadius + 0.0021 * b;
      const circle = sqrt(r * r - offset * offset);

      const color = mul(yarnColor, 0.86 + random() * 0.24);

      tube(t => {
        const a = TAU * t;
        const wobble = 0.0032 * sin(a * 5 + b * 3 + k * 0.19);
        let p = [
          (circle + wobble) * cos(a),
          offset + 0.005 * sin(2 * a + b),
          (circle + wobble) * sin(a),
        ];

        p = rotateX(p, ax);
        p = rotateY(p, ay);
        p = rotateZ(p, az);
        return add(ball, p);
      }, 0.0188, color, MAT.THREAD, {
        steps: 94,
        sides: 7,
        closed: true,
        local: (u, v) => [cos(TAU * u), sin(TAU * u), v * 3.25],
      });
    }
  }

  const looseYarn = [
    [-1.951, 0.421, 1.406],
    [-2.054, 0.245, 1.391],
    [-2.118, 0.079, 1.373],
    [-2.059, 0.027, 1.54],
    [-1.773, 0.027, 1.738],
    [-1.394, 0.027, 1.703],
    [-1.127, 0.027, 1.546],
    [-0.87, 0.027, 1.573],
    [-0.724, 0.027, 1.737],
    [-0.825, 0.027, 1.853],
    [-1.032, 0.027, 1.813],
    [-1.107, 0.027, 1.664],
    [-0.956, 0.027, 1.467],
    [-0.687, 0.027, 1.418],
    [-0.502, 0.027, 1.506],
  ];

  tube(looseYarn, 0.024, yarnColor, MAT.THREAD, {
    steps: 180,
    sides: 10,
    local: (u, v) => [cos(TAU * u), sin(TAU * u), v * 4.8],
  });

  for (let i = 0; i < 7; i++) {
    const start = looseYarn[looseYarn.length - 1];
    tube([
      start,
      add(start, [0.035, random() * 0.025, random() * 0.03]),
      add(start, [0.065 + random() * 0.054, random() * 0.025,
        (random() - 0.5) * 0.075]),
    ], t => 0.006 * (1 - t) + 0.0007,
    yarnColor, MAT.THREAD, { steps: 8, sides: 5 });
  }

  // ------------------------------------------------------------
  // Studio floor
  // ------------------------------------------------------------

  const objectIndexCount = indices.length;
  const floorIds = [];

  for (const p of [
    [-120, -0.006, -120],
    [-120, -0.006, 120],
    [120, -0.006, 120],
    [120, -0.006, -120],
  ]) {
    floorIds.push(vertex(p, [0, 1, 0], p, hex(0xe9d9c7), MAT.FLOOR));
  }

  triangle(floorIds[0], floorIds[1], floorIds[2]);
  triangle(floorIds[0], floorIds[2], floorIds[3]);

  // ------------------------------------------------------------
  // WGSL shaders
  // ------------------------------------------------------------

  const shaderCode = /* wgsl */ `
    struct Scene {
      eye: vec4f,
      rightAxis: vec4f,
      upAxis: vec4f,
      forwardAxis: vec4f,
      projection: vec4f,
      lightDir: vec4f,
      lightRight: vec4f,
      lightUp: vec4f,
      lightCenter: vec4f,
      shadowParams: vec4f,
    };

    @group(0) @binding(0) var<uniform> scene: Scene;
    @group(0) @binding(1) var shadowMap: texture_depth_2d;
    @group(0) @binding(2) var shadowSampler: sampler_comparison;

    struct VertexInput {
      @location(0) position: vec3f,
      @location(1) normal: vec3f,
      @location(2) localPos: vec3f,
      @location(3) color: vec3f,
      @location(4) material: f32,
    };

    struct VertexOutput {
      @builtin(position) position: vec4f,
      @location(0) world: vec3f,
      @location(1) normal: vec3f,
      @location(2) localPos: vec3f,
      @location(3) color: vec3f,
      @location(4) @interpolate(flat) material: u32,
    };

    fn cameraProjection(p: vec3f) -> vec4f {
      let d = p - scene.eye.xyz;
      let z = dot(d, scene.forwardAxis.xyz);
      let nearPlane = scene.projection.z;
      let farPlane = scene.projection.w;

      return vec4f(
        dot(d, scene.rightAxis.xyz) * scene.projection.x,
        dot(d, scene.upAxis.xyz) * scene.projection.y,
        (z - nearPlane) * farPlane / (farPlane - nearPlane),
        z
      );
    }

    fn lightProjection(p: vec3f) -> vec4f {
      let d = p - scene.lightCenter.xyz;
      return vec4f(
        dot(d, scene.lightRight.xyz) / scene.shadowParams.x,
        dot(d, scene.lightUp.xyz) / scene.shadowParams.x,
        0.5 - dot(d, scene.lightDir.xyz) / scene.shadowParams.y,
        1.0
      );
    }

    @vertex
    fn vsMain(input: VertexInput) -> VertexOutput {
      var output: VertexOutput;
      output.position = cameraProjection(input.position);
      output.world = input.position;
      output.normal = input.normal;
      output.localPos = input.localPos;
      output.color = input.color;
      output.material = u32(input.material + 0.5);
      return output;
    }

    @vertex
    fn vsShadow(input: VertexInput) -> @builtin(position) vec4f {
      return lightProjection(input.position);
    }

    fn saturate(x: f32) -> f32 {
      return clamp(x, 0.0, 1.0);
    }

    fn hash31(p: vec3f) -> f32 {
      var v = fract(p * 0.1031);
      v += vec3f(dot(v, v.yzx + vec3f(33.33)));
      return fract((v.x + v.y) * v.z);
    }

    fn hash21(p: vec2f) -> f32 {
      let a = vec3f(p.x, p.y, p.x);
      return hash31(a);
    }

    fn noise3(p: vec3f) -> f32 {
      let i = floor(p);
      let f = fract(p);
      let u = f * f * (vec3f(3.0) - 2.0 * f);

      let a = mix(
        hash31(i),
        hash31(i + vec3f(1.0, 0.0, 0.0)),
        u.x
      );

      let b = mix(
        hash31(i + vec3f(0.0, 1.0, 0.0)),
        hash31(i + vec3f(1.0, 1.0, 0.0)),
        u.x
      );

      let c = mix(
        hash31(i + vec3f(0.0, 0.0, 1.0)),
        hash31(i + vec3f(1.0, 0.0, 1.0)),
        u.x
      );

      let d = mix(
        hash31(i + vec3f(0.0, 1.0, 1.0)),
        hash31(i + vec3f(1.0, 1.0, 1.0)),
        u.x
      );

      return mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
    }

    fn band(distance: f32, halfWidth: f32, feather: f32) -> f32 {
      return 1.0 - smoothstep(
        halfWidth - feather,
        halfWidth + feather,
        abs(distance)
      );
    }

    fn gauss2(p: vec2f, radius: vec2f) -> f32 {
      let v = p / radius;
      return exp(-dot(v, v));
    }

    fn shadowVisibility(p: vec3f, n: vec3f) -> f32 {
      let cosine = saturate(dot(n, scene.lightDir.xyz));
      let bias = 0.0011 + 0.00145 * (1.0 - cosine);
      let lp = lightProjection(p + n * 0.003);
      let uv = lp.xy * vec2f(0.5, -0.5) + vec2f(0.5);

      if (any(uv < vec2f(0.001)) || any(uv > vec2f(0.999)) ||
          lp.z < 0.0 || lp.z > 1.0) {
        return 1.0;
      }

      let pixel = scene.shadowParams.z;
      let depth = lp.z - bias;

      var visibility = 0.0;
      var weightSum = 0.0;

      for (var y = -2; y <= 2; y++) {
        for (var x = -2; x <= 2; x++) {
          let offset = vec2f(f32(x), f32(y));
          let weight = exp(-0.32 * dot(offset, offset));
          visibility += weight * textureSampleCompareLevel(
            shadowMap,
            shadowSampler,
            uv + offset * pixel * 1.45,
            depth
          );
          weightSum += weight;
        }
      }

      return visibility / weightSum;
    }

    fn headCoat(q: vec3f, base: vec3f, jitter: f32) -> vec3f {
      let x = abs(q.x);
      let y = q.y;
      let z = q.z;
      let front = smoothstep(0.05, 0.63, z);
      let furWhite = vec3f(1.0, 0.928, 0.792);
      let stripeColor = vec3f(0.585, 0.277, 0.087);

      var color = base;
      var stripes = 0.0;

      // Pale lower cheeks and the narrow white blaze.
      let cheekEdge = -0.33 + 0.115 * exp(-13.0 * x * x)
        - 0.13 * smoothstep(0.41, 0.94, x);

      let cheeks = (1.0 - smoothstep(
        cheekEdge - 0.06,
        cheekEdge + 0.045,
        y + jitter
      )) * front;

      let blazeWidth = 0.065
        + 0.165 * (1.0 - smoothstep(-0.34, 0.17, y));

      let blaze = (1.0 - smoothstep(
        blazeWidth - 0.035,
        blazeWidth + 0.035,
        x + jitter
      )) * (1.0 - smoothstep(0.1, 0.37, y)) * front;

      let eyeLight = gauss2(
        vec2f(x - 0.421, y - 0.053),
        vec2f(0.365, 0.34)
      ) * front;

      color = mix(color, vec3f(1.0, 0.797, 0.474), eyeLight * 0.56);
      color = mix(color, furWhite, max(cheeks, blaze) * 0.94);

      // Forehead tabby markings, tapered toward the eyes.
      let forehead = smoothstep(0.10, 0.26, y) * smoothstep(-0.28, 0.32, z);
      let wobble = 0.019 * sin(y * 13.0 + z * 4.0) + jitter;

      let centerWidth = 0.018 + 0.067 * smoothstep(0.18, 0.81, y);
      let centerLine = 0.034 + 0.061 * (1.0 - y);

      stripes = max(stripes,
        band(x - centerLine + wobble, centerWidth, 0.022) *
        smoothstep(0.16, 0.34, y));

      let line2 = 0.209 + 0.133 * (1.0 - y)
        + 0.029 * sin(7.0 * y);

      stripes = max(stripes,
        band(x - line2 + wobble, 0.061, 0.024) *
        smoothstep(0.24, 0.42, y));

      let line3 = 0.422 + 0.145 * (1.0 - y);
      stripes = max(stripes,
        band(x - line3 - wobble, 0.051, 0.026) *
        smoothstep(0.27, 0.52, y));

      stripes *= forehead;

      // The characteristic M-shaped brow.
      let mLine = 0.193 + 0.142 * abs(x - 0.186) / 0.186;
      let mMask = smoothstep(0.045, 0.112, x)
        * (1.0 - smoothstep(0.32, 0.392, x));

      stripes = max(stripes,
        band(y - mLine + jitter, 0.027, 0.017) *
        mMask * front * 0.80);

      // Curving bands on the temples and sides of the face.
      let sideMask = smoothstep(0.515, 0.872, x)
        * (1.0 - smoothstep(0.69, 0.96, y));

      let sweep = 0.119 * z + 0.065 * sin(3.2 * z) + jitter;
      var sideBands = band(y - 0.242 - sweep, 0.056, 0.026);
      sideBands = max(sideBands, band(y - 0.039 - sweep, 0.06, 0.026));
      sideBands = max(sideBands, band(y + 0.167 - sweep, 0.052, 0.023));
      sideBands = max(sideBands, band(y + 0.329 - sweep, 0.036, 0.022));

      stripes = max(stripes, sideBands * sideMask);

      // Continue the markings over the top and back of the skull.
      let backMask = 1.0 - smoothstep(-0.45, 0.21, z);
      let rearWave = 0.5 + 0.5 * cos(
        22.0 * y + 3.4 * x + 1.35 * sin(5.0 * x) + jitter * 26.0
      );

      let rear = smoothstep(0.62, 0.88, rearWave)
        * backMask * (1.0 - smoothstep(0.72, 0.97, y));

      stripes = max(stripes, rear * 0.82);

      let crown = band(
        sin(13.0 * x + 0.46 * sin(5.0 * z) + jitter * 8.0),
        0.36,
        0.17
      ) * smoothstep(0.61, 0.92, y);

      stripes = max(stripes, crown * 0.82);

      return mix(color, stripeColor, stripes * 0.84);
    }

    fn bodyCoat(q: vec3f, base: vec3f, jitter: f32) -> vec3f {
      let y = q.y;
      let x = abs(q.x);
      let z = q.z;

      let wave = y + 0.094 * sin(z * 3.6 + 0.4)
        + 0.046 * sin(6.3 * x + y * 2.6) + jitter;

      let value = 0.5 + 0.5 * cos(25.8 * wave);
      let pattern = smoothstep(0.57, 0.88, value);
      let sides = 1.0 - smoothstep(0.48, 0.93, z);
      let spine = band(x + jitter, 0.132, 0.048)
        * (1.0 - smoothstep(-0.74, -0.19, z));

      var color = mix(
        base,
        vec3f(0.568, 0.261, 0.078),
        max(pattern * sides * 0.74, spine * 0.68)
      );

      let whiteWidth = 0.34 + 0.23 * smoothstep(-0.96, 0.55, y);
      let bib = (1.0 - smoothstep(
        whiteWidth - 0.035,
        whiteWidth + 0.035,
        x + jitter
      )) * smoothstep(0.27, 0.69, z);

      color = mix(color, vec3f(1.0, 0.938, 0.813), bib);
      return color;
    }

    fn earCoat(q: vec3f, base: vec3f, jitter: f32) -> vec3f {
      let x = abs(q.x);
      let v = q.y;

      let inset = (1.0 - smoothstep(
        0.63, 0.79, x + jitter
      )) * smoothstep(0.08, 0.27, v)
        * (1.0 - smoothstep(0.80, 0.963, v))
        * smoothstep(0.12, 0.56, q.z);

      let interior = mix(
        vec3f(0.785, 0.359, 0.318),
        vec3f(1.0, 0.699, 0.581),
        saturate(0.16 + 0.67 * x + 0.26 * v)
      );

      let edge = band(x - 0.792, 0.095, 0.046)
        * smoothstep(0.08, 0.46, q.z)
        * smoothstep(0.08, 0.38, v);

      let outerStripes = smoothstep(
        0.55, 0.86, 0.5 + 0.5 * cos(17.0 * v + q.x * 2.3)
      ) * (1.0 - smoothstep(-0.35, 0.31, q.z));

      var color = mix(base, vec3f(0.66, 0.309, 0.092), outerStripes * 0.63);
      color = mix(color, vec3f(1.0, 0.842, 0.576), edge * 0.86);
      color = mix(color, interior, inset);
      return color;
    }

    fn eyeColor(q: vec3f, n: vec3f, viewDir: vec3f,
                light: vec3f, visibility: f32) -> vec3f {
      let uv = q.xy;
      let r = length(uv);
      let angle = atan2(uv.y, uv.x);

      let coarse = noise3(vec3f(
        8.0 * cos(angle), 8.0 * sin(angle), r * 3.0
      ));

      let fine = noise3(vec3f(
        48.0 * cos(angle), 48.0 * sin(angle), r * 6.0
      ));

      let spokes = 0.5 + 0.5 * sin(
        angle * 81.0 + 3.6 * coarse + 1.9 * sin(5.0 * r)
      );

      let lower = saturate(0.55 - uv.y * 0.65);
      let innerColor = vec3f(0.666, 0.782, 0.245);
      let outerColor = vec3f(0.098, 0.448, 0.264);

      var iris = mix(innerColor, outerColor, smoothstep(0.28, 0.92, r));
      iris *= 0.75 + 0.25 * fine + 0.16 * spokes + 0.12 * coarse;
      iris *= 0.72 + 0.40 * lower;

      let amber = band(r - 0.452, 0.039, 0.038);
      iris = mix(iris, vec3f(0.896, 0.758, 0.28), amber * 0.40);

      let limbal = smoothstep(0.79, 0.966, r);
      iris = mix(iris, vec3f(0.033, 0.113, 0.078), limbal * 0.97);

      let pupilCoord = (uv - vec2f(-0.015, 0.026)) / vec2f(0.35, 0.688);
      let pupil = 1.0 - smoothstep(0.956, 1.024, length(pupilCoord));

      var color = mix(iris, vec3f(0.024, 0.039, 0.034), pupil);
      color = mix(
        vec3f(0.079, 0.042, 0.028),
        color,
        smoothstep(-0.02, 0.25, q.z)
      );

      let ndl = saturate(dot(n, light));
      let fresnel = pow(1.0 - saturate(dot(n, viewDir)), 3.0);
      let halfVector = normalize(light + viewDir);

      let shine = pow(saturate(dot(n, halfVector)), 95.0);
      let reflection = reflect(-viewDir, n);

      let softbox = gauss2(
        reflection.xy - vec2f(-0.43, 0.68),
        vec2f(0.28, 0.19)
      ) * smoothstep(-0.35, 0.27, reflection.z);

      let glint = gauss2(
        uv - vec2f(-0.257, 0.331),
        vec2f(0.115, 0.139)
      );

      let pin = gauss2(
        uv - vec2f(-0.061, 0.482),
        vec2f(0.05, 0.056)
      );

      let bounce = gauss2(
        uv - vec2f(0.292, -0.384),
        vec2f(0.073, 0.048)
      );

      var linear = color * color * (0.83 + 0.37 * ndl * visibility);
      linear += vec3f(0.15, 0.25, 0.27) * fresnel;
      linear += vec3f(1.0, 0.961, 0.845) * shine * visibility * 0.72;
      linear += vec3f(0.84, 0.933, 1.0) * softbox * 0.24;
      linear += vec3f(1.0, 0.99, 0.95) * (glint * 1.52 + pin * 1.36);
      linear += vec3f(0.55, 0.88, 0.85) * bounce * 0.54;

      return linear;
    }

    fn metalColor(base: vec3f, n: vec3f, v: vec3f,
                  l: vec3f, visibility: f32) -> vec3f {
      let r = reflect(-v, n);
      let h = normalize(v + l);
      let ndv = saturate(dot(n, v));
      let fresnel = pow(1.0 - ndv, 5.0);

      let horizon = smoothstep(-0.24, 0.22, r.y);
      let ground = vec3f(0.52, 0.296, 0.12);
      let sky = vec3f(1.0, 0.94, 0.765);

      var env = mix(ground, sky, horizon);
      env *= 0.54 + 0.28 * smoothstep(0.2, 0.9, r.y);

      let strip = exp(-pow((r.y - 0.26) * 7.0, 2.0));
      env += vec3f(0.95, 0.88, 0.68) * strip * 0.45;

      let softbox = pow(saturate(dot(
        r, normalize(vec3f(-0.62, 0.68, 0.39))
      )), 35.0);

      let specular = pow(saturate(dot(n, h)), 128.0);
      let tint = mix(base * base, vec3f(1.0), fresnel * 0.45);

      return tint * (env + 0.15)
        + vec3f(1.0, 0.9, 0.62) *
          (specular * 2.35 * visibility + softbox * 1.35)
        + tint * saturate(dot(n, l)) * visibility * 0.24;
    }

    fn floorColor(p: vec3f, visibility: f32) -> vec3f {
      let pos = p.xz;

      let pool = gauss2(pos - vec2f(-0.7, 0.15), vec2f(4.7, 4.0));
      var color = mix(
        vec3f(0.70, 0.591, 0.526),
        vec3f(0.945, 0.864, 0.755),
        pool
      );

      let grain = noise3(vec3f(pos * 95.0, 0.35));
      let broad = noise3(vec3f(pos * 1.1, 5.2));
      color *= 0.988 + 0.012 * grain + 0.013 * broad;

      var ao = 0.0;
      ao += 0.31 * gauss2(pos - vec2f(0.0, -0.17), vec2f(1.36, 1.045));
      ao += 0.20 * gauss2(pos - vec2f(0.0, 0.51), vec2f(1.05, 0.66));

      for (var i = 0; i < 2; i++) {
        let side = f32(i) * 2.0 - 1.0;
        ao += 0.32 * gauss2(
          pos - vec2f(side * 0.44, 0.875),
          vec2f(0.427, 0.493)
        );

        ao += 0.25 * gauss2(
          pos - vec2f(side * 0.92, 0.047),
          vec2f(0.506, 0.61)
        );
      }

      ao += 0.45 * gauss2(
        pos - vec2f(-1.625, 1.013), vec2f(0.458, 0.453)
      );

      ao += 0.21 * gauss2(
        pos - vec2f(1.755, -0.15), vec2f(0.55, 0.81)
      );

      ao += 0.19 * gauss2(
        pos - vec2f(1.96, 0.391), vec2f(0.322, 0.49)
      );

      let lightFactor = mix(
        vec3f(0.60, 0.64, 0.69),
        vec3f(1.0, 0.98, 0.94),
        visibility
      );

      var result = color * color * lightFactor;
      result *= 1.0 - min(0.70, ao);

      let distanceFade = 1.0 - exp(-0.0075 * dot(pos, pos));
      result = mix(result, vec3f(0.71, 0.628, 0.569), distanceFade);
      return result;
    }

    fn displayColor(linearColor: vec3f) -> vec3f {
      let c = max(linearColor, vec3f(0.0));
      let compressed = c / (vec3f(1.0) + 0.19 * c);
      let mapped = pow(compressed, vec3f(1.0 / 2.2));
      return clamp(mapped * 1.043, vec3f(0.0), vec3f(1.0));
    }

    @fragment
    fn fsMain(input: VertexOutput) -> @location(0) vec4f {
      let p = input.world;
      let q = input.localPos;
      let m = input.material;
      let n = normalize(input.normal);
      let v = normalize(scene.eye.xyz - p);
      let l = scene.lightDir.xyz;
      let visibility = shadowVisibility(p, n);

      if (m == 12u) {
        let floor = floorColor(p, visibility);
        return vec4f(displayColor(floor), 1.0);
      }

      if (m == 8u) {
        return vec4f(displayColor(eyeColor(q, n, v, l, visibility)), 1.0);
      }

      if (m == 9u) {
        return vec4f(displayColor(
          metalColor(input.color, n, v, l, visibility)
        ), 1.0);
      }

      var base = input.color;
      let isFur = m >= 1u && m <= 7u;

      if (isFur) {
        let rough = noise3(p * 19.0);
        let jitter = (rough - 0.5) * 0.042
          + (noise3(p * 56.0) - 0.5) * 0.014;

        if (m == 1u) {
          base = bodyCoat(q, base, jitter);
        } else if (m == 2u) {
          base = headCoat(q, base, jitter);
        } else if (m == 3u) {
          let phase = q.y + 0.108 * q.z +
            0.074 * sin(4.7 * q.x + 2.0 * q.y) + jitter;

          let stripe = smoothstep(0.51, 0.88, 0.5 + 0.5 * cos(23.5 * phase));
          base = mix(base, vec3f(0.536, 0.244, 0.087), stripe * 0.72);
        } else if (m == 4u) {
          let phase = q.y + 0.045 * q.z + 0.044 * sin(q.x * 3.1) + jitter;
          let stripe = smoothstep(0.56, 0.89, 0.5 + 0.5 * cos(21.2 * phase));
          base = mix(base, vec3f(0.613, 0.286, 0.093), stripe * 0.73);

          let sock = 1.0 - smoothstep(
            -0.53, -0.43, q.y + 0.045 * q.x + jitter
          );

          base = mix(base, vec3f(1.0, 0.957, 0.854), sock);
        } else if (m == 5u) {
          let t = q.z;
          let phase = t + 0.0065 * q.x + 0.005 * sin(q.y * 3.0)
            + jitter * 0.19;

          let stripe = smoothstep(
            0.39, 0.73, 0.5 + 0.5 * cos(49.0 * phase)
          );

          base = mix(base, vec3f(0.53, 0.235, 0.071), stripe * 0.84);
          base = mix(base, vec3f(0.543, 0.247, 0.086),
            smoothstep(0.88, 0.916, t));
        } else if (m == 6u) {
          base = earCoat(q, base, jitter);
        }

        // Anisotropic, fine-scale coat variation.
        let strandSpace = vec3f(
          p.x * 154.0 + 8.0 * sin(p.y * 4.2 + p.z),
          p.y * 41.0,
          p.z * 149.0 + 6.0 * sin(p.y * 4.6 + p.x)
        );

        let strands = noise3(strandSpace);
        let micro = noise3(p * 298.0);

        base *= 0.90 + 0.123 * strands + 0.044 * rough + 0.032 * micro;
      }

      if (m == 10u) {
        let weave = 0.5 + 0.5 * sin(p.y * 703.0 + 3.0 * sin(p.x * 150.0));
        base *= 0.949 + 0.05 * weave + 0.026 * noise3(p * 125.0);
      }

      if (m == 11u || m == 16u) {
        let twist = 0.5 + 0.5 * sin(
          q.z * 198.0 + atan2(q.y, q.x) * 3.0
        );

        base *= 0.87 + 0.12 * twist + 0.09 * noise3(p * 210.0);
      }

      let ndl = dot(n, l);
      let ndv = saturate(dot(n, v));
      let hemi = saturate(n.y * 0.5 + 0.5);

      let skyLight = vec3f(0.385, 0.415, 0.465);
      let groundLight = vec3f(0.31, 0.207, 0.151);
      var ambient = mix(groundLight, skyLight, hemi);

      let fillDir = normalize(vec3f(0.69, 0.33, 0.71));
      let fill = saturate(dot(n, fillDir));

      ambient += vec3f(0.166, 0.183, 0.207) * fill;

      let wrapped = saturate((ndl + 0.19) / 1.19);
      let direct = vec3f(1.0, 0.851, 0.674)
        * wrapped * (0.12 + visibility * 0.88);

      let rimDir = normalize(vec3f(0.42, 0.68, -0.71));
      let rimN = saturate(dot(n, rimDir));
      let rim = pow(1.0 - ndv, 2.5);

      var occlusion = 1.0;
      occlusion *= mix(0.66, 1.0, smoothstep(0.0, 0.47, p.y));

      if (m == 1u || m == 3u || m == 4u || m == 7u) {
        let underHead = gauss2(
          vec2f(p.x, p.y - 1.959), vec2f(0.94, 0.293)
        );

        occlusion *= 1.0 - 0.26 * underHead *
          smoothstep(-0.22, 0.42, p.z);
      }

      if (m == 4u) {
        occlusion *= 0.84 + 0.16 * smoothstep(0.0, 0.261, abs(p.x));
      }

      if (m == 2u) {
        let eyeDistance = length(
          (vec2f(abs(p.x), p.y) - vec2f(0.535, 3.077))
          / vec2f(0.438, 0.46)
        );

        let eyeAO = exp(-pow((eyeDistance - 0.89) * 5.0, 2.0));
        occlusion *= 1.0 - 0.19 * eyeAO * smoothstep(0.7, 1.06, p.z);
      }

      var linear = base * base * (ambient + direct) * occlusion;

      let h = normalize(l + v);
      let ndh = saturate(dot(n, h));

      if (isFur || m == 11u || m == 16u) {
        let sheen = pow(1.0 - ndv, 3.2);
        let grazing = 0.18 + 0.82 * saturate(ndl + 0.28);

        linear += vec3f(1.0, 0.827, 0.575)
          * (0.042 + 0.17 * grazing) * sheen * occlusion;

        linear += vec3f(1.0, 0.769, 0.46)
          * rim * rimN * 0.34;

        linear += vec3f(0.98, 0.859, 0.707)
          * pow(ndh, 24.0) * 0.028 * visibility;
      } else if (m == 13u) {
        linear += vec3f(1.0, 0.733, 0.646)
          * pow(ndh, 55.0) * 0.31 * visibility;
        linear += vec3f(0.115, 0.042, 0.035) * rim;
      } else if (m == 10u) {
        linear += vec3f(0.27, 0.145, 0.114)
          * pow(ndh, 29.0) * visibility;
        linear += vec3f(0.082, 0.028, 0.025) * rim;
      } else if (m == 14u) {
        linear += vec3f(0.09, 0.066, 0.049)
          * pow(ndh, 48.0) * visibility;
      } else if (m == 15u) {
        linear = base * base * (0.76 + 0.35 * wrapped);
      }

      return vec4f(displayColor(linear), 1.0);
    }
  `;

  // ------------------------------------------------------------
  // WebGPU initialization
  // ------------------------------------------------------------

  async function main() {
    if (!navigator.gpu) {
      throw new Error(
        "このブラウザーでは WebGPU を利用できません。\n" +
        "WebGPU 対応のブラウザーで開いてください。\n" +
        "HTTPS または localhost の環境が必要な場合があります。"
      );
    }

    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    });

    if (!adapter) {
      throw new Error(
        "WebGPU 対応の GPU が見つかりません。\n" +
        "ブラウザーのハードウェアアクセラレーション設定をご確認ください。"
      );
    }

    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");

    if (!context) {
      throw new Error("WebGPU の描画コンテキストを取得できませんでした。");
    }

    let stopped = false;

    device.lost.then(info => {
      if (stopped) return;
      stopped = true;
      showError(
        "GPU への接続が失われました。ページを再読み込みしてください。\n" +
        info.message
      );
    });

    device.addEventListener("uncapturederror", event => {
      console.error(event.error);
      if (!stopped) {
        stopped = true;
        showError("WebGPU の描画エラーが発生しました。\n" + event.error.message);
      }
    });

    const format = navigator.gpu.getPreferredCanvasFormat();

    context.configure({
      device,
      format,
      alphaMode: "opaque",
    });

    const shader = device.createShaderModule({
      label: "Procedural kitten",
      code: shaderCode,
    });

    const compilation = await shader.getCompilationInfo();
    const errors = compilation.messages.filter(m => m.type === "error");

    if (errors.length) {
      throw new Error(
        "WGSL シェーダーのコンパイルに失敗しました。\n" +
        errors.map(e => `${e.lineNum}:${e.linePos} ${e.message}`).join("\n")
      );
    }

    function createBuffer(data, usage, label) {
      const buffer = device.createBuffer({
        label,
        size: Math.ceil(data.byteLength / 4) * 4,
        usage,
        mappedAtCreation: true,
      });

      new Uint8Array(buffer.getMappedRange()).set(
        new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      );

      buffer.unmap();
      return buffer;
    }

    const vertexBuffer = createBuffer(
      new Float32Array(vertices),
      GPUBufferUsage.VERTEX,
      "Kitten vertices",
    );

    const indexBuffer = createBuffer(
      new Uint32Array(indices),
      GPUBufferUsage.INDEX,
      "Kitten indices",
    );

    const indexCount = indices.length;

    vertices.length = 0;
    indices.length = 0;

    const uniformBuffer = device.createBuffer({
      label: "Camera and lighting",
      size: 10 * 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const vertexLayout = {
      arrayStride: 52,
      attributes: [
        { shaderLocation: 0, offset: 0, format: "float32x3" },
        { shaderLocation: 1, offset: 12, format: "float32x3" },
        { shaderLocation: 2, offset: 24, format: "float32x3" },
        { shaderLocation: 3, offset: 36, format: "float32x3" },
        { shaderLocation: 4, offset: 48, format: "float32" },
      ],
    };

    const shadowSize = min(2048, device.limits.maxTextureDimension2D);

    const shadowTexture = device.createTexture({
      label: "Directional shadow map",
      size: [shadowSize, shadowSize],
      format: "depth32float",
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });

    const shadowView = shadowTexture.createView();

    const shadowSampler = device.createSampler({
      compare: "less-equal",
      magFilter: "linear",
      minFilter: "linear",
    });

    const uniformEntry = {
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: {
        type: "uniform",
        minBindingSize: 160,
      },
    };

    const mainLayout = device.createBindGroupLayout({
      entries: [
        uniformEntry,
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            sampleType: "depth",
            viewDimension: "2d",
            multisampled: false,
          },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: { type: "comparison" },
        },
      ],
    });

    const shadowLayout = device.createBindGroupLayout({
      entries: [uniformEntry],
    });

    const mainBindGroup = device.createBindGroup({
      layout: mainLayout,
      entries: [
        { binding: 0, resource: { buffer: uniformBuffer } },
        { binding: 1, resource: shadowView },
        { binding: 2, resource: shadowSampler },
      ],
    });

    const shadowBindGroup = device.createBindGroup({
      layout: shadowLayout,
      entries: [
        { binding: 0, resource: { buffer: uniformBuffer } },
      ],
    });

    const sampleCount = 4;

    const [mainPipeline, shadowPipeline] = await Promise.all([
      device.createRenderPipelineAsync({
        label: "Kitten shading",
        layout: device.createPipelineLayout({
          bindGroupLayouts: [mainLayout],
        }),
        vertex: {
          module: shader,
          entryPoint: "vsMain",
          buffers: [vertexLayout],
        },
        fragment: {
          module: shader,
          entryPoint: "fsMain",
          targets: [{ format }],
        },
        primitive: {
          topology: "triangle-list",
          cullMode: "none",
        },
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: true,
          depthCompare: "less",
        },
        multisample: { count: sampleCount },
      }),

      device.createRenderPipelineAsync({
        label: "Kitten shadow pass",
        layout: device.createPipelineLayout({
          bindGroupLayouts: [shadowLayout],
        }),
        vertex: {
          module: shader,
          entryPoint: "vsShadow",
          buffers: [vertexLayout],
        },
        primitive: {
          topology: "triangle-list",
          cullMode: "none",
        },
        depthStencil: {
          format: "depth32float",
          depthWriteEnabled: true,
          depthCompare: "less",
          depthBias: 2,
          depthBiasSlopeScale: 1.5,
        },
      }),
    ]);

    // ----------------------------------------------------------
    // Camera, resize handling and interaction
    // ----------------------------------------------------------

    let yaw = 0.115;
    let pitch = 0.155;
    let zoom = 1;

    const target = [0.015, 2.215, 0.128];
    const lightDir = normalize([-0.59, 0.91, 0.705]);
    const lightRight = normalize(cross([0, 1, 0], lightDir));
    const lightUp = normalize(cross(lightDir, lightRight));

    let colorTexture = null;
    let depthTexture = null;
    let colorView = null;
    let depthView = null;
    let shadowDirty = true;
    let queued = false;

    function resize() {
      const maxDimension = device.limits.maxTextureDimension2D;
      const cssWidth = max(1, canvas.clientWidth);
      const cssHeight = max(1, canvas.clientHeight);

      const pixelRatio = min(
        window.devicePixelRatio || 1,
        2,
        2048 / max(cssWidth, cssHeight),
        maxDimension / max(cssWidth, cssHeight),
      );

      const width = max(1, Math.round(cssWidth * pixelRatio));
      const height = max(1, Math.round(cssHeight * pixelRatio));

      if (canvas.width === width && canvas.height === height && colorTexture) {
        return;
      }

      canvas.width = width;
      canvas.height = height;

      colorTexture?.destroy();
      depthTexture?.destroy();

      colorTexture = device.createTexture({
        label: "Multisampled color",
        size: [width, height],
        sampleCount,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });

      depthTexture = device.createTexture({
        label: "Multisampled depth",
        size: [width, height],
        sampleCount,
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });

      colorView = colorTexture.createView();
      depthView = depthTexture.createView();

      requestDraw();
    }

    function updateUniforms() {
      const aspect = canvas.width / canvas.height;

      // Preserve the entire composition on both square and portrait screens.
      const halfHeight = max(2.69, 2.68 / aspect) / zoom;
      const cameraDistance = 11.65;
      const focal = cameraDistance / halfHeight;

      const direction = [
        sin(yaw) * cos(pitch),
        sin(pitch),
        cos(yaw) * cos(pitch),
      ];

      const eye = add(target, mul(direction, cameraDistance));
      const forward = normalize(sub(target, eye));
      const right = normalize(cross(forward, [0, 1, 0]));
      const up = normalize(cross(right, forward));

      const data = new Float32Array([
        ...eye, 1,
        ...right, 0,
        ...up, 0,
        ...forward, 0,
        focal / aspect, focal, 0.08, 240,
        ...lightDir, 0,
        ...lightRight, 0,
        ...lightUp, 0,
        0, 1.95, 0.05, 1,
        4.25, 14.0, 1 / shadowSize, 0,
      ]);

      device.queue.writeBuffer(uniformBuffer, 0, data);
    }

    function draw() {
      queued = false;
      if (stopped || !colorView || !depthView) return;

      updateUniforms();

      const encoder = device.createCommandEncoder({
        label: "Kitten frame",
      });

      // The sculpture and key light are stationary, so the shadow
      // map needs to be rendered only once.
      if (shadowDirty) {
        const pass = encoder.beginRenderPass({
          label: "Shadow pass",
          colorAttachments: [],
          depthStencilAttachment: {
            view: shadowView,
            depthClearValue: 1,
            depthLoadOp: "clear",
            depthStoreOp: "store",
          },
        });

        pass.setPipeline(shadowPipeline);
        pass.setBindGroup(0, shadowBindGroup);
        pass.setVertexBuffer(0, vertexBuffer);
        pass.setIndexBuffer(indexBuffer, "uint32");
        pass.drawIndexed(objectIndexCount);
        pass.end();

        shadowDirty = false;
      }

      const pass = encoder.beginRenderPass({
        label: "Studio render",
        colorAttachments: [{
          view: colorView,
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: {
            r: 0.842,
            g: 0.802,
            b: 0.773,
            a: 1,
          },
          loadOp: "clear",
          storeOp: "discard",
        }],
        depthStencilAttachment: {
          view: depthView,
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "discard",
        },
      });

      pass.setPipeline(mainPipeline);
      pass.setBindGroup(0, mainBindGroup);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.setIndexBuffer(indexBuffer, "uint32");
      pass.drawIndexed(indexCount);
      pass.end();

      device.queue.submit([encoder.finish()]);
    }

    function requestDraw() {
      if (queued || stopped) return;
      queued = true;
      requestAnimationFrame(draw);
    }

    const pointers = new Map();
    let lastPinch = 0;

    function pinchDistance() {
      const points = [...pointers.values()];
      return Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
    }

    canvas.addEventListener("pointerdown", event => {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      canvas.setPointerCapture(event.pointerId);

      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      if (pointers.size === 2) lastPinch = pinchDistance();
      canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", event => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;

      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;

      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      if (pointers.size === 1) {
        const scale = 5.0 / max(320, min(canvas.clientWidth, canvas.clientHeight));
        yaw -= dx * scale;
        pitch = clamp(pitch + dy * scale, -0.135, 1.485);
      } else if (pointers.size === 2) {
        const distance = pinchDistance();

        if (lastPinch > 0) {
          zoom = clamp(zoom * distance / lastPinch, 0.48, 3.65);
        }

        lastPinch = distance;
      }

      requestDraw();
    });

    function releasePointer(event) {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) lastPinch = 0;
      if (pointers.size === 0) canvas.style.cursor = "grab";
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
        zoom * Math.exp(-event.deltaY * unit * 0.00115),
        0.48,
        3.65,
      );

      requestDraw();
    }, { passive: false });

    canvas.addEventListener("dblclick", () => {
      yaw = 0.115;
      pitch = 0.155;
      zoom = 1;
      requestDraw();
    });

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("resize", resize);

    resize();
    requestDraw();
  }

  main().catch(error => {
    console.error(error);
    showError(error instanceof Error ? error.message : String(error));
  });
})();
