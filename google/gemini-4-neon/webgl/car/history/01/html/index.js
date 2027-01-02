(() => {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;
  canvas.style.touchAction = 'none';
  canvas.style.userSelect = 'none';
  canvas.style.display = 'block';

  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return;

  // ============================================================
  // Shaders (GLSL ES 3.00)
  // ============================================================
  const MAIN_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vWorldNormal;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  mat3 nMat = transpose(inverse(mat3(uModel)));
  vWorldNormal = normalize(nMat * aNormal);
  gl_Position = uViewProj * wp;
}
`;

  const MAIN_FS = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vWorldNormal;

uniform vec3 uCamPos;
uniform vec3 uBaseColor;
uniform float uMetallic;
uniform float uRoughness;
uniform float uClearcoat;
uniform vec3 uEmissive;
uniform float uAlpha;

out vec4 outColor;

const float PI = 3.14159265;

// Procedural studio cyclorama & softbox environment map
vec3 sampleStudioEnv(vec3 dir, float rough) {
  vec3 d = normalize(dir);
  float y = d.y;
  float blur = mix(0.02, 0.35, rough * rough);

  // Horizon & floor gradient
  vec3 floorCol = vec3(0.14, 0.15, 0.17);
  vec3 horizonDark = vec3(0.09, 0.10, 0.13);
  vec3 wallCol = vec3(0.62, 0.65, 0.70);
  vec3 skyCol = vec3(0.42, 0.46, 0.52);

  vec3 env = mix(floorCol, wallCol, smoothstep(-0.18 - blur, 0.08 + blur, y));
  // Subtle dark horizon band for realistic automotive side reflections
  float band = exp(-pow((y - 0.02) / (0.07 + blur * 0.6), 2.0));
  env = mix(env, horizonDark, band * (1.0 - rough * 0.65));
  env = mix(env, skyCol, smoothstep(0.15, 0.85, y));

  // Overhead studio softbox strip
  float topBox = smoothstep(0.55 - blur, 0.78 + blur, y)
               * (1.0 - smoothstep(0.28, 0.52 + blur, abs(d.x)))
               * (1.0 - smoothstep(0.45, 0.75 + blur, abs(d.z)));
  env += vec3(2.4, 2.45, 2.55) * topBox * (1.0 - rough * 0.45);

  // Front-right key softbox
  vec3 l1 = normalize(vec3(0.68, 0.42, 0.60));
  float s1 = smoothstep(0.84 - blur * 0.5, 0.96 + blur * 0.1, dot(d, l1));
  env += vec3(2.2, 2.15, 2.05) * s1 * (1.0 - rough * 0.5);

  // Left-rear rim strip
  vec3 l2 = normalize(vec3(-0.78, 0.34, -0.52));
  float s2 = smoothstep(0.80 - blur * 0.5, 0.95 + blur * 0.1, dot(d, l2));
  env += vec3(1.5, 1.65, 1.95) * s2 * (1.0 - rough * 0.5);

  // Low side fill highlight
  float sideStrip = exp(-pow((y - 0.16) / (0.06 + blur * 0.4), 2.0))
                  * smoothstep(0.2, 0.85, abs(d.x));
  env += vec3(0.85, 0.88, 0.95) * sideStrip * (1.0 - rough * 0.6);

  return env;
}

float D_GGX(float NoH, float a) {
  float a2 = a * a;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-5);
}

float G_Smith(float NoV, float NoL, float r) {
  float k = (r + 1.0);
  k = (k * k) / 8.0;
  float gv = NoV / (NoV * (1.0 - k) + k);
  float gl = NoL / (NoL * (1.0 - k) + k);
  return gv * gl;
}

vec3 F_Schlick(float cosT, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosT, 0.0, 1.0), 5.0);
}

vec3 calcDirectLight(vec3 N, vec3 V, vec3 L, vec3 lightCol,
                     vec3 baseCol, float metallic, float rough, float clearcoat) {
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0) return vec3(0.0);
  float NoV = max(dot(N, V), 1e-4);
  vec3 H = normalize(V + L);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);

  vec3 F0 = mix(vec3(0.04), baseCol, metallic);
  float a = max(rough * rough, 0.02);
  float D = D_GGX(NoH, a);
  float G = G_Smith(NoV, NoL, rough);
  vec3 F = F_Schlick(VoH, F0);

  vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 1e-4);
  vec3 kd = (1.0 - F) * (1.0 - metallic);
  vec3 diff = kd * baseCol / PI;

  vec3 col = (diff + spec) * lightCol * NoL;

  if (clearcoat > 0.01) {
    float ccD = D_GGX(NoH, 0.045);
    float ccG = G_Smith(NoV, NoL, 0.08);
    float ccF = 0.04 + 0.96 * pow(1.0 - VoH, 5.0);
    float ccSpec = (ccD * ccG * ccF) / max(4.0 * NoV * NoL, 1e-4);
    col = col * (1.0 - clearcoat * ccF * 0.5) + vec3(ccSpec) * clearcoat * lightCol * NoL;
  }
  return col;
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vWorldPos);
  float NoV = max(dot(N, V), 1e-4);
  vec3 R = reflect(-V, N);

  // Subtle ground bounce occlusion near y = 0
  float groundAO = smoothstep(0.0, 0.35, vWorldPos.y) * 0.45 + 0.55;

  // Direct lights
  vec3 col = vec3(0.0);
  col += calcDirectLight(N, V, normalize(vec3(0.65, 0.85, 0.55)), vec3(2.3, 2.25, 2.15),
                         uBaseColor, uMetallic, uRoughness, uClearcoat);
  col += calcDirectLight(N, V, normalize(vec3(-0.75, 0.50, -0.45)), vec3(1.1, 1.2, 1.4),
                         uBaseColor, uMetallic, uRoughness, uClearcoat);
  col += calcDirectLight(N, V, normalize(vec3(-0.25, 0.95, 0.30)), vec3(0.7, 0.72, 0.76),
                         uBaseColor, uMetallic, uRoughness, uClearcoat);

  // Image-based studio lighting
  vec3 F0 = mix(vec3(0.04), uBaseColor, uMetallic);
  vec3 F = F_Schlick(NoV, F0);
  vec3 envSpec = sampleStudioEnv(R, uRoughness);
  vec3 envDiff = sampleStudioEnv(N, 0.95);
  vec3 kd = (1.0 - F) * (1.0 - uMetallic);

  float specAtten = mix(1.0, 0.38, uRoughness);
  col += (kd * uBaseColor * envDiff * 0.65 + F * envSpec * specAtten) * groundAO;

  // Automotive clearcoat reflection layer
  if (uClearcoat > 0.01) {
    float ccF = 0.04 + 0.96 * pow(1.0 - NoV, 5.0);
    vec3 ccEnv = sampleStudioEnv(R, 0.04);
    col = col * (1.0 - uClearcoat * ccF * 0.45) + ccEnv * ccF * uClearcoat * 0.95 * groundAO;
  }

  col += uEmissive;

  // Subtle height-based distance fog into studio background
  float dist = length(uCamPos - vWorldPos);
  vec3 bgCol = vec3(0.74, 0.76, 0.80);
  col = acesToneMap(col);
  col = pow(col, vec3(1.0 / 2.2));
  col = mix(col, bgCol, smoothstep(18.0, 42.0, dist));

  float outAlpha = uAlpha;
  if (uAlpha < 0.99) {
    // Glass becomes more reflective & opaque at grazing angles
    float fresnel = pow(1.0 - NoV, 4.0);
    outAlpha = clamp(uAlpha + fresnel * 0.42, 0.0, 0.96);
  }
  outColor = vec4(col, outAlpha);
}
`;

  const GROUND_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
uniform mat4 uViewProj;
out vec3 vWorldPos;
void main() {
  vWorldPos = aPos;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}
`;

  const GROUND_FS = `#version 300 es
precision highp float;
in vec3 vWorldPos;
uniform vec3 uCamPos;
out vec4 outColor;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float tireShadow(vec2 p, vec2 c) {
  vec2 d = (p - c) / vec2(0.19, 0.34);
  return exp(-dot(d, d) * 1.45);
}

void main() {
  vec2 p = vWorldPos.xz;
  float r = length(p);

  // Studio floor gradient fading seamlessly into background
  vec3 bgCol = vec3(0.74, 0.76, 0.80);
  vec3 floorCenter = vec3(0.80, 0.82, 0.85);
  vec3 col = mix(floorCenter, bgCol, smoothstep(2.5, 11.5, r));

  // Soft studio spotlight pool around the car
  col += vec3(0.05) * exp(-r * r * 0.06);

  // Ambient occlusion under the chassis
  float dBody = sdRoundBox(p - vec2(0.0, 0.01), vec2(0.86, 2.08), 0.48);
  float underShadow = 1.0 - smoothstep(-0.22, 0.52, dBody);

  // Directional soft shadow from key light
  float dKey = sdRoundBox(p - vec2(-0.28, -0.22), vec2(0.90, 2.12), 0.52);
  float keyShadow = 1.0 - smoothstep(-0.15, 0.85, dKey);

  // Dark contact shadows directly beneath the four tires
  float tAO = 0.0;
  tAO = max(tAO, tireShadow(p, vec2( 0.78,  1.34)));
  tAO = max(tAO, tireShadow(p, vec2(-0.78,  1.34)));
  tAO = max(tAO, tireShadow(p, vec2( 0.79, -1.32)));
  tAO = max(tAO, tireShadow(p, vec2(-0.79, -1.32)));

  float shadow = clamp(underShadow * 0.62 + keyShadow * 0.24 + tAO * 0.68, 0.0, 0.90);
  vec3 shadowTint = vec3(0.10, 0.11, 0.14);
  col = mix(col, shadowTint, shadow);

  // Subtle floor reflection sheen at grazing camera angles
  vec3 V = normalize(uCamPos - vWorldPos);
  float fresnel = pow(1.0 - max(V.y, 0.0), 4.0);
  col = mix(col, bgCol, clamp(fresnel * 0.35 + smoothstep(10.0, 17.5, r), 0.0, 1.0));

  outColor = vec4(col, 1.0);
}
`;

  // ============================================================
  // WebGL Helpers
  // ============================================================
  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s));
    }
    return s;
  }

  function createProgram(vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  const mainProg = createProgram(MAIN_VS, MAIN_FS);
  const groundProg = createProgram(GROUND_VS, GROUND_FS);

  const uMain = {
    model: gl.getUniformLocation(mainProg, 'uModel'),
    viewProj: gl.getUniformLocation(mainProg, 'uViewProj'),
    camPos: gl.getUniformLocation(mainProg, 'uCamPos'),
    baseColor: gl.getUniformLocation(mainProg, 'uBaseColor'),
    metallic: gl.getUniformLocation(mainProg, 'uMetallic'),
    roughness: gl.getUniformLocation(mainProg, 'uRoughness'),
    clearcoat: gl.getUniformLocation(mainProg, 'uClearcoat'),
    emissive: gl.getUniformLocation(mainProg, 'uEmissive'),
    alpha: gl.getUniformLocation(mainProg, 'uAlpha'),
  };
  const uGround = {
    viewProj: gl.getUniformLocation(groundProg, 'uViewProj'),
    camPos: gl.getUniformLocation(groundProg, 'uCamPos'),
  };

  // ============================================================
  // Math Utilities
  // ============================================================
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function mat4Mul(a, b) {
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

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy * 0.5);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mat4Transform(tx, ty, tz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);

    const m00 = cy * cz * sx, m01 = cy * szr * sx, m02 = -syr * sx;
    const m10 = (sxr * syr * cz - cx * szr) * sy;
    const m11 = (sxr * syr * szr + cx * cz) * sy;
    const m12 = sxr * cy * sy;
    const m20 = (cx * syr * cz + sxr * szr) * sz;
    const m21 = (cx * syr * szr - sxr * cz) * sz;
    const m22 = cx * cy * sz;

    return new Float32Array([
      m00, m01, m02, 0,
      m10, m11, m12, 0,
      m20, m21, m22, 0,
      tx, ty, tz, 1,
    ]);
  }

  // ============================================================
  // Geometry Builder
  // ============================================================
  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.norm = [];
      this.idx = [];
    }

    addGrid(rows, cols, fn, closedU = false, closedV = false, flip = false) {
      const base = this.pos.length / 3;
      const pts = [];
      for (let i = 0; i < rows; i++) {
        const u = rows > 1 ? i / (rows - 1) : 0;
        for (let j = 0; j < cols; j++) {
          const v = cols > 1 ? j / (cols - 1) : 0;
          const p = fn(u, v, i, j);
          pts.push(p);
          this.pos.push(p[0], p[1], p[2]);
          this.norm.push(0, 0, 0);
        }
      }

      const tris = [];
      const rMax = closedU ? rows : rows - 1;
      const cMax = closedV ? cols : cols - 1;
      for (let i = 0; i < rMax; i++) {
        const i1 = (i + 1) % rows;
        for (let j = 0; j < cMax; j++) {
          const j1 = (j + 1) % cols;
          const a = base + i * cols + j;
          const b = base + i1 * cols + j;
          const c = base + i1 * cols + j1;
          const d = base + i * cols + j1;
          if (!flip) {
            tris.push(a, b, c, a, c, d);
          } else {
            tris.push(a, c, b, a, d, c);
          }
        }
      }

      for (let t = 0; t < tris.length; t += 3) {
        const i0 = tris[t], i1 = tris[t + 1], i2 = tris[t + 2];
        const x0 = this.pos[i0 * 3], y0 = this.pos[i0 * 3 + 1], z0 = this.pos[i0 * 3 + 2];
        const e1x = this.pos[i1 * 3] - x0, e1y = this.pos[i1 * 3 + 1] - y0, e1z = this.pos[i1 * 3 + 2] - z0;
        const e2x = this.pos[i2 * 3] - x0, e2y = this.pos[i2 * 3 + 1] - y0, e2z = this.pos[i2 * 3 + 2] - z0;
        const nx = e1y * e2z - e1z * e2y;
        const ny = e1z * e2x - e1x * e2z;
        const nz = e1x * e2y - e1y * e2x;
        this.norm[i0 * 3] += nx; this.norm[i0 * 3 + 1] += ny; this.norm[i0 * 3 + 2] += nz;
        this.norm[i1 * 3] += nx; this.norm[i1 * 3 + 1] += ny; this.norm[i1 * 3 + 2] += nz;
        this.norm[i2 * 3] += nx; this.norm[i2 * 3 + 1] += ny; this.norm[i2 * 3 + 2] += nz;
        this.idx.push(i0, i1, i2);
      }

      for (let k = base; k < base + rows * cols; k++) {
        const nx = this.norm[k * 3], ny = this.norm[k * 3 + 1], nz = this.norm[k * 3 + 2];
        const l = Math.hypot(nx, ny, nz) || 1;
        this.norm[k * 3] = nx / l;
        this.norm[k * 3 + 1] = ny / l;
        this.norm[k * 3 + 2] = nz / l;
      }
    }

    addBox(cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      const m = mat4Transform(cx, cy, cz, rx, ry, rz, sx * 0.5, sy * 0.5, sz * 0.5);
      const faces = [
        { n: [1, 0, 0], v: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] },
        { n: [-1, 0, 0], v: [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]] },
        { n: [0, 1, 0], v: [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]] },
        { n: [0, -1, 0], v: [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]] },
        { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
        { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
      ];
      const nMat = mat4Transform(0, 0, 0, rx, ry, rz, 1, 1, 1);
      for (const f of faces) {
        const base = this.pos.length / 3;
        const nx = nMat[0] * f.n[0] + nMat[4] * f.n[1] + nMat[8] * f.n[2];
        const ny = nMat[1] * f.n[0] + nMat[5] * f.n[1] + nMat[9] * f.n[2];
        const nz = nMat[2] * f.n[0] + nMat[6] * f.n[1] + nMat[10] * f.n[2];
        for (const p of f.v) {
          this.pos.push(
            m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
            m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
            m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
          );
          this.norm.push(nx, ny, nz);
        }
        this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }

    // Lathe around X-axis (ideal for wheels, tires, brakes)
    addLatheX(profile, segs = 40, offset = [0, 0, 0], flip = false) {
      this.addGrid(
        profile.length,
        segs,
        (u, v, i, j) => {
          const [px, r] = profile[i];
          const a = (j / segs) * Math.PI * 2;
          return [offset[0] + px, offset[1] + Math.sin(a) * r, offset[2] + Math.cos(a) * r];
        },
        false,
        true,
        flip
      );
    }

    // Cylinder along Z-axis (ideal for exhaust pipes, projector lenses)
    addCylinderZ(cx, cy, z0, z1, r0, r1, segs = 24, cap = false) {
      this.addGrid(
        2,
        segs,
        (u, v, i, j) => {
          const a = (j / segs) * Math.PI * 2;
          const r = i === 0 ? r0 : r1;
          const z = i === 0 ? z0 : z1;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
        },
        false,
        true,
        false
      );
      if (cap) {
        const base = this.pos.length / 3;
        this.pos.push(cx, cy, z1);
        this.norm.push(0, 0, 1);
        for (let j = 0; j < segs; j++) {
          const a = (j / segs) * Math.PI * 2;
          this.pos.push(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, z1);
          this.norm.push(0, 0, 1);
        }
        for (let j = 0; j < segs; j++) {
          this.idx.push(base, base + 1 + j, base + 1 + ((j + 1) % segs));
        }
      }
    }

    // Rounded ellipsoid for mirrors, lamp lenses, headrest cushions
    addEllipsoid(cx, cy, cz, rx, ry, rz, rotX = 0, rotY = 0, rotZ = 0, segU = 14, segV = 20) {
      const m = mat4Transform(cx, cy, cz, rotX, rotY, rotZ, rx, ry, rz);
      this.addGrid(
        segU,
        segV,
        (u, v) => {
          const phi = u * Math.PI;
          const theta = v * Math.PI * 2;
          const x = Math.sin(phi) * Math.cos(theta);
          const y = Math.cos(phi);
          const z = Math.sin(phi) * Math.sin(theta);
          return [
            m[0] * x + m[4] * y + m[8] * z + m[12],
            m[1] * x + m[5] * y + m[9] * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14],
          ];
        },
        false,
        true,
        false
      );
    }

    // Swept tube along 3D polyline (for pillars, DRL bars, arch trims)
    addTube(points, radii, segs = 12) {
      const nPts = points.length;
      this.addGrid(
        nPts,
        segs,
        (u, v, i, j) => {
          const p = points[i];
          const pPrev = points[Math.max(0, i - 1)];
          const pNext = points[Math.min(nPts - 1, i + 1)];
          let tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1], tz = pNext[2] - pPrev[2];
          const tl = Math.hypot(tx, ty, tz) || 1;
          tx /= tl; ty /= tl; tz /= tl;

          let ux = 0, uy = 1, uz = 0;
          if (Math.abs(ty) > 0.92) { ux = 0; uy = 0; uz = 1; }
          let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux;
          const bl = Math.hypot(bx, by, bz) || 1;
          bx /= bl; by /= bl; bz /= bl;
          const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;

          const a = (j / segs) * Math.PI * 2;
          const r = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]];
          const ca = Math.cos(a) * r[0], sa = Math.sin(a) * r[1];
          return [
            p[0] + bx * ca + nx * sa,
            p[1] + by * ca + ny * sa,
            p[2] + bz * ca + nz * sa,
          ];
        },
        false,
        true,
        false
      );
    }

    upload() {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      const pBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.pos), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      const nBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.norm), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

      const iBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(this.idx), gl.STATIC_DRAW);

      gl.bindVertexArray(null);
      return { vao, count: this.idx.length };
    }
  }

  // ============================================================
  // Materials
  // ============================================================
  const MAT = {
    bodyPaint: { color: [0.64, 0.04, 0.07], metallic: 0.58, roughness: 0.24, clearcoat: 1.0, emissive: [0, 0, 0], alpha: 1.0 },
    glossBlack: { color: [0.03, 0.032, 0.038], metallic: 0.15, roughness: 0.12, clearcoat: 0.85, emissive: [0, 0, 0], alpha: 1.0 },
    matteDark: { color: [0.045, 0.048, 0.055], metallic: 0.05, roughness: 0.72, clearcoat: 0.0, emissive: [0, 0, 0], alpha: 1.0 },
    rubber: { color: [0.045, 0.045, 0.05], metallic: 0.0, roughness: 0.82, clearcoat: 0.0, emissive: [0, 0, 0], alpha: 1.0 },
    alloy: { color: [0.76, 0.78, 0.82], metallic: 0.92, roughness: 0.18, clearcoat: 0.25, emissive: [0, 0, 0], alpha: 1.0 },
    chrome: { color: [0.88, 0.90, 0.93], metallic: 0.98, roughness: 0.08, clearcoat: 0.0, emissive: [0, 0, 0], alpha: 1.0 },
    brakeDisc: { color: [0.54, 0.56, 0.59], metallic: 0.85, roughness: 0.36, clearcoat: 0.0, emissive: [0, 0, 0], alpha: 1.0 },
    caliper: { color: [0.82, 0.09, 0.08], metallic: 0.35, roughness: 0.28, clearcoat: 0.6, emissive: [0, 0, 0], alpha: 1.0 },
    interior: { color: [0.07, 0.072, 0.08], metallic: 0.0, roughness: 0.85, clearcoat: 0.0, emissive: [0, 0, 0], alpha: 1.0 },
    plate: { color: [0.86, 0.87, 0.89], metallic: 0.05, roughness: 0.32, clearcoat: 0.2, emissive: [0, 0, 0], alpha: 1.0 },
    headlightEmit: { color: [1.0, 0.98, 0.95], metallic: 0.0, roughness: 0.1, clearcoat: 0.0, emissive: [2.8, 2.9, 3.1], alpha: 1.0 },
    taillightEmit: { color: [0.95, 0.05, 0.04], metallic: 0.0, roughness: 0.15, clearcoat: 0.0, emissive: [3.0, 0.10, 0.06], alpha: 1.0 },
    glass: { color: [0.03, 0.05, 0.07], metallic: 0.1, roughness: 0.05, clearcoat: 1.0, emissive: [0, 0, 0], alpha: 0.58 },
    lensCover: { color: [0.90, 0.94, 0.98], metallic: 0.05, roughness: 0.04, clearcoat: 1.0, emissive: [0, 0, 0], alpha: 0.24 },
    redLens: { color: [0.55, 0.02, 0.02], metallic: 0.05, roughness: 0.06, clearcoat: 1.0, emissive: [0.22, 0.01, 0.01], alpha: 0.52 },
  };

  // ============================================================
  // Car Proportions & Parametric Shape Functions
  // ============================================================
  const WHEEL_R = 0.34;
  const WHEEL_Z_F = 1.34;
  const WHEEL_Z_R = -1.32;
  const WHEEL_X_F = 0.78;
  const WHEEL_X_R = 0.79;
  const ARCH_R = 0.405;

  function bodyHalfWidth(z) {
    let w = 0.90;
    // Sculpted waist taper along doors
    w -= 0.032 * Math.exp(-Math.pow((z - 0.05) / 0.62, 2));
    // Muscular front & rear fender haunches
    w += 0.048 * Math.exp(-Math.pow((z - WHEEL_Z_F) / 0.48, 2));
    w += 0.065 * Math.exp(-Math.pow((z - WHEEL_Z_R) / 0.56, 2));
    // Rounded nose and tail planform
    w *= 1.0 - 0.24 * Math.pow(smoothstep(1.55, 2.24, z), 1.7);
    w *= 1.0 - 0.18 * Math.pow(smoothstep(-1.60, -2.22, z), 1.7);
    return w;
  }

  function bodyTopY(z) {
    // Low aggressive nose -> hood -> rising beltline -> rear deck -> ducktail
    let y = mix(0.91, 0.85, smoothstep(-1.35, 0.78, z));
    y = mix(y, 0.56, Math.pow(smoothstep(0.75, 2.24, z), 1.35));
    y += 0.035 * Math.exp(-Math.pow((z + 1.38) / 0.52, 2)); // rear haunch rise
    y += 0.022 * Math.exp(-Math.pow((z + 2.16) / 0.16, 2)); // subtle ducktail
    y -= 0.03 * smoothstep(-2.12, -2.22, z);
    return y;
  }

  function bodyBotY(z) {
    let y = 0.16;
    y += 0.035 * smoothstep(1.75, 2.24, z);
    y += 0.065 * smoothstep(-1.68, -2.22, z);
    return y;
  }

  // Cabin cross-section parameters for z in [-1.56, 0.84]
  function cabinProfile(z) {
    const tFront = smoothstep(0.84, 0.14, z);
    const tRear = smoothstep(-1.56, -0.68, z);
    const roofArc = tFront * tRear;
    const yBelt = bodyTopY(z) - 0.03;
    const yRoof = yBelt + 0.02 + 0.415 * Math.pow(roofArc, 0.74)
                + 0.018 * Math.exp(-Math.pow((z + 0.25) / 0.55, 2));
    const wBelt = bodyHalfWidth(z) * (0.83 - 0.06 * smoothstep(0.3, 0.84, z) - 0.05 * smoothstep(-1.0, -1.56, z));
    const wRoof = wBelt * mix(0.95, 0.72, Math.pow(roofArc, 0.65));
    return { yBelt, yRoof, wBelt, wRoof, roofArc };
  }

  // ============================================================
  // Scene Construction
  // ============================================================
  const builders = {};
  for (const k of Object.keys(MAT)) builders[k] = new MeshBuilder();

  function buildBody() {
    const b = builders.bodyPaint;
    const zMin = -2.22, zMax = 2.24;
    const nZ = 68;

    // Cross-section profile from center bottom -> side -> shoulder -> center top
    // Right half is mirrored to left half for exact symmetry
    const halfProf = [
      [0.00, 0.00], [0.52, 0.00], [0.76, 0.02], [0.89, 0.08],
      [0.95, 0.22], [1.00, 0.44], [0.98, 0.68], [0.93, 0.86],
      [0.84, 0.96], [0.66, 1.00], [0.36, 1.025], [0.00, 1.04],
    ];
    const fullProf = [];
    for (let i = halfProf.length - 1; i >= 1; i--) fullProf.push([-halfProf[i][0], halfProf[i][1]]);
    for (let i = 0; i < halfProf.length; i++) fullProf.push(halfProf[i]);

    const nS = fullProf.length;

    // Main sculpted lower body shell
    b.addGrid(
      nZ,
      nS,
      (u, v, iz, is) => {
        // Concentrate samples near nose, tail, and wheel arches
        let z = mix(zMin, zMax, u);
        const w = bodyHalfWidth(z);
        const y0 = bodyBotY(z);
        const y1 = bodyTopY(z);
        const h = y1 - y0;

        const [px, py] = fullProf[is];
        let x = px * w;
        let y = y0 + py * h;

        // Subtle hood power bulge & shoulder crease
        if (z > 0.75 && py > 0.95) {
          const hoodFactor = smoothstep(0.75, 1.15, z) * smoothstep(2.20, 1.80, z);
          const dome = Math.exp(-Math.pow(px / 0.42, 2)) * 0.024;
          y += dome * hoodFactor;
        }

        // Front & rear rounded bumper curvature in Z
        const noseT = smoothstep(1.92, 2.24, z);
        const tailT = smoothstep(-1.92, -2.22, z);
        if (noseT > 0) {
          z -= (px * px * 0.14 + Math.pow(Math.abs(py - 0.52), 2) * 0.10) * noseT;
        }
        if (tailT > 0) {
          z += (px * px * 0.11 + Math.pow(Math.abs(py - 0.55), 2) * 0.07) * tailT;
        }

        // Sculpted wheel arch cutouts with inward fender lip
        for (const wz of [WHEEL_Z_F, WHEEL_Z_R]) {
          const dz = z - wz;
          if (Math.abs(dz) < ARCH_R && Math.abs(x) > 0.56) {
            const yArch = WHEEL_R + Math.sqrt(Math.max(0, ARCH_R * ARCH_R - dz * dz));
            if (y < yArch) {
              const depth = yArch - y;
              y = yArch - depth * 0.06;
              x = Math.sign(x) * Math.max(0.55, Math.abs(x) - depth * 1.15);
            }
          }
        }
        return [x, y, z];
      },
      false,
      true,
      false
    );

    // Front and rear end-caps so nose & tail close seamlessly
    const addEndCap = (zBase, dir) => {
      b.addGrid(
        2,
        nS,
        (u, v, ir, is) => {
          const w = bodyHalfWidth(zBase);
          const y0 = bodyBotY(zBase);
          const y1 = bodyTopY(zBase);
          const [px, py] = fullProf[is];
          if (ir === 0) {
            const zEdge = zBase - dir * (px * px * (dir > 0 ? 0.14 : 0.11) + Math.pow(Math.abs(py - 0.53), 2) * 0.08);
            return [px * w, y0 + py * (y1 - y0), zEdge];
          }
          return [0, mix(y0, y1, 0.52), zBase + dir * 0.02];
        },
        false,
        true,
        dir > 0
      );
    };
    addEndCap(zMax, 1);
    addEndCap(zMin, -1);

    // Dark wheelhouse inner liners & subtle fender arch lips
    for (const wz of [WHEEL_Z_F, WHEEL_Z_R]) {
      for (const side of [-1, 1]) {
        // Inner wheelhouse drum
        builders.matteDark.addGrid(
          2,
          20,
          (u, v, i, j) => {
            const a = mix(-0.18, Math.PI + 0.18, j / 19);
            const x = side * (i === 0 ? 0.50 : 0.90);
            const r = ARCH_R - 0.008;
            return [x, WHEEL_R + Math.sin(a) * r, wz + Math.cos(a) * r];
          },
          false,
          false,
          side < 0
        );
        // Gloss black fender lip trim
        const archPts = [];
        const archRads = [];
        const wAt = bodyHalfWidth(wz);
        for (let k = 0; k <= 20; k++) {
          const a = mix(0.06, Math.PI - 0.06, k / 20);
          const zz = wz + Math.cos(a) * (ARCH_R + 0.004);
          const yy = WHEEL_R + Math.sin(a) * (ARCH_R + 0.004);
          const xx = side * (wAt * 0.985 - 0.03 * Math.sin(a));
          archPts.push([xx, yy, zz]);
          archRads.push([0.016, 0.018]);
        }
        builders.glossBlack.addTube(archPts, archRads, 8);
      }
    }

    // Flat underbody tray & side skirts
    builders.matteDark.addBox(0, 0.165, 0.0, 1.32, 0.04, 3.85);
    for (const side of [-1, 1]) {
      builders.glossBlack.addBox(side * 0.87, 0.175, 0.01, 0.08, 0.055, 1.82);
    }
  }

  function buildCabin() {
    const zMin = -1.56, zMax = 0.84;
    const nZ = 34;

    // 1. Seamless smoked glass greenhouse shell
    const glassProf = [
      [-1.00, 0.00], [-0.96, 0.30], [-0.88, 0.65], [-0.74, 0.92],
      [-0.42, 0.99], [0.00, 1.015], [0.42, 0.99], [0.74, 0.92],
      [0.88, 0.65], [0.96, 0.30], [1.00, 0.00],
    ];
    builders.glass.addGrid(
      nZ,
      glassProf.length,
      (u, v, iz, is) => {
        const z = mix(zMin, zMax, u);
        const c = cabinProfile(z);
        const [px, py] = glassProf[is];
        const w = mix(c.wBelt, c.wRoof, py);
        const y = mix(c.yBelt, c.yRoof, py);
        return [px * w, y, z];
      },
      false,
      false,
      true
    );

    // 2. Painted roof panel sitting slightly proud of the glass shell
    const roofZ0 = -0.78, roofZ1 = 0.22;
    const roofProf = [-0.96, -0.72, -0.38, 0, 0.38, 0.72, 0.96];
    builders.bodyPaint.addGrid(
      18,
      roofProf.length,
      (u, v, iz, is) => {
        const z = mix(roofZ0, roofZ1, u);
        const c = cabinProfile(z);
        const px = roofProf[is];
        const crown = (1 - px * px) * 0.024;
        return [px * (c.wRoof * 0.96), c.yRoof + 0.006 + crown, z];
      },
      false,
      false,
      true
    );

    // 3. Sculpted A-pillars, roof rails, and fastback C-pillars
    for (const side of [-1, 1]) {
      const railPts = [];
      const railRads = [];
      for (let i = 0; i <= 26; i++) {
        const z = mix(-1.54, 0.80, i / 26);
        const c = cabinProfile(z);
        const edgeX = side * mix(c.wBelt * 0.95, c.wRoof * 0.94, Math.pow(c.roofArc, 0.55));
        const edgeY = mix(c.yBelt + 0.02, c.yRoof + 0.004, Math.pow(c.roofArc, 0.85));
        railPts.push([edgeX, edgeY, z]);
        // Thicker C-pillar at rear, sleek A-pillar at front
        const isRear = smoothstep(-0.55, -1.35, z);
        railRads.push([mix(0.032, 0.068, isRear), mix(0.026, 0.050, isRear)]);
      }
      builders.bodyPaint.addTube(railPts, railRads, 10);

      // Gloss black B-pillar divider
      const zB = -0.18;
      const cB = cabinProfile(zB);
      builders.glossBlack.addTube(
        [
          [side * cB.wBelt * 0.985, cB.yBelt + 0.01, zB],
          [side * mix(cB.wBelt, cB.wRoof, 0.5) * 0.98, mix(cB.yBelt, cB.yRoof, 0.5), zB - 0.03],
          [side * cB.wRoof * 0.96, cB.yRoof - 0.01, zB - 0.06],
        ],
        [[0.016, 0.038], [0.016, 0.034], [0.016, 0.030]],
        8
      );

      // Chrome lower window beltline trim
      const trimPts = [];
      const trimRads = [];
      for (let i = 0; i <= 16; i++) {
        const z = mix(-1.26, 0.62, i / 16);
        const c = cabinProfile(z);
        trimPts.push([side * (c.wBelt * 1.005), c.yBelt + 0.02, z]);
        trimRads.push([0.009, 0.010]);
      }
      builders.chrome.addTube(trimPts, trimRads, 6);
    }

    // 4. Minimalist interior silhouette visible softly through smoked glass
    const intr = builders.interior;
    // Dashboard & center console
    intr.addBox(0, 0.78, 0.42, 1.24, 0.20, 0.46, 0.14, 0, 0);
    intr.addBox(0, 0.60, -0.05, 0.24, 0.22, 1.15);
    // Two sport bucket seats with headrests
    for (const side of [-1, 1]) {
      const sx = side * 0.34;
      intr.addBox(sx, 0.54, -0.10, 0.42, 0.12, 0.48);
      intr.addBox(sx, 0.80, -0.34, 0.40, 0.48, 0.12, -0.26, 0, 0);
      intr.addEllipsoid(sx, 1.07, -0.43, 0.12, 0.11, 0.08, -0.2, 0, 0, 10, 12);
    }
    // Steering wheel (left side)
    const swPts = [];
    const swRads = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      swPts.push([0.34 + Math.cos(a) * 0.15, 0.84 + Math.sin(a) * 0.15, 0.19 - Math.sin(a) * 0.05]);
      swRads.push(0.016);
    }
    intr.addTube(swPts, swRads, 6);
  }

  function buildFrontRearDetails() {
    // --- Front Grille & Splitter ---
    // Curved dark grille backing
    builders.matteDark.addGrid(
      5,
      18,
      (u, v) => {
        const x = mix(-0.56, 0.56, v);
        const y = mix(0.24, 0.45, u);
        const z = 2.215 - x * x * 0.22 - Math.pow(y - 0.34, 2) * 0.4;
        return [x, y, z];
      },
      false,
      false,
      false
    );

    // Horizontal dark chrome grille slats
    for (let k = 0; k < 4; k++) {
      const y = mix(0.27, 0.42, k / 3);
      const pts = [], rads = [];
      for (let j = 0; j <= 14; j++) {
        const x = mix(-0.53, 0.53, j / 14);
        const z = 2.226 - x * x * 0.22;
        pts.push([x, y, z]);
        rads.push([0.008, 0.007]);
      }
      builders.glossBlack.addTube(pts, rads, 6);
    }

    // Sleek front grille surround frame (chrome)
    const framePts = [], frameRads = [];
    const fLoop = [
      [-0.56, 0.25], [0.0, 0.24], [0.56, 0.25],
      [0.58, 0.36], [0.52, 0.45], [0.0, 0.46],
      [-0.52, 0.45], [-0.58, 0.36], [-0.56, 0.25],
    ];
    for (const [fx, fy] of fLoop) {
      framePts.push([fx, fy, 2.230 - fx * fx * 0.22]);
      frameRads.push(0.011);
    }
    builders.chrome.addTube(framePts, frameRads, 6);

    // Front aerodynamic splitter
    builders.glossBlack.addGrid(
      4,
      20,
      (u, v) => {
        const x = mix(-0.84, 0.84, v);
        const z = mix(1.94, 2.265 - x * x * 0.24, u);
        const y = 0.175 + u * 0.01;
        return [x, y, z];
      },
      false,
      false,
      true
    );

    // Side front air intakes
    for (const side of [-1, 1]) {
      builders.matteDark.addBox(side * 0.69, 0.31, 2.09, 0.24, 0.15, 0.08, 0, side * 0.34, 0);
      builders.glossBlack.addBox(side * 0.69, 0.31, 2.12, 0.22, 0.022, 0.04, 0, side * 0.34, 0);
    }

    // --- Headlights (Left & Right) ---
    for (const side of [-1, 1]) {
      // Recessed dark headlamp housing
      builders.glossBlack.addEllipsoid(
        side * 0.64, 0.59, 1.98, 0.20, 0.058, 0.24, 0.16, side * 0.44, side * -0.14, 10, 16
      );
      // Twin LED projector modules
      builders.headlightEmit.addEllipsoid(
        side * 0.58, 0.585, 2.04, 0.038, 0.032, 0.032, 0, 0, 0, 8, 12
      );
      builders.headlightEmit.addEllipsoid(
        side * 0.69, 0.605, 1.97, 0.034, 0.028, 0.030, 0, 0, 0, 8, 12
      );
      // Signature sharp L-shaped LED DRL light guide
      const drlPts = [
        [side * 0.48, 0.555, 2.115],
        [side * 0.62, 0.562, 2.065],
        [side * 0.76, 0.595, 1.945],
        [side * 0.80, 0.635, 1.845],
      ];
      builders.headlightEmit.addTube(drlPts, [0.011, 0.012, 0.011, 0.008], 8);
      // Clear outer lens cover
      builders.lensCover.addEllipsoid(
        side * 0.645, 0.598, 2.00, 0.215, 0.068, 0.26, 0.16, side * 0.44, side * -0.14, 12, 18
      );
    }

    // --- Rear Taillights, Diffuser, Exhaust & Spoiler ---
    // Full-width recessed dark taillight strip
    builders.glossBlack.addGrid(
      4,
      28,
      (u, v) => {
        const x = mix(-0.80, 0.80, v);
        const y = mix(0.71, 0.80, u);
        const z = -2.212 + x * x * 0.16;
        return [x, y, z];
      },
      false,
      false,
      true
    );

    // Continuous glowing LED rear light bar
    const tailPts = [], tailRads = [];
    for (let i = 0; i <= 24; i++) {
      const x = mix(-0.77, 0.77, i / 24);
      const isOuter = smoothstep(0.32, 0.68, Math.abs(x));
      const y = 0.755 + isOuter * 0.008;
      const z = -2.222 + x * x * 0.16;
      tailPts.push([x, y, z]);
      tailRads.push([0.012, mix(0.011, 0.024, isOuter)]);
    }
    builders.taillightEmit.addTube(tailPts, tailRads, 8);

    // Translucent red taillight outer lens
    builders.redLens.addGrid(
      4,
      28,
      (u, v) => {
        const x = mix(-0.80, 0.80, v);
        const y = mix(0.715, 0.798, u);
        const z = -2.230 + x * x * 0.16;
        return [x, y, z];
      },
      false,
      false,
      true
    );

    // Subtle gloss-black rear trunk lip spoiler
    const spPts = [], spRads = [];
    for (let i = 0; i <= 20; i++) {
      const x = mix(-0.72, 0.72, i / 20);
      spPts.push([x, 0.915 - x * x * 0.03, -2.18 + x * x * 0.12]);
      spRads.push([0.032, 0.014]);
    }
    builders.glossBlack.addTube(spPts, spRads, 8);

    // Rear diffuser with vertical aero fins
    builders.glossBlack.addBox(0, 0.25, -2.16, 1.44, 0.15, 0.16, -0.18, 0, 0);
    for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
      builders.glossBlack.addBox(fx, 0.23, -2.22, 0.024, 0.14, 0.15, -0.12, 0, 0);
    }

    // Dual chrome exhaust tips (outer chrome ring + dark inner bore)
    for (const side of [-1, 1]) {
      for (const off of [-0.055, 0.055]) {
        const ex = side * 0.56 + off;
        builders.chrome.addCylinderZ(ex, 0.245, -2.255, -2.10, 0.044, 0.044, 18, false);
        builders.matteDark.addCylinderZ(ex, 0.245, -2.256, -2.12, 0.036, 0.036, 16, true);
      }
    }

    // Blank rear license plate recess & plate (no text/logo)
    builders.glossBlack.addBox(0, 0.51, -2.215, 0.50, 0.13, 0.02);
    builders.plate.addBox(0, 0.51, -2.224, 0.46, 0.105, 0.012);

    // --- Side Mirrors & Door Handles ---
    for (const side of [-1, 1]) {
      // Mirror stalk
      builders.glossBlack.addTube(
        [
          [side * 0.84, 0.84, 0.47],
          [side * 0.94, 0.88, 0.45],
          [side * 1.00, 0.91, 0.43],
        ],
        [0.018, 0.015, 0.014],
        8
      );
      // Aerodynamic painted mirror cap
      builders.bodyPaint.addEllipsoid(
        side * 1.03, 0.92, 0.43, 0.095, 0.055, 0.075, 0.05, side * -0.25, side * 0.08, 10, 14
      );
      // Reflective mirror glass facing rear
      builders.chrome.addEllipsoid(
        side * 1.03, 0.918, 0.37, 0.078, 0.042, 0.014, 0, side * -0.22, 0, 8, 12
      );
      // Flush door handle
      builders.bodyPaint.addBox(side * 0.885, 0.77, -0.34, 0.035, 0.028, 0.17, 0, side * 0.03, 0);
      builders.matteDark.addBox(side * 0.875, 0.768, -0.34, 0.025, 0.042, 0.19);
    }
  }

  // ============================================================
  // Detailed Wheel & Brake Assembly (Instanced 4x)
  // ============================================================
  function buildWheelAssembly() {
    const wBuilders = {
      rubber: new MeshBuilder(),
      alloy: new MeshBuilder(),
      chrome: new MeshBuilder(),
      brakeDisc: new MeshBuilder(),
      caliper: new MeshBuilder(),
    };

    const tw = 0.125; // half tire width (total width 0.25m)
    const rRim = 0.232;
    const rTire = WHEEL_R;

    // 1. Tire with rounded shoulders, sidewall bulge, and flat contact patch
    const tireProf = [
      [-tw * 0.86, rRim - 0.005],
      [-tw * 0.98, rRim + 0.035],
      [-tw * 1.02, rRim + 0.070],
      [-tw * 0.95, rTire - 0.014],
      [-tw * 0.80, rTire],
      [0.0, rTire + 0.002],
      [tw * 0.80, rTire],
      [tw * 0.95, rTire - 0.014],
      [tw * 1.02, rRim + 0.070],
      [tw * 0.98, rRim + 0.035],
      [tw * 0.86, rRim - 0.005],
      [tw * 0.70, rRim - 0.015],
      [-tw * 0.70, rRim - 0.015],
      [-tw * 0.86, rRim - 0.005],
    ];
    wBuilders.rubber.addLatheX(tireProf, 40, [0, 0, 0], false);

    // 2. Alloy rim barrel & lip (+X is outward face)
    const rimProf = [
      [-tw * 0.82, rRim],
      [-tw * 0.82, rRim - 0.022],
      [tw * 0.76, rRim - 0.022],
      [tw * 0.88, rRim - 0.010],
      [tw * 0.90, rRim + 0.004],
      [tw * 0.84, rRim + 0.006],
      [tw * 0.76, rRim - 0.008],
      [-tw * 0.82, rRim - 0.008],
    ];
    wBuilders.alloy.addLatheX(rimProf, 36, [0, 0, 0], false);

    // Center hub bowl (slightly concave)
    const hubProf = [
      [-0.02, 0.064], [0.055, 0.060], [0.068, 0.042], [0.070, 0.0],
    ];
    wBuilders.alloy.addLatheX(hubProf, 24, [0, 0, 0], false);

    // 5 twin Y-spokes (10 sculpted spokes with concave profile)
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i / 5) * Math.PI * 2;
      for (const sgn of [-1, 1]) {
        const a0 = baseAngle + sgn * 0.13;
        const a1 = baseAngle + sgn * 0.24;
        const r0 = 0.052, r1 = rRim - 0.012;
        const pts = [
          [0.052, Math.sin(a0) * r0, Math.cos(a0) * r0],
          [0.076, Math.sin(mix(a0, a1, 0.55)) * mix(r0, r1, 0.55), Math.cos(mix(a0, a1, 0.55)) * mix(r0, r1, 0.55)],
          [0.095, Math.sin(a1) * r1, Math.cos(a1) * r1],
        ];
        wBuilders.alloy.addTube(pts, [[0.012, 0.015], [0.011, 0.013], [0.011, 0.012]], 6);
      }
      // 5 chrome lug nuts
      const la = baseAngle + Math.PI / 5;
      wBuilders.chrome.addEllipsoid(0.064, Math.sin(la) * 0.038, Math.cos(la) * 0.038, 0.012, 0.008, 0.008, 0, 0, 0, 6, 8);
    }
    // Center cap chrome ring
    wBuilders.chrome.addLatheX([[0.067, 0.025], [0.072, 0.024], [0.072, 0.019], [0.067, 0.019]], 20);

    // 3. Ventilated brake rotor disc
    const discProf = [
      [-0.035, 0.06], [-0.035, 0.175], [-0.012, 0.175], [-0.012, 0.06],
    ];
    wBuilders.brakeDisc.addLatheX(discProf, 32, [0, 0, 0], false);

    // 4. Painted performance brake caliper
    const calPts = [];
    const calRads = [];
    for (let k = 0; k <= 8; k++) {
      const a = mix(-0.48, 0.48, k / 8);
      calPts.push([-0.020, Math.sin(a) * 0.168, -Math.cos(a) * 0.168]);
      calRads.push([0.032, 0.036]);
    }
    wBuilders.caliper.addTube(calPts, calRads, 8);

    const parts = [];
    for (const [matKey, b] of Object.entries(wBuilders)) {
      if (b.idx.length > 0) parts.push({ mesh: b.upload(), mat: MAT[matKey] });
    }
    return parts;
  }

  // Build ground plane disc
  function buildGroundMesh() {
    const g = new MeshBuilder();
    const segs = 48;
    const R = 18.0;
    g.pos.push(0, 0, 0);
    g.norm.push(0, 1, 0);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      g.pos.push(Math.cos(a) * R, 0, Math.sin(a) * R);
      g.norm.push(0, 1, 0);
    }
    for (let i = 0; i < segs; i++) {
      g.idx.push(0, 1 + ((i + 1) % segs), 1 + i);
    }
    return g.upload();
  }

  buildBody();
  buildCabin();
  buildFrontRearDetails();

  const opaqueDraws = [];
  const transDraws = [];
  const identity = mat4Identity();

  for (const [key, b] of Object.entries(builders)) {
    if (b.idx.length === 0) continue;
    const item = { mesh: b.upload(), mat: MAT[key], model: identity };
    if (MAT[key].alpha < 0.99) transDraws.push(item);
    else opaqueDraws.push(item);
  }

  const wheelParts = buildWheelAssembly();
  const wheelPlacements = [
    { x: WHEEL_X_F, y: WHEEL_R, z: WHEEL_Z_F, ry: 0 },           // Front-left
    { x: -WHEEL_X_F, y: WHEEL_R, z: WHEEL_Z_F, ry: Math.PI },    // Front-right
    { x: WHEEL_X_R, y: WHEEL_R, z: WHEEL_Z_R, ry: 0 },           // Rear-left
    { x: -WHEEL_X_R, y: WHEEL_R, z: WHEEL_Z_R, ry: Math.PI },    // Rear-right
  ];
  for (const wp of wheelPlacements) {
    const m = mat4Transform(wp.x, wp.y, wp.z, 0, wp.ry, 0);
    for (const part of wheelParts) {
      opaqueDraws.push({ mesh: part.mesh, mat: part.mat, model: m });
    }
  }

  const groundMesh = buildGroundMesh();

  // ============================================================
  // Camera, Responsive Framing & Pointer Interaction
  // ============================================================
  const FOV_Y = (36 * Math.PI) / 180;
  const CAR_RADIUS = 2.42;
  const TARGET = [0, 0.56, 0.02];

  const cam = {
    yaw: 0.64,
    pitch: 0.23,
    zoom: 1.0,
    targetYaw: 0.64,
    targetPitch: 0.23,
    targetZoom: 1.0,
    baseDist: 7.5,
  };

  let rafId = 0;
  let needsRender = true;

  function computeBaseDist(aspect) {
    const tanHalfY = Math.tan(FOV_Y * 0.5);
    const dV = CAR_RADIUS / Math.sin(FOV_Y * 0.5);
    const fovX = 2 * Math.atan(tanHalfY * Math.max(aspect, 0.2));
    const dH = CAR_RADIUS / Math.sin(fovX * 0.5);
    return Math.max(dV, dH) * 1.08;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    cam.baseDist = computeBaseDist(canvas.width / canvas.height);
    requestRender();
  }

  // Pointer & pinch-zoom state
  const pointers = new Map();
  let lastPinchDist = 0;

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (pointers.size === 1) {
      cam.targetYaw -= dx * 0.0075;
      cam.targetPitch = clamp(cam.targetPitch + dy * 0.006, 0.04, 1.38);
      requestRender();
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lastPinchDist > 0 && dist > 0) {
        cam.targetZoom = clamp(cam.targetZoom * (lastPinchDist / dist), 0.52, 2.3);
        requestRender();
      }
      lastPinchDist = dist;
    }
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(clamp(e.deltaY, -180, 180) * 0.0014);
    cam.targetZoom = clamp(cam.targetZoom * factor, 0.52, 2.3);
    requestRender();
  }, { passive: false });

  window.addEventListener('resize', resize);

  // ============================================================
  // Render Loop (On-Demand with Smooth Damping)
  // ============================================================
  function drawBatch(list) {
    for (const item of list) {
      const m = item.mat;
      gl.uniformMatrix4fv(uMain.model, false, item.model);
      gl.uniform3fv(uMain.baseColor, m.color);
      gl.uniform1f(uMain.metallic, m.metallic);
      gl.uniform1f(uMain.roughness, m.roughness);
      gl.uniform1f(uMain.clearcoat, m.clearcoat);
      gl.uniform3fv(uMain.emissive, m.emissive);
      gl.uniform1f(uMain.alpha, m.alpha);
      gl.bindVertexArray(item.mesh.vao);
      gl.drawElements(gl.TRIANGLES, item.mesh.count, gl.UNSIGNED_INT, 0);
    }
  }

  function render() {
    rafId = 0;

    // Smooth camera damping
    const k = 0.16;
    cam.yaw += (cam.targetYaw - cam.yaw) * k;
    cam.pitch += (cam.targetPitch - cam.pitch) * k;
    cam.zoom += (cam.targetZoom - cam.zoom) * k;

    const settling =
      Math.abs(cam.targetYaw - cam.yaw) > 1e-4 ||
      Math.abs(cam.targetPitch - cam.pitch) > 1e-4 ||
      Math.abs(cam.targetZoom - cam.zoom) > 1e-4;

    const dist = cam.baseDist * cam.zoom;
    const cp = Math.cos(cam.pitch);
    const eye = [
      TARGET[0] + dist * cp * Math.sin(cam.yaw),
      TARGET[1] + dist * Math.sin(cam.pitch),
      TARGET[2] + dist * cp * Math.cos(cam.yaw),
    ];

    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = mat4Perspective(FOV_Y, aspect, 0.15, 80.0);
    const view = mat4LookAt(eye, TARGET, [0, 1, 0]);
    const viewProj = mat4Mul(proj, view);

    gl.clearColor(0.74, 0.76, 0.80, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);

    // 1. Studio floor with analytical contact & chassis shadows
    gl.useProgram(groundProg);
    gl.uniformMatrix4fv(uGround.viewProj, false, viewProj);
    gl.uniform3fv(uGround.camPos, eye);
    gl.bindVertexArray(groundMesh.vao);
    gl.drawElements(gl.TRIANGLES, groundMesh.count, gl.UNSIGNED_INT, 0);

    // 2. Opaque car components
    gl.useProgram(mainProg);
    gl.uniformMatrix4fv(uMain.viewProj, false, viewProj);
    gl.uniform3fv(uMain.camPos, eye);
    drawBatch(opaqueDraws);

    // 3. Translucent glass & lamp lens covers
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    drawBatch(transDraws);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    gl.bindVertexArray(null);

    needsRender = false;
    if (settling) requestRender();
  }

  function requestRender() {
    needsRender = true;
    if (!rafId) rafId = requestAnimationFrame(render);
  }

  resize();
})();
