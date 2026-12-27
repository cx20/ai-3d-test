(async () => {
  "use strict";

  const canvas = document.getElementById("gpu");

  Object.assign(document.documentElement.style, {
    width: "100%",
    height: "100%",
    background: "#101e38",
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
    const element = document.createElement("div");
    Object.assign(element.style, {
      position: "fixed",
      inset: "0",
      display: "grid",
      placeItems: "center",
      padding: "32px",
      color: "#e0edff",
      background: "#101e38",
      fontFamily: "sans-serif",
      textAlign: "center",
      whiteSpace: "pre-wrap",
      lineHeight: "1.8",
    });
    element.textContent = message;
    document.body.appendChild(element);
  }

  try {
    if (!navigator.gpu) {
      showError(
        "このブラウザーでは WebGPU を利用できません。\n" +
        "WebGPU 対応ブラウザーで HTTPS または localhost から開いてください。"
      );
      return;
    }

    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    });

    if (!adapter) {
      showError("WebGPU 対応のグラフィックスアダプターが見つかりません。");
      return;
    }

    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");

    if (!context) {
      showError("WebGPU の描画コンテキストを作成できませんでした。");
      return;
    }

    const format = navigator.gpu.getPreferredCanvasFormat();

    context.configure({
      device,
      format,
      alphaMode: "opaque",
    });

    let running = true;

    device.lost.then(info => {
      if (running) {
        running = false;
        showError("WebGPU デバイスとの接続が失われました。\n" + info.message);
      }
    });

    const PI = Math.PI;
    const TAU = PI * 2;
    const { sin, cos, sqrt, abs, max, min, pow } = Math;

    const add = (a, b) => [
      a[0] + b[0], a[1] + b[1], a[2] + b[2],
    ];
    const sub = (a, b) => [
      a[0] - b[0], a[1] - b[1], a[2] - b[2],
    ];
    const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const unit = a => mul(a, 1 / max(1e-12, Math.hypot(...a)));
    const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
    const clamp = (x, a, b) => max(a, min(b, x));

    let seed = 813721;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // 頂点: 位置、法線、線形 RGB、マテリアル番号
    const vertices = [];
    const indices = [];

    const SNOW = 0;
    const STONE = 1;
    const CLOTH = 2;
    const METAL = 3;
    const WOOD = 4;
    const NEEDLE = 5;
    const GLASS = 6;
    const GROUND = 7;
    const CARROT = 8;
    const DISTANT = 9;

    const white = [0.91, 0.965, 1.0];
    const coal = [0.018, 0.022, 0.032];
    const black = [0.019, 0.026, 0.043];
    const red = [0.76, 0.013, 0.032];
    const darkRed = [0.39, 0.007, 0.018];
    const cream = [1.0, 0.74, 0.45];
    const bark = [0.19, 0.075, 0.031];
    const iron = [0.055, 0.061, 0.070];
    const brass = [0.49, 0.235, 0.053];

    function vertex(p, n, color, material) {
      vertices.push(...p, ...n, ...color, material);
    }

    function grid(nu, nv, position, color, material, normal = null, wrap = true) {
      const base = vertices.length / 10;
      const points = [];

      for (let j = 0; j <= nv; j++) {
        const row = [];
        for (let i = 0; i <= nu; i++) {
          row.push(position(i / nu, j / nv));
        }
        points.push(row);
      }

      for (let j = 0; j <= nv; j++) {
        for (let i = 0; i <= nu; i++) {
          const u = i / nu;
          const v = j / nv;
          const p = points[j][i];
          let n;

          if (normal) {
            n = normal(u, v, p);
          } else {
            const left = wrap ? (i + nu - 1) % nu : max(0, i - 1);
            const right = wrap ? (i + 1) % nu : min(nu, i + 1);
            let du = sub(points[j][right], points[j][left]);

            if (dot(du, du) < 1e-12) {
              const k = j === 0 ? 1 : j - 1;
              du = sub(points[k][right], points[k][left]);
            }

            const dv = sub(
              points[min(nv, j + 1)][i],
              points[max(0, j - 1)][i]
            );
            n = unit(cross(du, dv));
          }

          const c = typeof color === "function" ? color(u, v, p) : color;
          vertex(p, n, c, material);

          if (i < nu && j < nv) {
            const a = base + j * (nu + 1) + i;
            const b = a + nu + 1;
            indices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      }
    }

    function frame(axis) {
      const y = unit(axis);
      const x = unit(cross(y, abs(y[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0]));
      const z = cross(x, y);
      return [x, y, z];
    }

    function local(origin, axes, x, y, z) {
      return add(origin, add(
        mul(axes[0], x),
        add(mul(axes[1], y), mul(axes[2], z))
      ));
    }

    function ball(center, radii, color, material, sides = 32, rows = 20,
                  roughness = 0, axes = null) {
      if (typeof radii === "number") radii = [radii, radii, radii];

      const basis = axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

      grid(sides, rows, (u, v) => {
        const a = TAU * u;
        const b = PI * (v - 0.5);
        const x = sin(a) * cos(b);
        const y = sin(b);
        const z = cos(a) * cos(b);

        const wobble = 1 + roughness * (
          0.53 * sin(4 * x + 2 * y) * cos(5 * z - y) +
          0.29 * sin(9 * y + 3 * z) * cos(7 * x) +
          0.18 * sin(13 * z + 8 * x - 3 * y)
        );

        return local(
          center, basis,
          x * radii[0] * wobble,
          y * radii[1] * wobble,
          z * radii[2] * wobble
        );
      }, color, material);
    }

    // 回転体の輪郭は [高さ, 半径] の順。
    function lathe(origin, axis, profile, color, material, sides = 48) {
      const axes = frame(axis);

      for (let k = 0; k < profile.length - 1; k++) {
        const [h0, r0] = profile[k];
        const [h1, r1] = profile[k + 1];
        const dh = h1 - h0;
        const dr = r1 - r0;

        grid(sides, 1, (u, v) => {
          const a = TAU * u;
          const r = r0 + dr * v;
          return local(origin, axes, sin(a) * r, h0 + dh * v, cos(a) * r);
        }, color, material, u => {
          const a = TAU * u;
          return unit(local([0, 0, 0], axes, sin(a) * dh, -dr, cos(a) * dh));
        });
      }
    }

    function rod(a, b, r0, r1, color, material, sides = 12) {
      const d = sub(b, a);
      const length = Math.hypot(...d);
      lathe(a, d, [[0, 0], [0, r0], [length, r1], [length, 0]],
        color, material, sides);
    }

    function tube(path, radius, color, material, segments = 24, sides = 10) {
      const frames = [];

      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const tangent = unit(sub(
          path(min(1, t + 0.001)),
          path(max(0, t - 0.001))
        ));

        if (j === 0) {
          frames.push(frame(tangent));
        } else {
          const previous = frames[j - 1][0];
          const x = unit(sub(previous, mul(tangent, dot(previous, tangent))));
          frames.push([x, tangent, cross(x, tangent)]);
        }
      }

      grid(sides, segments, (u, v) => {
        const r = typeof radius === "function" ? radius(v) : radius;
        const axes = frames[Math.round(v * segments)];
        return local(path(v), axes, r * sin(TAU * u), 0, r * cos(TAU * u));
      }, color, material);
    }

    function terrain(x, z) {
      const d = Math.hypot(x, z);
      const amplitude = clamp((d - 2.6) / 5, 0, 1);
      return -0.015 + amplitude * (
        0.16 * sin(x * 0.73 + z * 0.43) +
        0.12 * cos(z * 0.91 - x * 0.34) +
        0.065 * sin(x * 1.7 + z * 0.61)
      );
    }

    grid(144, 144, (u, v) => {
      const x = (u - 0.5) * 64;
      const z = (0.5 - v) * 64;
      return [x, terrain(x, z), z];
    }, [0.78, 0.88, 1.0], GROUND, null, false);

    // 雪だるま
    const sx = 0.36;
    const faceAngle = -0.13;
    const bodyAxes = [
      [cos(faceAngle), 0, -sin(faceAngle)],
      [0, 1, 0],
      [sin(faceAngle), 0, cos(faceAngle)],
    ];

    function body(x, y, z) {
      return local([sx, 0, 0], bodyAxes, x, y, z);
    }

    const lower = [1.045, 0.995, 1.005];
    const middle = [0.805, 0.797, 0.785];
    const head = [0.648, 0.633, 0.635];

    ball(body(0, 0.925, 0), lower, white, SNOW, 80, 52, 0.021, bodyAxes);
    ball(body(-0.018, 2.225, 0), middle, white, SNOW, 72, 48, 0.019, bodyAxes);
    ball(body(0, 3.355, 0.015), head, white, SNOW, 72, 48, 0.015, bodyAxes);

    // 雪面と胴体の境目に積もった柔らかな雪
    for (let i = 0; i < 18; i++) {
      const a = TAU * i / 18;
      const r = 0.64 + random() * 0.12;
      ball(body(sin(a) * r, 0.015, cos(a) * r),
        [0.27 + random() * 0.15, 0.075 + random() * 0.045, 0.29],
        white, SNOW, 20, 10, 0.04);
    }

    function facePoint(x, y, lift = 0) {
      const z = head[2] * sqrt(max(0,
        1 - (x / head[0]) ** 2 - ((y - 3.355) / head[1]) ** 2
      ));
      return body(x, y, 0.015 + z + lift);
    }

    // 石の目
    for (const side of [-1, 1]) {
      const p = facePoint(side * 0.222, 3.478, 0.018);
      ball(p, [0.077, 0.087, 0.061], coal, STONE, 28, 18, 0.09, bodyAxes);
      ball(add(p, [-0.019, 0.026, 0.052]),
        0.012, [0.78, 0.89, 1.0], STONE, 12, 8);
    }

    // 小石を並べた笑顔
    for (let i = -4; i <= 4; i++) {
      const t = i / 4;
      const x = t * 0.31;
      const y = 3.135 + 0.126 * t * t;
      const r = 0.034 + random() * 0.009;
      ball(facePoint(x, y, 0.013),
        [r, r * 0.96, r * 0.82], coal, STONE, 16, 12, 0.12, bodyAxes);
    }

    // にんじんの鼻
    const noseBase = facePoint(0, 3.331, -0.028);
    const noseDirection = unit([-0.24, 0.055, 1]);

    lathe(noseBase, noseDirection, [
      [0, 0], [0, 0.087], [0.024, 0.112],
      [0.075, 0.106], [0.14, 0.095],
      [0.205, 0.074], [0.29, 0.052],
      [0.365, 0.031], [0.417, 0.012], [0.427, 0],
    ], [1.0, 0.205, 0.017], CARROT, 40);

    for (const [h, r] of [[0.092, 0.104], [0.172, 0.086], [0.263, 0.061]]) {
      lathe(noseBase, noseDirection, [
        [h - 0.004, r], [h, r + 0.002], [h + 0.005, r - 0.002],
      ], [0.69, 0.105, 0.009], CARROT, 32);
    }

    // ボタン
    for (const y of [2.48, 2.155, 1.835, 1.405, 1.015]) {
      const upper = y > 1.65;
      const radii = upper ? middle : lower;
      const cy = upper ? 2.225 : 0.925;
      const z = radii[2] * sqrt(max(0, 1 - ((y - cy) / radii[1]) ** 2));
      const p = body(upper ? -0.018 : 0, y, z + 0.013);

      ball(p, [0.073, 0.077, 0.058], coal, STONE, 24, 16, 0.08, bodyAxes);
    }

    // 枝の腕
    function branch(a, b, r0, r1) {
      const p = body(...a);
      const q = body(...b);
      rod(p, q, r0, r1, bark, WOOD, 11);
      ball(q, r1 * 1.035, bark, WOOD, 12, 8, 0.05);
    }

    for (const s of [-1, 1]) {
      const a = [s * 0.61, 2.35, -0.015];
      const b = [s * 0.99, 2.47, 0.01];
      const c = [s * 1.30, 2.74 + s * 0.06, -0.045];
      const d = [s * 1.57, 2.85 + s * 0.09, 0.018];

      branch(a, b, 0.081, 0.061);
      branch(b, c, 0.062, 0.045);
      branch(c, d, 0.047, 0.026);
      branch(d, [s * 1.75, 3.015 + s * 0.08, 0.01], 0.027, 0.012);
      branch(c, [s * 1.30, 3.025 + s * 0.07, -0.09], 0.036, 0.017);
      branch([s * 1.30, 3.025 + s * 0.07, -0.09],
        [s * 1.23, 3.15 + s * 0.065, -0.035], 0.018, 0.009);
      branch(d, [s * 1.76, 2.805 + s * 0.09, 0.105], 0.024, 0.01);

      tube(t => add(mix(body(...b), body(...c), t), [0, 0.044, 0]),
        t => 0.026 * pow(max(0, sin(PI * t)), 0.45),
        white, SNOW, 12, 8);
    }

    // マフラーの垂れた部分
    function scarfTail(side, bottom, width, offset) {
      function tailPoint(u, t) {
        const y = bottom + (2.936 - bottom) * t;
        const x = offset + side * (1 - t) * 0.105 +
          0.043 * sin(t * 4.2 + side) +
          width * sin(TAU * u) * (1 - 0.09 * t);

        const q = max(0.05,
          1 - ((x + 0.018) / 0.805) ** 2 - ((y - 2.225) / 0.797) ** 2
        );

        const z = 0.785 * sqrt(q) + 0.078 +
          0.045 * cos(TAU * u) + 0.035 * sin(5 * t + side) +
          0.16 * pow(t, 5);

        return body(x, y, z);
      }

      grid(32, 72, tailPoint, (u, v) => {
        if ((v > 0.069 && v < 0.105) || (v > 0.142 && v < 0.178)) {
          return cream;
        }
        if (v < 0.042) return darkRed;
        return red;
      }, CLOTH);

      for (let i = 0; i < 9; i++) {
        const f = (i + 0.5) / 9;
        const u = Math.asin(2 * f - 1) / TAU;
        const p = tailPoint(u, 0);
        const length = 0.071 + random() * 0.035;
        const q = add(p, [(f - 0.5) * 0.047, -length, 0.012]);
        rod(p, q, 0.012, 0.009, i % 3 === 0 ? cream : red, CLOTH, 8);
      }
    }

    scarfTail(-1, 1.99, 0.142, -0.275);
    scarfTail(1, 2.245, 0.125, -0.055);

    grid(96, 32, (u, v) => {
      const a = TAU * u;
      const b = TAU * v;
      const r = 0.577 + 0.102 * cos(b) +
        0.012 * sin(3 * a) + 0.007 * sin(9 * a + b);
      const y = 2.893 + 0.143 * sin(b) -
        0.043 * cos(a + 0.37) + 0.016 * sin(3 * a);

      return body(r * sin(a), y, r * cos(a));
    }, (u, v) => {
      const fold = 0.91 + 0.09 * cos(TAU * v * 3);
      return mul(red, fold);
    }, CLOTH);

    ball(body(-0.22, 2.835, 0.615),
      [0.185, 0.155, 0.13], red, CLOTH, 36, 24, 0.035, bodyAxes);

    // 少し傾いたシルクハット
    const hatOrigin = body(0.008, 3.829, 0);
    const hatAxis = unit([-0.125, 1, -0.045]);
    const hatAxes = frame(hatAxis);
    const hatPoint = (x, y, z) => local(hatOrigin, hatAxes, x, y, z);

    lathe(hatOrigin, hatAxis, [
      [-0.044, 0], [-0.044, 0.692],
      [-0.037, 0.75], [-0.016, 0.769],
      [0.023, 0.769], [0.044, 0.74],
      [0.052, 0.52], [0.052, 0],
    ], black, METAL, 80);

    lathe(hatOrigin, hatAxis, [
      [0.035, 0], [0.035, 0.506],
      [0.071, 0.515], [0.19, 0.493],
      [0.59, 0.471], [0.745, 0.493],
      [0.784, 0.484], [0.805, 0.452], [0.805, 0],
    ], black, METAL, 80);

    lathe(hatOrigin, hatAxis, [
      [0.085, 0.514], [0.098, 0.526],
      [0.23, 0.509], [0.246, 0.496],
    ], darkRed, CLOTH, 80);

    lathe(hatOrigin, hatAxis, [
      [0.222, 0.512], [0.232, 0.513], [0.239, 0.505],
    ], brass, METAL, 80);

    // 帽子の上に薄く積もった雪
    ball(hatPoint(-0.036, 0.802, -0.025),
      [0.447, 0.055, 0.441], white, SNOW, 56, 18, 0.036, hatAxes);

    for (let i = 0; i < 8; i++) {
      const a = -1.88 + i * 0.22;
      ball(hatPoint(0.607 * sin(a), 0.057, 0.607 * cos(a)),
        [0.103, 0.028 + random() * 0.018, 0.092],
        white, SNOW, 20, 10, 0.05, hatAxes);
    }

    // ヒイラギの飾り
    for (let i = 0; i < 3; i++) {
      const start = hatPoint(0.315, 0.177, 0.416);
      const end = hatPoint(0.46 + i * 0.053, 0.36 - i * 0.112, 0.46);
      const direction = unit(sub(end, start));

      ball(mix(start, end, 0.5),
        [0.056, Math.hypot(...sub(end, start)) * 0.61, 0.022],
        [0.026, 0.21, 0.092], NEEDLE, 20, 12, 0.13, frame(direction));
    }

    for (const [x, y] of [[0.32, 0.18], [0.386, 0.18], [0.354, 0.238]]) {
      ball(hatPoint(x, y, 0.455),
        0.042, [0.85, 0.018, 0.026], STONE, 20, 12);
    }

    // モミの木。枝葉と雪を独立した波形の立体として生成。
    function fir(x, z, scale, background = false) {
      const ground = terrain(x, z);
      const origin = [x, ground, z];

      rod(origin, [x, ground + 3.37 * scale, z],
        0.126 * scale, 0.035 * scale, bark, WOOD, 12);

      const levels = [
        [0.45, 1.055, 1.52],
        [0.98, 0.948, 1.45],
        [1.49, 0.808, 1.36],
        [1.96, 0.67, 1.24],
        [2.39, 0.535, 1.12],
        [2.77, 0.395, 1.01],
        [3.10, 0.262, 0.87],
      ];

      for (let k = 0; k < levels.length; k++) {
        const [base, radius, height] = levels[k];
        const phase = random() * TAU;
        const lobes = 10 - Math.floor(k * 0.65);
        const sides = background ? 24 : 72;
        const rows = background ? 6 : 17;

        function layer(snow) {
          const profile = snow
            ? [[0.015, 0.73], [0.018, 0.83], [0.048, 0.93],
               [0.105, 0.965], [0.185, 0.907], [0.33, 0.75],
               [0.52, 0.53], [0.74, 0.295], [0.91, 0.113], [1.01, 0]]
            : [[-0.018, 0], [-0.045, 0.72], [-0.065, 1],
               [0.035, 0.96], [0.24, 0.754], [0.53, 0.445],
               [0.8, 0.195], [1, 0]];

          grid(sides, rows + profile.length, (u, v) => {
            const a = TAU * u;
            const f = v * (profile.length - 1);
            const j = min(profile.length - 2, Math.floor(f));
            const t = f - j;

            const h = profile[j][0] * (1 - t) + profile[j + 1][0] * t;
            const r = profile[j][1] * (1 - t) + profile[j + 1][1] * t;

            const wave = 0.5 + 0.5 * cos(lobes * a + phase);
            const irregular = 0.065 * sin(3 * a + phase) +
              0.04 * sin(7 * a - phase) + 0.024 * sin(13 * a + 0.7);

            const edge = pow(r, 2.6);
            const radial = radius * r * (
              1 + irregular + edge * (0.145 * wave - 0.066)
            );

            const droop = edge * (
              0.105 * wave + 0.036 * sin(5 * a + phase)
            ) * radius;

            return [
              x + radial * sin(a) * scale,
              ground + (base + h * height - droop + (snow ? 0.064 : 0)) * scale,
              z + radial * cos(a) * scale,
            ];
          }, snow
            ? (background ? [0.58, 0.73, 0.89] : [0.86, 0.94, 1])
            : (background ? [0.023, 0.105, 0.118] : [0.018, 0.142, 0.088]),
          background ? DISTANT : (snow ? SNOW : NEEDLE));
        }

        layer(false);
        layer(true);

        if (!background) {
          for (let j = 0; j < lobes; j++) {
            const a = (TAU * j - phase) / lobes;
            const r = radius * (0.81 + 0.077 * random());
            const p = [
              x + r * sin(a) * scale,
              ground + (base + 0.096 - 0.088 * radius) * scale,
              z + r * cos(a) * scale,
            ];

            ball(p, [
              radius * 0.152 * scale,
              (0.065 + 0.044 * random()) * scale,
              radius * 0.152 * scale,
            ], white, SNOW, 16, 10, 0.07);
          }
        }
      }

      if (!background) {
        ball([x, ground + 0.04, z],
          [0.73 * scale, 0.12 * scale, 0.68 * scale],
          white, SNOW, 32, 12, 0.075);
      }
    }

    fir(-1.57, -0.72, 0.965);

    // 遠景の針葉樹林
    for (let i = 0; i < 36; i++) {
      const a = TAU * (i + random() * 0.72) / 36;
      const r = 11 + random() * 10;
      const s = 0.56 + random() * 0.79;
      fir(sin(a) * r, cos(a) * r, s, true);
    }

    // ランタン
    const lx = 1.91;
    const lz = 0.89;
    const ly = terrain(lx, lz) + 0.017;
    const lamp = [lx, ly + 0.473, lz];
    const lampBase = [lx, ly, lz];
    const up = [0, 1, 0];

    function lampPoint(x, y, z) {
      return [lx + x, ly + y, lz + z];
    }

    lathe(lampBase, up, [
      [0, 0], [0, 0.226], [0.025, 0.26],
      [0.075, 0.26], [0.108, 0.234],
      [0.14, 0.218], [0.175, 0.23], [0.186, 0],
    ], iron, METAL, 8);

    lathe(lampBase, up, [
      [0.114, 0.23], [0.128, 0.237], [0.151, 0.232],
    ], brass, METAL, 8);

    lathe(lampBase, up, [
      [0.172, 0], [0.172, 0.169],
      [0.224, 0.187], [0.62, 0.187],
      [0.686, 0.164], [0.686, 0],
    ], [1, 0.46, 0.082], GLASS, 8);

    for (let i = 0; i < 8; i++) {
      const a = TAU * i / 8;
      const x = 0.196 * sin(a);
      const z = 0.196 * cos(a);

      rod(lampPoint(x, 0.161, z), lampPoint(x, 0.686, z),
        0.018, 0.018, iron, METAL, 8);
    }

    lathe(lampBase, up, [
      [0.651, 0.193], [0.66, 0.226], [0.7, 0.236],
      [0.72, 0.28], [0.751, 0.281],
      [0.778, 0.241], [0.891, 0.106],
      [0.91, 0.091], [0.936, 0.091], [0.94, 0],
    ], iron, METAL, 8);

    lathe(lampBase, up, [
      [0.691, 0.239], [0.707, 0.248], [0.717, 0.243],
    ], brass, METAL, 8);

    ball(lampPoint(0, 0.956, 0),
      [0.058, 0.052, 0.058], brass, METAL, 24, 12);

    tube(t => {
      const a = PI * t;
      return lampPoint(0.231 * cos(a), 0.737 + 0.455 * sin(a), 0);
    }, 0.015, iron, METAL, 36, 10);

    for (const s of [-1, 1]) {
      ball(lampPoint(s * 0.231, 0.737, 0),
        0.033, brass, METAL, 16, 10);
    }

    for (let i = 0; i < 9; i++) {
      const a = TAU * i / 9;
      ball(lampPoint(0.245 * sin(a), 0.016, 0.245 * cos(a)),
        [0.104, 0.044 + random() * 0.031, 0.105],
        white, SNOW, 16, 8, 0.08);
    }

    // 雪原の小さな起伏
    for (let i = 0; i < 58; i++) {
      const a = random() * TAU;
      const d = 2.75 + random() * 6.5;
      const x = sin(a) * d;
      const z = cos(a) * d;
      const r = 0.17 + random() * 0.7;

      ball([x, terrain(x, z) - 0.028, z],
        [r, r * (0.1 + random() * 0.13), r * 0.78],
        [0.815, 0.91, 1], SNOW, 20, 10, 0.09);
    }

    function makeBuffer(data, usage) {
      const buffer = device.createBuffer({
        size: Math.ceil(data.byteLength / 4) * 4,
        usage: usage | GPUBufferUsage.COPY_DST,
      });
      device.queue.writeBuffer(buffer, 0, data);
      return buffer;
    }

    const vertexBuffer = makeBuffer(
      new Float32Array(vertices), GPUBufferUsage.VERTEX
    );
    const indexBuffer = makeBuffer(
      new Uint32Array(indices), GPUBufferUsage.INDEX
    );
    const indexCount = indices.length;

    vertices.length = 0;
    indices.length = 0;

    const vertexLayout = {
      arrayStride: 40,
      attributes: [
        { shaderLocation: 0, offset: 0, format: "float32x3" },
        { shaderLocation: 1, offset: 12, format: "float32x3" },
        { shaderLocation: 2, offset: 24, format: "float32x3" },
        { shaderLocation: 3, offset: 36, format: "float32" },
      ],
    };

    const shadowSize = 2048;
    const sampleCount = 4;

    const shadowTexture = device.createTexture({
      size: [shadowSize, shadowSize],
      format: "depth32float",
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });

    const shadowView = shadowTexture.createView();

    const shadowSampler = device.createSampler({
      compare: "less-equal",
      minFilter: "linear",
      magFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge",
    });

    // すべて vec4 に揃えて uniform のアライメントを明確にする。
    const uniformBuffer = device.createBuffer({
      size: 6 * 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const cameraWGSL = /* wgsl */ `
      struct Camera {
        eye: vec4f,
        right: vec4f,
        up: vec4f,
        forward: vec4f,
        lens: vec4f,
        lamp: vec4f,
      };

      @group(0) @binding(0) var<uniform> camera: Camera;

      fn projectWorld(p: vec3f) -> vec4f {
        let d = p - camera.eye.xyz;
        let z = dot(d, camera.forward.xyz);
        let nearZ = 0.045;
        let farZ = 85.0;
        let clipZ = farZ * (z - nearZ) / (farZ - nearZ);

        return vec4f(
          dot(d, camera.right.xyz) * camera.lens.x / camera.lens.y,
          dot(d, camera.up.xyz) * camera.lens.x,
          clipZ,
          z
        );
      }

      fn hash31(p: vec3f) -> f32 {
        var q = fract(p * 0.1031);
        q = q + vec3f(dot(q, q.yzx + vec3f(33.33)));
        return fract((q.x + q.y) * q.z);
      }

      fn noise3(p: vec3f) -> f32 {
        let i = floor(p);
        let f = fract(p);
        let w = f * f * (vec3f(3.0) - 2.0 * f);

        let a = mix(
          hash31(i),
          hash31(i + vec3f(1, 0, 0)),
          w.x
        );
        let b = mix(
          hash31(i + vec3f(0, 1, 0)),
          hash31(i + vec3f(1, 1, 0)),
          w.x
        );
        let c = mix(
          hash31(i + vec3f(0, 0, 1)),
          hash31(i + vec3f(1, 0, 1)),
          w.x
        );
        let d = mix(
          hash31(i + vec3f(0, 1, 1)),
          hash31(i + vec3f(1, 1, 1)),
          w.x
        );

        return mix(mix(a, b, w.y), mix(c, d, w.y), w.z);
      }

      fn displayColor(linearColor: vec3f) -> vec3f {
        let c = max(linearColor, vec3f(0.0));
        let mapped = c * (vec3f(1.0) + c * 0.16) / (vec3f(1.0) + c * 0.61);
        return pow(clamp(mapped, vec3f(0.0), vec3f(1.0)), vec3f(0.454545));
      }

      fn skyColor(dir: vec3f) -> vec3f {
        let h = clamp(dir.y * 1.6 + 0.12, 0.0, 1.0);
        let horizon = vec3f(0.32, 0.48, 0.69);
        let zenith = vec3f(0.026, 0.066, 0.175);
        let sky = mix(horizon, zenith, pow(h, 0.72));

        let glowDir = normalize(vec3f(-0.78, 0.29, -0.48));
        let glow = pow(max(dot(dir, glowDir), 0.0), 7.0);

        return sky + vec3f(0.23, 0.125, 0.074) * glow;
      }
    `;

    const shadowWGSL = /* wgsl */ `
      fn sunlight() -> vec3f {
        return normalize(vec3f(-0.68, 0.93, 0.51));
      }

      fn shadowPosition(p: vec3f) -> vec4f {
        let lightDir = sunlight();
        let horizontal = normalize(cross(vec3f(0, 1, 0), lightDir));
        let vertical = cross(lightDir, horizontal);
        let q = p - vec3f(0.0, 1.8, 0.0);

        return vec4f(
          dot(q, horizontal) / 6.8,
          dot(q, vertical) / 6.8,
          0.5 - dot(q, lightDir) / 24.0,
          1.0
        );
      }
    `;

    const shadowModule = device.createShaderModule({
      code: shadowWGSL + /* wgsl */ `
        @vertex
        fn vsShadow(@location(0) position: vec3f) -> @builtin(position) vec4f {
          return shadowPosition(position);
        }
      `,
    });

    const shadowPipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: {
        module: shadowModule,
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
        depthBiasSlopeScale: 1.7,
      },
    });

    const sceneModule = device.createShaderModule({
      code: cameraWGSL + shadowWGSL + /* wgsl */ `
        @group(0) @binding(1) var shadowMap: texture_depth_2d;
        @group(0) @binding(2) var shadowComparison: sampler_comparison;

        struct Surface {
          @builtin(position) clip: vec4f,
          @location(0) world: vec3f,
          @location(1) normal: vec3f,
          @location(2) color: vec3f,
          @location(3) @interpolate(flat) material: u32,
        };

        @vertex
        fn vsScene(
          @location(0) position: vec3f,
          @location(1) normal: vec3f,
          @location(2) color: vec3f,
          @location(3) material: f32
        ) -> Surface {
          var out: Surface;
          out.clip = projectWorld(position);
          out.world = position;
          out.normal = normal;
          out.color = color;
          out.material = u32(material + 0.5);
          return out;
        }

        fn visibility(p: vec3f, n: vec3f) -> f32 {
          let s = shadowPosition(p + n * 0.005);
          let uv = s.xy * vec2f(0.5, -0.5) + vec2f(0.5);

          if (any(uv < vec2f(0.002)) || any(uv > vec2f(0.998))) {
            return 1.0;
          }

          let texel = 1.0 / 2048.0;
          var total = 0.0;

          for (var y = -1; y <= 1; y = y + 1) {
            for (var x = -1; x <= 1; x = x + 1) {
              let offsetUV = vec2f(f32(x), f32(y)) * texel * 1.15;
              total += textureSampleCompareLevel(
                shadowMap, shadowComparison, uv + offsetUV, s.z - 0.00022
              );
            }
          }

          return total / 9.0;
        }

        fn sphereOcclusion(
          p: vec3f, n: vec3f, center: vec3f, radius: f32
        ) -> f32 {
          let delta = center - p;
          let d2 = max(dot(delta, delta), 0.0001);
          let facing = max(0.0, dot(n, delta) * inverseSqrt(d2));
          return facing * min(1.0, radius * radius / d2);
        }

        fn ambientOcclusion(p: vec3f, n: vec3f) -> f32 {
          var amount = 0.0;

          amount += sphereOcclusion(p, n, vec3f(0.36, 0.925, 0), 1.0);
          amount += sphereOcclusion(p, n, vec3f(0.342, 2.225, 0), 0.795);
          amount += sphereOcclusion(p, n, vec3f(0.36, 3.355, 0.015), 0.635);
          amount += sphereOcclusion(p, n, vec3f(-1.57, 0.64, -0.72), 0.81);
          amount += sphereOcclusion(p, n, camera.lamp.xyz, 0.28);

          let groundAO = exp(-max(p.y, 0.0) * 5.8) *
            (1.0 - max(n.y, 0.0));

          return clamp(1.0 - 0.64 * amount - 0.35 * groundAO, 0.23, 1.0);
        }

        @fragment
        fn fsScene(in: Surface) -> @location(0) vec4f {
          let p = in.world;
          let mat = in.material;
          let viewDelta = camera.eye.xyz - p;
          let viewDir = normalize(viewDelta);
          let distanceToEye = length(viewDelta);
          let lightDir = sunlight();

          var n = normalize(in.normal);
          var base = in.color;
          var gloss = 0.045;
          var exponent = 32.0;
          var sparkle = 0.0;
          var wrap = 0.0;

          let isSnow = mat == 0u || mat == 7u;
          let pixelWidth = max(length(dpdx(p)), length(dpdy(p)));
          let grainFade = 1.0 - smoothstep(0.008, 0.035, pixelWidth);

          if (isSnow) {
            let broad = noise3(p * 6.0);
            let grain = noise3(p * 104.0);

            let perturbation = vec3f(
              noise3(p * 79.0 + vec3f(11, 0, 3)),
              noise3(p * 79.0 + vec3f(0, 23, 9)),
              noise3(p * 79.0 + vec3f(5, 7, 37))
            ) - vec3f(0.5);

            n = normalize(n + perturbation * 0.115 * grainFade);
            base *= 0.96 + 0.056 * broad + 0.052 * (grain - 0.5) * grainFade;

            let crystal = hash31(floor(p * 146.0));
            sparkle = smoothstep(0.974, 1.0, crystal) * grainFade * 0.30;

            gloss = 0.105;
            exponent = 48.0;
            wrap = 0.14;
          } else if (mat == 1u) {
            base *= 0.72 + 0.46 * noise3(p * 60.0);
            gloss = 0.22;
            exponent = 48.0;
          } else if (mat == 2u) {
            let weave = sin(p.y * 510.0 + sin(p.x * 210.0) * 1.4) *
              sin((p.x + p.z) * 260.0);
            base *= 0.93 + 0.07 * weave * grainFade +
              0.075 * noise3(p * 125.0);
            gloss = 0.035;
            exponent = 15.0;
            wrap = 0.07;
          } else if (mat == 3u) {
            gloss = 0.32;
            exponent = 68.0;
            base *= 0.94 + 0.09 * noise3(p * 54.0);
          } else if (mat == 4u) {
            let ridges = noise3(p * vec3f(65.0, 18.0, 65.0));
            base *= 0.64 + 0.66 * ridges;
            gloss = 0.025;
          } else if (mat == 5u) {
            base *= 0.78 + 0.4 * noise3(p * 32.0);
            wrap = 0.12;
            gloss = 0.055;
          } else if (mat == 8u) {
            base *= 0.89 + 0.17 * noise3(p * 70.0);
            wrap = 0.075;
            gloss = 0.065;
          }

          let ndl = dot(n, lightDir);
          let diffuse = max(0.0, (ndl + wrap) / (1.0 + wrap));
          let shade = visibility(p, n);
          let ao = ambientOcclusion(p, n);
          let hemi = clamp(n.y * 0.5 + 0.5, 0.0, 1.0);

          let skyLight = mix(
            vec3f(0.145, 0.205, 0.295),
            vec3f(0.365, 0.49, 0.705),
            hemi
          );

          let bounce = vec3f(0.12, 0.153, 0.195) *
            max(0.0, -n.y) * exp(-max(p.y, 0.0) * 0.38);

          let direct = vec3f(1.08, 0.91, 0.735) * diffuse * shade;
          let halfway = normalize(viewDir + lightDir);
          let specular = pow(max(dot(n, halfway), 0.0), exponent) *
            gloss * shade * max(ndl, 0.0);

          let fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 4.0);
          let rimDir = normalize(vec3f(0.52, 0.61, -0.75));
          let rim = fresnel * max(dot(n, rimDir), 0.0);

          var result = base * ((skyLight + bounce) * ao + direct);
          result += vec3f(1.0, 0.91, 0.78) * specular;
          result += vec3f(0.32, 0.52, 0.83) * rim *
            select(0.14, 0.46, isSnow || mat == 3u);

          if (isSnow) {
            result += vec3f(1.0, 0.98, 0.89) * sparkle * diffuse * shade;
          }

          if (mat == 3u) {
            result += vec3f(0.045, 0.083, 0.145) * fresnel;
          }

          // ランタンからの暖色の局所照明
          let lampVector = camera.lamp.xyz - p;
          let lampDistance2 = max(dot(lampVector, lampVector), 0.0001);
          let lampDir = lampVector * inverseSqrt(lampDistance2);
          let lampDiffuse = max(dot(n, lampDir), 0.0);

          let falloff = 1.0 / (1.0 + 4.8 * lampDistance2);
          let warm = vec3f(1.0, 0.365, 0.075) * camera.lamp.w;

          result += base * warm * falloff * (lampDiffuse * 2.35 + 0.15);

          let lampHalf = normalize(lampDir + viewDir);
          result += warm * falloff * gloss * 1.8 *
            pow(max(dot(n, lampHalf), 0.0), exponent);

          if (mat == 6u) {
            let h = (p.y - camera.lamp.y) * 4.0;
            let centerGlow = exp(-h * h * 1.75);
            let edge = pow(max(dot(n, viewDir), 0.0), 0.6);

            result = mix(
              vec3f(1.65, 0.27, 0.025),
              vec3f(4.8, 2.45, 0.56),
              centerGlow * 0.74 + edge * 0.24
            ) * camera.lamp.w;
          }

          if (mat == 7u) {
            let bodyDistance = length(p.xz - vec2f(0.36, 0.0));
            let treeDistance = length(p.xz - vec2f(-1.57, -0.72));
            let lanternDistance = length(p.xz - camera.lamp.xz);

            result *= 1.0 - 0.32 * exp(-bodyDistance * bodyDistance * 1.65);
            result *= 1.0 - 0.29 * exp(-treeDistance * treeDistance * 1.65);
            result *= 1.0 - 0.32 * exp(-lanternDistance * lanternDistance * 14.0);
          }

          let fogDistance = max(distanceToEye - 8.0, 0.0);
          var fog = 1.0 - exp(-0.0054 * fogDistance * fogDistance);

          if (mat == 9u) {
            fog = max(fog, 0.48);
          }

          let atmosphere = skyColor(-viewDir) * vec3f(0.91, 0.97, 1.0);
          result = mix(result, atmosphere, clamp(fog, 0.0, 0.985));

          return vec4f(displayColor(result), 1.0);
        }
      `,
    });

    const scenePipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: {
        module: sceneModule,
        entryPoint: "vsScene",
        buffers: [vertexLayout],
      },
      fragment: {
        module: sceneModule,
        entryPoint: "fsScene",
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
    });

    const sceneGroup = device.createBindGroup({
      layout: scenePipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuffer } },
        { binding: 1, resource: shadowView },
        { binding: 2, resource: shadowSampler },
      ],
    });

    // 空、星、遠くの薄い雲
    const skyModule = device.createShaderModule({
      code: cameraWGSL + /* wgsl */ `
        struct SkyVertex {
          @builtin(position) clip: vec4f,
          @location(0) screen: vec2f,
        };

        @vertex
        fn vsSky(@builtin(vertex_index) index: u32) -> SkyVertex {
          let positions = array<vec2f, 3>(
            vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3)
          );

          var out: SkyVertex;
          out.screen = positions[index];
          out.clip = vec4f(out.screen, 1.0, 1.0);
          return out;
        }

        @fragment
        fn fsSky(in: SkyVertex) -> @location(0) vec4f {
          let dir = normalize(
            camera.forward.xyz +
            camera.right.xyz * in.screen.x * camera.lens.y / camera.lens.x +
            camera.up.xyz * in.screen.y / camera.lens.x
          );

          var sky = skyColor(dir);

          let cloudP = dir * vec3f(4.0, 11.0, 4.0);
          let cloud = noise3(cloudP) * 0.7 + noise3(cloudP * 2.1) * 0.3;
          sky += vec3f(0.07, 0.085, 0.10) *
            smoothstep(0.43, 0.81, cloud) *
            (1.0 - smoothstep(0.02, 0.52, dir.y));

          let starP = dir * 175.0;
          let cell = floor(starP);
          let q = fract(starP) - vec3f(0.5);
          let luminosity = hash31(cell);
          let star = (1.0 - smoothstep(0.018, 0.13, length(q))) *
            smoothstep(0.941, 0.999, luminosity);

          sky += vec3f(0.85, 0.92, 1.0) * star *
            smoothstep(0.01, 0.34, dir.y);

          return vec4f(displayColor(sky), 1.0);
        }
      `,
    });

    const skyPipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: { module: skyModule, entryPoint: "vsSky" },
      fragment: {
        module: skyModule,
        entryPoint: "fsSky",
        targets: [{ format }],
      },
      primitive: { topology: "triangle-list" },
      depthStencil: {
        format: "depth24plus",
        depthWriteEnabled: false,
        depthCompare: "always",
      },
      multisample: { count: sampleCount },
    });

    const skyGroup = device.createBindGroup({
      layout: skyPipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
    });

    // 降り続く雪とランタンの光暈
    const particleModule = device.createShaderModule({
      code: cameraWGSL + /* wgsl */ `
        struct ParticleVertex {
          @builtin(position) clip: vec4f,
          @location(0) uv: vec2f,
          @location(1) tint: vec4f,
          @location(2) @interpolate(flat) kind: u32,
        };

        @vertex
        fn vsParticle(
          @builtin(vertex_index) index: u32,
          @builtin(instance_index) instance: u32
        ) -> ParticleVertex {
          let corners = array<vec2f, 6>(
            vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1),
            vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1)
          );

          let uv = corners[index];
          let time = camera.lens.z;

          var out: ParticleVertex;
          out.uv = uv;
          out.kind = 0u;

          var p: vec3f;
          var radius: f32;

          if (instance == 0u) {
            out.kind = 1u;
            p = camera.lamp.xyz - camera.forward.xyz * 0.255;
            radius = 0.71;
            out.tint = vec4f(1.0, 0.43, 0.105, 0.42 * camera.lamp.w);
          } else {
            let id = f32(instance);
            let a = hash31(vec3f(id, 12.1, 5.9));
            let b = hash31(vec3f(id, 43.7, 17.3));
            let c = hash31(vec3f(id, 8.3, 93.2));
            let d = hash31(vec3f(id, 31.7, 26.5));

            let fall = 0.17 + 0.25 * d;
            let y = fract(c - time * fall / 8.0) * 8.0;
            let drift = time * 0.32 + id * 1.713;

            p = vec3f(
              (a - 0.5) * 17.0 + 0.17 * sin(drift) + 0.06 * sin(y * 2.0),
              y,
              (b - 0.5) * 17.0 + 0.13 * cos(drift * 0.83)
            );

            radius = 0.006 + 0.015 * d * d;

            let distanceToEye = length(p - camera.eye.xyz);
            let fade = smoothstep(1.4, 3.7, distanceToEye) *
              (1.0 - smoothstep(13.0, 19.0, distanceToEye)) *
              smoothstep(0.0, 0.21, y);

            let lampGlow = exp(-length(p - camera.lamp.xyz) * 1.7);
            let tint = mix(vec3f(0.78, 0.89, 1.0),
                           vec3f(1.0, 0.66, 0.29), lampGlow);

            out.tint = vec4f(tint, (0.35 + 0.48 * d) * fade);
          }

          let world = p + radius *
            (camera.right.xyz * uv.x + camera.up.xyz * uv.y);

          out.clip = projectWorld(world);
          return out;
        }

        @fragment
        fn fsParticle(in: ParticleVertex) -> @location(0) vec4f {
          let r2 = dot(in.uv, in.uv);

          if (r2 > 1.0) {
            discard;
          }

          var alpha = 1.0 - smoothstep(0.07, 1.0, r2);

          if (in.kind == 1u) {
            alpha = (exp(-6.0 * r2) * 0.58 + exp(-23.0 * r2) * 0.42) *
              (1.0 - smoothstep(0.65, 1.0, r2));
          }

          return vec4f(in.tint.rgb, in.tint.a * alpha);
        }
      `,
    });

    const particlePipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: {
        module: particleModule,
        entryPoint: "vsParticle",
      },
      fragment: {
        module: particleModule,
        entryPoint: "fsParticle",
        targets: [{
          format,
          blend: {
            color: {
              operation: "add",
              srcFactor: "src-alpha",
              dstFactor: "one",
            },
            alpha: {
              operation: "add",
              srcFactor: "zero",
              dstFactor: "one",
            },
          },
        }],
      },
      primitive: { topology: "triangle-list" },
      depthStencil: {
        format: "depth24plus",
        depthWriteEnabled: false,
        depthCompare: "less-equal",
      },
      multisample: { count: sampleCount },
    });

    const particleGroup = device.createBindGroup({
      layout: particlePipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
    });

    // 静的なシーンなのでシャドウマップは一度だけ描画する。
    {
      const encoder = device.createCommandEncoder();

      const pass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView,
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "store",
        },
      });

      pass.setPipeline(shadowPipeline);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.setIndexBuffer(indexBuffer, "uint32");
      pass.drawIndexed(indexCount);
      pass.end();

      device.queue.submit([encoder.finish()]);
    }

    let colorTexture = null;
    let depthTexture = null;
    let colorView = null;
    let depthView = null;
    let aspect = 1;

    function resize() {
      const limit = device.limits.maxTextureDimension2D;
      const ratio = min(window.devicePixelRatio || 1, 2);
      const width = max(1, min(limit, Math.round(canvas.clientWidth * ratio)));
      const height = max(1, min(limit, Math.round(canvas.clientHeight * ratio)));

      if (colorTexture && canvas.width === width && canvas.height === height) {
        return;
      }

      canvas.width = width;
      canvas.height = height;
      aspect = width / height;

      colorTexture?.destroy();
      depthTexture?.destroy();

      colorTexture = device.createTexture({
        size: [width, height],
        sampleCount,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });

      depthTexture = device.createTexture({
        size: [width, height],
        sampleCount,
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });

      colorView = colorTexture.createView();
      depthView = depthTexture.createView();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    // 軌道カメラ
    let yaw = 0.175;
    let pitch = 0.135;
    let zoom = 1;
    let desiredYaw = yaw;
    let desiredPitch = pitch;
    let desiredZoom = zoom;

    const pointers = new Map();
    let pinchDistance = 0;

    function pointerDistance() {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    canvas.addEventListener("pointerdown", event => {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      if (pointers.size === 2) pinchDistance = pointerDistance();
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
        const speed = 5.1 / max(320, min(canvas.clientWidth, canvas.clientHeight));

        desiredYaw -= dx * speed;
        desiredPitch = clamp(desiredPitch + dy * speed, -0.075, 1.32);
      } else if (pointers.size === 2) {
        const currentDistance = pointerDistance();

        if (pinchDistance > 0 && currentDistance > 0) {
          desiredZoom = clamp(
            desiredZoom * pinchDistance / currentDistance,
            0.43,
            2.1
          );
        }

        pinchDistance = currentDistance;
      }
    });

    function releasePointer(event) {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinchDistance = 0;
      if (pointers.size === 0) canvas.style.cursor = "grab";
    }

    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);
    canvas.addEventListener("lostpointercapture", releasePointer);

    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const delta = event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);

      desiredZoom = clamp(desiredZoom * Math.exp(delta * 0.0011), 0.43, 2.1);
    }, { passive: false });

    canvas.addEventListener("dblclick", () => {
      desiredYaw = 0.175;
      desiredPitch = 0.135;
      desiredZoom = 1;
    });

    const uniforms = new Float32Array(24);
    const focus = [-0.055, 2.305, 0];
    const startTime = performance.now();
    let previousTime = startTime;

    function render(now) {
      if (!running) return;

      const time = (now - startTime) * 0.001;
      const dt = min(0.1, (now - previousTime) * 0.001);
      previousTime = now;

      const easing = 1 - Math.exp(-16 * dt);
      yaw += (desiredYaw - yaw) * easing;
      pitch += (desiredPitch - pitch) * easing;
      zoom += (desiredZoom - zoom) * easing;

      const verticalFov = 32.5 * PI / 180;
      const focalLength = 1 / Math.tan(verticalFov * 0.5);

      const fitHeight = 2.755;
      const fitWidth = 2.79;
      const distance = (
        max(fitHeight, fitWidth / aspect) * focalLength + 0.43
      ) * zoom;

      const orbit = [
        sin(yaw) * cos(pitch),
        sin(pitch),
        cos(yaw) * cos(pitch),
      ];

      const eye = add(focus, mul(orbit, distance));
      const forward = unit(sub(focus, eye));
      const right = unit(cross(forward, up));
      const cameraUp = cross(right, forward);

      const flicker = 1.0 +
        0.025 * sin(time * 4.9) +
        0.014 * sin(time * 8.7 + 1.2) +
        0.009 * sin(time * 13.1);

      uniforms.set([...eye, 1], 0);
      uniforms.set([...right, 0], 4);
      uniforms.set([...cameraUp, 0], 8);
      uniforms.set([...forward, 0], 12);
      uniforms.set([focalLength, aspect, time, 0], 16);
      uniforms.set([...lamp, flicker], 20);

      device.queue.writeBuffer(uniformBuffer, 0, uniforms);

      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: colorView,
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: { r: 0.04, g: 0.09, b: 0.19, a: 1 },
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

      pass.setPipeline(skyPipeline);
      pass.setBindGroup(0, skyGroup);
      pass.draw(3);

      pass.setPipeline(scenePipeline);
      pass.setBindGroup(0, sceneGroup);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.setIndexBuffer(indexBuffer, "uint32");
      pass.drawIndexed(indexCount);

      pass.setPipeline(particlePipeline);
      pass.setBindGroup(0, particleGroup);
      pass.draw(6, 1251);

      pass.end();
      device.queue.submit([encoder.finish()]);
      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  } catch (error) {
    console.error(error);
    showError(
      "WebGPU の初期化またはシェーダーの作成に失敗しました。\n" +
      (error instanceof Error ? error.message : String(error))
    );
  }
})();
