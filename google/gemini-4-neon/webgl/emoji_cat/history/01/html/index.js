(() => {
  "use strict";

  const canvas = document.getElementById("gl");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });

  if (!gl) {
    document.body.textContent = "WebGL 2 is not supported in this browser.";
    return;
  }

  const vsSource = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

  const fsSource = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec3 uCamPos;
uniform vec3 uTarget;

out vec4 fragColor;

const float PI = 3.14159265359;

// Material IDs
const float MAT_HEAD     = 1.0;
const float MAT_EYE      = 2.0;
const float MAT_NOSE     = 3.0;
const float MAT_MOUTH    = 4.0;
const float MAT_WHISKER  = 5.0;

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return (k1 > 1e-6) ? k0 * (k0 - 1.0) / k1 : -min(r.x, min(r.y, r.z));
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba);
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;

  vec3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  vec3 xVec = pa * l2 - ba * y;
  float x2 = dot(xVec, xVec);
  float y2 = y * y * l2;
  float z2 = z * z * l2;

  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

float sdSeg2D(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

// Procedural subtle fur micro-grain
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

// Ear local space (symmetrical)
vec3 toEarSpace(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z) - vec3(0.55, 0.58, 0.02);
  q.xy = rot(-0.46) * q.xy;
  q.yz = rot(-0.08) * q.yz;
  q.xz = rot(0.14) * q.xz;
  return q;
}

// Inner ear cavity SDF (shared between geometry & shading)
float sdInnerEarCavity(vec3 ep) {
  vec3 ip = vec3(ep.x, ep.y, ep.z - 0.14);
  return sdRoundCone(
    vec3(ip.x, ip.y, ip.z * 1.25),
    vec3(0.0, 0.04, 0.0),
    vec3(0.0, 0.52, 0.0),
    0.22,
    0.045
  ) / 1.25;
}

// Forehead 3 orange stripes mask
float foreheadStripeMask(vec3 p) {
  if (p.y < 0.18 || p.z < -0.25) return 0.0;
  float ang = atan(p.z, p.y); // 0 at crown, ~0.9 at brow
  float ax = abs(p.x);

  // Center stripe (slightly longer)
  float dCenter = sdSeg2D(vec2(p.x, ang), vec2(0.0, 0.02), vec2(0.0, 0.90)) - 0.068;

  // Side stripes (gently curved outward toward brow)
  float dSide = sdSeg2D(vec2(ax, ang), vec2(0.205, 0.09), vec2(0.245, 0.81)) - 0.058;

  float d = min(dCenter, dSide);
  float mask = smoothstep(0.016, -0.012, d);
  // Keep stripes off the ears
  mask *= smoothstep(0.42, 0.32, ax);
  return mask;
}

// Curved whisker helper (2-segment smooth tapered cone)
float sdWhisker(vec3 p, vec3 a, vec3 m, vec3 b) {
  float d1 = sdRoundCone(p, a, m, 0.024, 0.019);
  float d2 = sdRoundCone(p, m, b, 0.019, 0.013);
  return smin(d1, d2, 0.015);
}

