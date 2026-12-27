(async () => {
  "use strict";

  const canvas = document.getElementById("gpu");

  Object.assign(document.documentElement.style, {
    width: "100%",
    height: "100%",
    margin: "0",
    overflow: "hidden",
  });

  Object.assign(document.body.style, {
    width: "100%",
    height: "100%",
    margin: "0",
    overflow: "hidden",
    background: "#bce5e9",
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
    panel.textContent = message;

    Object.assign(panel.style, {
      position: "fixed",
      inset: "0",
      display: "grid",
      placeItems: "center",
      padding: "32px",
      boxSizing: "border-box",
      color: "#244653",
      background: "#e2f4f5",
      fontFamily: "sans-serif",
      fontSize: "16px",
      lineHeight: "1.8",
      textAlign: "center",
      whiteSpace: "pre-wrap",
    });

    document.body.appendChild(panel);
  }

  if (!navigator.gpu) {
    showError(
      "このブラウザーでは WebGPU を利用できません。\n" +
      "WebGPU 対応ブラウザーで、HTTPS または localhost から開いてください。"
    );
    return;
  }

  try {
    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    });

    if (!adapter) {
      throw new Error("WebGPU 対応の GPU が見つかりませんでした。");
    }

    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");

    if (!context) {
      throw new Error("WebGPU の描画コンテキストを作成できませんでした。");
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    const sampleCount = 4;

    context.configure({
      device,
      format,
      alphaMode: "opaque",
    });

    // ------------------------------------------------------------
    // ベクトル演算
    // ------------------------------------------------------------

    const PI = Math.PI;
    const TAU = PI * 2;

    const add = (a, b) => [
      a[0] + b[0],
      a[1] + b[1],
      a[2] + b[2],
    ];

    const sub = (a, b) => [
      a[0] - b[0],
      a[1] - b[1],
      a[2] - b[2],
    ];

    const mul = (a, s) => [
      a[0] * s,
      a[1] * s,
      a[2] * s,
    ];

    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];

    function normalize(a) {
      const length = Math.hypot(a[0], a[1], a[2]);
      return length > 1e-12 ? mul(a, 1 / length) : [0, 0, 1];
    }

    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

    function bezier(a, b, c, d, t) {
      const s = 1 - t;
      return a.map((v, i) =>
        s * s * s * v +
        3 * s * s * t * b[i] +
        3 * s * t * t * c[i] +
        t * t * t * d[i]
      );
    }

    // ------------------------------------------------------------
    // メッシュ生成
    //
    // 頂点: position.xyz / normal.xyz / uv.xy / material
    // ------------------------------------------------------------

    const vertices = [];
    const indices = [];

    const HEAD = 0;
    const EAR = 1;
    const EYE = 2;
    const NOSE = 3;
    const MOUTH = 4;
    const WHISKER = 5;

    function surface(nu, nv, material, evaluate, flip = false) {
      const base = vertices.length / 9;
      const epsilon = 0.0001;

      for (let j = 0; j <= nv; j++) {
        const v = j / nv;

        for (let i = 0; i <= nu; i++) {
          const u = i / nu;
          const point = evaluate(u, v);

          // 極点では少し内側の接線から法線を計算する。
          const w = clamp(v, epsilon * 2, 1 - epsilon * 2);

          const du = sub(
            evaluate(u + epsilon, w).p,
            evaluate(u - epsilon, w).p
          );

          const dv = sub(
            evaluate(u, w + epsilon).p,
            evaluate(u, w - epsilon).p
          );

          let normal = normalize(cross(du, dv));
          if (flip) normal = mul(normal, -1);

          vertices.push(
            ...point.p,
            ...normal,
            point.uv[0],
            point.uv[1],
            material
          );
        }
      }

      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const a = base + j * (nu + 1) + i;
          const b = a + 1;
          const c = a + nu + 1;
          const d = c + 1;

          if (flip) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }
    }

    // ------------------------------------------------------------
    // 丸みのある頭部
    // ------------------------------------------------------------

    const headY = -0.12;
    const headRX = 1.25;
    const headRY = 1.13;
    const headRZ = 0.96;

    function cheekScale(y) {
      return 1 + 0.075 * Math.exp(-((y + 0.25) ** 2) / 0.22);
    }

    function faceZ(x, y) {
      const h = (y - headY) / headRY;
      const w = x / (headRX * cheekScale(h));
      return headRZ * Math.sqrt(Math.max(0, 1 - h * h - w * w));
    }

    surface(160, 112, HEAD, (u, v) => {
      const longitude = u * TAU;
      const latitude = (v - 0.5) * PI;
      const h = Math.sin(latitude);
      const r = Math.cos(latitude);

      return {
        p: [
          headRX * cheekScale(h) * r * Math.sin(longitude),
          headY + headRY * h,
          headRZ * r * Math.cos(longitude),
        ],
        uv: [u, v],
      };
    });

    // ------------------------------------------------------------
    // 丸い三角形の輪郭を持つ閉曲面
    // ------------------------------------------------------------

    function outlinePoint(segments, u) {
      const t = ((u % 1) + 1) % 1;
      const k = t * segments.length;
      const i = Math.min(Math.floor(k), segments.length - 1);
      return bezier(...segments[i], k - i);
    }

    const earOutline = [
      [
        [1.245, 0.25],
        [1.285, 0.54],
        [1.235, 1.13],
        [1.165, 1.35],
      ],
      [
        [1.165, 1.35],
        [1.13, 1.465],
        [1.045, 1.49],
        [0.945, 1.425],
      ],
      [
        [0.945, 1.425],
        [0.725, 1.295],
        [0.39, 0.985],
        [0.235, 0.65],
      ],
      [
        [0.235, 0.65],
        [0.115, 0.39],
        [0.395, 0.14],
        [0.715, 0.09],
      ],
      [
        [0.715, 0.09],
        [1.01, 0.04],
        [1.215, 0.06],
        [1.245, 0.25],
      ],
    ];

    for (const side of [-1, 1]) {
      surface(120, 64, EAR, (u, v) => {
        const edge = outlinePoint(earOutline, u);
        const angle = (v - 0.5) * PI;
        const r = Math.cos(angle);
        const depth = Math.sin(angle);

        const x = 0.87 + (edge[0] - 0.87) * r;
        const y = 0.79 + (edge[1] - 0.79) * r;

        // 前面をわずかにくぼませ、内耳の縁に厚みを持たせる。
        const recess = depth > 0
          ? 0.105 * Math.exp(-((r / 0.57) ** 4))
          : 0;

        const z =
          0.005 +
          0.53 * depth -
          0.065 * (y - 0.79) -
          recess;

        return {
          p: [side * x, y, z],
          uv: [r, depth],
        };
      }, side < 0);
    }

    // ------------------------------------------------------------
    // 黒いガラス玉のような目
    // ------------------------------------------------------------

    for (const side of [-1, 1]) {
      surface(88, 56, EYE, (u, v) => {
        const a = u * TAU;
        const b = (v - 0.5) * PI;

        const nx = Math.cos(b) * Math.sin(a);
        const ny = Math.sin(b);
        const nz = Math.cos(b) * Math.cos(a);

        const x = side * 0.505 + 0.164 * nx;
        const y = 0.005 + 0.205 * ny;
        const z = faceZ(x, y) + 0.017 + 0.135 * nz;

        return {
          p: [x, y, z],
          uv: [nx, ny],
        };
      });
    }

    // ------------------------------------------------------------
    // ピンク色の立体的な逆三角形の鼻
    // ------------------------------------------------------------

    const noseOutline = [
      [
        [0, -0.34],
        [0.032, -0.34],
        [0.115, -0.261],
        [0.129, -0.224],
      ],
      [
        [0.129, -0.224],
        [0.15, -0.164],
        [0.085, -0.15],
        [0, -0.15],
      ],
      [
        [0, -0.15],
        [-0.085, -0.15],
        [-0.15, -0.164],
        [-0.129, -0.224],
      ],
      [
        [-0.129, -0.224],
        [-0.115, -0.261],
        [-0.032, -0.34],
        [0, -0.34],
      ],
    ];

    surface(80, 40, NOSE, (u, v) => {
      const edge = outlinePoint(noseOutline, u);
      const angle = (v - 0.5) * PI;
      const r = Math.cos(angle);

      const x = edge[0] * r;
      const y = -0.225 + (edge[1] + 0.225) * r;
      const z = faceZ(x, y) + 0.028 + 0.092 * Math.sin(angle);

      return {
        p: [x, y, z],
        uv: [x / 0.14, (y + 0.225) / 0.1],
      };
    });

    // ------------------------------------------------------------
    // 両端が丸い立体チューブ
    // ------------------------------------------------------------

    function tube(material, curve, radius, segments = 64, sides = 16) {
      const capSteps = 8;
      const total = segments + capSteps * 2;

      surface(sides, total, material, (u, v) => {
        const step = v * total - capSteps;
        const t = clamp(step / segments, 0, 1);

        const center = curve(t);
        const tangent = normalize(sub(
          curve(Math.min(1, t + 0.0001)),
          curve(Math.max(0, t - 0.0001))
        ));

        const axisA = normalize(cross(tangent, [0, 0, 1]));
        const axisB = normalize(cross(tangent, axisA));

        const a = u * TAU;
        let r = radius(t);
        let offset = 0;

        if (step < 0) {
          const angle = step / capSteps * PI * 0.5;
          offset = r * Math.sin(angle);
          r *= Math.cos(angle);
        } else if (step > segments) {
          const angle = (step - segments) / capSteps * PI * 0.5;
          offset = r * Math.sin(angle);
          r *= Math.cos(angle);
        }

        const radial = add(
          mul(axisA, Math.cos(a)),
          mul(axisB, Math.sin(a))
        );

        return {
          p: add(add(center, mul(tangent, offset)), mul(radial, r)),
          uv: [u, t],
        };
      });
    }

    // ------------------------------------------------------------
    // にっこりした口
    // ------------------------------------------------------------

    function smileCurve(points) {
      return t => {
        const [x, y] = bezier(...points, t);
        return [x, y, faceZ(x, y) + 0.024];
      };
    }

    tube(
      MOUTH,
      smileCurve([
        [0, -0.295],
        [0, -0.33],
        [0, -0.365],
        [0, -0.398],
      ]),
      () => 0.024,
      24
    );

    for (const side of [-1, 1]) {
      tube(
        MOUTH,
        smileCurve([
          [0, -0.39],
          [side * 0.056, -0.536],
          [side * 0.245, -0.56],
          [side * 0.342, -0.392],
        ]),
        t => 0.026 - 0.007 * t,
        64
      );
    }

    // ------------------------------------------------------------
    // 左右3本ずつのひげ
    // ------------------------------------------------------------

    const whiskers = [
      [
        [0.755, -0.23],
        [1.01, -0.17],
        [1.355, -0.065],
        [1.605, -0.052],
      ],
      [
        [0.785, -0.375],
        [1.055, -0.355],
        [1.385, -0.36],
        [1.65, -0.4],
      ],
      [
        [0.745, -0.515],
        [1.005, -0.56],
        [1.32, -0.66],
        [1.535, -0.775],
      ],
    ];

    for (const side of [-1, 1]) {
      for (const points of whiskers) {
        const rootZ = faceZ(points[0][0], points[0][1]) + 0.025;

        const curve = t => {
          const [x, y] = bezier(...points, t);

          const z =
            rootZ -
            0.19 * t -
            0.055 * t * t +
            0.035 * Math.sin(PI * t);

          return [side * x, y, z];
        };

        tube(
          WHISKER,
          curve,
          t => 0.0225 * (1 - 0.54 * t),
          56,
          12
        );
      }
    }

    // ------------------------------------------------------------
    // GPU バッファ
    // ------------------------------------------------------------

    function uploadBuffer(data, usage) {
      const buffer = device.createBuffer({
        size: Math.ceil(data.byteLength / 4) * 4,
        usage,
        mappedAtCreation: true,
      });

      new data.constructor(buffer.getMappedRange()).set(data);
      buffer.unmap();

      return buffer;
    }

    const vertexBuffer = uploadBuffer(
      new Float32Array(vertices),
      GPUBufferUsage.VERTEX
    );

    const indexBuffer = uploadBuffer(
      new Uint32Array(indices),
      GPUBufferUsage.INDEX
    );

    const indexCount = indices.length;

    // 5個の vec4<f32>。各メンバーを16バイト境界に配置する。
    const uniformData = new Float32Array(20);

    const uniformBuffer = device.createBuffer({
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // ------------------------------------------------------------
    // WGSL
    // ------------------------------------------------------------

    const shader = device.createShaderModule({
      label: "Golden kitten",
      code: /* wgsl */ `
        struct Camera {
          right: vec4<f32>,
          up: vec4<f32>,
          back: vec4<f32>,
          target: vec4<f32>,
          projection: vec4<f32>,
        };

        @group(0) @binding(0)
        var<uniform> camera: Camera;

        struct VertexInput {
          @location(0) position: vec3<f32>,
          @location(1) normal: vec3<f32>,
          @location(2) uv: vec2<f32>,
          @location(3) material: f32,
        };

        struct VertexOutput {
          @builtin(position) position: vec4<f32>,
          @location(0) worldPosition: vec3<f32>,
          @location(1) worldNormal: vec3<f32>,
          @location(2) uv: vec2<f32>,
          @location(3) @interpolate(flat) material: u32,
        };

        @vertex
        fn vertexMain(input: VertexInput) -> VertexOutput {
          var out: VertexOutput;

          let p = input.position - camera.target.xyz;
          let x = dot(p, camera.right.xyz);
          let y = dot(p, camera.up.xyz);
          let z = camera.target.w - dot(p, camera.back.xyz);

          let aspect = camera.projection.x;
          let tanHalf = camera.projection.y;
          let nearPlane = camera.projection.z;
          let farPlane = camera.projection.w;

          out.position = vec4<f32>(
            x / (aspect * tanHalf),
            y / tanHalf,
            farPlane * (z - nearPlane) / (farPlane - nearPlane),
            z
          );

          out.worldPosition = input.position;
          out.worldNormal = input.normal;
          out.uv = input.uv;
          out.material = u32(input.material + 0.5);

          return out;
        }

        fn square(x: f32) -> f32 {
          return x * x;
        }

        fn gaussian(p: vec2<f32>, size: vec2<f32>) -> f32 {
          let q = p / size;
          return exp(-dot(q, q));
        }

        fn circleMask(p: vec2<f32>, radius: f32, softness: f32) -> f32 {
          return 1.0 - smoothstep(
            radius - softness,
            radius + softness,
            length(p)
          );
        }

        fn specularLight(
          n: vec3<f32>,
          v: vec3<f32>,
          l: vec3<f32>,
          power: f32
        ) -> f32 {
          let h = normalize(v + l);
          return pow(max(dot(n, h), 0.0), power);
        }

        // 額から頭頂部へ回り込む、先端の丸い3本の縞。
        fn foreheadStripe(
          p: vec3<f32>,
          centerX: f32,
          lower: f32,
          upper: f32,
          width: f32,
          lean: f32
        ) -> f32 {
          let angle = atan2(
            (p.y + 0.12) / 1.13,
            p.z / 0.96
          );

          let t = clamp((angle - lower) / (upper - lower), 0.0, 1.0);
          let spine = centerX + lean * sin(t * 2.25);
          let stripeWidth = width * (0.71 + 0.29 * sin(t * 3.141593));

          let q = vec2<f32>(
            (p.x - spine) / stripeWidth,
            (angle - clamp(angle, lower, upper)) / 0.105
          );

          let edge = length(q);

          return 1.0 - smoothstep(0.94, 1.06, edge);
        }

        fn headColor(p: vec3<f32>) -> vec3<f32> {
          let front = smoothstep(0.12, 0.66, p.z);
          let x = abs(p.x);

          let gold = vec3<f32>(1.0, 0.635, 0.035);
          let yellow = vec3<f32>(1.0, 0.815, 0.115);

          var color = mix(
            gold,
            yellow,
            smoothstep(-1.15, 0.72, p.y) * 0.66 + 0.23
          );

          // 口元は淡いクリーム色にする。
          let muzzle = gaussian(
            vec2<f32>(x - 0.205, p.y + 0.395),
            vec2<f32>(0.365, 0.275)
          );

          let chin = gaussian(
            vec2<f32>(p.x, p.y + 0.66),
            vec2<f32>(0.54, 0.33)
          );

          color = mix(
            color,
            vec3<f32>(1.0, 0.905, 0.57),
            min(0.75, muzzle * 0.62 + chin * 0.28) * front
          );

          // 頬の柔らかい赤み。
          let blush = gaussian(
            vec2<f32>(x - 0.78, p.y + 0.275),
            vec2<f32>(0.245, 0.14)
          );

          color = mix(
            color,
            vec3<f32>(1.0, 0.40, 0.235),
            blush * 0.34 * front
          );

          let stripe0 = foreheadStripe(
            p, 0.0, 0.54, 1.79, 0.114, 0.0
          );

          let stripe1 = foreheadStripe(
            p, -0.325, 0.66, 1.69, 0.102, -0.092
          );

          let stripe2 = foreheadStripe(
            p, 0.325, 0.66, 1.69, 0.102, 0.092
          );

          let stripes = max(stripe0, max(stripe1, stripe2));

          let orange = mix(
            vec3<f32>(0.96, 0.29, 0.025),
            vec3<f32>(1.0, 0.455, 0.035),
            smoothstep(0.28, 1.0, p.y)
          );

          color = mix(color, orange, stripes);

          // 目、鼻、耳の付け根に落ちる柔らかな接触陰影。
          let eyeShadow = gaussian(
            vec2<f32>(x - 0.505, p.y + 0.026),
            vec2<f32>(0.205, 0.244)
          );

          let noseShadow = gaussian(
            vec2<f32>(p.x, p.y + 0.285),
            vec2<f32>(0.16, 0.115)
          );

          let earShadow = gaussian(
            vec2<f32>(x - 0.87, p.y - 0.72),
            vec2<f32>(0.32, 0.24)
          );

          let occlusion = front * (
            0.235 * eyeShadow +
            0.19 * noseShadow
          ) + 0.12 * earShadow;

          color *= vec3<f32>(1.0) -
            occlusion * vec3<f32>(0.45, 0.78, 0.92);

          return color;
        }

        fn earColor(uv: vec2<f32>, p: vec3<f32>) -> vec3<f32> {
          let r = uv.x;
          let front = smoothstep(0.03, 0.34, uv.y);

          let outside = mix(
            vec3<f32>(1.0, 0.57, 0.045),
            vec3<f32>(1.0, 0.785, 0.105),
            smoothstep(0.25, 1.4, p.y)
          );

          let pink = mix(
            vec3<f32>(1.0, 0.565, 0.585),
            vec3<f32>(0.91, 0.235, 0.285),
            smoothstep(0.12, 0.76, r)
          );

          let inner = (1.0 - smoothstep(0.635, 0.675, r)) * front;
          let rimShadow = exp(-square((r - 0.642) / 0.053)) * front;

          var color = mix(outside, pink, inner);
          color *= 1.0 - 0.105 * rimShadow;

          let root = 1.0 - smoothstep(0.22, 0.87, p.y);
          color *= 1.0 - 0.13 * root;

          return color;
        }

        fn eyeColor(
          n: vec3<f32>,
          v: vec3<f32>,
          uv: vec2<f32>,
          lightDir: vec3<f32>
        ) -> vec3<f32> {
          let facing = max(dot(n, v), 0.0);
          let fresnel = pow(1.0 - facing, 3.0);

          let reflected = reflect(-v, n);
          let sky = smoothstep(-0.15, 0.95, reflected.y);

          var color = mix(
            vec3<f32>(0.018, 0.012, 0.022),
            vec3<f32>(0.105, 0.075, 0.085),
            smoothstep(0.15, -0.95, uv.y)
          );

          color += vec3<f32>(0.075, 0.09, 0.115) * sky;
          color += vec3<f32>(0.12, 0.15, 0.18) * fresnel;

          let shine = specularLight(n, v, lightDir, 110.0);
          color += vec3<f32>(0.52, 0.56, 0.60) * shine;

          // 大小のキャッチライトを曲面上に配置する。
          let largeGlow = gaussian(
            uv - vec2<f32>(-0.29, 0.36),
            vec2<f32>(0.29, 0.245)
          );

          let largeSpot = circleMask(
            (uv - vec2<f32>(-0.29, 0.36)) *
              vec2<f32>(1.0, 1.18),
            0.207,
            0.016
          );

          let smallSpot = circleMask(
            (uv - vec2<f32>(0.275, -0.225)) *
              vec2<f32>(1.0, 1.2),
            0.084,
            0.012
          );

          color += vec3<f32>(0.16, 0.18, 0.20) * largeGlow;
          color = mix(color, vec3<f32>(1.0, 0.995, 0.965), largeSpot);
          color = mix(color, vec3<f32>(0.91, 0.97, 1.0), smallSpot);

          return color;
        }

        @fragment
        fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
          let p = input.worldPosition;
          let n = normalize(input.worldNormal);
          let eyePosition =
            camera.target.xyz + camera.back.xyz * camera.target.w;
          let v = normalize(eyePosition - p);

          let key = normalize(vec3<f32>(-0.53, 0.79, 0.74));
          let fill = normalize(vec3<f32>(0.82, 0.23, 0.52));
          let rim = normalize(vec3<f32>(0.42, 0.76, -0.66));

          let material = input.material;

          if (material == 2u) {
            return vec4<f32>(eyeColor(n, v, input.uv, key), 1.0);
          }

          var albedo = vec3<f32>(1.0);
          var gloss = 0.10;
          var exponent = 42.0;

          if (material == 0u) {
            albedo = headColor(p);
          } else if (material == 1u) {
            albedo = earColor(input.uv, p);
            gloss = 0.085;
          } else if (material == 3u) {
            albedo = mix(
              vec3<f32>(0.925, 0.205, 0.31),
              vec3<f32>(1.0, 0.495, 0.565),
              smoothstep(-1.0, 0.82, input.uv.y)
            );

            gloss = 0.38;
            exponent = 65.0;
          } else if (material == 4u) {
            albedo = vec3<f32>(0.205, 0.078, 0.047);
            gloss = 0.045;
          } else {
            albedo = vec3<f32>(0.255, 0.125, 0.065);
            gloss = 0.075;
          }

          // 柔らかなスタジオ照明。
          let diffuseKey = clamp((dot(n, key) + 0.32) / 1.32, 0.0, 1.0);
          let diffuseFill = max(dot(n, fill), 0.0);
          let diffuseRim = max(dot(n, rim), 0.0);
          let skyAmount = n.y * 0.5 + 0.5;

          let ambient = mix(
            vec3<f32>(0.59, 0.435, 0.37),
            vec3<f32>(0.735, 0.755, 0.78),
            skyAmount
          );

          let lighting =
            ambient +
            vec3<f32>(0.346, 0.321, 0.277) * diffuseKey +
            vec3<f32>(0.095, 0.11, 0.13) * diffuseFill +
            vec3<f32>(0.105, 0.095, 0.075) * diffuseRim;

          var color = albedo * lighting;

          let highlight = specularLight(n, v, key, exponent);
          let broadHighlight = specularLight(n, v, key, 10.0);

          color += vec3<f32>(1.0, 0.94, 0.81) *
            gloss * (highlight * 0.68 + broadHighlight * 0.32);

          let fresnel = pow(
            1.0 - clamp(dot(n, v), 0.0, 1.0),
            3.5
          );

          let edgeLight = fresnel *
            (0.2 + 0.8 * diffuseRim);

          color += vec3<f32>(1.0, 0.885, 0.655) *
            edgeLight * select(0.035, 0.245, material <= 1u);

          if (material == 3u) {
            let noseGlint = gaussian(
              input.uv - vec2<f32>(-0.28, 0.32),
              vec2<f32>(0.25, 0.125)
            );

            color += vec3<f32>(0.32, 0.29, 0.265) * noseGlint;
          }

          return vec4<f32>(clamp(color, vec3<f32>(0.0),
            vec3<f32>(1.0)), 1.0);
        }

        // --------------------------------------------------------
        // 背景
        // --------------------------------------------------------

        struct BackgroundOutput {
          @builtin(position) position: vec4<f32>,
          @location(0) ndc: vec2<f32>,
        };

        @vertex
        fn backgroundVertex(
          @builtin(vertex_index) index: u32
        ) -> BackgroundOutput {
          var positions = array<vec2<f32>, 3>(
            vec2<f32>(-1.0, -1.0),
            vec2<f32>(3.0, -1.0),
            vec2<f32>(-1.0, 3.0)
          );

          var out: BackgroundOutput;
          let xy = positions[index];

          out.position = vec4<f32>(xy, 0.9999, 1.0);
          out.ndc = xy;

          return out;
        }

        @fragment
        fn backgroundFragment(
          input: BackgroundOutput
        ) -> @location(0) vec4<f32> {
          let uv = input.ndc;
          let aspect = camera.projection.x;

          let q = uv * vec2<f32>(aspect, 1.0) /
            min(aspect, 1.0);

          let vertical = smoothstep(-1.0, 1.0, uv.y);

          var color = mix(
            vec3<f32>(0.745, 0.875, 0.89),
            vec3<f32>(0.605, 0.825, 0.875),
            vertical
          );

          let halo = gaussian(
            q - vec2<f32>(-0.105, 0.12),
            vec2<f32>(1.03, 1.12)
          );

          color = mix(
            color,
            vec3<f32>(0.945, 0.986, 0.965),
            halo * 0.88
          );

          let vignette = smoothstep(0.45, 1.9, length(uv));
          color *= 1.0 - 0.065 * vignette;

          // 浮遊感を出す柔らかな楕円の影。
          let plane = uv * vec2<f32>(aspect, 1.0) *
            camera.target.w * camera.projection.y;

          let shadow = gaussian(
            plane - vec2<f32>(0.065, -1.555),
            vec2<f32>(0.835, 0.105)
          );

          let shadowWide = gaussian(
            plane - vec2<f32>(0.065, -1.555),
            vec2<f32>(1.08, 0.2)
          );

          color *= 1.0 - 0.155 * shadow - 0.052 * shadowWide;

          return vec4<f32>(color, 1.0);
        }
      `,
    });

    if (shader.getCompilationInfo) {
      const info = await shader.getCompilationInfo();
      const errors = info.messages.filter(m => m.type === "error");

      if (errors.length) {
        throw new Error(
          errors.map(m =>
            `WGSL ${m.lineNum}:${m.linePos} ${m.message}`
          ).join("\n")
        );
      }
    }

    // ------------------------------------------------------------
    // レンダーパイプライン
    // ------------------------------------------------------------

    const bindGroupLayout = device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
        buffer: {
          type: "uniform",
          minBindingSize: 80,
        },
      }],
    });

    const pipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [bindGroupLayout],
    });

    const bindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [{
        binding: 0,
        resource: { buffer: uniformBuffer },
      }],
    });

    const [backgroundPipeline, modelPipeline] = await Promise.all([
      device.createRenderPipelineAsync({
        label: "Soft studio background",
        layout: pipelineLayout,
        vertex: {
          module: shader,
          entryPoint: "backgroundVertex",
        },
        fragment: {
          module: shader,
          entryPoint: "backgroundFragment",
          targets: [{ format }],
        },
        primitive: {
          topology: "triangle-list",
        },
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: false,
          depthCompare: "always",
        },
        multisample: {
          count: sampleCount,
        },
      }),

      device.createRenderPipelineAsync({
        label: "Kitten mesh",
        layout: pipelineLayout,
        vertex: {
          module: shader,
          entryPoint: "vertexMain",
          buffers: [{
            arrayStride: 36,
            stepMode: "vertex",
            attributes: [
              {
                shaderLocation: 0,
                offset: 0,
                format: "float32x3",
              },
              {
                shaderLocation: 1,
                offset: 12,
                format: "float32x3",
              },
              {
                shaderLocation: 2,
                offset: 24,
                format: "float32x2",
              },
              {
                shaderLocation: 3,
                offset: 32,
                format: "float32",
              },
            ],
          }],
        },
        fragment: {
          module: shader,
          entryPoint: "fragmentMain",
          targets: [{ format }],
        },
        primitive: {
          topology: "triangle-list",
          frontFace: "ccw",
          cullMode: "back",
        },
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: true,
          depthCompare: "less",
        },
        multisample: {
          count: sampleCount,
        },
      }),
    ]);

    // ------------------------------------------------------------
    // カメラと描画ターゲット
    // ------------------------------------------------------------

    let colorTexture = null;
    let depthTexture = null;

    let width = 0;
    let height = 0;

    let yaw = 0;
    let pitch = 0.025;
    let distance = 6.3;

    let desiredYaw = yaw;
    let desiredPitch = pitch;
    let desiredDistance = distance;

    let framePending = false;
    let stopped = false;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const limit = device.limits.maxTextureDimension2D;

      const w = clamp(Math.round(canvas.clientWidth * dpr), 1, limit);
      const h = clamp(Math.round(canvas.clientHeight * dpr), 1, limit);

      if (w === width && h === height) return;

      width = canvas.width = w;
      height = canvas.height = h;

      colorTexture?.destroy();
      depthTexture?.destroy();

      colorTexture = device.createTexture({
        label: "MSAA color",
        size: [width, height],
        sampleCount,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });

      depthTexture = device.createTexture({
        label: "MSAA depth",
        size: [width, height],
        sampleCount,
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    }

    function updateCamera() {
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      const sp = Math.sin(pitch);
      const cp = Math.cos(pitch);

      const right = [cy, 0, -sy];
      const up = [-sy * sp, cp, -cy * sp];
      const back = [sy * cp, sp, cy * cp];

      const aspect = width / height;

      // 短辺を基準に構図を決め、縦長でもひげが切れないようにする。
      const tanHalf = (1.875 / 6.3) / Math.min(aspect, 1);

      uniformData.set([...right, 0], 0);
      uniformData.set([...up, 0], 4);
      uniformData.set([...back, 0], 8);
      uniformData.set([0, 0.075, 0, distance], 12);
      uniformData.set([aspect, tanHalf, 0.05, 50], 16);

      device.queue.writeBuffer(uniformBuffer, 0, uniformData);
    }

    function requestDraw() {
      if (framePending || stopped) return;
      framePending = true;
      requestAnimationFrame(draw);
    }

    function draw() {
      framePending = false;
      if (stopped) return;

      resize();

      const smoothing = 0.245;

      yaw += (desiredYaw - yaw) * smoothing;
      pitch += (desiredPitch - pitch) * smoothing;
      distance += (desiredDistance - distance) * smoothing;

      const moving =
        Math.abs(desiredYaw - yaw) > 0.0001 ||
        Math.abs(desiredPitch - pitch) > 0.0001 ||
        Math.abs(desiredDistance - distance) > 0.0001;

      if (!moving) {
        yaw = desiredYaw;
        pitch = desiredPitch;
        distance = desiredDistance;
      }

      updateCamera();

      const encoder = device.createCommandEncoder();

      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: colorTexture.createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: { r: 0.75, g: 0.9, b: 0.92, a: 1 },
          loadOp: "clear",
          storeOp: "discard",
        }],
        depthStencilAttachment: {
          view: depthTexture.createView(),
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "discard",
        },
      });

      pass.setBindGroup(0, bindGroup);

      pass.setPipeline(backgroundPipeline);
      pass.draw(3);

      pass.setPipeline(modelPipeline);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.setIndexBuffer(indexBuffer, "uint32");
      pass.drawIndexed(indexCount);

      pass.end();

      device.queue.submit([encoder.finish()]);

      if (moving) requestDraw();
    }

    // ------------------------------------------------------------
    // ポインター操作
    // ------------------------------------------------------------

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
        y: event.clientY,
      });

      if (pointers.size === 2) {
        previousPinch = pinchDistance();
      }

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
        const scale = 4.3 / Math.max(
          1,
          Math.min(canvas.clientWidth, canvas.clientHeight)
        );

        desiredYaw -= dx * scale;
        desiredPitch = clamp(
          desiredPitch + dy * scale,
          -PI * 0.5 + 0.001,
          PI * 0.5 - 0.001
        );
      } else if (pointers.size === 2) {
        const currentPinch = pinchDistance();

        if (previousPinch > 0 && currentPinch > 0) {
          desiredDistance = clamp(
            desiredDistance * previousPinch / currentPinch,
            2.35,
            16
          );
        }

        previousPinch = currentPinch;
      }

      requestDraw();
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

      const unit =
        event.deltaMode === 1 ? 16 :
        event.deltaMode === 2 ? canvas.clientHeight : 1;

      const delta = clamp(event.deltaY * unit, -250, 250);

      desiredDistance = clamp(
        desiredDistance * Math.exp(delta * 0.00115),
        2.35,
        16
      );

      requestDraw();
    }, { passive: false });

    canvas.addEventListener("dblclick", () => {
      desiredYaw = Math.round(yaw / TAU) * TAU;
      desiredPitch = 0.025;
      desiredDistance = 6.3;
      requestDraw();
    });

    const observer = new ResizeObserver(requestDraw);
    observer.observe(canvas);

    window.addEventListener("resize", requestDraw);

    device.lost.then(info => {
      stopped = true;
      observer.disconnect();

      if (info.reason !== "destroyed") {
        showError(
          "WebGPU デバイスとの接続が失われました。\n" +
          "ページを再読み込みしてください。"
        );
      }
    });

    requestDraw();
  } catch (error) {
    console.error(error);
    showError(
      "WebGPU の初期化に失敗しました。\n" +
      (error instanceof Error ? error.message : String(error))
    );
  }
})();
