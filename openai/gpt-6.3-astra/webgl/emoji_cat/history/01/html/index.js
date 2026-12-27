(() => {
  "use strict";

  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: true,
    powerPreference: "high-performance"
  });

  if (!gl) throw new Error("WebGL 2 is required.");

  Object.assign(document.documentElement.style, {
    margin: "0",
    width: "100%",
    height: "100%",
    overflow: "hidden"
  });

  Object.assign(document.body.style, {
    margin: "0",
    width: "100%",
    height: "100%",
    overflow: "hidden"
  });

  Object.assign(canvas.style, {
    display: "block",
    width: "100%",
    height: "100%",
    touchAction: "none",
    cursor: "grab"
  });

  // ------------------------------------------------------------
  // GLSL ES 3.00
  // ------------------------------------------------------------

  const vertexSource = `#version 300 es
    precision highp float;

    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in vec3 aNormal;
    layout(location = 2) in vec2 aUV;
    layout(location = 3) in float aMaterial;

    uniform mat3 uView;
    uniform float uDistance;
    uniform vec2 uProjection;

    out vec3 vPosition;
    out vec3 vNormal;
    out vec3 vViewPosition;
    out vec2 vUV;
    flat out int vMaterial;

    void main() {
      vec3 p = uView * (aPosition - vec3(0.0, 0.12, 0.0));
      p.z -= uDistance;

      const float nearPlane = 0.1;
      const float farPlane = 60.0;

      float A = (farPlane + nearPlane) / (nearPlane - farPlane);
      float B = 2.0 * farPlane * nearPlane / (nearPlane - farPlane);

      gl_Position = vec4(
        p.xy * uProjection,
        A * p.z + B,
        -p.z
      );

      vPosition = aPosition;
      vNormal = aNormal;
      vViewPosition = p;
      vUV = aUV;
      vMaterial = int(aMaterial + 0.5);
    }
  `;

  const fragmentSource = `#version 300 es
    precision highp float;

    in vec3 vPosition;
    in vec3 vNormal;
    in vec3 vViewPosition;
    in vec2 vUV;
    flat in int vMaterial;

    uniform mat3 uView;

    out vec4 fragColor;

    const int HEAD     = 0;
    const int EAR      = 1;
    const int EYE      = 2;
    const int NOSE     = 3;
    const int MOUTH    = 4;
    const int LIP      = 5;
    const int WHISKER  = 6;
    const int FRECKLE  = 7;

    const vec3 GOLD = vec3(1.000, 0.637, 0.038);
    const vec3 ORANGE = vec3(0.945, 0.228, 0.012);
    const vec3 CREAM = vec3(1.000, 0.847, 0.449);

    float sq(float x) {
      return x * x;
    }

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float ellipse(vec2 p, vec2 center, vec2 radius) {
      vec2 q = (p - center) / radius;
      return dot(q, q);
    }

    float softSpot(vec2 p, vec2 center, vec2 radius) {
      return exp(-ellipse(p, center, radius));
    }

    float stripe(vec3 p, float offset, float tip, float width) {
      // Follow the curvature of the forehead over the crown.
      float angle = atan(
        (p.y + 0.12) / 1.29,
        p.z / 1.16
      );

      float start = asin((tip + 0.12) / 1.29);
      float t = (angle - start) / (2.15 - start);

      float center = offset * (1.0 + 0.16 * sin(3.14159 * t));
      float w = width * (
        0.63 + 0.37 * smoothstep(0.0, 0.42, t)
      );

      float x = (p.x - center) / w;
      float y = (t - 0.5) * 2.0;

      float d = x * x + pow(abs(y), 3.0);
      float aa = max(fwidth(d), 0.009);

      return 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
    }

    vec3 faceColor(vec3 p, inout float ao) {
      float front = smoothstep(0.05, 0.58, p.z);
      vec2 q = vec2(abs(p.x), p.y);

      vec3 color = mix(
        vec3(1.0, 0.508, 0.021),
        GOLD,
        smoothstep(-1.42, 0.65, p.y)
      );

      // Three tapered orange forehead markings.
      float markings = stripe(p, 0.0, 0.48, 0.139);
      markings = max(markings, stripe(p, -0.397, 0.625, 0.120));
      markings = max(markings, stripe(p,  0.397, 0.625, 0.120));

      color = mix(color, ORANGE, markings * 0.96);

      // Soft, warm cream-colored muzzle.
      float muzzle = ellipse(q, vec2(0.254, -0.459), vec2(0.438, 0.348));
      float chin = ellipse(q, vec2(0.0, -0.576), vec2(0.477, 0.335));

      float creamPatch = 1.0 - smoothstep(0.55, 1.46, min(muzzle, chin));
      color = mix(color, CREAM, creamPatch * front * 0.85);

      // Rosy cheeks, blended into the golden fur.
      float blush = softSpot(q, vec2(0.928, -0.307), vec2(0.257, 0.145));
      color = mix(color, vec3(1.0, 0.264, 0.133), blush * front * 0.43);

      // Contact shading around the inset facial features.
      float eyeShadow = softSpot(
        q, vec2(0.596, -0.014), vec2(0.246, 0.289)
      );

      float noseShadow = softSpot(
        q, vec2(0.0, -0.267), vec2(0.194, 0.112)
      );

      float mouthShadow = softSpot(
        q, vec2(0.0, -0.476), vec2(0.329, 0.214)
      );

      ao *= 1.0 - front * (
        eyeShadow * 0.36 +
        noseShadow * 0.32 +
        mouthShadow * 0.115
      );

      // A little occlusion where the ears meet the head.
      float root = softSpot(
        q, vec2(1.104, 0.772), vec2(0.277, 0.185)
      );

      ao *= 1.0 - 0.16 * root;

      return color;
    }

    vec3 earColor(vec3 p, vec2 uv, inout float ao) {
      float r = uv.x;
      float front = smoothstep(-0.04, 0.14, uv.y);

      vec3 outer = mix(
        vec3(0.967, 0.394, 0.017),
        vec3(1.0, 0.668, 0.048),
        smoothstep(0.15, 1.0, r)
      );

      vec3 inner = mix(
        vec3(0.982, 0.188, 0.222),
        vec3(1.0, 0.432, 0.415),
        smoothstep(0.0, 0.58, r)
      );

      inner *= 0.91 + 0.09 * smoothstep(0.57, 1.45, p.y);

      float pink = (1.0 - smoothstep(0.592, 0.641, r)) * front;
      float crease = exp(-sq((r - 0.633) / 0.052));

      ao *= 1.0 - 0.17 * crease * front;

      float h = (p.y + 0.12) / 1.29;
      float headDistance = length(vec3(
        p.x / (1.50 * (1.0 - 0.085 * h)),
        h,
        p.z / 1.16
      ));

      ao *= mix(0.65, 1.0, smoothstep(0.982, 1.145, headDistance));

      return mix(outer, inner, pink);
    }

    vec3 glossyEye(vec3 N, vec3 V, vec3 L, vec3 F) {
      vec3 R = reflect(-V, N);
      float nv = max(dot(N, V), 0.0);
      float fresnel = pow(1.0 - nv, 3.5);

      // Deep brown-black glass with a soft reflected sky.
      vec3 color = mix(
        vec3(0.011, 0.005, 0.009),
        vec3(0.042, 0.022, 0.017),
        smoothstep(-0.1, -0.96, N.y)
      );

      float sky = smoothstep(0.15, 0.97, R.y);
      color += vec3(0.037, 0.051, 0.068) * sky;
      color += vec3(0.105, 0.077, 0.051) * fresnel;

      // Large softbox reflection.
      vec3 keyReflection = normalize(vec3(-0.48, 0.61, 0.64));
      float k = max(dot(R, keyReflection), 0.0);

      color += vec3(0.20, 0.22, 0.24) * pow(k, 18.0);
      color += vec3(1.0, 0.985, 0.94) * smoothstep(0.954, 0.981, k);

      // Smaller, cooler secondary catchlight.
      vec3 fillReflection = normalize(vec3(0.48, 0.30, 0.823));
      float f = max(dot(R, fillReflection), 0.0);

      color += vec3(0.70, 0.829, 0.948) * smoothstep(0.987, 0.997, f);

      // A subtle curved reflection near the lower edge.
      float lower = exp(-sq((R.y + 0.75) / 0.125));
      lower *= smoothstep(0.0, 0.65, R.z);

      color += vec3(0.058, 0.032, 0.020) * lower;

      return color;
    }

    vec3 toSRGB(vec3 c) {
      c = max(c, vec3(0.0));
      return mix(
        12.92 * c,
        1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055,
        step(vec3(0.0031308), c)
      );
    }

    void main() {
      vec3 p = vPosition;
      vec3 N = normalize(uView * normalize(vNormal));
      vec3 V = normalize(-vViewPosition);

      vec3 L = normalize(vec3(-0.53, 0.79, 0.91));
      vec3 F = normalize(vec3(0.85, 0.27, 0.64));
      vec3 B = normalize(vec3(0.38, 0.72, -0.78));

      float ao = 1.0;
      float gloss = 0.13;
      float shininess = 42.0;
      vec3 base = GOLD;

      if (vMaterial == HEAD) {
        base = faceColor(p, ao);
        gloss = 0.105;
        shininess = 37.0;
      }
      else if (vMaterial == EAR) {
        base = earColor(p, vUV, ao);
        gloss = 0.095;
      }
      else if (vMaterial == NOSE) {
        base = mix(
          vec3(0.833, 0.072, 0.117),
          vec3(1.0, 0.257, 0.283),
          smoothstep(-0.34, -0.136, p.y)
        );

        gloss = 0.37;
        shininess = 78.0;
      }
      else if (vMaterial == MOUTH) {
        float x = vUV.x;
        float y = vUV.y;

        base = vec3(0.096, 0.012, 0.022);

        // A rounded pink tongue inside the smiling mouth.
        float tongue = y - (0.54 + 0.30 * x * x);
        float mask = smoothstep(-0.018, 0.018, tongue);

        vec3 pink = mix(
          vec3(0.921, 0.106, 0.178),
          vec3(1.0, 0.300, 0.321),
          smoothstep(0.50, 1.0, y)
        );

        pink *= 1.0 - 0.088 * exp(-sq(x / 0.085))
          * (1.0 - smoothstep(0.55, 0.87, y));

        base = mix(base, pink, mask);

        ao *= 0.77 + 0.23 * smoothstep(0.0, 0.40, y);
        gloss = 0.025;
      }
      else if (vMaterial == LIP) {
        base = vec3(0.068, 0.019, 0.012);
        gloss = 0.055;
      }
      else if (vMaterial == WHISKER) {
        base = vec3(0.079, 0.034, 0.018);
        gloss = 0.12;
        shininess = 50.0;
      }
      else if (vMaterial == FRECKLE) {
        base = vec3(0.536, 0.219, 0.041);
        gloss = 0.025;
      }

      vec3 color;

      if (vMaterial == EYE) {
        color = glossyEye(N, V, L, F);
      }
      else {
        float nv = max(dot(N, V), 0.0);

        // Broad studio lighting with warm bounce and cool skylight.
        float key = pow(max((dot(N, L) + 0.21) / 1.21, 0.0), 1.45);
        float fill = max(dot(N, F), 0.0);
        float back = max(dot(N, B), 0.0);

        vec3 ambient = mix(
          vec3(0.408, 0.276, 0.202),
          vec3(0.496, 0.553, 0.622),
          N.y * 0.5 + 0.5
        );

        vec3 light = ambient
          + vec3(0.700, 0.638, 0.537) * key
          + vec3(0.185, 0.207, 0.247) * fill
          + vec3(0.191, 0.182, 0.149) * back;

        color = base * light * ao;

        vec3 H = normalize(L + V);
        vec3 HF = normalize(F + V);

        float specular = pow(max(dot(N, H), 0.0), shininess);
        float fillSpecular = pow(max(dot(N, HF), 0.0), shininess * 0.76);

        color += gloss * ao * (
          vec3(1.0, 0.923, 0.779) * specular
          + vec3(0.434, 0.536, 0.595) * fillSpecular * 0.45
        );

        float rim = pow(1.0 - nv, 3.0);

        color += rim * (
          vec3(0.141, 0.187, 0.201) * max(N.y * 0.5 + 0.5, 0.0)
          + vec3(0.253, 0.192, 0.103) * back
        ) * ao;

        // Gentle highlight compression.
        vec3 excess = max(color - 0.82, vec3(0.0));
        color = min(color, vec3(0.82))
          + 0.18 * (1.0 - exp(-excess / 0.18));
      }

      color = toSRGB(color);
      color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

      fragColor = vec4(color, 1.0);
    }
  `;

  const backgroundVertexSource = `#version 300 es
    precision highp float;

    out vec2 vUV;

    void main() {
      vec2 p = vec2(
        float((gl_VertexID << 1) & 2),
        float(gl_VertexID & 2)
      );

      vUV = p;
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }
  `;

  const backgroundFragmentSource = `#version 300 es
    precision highp float;

    in vec2 vUV;
    uniform vec2 uResolution;

    out vec4 fragColor;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 p = (vUV - 0.5) * uResolution
        / min(uResolution.x, uResolution.y);

      vec3 upper = vec3(0.410, 0.719, 0.763);
      vec3 lower = vec3(0.772, 0.885, 0.847);

      vec3 color = mix(lower, upper, smoothstep(-0.16, 1.13, vUV.y));

      vec2 glow = (p - vec2(-0.045, 0.045)) * vec2(1.0, 1.08);
      color += vec3(0.151, 0.106, 0.069) * exp(-3.1 * dot(glow, glow));

      // A soft floating shadow, without a visible horizon.
      vec2 shadow = (p - vec2(0.012, -0.411)) / vec2(0.275, 0.037);
      color *= 1.0 - 0.127 * exp(-dot(shadow, shadow));

      float vignette = smoothstep(0.16, 0.86, length(p));
      color *= 1.0 - 0.069 * vignette;

      color += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

      fragColor = vec4(color, 1.0);
    }
  `;

  function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message);
    }

    return shader;
  }

  function createProgram(vsSource, fsSource) {
    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
    const program = gl.createProgram();

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(message);
    }

    return program;
  }

  const program = createProgram(vertexSource, fragmentSource);
  const backgroundProgram = createProgram(
    backgroundVertexSource,
    backgroundFragmentSource
  );

  const uniforms = {
    view: gl.getUniformLocation(program, "uView"),
    distance: gl.getUniformLocation(program, "uDistance"),
    projection: gl.getUniformLocation(program, "uProjection"),
    resolution: gl.getUniformLocation(backgroundProgram, "uResolution")
  };

  // ------------------------------------------------------------
  // Vector operations
  // ------------------------------------------------------------

  const PI = Math.PI;
  const TAU = PI * 2;

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;

  function smoothstep(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function scale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function normalize(a) {
    const length = Math.hypot(a[0], a[1], a[2]);
    return length > 1e-12 ? scale(a, 1 / length) : [0, 0, 1];
  }

  function lerp3(a, b, t) {
    return [
      mix(a[0], b[0], t),
      mix(a[1], b[1], t),
      mix(a[2], b[2], t)
    ];
  }

  function bezier(a, b, c, d, t) {
    const s = 1 - t;

    return a.map((value, i) =>
      s * s * s * value +
      3 * s * s * t * b[i] +
      3 * s * t * t * c[i] +
      t * t * t * d[i]
    );
  }

  // ------------------------------------------------------------
  // Procedural geometry
  // ------------------------------------------------------------

  const HEAD = 0;
  const EAR = 1;
  const EYE = 2;
  const NOSE = 3;
  const MOUTH = 4;
  const LIP = 5;
  const WHISKER = 6;
  const FRECKLE = 7;

  const vertices = [];
  const indices = [];
  const STRIDE = 9;

  function vertex(position, normal, uv, material) {
    const index = vertices.length / STRIDE;

    vertices.push(
      position[0], position[1], position[2],
      normal[0], normal[1], normal[2],
      uv[0], uv[1],
      material
    );

    return index;
  }

  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }

  // A parametric surface with numerical tangent derivatives.
  function surface(
    columns,
    rows,
    material,
    position,
    uv = (u, v) => [u, v],
    options = {}
  ) {
    const start = vertices.length / STRIDE;
    const reverse = options.reverse || false;
    const periodic = options.periodic !== false;
    const epsilon = 0.0001;

    function point(u, v) {
      if (periodic) {
        u -= Math.floor(u);
      } else {
        u = clamp(u, 0, 1);
      }

      return position(u, clamp(v, 0, 1));
    }

    for (let j = 0; j <= rows; j++) {
      const v = j / rows;

      for (let i = 0; i <= columns; i++) {
        const u = i / columns;
        const p = point(u, v);

        const sampleV = clamp(v, epsilon, 1 - epsilon);

        const du = sub(
          point(u + epsilon, sampleV),
          point(u - epsilon, sampleV)
        );

        const dv = sub(
          point(u, sampleV + epsilon),
          point(u, sampleV - epsilon)
        );

        let n = normalize(cross(du, dv));

        if (reverse) n = scale(n, -1);

        if (options.normal) {
          n = options.normal(u, v, p, n);
        }

        vertex(p, n, uv(u, v), material);
      }
    }

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const a = start + j * (columns + 1) + i;
        const b = a + 1;
        const d = a + columns + 1;
        const c = d + 1;

        if (reverse) quad(a, d, c, b);
        else quad(a, b, c, d);
      }
    }
  }

  function ellipsoid(center, radii, material, columns = 48, rows = 32) {
    surface(
      columns,
      rows,
      material,
      (u, v) => {
        const a = u * TAU;
        const b = (v - 0.5) * PI;
        const cb = Math.cos(b);

        return [
          center[0] + radii[0] * cb * Math.cos(a),
          center[1] + radii[1] * Math.sin(b),
          center[2] - radii[2] * cb * Math.sin(a)
        ];
      },
      undefined,
      {
        normal: (u, v, p) => normalize([
          (p[0] - center[0]) / (radii[0] * radii[0]),
          (p[1] - center[1]) / (radii[1] * radii[1]),
          (p[2] - center[2]) / (radii[2] * radii[2])
        ])
      }
    );
  }

  // ------------------------------------------------------------
  // Head
  // ------------------------------------------------------------

  const headRadiusX = 1.50;
  const headRadiusY = 1.29;
  const headRadiusZ = 1.16;
  const headCenterY = -0.12;

  function headWidth(h) {
    return headRadiusX * (1 - 0.085 * h);
  }

  function faceZ(x, y) {
    const h = (y - headCenterY) / headRadiusY;
    const w = headWidth(h);

    return headRadiusZ * Math.sqrt(
      Math.max(0, 1 - h * h - (x * x) / (w * w))
    );
  }

  function facePoint(x, y, lift = 0) {
    return [x, y, faceZ(x, y) + lift];
  }

  function faceNormal(x, y) {
    const e = 0.0001;

    const dx = (faceZ(x + e, y) - faceZ(x - e, y)) / (2 * e);
    const dy = (faceZ(x, y + e) - faceZ(x, y - e)) / (2 * e);

    return normalize([-dx, -dy, 1]);
  }

  surface(
    192,
    128,
    HEAD,
    (u, v) => {
      const a = u * TAU;
      const b = (v - 0.5) * PI;
      const h = Math.sin(b);
      const r = Math.cos(b);

      return [
        headWidth(h) * r * Math.cos(a),
        headCenterY + headRadiusY * h,
        -headRadiusZ * r * Math.sin(a)
      ];
    },
    undefined,
    {
      normal: (u, v, p, n) => {
        if (v === 0) return [0, -1, 0];
        if (v === 1) return [0, 1, 0];
        return n;
      }
    }
  );

  // ------------------------------------------------------------
  // Rounded triangular contours
  // ------------------------------------------------------------

  function roundedTriangle(points, rounding) {
    const corners = points.map((p, i) => {
      const previous = points[(i + 2) % 3];
      const next = points[(i + 1) % 3];

      return {
        a: [
          mix(p[0], previous[0], rounding),
          mix(p[1], previous[1], rounding)
        ],
        b: p,
        c: [
          mix(p[0], next[0], rounding),
          mix(p[1], next[1], rounding)
        ]
      };
    });

    return function contour(u) {
      const t = (u - Math.floor(u)) * 3;
      const i = Math.floor(t);
      const f = t - i;

      const corner = corners[i];
      const next = corners[(i + 1) % 3];

      if (f < 0.5) {
        const k = f * 2;
        const s = 1 - k;

        return [
          s * s * corner.a[0] +
            2 * s * k * corner.b[0] +
            k * k * corner.c[0],

          s * s * corner.a[1] +
            2 * s * k * corner.b[1] +
            k * k * corner.c[1]
        ];
      }

      const k = (f - 0.5) * 2;

      return [
        mix(corner.c[0], next.a[0], k),
        mix(corner.c[1], next.a[1], k)
      ];
    };
  }

  // ------------------------------------------------------------
  // Ears: solid rounded shells with recessed inner surfaces
  // ------------------------------------------------------------

  function makeEar(side) {
    const points = [
      [0.135, 0.665],
      [1.415, -0.095],
      [1.438, 1.865]
    ];

    const contour = roundedTriangle(points, 0.172);
    const center = [1.016, 0.894];

    function earPosition(u, v) {
      const angle = (v - 0.5) * PI;
      const r = Math.cos(angle);
      const s = Math.sin(angle);

      const boundary = contour(u);

      const x = mix(center[0], boundary[0], r);
      const y = mix(center[1], boundary[1], r);

      let z = -0.065 - 0.088 * (y - 0.85);

      if (s > 0) {
        // A softly raised golden rim surrounding a pink hollow.
        const bowl = 1 - smoothstep(0.40, 0.725, r);
        const rim = Math.exp(-Math.pow((r - 0.739) / 0.112, 2));

        z += 0.535 * s;
        z -= 0.157 * bowl;
        z += 0.038 * rim * s;
      } else {
        z += 0.485 * s;
      }

      return [side * x, y, z];
    }

    surface(
      144,
      96,
      EAR,
      earPosition,
      (u, v) => {
        const a = (v - 0.5) * PI;
        return [Math.cos(a), Math.sin(a)];
      },
      {
        reverse: side < 0,
        normal: (u, v, p, n) => {
          if (v === 0) return normalize([0, -0.088, -1]);
          if (v === 1) return normalize([0, 0.088, 1]);
          return n;
        }
      }
    );
  }

  makeEar(-1);
  makeEar(1);

  // ------------------------------------------------------------
  // Glossy, slightly oval eyes
  // ------------------------------------------------------------

  function makeEye(side) {
    const x = side * 0.592;
    const y = 0.020;

    const n = faceNormal(x, y);
    const horizontal = normalize(cross([0, 1, 0], n));
    const vertical = normalize(cross(n, horizontal));

    const center = add(facePoint(x, y), scale(n, 0.027));

    const rx = 0.194;
    const ry = 0.245;
    const rz = 0.145;

    function transform(a, b, c) {
      return add(
        add(scale(horizontal, a), scale(vertical, b)),
        scale(n, c)
      );
    }

    surface(
      88,
      64,
      EYE,
      (u, v) => {
        const a = TAU * u;
        const b = PI * (v - 0.5);

        return add(center, transform(
          rx * Math.cos(a) * Math.cos(b),
          ry * Math.sin(b),
          -rz * Math.sin(a) * Math.cos(b)
        ));
      },
      undefined,
      {
        normal: (u, v) => {
          const a = TAU * u;
          const b = PI * (v - 0.5);

          return normalize(transform(
            Math.cos(a) * Math.cos(b) / rx,
            Math.sin(b) / ry,
            -Math.sin(a) * Math.cos(b) / rz
          ));
        }
      }
    );
  }

  makeEye(-1);
  makeEye(1);

  // ------------------------------------------------------------
  // Pink, rounded triangular nose
  // ------------------------------------------------------------

  const noseContour = roundedTriangle([
    [-0.199, -0.128],
    [0.000, -0.358],
    [0.199, -0.128]
  ], 0.329);

  surface(
    96,
    48,
    NOSE,
    (u, v) => {
      const a = (v - 0.5) * PI;
      const r = Math.cos(a);
      const boundary = noseContour(u);

      const x = boundary[0] * r;
      const y = mix(-0.211, boundary[1], r);
      const z = faceZ(x, y) + 0.034 + 0.102 * Math.sin(a);

      return [x, y, z];
    },
    undefined,
    {
      normal: (u, v, p, n) => {
        if (v === 0) return scale(faceNormal(p[0], p[1]), -1);
        if (v === 1) return faceNormal(p[0], p[1]);
        return n;
      }
    }
  );

  // ------------------------------------------------------------
  // Smooth tapered tubes for the smile and whiskers
  // ------------------------------------------------------------

  function tube(path, radius, material, segments = 64, sides = 16) {
    const start = vertices.length / STRIDE;

    const centers = [];
    const tangents = [];
    const axisU = [];
    const axisV = [];
    const radii = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const e = 0.0001;

      centers.push(path(t));

      tangents.push(normalize(sub(
        path(Math.min(1, t + e)),
        path(Math.max(0, t - e))
      )));

      radii.push(radius(t));
    }

    const reference = Math.abs(tangents[0][2]) < 0.9
      ? [0, 0, 1]
      : [0, 1, 0];

    axisU[0] = normalize(cross(reference, tangents[0]));
    axisV[0] = normalize(cross(tangents[0], axisU[0]));

    // Parallel-transport frames keep the tubes free of twists.
    for (let i = 1; i <= segments; i++) {
      const t = tangents[i];
      const previous = axisU[i - 1];

      axisU[i] = normalize(sub(previous, scale(t, dot(previous, t))));
      axisV[i] = normalize(cross(t, axisU[i]));
    }

    for (let i = 0; i <= segments; i++) {
      const lo = Math.max(0, i - 1);
      const hi = Math.min(segments, i + 1);

      const distance = Math.hypot(...sub(centers[hi], centers[lo]));
      const slope = (radii[hi] - radii[lo]) / Math.max(distance, 1e-8);

      for (let j = 0; j <= sides; j++) {
        const angle = TAU * j / sides;

        const radial = add(
          scale(axisU[i], Math.cos(angle)),
          scale(axisV[i], Math.sin(angle))
        );

        const p = add(centers[i], scale(radial, radii[i]));
        const n = normalize(sub(radial, scale(tangents[i], slope)));

        vertex(p, n, [i / segments, j / sides], material);
      }
    }

    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < sides; j++) {
        const a = start + i * (sides + 1) + j;
        const b = a + 1;
        const d = a + sides + 1;
        const c = d + 1;

        quad(a, b, c, d);
      }
    }

    // Rounded end caps.
    for (const i of [0, segments]) {
      const r = radii[i];

      if (r > 0.001) {
        ellipsoid(centers[i], [r, r, r], material, 20, 12);
      }
    }
  }

  // ------------------------------------------------------------
  // Smiling mouth
  // ------------------------------------------------------------

  function smileTop(t) {
    return -0.302 - 0.125 * Math.sin(t * PI * 0.5);
  }

  function smileBottom(t) {
    return -0.656 + 0.229 * t * t;
  }

  const mouthHalfWidth = 0.225;

  // Curved inner mouth fitted to the surface of the face.
  surface(
    80,
    36,
    MOUTH,
    (u, v) => {
      const x = 2 * u - 1;
      const t = Math.abs(x);

      const y = mix(smileTop(t), smileBottom(t), v);
      const lift = 0.014 + 0.009 * Math.sin(PI * v) * (1 - x * x);

      return facePoint(x * mouthHalfWidth, y, lift);
    },
    (u, v) => [2 * u - 1, v],
    {
      periodic: false,
      reverse: true,
      normal: (u, v, p) => faceNormal(p[0], p[1])
    }
  );

  // Upper smile and curled corners.
  for (const side of [-1, 1]) {
    tube(
      t => facePoint(
        side * mouthHalfWidth * t,
        smileTop(t),
        0.036
      ),
      t => mix(0.027, 0.030, t),
      LIP,
      42,
      16
    );

    tube(
      t => {
        const p = bezier(
          [0.225, -0.427],
          [0.309, -0.427],
          [0.389, -0.376],
          [0.416, -0.317],
          t
        );

        return facePoint(side * p[0], p[1], 0.033);
      },
      t => mix(0.030, 0.019, t * t),
      LIP,
      40,
      16
    );
  }

  // Lower lip contour.
  tube(
    t => {
      const x = 2 * t - 1;

      return facePoint(
        mouthHalfWidth * x,
        smileBottom(Math.abs(x)),
        0.028
      );
    },
    t => 0.017 + 0.003 * Math.sin(PI * t),
    LIP,
    68,
    14
  );

  // Short vertical connection beneath the nose.
  tube(
    t => facePoint(0, mix(-0.261, -0.309, t), 0.041),
    () => 0.026,
    LIP,
    12,
    16
  );

  // ------------------------------------------------------------
  // Whiskers and small muzzle freckles
  // ------------------------------------------------------------

  const whiskerShapes = [
    {
      root: [0.936, -0.218],
      c1: [1.211, -0.118, 1.005],
      c2: [1.655, 0.009, 0.903],
      tip: [1.921, 0.006, 0.754]
    },
    {
      root: [0.964, -0.341],
      c1: [1.262, -0.327, 1.043],
      c2: [1.711, -0.361, 0.951],
      tip: [1.980, -0.440, 0.766]
    },
    {
      root: [0.913, -0.465],
      c1: [1.235, -0.526, 1.022],
      c2: [1.558, -0.703, 0.910],
      tip: [1.800, -0.923, 0.735]
    }
  ];

  for (const side of [-1, 1]) {
    for (const shape of whiskerShapes) {
      const root = facePoint(shape.root[0], shape.root[1], 0.018);

      tube(
        t => {
          const p = bezier(root, shape.c1, shape.c2, shape.tip, t);
          return [side * p[0], p[1], p[2]];
        },
        t => 0.0235 * (1 - 0.69 * Math.pow(t, 1.32)),
        WHISKER,
        72,
        14
      );
    }

    const freckles = [
      [0.728, -0.258, 0.021],
      [0.808, -0.345, 0.019],
      [0.709, -0.407, 0.018]
    ];

    for (const [x, y, r] of freckles) {
      const p = facePoint(side * x, y, 0.002);
      ellipsoid(p, [r, r, r * 0.64], FRECKLE, 20, 12);
    }
  }

  // ------------------------------------------------------------
  // Upload the complete mesh
  // ------------------------------------------------------------

  const vao = gl.createVertexArray();
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();

  gl.bindVertexArray(vao);

  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(vertices),
    gl.STATIC_DRAW
  );

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(indices),
    gl.STATIC_DRAW
  );

  const attributes = [
    [0, 3, 0],
    [1, 3, 3],
    [2, 2, 6],
    [3, 1, 8]
  ];

  for (const [location, size, offset] of attributes) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(
      location,
      size,
      gl.FLOAT,
      false,
      STRIDE * 4,
      offset * 4
    );
  }

  gl.bindVertexArray(null);

  const indexCount = indices.length;
  const backgroundVAO = gl.createVertexArray();

  vertices.length = 0;
  indices.length = 0;

  // ------------------------------------------------------------
  // Orbit camera
  // ------------------------------------------------------------

  let yaw = 0;
  let pitch = 0.018;
  let distance = 8.8;

  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetDistance = distance;

  const minDistance = 3.55;
  const maxDistance = 19.0;

  const pointers = new Map();

  let previousPinchDistance = 0;
  let frameRequested = false;
  let previousTime = 0;

  function cameraMatrix(yaw, pitch) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    return new Float32Array([
      cy,  sy * sp, -sy * cp,
      0,   cp,       sp,
      sy, -cy * sp,  cy * cp
    ]);
  }

  function requestRender() {
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(render);
    }
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);

    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    requestRender();
  }

  function pinchDistance() {
    const points = [...pointers.values()];

    if (points.length < 2) return 0;

    return Math.hypot(
      points[0].x - points[1].x,
      points[0].y - points[1].y
    );
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    canvas.setPointerCapture(event.pointerId);

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    previousPinchDistance = pinchDistance();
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
      const size = Math.max(
        1,
        Math.min(canvas.clientWidth, canvas.clientHeight)
      );

      targetYaw += dx * 4.1 / size;
      targetPitch = clamp(
        targetPitch + dy * 3.7 / size,
        -PI * 0.499,
        PI * 0.499
      );
    } else if (pointers.size === 2) {
      const current = pinchDistance();

      if (current > 0 && previousPinchDistance > 0) {
        targetDistance = clamp(
          targetDistance * previousPinchDistance / current,
          minDistance,
          maxDistance
        );
      }

      previousPinchDistance = current;
    }

    requestRender();
  });

  function releasePointer(event) {
    pointers.delete(event.pointerId);
    previousPinchDistance = pinchDistance();

    if (pointers.size === 0) {
      canvas.style.cursor = "grab";
    }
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

    const delta = clamp(event.deltaY * unit, -240, 240);

    targetDistance = clamp(
      targetDistance * Math.exp(delta * 0.0012),
      minDistance,
      maxDistance
    );

    requestRender();
  }, { passive: false });

  canvas.addEventListener("dblclick", () => {
    targetYaw = Math.round(yaw / TAU) * TAU;
    targetPitch = 0.018;
    targetDistance = 8.8;
    requestRender();
  });

  // ------------------------------------------------------------
  // Rendering
  // ------------------------------------------------------------

  function render(time) {
    frameRequested = false;

    const dt = previousTime
      ? Math.min((time - previousTime) / 1000, 0.05)
      : 1 / 60;

    previousTime = time;

    const damping = 1 - Math.exp(-19 * dt);

    yaw = mix(yaw, targetYaw, damping);
    pitch = mix(pitch, targetPitch, damping);
    distance = mix(distance, targetDistance, damping);

    const moving =
      Math.abs(targetYaw - yaw) > 0.00002 ||
      Math.abs(targetPitch - pitch) > 0.00002 ||
      Math.abs(targetDistance - distance) > 0.0001;

    if (!moving) {
      yaw = targetYaw;
      pitch = targetPitch;
      distance = targetDistance;
      previousTime = 0;
    }

    const width = canvas.width;
    const height = canvas.height;
    const aspect = width / height;

    // Fit the complete face and all six whiskers to the shorter axis.
    const focal = 8.8 / 2.335;
    const projectionX = focal / Math.max(1, aspect);
    const projectionY = focal * Math.min(1, aspect);

    gl.viewport(0, 0, width, height);

    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);

    gl.useProgram(backgroundProgram);
    gl.bindVertexArray(backgroundVAO);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(program);
    gl.bindVertexArray(vao);

    gl.uniformMatrix3fv(
      uniforms.view,
      false,
      cameraMatrix(yaw, pitch)
    );

    gl.uniform1f(uniforms.distance, distance);
    gl.uniform2f(uniforms.projection, projectionX, projectionY);

    gl.drawElements(
      gl.TRIANGLES,
      indexCount,
      gl.UNSIGNED_INT,
      0
    );

    gl.bindVertexArray(null);

    if (moving) requestRender();
  }

  window.addEventListener("resize", resize);

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
  }

  resize();
})();