// Scene SDF: returns vec2(distance, materialID)
vec2 mapScene(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);

  // 1. Head: chubby round cat face
  float dHead = sdEllipsoid(p, vec3(1.06, 0.92, 0.88));
  // Soft chubby cheeks
  float dCheek = length(q - vec3(0.45, -0.20, 0.38)) - 0.49;
  dHead = smin(dHead, dCheek, 0.32);
  // Cute puffy muzzle pads
  float dMuzzle = length(q - vec3(0.15, -0.21, 0.72)) - 0.20;
  dHead = smin(dHead, dMuzzle, 0.14);
  // Gentle chin roundness
  float dChin = length(p - vec3(0.0, -0.45, 0.60)) - 0.24;
  dHead = smin(dHead, dChin, 0.18);

  // 2. Triangular ears + recessed inner ear
  vec3 ep = toEarSpace(p);
  float dEar = sdRoundCone(
    vec3(ep.x * 0.95, ep.y, ep.z * 1.42),
    vec3(0.0, -0.06, 0.0),
    vec3(0.0, 0.70, 0.0),
    0.37,
    0.075
  ) / 1.42;
  float dInnerCut = sdInnerEarCavity(ep);
  dEar = smax(dEar, -dInnerCut, 0.04);
  dHead = smin(dHead, dEar, 0.14);

  // Subtle eye sockets for natural seating
  float dSocket = length(q - vec3(0.38, 0.09, 0.82)) - 0.148;
  dHead = smax(dHead, -dSocket, 0.03);

  // Tiny relief on forehead stripes
  float stripe = foreheadStripeMask(p);
  dHead -= stripe * 0.004;

  vec2 res = vec2(dHead, MAT_HEAD);

  // 3. Glossy black eyes
  float dEye = sdEllipsoid(q - vec3(0.38, 0.09, 0.74), vec3(0.135, 0.158, 0.132));
  if (dEye < res.x) res = vec2(dEye, MAT_EYE);

  // 4. Pink rounded inverted-triangle nose
  vec3 np = vec3(abs(p.x), p.y + 0.085, p.z - 0.895);
  float dNoseTop = sdCapsule(np, vec3(0.0, 0.032, 0.015), vec3(0.068, 0.030, -0.015), 0.034);
  float dNoseSide = sdCapsule(np, vec3(0.068, 0.030, -0.015), vec3(0.0, -0.046, 0.012), 0.031);
  float dNose = smin(dNoseTop, dNoseSide, 0.025);
  if (dNose < res.x) res = vec2(dNose, MAT_NOSE);

  // 5. Smiling "w" cat mouth
  vec2 mc = vec2(0.13, -0.195);
  vec2 dv = vec2(q.x, p.y) - mc;
  float ang = atan(dv.y, dv.x);
  float cAng = clamp(ang, -PI, 0.18);
  if (ang > 1.5707963) cAng = -PI;
  vec2 cXY = mc + 0.13 * vec2(cos(cAng), sin(cAng));
  float cZ = 0.908 - 0.48 * cXY.x * cXY.x - 0.38 * pow(cXY.y + 0.195, 2.0);
  float dMouthArc = length(vec3(q.x, p.y, p.z) - vec3(cXY, cZ)) - 0.023;
  // Short philtrum connecting nose to smile center
  float dPhiltrum = sdCapsule(p, vec3(0.0, -0.125, 0.900), vec3(0.0, -0.195, 0.908), 0.019);
  float dMouth = smin(dMouthArc, dPhiltrum, 0.012);
  if (dMouth < res.x) res = vec2(dMouth, MAT_MOUTH);

  // 6. Whiskers (3 per side)
  float dW1 = sdWhisker(q, vec3(0.76, -0.09, 0.50), vec3(1.13, -0.03, 0.45), vec3(1.48,  0.00, 0.34));
  float dW2 = sdWhisker(q, vec3(0.80, -0.22, 0.48), vec3(1.18, -0.21, 0.42), vec3(1.54, -0.23, 0.30));
  float dW3 = sdWhisker(q, vec3(0.75, -0.35, 0.44), vec3(1.11, -0.40, 0.38), vec3(1.44, -0.46, 0.25));
  float dWhiskers = min(dW1, min(dW2, dW3));
  if (dWhiskers < res.x) res = vec2(dWhiskers, MAT_WHISKER);

  return res;
}

float mapDist(vec3 p) {
  return mapScene(p).x;
}

