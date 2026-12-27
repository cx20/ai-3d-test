(() => {
  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
  });
  if (!gl) return;

  canvas.style.touchAction = "none";
  canvas.style.userSelect = "none";

  const SNOW = 0, HAT = 1, SCARF = 2, STONE = 3, CARROT = 4;
  const WOOD = 5, BRASS = 6, GLOW = 7, FOLIAGE = 8, SKY = 9, HALO = 10;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s) || "shader");
    }
    return s;
  }

  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, "aPos");
    gl.bindAttribLocation(p, 1, "aNrm");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || "link");
    }
    return p;
  }

  const lit = program(`#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNrm;
    uniform mat4 uMVP, uModel;
    uniform mat3 uNMat;
    out vec3 vWorld, vNrm;
    void main() {
      vec4 w = uModel * vec4(aPos, 1.0);
      vWorld = w.xyz;
      vNrm = uNMat * aNrm;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }`, `#version 300 es
    precision highp float;
    in vec3 vWorld, vNrm;
    uniform mat4 uLightVP;
    uniform vec3 uCam, uLightDir, uLantern;
    uniform float uMat, uTime, uFlicker;
    uniform sampler2D uShadow;
    out vec4 fragColor;

    float hash(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float shadowOf(vec3 n) {
      vec4 lc = uLightVP * vec4(vWorld + n * 0.03, 1.0);
      vec3 p = lc.xyz / lc.w * 0.5 + 0.5;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
      float bias = 0.0016 + 0.0022 * (1.0 - clamp(dot(n, uLightDir), 0.0, 1.0));
      vec2 ts = 1.0 / vec2(textureSize(uShadow, 0));
      float vis = 0.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          float d = texture(uShadow, p.xy + vec2(i, j) * ts * 1.35).r;
          vis += p.z - bias > d ? 0.22 : 1.0;
        }
      }
      return vis / 9.0;
    }

    void main() {
      int id = int(uMat + 0.5);
      vec3 Nw = normalize(vNrm);
      if (id == 9) {
        float e = normalize(vWorld - uCam).y;
        vec3 sky = mix(vec3(0.98, 0.86, 0.74), vec3(0.55, 0.73, 0.92), smoothstep(-0.08, 0.42, e));
        sky = mix(sky, vec3(0.28, 0.46, 0.74), smoothstep(0.25, 0.95, e));
        fragColor = vec4(sky, 1.0);
        return;
      }
      if (id == 7) {
        float f = 0.85 + 0.15 * uFlicker;
        fragColor = vec4(vec3(1.0, 0.62, 0.28) * (1.7 * f), 1.0);
        return;
      }
      if (id == 10) {
        float a = 0.22 + 0.08 * uFlicker;
        fragColor = vec4(1.0, 0.58, 0.22, a);
        return;
      }

      vec3 n = Nw;
      if (id == 0 || id == 8) {
        vec3 g = vec3(hash(vWorld * 9.0), hash(vWorld.zyx * 9.0), hash(vWorld.yzx * 8.0)) - 0.5;
        n = normalize(Nw + g * (id == 0 ? 0.16 : 0.08));
      }
      vec3 V = normalize(uCam - vWorld);
      vec3 L = normalize(uLightDir);
      vec3 H = normalize(L + V);
      float ndl = dot(n, L);
      float sh = shadowOf(n);

      vec3 albedo = vec3(0.93);
      float rough = 0.55;
      float specK = 0.08;
      float wrap = 0.25;
      if (id == 0) {
        float m = hash(floor(vWorld * 5.0 + 0.2));
        albedo = mix(vec3(0.90, 0.94, 0.98), vec3(1.0, 0.99, 0.97), m);
        rough = 0.72; specK = 0.07; wrap = 0.42;
        float sp = hash(floor(vWorld * 42.0));
        float glint = pow(clamp(dot(normalize(n + (hash(vWorld) - 0.5) * 0.8), V), 0.0, 1.0), 30.0);
        albedo += (sp > 0.965 ? 0.55 : 0.0) * glint * (0.65 + 0.35 * sin(uTime * 2.5 + sp * 40.0));
      } else if (id == 1) {
        albedo = vec3(0.015, 0.016, 0.02);
        rough = 0.18; specK = 0.62; wrap = 0.0;
      } else if (id == 2) {
        float w = 0.92 + 0.08 * hash(vWorld * 14.0);
        albedo = vec3(0.72, 0.06, 0.09) * w;
        rough = 0.62; specK = 0.12; wrap = 0.2;
      } else if (id == 3) {
        albedo = vec3(0.035, 0.034, 0.032);
        rough = 0.78; specK = 0.18; wrap = 0.0;
      } else if (id == 4) {
        float rib = 0.85 + 0.15 * sin(vWorld.y * 40.0 + vWorld.z * 30.0);
        albedo = vec3(0.92, 0.32, 0.05) * rib;
        rough = 0.4; specK = 0.22;
      } else if (id == 5) {
        albedo = mix(vec3(0.28, 0.16, 0.08), vec3(0.42, 0.26, 0.13), hash(vWorld * 7.0));
        rough = 0.8; specK = 0.05;
      } else if (id == 6) {
        albedo = vec3(0.62, 0.44, 0.18);
        rough = 0.28; specK = 0.45;
      } else if (id == 8) {
        float snow = smoothstep(0.25, 0.72, Nw.y);
        snow *= 0.75 + 0.25 * hash(floor(vWorld * 4.0));
        vec3 needle = mix(vec3(0.05, 0.18, 0.08), vec3(0.12, 0.32, 0.14), hash(vWorld * 3.0));
        albedo = mix(needle, vec3(0.95, 0.97, 0.99), snow);
        rough = mix(0.7, 0.55, snow);
        specK = mix(0.04, 0.08, snow);
        wrap = 0.15;
      }

      float diff = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
      float spec = pow(clamp(dot(n, H), 0.0, 1.0), mix(10.0, 90.0, 1.0 - rough)) * specK;
      if (id == 1) {
        vec3 T = normalize(cross(n, vec3(0.0, 1.0, 0.15)));
        spec += pow(sqrt(1.0 - clamp(dot(T, H) * dot(T, H), 0.0, 1.0)), 28.0) * 0.28;
      }
      vec3 amb = mix(vec3(0.38, 0.44, 0.52), vec3(0.78, 0.84, 0.92), n.y * 0.5 + 0.5);
      vec3 key = vec3(1.0, 0.95, 0.88) * diff * sh;
      vec3 toLan = uLantern - vWorld;
      float dl = length(toLan);
      vec3 ldir = toLan / max(dl, 1e-3);
      float att = 1.0 / (1.0 + dl * dl * 0.42);
      float warm = (0.85 + 0.15 * uFlicker) * att * clamp(dot(n, ldir), 0.0, 1.0);
      vec3 lamp = vec3(1.0, 0.52, 0.18) * warm * 3.1;
      vec3 color = albedo * (amb * 0.42 + key) + spec * sh * vec3(1.0, 0.98, 0.94) + lamp * albedo;
      if (id == 6) color += vec3(1.0, 0.45, 0.12) * warm * 0.35;
      color = pow(max(color, 0.0), vec3(0.92));
      fragColor = vec4(color, 1.0);
    }`);

  const depthProg = program(`#version 300 es
    layout(location=0) in vec3 aPos;
    uniform mat4 uMVP;
    void main() { gl_Position = uMVP * vec4(aPos, 1.0); }`, `#version 300 es
    precision highp float;
    void main() {}`);

  const flakeProg = program(`#version 300 es
    layout(location=0) in vec4 aFlake;
    uniform mat4 uVP;
    uniform float uTime, uPointScale;
    void main() {
      float span = 4.4;
      float y = mod(aFlake.y - uTime * aFlake.w, span);
      vec3 p = vec3(aFlake.x + sin(uTime * 0.35 + aFlake.z * 2.0) * 0.1, y, aFlake.z);
      gl_Position = uVP * vec4(p, 1.0);
      gl_PointSize = uPointScale * (1.6 + aFlake.w * 1.4) / max(gl_Position.w, 0.15);
    }`, `#version 300 es
    precision highp float;
    out vec4 fragColor;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float a = smoothstep(0.5, 0.12, d) * 0.8;
      fragColor = vec4(0.96, 0.98, 1.0, a);
    }`);

  const loc = {
    mvp: gl.getUniformLocation(lit, "uMVP"),
    model: gl.getUniformLocation(lit, "uModel"),
    nmat: gl.getUniformLocation(lit, "uNMat"),
    lightVP: gl.getUniformLocation(lit, "uLightVP"),
    cam: gl.getUniformLocation(lit, "uCam"),
    lightDir: gl.getUniformLocation(lit, "uLightDir"),
    lantern: gl.getUniformLocation(lit, "uLantern"),
    mat: gl.getUniformLocation(lit, "uMat"),
    time: gl.getUniformLocation(lit, "uTime"),
    flicker: gl.getUniformLocation(lit, "uFlicker"),
    shadow: gl.getUniformLocation(lit, "uShadow"),
    dMVP: gl.getUniformLocation(depthProg, "uMVP"),
    fVP: gl.getUniformLocation(flakeProg, "uVP"),
    fTime: gl.getUniformLocation(flakeProg, "uTime"),
    fScale: gl.getUniformLocation(flakeProg, "uPointScale"),
  };

  function ident() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }
  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function translation(x, y, z) {
    const m = ident();
    m[12] = x; m[13] = y; m[14] = z;
    return m;
  }
  function scaling(x, y, z) {
    const m = new Float32Array(16);
    m[0] = x; m[5] = y; m[10] = z; m[15] = 1;
    return m;
  }
  function rotationX(a) {
    const c = Math.cos(a), s = Math.sin(a), m = ident();
    m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
    return m;
  }
  function rotationY(a) {
    const c = Math.cos(a), s = Math.sin(a), m = ident();
    m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
    return m;
  }
  function rotationZ(a) {
    const c = Math.cos(a), s = Math.sin(a), m = ident();
    m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
    return m;
  }
  function trs(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    return mul(translation(tx, ty, tz), mul(rotationX(rx), mul(rotationY(ry), mul(rotationZ(rz), scaling(sx, sy, sz)))));
  }
  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function placeAlongY(tx, ty, tz, dir, radius, length) {
    const y = norm(dir);
    const hint = Math.abs(y[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    const x = norm(cross(hint, y));
    const z = cross(x, y);
    const r = ident();
    r[0] = x[0]; r[1] = x[1]; r[2] = x[2];
    r[4] = y[0]; r[5] = y[1]; r[6] = y[2];
    r[8] = z[0]; r[9] = z[1]; r[10] = z[2];
    return mul(translation(tx, ty, tz), mul(r, scaling(radius, length, radius)));
  }
  function normalMatrix(m) {
    const a = m[0], b = m[1], c = m[2];
    const d = m[4], e = m[5], f = m[6];
    const g = m[8], h = m[9], i = m[10];
    const c00 = e * i - h * f, c01 = h * c - b * i, c02 = b * f - e * c;
    const c10 = g * f - d * i, c11 = a * i - g * c, c12 = d * c - a * f;
    const c20 = d * h - g * e, c21 = g * b - a * h, c22 = a * e - d * b;
    const det = a * c00 + d * c01 + g * c02 || 1;
    const inv = 1 / det;
    return new Float32Array([
      c00 * inv, c10 * inv, c20 * inv,
      c01 * inv, c11 * inv, c21 * inv,
      c02 * inv, c12 * inv, c22 * inv,
    ]);
  }
  function lookAt(eye, target, up) {
    const f = norm([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
    const s = norm(cross(f, up));
    const u = cross(s, f);
    const m = new Float32Array(16);
    m[0] = s[0]; m[1] = u[0]; m[2] = -f[0];
    m[4] = s[1]; m[5] = u[1]; m[6] = -f[1];
    m[8] = s[2]; m[9] = u[2]; m[10] = -f[2];
    m[12] = -dot(s, eye); m[13] = -dot(u, eye); m[14] = dot(f, eye);
    m[15] = 1;
    return m;
  }
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy * 0.5);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) / (near - far);
    m[11] = -1;
    m[14] = (2 * far * near) / (near - far);
    return m;
  }
  function ortho(l, r, b, t, n, f) {
    const m = new Float32Array(16);
    m[0] = 2 / (r - l);
    m[5] = 2 / (t - b);
    m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l);
    m[13] = -(t + b) / (t - b);
    m[14] = -(f + n) / (f - n);
    m[15] = 1;
    return m;
  }

  function Mesh(positions, normals, indices) {
    this.count = indices.length;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const nb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  function makeSphere(seg, rings) {
    const p = [], nrm = [], ix = [];
    for (let y = 0; y <= rings; y++) {
      const phi = (y / rings) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let x = 0; x <= seg; x++) {
        const th = (x / seg) * Math.PI * 2;
        const px = sp * Math.cos(th), py = cp, pz = sp * Math.sin(th);
        p.push(px, py, pz);
        nrm.push(px, py, pz);
      }
    }
    const st = seg + 1;
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < seg; x++) {
        const i = y * st + x;
        ix.push(i, i + st, i + 1, i + 1, i + st, i + st + 1);
      }
    }
    return new Mesh(p, nrm, ix);
  }

  function makeCylinder(seg) {
    const p = [], nrm = [], ix = [];
    const push = (x, y, z, nx, ny, nz) => {
      p.push(x, y, z);
      nrm.push(nx, ny, nz);
      return p.length / 3 - 1;
    };
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      push(c, 0, s, c, 0, s);
      push(c, 1, s, c, 0, s);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    const topC = push(0, 1, 0, 0, 1, 0);
    const botC = push(0, 0, 0, 0, -1, 0);
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2;
      const t1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(t0), s0 = Math.sin(t0);
      const c1 = Math.cos(t1), s1 = Math.sin(t1);
      const b0 = push(c0, 0, s0, 0, -1, 0);
      const b1 = push(c1, 0, s1, 0, -1, 0);
      const u0 = push(c0, 1, s0, 0, 1, 0);
      const u1 = push(c1, 1, s1, 0, 1, 0);
      ix.push(botC, b1, b0, topC, u0, u1);
    }
    return new Mesh(p, nrm, ix);
  }

  function makeCone(seg) {
    const p = [], nrm = [], ix = [];
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      const nl = Math.hypot(1, 1);
      const nx = c / nl, ny = 1 / nl, nz = s / nl;
      p.push(c, 0, s, 0, 1, 0);
      nrm.push(nx, ny, nz, nx, ny, nz);
    }
    for (let i = 0; i < seg; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2);
    const center = p.length / 3;
    p.push(0, 0, 0);
    nrm.push(0, -1, 0);
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2;
      const t1 = ((i + 1) / seg) * Math.PI * 2;
      const i0 = p.length / 3;
      p.push(Math.cos(t0), 0, Math.sin(t0), Math.cos(t1), 0, Math.sin(t1));
      nrm.push(0, -1, 0, 0, -1, 0);
      ix.push(center, i0 + 1, i0);
    }
    return new Mesh(p, nrm, ix);
  }

  function makeTorus(R, r, seg, tube) {
    const p = [], nrm = [], ix = [];
    for (let i = 0; i <= seg; i++) {
      const u = (i / seg) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= tube; j++) {
        const v = (j / tube) * Math.PI * 2;
        const cv = Math.cos(v), sv = Math.sin(v);
        p.push((R + r * cv) * cu, r * sv, (R + r * cv) * su);
        nrm.push(cv * cu, sv, cv * su);
      }
    }
    const st = tube + 1;
    for (let i = 0; i < seg; i++) {
      for (let j = 0; j < tube; j++) {
        const a = i * st + j;
        ix.push(a, a + 1, a + st, a + 1, a + st + 1, a + st);
      }
    }
    return new Mesh(p, nrm, ix);
  }

  function makeBox() {
    const p = [], nrm = [], ix = [];
    const faces = [
      [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
      [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
      [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
      [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
      [[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]],
      [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]],
    ];
    for (const [normal, verts] of faces) {
      const s = p.length / 3;
      for (const v of verts) {
        p.push(v[0] * 0.5, v[1] * 0.5, v[2] * 0.5);
        nrm.push(normal[0], normal[1], normal[2]);
      }
      ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
    return new Mesh(p, nrm, ix);
  }

  function makeGround() {
    return new Mesh(
      [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1],
      [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      [0, 3, 2, 0, 2, 1]
    );
  }

  function makeRibbon(bend) {
    const seg = 18;
    const p = [], nrm = [], ix = [];
    const half = 0.085;
    const pts = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      pts.push([
        Math.sin(t * 2.4) * 0.05 * bend + t * 0.04 * bend,
        -t * 0.78,
        0.02 + Math.sin(t * Math.PI) * 0.11,
      ]);
    }
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const cur = pts[i];
      const nxt = pts[Math.min(seg, i + 1)];
      const prv = pts[Math.max(0, i - 1)];
      const tan = norm([nxt[0] - prv[0], nxt[1] - prv[1], nxt[2] - prv[2]]);
      let side = norm(cross(tan, [0, 0, 1]));
      if (side[0] < 0) side = [-side[0], -side[1], -side[2]];
      const nr = norm(cross(tan, side));
      p.push(cur[0] - side[0] * half, cur[1] - side[1] * half, cur[2] - side[2] * half);
      p.push(cur[0] + side[0] * half, cur[1] + side[1] * half, cur[2] + side[2] * half);
      nrm.push(nr[0], nr[1], nr[2], nr[0], nr[1], nr[2]);
      void t;
    }
    const base = p.length / 3;
    for (let i = 0; i < base; i++) nrm.push(-nrm[i * 3], -nrm[i * 3 + 1], -nrm[i * 3 + 2]);
    for (let i = 0; i < base * 3; i++) p.push(p[i]);
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      const b = base + a;
      ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    return new Mesh(p, nrm, ix);
  }

  const sphere = makeSphere(36, 24);
  const cylinder = makeCylinder(28);
  const cone = makeCone(24);
  const torus = makeTorus(0.30, 0.055, 28, 12);
  const box = makeBox();
  const ground = makeGround();
  const ribbonA = makeRibbon(1);
  const ribbonB = makeRibbon(-1);

  const opaque = [];
  const blended = [];
  function add(mesh, matrix, mat, opt) {
    const node = {
      mesh, matrix, mat,
      nmat: normalMatrix(matrix),
      sky: opt && opt.sky,
      blend: opt && opt.blend,
    };
    (node.blend ? blended : opaque).push(node);
  }

  const r1 = 0.68, yb = 0.56;
  const r2 = 0.48, ym = 1.52;
  const r3 = 0.33, yh = 2.19;
  const neckY = 1.94;

  add(sphere, trs(0, 0, 0, 0, 0, 0, 42, 42, 42), SKY, { sky: true });
  add(ground, scaling(24, 1, 24), SNOW);
  add(sphere, trs(0, 0.05, 0.05, 0, 0, 0, 1.15, 0.07, 1.05), SNOW);
  add(sphere, trs(-1.35, 0.04, -0.45, 0, 0.4, 0, 0.7, 0.05, 0.55), SNOW);

  add(sphere, scaling(r1, r1 * 0.96, r1).map ? null : trs(0, yb, 0, 0, 0, 0, r1, r1 * 0.96, r1), SNOW);
  add(sphere, trs(0, ym, 0, 0, 0, 0, r2, r2 * 0.97, r2), SNOW);
  add(sphere, trs(0, yh, 0, 0, 0, 0, r3, r3, r3), SNOW);

  function onHead(x, y, z, embed) {
    const l = Math.hypot(x, y, z) || 1;
    const k = (r3 - embed) / l;
    return [x * k, yh + y * k, z * k];
  }
  function stone(dir, rad, sy) {
    const c = onHead(dir[0], dir[1], dir[2], rad * 0.35);
    add(sphere, trs(c[0], c[1], c[2], 0, 0, 0, rad, rad * (sy || 0.85), rad * 0.72), STONE);
  }
  stone([0.24, 0.16, 0.86], 0.042);
  stone([-0.24, 0.15, 0.86], 0.04);
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) / 2;
    stone([u * 0.30, -0.20 - Math.cos(u * 1.15) * 0.07, 0.78], 0.026, 0.7);
  }
  const noseBase = onHead(0, -0.04, 1, 0.01);
  add(cone, placeAlongY(noseBase[0], noseBase[1], noseBase[2], [0, -0.22, 1], 0.055, 0.30), CARROT);

  const brimY = yh + r3 * 0.62;
  add(cylinder, trs(0, brimY, 0, 0, 0.2, 0, 0.52, 0.018, 0.52), HAT);
  add(cylinder, trs(0, brimY + 0.012, 0, 0, 0.2, 0, 0.27, 0.50, 0.27), HAT);
  add(cylinder, trs(0, brimY + 0.02, 0, 0, 0.2, 0, 0.278, 0.055, 0.278), HAT);
  add(sphere, trs(0.22, brimY + 0.03, 0.18, 0, 0, 0, 0.10, 0.035, 0.08), SNOW);
  add(sphere, trs(-0.12, brimY + 0.028, -0.22, 0, 0, 0, 0.07, 0.025, 0.06), SNOW);

  add(torus, trs(0, neckY, 0.02, 0.35, 0.2, 0.05, 1, 0.85, 1), SCARF);
  add(ribbonA, trs(0.06, neckY - 0.02, 0.30, 0.2, 0.15, 0.25, 1, 1, 1), SCARF);
  add(ribbonB, trs(-0.08, neckY - 0.01, 0.28, 0.05, -0.35, -0.2, 0.92, 1.05, 1), SCARF);

  for (const by of [ym - 0.16, ym + 0.02, ym + 0.18]) {
    const dy = by - ym;
    const hz = Math.sqrt(Math.max(0.04, r2 * r2 - dy * dy));
    add(sphere, trs(0, by, hz * 0.9, 0, 0, 0, 0.042, 0.042, 0.028), STONE);
  }

  function arm(origin, dir, len, rad) {
    add(cylinder, placeAlongY(origin[0], origin[1], origin[2], dir, rad, len), WOOD);
    const tip = [origin[0] + dir[0] * len * 0.72, origin[1] + dir[1] * len * 0.72, origin[2] + dir[2] * len * 0.72];
    const side = norm(cross(dir, [0, 1, 0.2]));
    add(cylinder, placeAlongY(tip[0], tip[1], tip[2], norm([side[0] * 0.8 + dir[0] * 0.3, 0.55, side[2] * 0.5]), rad * 0.45, len * 0.38), WOOD);
    add(cylinder, placeAlongY(tip[0], tip[1], tip[2], norm([-side[0] * 0.7 + dir[0] * 0.2, -0.15, 0.8]), rad * 0.38, len * 0.28), WOOD);
  }
  arm([-r2 * 0.82, ym + 0.08, 0.05], norm([-0.9, 0.42, 0.28]), 0.62, 0.035);
  arm([r2 * 0.82, ym + 0.02, 0.02], norm([0.88, 0.28, 0.35]), 0.58, 0.032);

  const tx = -1.58, tz = -0.78;
  add(cylinder, trs(tx, 0.01, tz, 0, 0.4, 0, 0.07, 0.42, 0.07), WOOD);
  const layers = [[0.36, 0.62, 0.58], [0.72, 0.5, 0.5], [1.05, 0.38, 0.44], [1.36, 0.26, 0.36], [1.64, 0.15, 0.28]];
  for (const [y, rad, h] of layers) {
    add(cone, trs(tx, y, tz, 0, 0, 0, rad, h, rad), FOLIAGE);
    add(sphere, trs(tx + rad * 0.15, y + h * 0.62, tz + rad * 0.05, 0, 0, 0, rad * 0.22, 0.035, rad * 0.18), SNOW);
  }
  add(sphere, trs(tx, 0.03, tz, 0, 0, 0, 0.55, 0.05, 0.5), SNOW);

  const lx = 1.18, lz = 1.02;
  const lantern = [lx, 0.18, lz];
  add(cylinder, trs(lx, 0.005, lz, 0, 0, 0, 0.11, 0.028, 0.11), BRASS);
  add(box, trs(lx, 0.17, lz, 0, 0.4, 0, 0.15, 0.2, 0.15), BRASS);
  add(box, trs(lx, 0.17, lz, 0, 0.4, 0, 0.075, 0.12, 0.075), GLOW);
  add(cone, trs(lx, 0.27, lz, 0, 0.4, 0, 0.12, 0.1, 0.12), BRASS);
  add(torus, trs(lx, 0.39, lz, 0, 0, 0, 0.55, 0.55, 0.55), BRASS);
  add(sphere, trs(lx, 0.02, lz, 0, 0, 0, 0.2, 0.03, 0.18), SNOW);
  add(box, trs(lx, 0.17, lz, 0, 0.4, 0, 0.28, 0.28, 0.28), HALO, { blend: true });

  const flakes = new Float32Array(140 * 4);
  for (let i = 0; i < 140; i++) {
    flakes[i * 4] = (Math.random() - 0.5) * 6.2;
    flakes[i * 4 + 1] = Math.random() * 4.4;
    flakes[i * 4 + 2] = (Math.random() - 0.5) * 6.2;
    flakes[i * 4 + 3] = 0.25 + Math.random() * 0.55;
  }
  const flakeVao = gl.createVertexArray();
  gl.bindVertexArray(flakeVao);
  const flakeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, flakeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, flakes, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const lightDir = norm([0.22, 0.78, 0.59]);
  const lightTarget = [0, 1.2, 0];
  const lightEye = [
    lightTarget[0] + lightDir[0] * 14,
    lightTarget[1] + lightDir[1] * 14,
    lightTarget[2] + lightDir[2] * 14,
  ];
  const lightVP = mul(ortho(-6.2, 6.2, -6.2, 6.2, 1, 28), lookAt(lightEye, lightTarget, [0, 1, 0]));

  const SHADOW = 2048;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE);
  const shadowFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const shadowOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;

  function drawMesh(node, mvp, shadow) {
    gl.bindVertexArray(node.mesh.vao);
    if (shadow) {
      gl.uniformMatrix4fv(loc.dMVP, false, mvp);
    } else {
      gl.uniformMatrix4fv(loc.mvp, false, mvp);
      gl.uniformMatrix4fv(loc.model, false, node.matrix);
      gl.uniformMatrix3fv(loc.nmat, false, node.nmat);
      gl.uniform1f(loc.mat, node.mat);
    }
    if (node.sky) {
      gl.cullFace(gl.FRONT);
      gl.depthMask(false);
    }
    gl.drawElements(gl.TRIANGLES, node.mesh.count, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);
    gl.cullFace(gl.BACK);
  }

  if (shadowOk) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.colorMask(false, false, false, false);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2.5);
    gl.useProgram(depthProg);
    for (const node of opaque) {
      if (node.sky) continue;
      drawMesh(node, mul(lightVP, node.matrix), true);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const LOOK = [-0.02, 1.16, 0.12];
  const VFOV = 0.5;
  let yaw = 0.22, pitch = 0.16, zoom = 0.86;
  let dragging = false, lastX = 0, lastY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.007;
    pitch += (e.clientY - lastY) * 0.005;
    pitch = Math.max(0.02, Math.min(1.15, pitch));
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom *= Math.exp(e.deltaY * 0.001);
    zoom = Math.min(2.2, Math.max(0.58, zoom));
  }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function frameDistance(aspect) {
    const hFov = 2 * Math.atan(Math.tan(VFOV * 0.5) * aspect);
    const limit = Math.min(VFOV, hFov);
    return (2.12 * zoom) / Math.tan(limit * 0.5);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const pw = Math.max(1, Math.floor(w * dpr));
    const ph = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
  }
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  resize();

  const t0 = performance.now();
  function frame(now) {
    resize();
    const w = canvas.width, h = canvas.height;
    if (w < 2 || h < 2) {
      requestAnimationFrame(frame);
      return;
    }
    const aspect = w / h;
    const dist = frameDistance(aspect);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const eye = [
      LOOK[0] + dist * cp * Math.sin(yaw),
      LOOK[1] + dist * sp,
      LOOK[2] + dist * cp * Math.cos(yaw),
    ];
    const vp = mul(perspective(VFOV, aspect, 0.06, 90), lookAt(eye, LOOK, [0, 1, 0]));
    const time = (now - t0) * 0.001;
    const flicker = Math.sin(time * 17.0) * 0.6 + Math.sin(time * 23.0) * 0.4;

    gl.viewport(0, 0, w, h);
    gl.clearColor(0.86, 0.9, 0.95, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.useProgram(lit);
    gl.uniformMatrix4fv(loc.lightVP, false, lightVP);
    gl.uniform3f(loc.cam, eye[0], eye[1], eye[2]);
    gl.uniform3f(loc.lightDir, lightDir[0], lightDir[1], lightDir[2]);
    gl.uniform3f(loc.lantern, lantern[0], lantern[1], lantern[2]);
    gl.uniform1f(loc.time, time);
    gl.uniform1f(loc.flicker, flicker);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(loc.shadow, 0);

    for (const node of opaque) drawMesh(node, mul(vp, node.matrix), false);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    for (const node of blended) drawMesh(node, mul(vp, node.matrix), false);

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(flakeProg);
    gl.uniformMatrix4fv(loc.fVP, false, vp);
    gl.uniform1f(loc.fTime, time);
    gl.uniform1f(loc.fScale, Math.min(w, h) / 480);
    gl.bindVertexArray(flakeVao);
    gl.drawArrays(gl.POINTS, 0, 140);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
