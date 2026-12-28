import Rn from "rhodonite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas
  });

  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);
  const PI = Math.PI;
  const TAU = 2 * PI;
  const { sin, cos, sqrt, abs, pow, min, max } = Math;

  // ------------------------------------------------------------
  // Vector mathematics
  // ------------------------------------------------------------

  const add = (a, b) => [
    a[0] + b[0], a[1] + b[1], a[2] + b[2]
  ];

  const sub = (a, b) => [
    a[0] - b[0], a[1] - b[1], a[2] - b[2]
  ];

  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];

  const dot = (a, b) =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];

  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  const clamp = (x, a, b) => max(a, min(b, x));

  function rotateX(p, a) {
    return [
      p[0],
      p[1] * cos(a) - p[2] * sin(a),
      p[1] * sin(a) + p[2] * cos(a)
    ];
  }

  function rotateY(p, a) {
    return [
      p[0] * cos(a) + p[2] * sin(a),
      p[1],
      -p[0] * sin(a) + p[2] * cos(a)
    ];
  }

  function rotateZ(p, a) {
    return [
      p[0] * cos(a) - p[1] * sin(a),
      p[0] * sin(a) + p[1] * cos(a),
      p[2]
    ];
  }

  // ------------------------------------------------------------
  // Shared materials
  // ------------------------------------------------------------

  const materialCache = new Map();

  function paint(hex, constant = false) {
    const key = `${hex}:${constant}`;
    if (materialCache.has(key)) return materialCache.get(key);

    const color = parseInt(hex.replace("#", ""), 16);
    const material = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false
    });

    material.params.shadingModel = constant
      ? Rn.ShadingModel.Constant.index
      : Rn.ShadingModel.Lambert.index;

    material.params.diffuseColorFactor = Rn.Vector4.fromCopy4(
      ((color >> 16) & 255) / 255,
      ((color >> 8) & 255) / 255,
      (color & 255) / 255,
      1
    );

    materialCache.set(key, material);
    return material;
  }

  const fur = paint("#F58D32");
  const furLight = paint("#FFAD4E");
  const furSoft = paint("#FFBF71");
  const stripe = paint("#A84518");
  const stripeLight = paint("#C65B20");
  const cream = paint("#FFF1D9");
  const white = paint("#FFFAEC");
  const warmWhite = paint("#F5DFBE");
  const innerEar = paint("#EE8C85");
  const earShadow = paint("#BE5C55");
  const earEdge = paint("#FFC16E");
  const nose = paint("#F38783");
  const noseShade = paint("#AD4C49");
  const mouth = paint("#63332C");
  const whisker = paint("#FFF6DF");
  const eyeRim = paint("#45261D");
  const irisDark = paint("#154A35");
  const iris = paint("#36975C");
  const irisLight = paint("#8ACD69");
  const irisGold = paint("#BEDD70");
  const pupil = paint("#101A20");
  const sparkle = paint("#FFFDF4", true);
  const collar = paint("#C92632");
  const collarEdge = paint("#F04440");
  const collarDark = paint("#811D26");
  const gold = paint("#F5B52C");
  const goldLight = paint("#FFDB65");
  const goldDark = paint("#A56519");
  const bellSlot = paint("#613715");
  const yarn = paint("#278F91");
  const yarnLight = paint("#54C4BA");
  const yarnMid = paint("#39AEAA");
  const yarnDark = paint("#196C76");
  const porcelain = paint("#F4E7CC");
  const baseEdge = paint("#E4CBA6");
  const baseBand = paint("#397E80");
  const baseTrim = paint("#E9B95F");

  // ------------------------------------------------------------
  // Procedural geometry, batched by material
  // ------------------------------------------------------------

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

  function vertex(data, p, n) {
    const index = data.positions.length / 3;
    data.positions.push(...p);
    data.normals.push(...unit(n));
    return index;
  }

  function grid(material, nu, nv, sample, reverse = false) {
    const data = batch(material);
    const start = data.positions.length / 3;

    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const [p, n] = sample(i / nu, j / nv);
        vertex(data, p, n);
      }
    }

    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = start + j * (nu + 1) + i;
        const b = a + 1;
        const c = a + nu + 1;
        const d = c + 1;

        if (reverse) {
          data.indices.push(a, c, b, b, c, d);
        } else {
          data.indices.push(a, b, c, b, d, c);
        }
      }
    }
  }

  function surface(material, nu, nv, fn, reverse = false) {
    const e = 0.0001;

    grid(material, nu, nv, (u, t) => {
      const p = fn(u, t);
      const du = sub(fn(u + e, t), fn(u - e, t));
      const dt = sub(fn(u, t + e), fn(u, t - e));
      const n = unit(cross(du, dt));
      return [p, reverse ? mul(n, -1) : n];
    }, reverse);
  }

  function ball(
    material,
    center,
    radius,
    transform = p => p,
    nu = 32,
    nv = 22
  ) {
    grid(material, nu, nv, (u, t) => {
      const a = TAU * u;
      const b = PI * (t - 0.5);
      const x = sin(a) * cos(b);
      const y = sin(b);
      const z = cos(a) * cos(b);

      const p = transform([
        x * radius[0],
        y * radius[1],
        z * radius[2]
      ]);

      const n = transform([
        x / radius[0],
        y / radius[1],
        z / radius[2]
      ]);

      return [add(center, p), unit(n)];
    });
  }

  function bead(material, center, r, segments = 16) {
    ball(material, center, [r, r, r], p => p, segments, 12);
  }

  function spline(points, t) {
    const n = points.length - 1;
    const f = clamp(t, 0, 1) * n;
    const i = min(n - 1, Math.floor(f));
    const s = f - i;
    const a = points[max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[min(n, i + 2)];

    return b.map((x, k) =>
      0.5 * (
        2 * x +
        (-a[k] + c[k]) * s +
        (2 * a[k] - 5 * x + 4 * c[k] - d[k]) * s * s +
        (-a[k] + 3 * x - 3 * c[k] + d[k]) * s * s * s
      )
    );
  }

  function tube(
    material,
    path,
    radius,
    steps = 32,
    sides = 10,
    closed = false
  ) {
    const point = typeof path === "function"
      ? path
      : t => spline(path, t);

    const size = typeof radius === "function" ? radius : () => radius;
    const frames = [];
    let normal;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const e = 0.0002;
      const tangent = unit(sub(
        point(closed ? t + e : min(1, t + e)),
        point(closed ? t - e : max(0, t - e))
      ));

      if (!normal) {
        const ref = abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        normal = unit(cross(ref, tangent));
      } else {
        normal = unit(sub(normal, mul(tangent, dot(normal, tangent))));
      }

      frames.push({
        p: point(t),
        tangent,
        normal,
        binormal: unit(cross(tangent, normal)),
        r: size(t)
      });
    }

    if (closed) {
      const first = frames[0];
      const last = frames[steps];
      const angle = Math.atan2(
        dot(cross(last.normal, first.normal), first.tangent),
        dot(last.normal, first.normal)
      );

      for (let i = 0; i <= steps; i++) {
        const f = frames[i];
        const a = angle * i / steps;
        f.normal = add(mul(f.normal, cos(a)), mul(f.binormal, sin(a)));
        f.binormal = unit(cross(f.tangent, f.normal));
      }
    }

    grid(material, sides, steps, (u, t) => {
      const i = Math.round(t * steps);
      const f = frames[i];
      const a = TAU * u;
      const radial = add(
        mul(f.normal, cos(a)),
        mul(f.binormal, sin(a))
      );

      const prev = frames[max(0, i - 1)];
      const next = frames[min(steps, i + 1)];
      const length = Math.hypot(...sub(next.p, prev.p)) || 1;
      const slope = (next.r - prev.r) / length;

      return [
        add(f.p, mul(radial, f.r)),
        unit(sub(radial, mul(f.tangent, slope)))
      ];
    });

    if (!closed) {
      const f0 = frames[0];
      const f1 = frames[steps];
      if (f0.r > 0.001) bead(material, f0.p, f0.r, 12);
      if (f1.r > 0.001) bead(material, f1.p, f1.r, 12);
    }
  }

  function ring(
    material,
    center,
    rx,
    rz,
    thickness,
    transform = p => p
  ) {
    tube(
      material,
      t => add(center, transform([
        rx * sin(TAU * t),
        0,
        rz * cos(TAU * t)
      ])),
      thickness,
      64,
      10,
      true
    );
  }

  function lathe(material, profile, segments = 96) {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, y0] = profile[i];
      const [r1, y1] = profile[i + 1];

      grid(material, segments, 1, (u, t) => {
        const a = TAU * u;
        const r = r0 + (r1 - r0) * t;
        const y = y0 + (y1 - y0) * t;
        return [
          [r * sin(a), y, r * cos(a)],
          unit([(y1 - y0) * sin(a), r0 - r1, (y1 - y0) * cos(a)])
        ];
      });
    }
  }

  // ------------------------------------------------------------
  // Display plinth and soft contact shadows
  // ------------------------------------------------------------

  lathe(baseEdge, [
    [0, -0.205],
    [2.18, -0.205],
    [2.26, -0.19],
    [2.31, -0.15],
    [2.33, -0.09]
  ]);

  lathe(baseBand, [
    [2.33, -0.09],
    [2.33, -0.047],
    [2.32, -0.031]
  ]);

  lathe(porcelain, [
    [2.32, -0.031],
    [2.295, -0.01],
    [2.25, 0],
    [0, 0]
  ]);

  ring(baseTrim, [0, -0.036, 0], 2.322, 2.322, 0.009);
  ring(baseTrim, [0, -0.108, 0], 2.327, 2.327, 0.008);

  const shadowColors = [
    paint("#EFE1C6"),
    paint("#E8D9BD"),
    paint("#DFCFB3"),
    paint("#D6C4A8"),
    paint("#CAB699"),
    paint("#BAA48A")
  ];

  function shadow(x, z, rx, rz, strength = 6, angle = 0, level = 0) {
    for (let i = 0; i < strength; i++) {
      const s = 1 - i * 0.115;
      const y = 0.001 + level * 0.0012 + i * 0.00016;

      grid(shadowColors[i], 64, 1, (u, t) => {
        const a = TAU * u;
        const p = rotateY([
          rx * s * sin(a) * (1 - t),
          0,
          rz * s * cos(a) * (1 - t)
        ], angle);

        return [[x + p[0], y, z + p[2]], [0, 1, 0]];
      });
    }
  }

  shadow(0.04, -0.12, 1.28, 0.98, 5);
  shadow(0.05, 0.35, 0.92, 0.76, 5, 0, 1);
  shadow(-1.42, 0.86, 0.56, 0.46, 6, 0, 2);
  shadow(1.19, -0.35, 0.78, 0.31, 4, -0.22, 2);

  for (const s of [-1, 1]) {
    shadow(s * 0.75, -0.03, 0.46, 0.58, 6, 0, 3);
    shadow(s * 0.375, 0.72, 0.37, 0.42, 6, 0, 4);
  }

  // ------------------------------------------------------------
  // Tabby fur surfaces
  // ------------------------------------------------------------

  function headPoint(a, b, offset = 0) {
    const y = sin(b);
    const rx = 1.067 * (1 - 0.083 * y + 0.035 * cos(2 * b));
    const rz = 0.898 * (1 - 0.04 * y);

    return [
      (rx + offset) * cos(b) * sin(a),
      2.62 + (0.902 + offset) * y,
      0.115 + (rz + offset) * cos(b) * cos(a)
    ];
  }

  function bodyPoint(a, b, offset = 0) {
    const y = sin(b);
    const rx = 0.796 * (1 - 0.30 * y);
    const rz = 0.748 * (1 - 0.205 * y);

    return [
      (rx + offset) * cos(b) * sin(a),
      1.085 + (1.045 + offset) * y,
      -0.165 + 0.14 * y + (rz + offset) * cos(b) * cos(a)
    ];
  }

  function furSurface(material, fn) {
    surface(material, 84, 52, (u, t) =>
      fn(TAU * u, PI * (t - 0.5))
    );
  }

  // A tapered marking following the underlying curved surface.
  function marking(material, fn, controls, width, lift = 0.006) {
    const center = t => spline(controls, t);

    surface(material, 8, 36, (u, t) => {
      const p = center(t);
      const q = sub(center(min(1, t + 0.001)), center(max(0, t - 0.001)));
      const length = Math.hypot(q[0], q[1]) || 1;
      const w = typeof width === "function" ? width(t) : width;
      const taper = pow(max(0, sin(PI * clamp(t, 0, 1))), 0.48);
      const d = (2 * u - 1) * w * taper;

      return fn(
        p[0] + q[1] / length * d,
        p[1] - q[0] / length * d,
        lift + 0.002 * (1 - (2 * u - 1) ** 2)
      );
    });
  }

  // ------------------------------------------------------------
  // Curving tail with wrapped tabby rings
  // ------------------------------------------------------------

  const tailControls = [
    [0.28, 0.43, -0.68],
    [0.62, 0.29, -0.75],
    [1.00, 0.218, -0.62],
    [1.39, 0.225, -0.43],
    [1.68, 0.34, -0.23],
    [1.84, 0.59, -0.10],
    [1.86, 0.92, -0.035],
    [1.78, 1.215, 0.015],
    [1.605, 1.398, 0.06],
    [1.415, 1.406, 0.105],
    [1.30, 1.29, 0.145]
  ];

  const tailPath = t => spline(tailControls, t);

  function tailRadius(t) {
    return 0.185 + 0.024 * sin(PI * t) - 0.044 * t;
  }

  const tailFrames = [];
  const tailSteps = 160;
  let tailN = [0, 1, 0];

  for (let i = 0; i <= tailSteps; i++) {
    const t = i / tailSteps;
    const tangent = unit(sub(
      tailPath(min(1, t + 0.0003)),
      tailPath(max(0, t - 0.0003))
    ));

    tailN = unit(sub(tailN, mul(tangent, dot(tailN, tangent))));

    tailFrames.push({
      p: tailPath(t),
      n: tailN,
      b: unit(cross(tangent, tailN))
    });
  }

  function tailSection(material, start, end, lift = 0) {
    const count = max(8, Math.ceil((end - start) * tailSteps));

    grid(material, 28, count, (u, t) => {
      const a = TAU * u;
      const wave = lift * 1.4 * sin(3 * a + 0.6) * sin(PI * t);
      const f = clamp(start + (end - start) * t + wave, 0, 1);
      const k = f * tailSteps;
      const i = min(tailSteps - 1, Math.floor(k));
      const h = k - i;
      const fa = tailFrames[i];
      const fb = tailFrames[i + 1];

      const n = unit(mix(fa.n, fb.n, h));
      const b = unit(mix(fa.b, fb.b, h));
      const radial = unit(add(mul(n, cos(a)), mul(b, sin(a))));
      const p = mix(fa.p, fb.p, h);

      return [add(p, mul(radial, tailRadius(f) + lift)), radial];
    });
  }

  tailSection(fur, 0, 1);

  for (const [a, b] of [
    [0.15, 0.205],
    [0.278, 0.35],
    [0.425, 0.488],
    [0.565, 0.632],
    [0.707, 0.766],
    [0.83, 0.883]
  ]) {
    tailSection(stripe, a, b, 0.004);
  }

  tailSection(cream, 0.935, 1, 0.005);
  bead(cream, tailPath(1), tailRadius(1) + 0.005, 28);

  // ------------------------------------------------------------
  // Body, haunches and white chest
  // ------------------------------------------------------------

  furSurface(fur, bodyPoint);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.63 - i * 0.32;

      marking(stripeLight, bodyPoint, [
        [s * 3.08, y + 0.18],
        [s * 2.56, y + 0.12],
        [s * 2.02, y],
        [s * 1.56, y - 0.12],
        [s * 1.16, y - 0.29]
      ], t => 0.092 * (1 - 0.32 * t));
    }
  }

  ball(fur, [0, 1.735, 0.005], [0.625, 0.51, 0.616]);

  for (const s of [-1, 1]) {
    const center = [s * 0.675, 0.56, -0.14];
    const rot = p => rotateZ(p, -s * 0.15);

    ball(fur, center, [0.445, 0.55, 0.575], rot, 40, 28);

    function haunchPoint(a, b, lift = 0) {
      return add(center, rot([
        (0.445 + lift) * sin(a) * cos(b),
        (0.55 + lift) * sin(b),
        (0.575 + lift) * cos(a) * cos(b)
      ]));
    }

    for (let i = 0; i < 3; i++) {
      const b = 0.77 - i * 0.37;

      marking(stripeLight, haunchPoint, [
        [s * 2.72, b + 0.15],
        [s * 2.05, b + 0.08],
        [s * 1.46, b - 0.05],
        [s * 0.88, b - 0.25],
        [s * 0.58, b - 0.33]
      ], 0.092);
    }

    ball(
      warmWhite,
      [s * 0.77, 0.175, 0.145],
      [0.315, 0.17, 0.425],
      p => rotateY(p, s * 0.15)
    );

    for (let i = -1; i <= 1; i++) {
      ball(
        cream,
        [s * 0.774 + i * 0.137, 0.165, 0.416 - abs(i) * 0.022],
        [0.13, 0.145, 0.173],
        p => p,
        20,
        14
      );
    }
  }

  ball(cream, [0, 1.232, 0.395], [0.482, 0.727, 0.337], p => p, 42, 32);
  ball(white, [0, 1.45, 0.515], [0.413, 0.418, 0.26]);

  for (const s of [-1, 1]) {
    ball(
      cream,
      [s * 0.285, 1.37, 0.505],
      [0.203, 0.355, 0.216],
      p => rotateZ(p, -s * 0.32)
    );
  }

  // ------------------------------------------------------------
  // Front legs, socks and individual toes
  // ------------------------------------------------------------

  for (const s of [-1, 1]) {
    const center = [s * 0.37, 0.884, 0.493];
    const transform = p => rotateZ(rotateX(p, -0.195), s * 0.035);

    ball(fur, center, [0.244, 0.713, 0.265], transform, 38, 28);

    function legPoint(a, b, lift = 0) {
      return add(center, transform([
        (0.244 + lift) * sin(a) * cos(b),
        (0.713 + lift) * sin(b),
        (0.265 + lift) * cos(a) * cos(b)
      ]));
    }

    for (const b of [0.27, -0.055, -0.34]) {
      marking(stripeLight, legPoint, [
        [s * 2.7, b + 0.08],
        [s * 1.92, b + 0.05],
        [s * 1.13, b - 0.035],
        [s * 0.37, b - 0.115],
        [-s * 0.38, b - 0.09]
      ], 0.074);
    }

    ball(
      cream,
      [s * 0.376, 0.396, 0.609],
      [0.246, 0.296, 0.27],
      p => rotateX(p, -0.23)
    );

    ball(
      white,
      [s * 0.379, 0.202, 0.754],
      [0.299, 0.201, 0.369],
      p => rotateY(p, s * 0.045),
      38,
      24
    );

    for (let i = -1; i <= 1; i++) {
      const x = s * 0.379 + i * 0.147;

      ball(
        white,
        [x, 0.166, 0.961 - abs(i) * 0.027],
        [0.137, 0.154, 0.17],
        p => p,
        24,
        16
      );
    }

    for (const i of [-1, 1]) {
      const x = s * 0.379 + i * 0.074;

      tube(warmWhite, [
        [x, 0.145, 1.105],
        [x, 0.192, 1.099],
        [x, 0.238, 1.073],
        [x, 0.262, 1.045]
      ], t => 0.0065 * (1 - 0.8 * t), 12, 6);
    }
  }

  // ------------------------------------------------------------
  // Red collar and golden jingle bell
  // ------------------------------------------------------------

  function collarPoint(a, y, lift = 0) {
    return [
      (0.683 + lift) * sin(a),
      y - 0.042 * cos(a),
      0.025 + (0.664 + lift) * cos(a)
    ];
  }

  surface(collar, 88, 8, (u, t) => {
    const a = TAU * u;
    return collarPoint(a, 1.704 + 0.176 * t, 0.014 * sin(PI * t));
  });

  for (const [material, y] of [
    [collarDark, 1.704],
    [collarEdge, 1.868]
  ]) {
    tube(
      material,
      t => collarPoint(TAU * t, y, 0.006),
      0.015,
      80,
      10,
      true
    );
  }

  for (const s of [-1, 1]) {
    const p = collarPoint(s * 0.73, 1.79, 0.014);
    bead(goldLight, p, 0.026);
  }

  ring(
    goldDark,
    [0, 1.657, 0.737],
    0.068,
    0.082,
    0.019,
    p => rotateX(p, PI / 2)
  );

  ring(
    goldLight,
    [0, 1.657, 0.745],
    0.06,
    0.076,
    0.011,
    p => rotateX(p, PI / 2)
  );

  const bellCenter = [0, 1.475, 0.797];

  ball(gold, bellCenter, [0.184, 0.177, 0.184], p => p, 40, 28);
  ball(goldDark, [0, 1.62, 0.785], [0.067, 0.047, 0.068]);

  ring(goldDark, [0, 1.466, 0.797], 0.181, 0.181, 0.012);
  ring(goldLight, [0, 1.478, 0.797], 0.184, 0.184, 0.012);

  ball(bellSlot, [0, 1.406, 0.967], [0.028, 0.025, 0.009]);

  tube(bellSlot, [
    [0, 1.409, 0.968],
    [0, 1.382, 0.951],
    [0, 1.351, 0.929],
    [0, 1.324, 0.891],
    [0, 1.302, 0.825]
  ], 0.009, 18, 8);

  ball(
    goldLight,
    [-0.066, 1.551, 0.947],
    [0.042, 0.024, 0.011],
    p => rotateZ(p, 0.36)
  );

  ball(
    sparkle,
    [-0.081, 1.563, 0.947],
    [0.018, 0.012, 0.007],
    p => p,
    16,
    10
  );

  // ------------------------------------------------------------
  // Rounded triangular ears with recessed inner shells
  // ------------------------------------------------------------

  function makeEar(s) {
    const corners = [
      [0.324, 3.116],
      [1.014, 2.958],
      [1.003, 3.994]
    ];

    const center = [0.784, 3.385];

    function outline(t) {
      const f = (t - Math.floor(t)) * 3;
      const i = Math.floor(f);
      const a = corners[(i + 2) % 3];
      const b = corners[i];
      const c = corners[(i + 1) % 3];
      const h = f - i;
      const roundness = i === 2 ? 0.105 : 0.18;

      const p0 = [
        b[0] + (a[0] - b[0]) * roundness,
        b[1] + (a[1] - b[1]) * roundness
      ];

      const p1 = [
        b[0] + (c[0] - b[0]) * roundness,
        b[1] + (c[1] - b[1]) * roundness
      ];

      const nextRound = (i + 1) % 3 === 2 ? 0.105 : 0.18;
      const next = [
        c[0] + (b[0] - c[0]) * nextRound,
        c[1] + (b[1] - c[1]) * nextRound
      ];

      if (h < 0.35) {
        const k = h / 0.35;
        return [
          (1 - k) ** 2 * p0[0] + 2 * k * (1 - k) * b[0] + k * k * p1[0],
          (1 - k) ** 2 * p0[1] + 2 * k * (1 - k) * b[1] + k * k * p1[1]
        ];
      }

      const k = (h - 0.35) / 0.65;
      return [
        p1[0] + (next[0] - p1[0]) * k,
        p1[1] + (next[1] - p1[1]) * k
      ];
    }

    function earPoint(u, scale, depth) {
      const p = outline(s > 0 ? u : -u);
      const x = center[0] + (p[0] - center[0]) * scale;
      const y = center[1] + (p[1] - center[1]) * scale;
      const z = depth - 0.255 * (y - 3.32) - 0.12 * (x - 0.75);
      return [s * x, y, z];
    }

    const layers = [
      [fur, 0.001, -0.155, 0.58, -0.118],
      [fur, 0.58, -0.118, 0.89, -0.018],
      [fur, 0.89, -0.018, 1.00, 0.118],
      [furLight, 1.00, 0.118, 0.965, 0.236],
      [earEdge, 0.965, 0.236, 0.83, 0.315],
      [furSoft, 0.83, 0.315, 0.735, 0.324],
      [earShadow, 0.735, 0.324, 0.675, 0.278],
      [innerEar, 0.675, 0.278, 0.48, 0.235],
      [innerEar, 0.48, 0.235, 0.001, 0.218]
    ];

    for (const [material, r0, z0, r1, z1] of layers) {
      surface(material, 96, 5, (u, t) =>
        earPoint(
          u,
          r0 + (r1 - r0) * t,
          z0 + (z1 - z0) * t
        )
      );
    }

    for (let i = 0; i < 3; i++) {
      const x = 0.688 + i * 0.086;

      tube(cream, [
        [s * x, 3.185, 0.377],
        [s * (x + 0.044), 3.28, 0.354],
        [s * (x + 0.064), 3.365 + i * 0.038, 0.303]
      ], t => 0.028 * (1 - t) + 0.001, 12, 8);
    }
  }

  makeEar(-1);
  makeEar(1);

  // ------------------------------------------------------------
  // Head and distinctive ginger tabby markings
  // ------------------------------------------------------------

  furSurface(furLight, headPoint);

  for (const s of [-1, 1]) {
    marking(stripe, headPoint, [
      [s * 0.30, 1.46],
      [s * 0.235, 1.13],
      [s * 0.19, 0.83],
      [s * 0.195, 0.61],
      [s * 0.15, 0.43],
      [s * 0.055, 0.315]
    ], t => 0.077 + 0.022 * sin(PI * t));

    marking(stripeLight, headPoint, [
      [s * 0.94, 1.44],
      [s * 0.76, 1.12],
      [s * 0.60, 0.85],
      [s * 0.505, 0.65],
      [s * 0.435, 0.475]
    ], t => 0.112 - 0.05 * t);

    marking(stripe, headPoint, [
      [s * 1.54, 1.3],
      [s * 1.27, 1.01],
      [s * 1.06, 0.78],
      [s * 0.914, 0.58],
      [s * 0.829, 0.367]
    ], 0.112);

    for (let i = 0; i < 3; i++) {
      const b = 0.325 - i * 0.245;

      marking(i === 1 ? stripe : stripeLight, headPoint, [
        [s * 2.58, b + 0.34],
        [s * 2.13, b + 0.235],
        [s * 1.69, b + 0.115],
        [s * 1.29, b],
        [s * 0.997, b - 0.095],
        [s * (0.735 - i * 0.032), b - 0.155]
      ], t => 0.115 * (1 - 0.38 * t));
    }

    marking(stripeLight, headPoint, [
      [s * 2.98, 1.33],
      [s * 2.81, 0.96],
      [s * 2.78, 0.55],
      [s * 2.89, 0.135],
      [s * 2.98, -0.24],
      [s * 2.86, -0.61]
    ], 0.155);

    marking(stripe, headPoint, [
      [s * 2.36, 1.34],
      [s * 2.228, 1.04],
      [s * 2.15, 0.795],
      [s * 2.22, 0.58]
    ], 0.123);
  }

  marking(stripe, headPoint, [
    [0, 1.505],
    [0, 1.147],
    [0, 0.922],
    [0, 0.781],
    [0, 0.614]
  ], 0.053);

  // A softly tapered white blaze, blending into the muzzle.
  surface(cream, 32, 24, (u, t) => {
    const b = -0.745 + 0.925 * t;
    const width = 0.47 * pow(max(0.0001, 1 - t), 1.6) + 0.012;
    const a = (2 * u - 1) * width;
    return headPoint(a, b, 0.009);
  });

  // ------------------------------------------------------------
  // Large green eyes: dark rims, layered irises and catchlights
  // ------------------------------------------------------------

  function makeEye(s) {
    const center = [s * 0.448, 2.632, 0.941];
    const yaw = s * 0.375;
    const roll = s * 0.065;

    const frame = p => rotateY(rotateZ(p, roll), yaw);
    const local = p => add(center, frame(p));

    function eyeBall(material, p, r, segments = 40) {
      ball(material, local(p), r, frame, segments, 28);
    }

    eyeBall(eyeRim, [0, 0.005, -0.01], [0.311, 0.329, 0.137]);
    eyeBall(irisDark, [0, -0.002, 0.005], [0.288, 0.305, 0.137]);
    eyeBall(iris, [0, -0.013, 0.018], [0.267, 0.279, 0.135]);

    function irisPatch(material, a0, a1, r0, r1, depth) {
      surface(material, 48, 6, (u, t) => {
        const a = a0 + (a1 - a0) * u;
        const r = r0 + (r1 - r0) * t;

        return local([
          0.267 * r * sin(a),
          -0.013 + 0.279 * r * cos(a),
          0.018 + 0.135 * sqrt(max(0.0001, 1 - r * r)) + depth
        ]);
      });
    }

    irisPatch(irisLight, 1.22, 5.065, 0.55, 0.944, 0.003);
    irisPatch(irisGold, 2.17, 4.115, 0.73, 0.905, 0.005);

    for (let i = 0; i < 15; i++) {
      const a = 1.34 + i * 0.255;
      const r0 = 0.63 + 0.06 * sin(i * 4.72);
      const r1 = 0.884 + 0.034 * cos(i * 3.64);

      tube(i % 3 === 0 ? irisGold : irisLight, t => {
        const r = r0 + (r1 - r0) * t;
        const angle = a + 0.022 * sin(PI * t);

        return local([
          0.267 * r * sin(angle),
          -0.013 + 0.279 * r * cos(angle),
          0.018 + 0.135 * sqrt(max(0, 1 - r * r)) + 0.007
        ]);
      }, t => 0.0038 * sin(PI * t) + 0.0005, 8, 5);
    }

    eyeBall(pupil, [0, 0.016, 0.089], [0.171, 0.241, 0.092]);

    eyeBall(
      sparkle,
      [-0.075, 0.112, 0.172],
      [0.060, 0.067, 0.018],
      24
    );

    eyeBall(
      sparkle,
      [0.068, 0.052, 0.177],
      [0.024, 0.027, 0.01],
      18
    );

    eyeBall(
      sparkle,
      [0.101, -0.142, 0.143],
      [0.014, 0.015, 0.008],
      14
    );

    tube(eyeRim, t => {
      const a = -1.38 + 2.76 * t;
      return local([
        0.302 * sin(a),
        0.322 * cos(a) + 0.005,
        0.014 + 0.016 * sin(PI * t)
      ]);
    }, t => 0.009 + 0.012 * sin(PI * t), 32, 8);

    marking(furSoft, headPoint, [
      [s * 0.223, 0.452],
      [s * 0.35, 0.495],
      [s * 0.54, 0.49],
      [s * 0.698, 0.419]
    ], 0.034, 0.013);
  }

  makeEye(-1);
  makeEye(1);

  // ------------------------------------------------------------
  // Muzzle, pink nose, smile and whiskers
  // ------------------------------------------------------------

  ball(cream, [0, 2.093, 0.861], [0.354, 0.199, 0.213]);

  for (const s of [-1, 1]) {
    ball(
      white,
      [s * 0.196, 2.277, 0.961],
      [0.263, 0.192, 0.166],
      p => rotateZ(p, s * 0.076),
      40,
      26
    );

    ball(
      cream,
      [s * 0.398, 2.267, 0.865],
      [0.184, 0.139, 0.099],
      p => rotateZ(p, s * 0.15)
    );
  }

  tube(mouth, [
    [0, 2.328, 1.115],
    [0, 2.294, 1.103],
    [0, 2.266, 1.087],
    [0, 2.249, 1.083]
  ], 0.012, 12, 8);

  for (const s of [-1, 1]) {
    tube(mouth, [
      [0, 2.251, 1.083],
      [s * 0.049, 2.219, 1.102],
      [s * 0.111, 2.207, 1.111],
      [s * 0.164, 2.218, 1.119],
      [s * 0.196, 2.247, 1.128]
    ], t => 0.0095 * (1 - 0.65 * t), 22, 8);
  }

  function nosePoint(a, b) {
    const y = sin(b);
    const width = 0.12 * (0.84 + 0.35 * y);

    return [
      width * sin(a) * cos(b),
      2.362 + 0.081 * y,
      1.105 + 0.061 * cos(a) * cos(b)
    ];
  }

  surface(nose, 40, 24, (u, t) =>
    nosePoint(TAU * u, PI * (t - 0.5))
  );

  for (const s of [-1, 1]) {
    ball(
      noseShade,
      [s * 0.061, 2.345, 1.149],
      [0.014, 0.009, 0.007],
      p => rotateZ(p, s * 0.34),
      16,
      10
    );
  }

  ball(
    paint("#FFBCAD"),
    [-0.029, 2.397, 1.158],
    [0.031, 0.011, 0.006],
    p => rotateZ(p, -0.13),
    16,
    10
  );

  for (const s of [-1, 1]) {
    const follicles = [
      [0.256, 2.328, 1.119],
      [0.328, 2.299, 1.104],
      [0.277, 2.258, 1.117],
      [0.368, 2.24, 1.085],
      [0.318, 2.206, 1.092]
    ];

    for (const [x, y, z] of follicles) {
      bead(warmWhite, [s * x, y, z], 0.013, 12);
    }

    const whiskers = [
      [
        [0.314, 2.322, 1.106],
        [0.559, 2.354, 1.112],
        [0.884, 2.419, 1.052],
        [1.174, 2.477, 0.929],
        [1.367, 2.484, 0.802]
      ],
      [
        [0.36, 2.276, 1.096],
        [0.644, 2.276, 1.102],
        [0.968, 2.284, 1.026],
        [1.241, 2.281, 0.895],
        [1.414, 2.238, 0.756]
      ],
      [
        [0.327, 2.226, 1.10],
        [0.603, 2.185, 1.092],
        [0.892, 2.115, 1.018],
        [1.139, 2.029, 0.899],
        [1.307, 1.929, 0.755]
      ],
      [
        [0.275, 2.209, 1.106],
        [0.5, 2.129, 1.096],
        [0.743, 2.011, 1.033],
        [0.958, 1.876, 0.923],
        [1.091, 1.747, 0.816]
      ]
    ];

    for (const points of whiskers) {
      tube(
        whisker,
        points.map(([x, y, z]) => [s * x, y, z]),
        t => 0.011 * pow(1 - t, 0.72) + 0.0014,
        32,
        7
      );
    }
  }

  // ------------------------------------------------------------
  // Hand-wound turquoise ball of yarn
  // ------------------------------------------------------------

  const yarnCenter = [-1.426, 0.424, 0.879];
  const yarnRadius = 0.405;

  bead(yarnDark, yarnCenter, yarnRadius, 48);
  bead(yarn, yarnCenter, yarnRadius - 0.002, 48);

  function winding(axis, offset, rotation, material, radius, lift) {
    const n = unit(axis);
    const ref = abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const a = unit(cross(n, ref));
    const b = unit(cross(n, a));

    tube(material, t => {
      const angle = TAU * t + rotation;
      const d = offset + 0.012 * sin(2 * angle + rotation);
      const r = sqrt(max(0, 1 - d * d));

      const p = add(
        mul(n, d),
        add(mul(a, r * cos(angle)), mul(b, r * sin(angle)))
      );

      const relief = 0.002 * sin(3 * angle + rotation);
      return add(yarnCenter, mul(p, yarnRadius + lift + relief));
    }, radius, 76, 7, true);
  }

  const bundles = [
    { axis: [0.87, 0.34, 0.37], count: 10, start: -0.74, step: 0.15 },
    { axis: [-0.37, 0.91, 0.28], count: 9, start: -0.62, step: 0.151 },
    { axis: [0.48, 0.53, -0.72], count: 8, start: -0.53, step: 0.145 },
    { axis: [0.68, -0.63, 0.36], count: 7, start: -0.44, step: 0.14 },
    { axis: [0.16, 0.71, 0.69], count: 6, start: -0.35, step: 0.137 }
  ];

  for (let j = 0; j < bundles.length; j++) {
    const { axis, count, start, step } = bundles[j];

    for (let i = 0; i < count; i++) {
      const color = [yarnMid, yarnLight, yarnMid, yarn][(i + j) % 4];

      winding(
        axis,
        start + i * step,
        j * 1.31 + i * 0.16,
        color,
        0.016,
        0.0015 + j * 0.0033
      );
    }
  }

  const looseThread = [
    [-1.175, 0.249, 1.172],
    [-1.106, 0.143, 1.148],
    [-1.037, 0.060, 1.136],
    [-0.975, 0.027, 1.193],
    [-0.871, 0.025, 1.326],
    [-0.685, 0.025, 1.427],
    [-0.417, 0.025, 1.467],
    [-0.121, 0.025, 1.406],
    [0.125, 0.025, 1.374],
    [0.345, 0.025, 1.415],
    [0.512, 0.025, 1.54],
    [0.51, 0.025, 1.688],
    [0.387, 0.025, 1.759],
    [0.259, 0.025, 1.704],
    [0.252, 0.025, 1.595],
    [0.399, 0.025, 1.521],
    [0.652, 0.025, 1.507],
    [0.822, 0.025, 1.447],
    [0.925, 0.025, 1.348]
  ];

  tube(yarnDark, looseThread, 0.021, 140, 10);

  tube(
    yarnMid,
    t => add(spline(looseThread, t), [0, 0.008, 0]),
    0.017,
    140,
    9
  );

  // ------------------------------------------------------------
  // Upload one mesh per shared material
  // ------------------------------------------------------------

  for (const [material, data] of batches) {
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

  // ------------------------------------------------------------
  // Studio lighting
  // ------------------------------------------------------------

  function directional(x, y, z, intensity) {
    const entity = Rn.createLightEntity(engine);
    const light = entity.getLight();
    light.type = Rn.LightType.Directional;
    light.intensity = intensity;
    entity.localEulerAngles = v(x, y, z);
    return entity;
  }

  directional(-0.77, -0.57, 0, 0.86);
  directional(-0.39, 0.93, 0, 0.31);
  directional(-0.65, 2.58, 0, 0.43);

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.39;

  // ------------------------------------------------------------
  // Orbit camera and responsive framing
  // ------------------------------------------------------------

  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();

  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(36);
  cam.zNear = 0.05;
  cam.zFar = 100;

  const target = [0, 1.855, 0.025];
  const halfFov = 18 * PI / 180;

  let yaw = 0.105;
  let pitch = 0.105;
  let zoom = 1;
  let aspect = 1;

  function updateCamera() {
    const horizontalFit = 2.47 / (Math.tan(halfFov) * aspect);
    const verticalFit = 2.225 / Math.tan(halfFov);
    const distance = max(horizontalFit, verticalFit) * zoom;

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
    aspect = canvas.width / canvas.height;
    cam.aspect = aspect;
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

    canvas.style.cursor = "grabbing";

    if (pointers.size === 2) {
      previousPinch = pinchDistance();
    }
  });

  canvas.addEventListener("pointermove", event => {
    const old = pointers.get(event.pointerId);
    if (!old) return;

    const dx = event.clientX - old.x;
    const dy = event.clientY - old.y;

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    if (pointers.size === 1) {
      const scale = PI / max(240, min(canvas.clientWidth, canvas.clientHeight));

      yaw -= dx * scale;
      pitch = clamp(pitch + dy * scale, -1.36, 1.45);
    } else if (pointers.size === 2) {
      const distance = pinchDistance();

      if (previousPinch > 0 && distance > 0) {
        zoom = clamp(zoom * previousPinch / distance, 0.42, 2.6);
      }

      previousPinch = distance;
    }

    updateCamera();
  });

  function releasePointer(event) {
    pointers.delete(event.pointerId);
    previousPinch = 0;

    if (pointers.size === 0) {
      canvas.style.cursor = "grab";
    }
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("lostpointercapture", releasePointer);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();

    const factor = event.deltaMode === 1
      ? 16
      : event.deltaMode === 2
        ? canvas.clientHeight
        : 1;

    const delta = clamp(event.deltaY * factor, -300, 300);
    zoom = clamp(zoom * Math.exp(delta * 0.0011), 0.42, 2.6);

    updateCamera();
  }, { passive: false });

  resize();
  window.addEventListener("resize", resize);

  const background = Rn.Vector4.fromCopy4(0.655, 0.829, 0.809, 1);

  engine.startRenderLoop(() => {
    engine.processAuto(background);
  });
}

main().catch(console.error);