vec3 calcNormal(vec3 p) {
  const float e = 0.0012;
  const vec2 k = vec2(1.0, -1.0);
  return normalize(
    k.xyy * mapDist(p + k.xyy * e) +
    k.yyx * mapDist(p + k.yyx * e) +
    k.yxy * mapDist(p + k.yxy * e) +
    k.xxx * mapDist(p + k.xxx * e)
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.02 + 0.09 * float(i);
    float d = mapDist(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.6 * occ, 0.0, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 32; i++) {
    float h = mapDist(ro + rd * t);
    res = min(res, k * h / t);
    t += clamp(h, 0.02, 0.18);
    if (res < 0.005 || t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

// Bounding sphere intersection for fast raymarching
vec2 intersectSphere(vec3 ro, vec3 rd, vec3 center, float radius) {
  vec3 oc = ro - center;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - radius * radius;
  float h = b * b - c;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

// Studio gradient backdrop
vec3 renderBackground(vec3 rd, vec2 uv) {
  float up = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 bottomCol = vec3(0.14, 0.15, 0.21);
  vec3 midCol    = vec3(0.24, 0.26, 0.34);
  vec3 topCol    = vec3(0.32, 0.36, 0.46);
  vec3 col = mix(bottomCol, midCol, smoothstep(0.0, 0.55, up));
  col = mix(col, topCol, smoothstep(0.45, 1.0, up));

  // Soft warm studio halo behind the subject
  float halo = exp(-2.2 * dot(uv, uv));
  col += vec3(0.16, 0.13, 0.10) * halo;

  // Gentle vignette
  float vig = 1.0 - 0.22 * dot(uv, uv);
  return col * vig;
}

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  float minDim = min(uResolution.x, uResolution.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / minDim;

  // Camera basis
  vec3 ww = normalize(uTarget - uCamPos);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);

  float focal = 1.38;
  vec3 rd = normalize(uv.x * uu + uv.y * vv + focal * ww);
  vec3 ro = uCamPos;

  vec3 col = renderBackground(rd, uv);

  // Bounding sphere around the cat head + whiskers
  vec2 bounds = intersectSphere(ro, rd, vec3(0.0, 0.14, 0.0), 1.88);
  if (bounds.y > 0.0) {
    float t = max(0.0, bounds.x);
    float tMax = bounds.y;
    float matId = -1.0;

    for (int i = 0; i < 110; i++) {
      vec3 p = ro + rd * t;
      vec2 hit = mapScene(p);
      if (hit.x < 0.0008) {
        matId = hit.y;
        break;
      }
      t += hit.x * 0.88;
      if (t > tMax) break;
    }

    if (matId > 0.0) {
      vec3 pos = ro + rd * t;
      vec3 N = calcNormal(pos);
      vec3 V = -rd;

      // Subtle micro-bump for plush fur feel on head
      if (matId < 1.5) {
        float n1 = noise3D(pos * 26.0);
        float n2 = noise3D(pos * 26.0 + vec3(0.15, 0.0, 0.0));
        float n3 = noise3D(pos * 26.0 + vec3(0.0, 0.15, 0.0));
        vec3 furPerturb = vec3(n2 - n1, n3 - n1, 0.0) * 0.06;
        N = normalize(N + furPerturb);
      }

      // Material properties
      vec3 albedo = vec3(1.0);
      float roughness = 0.55;
      float specStrength = 0.25;
      float fuzz = 0.0;

      if (matId < 1.5) {
        // Yellow fur base with gentle warmth variation
        vec3 yellowFur = vec3(1.00, 0.78, 0.20);
        vec3 lightBelly = vec3(1.00, 0.86, 0.42);
        albedo = mix(yellowFur, lightBelly, smoothstep(0.1, -0.55, pos.y) * smoothstep(0.2, 0.85, pos.z) * 0.35);

        // Soft rosy cheek blush
        vec3 q = vec3(abs(pos.x), pos.y, pos.z);
        float blush = exp(-10.5 * dot(q - vec3(0.54, -0.18, 0.72), q - vec3(0.54, -0.18, 0.72)));
        albedo = mix(albedo, vec3(0.99, 0.52, 0.42), blush * 0.26);

        // Forehead 3 orange stripes
        float stripe = foreheadStripeMask(pos);
        vec3 stripeCol = vec3(0.91, 0.42, 0.06);
        albedo = mix(albedo, stripeCol, stripe);

        // Pink inner ear
        vec3 ep = toEarSpace(pos);
        float dInner = sdInnerEarCavity(ep);
        float pinkMask = smoothstep(0.032, -0.008, dInner) * smoothstep(-0.02, 0.05, ep.z);
        vec3 innerPink = mix(vec3(0.98, 0.56, 0.65), vec3(0.93, 0.42, 0.53), smoothstep(0.45, 0.05, ep.y));
        albedo = mix(albedo, innerPink, pinkMask);

        roughness = mix(0.62, 0.72, pinkMask);
        specStrength = 0.14;
        fuzz = mix(0.32, 0.12, pinkMask);
      } else if (matId < 2.5) {
        // Glossy black eyes
        albedo = vec3(0.018, 0.018, 0.024);
        roughness = 0.04;
        specStrength = 1.0;
      } else if (matId < 3.5) {
        // Soft glossy pink nose
        albedo = vec3(0.96, 0.42, 0.55);
        roughness = 0.24;
        specStrength = 0.55;
      } else if (matId < 4.5) {
        // Smiling mouth
        albedo = vec3(0.16, 0.08, 0.06);
        roughness = 0.38;
        specStrength = 0.22;
      } else {
        // Whiskers
        albedo = vec3(0.18, 0.11, 0.08);
        roughness = 0.36;
        specStrength = 0.28;
      }

      // Lighting setup (3-point studio + hemisphere ambient)
      vec3 keyDir  = normalize(vec3(0.50, 0.72, 0.82));
      vec3 fillDir = normalize(vec3(-0.78, 0.22, 0.55));
      vec3 rimDir  = normalize(vec3(-0.40, 0.62, -0.78));

      float ao = calcAO(pos, N);
      float sh = calcSoftShadow(pos + N * 0.01, keyDir, 0.02, 2.5, 10.0);

      // Wrap diffuse for plush softness on fur
      float wrap = (matId < 1.5) ? 0.28 : 0.05;
      float ndlKey  = clamp((dot(N, keyDir) + wrap) / (1.0 + wrap), 0.0, 1.0);
      float ndlFill = clamp((dot(N, fillDir) + wrap) / (1.0 + wrap), 0.0, 1.0);
      float ndlRim  = clamp(dot(N, rimDir), 0.0, 1.0);

      // Blinn-Phong specular
      float shininess = mix(12.0, 260.0, pow(1.0 - roughness, 2.0));
      vec3 Hkey = normalize(keyDir + V);
      float specKey = pow(max(dot(N, Hkey), 0.0), shininess) * specStrength;

      vec3 Hfill = normalize(fillDir + V);
      float specFill = pow(max(dot(N, Hfill), 0.0), shininess * 0.5) * specStrength * 0.35;

      // Fresnel & velvety rim
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(1.0 - ndv, 4.0);

      vec3 diffuse = vec3(0.0);
      // Key light (warm white)
      diffuse += albedo * vec3(1.06, 1.01, 0.94) * ndlKey * mix(0.28, 1.0, sh);
      // Fill light (soft cool)
      diffuse += albedo * vec3(0.28, 0.33, 0.42) * ndlFill * ao;
      // Hemisphere ambient
      vec3 hemi = mix(vec3(0.20, 0.16, 0.20), vec3(0.42, 0.44, 0.50), N.y * 0.5 + 0.5);
      diffuse += albedo * hemi * 0.45 * ao;

      // Back rim light for crisp 3D silhouette from every angle
      vec3 rimLight = vec3(0.95, 0.85, 0.70) * pow(1.0 - ndv, 3.0) * (0.35 + 0.65 * ndlRim) * ao;
      // Velvety sheen on fur
      vec3 sheen = albedo * vec3(1.15, 1.05, 0.85) * pow(1.0 - ndv, 2.6) * fuzz * ao;

      vec3 lit = diffuse + sheen + rimLight * 0.38;
      lit += vec3(1.05, 1.00, 0.95) * specKey * mix(0.35, 1.0, sh);
      lit += vec3(0.65, 0.75, 0.95) * specFill * ao;

      // Studio catchlights & glossy environment reflection on black eyes
      if (matId > 1.5 && matId < 2.5) {
        vec3 R = reflect(-V, N);
        // Primary bright circular studio softbox (upper-right)
        vec3 light1Dir = normalize(vec3(0.34, 0.48, 0.81));
        float catch1 = smoothstep(0.968, 0.986, dot(R, light1Dir));
        // Secondary smaller accent catchlight (lower-left)
        vec3 light2Dir = normalize(vec3(-0.36, -0.26, 0.89));
        float catch2 = smoothstep(0.988, 0.996, dot(R, light2Dir));
        // Subtle sky reflection gradient
        vec3 envRefl = mix(vec3(0.05, 0.06, 0.09), vec3(0.30, 0.34, 0.44), smoothstep(-0.1, 0.7, R.y));

        lit += envRefl * (0.12 + 0.65 * fresnel);
        lit += vec3(1.65, 1.62, 1.58) * catch1;
        lit += vec3(0.95, 0.98, 1.05) * catch2 * 0.75;
      }

      col = lit;
    }
  }

  // Tone mapping & gamma correction
  col = acesToneMap(col * 1.08);
  col = pow(col, vec3(1.0 / 2.2));

  // Tiny dithering to prevent gradient banding
  float dither = (hash31(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;
  fragColor = vec4(col + dither, 1.0);
}
`;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Shader compile error:\n" + log);
    }
    return shader;
  }

  const program = gl.createProgram();
  const vs = compileShader(gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error("Program link error:\n" + gl.getProgramInfoLog(program));
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const uResolution = gl.getUniformLocation(program, "uResolution");
  const uCamPos = gl.getUniformLocation(program, "uCamPos");
  const uTarget = gl.getUniformLocation(program, "uTarget");

  // Orbit camera state (initial front-facing view framing the whole face nicely)
  const target = [0.0, 0.14, 0.0];
  let yaw = 0.0;
  let pitch = 0.05;
  let dist = 5.15;

  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetDist = dist;

  let isDragging = false;
  let activePointerId = null;
  let lastX = 0;
  let lastY = 0;

  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";

  canvas.addEventListener("pointerdown", (e) => {
    if (isDragging) return;
    isDragging = true;
    activePointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    const sens = 0.0065;
    targetYaw -= dx * sens;
    targetPitch = Math.max(-1.46, Math.min(1.46, targetPitch + dy * sens));
  });

  function endDrag(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const zoomFactor = Math.exp(e.deltaY * 0.0012);
      targetDist = Math.max(2.7, Math.min(10.5, targetDist * zoomFactor));
    },
    { passive: false }
  );

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor((canvas.clientWidth || window.innerWidth) * dpr));
    const height = Math.max(1, Math.floor((canvas.clientHeight || window.innerHeight) * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  window.addEventListener("resize", resize);
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvas);
  }
  resize();

  function render() {
    // Smooth damping for fluid orbit and zoom
    const ease = 0.16;
    yaw += (targetYaw - yaw) * ease;
    pitch += (targetPitch - pitch) * ease;
    dist += (targetDist - dist) * ease;

    const cp = Math.cos(pitch);
    const camX = target[0] + dist * Math.sin(yaw) * cp;
    const camY = target[1] + dist * Math.sin(pitch);
    const camZ = target[2] + dist * Math.cos(yaw) * cp;

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniform2f(uResolution, canvas.width, canvas.height);
    gl.uniform3f(uCamPos, camX, camY, camZ);
    gl.uniform3f(uTarget, target[0], target[1], target[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
