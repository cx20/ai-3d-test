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

  document.documentElement.style.cssText =
    "width:100%;height:100%;margin:0;overflow:hidden;background:#789d9c";
  document.body.style.cssText = "width:100%;height:100%;margin:0";
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:none;cursor:grab";

  // ------------------------------------------------------------
  // Mathematics
  // ------------------------------------------------------------

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, abs, pow, min, max, exp } = Math;

  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];

  const length = a => sqrt(dot(a, a));
  const unit = a => mul(a, 1 / max(length(a), 1e-10));
  const mix = (a, b, t) => a + (b - a) * t;
  const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  const clamp = (x, a, b) => max(a, min(b, x));

  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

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

  let seed = 491827;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function bezier(a, b, c, d, t) {
    const s = 1 - t;
    return add(
      add(mul(a, s * s * s), mul(b, 3 * s * s * t)),
      add(mul(c, 3 * s * t * t), mul(d, t * t * t))
    );
  }

  function spline(points, t) {
    const u = clamp(t, 0, 1) * (points.length - 1);
    const i = min(points.length - 2, Math.floor(u));
    const f = u - i;
    const a = points[max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[min(points.length - 1, i + 2)];

    return b.map((v, k) =>
      0.5 * (
        2 * v +
        (-a[k] + c[k]) * f +
        (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f +
        (-a[k] + 3 * v - 3 * c[k] + d[k]) * f * f * f
      )
    );
  }

  // ------------------------------------------------------------
  // Shaders
  // ------------------------------------------------------------

  const shared = `
    uniform vec3 uLight;
    uniform vec3 uLightRight;
    uniform vec3 uLightUp;

    vec3 lightSpace(vec3 p) {
      vec3 d = p - vec3(0.0, 1.85, 0.0);
      return vec3(
        dot(d, uLightRight) / 4.5,
        dot(d, uLightUp) / 4.5,
        -dot(d, uLight) / 8.0
      );
    }
  `;

  const vertexShader = `#version 300 es
    precision highp float;

    layout(location=0) in vec3 aPosition;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec3 aLocal;
    layout(location=3) in float aMaterial;
    layout(location=4) in float aShade;

    uniform vec3 uEye;
    uniform vec3 uRight;
    uniform vec3 uUp;
    uniform vec3 uForward;
    uniform vec2 uProjection;
    uniform bool uShadowPass;

    out vec3 vPosition;
    out vec3 vNormal;
    out vec3 vLocal;
    out float vShade;
    flat out int vMaterial;

    ${shared}

    void main() {
      vPosition = aPosition;
      vNormal = aNormal;
      vLocal = aLocal;
      vShade = aShade;
      vMaterial = int(aMaterial + 0.5);

      if (uShadowPass) {
        gl_Position = vec4(lightSpace(aPosition), 1.0);
      } else {
        vec3 d = aPosition - uEye;
        float z = dot(d, uForward);

        gl_Position = vec4(
          dot(d, uRight) * uProjection.x,
          dot(d, uUp) * uProjection.y,
          z * 1.002002 - 0.2002002,
          z
        );
      }
    }
  `;

  const fragmentShader = `#version 300 es
    precision highp float;
    precision highp int;
    precision highp sampler2DShadow;

    in vec3 vPosition;
    in vec3 vNormal;
    in vec3 vLocal;
    in float vShade;
    flat in int vMaterial;

    uniform vec3 uEye;
    uniform sampler2DShadow uShadow;
    uniform float uShadowSize;
    uniform bool uShadowPass;

    out vec4 fragColor;

    ${shared}

    const vec3 GINGER = vec3(0.91, 0.365, 0.073);
    const vec3 HONEY = vec3(1.0, 0.588, 0.177);
    const vec3 STRIPE = vec3(0.315, 0.078, 0.018);
    const vec3 IVORY = vec3(1.0, 0.896, 0.735);
    const vec3 SNOW = vec3(1.0, 0.953, 0.846);

    float hash(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float noise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);

      return mix(
        mix(
          mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
          f.y
        ),
        mix(
          mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
          f.y
        ),
        f.z
      );
    }

    float sq(float x) {
      return x * x;
    }

    float band(float x, float w, float softness) {
      return 1.0 - smoothstep(w, w + softness, abs(x));
    }

    float ellipse(vec2 p, vec2 r) {
      return dot(p / r, p / r);
    }

    float shadowAt(vec3 p, vec3 n) {
      vec3 sc = lightSpace(p + n * 0.006) * 0.5 + 0.5;

      if (any(lessThan(sc, vec3(0.0))) ||
          any(greaterThan(sc, vec3(1.0)))) {
        return 1.0;
      }

      float bias = 0.00028 +
        0.00075 * (1.0 - max(0.0, dot(n, uLight)));

      float sum = 0.0;
      float radius = (vMaterial == 0 ? 3.2 : 1.45) / uShadowSize;

      for (int i = 0; i < 12; ++i) {
        float a = float(i) * 2.3999632;
        float r = sqrt((float(i) + 0.5) / 12.0);
        vec2 offset = vec2(cos(a), sin(a)) * r * radius;

        sum += texture(uShadow, vec3(sc.xy + offset, sc.z - bias));
      }

      return sum / 12.0;
    }

    vec3 gingerCoat(vec3 q, int part) {
      float variation = noise(q * 5.0);
      float fine = noise(q * 43.0);

      vec3 base = mix(GINGER, HONEY, 0.27 + 0.32 * variation);
      float stripe = 0.0;
      float white = 0.0;

      if (part == 1) {
        float x = abs(q.x);
        float y = q.y;
        float z = q.z;
        float angle = abs(atan(q.x, q.z));
        float waviness = 0.019 * sin(14.0 * y) +
                         0.012 * sin(22.0 * x + 7.0 * y);

        // Forehead M and the tapered markings above the eyes.
        float center = band(
          x + 0.011 * sin(y * 19.0),
          0.021 + 0.036 * smoothstep(0.20, 0.85, y), 0.025
        ) * smoothstep(0.17, 0.42, y);

        float brow = band(
          x - (0.19 + 0.13 * (y - 0.48) + waviness),
          0.025 + 0.024 * smoothstep(0.3, 0.8, y), 0.025
        ) * smoothstep(0.22, 0.45, y);

        float outer = band(
          x - (0.39 + 0.19 * (y - 0.36) + waviness),
          0.04, 0.026
        ) * smoothstep(0.26, 0.52, y);

        float bridge = band(
          y - (0.31 + 0.83 * x), 0.023, 0.025
        ) * (1.0 - smoothstep(0.15, 0.24, x));

        stripe = max(max(center, brow), max(outer, bridge));
        stripe *= smoothstep(0.0, 0.43, z);

        // Stripes radiating from the cheeks around the back of the head.
        float cheekX = angle - 1.12;
        float cheek = 0.0;

        for (int i = 0; i < 3; ++i) {
          float k = float(i);
          float h = 0.20 - 0.232 * k +
                    (0.16 - 0.067 * k) * cheekX +
                    0.04 * sin(4.2 * angle + k * 1.3);

          float taper = smoothstep(0.62 + k * 0.055, 1.18, angle);
          float line = band(y - h, 0.016 + 0.055 * taper, 0.028);

          cheek = max(cheek, line * taper);
        }

        stripe = max(stripe, cheek);

        float crown = band(
          sin(angle * 6.0 + y * 1.9 + 0.3 * sin(y * 8.0)),
          0.22, 0.16
        ) * smoothstep(0.24, 0.62, y) *
            smoothstep(0.63, 1.48, angle);

        stripe = max(stripe, crown);

        float blaze = 1.0 - smoothstep(
          0.0, 0.055,
          x - 0.092 - 0.42 * max(0.0, -y - 0.12) +
          0.022 * sin(13.0 * y)
        );

        blaze *= 1.0 - smoothstep(-0.13, 0.14, y);
        blaze *= smoothstep(0.43, 0.83, z);

        float jaw = (1.0 - smoothstep(-0.68, -0.39, y + x * 0.17))
                  * smoothstep(-0.05, 0.68, z);

        white = max(blaze, jaw);

        float cheeks = exp(-sq((x - 0.59) * 4.5) - sq((y + 0.27) * 5.0));
        base = mix(base, vec3(1.0, 0.63, 0.27), cheeks * 0.32);
      }

      if (part == 2) {
        float a = abs(atan(q.x, q.z));
        float wave = 0.105 * sin(a * 3.0 + q.y * 3.0);
        float rings = cos((q.y + wave) * 15.2 + a * 0.72);

        stripe = smoothstep(0.48, 0.86, rings)
               * smoothstep(0.36, 1.17, a);

        float bib = 0.48 - 0.19 * q.y +
                    0.035 * sin(q.y * 12.0) +
                    0.018 * sin(q.y * 24.0);

        white = (1.0 - smoothstep(bib, bib + 0.09, abs(q.x)))
              * smoothstep(0.26, 0.66, q.z);
      }

      if (part == 3 || part == 4) {
        float y = q.y + 0.107 * q.x + 0.041 * sin(q.z * 5.0);
        float rings = cos(y * (part == 3 ? 12.3 : 13.8) + 0.6);

        stripe = smoothstep(0.36, 0.86, rings) *
                 (part == 3 ? 0.79 : 0.89);

        if (part == 3) {
          white = 1.0 - smoothstep(-0.64, -0.50, y);
        }
      }

      if (part == 7) {
        float t = q.y;
        float ring = cos(t * 43.0 + 0.22 * q.x);
        stripe = smoothstep(0.18, 0.72, ring);
        white = smoothstep(0.855, 0.898, t);
        base *= 0.96 + 0.07 * t;
      }

      stripe *= 0.86 + 0.14 * fine;
      base = mix(base, STRIPE, stripe * 0.91);
      base = mix(base, mix(IVORY, SNOW, 0.43), white);

      return base * (0.942 + 0.105 * fine);
    }

    vec3 eyeColor(vec3 q, vec3 n, vec3 view) {
      vec2 uv = q.xy;
      float r = length(uv);
      float a = atan(uv.y, uv.x);

      float strands =
        0.5 + 0.25 * sin(a * 58.0 + sin(r * 15.0 + a * 8.0)) +
        0.15 * sin(a * 107.0 - r * 7.0) +
        0.1 * sin(a * 177.0 + r * 12.0);

      vec3 iris = mix(
        vec3(0.024, 0.205, 0.121),
        vec3(0.34, 0.72, 0.245),
        clamp(0.64 - uv.y * 0.59, 0.0, 1.0)
      );

      iris *= 0.75 + 0.39 * strands;
      iris += vec3(0.29, 0.26, 0.044) *
              exp(-sq((r - 0.51) * 7.0));

      iris = mix(iris, vec3(0.009, 0.048, 0.031),
                 smoothstep(0.77, 0.96, r));

      float pupil = ellipse(uv - vec2(0.0, 0.065), vec2(0.322, 0.696));

      vec3 color = mix(
        vec3(0.005, 0.012, 0.016),
        iris,
        smoothstep(0.91, 1.045, pupil)
      );

      color *= 1.0 - 0.42 * smoothstep(0.16, 0.85, uv.y);

      float sky = smoothstep(0.18, 0.92, reflect(-view, n).y);
      color += vec3(0.074, 0.13, 0.14) * sky;

      float glint = 1.0 - smoothstep(
        0.75, 1.10, ellipse(uv - vec2(-0.275, 0.365), vec2(0.156, 0.172))
      );

      float small = 1.0 - smoothstep(
        0.65, 1.15, ellipse(uv - vec2(-0.045, 0.54), vec2(0.065))
      );

      float lower = 1.0 - smoothstep(
        0.64, 1.15, ellipse(uv - vec2(0.32, -0.47), vec2(0.061))
      );

      color = mix(color, vec3(1.48, 1.48, 1.36), glint);
      color = mix(color, vec3(1.25, 1.38, 1.4), small);
      color += vec3(0.27, 0.49, 0.36) * lower;

      return color;
    }

    vec3 floorColor(vec3 p, float visibility) {
      float d = length(p.xz);
      float grain = noise(vec3(p.xz * 2.0, 8.0));

      vec3 floorBase = mix(
        vec3(0.355, 0.545, 0.498),
        vec3(0.138, 0.317, 0.325),
        smoothstep(0.8, 9.0, d)
      );

      floorBase *= 0.982 + 0.034 * grain;

      float body = exp(-ellipse(p.xz - vec2(0.0, -0.04), vec2(1.42, 0.91)));
      float feet = exp(-ellipse(
        vec2(abs(p.x) - 0.47, p.z - 0.79), vec2(0.48, 0.49)
      ));

      float rear = exp(-ellipse(
        vec2(abs(p.x) - 1.04, p.z - 0.21), vec2(0.49, 0.59)
      ));

      float ball = exp(-ellipse(
        p.xz - vec2(-1.63, 1.04), vec2(0.55, 0.48)
      ));

      float tail = exp(-ellipse(
        p.xz - vec2(1.77, -0.35), vec2(0.74, 0.49)
      ));

      float ao = 1.0 - 0.48 * body - 0.30 * feet -
                 0.24 * rear - 0.55 * ball - 0.23 * tail;

      vec3 color = floorBase * max(0.28, ao);
      color *= mix(vec3(0.62, 0.72, 0.75), vec3(1.0), visibility);

      float fog = 1.0 - exp(-0.0027 * d * d);
      return mix(color, vec3(0.183, 0.365, 0.365), fog);
    }

    vec3 finishColor(vec3 color) {
      color = max(color, vec3(0.0));
      color = color * (1.0 + color * 0.16) / (1.0 + color * 0.37);
      return pow(color, vec3(1.0 / 2.2));
    }

    void main() {
      if (uShadowPass) {
        fragColor = vec4(1.0);
        return;
      }

      int m = vMaterial;
      vec3 p = vPosition;
      vec3 q = vLocal;
      vec3 n = normalize(vNormal);
      vec3 view = normalize(uEye - p);

      if (m == 0 && uEye.y < 0.0) discard;

      float visibility = shadowAt(p, n);

      if (m == 0) {
        fragColor = vec4(finishColor(floorColor(p, visibility)), 1.0);
        return;
      }

      if (m == 10) {
        fragColor = vec4(finishColor(eyeColor(q, n, view)), 1.0);
        return;
      }

      vec3 albedo = vec3(1.0);
      float specular = 0.035;
      float gloss = 26.0;
      float softness = 0.0;
      float ao = 1.0;

      if (m == 1 || m == 2 || m == 3 || m == 4 || m == 7) {
        albedo = gingerCoat(q, m);
        softness = 1.0;
      } else if (m == 5) {
        albedo = mix(IVORY, SNOW, 0.62 + 0.22 * noise(q * 18.0));
        softness = 1.0;
      } else if (m == 6) {
        float inner = (1.0 - smoothstep(0.68, 0.85, abs(q.x)))
                    * smoothstep(0.10, 0.27, q.y)
                    * (1.0 - smoothstep(0.81, 0.95, q.y))
                    * smoothstep(0.0, 0.37, q.z);

        vec3 ear = mix(GINGER, HONEY, 0.32 + q.y * 0.22);
        ear = mix(ear, STRIPE, smoothstep(0.84, 1.0, q.y) * 0.80);

        vec3 pink = mix(
          vec3(0.67, 0.206, 0.155),
          vec3(1.0, 0.51, 0.416),
          clamp(q.y * 0.92 + abs(q.x) * 0.29, 0.0, 1.0)
        );

        pink *= 0.95 + 0.08 * noise(q * vec3(19.0, 6.0, 5.0));
        albedo = mix(ear, pink, inner);
        softness = 0.67;
      } else if (m == 8) {
        albedo = mix(IVORY, SNOW, 0.55 + 0.16 * q.y);
        softness = 0.93;
      } else if (m == 9) {
        albedo = vec3(0.049, 0.021, 0.012);
        specular = 0.065;
      } else if (m == 11) {
        albedo = mix(
          vec3(0.60, 0.14, 0.128),
          vec3(0.99, 0.407, 0.353),
          0.54 + 0.39 * q.y
        );
        specular = 0.30;
        gloss = 62.0;
      } else if (m == 12) {
        albedo = vec3(0.115, 0.034, 0.023);
        specular = 0.009;
      } else if (m == 13) {
        albedo = vec3(1.0, 0.945, 0.805);
        softness = 0.65;
        specular = 0.14;
      } else if (m == 14) {
        albedo = vec3(0.75, 0.019, 0.024);
        albedo *= 0.92 + 0.10 * noise(q * 55.0);
        specular = 0.22;
        gloss = 43.0;
      } else if (m == 15) {
        albedo = vec3(1.0, 0.55, 0.065);
        specular = 1.1;
        gloss = 77.0;
      } else if (m == 16) {
        albedo = vec3(0.105, 0.043, 0.009);
        specular = 0.04;
      } else if (m == 17 || m == 18) {
        float fiber = noise(p * 92.0);
        albedo = mix(
          vec3(0.012, 0.219, 0.259),
          vec3(0.036, 0.519, 0.505),
          0.36 + 0.40 * fiber
        );

        if (m == 17) albedo *= 0.66;
        softness = 0.9;
        specular = 0.08;
      } else if (m == 19) {
        albedo = vec3(1.0, 0.744, 0.447);
        softness = 1.0;
      } else if (m == 20) {
        albedo = vec3(0.60, 0.382, 0.241);
        softness = 0.65;
      } else if (m == 21) {
        albedo = vec3(0.354, 0.157, 0.070);
      } else if (m == 22) {
        albedo = vec3(0.94, 0.105, 0.061);
        specular = 0.24;
      } else if (m == 23) {
        albedo = vec3(0.92, 0.398, 0.351);
        softness = 0.45;
      }

      if (m == 2 || m == 3 || m == 4 || m == 5) {
        float underHead = smoothstep(1.34, 2.20, p.y)
                        * (1.0 - smoothstep(0.65, 1.54, abs(p.x)));
        ao *= 1.0 - 0.29 * underHead;
      }

      if (m == 3 || m == 5 || m == 4) {
        ao *= 0.78 + 0.22 * smoothstep(0.0, 0.48, p.y);
      }

      if (m == 8) {
        ao *= 0.86 + 0.14 * smoothstep(-1.0, 0.28, q.y);
      }

      if (m == 1) {
        ao *= 1.0 - 0.12 * smoothstep(0.40, 0.96, -q.y);
      }

      float nl = dot(n, uLight);
      float diffuse = max(0.0, (nl + 0.12 * softness) /
                               (1.0 + 0.12 * softness));

      vec3 sky = mix(
        vec3(0.305, 0.242, 0.195),
        vec3(0.485, 0.565, 0.635),
        n.y * 0.5 + 0.5
      );

      vec3 fillDir = normalize(vec3(0.85, 0.38, 0.63));
      vec3 rimDir = normalize(vec3(0.53, 0.80, -0.75));

      float fill = max(dot(n, fillDir), 0.0);
      float rim = max(dot(n, rimDir), 0.0);
      float fresnel = pow(1.0 - clamp(dot(n, view), 0.0, 1.0), 3.0);

      vec3 illumination = sky * 0.76;
      illumination += vec3(1.0, 0.854, 0.677) *
                      diffuse * 0.98 * mix(0.16, 1.0, visibility);

      illumination += vec3(0.205, 0.258, 0.295) * fill;
      illumination += vec3(0.34, 0.35, 0.292) * rim * rim;

      vec3 color = albedo * illumination * ao * vShade;

      vec3 h = normalize(uLight + view);
      float shine = pow(max(dot(n, h), 0.0), gloss);
      color += vec3(1.0, 0.89, 0.73) * shine * specular * visibility;

      float secondary = pow(
        max(dot(n, normalize(view + fillDir)), 0.0),
        gloss * 0.65
      );

      color += vec3(0.65, 0.83, 1.0) * secondary * specular * 0.40;

      color += vec3(1.0, 0.78, 0.49) *
               fresnel * softness * (0.047 + 0.23 * rim);

      if (m == 15) {
        vec3 reflected = reflect(-view, n);
        float horizon = exp(-sq((reflected.y - 0.25) * 6.0));

        color += vec3(1.0, 0.666, 0.17) *
                 (0.13 + 0.32 * fresnel + 0.24 * horizon);

        color += vec3(1.0, 0.89, 0.55) *
                 pow(max(0.0, dot(reflected, rimDir)), 24.0) * 0.72;
      }

      fragColor = vec4(finishColor(color), 1.0);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }

    return shader;
  }

  const program = gl.createProgram();
  const vs = compile(gl.VERTEX_SHADER, vertexShader);
  const fs = compile(gl.FRAGMENT_SHADER, fragmentShader);

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.useProgram(program);

  const uniforms = {};
  for (const name of [
    "uEye", "uRight", "uUp", "uForward", "uProjection",
    "uLight", "uLightRight", "uLightUp",
    "uShadow", "uShadowSize", "uShadowPass"
  ]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  // ------------------------------------------------------------
  // Procedural mesh construction
  // ------------------------------------------------------------

  const vertices = [];
  const indices = [];
  const STRIDE = 11;

  function vertex(p, n, q, material, shade = 1) {
    const index = vertices.length / STRIDE;

    vertices.push(
      p[0], p[1], p[2],
      n[0], n[1], n[2],
      q[0], q[1], q[2],
      material, shade
    );

    return index;
  }

  function triangle(a, b, c) {
    indices.push(a, b, c);
  }

  function mesh(nu, nv, evaluate, material, options = {}) {
    const grid = [];
    const wrap = options.wrap !== false;
    const shade = options.shade ?? 1;

    for (let j = 0; j <= nv; ++j) {
      const row = [];

      for (let i = 0; i <= nu; ++i) {
        const point = evaluate(i / nu, j / nv);
        row.push(point);
      }

      grid.push(row);
    }

    for (let j = 0; j <= nv; ++j) {
      for (let i = 0; i <= nu; ++i) {
        const node = grid[j][i];

        const left = wrap
          ? grid[j][i === 0 ? nu - 1 : i - 1]
          : grid[j][max(0, i - 1)];

        const right = wrap
          ? grid[j][i === nu ? 1 : i + 1]
          : grid[j][min(nu, i + 1)];

        const bottom = grid[max(0, j - 1)][i];
        const top = grid[min(nv, j + 1)][i];

        const du = sub(right.p, left.p);
        const dv = sub(top.p, bottom.p);

        let normal = node.n || unit(cross(du, dv));
        if (options.flip) normal = mul(normal, -1);

        node.n = normal;
        node.index = vertex(
          node.p, normal, node.q, material, node.shade ?? shade
        );
      }
    }

    for (let j = 0; j < nv; ++j) {
      for (let i = 0; i < nu; ++i) {
        const a = grid[j][i].index;
        const b = grid[j][i + 1].index;
        const c = grid[j + 1][i].index;
        const d = grid[j + 1][i + 1].index;

        triangle(a, b, c);
        triangle(b, d, c);
      }
    }

    return grid;
  }

  const identity = p => p;

  function ellipsoid(center, radii, material, options = {}) {
    const {
      nu = 36,
      nv = 24,
      deform = identity,
      transform = identity,
      rotation = [0, 0, 0],
      shade = 1
    } = options;

    return mesh(nu, nv, (u, v) => {
      const a = u * TAU;
      const b = (v - 0.5) * (PI - 0.0002);
      const q = [sin(a) * cos(b), sin(b), cos(a) * cos(b)];

      let p = [
        q[0] * radii[0],
        q[1] * radii[1],
        q[2] * radii[2]
      ];

      p = deform(p, q);

      if (rotation[0]) p = rotateX(p, rotation[0]);
      if (rotation[1]) p = rotateY(p, rotation[1]);
      if (rotation[2]) p = rotateZ(p, rotation[2]);

      return { p: transform(add(center, p)), q };
    }, material, { shade });
  }

  function tube(path, radius, material, options = {}) {
    const {
      steps = 32,
      sides = 9,
      transform = identity,
      shade = 1,
      closed = false,
      reference = [0, 1, 0]
    } = options;

    const frames = [];
    let previous = null;

    for (let i = 0; i <= steps; ++i) {
      const t = i / steps;
      const e = 0.0005;

      const p = path(t);
      const a = path(closed ? (t - e + 1) % 1 : max(0, t - e));
      const b = path(closed ? (t + e) % 1 : min(1, t + e));
      const tangent = unit(sub(b, a));

      let axis;

      if (previous) {
        axis = unit(sub(previous, mul(tangent, dot(previous, tangent))));
      } else {
        let ref = reference;
        if (abs(dot(tangent, ref)) > 0.94) ref = [1, 0, 0];
        axis = unit(cross(tangent, ref));
      }

      const other = unit(cross(axis, tangent));
      frames.push({ p, axis, other });
      previous = axis;
    }

    if (closed) {
      const first = frames[0];
      const last = frames[steps];

      const twist = Math.atan2(
        dot(first.axis, last.other),
        dot(first.axis, last.axis)
      );

      for (let i = 0; i <= steps; ++i) {
        const f = frames[i];
        const a = twist * i / steps;
        const x = f.axis;
        const y = f.other;

        f.axis = add(mul(x, cos(a)), mul(y, sin(a)));
        f.other = add(mul(y, cos(a)), mul(x, -sin(a)));
      }
    }

    return mesh(sides, steps, (u, v) => {
      const f = frames[Math.round(v * steps)];
      const a = u * TAU;
      const r = typeof radius === "function" ? radius(v) : radius;

      const radial = add(mul(f.axis, sin(a)), mul(f.other, cos(a)));
      const p = transform(add(f.p, mul(radial, r)));

      return {
        p,
        q: [sin(a), v, cos(a)],
        shade
      };
    }, material);
  }

  function curve(a, b, c, d, radius, material, options = {}) {
    return tube(
      t => bezier(a, b, c, d, t),
      radius,
      material,
      options
    );
  }

  function ring(center, rx, rz, radius, material, options = {}) {
    return tube(t => {
      const a = t * TAU;

      return [
        center[0] + sin(a) * rx,
        center[1],
        center[2] + cos(a) * rz
      ];
    }, radius, material, {
      steps: 80,
      sides: 10,
      closed: true,
      ...options
    });
  }

  // Fine tapered fibers follow the underlying surface and coat direction.
  function fur(grid, material, count, size, direction, filter = null) {
    const nv = grid.length - 1;
    const nu = grid[0].length - 1;

    for (let k = 0; k < count; ++k) {
      const u = random() * nu;
      const v = random() * nv;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const s = u - i;
      const t = v - j;

      const a = grid[j][i];
      const b = grid[j][i + 1];
      const c = grid[j + 1][i];
      const d = grid[j + 1][i + 1];

      function sample(key) {
        return lerp(lerp(a[key], b[key], s), lerp(c[key], d[key], s), t);
      }

      const p = sample("p");
      const n = unit(sample("n"));
      const q = sample("q");

      if (filter && !filter(q, p)) continue;

      let flow = direction(q, p, n);
      flow = sub(flow, mul(n, dot(flow, n)));

      let side = cross(n, flow);

      if (length(side) < 0.001) {
        side = cross(n, abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]);
      }

      side = unit(side);
      flow = unit(add(unit(flow), mul(side, (random() - 0.5) * 0.82)));

      const h = size * (0.48 + random() * 0.79);
      const width = h * (0.082 + random() * 0.108);

      const root = add(p, mul(n, -0.002));
      const tip = add(
        add(p, mul(flow, h)),
        mul(n, h * (0.23 + random() * 0.39))
      );

      const normal = unit(add(n, mul(side, (random() - 0.5) * 0.42)));
      const shade = 0.84 + random() * 0.265;

      const i0 = vertex(add(root, mul(side, width)), normal, q, material, shade);
      const i1 = vertex(add(root, mul(side, -width)), normal, q, material, shade);
      const i2 = vertex(tip, normal, q, material, shade * 1.055);

      triangle(i0, i1, i2);
    }
  }

  // ------------------------------------------------------------
  // Ground
  // ------------------------------------------------------------

  const groundStart = indices.length;

  const g0 = vertex([-55, -0.015, -55], [0, 1, 0], [0, 0, 0], 0);
  const g1 = vertex([-55, -0.015, 55], [0, 1, 0], [0, 0, 0], 0);
  const g2 = vertex([55, -0.015, 55], [0, 1, 0], [0, 0, 0], 0);
  const g3 = vertex([55, -0.015, -55], [0, 1, 0], [0, 0, 0], 0);

  triangle(g0, g1, g2);
  triangle(g0, g2, g3);

  const modelStart = indices.length;

  // ------------------------------------------------------------
  // Seated body
  // ------------------------------------------------------------

  const body = ellipsoid([0, 1.315, -0.115], [0.995, 1.255, 0.866], 2, {
    nu: 72,
    nv: 48,
    deform(p, q) {
      const waist = 1.0 - 0.175 * q[1] - 0.045 * q[1] * q[1];

      return [
        p[0] * waist,
        p[1],
        p[2] * (1.0 - 0.105 * q[1]) + 0.115 * q[1]
      ];
    }
  });

  fur(body, 2, 9500, 0.058,
    q => [q[0] * 0.23, -1, q[2] * 0.16],
    q => abs(q[1]) < 0.96
  );

  const bib = ellipsoid([0, 1.385, 0.589], [0.551, 0.827, 0.265], 5, {
    nu: 44,
    nv: 36,
    deform(p, q) {
      const w = 0.85 + 0.17 * q[1] + 0.10 * sin(q[1] * 4.1);
      return [p[0] * w, p[1], p[2] + 0.045 * q[1]];
    }
  });

  fur(bib, 5, 2750, 0.064, q => [q[0] * 0.42, -1, 0.1]);

  for (const side of [-1, 1]) {
    const thigh = ellipsoid(
      [side * 0.831, 0.739, -0.249],
      [0.596, 0.731, 0.704],
      4,
      {
        nu: 48,
        nv: 36,
        rotation: [0.12, side * 0.075, -side * 0.14],
        deform(p, q) {
          return [
            p[0] * (1 - 0.085 * q[1]),
            p[1],
            p[2] - 0.09 * q[1]
          ];
        }
      }
    );

    fur(thigh, 4, 3600, 0.049, q => [q[0] * 0.28, -1, -0.15]);

    const rearFoot = ellipsoid(
      [side * 1.061, 0.225, 0.279],
      [0.387, 0.231, 0.515],
      5,
      {
        nu: 36,
        nv: 24,
        rotation: [0, side * 0.215, 0],
        deform(p) {
          return [p[0], max(p[1], -0.218), p[2]];
        }
      }
    );

    fur(rearFoot, 5, 1050, 0.035, q => [q[0], -0.75, 1]);

    const arm = ellipsoid(
      [side * 0.449, 0.982, 0.574],
      [0.338, 0.849, 0.344],
      3,
      {
        nu: 44,
        nv: 36,
        rotation: [-0.125, 0, -side * 0.048],
        deform(p, q) {
          const w = 0.94 + 0.075 * q[1] + 0.065 * q[1] * q[1];
          return [p[0] * w, p[1], p[2] * w];
        }
      }
    );

    fur(arm, 3, 3200, 0.042, q => [q[0] * 0.15, -1, 0.16]);

    const paw = ellipsoid(
      [side * 0.448, 0.233, 0.844],
      [0.373, 0.246, 0.463],
      5,
      {
        nu: 44,
        nv: 28,
        deform(p) {
          return [p[0], max(-0.225, p[1]), p[2]];
        }
      }
    );

    fur(paw, 5, 1700, 0.031, q => [q[0] * 0.62, -0.59, 1]);

    // Rounded toes.
    for (let i = -1; i <= 1; ++i) {
      ellipsoid(
        [
          side * 0.448 + i * 0.172,
          0.170,
          1.091 - abs(i) * 0.035
        ],
        [0.151, 0.159, 0.194],
        5,
        {
          nu: 24,
          nv: 16,
          deform(p) {
            return [p[0], max(-0.155, p[1]), p[2]];
          }
        }
      );
    }

    for (const offset of [-0.087, 0.087]) {
      const x = side * 0.448 + offset;

      curve(
        [x, 0.128, 1.256],
        [x, 0.205, 1.269],
        [x, 0.266, 1.242],
        [x, 0.302, 1.188],
        t => 0.0088 * sin(PI * t) + 0.001,
        20,
        { steps: 15, sides: 6 }
      );
    }
  }

  // ------------------------------------------------------------
  // Curving, ring-striped tail
  // ------------------------------------------------------------

  const tailPoints = [
    [0.19, 0.61, -0.68],
    [0.68, 0.44, -0.98],
    [1.20, 0.321, -0.96],
    [1.663, 0.283, -0.723],
    [1.982, 0.333, -0.317],
    [2.151, 0.542, 0.047],
    [2.197, 0.889, 0.221],
    [2.105, 1.202, 0.275],
    [1.907, 1.377, 0.263],
    [1.724, 1.361, 0.224]
  ];

  const tailPath = t => spline(tailPoints, t);

  function tailRadius(t) {
    const base = 0.238 - 0.058 * t + 0.011 * sin(t * PI);
    const end = (t - 0.929) / 0.071;
    return base * (end <= 0 ? 1 : sqrt(max(0.0001, 1 - end * end)));
  }

  const tail = tube(tailPath, tailRadius, 7, {
    steps: 120,
    sides: 32
  });

  fur(tail, 7, 6500, 0.048, q => {
    const t = q[1];
    return sub(tailPath(min(1, t + 0.01)), tailPath(max(0, t - 0.01)));
  });

  // ------------------------------------------------------------
  // Collar, piping, hanging loop and bell
  // ------------------------------------------------------------

  mesh(112, 14, (u, v) => {
    const a = TAU * u;
    const b = TAU * v;
    const round = 0.036 * cos(b);

    return {
      p: [
        (0.86 + round) * sin(a),
        2.092 + 0.124 * sin(b) - 0.063 * cos(a),
        0.018 + (0.83 + round) * cos(a)
      ],
      q: [sin(a), sin(b), cos(a)]
    };
  }, 14, { flip: false });

  for (const y of [-0.094, 0.094]) {
    tube(t => {
      const a = TAU * t;
      return [
        0.878 * sin(a),
        2.092 + y - 0.063 * cos(a),
        0.018 + 0.848 * cos(a)
      ];
    }, 0.013, 22, { steps: 96, sides: 7, closed: true });
  }

  for (let i = 0; i < 38; ++i) {
    const a = (i + 0.5) * TAU / 38;

    tube(t => {
      const k = a + (t - 0.5) * 0.067;
      return [
        0.898 * sin(k),
        2.15 - 0.063 * cos(k),
        0.018 + 0.868 * cos(k)
      ];
    }, 0.005, 19, { steps: 4, sides: 5 });
  }

  tube(t => {
    const a = t * TAU;
    return [0.074 * sin(a), 1.985 + 0.116 * cos(a), 0.927];
  }, 0.021, 15, { steps: 44, sides: 10, closed: true });

  ellipsoid([0, 1.907, 0.958], [0.075, 0.079, 0.067], 15);

  const bellCenter = [0, 1.752, 1.001];

  ellipsoid(bellCenter, [0.218, 0.219, 0.218], 15, {
    nu: 52,
    nv: 36,
    deform(p, q) {
      const w = 1.0 - 0.07 * q[1];
      return [p[0] * w, p[1], p[2] * w];
    }
  });

  ring([0, 1.755, 1.001], 0.219, 0.219, 0.012, 15);
  ring([0, 1.735, 1.001], 0.218, 0.218, 0.005, 16);

  ellipsoid([0, 1.699, 1.218], [0.042, 0.043, 0.009], 16, {
    nu: 26,
    nv: 16,
    rotation: [0.21, 0, 0]
  });

  for (const side of [-1, 1]) {
    tube(t => {
      const a = side * (0.135 + t * 1.06);
      const y = -0.062 - 0.052 * t;
      const r = sqrt(max(0, 0.221 * 0.221 - y * y));

      return [r * sin(a), 1.752 + y, 1.001 + r * cos(a)];
    }, t => 0.009 * (1 - 0.7 * t), 16, {
      steps: 28,
      sides: 7
    });
  }

  // ------------------------------------------------------------
  // Head and ears
  // ------------------------------------------------------------

  const headCenter = [0, 3.061, 0.082];
  const headTilt = -0.057;

  function headTransform(p) {
    return add(headCenter, rotateZ(rotateY(p, 0.055), headTilt));
  }

  function headShape(p, q) {
    const cheeks = 1.0 + 0.096 * exp(-pow((q[1] + 0.29) * 2.37, 2));

    return [
      p[0] * cheeks,
      p[1],
      p[2] * (1.0 + 0.028 * (1 - q[1] * q[1]))
    ];
  }

  const head = ellipsoid([0, 0, 0], [1.296, 1.103, 1.016], 1, {
    nu: 100,
    nv: 68,
    deform: headShape,
    transform: headTransform
  });

  fur(head, 1, 23500, 0.043,
    q => rotateZ([
      q[0] * 1.18,
      q[1] * 0.57 - 0.34,
      -0.27 - q[2] * 0.21
    ], headTilt),
    q => abs(q[1]) < 0.985
  );

  for (const side of [-1, 1]) {
    const ear = mesh(60, 40, (u, t) => {
      const a = u * TAU;
      const x = sin(a);
      const z = cos(a);

      const width = 0.571 * pow(max(0.0001, 1 - t), 0.69);
      const depth = 0.345 * pow(max(0.0001, 1 - t), 0.70);

      const cx = side * (0.812 + 0.372 * t + 0.052 * sin(PI * t));

      const cavity = 0.157 *
        pow(max(0, z), 1.4) *
        smooth(0.05, 0.28, t) *
        (1 - smooth(0.64, 1.0, t)) *
        exp(-x * x * 3.8);

      const p = [
        cx + x * width,
        0.405 + 1.191 * t - 0.073 * x * side * (1 - t),
        0.011 - 0.146 * t + z * depth - cavity +
          side * x * 0.046 * (1 - t)
      ];

      return {
        p: headTransform(p),
        q: [x, t, z]
      };
    }, 6);

    fur(ear, 6, 2700, 0.040,
      q => [side * 0.34 + q[0] * 0.25, 1, -0.12],
      q => q[1] < 0.975 &&
           !(q[2] > 0.24 && abs(q[0]) < 0.77 && q[1] > 0.22)
    );

    // Soft inner-ear tufts.
    for (let k = 0; k < 47; ++k) {
      const t = 0.21 + random() * 0.43;
      const w = 0.571 * pow(1 - t, 0.69);
      const x = side * (0.812 + 0.372 * t + 0.052 * sin(PI * t));
      const direction = random() < 0.5 ? -1 : 1;
      const dx = direction * w * (0.70 + random() * 0.16);
      const y = 0.405 + 1.191 * t;
      const z = 0.011 - 0.146 * t +
                0.345 * pow(1 - t, 0.70) * 0.59;

      const p = [x + dx, y, z];
      const h = 0.046 + random() * 0.096;

      curve(
        p,
        [p[0] - direction * 0.036, y + h * 0.42, z + 0.026],
        [p[0] - direction * 0.065, y + h * 0.74, z + 0.044],
        [p[0] - direction * 0.089, y + h, z + 0.036],
        u => 0.0083 * (1 - u) + 0.0005,
        19,
        { steps: 6, sides: 4, transform: headTransform }
      );
    }

    // A few hairs extending above the ear tips.
    for (let k = 0; k < 7; ++k) {
      const dx = (random() - 0.5) * 0.065;
      const x = side * 1.179 + dx;
      const y = 1.537 + random() * 0.025;
      const h = 0.061 + random() * 0.067;

      curve(
        [x, y, -0.126],
        [x + side * 0.009, y + h * 0.35, -0.128],
        [x + side * 0.017, y + h * 0.74, -0.132],
        [x + side * 0.032, y + h, -0.147],
        t => 0.007 * (1 - t) + 0.0003,
        1,
        { steps: 6, sides: 4, transform: headTransform }
      );
    }
  }

  // ------------------------------------------------------------
  // Eyes, eyelids and eyebrows
  // ------------------------------------------------------------

  for (const side of [-1, 1]) {
    const x = side * 0.547;
    const eyeY = 0.059;
    const eyeZ = 0.946;
    const yaw = side * 0.353;

    ellipsoid(
      [x, eyeY + 0.009, eyeZ - 0.018],
      [0.362, 0.399, 0.155],
      9,
      {
        nu: 56,
        nv: 36,
        rotation: [-0.045, yaw, -side * 0.035],
        transform: headTransform
      }
    );

    ellipsoid(
      [x, eyeY, eyeZ + 0.008],
      [0.329, 0.359, 0.168],
      10,
      {
        nu: 64,
        nv: 44,
        rotation: [-0.045, yaw, -side * 0.035],
        transform: headTransform
      }
    );

    function eyePoint(a, scale, depth) {
      const p = rotateY([
        0.352 * cos(a) * scale,
        0.376 * sin(a) * scale,
        depth
      ], yaw);

      return add([x, eyeY, eyeZ], p);
    }

    tube(t => {
      const a = 0.085 + t * (PI - 0.17);
      return eyePoint(a, 1.0, 0.019);
    }, t => 0.014 + 0.019 * sin(t * PI), 9, {
      steps: 36,
      sides: 8,
      transform: headTransform
    });

    // Pale eyebrow hairs.
    for (let k = 0; k < 4; ++k) {
      const a = 0.37 + k * 0.115;
      const start = [
        side * (0.43 + k * 0.078),
        0.405 + 0.027 * sin(a * 5),
        0.894 - k * 0.052
      ];

      curve(
        start,
        [start[0] + side * 0.028, start[1] + 0.097, start[2] + 0.056],
        [start[0] + side * 0.092, start[1] + 0.162, start[2] + 0.069],
        [start[0] + side * 0.167, start[1] + 0.20 + k * 0.017, start[2] + 0.041],
        t => 0.0058 * (1 - t) + 0.0006,
        13,
        { steps: 15, sides: 5, transform: headTransform }
      );
    }
  }

  // ------------------------------------------------------------
  // Muzzle, nose, mouth and whiskers
  // ------------------------------------------------------------

  const chin = ellipsoid(
    [0, -0.581, 0.893],
    [0.453, 0.264, 0.271],
    5,
    {
      nu: 44,
      nv: 28,
      transform: headTransform
    }
  );

  fur(chin, 5, 1200, 0.031, q => [q[0] * 0.55, -1, 0.2]);

  for (const side of [-1, 1]) {
    const muzzle = ellipsoid(
      [side * 0.257, -0.35, 1.013],
      [0.386, 0.288, 0.259],
      8,
      {
        nu: 52,
        nv: 32,
        rotation: [0.035, side * 0.09, side * 0.087],
        transform: headTransform
      }
    );

    fur(muzzle, 8, 1600, 0.023,
      q => [side * 0.68 + q[0] * 0.39, -0.54, 0.16],
      q => q[2] > -0.28
    );

    for (let row = 0; row < 3; ++row) {
      for (let col = 0; col < 3; ++col) {
        const x = 0.235 + col * 0.103 + row * 0.017;
        const y = -0.296 - row * 0.067 + col * 0.017;

        const nx = (x - 0.257) / 0.386;
        const ny = (y + 0.35) / 0.288;
        const z = 1.013 + 0.259 * sqrt(max(0, 1 - nx * nx - ny * ny));

        ellipsoid(
          [side * x, y, z + 0.0005],
          [0.015, 0.013, 0.008],
          21,
          {
            nu: 12,
            nv: 8,
            transform: headTransform
          }
        );
      }
    }
  }

  ellipsoid([0, -0.231, 1.277], [0.153, 0.105, 0.086], 11, {
    nu: 44,
    nv: 28,
    transform: headTransform,
    deform(p, q) {
      return [
        p[0] * (0.84 + 0.37 * q[1]),
        p[1] + 0.015 * q[0] * q[0],
        p[2]
      ];
    }
  });

  for (const side of [-1, 1]) {
    ellipsoid(
      [side * 0.069, -0.242, 1.347],
      [0.026, 0.014, 0.009],
      12,
      {
        nu: 18,
        nv: 10,
        rotation: [0, side * 0.25, side * 0.25],
        transform: headTransform
      }
    );
  }

  curve(
    [0, -0.306, 1.267],
    [0, -0.351, 1.255],
    [0, -0.395, 1.241],
    [0, -0.431, 1.231],
    0.012, 12,
    { steps: 15, sides: 8, transform: headTransform }
  );

  for (const side of [-1, 1]) {
    curve(
      [0, -0.426, 1.232],
      [side * 0.074, -0.531, 1.237],
      [side * 0.205, -0.554, 1.213],
      [side * 0.291, -0.484, 1.226],
      t => 0.013 * (1.0 - 0.71 * t) + 0.001,
      12,
      { steps: 27, sides: 8, transform: headTransform }
    );
  }

  const whiskers = [
    [0.344, -0.271, 1.256, 1.465, 0.031, 1.116],
    [0.411, -0.323, 1.245, 1.622, -0.188, 1.213],
    [0.422, -0.384, 1.237, 1.649, -0.421, 1.146],
    [0.359, -0.438, 1.237, 1.503, -0.664, 1.004],
    [0.298, -0.471, 1.222, 1.261, -0.812, 0.964]
  ];

  for (const side of [-1, 1]) {
    whiskers.forEach((w, i) => {
      const [x, y, z, endX, endY, endZ] = w;
      const dy = endY - y;

      curve(
        [side * x, y, z],
        [side * (x + 0.32), y + dy * 0.58 + 0.039, z + 0.122],
        [side * (endX - 0.26), endY + 0.054, endZ + 0.095],
        [side * endX, endY + side * 0.012 * i, endZ],
        t => 0.0089 * pow(1 - t, 0.71) + 0.0008,
        13,
        {
          steps: 32,
          sides: 6,
          transform: headTransform
        }
      );
    });
  }

  // ------------------------------------------------------------
  // A wound ball of yarn and its loose end
  // ------------------------------------------------------------

  const yarnCenter = [-1.63, 0.549, 1.04];

  ellipsoid(yarnCenter, [0.497, 0.497, 0.497], 17, {
    nu: 56,
    nv: 36
  });

  const yarnAxes = [
    [0.14, 0.96, 0.24],
    [0.92, 0.24, -0.31],
    [-0.46, 0.77, 0.44],
    [0.36, 0.51, 0.78],
    [-0.78, 0.31, 0.54],
    [0.61, 0.75, -0.25],
    [-0.18, 0.44, 0.88],
    [0.70, -0.16, 0.69],
    [0.10, 0.99, -0.12]
  ];

  yarnAxes.forEach((axis, group) => {
    const n = unit(axis);
    const a = unit(cross(n, abs(n[1]) > 0.91 ? [1, 0, 0] : [0, 1, 0]));
    const b = unit(cross(n, a));

    const count = group < 3 ? 16 : 11;
    const spread = group < 3 ? 0.38 : 0.224;
    const offset = group < 3 ? 0 : (random() - 0.5) * 0.35;
    const phase = random() * TAU;

    for (let j = 0; j < count; ++j) {
      const h = offset + (j / (count - 1) - 0.5) * spread * 2;
      const radius = 0.498 + group * 0.0042 + random() * 0.002;
      const shade = 0.77 + random() * 0.38;

      tube(t => {
        const theta = t * TAU;
        const z = h + 0.009 * sin(theta * 3 + phase)
                    + 0.003 * sin(theta * 7 + j * 0.31);

        const r = sqrt(max(0.0001, radius * radius - z * z));
        const radial = add(mul(a, cos(theta)), mul(b, sin(theta)));

        return add(yarnCenter, add(mul(n, z), mul(radial, r)));
      }, 0.0133, 18, {
        steps: 76,
        sides: 6,
        closed: true,
        shade
      });
    }
  });

  // Individual fuzzy fibers along the outside of the yarn.
  for (let i = 0; i < 880; ++i) {
    const a = random() * TAU;
    const y = random() * 2 - 1;
    const r = sqrt(1 - y * y);
    const n = [r * sin(a), y, r * cos(a)];

    const p = add(yarnCenter, mul(n, 0.526 + random() * 0.009));
    const tangent = unit(cross(n, [0.4, 0.78, 0.22]));
    const side = unit(cross(tangent, n));
    const h = 0.013 + random() * 0.033;
    const tip = add(add(p, mul(tangent, h)), mul(n, h * 0.47));

    const i0 = vertex(add(p, mul(side, 0.0024)), n, n, 18, 1.12);
    const i1 = vertex(add(p, mul(side, -0.0024)), n, n, 18, 1.02);
    const i2 = vertex(tip, n, n, 18, 1.15);
    triangle(i0, i1, i2);
  }

  const looseYarn = [
    [-1.79, 0.237, 1.438],
    [-1.893, 0.089, 1.46],
    [-1.853, 0.018, 1.606],
    [-1.568, 0.015, 1.754],
    [-1.165, 0.019, 1.762],
    [-0.898, 0.016, 1.612],
    [-0.659, 0.017, 1.577],
    [-0.454, 0.016, 1.686],
    [-0.578, 0.016, 1.826],
    [-0.833, 0.017, 1.899],
    [-0.956, 0.016, 2.026],
    [-0.729, 0.017, 2.112],
    [-0.412, 0.018, 2.041],
    [-0.251, 0.017, 2.075]
  ];

  tube(t => spline(looseYarn, t), 0.019, 18, {
    steps: 180,
    sides: 9
  });

  const threadEnd = looseYarn[looseYarn.length - 1];

  for (let k = 0; k < 5; ++k) {
    curve(
      threadEnd,
      add(threadEnd, [0.018, 0.003, 0.005]),
      add(threadEnd, [0.037, 0.009, (random() - 0.5) * 0.028]),
      add(threadEnd, [0.061, 0.002, (random() - 0.5) * 0.043]),
      t => 0.005 * (1 - t) + 0.0004,
      18,
      { steps: 7, sides: 4 }
    );
  }

  // ------------------------------------------------------------
  // Upload the static scene
  // ------------------------------------------------------------

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint32Array(indices),
    gl.STATIC_DRAW
  );

  const indexCount = indices.length;
  vertices.length = 0;
  indices.length = 0;

  const attributes = [
    [0, 3, 0],
    [1, 3, 3],
    [2, 3, 6],
    [3, 1, 9],
    [4, 1, 10]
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

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);

  const light = unit([-0.62, 1.06, 0.71]);
  const lightRight = unit(cross([0, 1, 0], light));
  const lightUp = unit(cross(light, lightRight));

  gl.uniform3fv(uniforms.uLight, light);
  gl.uniform3fv(uniforms.uLightRight, lightRight);
  gl.uniform3fv(uniforms.uLightUp, lightUp);

  // ------------------------------------------------------------
  // Static directional shadow map
  // ------------------------------------------------------------

  const shadowSize = min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shadowTexture = gl.createTexture();

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadowTexture);

  gl.texStorage2D(
    gl.TEXTURE_2D,
    1,
    gl.DEPTH_COMPONENT24,
    shadowSize,
    shadowSize
  );

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

  const shadowFramebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFramebuffer);

  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    shadowTexture,
    0
  );

  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);

  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error("Could not create the shadow framebuffer.");
  }

  gl.uniform1i(uniforms.uShadow, 0);
  gl.uniform1f(uniforms.uShadowSize, shadowSize);

  // A separate complete texture avoids sampling the active depth attachment.
  const placeholder = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, placeholder);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE
  );

  gl.viewport(0, 0, shadowSize, shadowSize);
  gl.clearDepth(1);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(uniforms.uShadowPass, 1);

  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.2, 1.6);

  gl.drawElements(
    gl.TRIANGLES,
    indexCount - modelStart,
    gl.UNSIGNED_INT,
    modelStart * 4
  );

  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
  gl.deleteTexture(placeholder);
  gl.uniform1i(uniforms.uShadowPass, 0);

  // ------------------------------------------------------------
  // Responsive orbit camera
  // ------------------------------------------------------------

  const target = [0.035, 2.255, 0.095];

  let yaw = 0.135;
  let pitch = 0.143;
  let zoom = 1;

  let dirty = true;
  let frame = 0;

  function requestRender() {
    dirty = true;

    if (!frame) {
      frame = requestAnimationFrame(render);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = min(window.devicePixelRatio || 1, 2);
    const width = max(1, Math.round(rect.width * ratio));
    const height = max(1, Math.round(rect.height * ratio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      dirty = true;
    }
  }

  function render() {
    frame = 0;
    resize();

    if (!dirty) return;
    dirty = false;

    const aspect = canvas.width / canvas.height;
    const fov = 28 * PI / 180;
    const focal = 1 / Math.tan(fov * 0.5);

    const fit = max(1, 1 / aspect);
    const distance = 10.86 * fit / zoom;

    const orbit = [
      sin(yaw) * cos(pitch),
      sin(pitch),
      cos(yaw) * cos(pitch)
    ];

    const eye = add(target, mul(orbit, distance));
    const forward = unit(sub(target, eye));
    const right = unit(cross(forward, [0, 1, 0]));
    const up = unit(cross(right, forward));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.449, 0.605, 0.605, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.uniform3fv(uniforms.uEye, eye);
    gl.uniform3fv(uniforms.uRight, right);
    gl.uniform3fv(uniforms.uUp, up);
    gl.uniform3fv(uniforms.uForward, forward);
    gl.uniform2f(uniforms.uProjection, focal / aspect, focal);

    gl.drawElements(
      gl.TRIANGLES,
      indexCount - groundStart,
      gl.UNSIGNED_INT,
      groundStart * 4
    );
  }

  // ------------------------------------------------------------
  // Pointer drag, pinch and wheel
  // ------------------------------------------------------------

  const pointers = new Map();

  function pointerState() {
    const points = [...pointers.values()];

    if (points.length === 0) return null;

    if (points.length === 1) {
      return { x: points[0].x, y: points[0].y, distance: 0 };
    }

    const a = points[0];
    const b = points[1];

    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      distance: Math.hypot(a.x - b.x, a.y - b.y)
    };
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    canvas.setPointerCapture(event.pointerId);

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    if (!pointers.has(event.pointerId)) return;

    const previous = pointerState();

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    const current = pointerState();
    const scale = 4.25 / max(160, min(canvas.clientWidth, canvas.clientHeight));

    yaw -= (current.x - previous.x) * scale;
    pitch = clamp(
      pitch + (current.y - previous.y) * scale,
      -1.42,
      1.48
    );

    if (previous.distance > 1 && current.distance > 1) {
      zoom = clamp(
        zoom * current.distance / previous.distance,
        0.54,
        3.15
      );
    }

    requestRender();
  });

  function releasePointer(event) {
    pointers.delete(event.pointerId);

    if (pointers.size === 0) {
      canvas.style.cursor = "grab";
    }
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

    zoom = clamp(zoom * exp(-delta * 0.00115), 0.54, 3.15);
    requestRender();
  }, { passive: false });

  window.addEventListener("resize", requestRender);

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(requestRender);
    observer.observe(canvas);
  }

  requestRender();
})();
