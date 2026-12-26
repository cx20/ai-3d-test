import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ---------- 基本設定 ---------- */
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe7ee);
scene.fog = new THREE.Fog(0xd3e8d2, 9, 30);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.25;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
camera.position.set(0.2, 1.95, 5.65);
const controls = new OrbitControls(camera, canvas);
controls.target.set(-0.12, 0.82, 0);
controls.enableDamping = true;
controls.minDistance = 2.6;
controls.maxDistance = 9;
controls.maxPolarAngle = 1.5;
controls.minAzimuthAngle = -1.5;
controls.maxAzimuthAngle = 1.5;
controls.update();

/* ---------- 照明 ---------- */
scene.add(new THREE.HemisphereLight(0xdcefff, 0xb0875a, 1.05));
const sun = new THREE.DirectionalLight(0xfff0d2, 3.4);
sun.position.set(-6.5, 9, 2.2);
sun.target.position.set(0, 0, -2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xffe3c4, 0.45);
fill.position.set(3, 2.5, 6);
scene.add(fill);

/* ---------- 共通の関数 ---------- */
let seed = 20240222;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const hash3 = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = ss(0, 1, x - i), v = ss(0, 1, y - j), w = ss(0, 1, z - k);
  const row = (b, c) => lerp(hash3(i, j + b, k + c), hash3(i + 1, j + b, k + c), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
}

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.1 + 7.3) * 0.3 + vnoise(p * 4.3 + 1.7) * 0.15; }
`;

// 画像を使わず、ローカル座標から模様を計算するマテリアル
function procedural(params, code) {
  const mat = new THREE.MeshStandardMaterial(params);
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = 'varying vec3 vP;\n' + NOISE +
      s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
  mat.customProgramCacheKey = () => code;
  return mat;
}

function mesh(geo, mat, parent = scene, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function taperedTube(points, r0, r1, segments = 16, radial = 5) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const pos = geo.attributes.position, p = V(0, 0, 0);
  for (let i = 0; i <= segments; i++) {
    const c = curve.getPointAt(i / segments), r = lerp(r0, r1, i / segments);
    for (let j = 0; j <= radial; j++) {
      const n = i * (radial + 1) + j;
      p.fromBufferAttribute(pos, n).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(n, p.x, p.y, p.z);
    }
  }
  return geo;
}

/* ---------- 距離関数と曲面生成 ---------- */
const ell = (cx, cy, cz, a, b, c) => (x, y, z) => {
  const px = (x - cx) / a, py = (y - cy) / b, pz = (z - cz) / c;
  const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / a, py / b, pz / c);
  return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
const cap = (ax, ay, az, bx, by, bz, ra, rb) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az;
    const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l2));
    return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - lerp(ra, rb, t);
  };
};
const sym = (f) => (x, y, z) => f(Math.abs(x), y, z);
const blend = (list) => (x, y, z) => {
  let d = list[0][0](x, y, z);
  for (let i = 1; i < list.length; i++) {
    const e = list[i][0](x, y, z), k = list[i][1];
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
};

function gradient(f, p, out) {
  const e = 0.003;
  return out.set(
    f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z),
    f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z),
    f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)
  ).divideScalar(2 * e);
}

// Naive Surface Nets
function polygonize(f, min, max, cell) {
  const n = [0, 1, 2].map((a) => Math.ceil((max[a] - min[a]) / cell) + 1);
  const step = [1, n[0], n[0] * n[1]];
  const total = n[0] * n[1] * n[2];
  const val = new Float32Array(total), ids = new Int32Array(total).fill(-1);
  for (let k = 0, q = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++, q++)
        val[q] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);

  const edges = [];
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 3; b++) if (!(a & (1 << b))) edges.push([a, a | (1 << b)]);

  const pos = [], nor = [], idx = [], p = V(0, 0, 0), g = V(0, 0, 0), v = new Array(8);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const q = i + j * step[1] + k * step[2];
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = val[q + (c & 1) + ((c >> 1) & 1) * step[1] + ((c >> 2) & 1) * step[2]];
          if (v[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let x = 0, y = 0, z = 0, count = 0;
        for (const [a, b] of edges) {
          if ((v[a] < 0) === (v[b] < 0)) continue;
          const t = v[a] / (v[a] - v[b]);
          x += lerp(a & 1, b & 1, t);
          y += lerp((a >> 1) & 1, (b >> 1) & 1, t);
          z += lerp((a >> 2) & 1, (b >> 2) & 1, t);
          count++;
        }
        p.set(min[0] + (i + x / count) * cell, min[1] + (j + y / count) * cell, min[2] + (k + z / count) * cell);
        for (let it = 0; it < 2; it++) {
          gradient(f, p, g);
          const move = f(p.x, p.y, p.z) / Math.max(g.lengthSq(), 0.2);
          p.addScaledVector(g, -Math.max(-cell, Math.min(cell, move)));
        }
        gradient(f, p, g).normalize();
        ids[q] = pos.length / 3;
        pos.push(p.x, p.y, p.z);
        nor.push(g.x, g.y, g.z);
      }

  const c = [0, 0, 0];
  for (c[2] = 0; c[2] < n[2] - 1; c[2]++)
    for (c[1] = 0; c[1] < n[1] - 1; c[1]++)
      for (c[0] = 0; c[0] < n[0] - 1; c[0]++) {
        const q = c[0] + c[1] * step[1] + c[2] * step[2];
        for (let a = 0; a < 3; a++) {
          const b = (a + 1) % 3, d = (a + 2) % 3;
          if (c[b] === 0 || c[d] === 0) continue;
          const inside = val[q] < 0;
          if (inside === (val[q + step[a]] < 0)) continue;
          const A = ids[q - step[b] - step[d]], B = ids[q - step[d]], C = ids[q], D = ids[q - step[b]];
          if (A < 0 || B < 0 || C < 0 || D < 0) continue;
          if (inside) idx.push(A, B, C, A, C, D);
          else idx.push(A, C, B, A, D, C);
        }
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

function paint(geo, colorFn, gain = 1) {
  const P = geo.attributes.position, N = geo.attributes.normal;
  const arr = new Float32Array(P.count * 3), p = V(0, 0, 0), n = V(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    colorFn(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i), c);
    c.multiplyScalar(gain).toArray(arr, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/* ---------- 毛・葉の共通形状 ---------- */
function blade(points, shades, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(shades.flatMap(() => [0, 0, 1]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(shades.flatMap((s) => [s, s, s]), 3));
  g.setIndex(index);
  return g;
}
const strandGeo = blade(
  [-0.5, 0, 0, 0.5, 0, 0, -0.38, 0.5, 0.07, 0.38, 0.5, 0.07, 0, 1, 0],
  [0.55, 0.55, 0.88, 0.88, 1.12], [0, 1, 2, 2, 1, 3, 2, 3, 4]
);
const leafGeo = blade(
  [0, 0, 0, 0.5, 0.5, 0.1, -0.5, 0.5, 0.1, 0, 1, 0],
  [0.7, 1, 1, 1.1], [0, 1, 2, 2, 1, 3]
);

const time = { value: 0 };
// 毛や葉は裏面でも地肌の法線を使い、柔らかく陰影を付ける
function strandMaterial(sway) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'
    );
    if (sway) {
      s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = uTime * 1.5 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.1;
          transformed.xz += position.y * vec2(sin(ph), cos(ph * 0.8)) * 0.16;
        #endif`);
    }
  };
  m.customProgramCacheKey = () => 'strand' + sway;
  return m;
}
const furMat = strandMaterial(false);
const leafMat = strandMaterial(true);

const mtx = new THREE.Matrix4(), ax = V(0, 0, 0), ay = V(0, 0, 0), az = V(0, 0, 0);
function bladeMatrix(p, dir, normal, width, length) {
  ay.copy(dir).normalize();
  az.copy(normal).addScaledVector(ay, -normal.dot(ay));
  if (az.lengthSq() < 1e-6) az.set(ay.y, ay.z, ay.x).addScaledVector(ay, -(ay.y * ay.x + ay.z * ay.y + ay.x * ay.z));
  az.normalize();
  ax.crossVectors(ay, az).multiplyScalar(width);
  return mtx.makeBasis(ax, ay.multiplyScalar(length), az.multiplyScalar(length)).setPosition(p);
}

// 面積に比例して毛を植える。style は流れを dir に入れ、長さを返す
function addFur(parent, geo, count, colorFn, style, width = 0.0075, lift = 0.34) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index.array;
  const tri = I.length / 3, cdf = new Float32Array(tri);
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0), p = V(0, 0, 0), dir = V(0, 0, 0);
  let sum = 0;
  for (let i = 0; i < tri; i++) {
    a.fromBufferAttribute(P, I[i * 3]);
    b.fromBufferAttribute(P, I[i * 3 + 1]).sub(a);
    c.fromBufferAttribute(P, I[i * 3 + 2]).sub(a);
    sum += b.cross(c).length();
    cdf[i] = sum;
  }
  const inst = new THREE.InstancedMesh(strandGeo, furMat, count), col = new THREE.Color();
  let used = 0;
  for (let q = 0; q < count; q++) {
    const target = rnd() * sum;
    let lo = 0, hi = tri - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1; else hi = mid;
    }
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v, i0 = I[lo * 3], i1 = I[lo * 3 + 1], i2 = I[lo * 3 + 2];
    p.set(0, 0, 0).addScaledVector(a.fromBufferAttribute(P, i0), w)
      .addScaledVector(b.fromBufferAttribute(P, i1), u).addScaledVector(c.fromBufferAttribute(P, i2), v);
    n.set(0, 0, 0).addScaledVector(a.fromBufferAttribute(N, i0), w)
      .addScaledVector(b.fromBufferAttribute(N, i1), u).addScaledVector(c.fromBufferAttribute(N, i2), v).normalize();
    const len = style(p, n, dir);
    if (len <= 0) continue;
    dir.addScaledVector(n, -dir.dot(n)).normalize();
    dir.x += rr(-0.2, 0.2); dir.y += rr(-0.2, 0.2); dir.z += rr(-0.2, 0.2);
    dir.addScaledVector(n, lift * rr(0.6, 1.4));
    colorFn(p, n, col);
    col.multiplyScalar(rr(0.88, 1.16));
    inst.setMatrixAt(used, bladeMatrix(p, dir, n, width * rr(0.7, 1.2), len * rr(0.7, 1.25)));
    inst.setColorAt(used++, col);
  }
  inst.count = used;
  inst.receiveShadow = true;
  inst.frustumCulled = false;
  parent.add(inst);
}

/* ---------- 縁側 ---------- */
const CUSHION_ROT = -0.18, CAT_ROT = -0.5, CUP = V(-1.48, 0, -0.1);
const f = (x) => x.toFixed(4);
const WOOD = `
  float bid = floor((vP.z + 1.55) / 0.43);
  float warp = fbm(vec2(vP.x * 0.7 + bid * 17.3, vP.z * 5.0 + bid * 3.1));
  float ring = 0.5 + 0.5 * sin(vP.z * 46.0 + warp * 16.0 + bid * 2.0);
  float fiber = vnoise(vec2(vP.x * 5.0, vP.z * 170.0));
  vec3 wood = mix(vec3(0.25, 0.125, 0.052), vec3(0.47, 0.275, 0.13), 0.3 + 0.42 * ring + 0.28 * fiber);
  wood *= 0.86 + 0.26 * h21(vec2(bid, 3.7));
`;
const floorMat = procedural({ roughness: 0.5 }, WOOD + `
  vec2 cq = vec2(${f(Math.cos(CUSHION_ROT))} * vP.x - ${f(Math.sin(CUSHION_ROT))} * vP.z,
                 ${f(Math.sin(CUSHION_ROT))} * vP.x + ${f(Math.cos(CUSHION_ROT))} * vP.z);
  vec2 bd = abs(cq) - vec2(1.0);
  float sd = length(max(bd, 0.0)) + min(max(bd.x, bd.y), 0.0);
  float cd = length(vP.xz - vec2(${f(CUP.x)}, ${f(CUP.z)}));
  wood *= mix(0.38, 1.0, smoothstep(0.02, 0.32, sd)) * mix(0.42, 1.0, smoothstep(0.2, 0.4, cd));
  diffuseColor.rgb = wood;
`);
for (let i = 0; i < 14; i++) {
  const g = new RoundedBoxGeometry(14, 0.12, 0.422, 2, 0.012);
  g.translate(0, -0.06, -1.55 + 0.43 * (i + 0.5));
  mesh(g, floorMat);
}
const beamMat = procedural({ roughness: 0.65 }, `
  float g1 = fbm(vec2(vP.x * 14.0 + vP.z * 11.0, vP.y * 1.1));
  diffuseColor.rgb = mix(vec3(0.15, 0.075, 0.034), vec3(0.34, 0.19, 0.09), g1);
`);
mesh(new RoundedBoxGeometry(14, 0.26, 0.16, 2, 0.015), beamMat).position.set(0, -0.26, -1.42);
mesh(new RoundedBoxGeometry(0.24, 5, 0.24, 2, 0.02), beamMat).position.set(2.0, 2.4, -1.38);

/* ---------- 青い座布団 ---------- */
const cushion = new THREE.Group();
cushion.rotation.y = CUSHION_ROT;
scene.add(cushion);
const HALF = 1.12, SEAM = 0.11;
const outline = (u, v) => [HALF * u * (1 - 0.05 * (1 - v * v)), HALF * v * (1 - 0.05 * (1 - u * u))];
{
  const N = 64, pos = [], idx = [], rel = CAT_ROT - CUSHION_ROT;
  for (let side = 0; side < 2; side++)
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const u = Math.sin((i / N - 0.5) * Math.PI), v = Math.sin((j / N - 0.5) * Math.PI);
        const puff = Math.pow(Math.max(0, (1 - u ** 6) * (1 - v ** 6)), 0.45);
        const [x, z] = outline(u, v);
        const lx = Math.cos(rel) * x - Math.sin(rel) * z, lz = Math.sin(rel) * x + Math.cos(rel) * z;
        const dent = 0.035 * Math.exp(-(((lx / 0.8) ** 2 + (lz / 1.08) ** 2) ** 2));
        const wrinkle = 0.006 * Math.sin(u * 9 + v * 5) * Math.sin(v * 8 - u * 3);
        pos.push(x, side ? SEAM - 0.108 * puff : SEAM + (0.155 + wrinkle) * puff - dent * puff, z);
        if (i < N && j < N) {
          const a = side * (N + 1) ** 2 + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
          if (side) idx.push(a, d, c, a, b, d); else idx.push(a, c, d, a, d, b);
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(g, procedural({ roughness: 0.92 }, `
    vec2 q = vP.xz * 3.6;
    vec2 q1 = fract(q) - 0.5, q2 = fract(q + 0.5) - 0.5;
    float c1 = abs(length(q1) - 0.5), c2 = abs(length(q2) - 0.5);
    float an = c1 < c2 ? atan(q1.y, q1.x) : atan(q2.y, q2.x);
    float thread = (1.0 - smoothstep(0.014, 0.034, min(c1, c2))) * smoothstep(0.25, 0.4, fract(an * 3.8197));
    float weave = 0.88 + 0.14 * sin(vP.x * 330.0) * sin(vP.z * 330.0) + 0.16 * (fbm(vP.xz * 5.0) - 0.5);
    vec3 cloth = mix(vec3(0.025, 0.115, 0.36) * weave, vec3(0.5, 0.62, 0.76), thread * 0.7);
    vec2 cp = vec2(${f(Math.cos(rel))} * vP.x - ${f(Math.sin(rel))} * vP.z,
                   ${f(Math.sin(rel))} * vP.x + ${f(Math.cos(rel))} * vP.z);
    float cd = length((cp - vec2(0.06, -0.04)) / vec2(0.76, 1.03));
    diffuseColor.rgb = cloth * mix(0.3, 1.0, smoothstep(0.78, 1.22, cd));
  `), cushion);

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x1b3f7d, roughness: 0.85 });
  const edge = [];
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * 2 - 1;
      const [u, v] = [[t, -1], [1, t], [-t, 1], [-1, -t]][s];
      const [x, z] = outline(u, v);
      edge.push(V(x, SEAM, z));
    }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 200, 0.017, 7, true), pipeMat, cushion);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const a = Math.atan2(sz, sx) + rr(-0.45, 0.45), l = rr(0.13, 0.19);
        const x = sx * HALF, z = sz * HALF;
        mesh(taperedTube([
          V(x, SEAM, z),
          V(x + Math.cos(a) * l * 0.5, SEAM - 0.03, z + Math.sin(a) * l * 0.5),
          V(x + Math.cos(a) * l, 0.012, z + Math.sin(a) * l)
        ], 0.009, 0.005, 6), pipeMat, cushion);
      }
}

/* ---------- 湯のみ ---------- */
const cup = new THREE.Group();
cup.position.copy(CUP);
scene.add(cup);
const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 72);
mesh(lathe([[0, 0], [0.17, 0], [0.24, 0.025], [0.275, 0.05], [0.27, 0.058], [0.2, 0.038], [0, 0.034]]),
  new THREE.MeshStandardMaterial({ color: 0x7a4424, roughness: 0.42 }), cup);
const cupBody = mesh(lathe([
  [0, 0], [0.12, 0], [0.13, 0.025], [0.165, 0.055], [0.188, 0.12], [0.197, 0.25], [0.2, 0.48],
  [0.196, 0.492], [0.187, 0.494], [0.181, 0.482], [0.177, 0.25], [0.155, 0.09], [0, 0.07]
]), procedural({ roughness: 0.2 }, `
  float cn = fbm(vec2(atan(vP.z, vP.x) * 5.0, vP.y * 14.0));
  vec3 glaze = mix(vec3(0.72, 0.71, 0.62), vec3(0.86, 0.85, 0.78), cn);
  float yy = vP.y + 0.006 * (cn - 0.5);
  float band = 1.0 - smoothstep(0.012, 0.018, abs(yy - 0.40));
  band = max(band, 1.0 - smoothstep(0.004, 0.008, abs(yy - 0.365)));
  float wave = abs(yy - 0.17 - 0.024 * sin(atan(vP.z, vP.x) * 8.0));
  band = max(band, 1.0 - smoothstep(0.006, 0.012, wave));
  glaze = mix(glaze, vec3(0.03, 0.10, 0.28), band * step(0.182, length(vP.xz)) * 0.9);
  diffuseColor.rgb = mix(vec3(0.24, 0.13, 0.07), glaze, smoothstep(0.02, 0.045, vP.y));
`), cup);
cupBody.position.y = 0.036;
const tea = mesh(new THREE.CircleGeometry(0.18, 48),
  new THREE.MeshStandardMaterial({ color: 0x8ea13a, roughness: 0.06 }), cup, false);
tea.rotation.x = -Math.PI / 2;
tea.position.y = 0.455;

const steam = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.75, 1, 1), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime; varying vec2 vU; ${NOISE}
    void main(){
      float bend = (fbm(vec2(vU.y * 2.4 - uTime * 0.45, 2.0)) - 0.5) * 0.65 * vU.y;
      float x = abs(vU.x - 0.5 + bend) * 2.0;
      float body = 1.0 - smoothstep(0.0, 0.32 + vU.y * 0.35, x);
      float n = smoothstep(0.3, 0.75, fbm(vec2(vU.x * 5.0 + bend * 4.0, vU.y * 4.0 - uTime * 0.7)));
      float edge = smoothstep(0.0, 0.12, vU.y) * (1.0 - smoothstep(0.35, 1.0, vU.y));
      float sides = smoothstep(0.0, 0.12, vU.x) * (1.0 - smoothstep(0.88, 1.0, vU.x));
      gl_FragColor = vec4(1.0, 1.0, 0.98, body * n * edge * sides * 0.42);
    }`
}));
steam.position.y = 0.85;
cup.add(steam);

/* ---------- 茶トラ：毛色 ---------- */
const ORANGE = new THREE.Color(0xe39a52), STRIPE = new THREE.Color(0xad5a22), CREAM = new THREE.Color(0xfae9d0);
const PINK = new THREE.Color(0xe59a8b);

const cat = new THREE.Group();
cat.position.set(0.06, 0.218, -0.04);
cat.rotation.y = CAT_ROT;
scene.add(cat);
const torso = new THREE.Group();
cat.add(torso);
const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

const tailBase = blend([
  [cap(0, 0.22, -0.9, 0.42, 0.14, -0.95, 0.13, 0.115)],
  [cap(0.42, 0.14, -0.95, 0.74, 0.12, -0.62, 0.115, 0.11), 0.05],
  [cap(0.74, 0.12, -0.62, 0.82, 0.11, -0.2, 0.11, 0.105), 0.05],
  [cap(0.82, 0.11, -0.2, 0.8, 0.11, 0.08, 0.105, 0.1), 0.05]
]);
const bodyShape = blend([
  [ell(0, 0.47, -0.15, 0.5, 0.46, 0.82)],
  [ell(0, 0.44, -0.58, 0.53, 0.45, 0.48), 0.2],
  [sym(ell(0.4, 0.28, -0.42, 0.24, 0.3, 0.42)), 0.1],
  [ell(0, 0.48, 0.42, 0.4, 0.46, 0.42), 0.2],
  [sym(ell(0.29, 0.34, 0.38, 0.19, 0.32, 0.27)), 0.12],
  [cap(0, 0.6, 0.42, 0, 0.88, 0.72, 0.31, 0.28), 0.2],
  [ell(0, 0.52, 0.7, 0.27, 0.34, 0.2), 0.15],
  [sym(cap(0.3, 0.13, 0.42, 0.16, 0.12, 0.86, 0.13, 0.12)), 0.06],
  [sym(cap(0.5, 0.08, -0.25, 0.47, 0.075, 0.08, 0.08, 0.075)), 0.05],
  [tailBase, 0.05]
]);
const bodySdf = (x, y, z) => Math.max(bodyShape(x, y, z), -y);
const isTail = (p) => p.x > 0.3 && p.y < 0.28 && tailBase(p.x, p.y, p.z) < 0.012;

function bodyColor(p, n, out) {
  const x = Math.abs(p.x), nz = noise3(p.x * 3.2 + 9, p.y * 3.2, p.z * 3.2);
  out.copy(ORANGE);
  if (isTail(p)) return out.lerp(STRIPE, ss(0.0, 0.6, Math.sin((p.z + p.x * 0.8) * 24)) * 0.85);
  const bands = ss(0.12, 0.72, Math.sin(p.z * 18 + nz * 4.2 + Math.sin(p.y * 4.5) * 0.9));
  out.lerp(STRIPE, bands * ss(0.1, 0.34, p.y) * (1 - ss(0.55, 0.75, p.z)) * 0.82);
  out.lerp(STRIPE, (1 - ss(0.03, 0.09, x)) * ss(0.7, 0.82, p.y) * (1 - ss(0.4, 0.6, p.z)) * 0.8);
  const chest = ss(0.6, 0.8, p.z + nz * 0.08) * (1 - ss(0.2, 0.34, x));
  const paw = ss(0.62, 0.78, p.z) * (1 - ss(0.17, 0.27, p.y));
  out.lerp(CREAM, Math.max(chest * 0.9, paw * 0.92, (1 - ss(0.02, 0.2, p.y)) * 0.45));
  return out;
}
{
  const geo = polygonize(bodySdf, [-0.84, -0.06, -1.2], [1.02, 1.32, 1.14], 0.03);
  paint(geo, bodyColor, 0.72);
  mesh(geo, skinMat, torso);
  addFur(torso, geo, 78000, bodyColor, (p, n, d) => {
    if (p.y < 0.012) return 0;
    if (isTail(p)) {
      if (p.z < -0.72) d.set(1, 0, 0.35); else d.set(0, 0, 1);
      return 0.075;
    }
    const front = ss(0.45, 0.75, p.z);
    d.set(p.x * 0.35, lerp(-0.42, -1, front), lerp(-1, -0.08, front));
    if (p.z > 0.55 && p.y < 0.25) return 0.035;
    return lerp(0.068, 0.095, front) * lerp(0.6, 1, ss(0.02, 0.2, p.y));
  });
}

/* しっぽの先 */
const tail = new THREE.Group();
tail.position.set(0.8, 0.11, 0.08);
torso.add(tail);
{
  const sdf = blend([
    [cap(0, 0, 0, -0.04, 0, 0.2, 0.1, 0.098)],
    [cap(-0.04, 0, 0.2, -0.14, 0, 0.38, 0.098, 0.088), 0.05],
    [cap(-0.14, 0, 0.38, -0.27, 0, 0.5, 0.088, 0.058), 0.05]
  ]);
  const color = (p, n, out) => out.copy(ORANGE)
    .lerp(STRIPE, Math.max(ss(0, 0.6, Math.sin((p.z - p.x * 0.6 + 0.74) * 24)), ss(0.42, 0.5, p.z)) * 0.85);
  const geo = paint(polygonize(sdf, [-0.4, -0.16, -0.16], [0.16, 0.16, 0.64], 0.025), color, 0.72);
  mesh(geo, skinMat, tail);
  addFur(tail, geo, 9000, color, (p, n, d) => {
    d.set(-p.z * 1.7, 0, 1);
    return 0.075;
  });
}

/* ---------- 茶トラ：頭 ---------- */
const HEAD = V(0, 1.04, 0.82);
const head = new THREE.Group();
head.position.copy(HEAD);
cat.add(head);
const headSdf = blend([
  [ell(0, 0.03, -0.02, 0.38, 0.33, 0.35)],
  [sym(ell(0.19, -0.09, 0.1, 0.19, 0.17, 0.19)), 0.1],
  [cap(0, 0.1, 0.24, 0, -0.04, 0.35, 0.09, 0.07), 0.1],
  [ell(0, -0.19, 0.285, 0.085, 0.06, 0.08), 0.06],
  [sym(ell(0.062, -0.118, 0.345, 0.086, 0.062, 0.08)), 0.04]
]);
const surfaceZ = (x, y) => {
  let z = 0.8;
  for (let i = 0; i < 120; i++) {
    const d = headSdf(x, y, z);
    if (d < 0.0004) break;
    z -= d * 0.7;
  }
  return z;
};
const EX = 0.155, EY = 0.02, EW = 0.09, TILT = 0.2;
const eyeDist = (p) => {
  if (p.z < 0) return 9;
  const dx = Math.abs(p.x) - EX, dy = p.y - EY;
  const u = dx * Math.cos(TILT) + dy * Math.sin(TILT), v = -dx * Math.sin(TILT) + dy * Math.cos(TILT);
  return Math.hypot(u / 0.096, v / 0.074);
};

function headColor(p, n, out) {
  const x = Math.abs(p.x), nz = noise3(p.x * 6 + 4, p.y * 6, p.z * 6);
  out.copy(ORANGE);
  const crown = Math.sin((x / (1 + Math.max(0, p.y - 0.1) * 0.9)) * 62 + 0.9 + (nz - 0.5) * 1.1);
  out.lerp(STRIPE, ss(0.2, 0.75, crown) * ss(0.1, 0.17, p.y) * 0.85);
  const cheek = Math.sin(p.y * 44 + x * 9 + nz * 1.6);
  out.lerp(STRIPE, ss(0.25, 0.8, cheek) * ss(0.22, 0.3, x) * (1 - ss(0.04, 0.14, p.y)) * 0.75);
  out.lerp(CREAM, (1 - ss(1, 1.5, eyeDist(p))) * 0.55);
  const muzzle = Math.hypot(Math.max(0, x - 0.045) / 0.13, (p.y + 0.15) / 0.105, (p.z - 0.35) / 0.2);
  out.lerp(CREAM, Math.max(1 - ss(0.75, 1.25, muzzle), (1 - ss(-0.24, -0.16, p.y)) * 0.85));
  return out;
}
{
  const geo = polygonize(headSdf, [-0.48, -0.4, -0.45], [0.48, 0.44, 0.52], 0.019);
  paint(geo, headColor, 0.74);
  mesh(geo, skinMat, head);
  addFur(head, geo, 52000, headColor, (p, n, d) => {
    const x = Math.abs(p.x), e = eyeDist(p);
    if (e < 1.02) return 0;
    if (p.z > 0.3 && x < 0.046 && p.y > -0.1 && p.y < -0.035) return 0;
    d.set(p.x, p.y + 0.06, p.z - 0.44);
    const far = Math.hypot(p.x, p.y + 0.06, p.z - 0.42);
    let len = lerp(0.015, 0.06, ss(0.1, 0.42, far));
    if (x > 0.24 && p.y < 0.02) len += 0.02;
    return e < 1.5 ? len * 0.55 : len;
  }, 0.0062, 0.3);
}

/* 目：頭の曲面に沿わせ、虹彩・瞳孔・まぶたを計算で描く */
const eyeOpen = { value: 0.82 }, gaze = { value: new THREE.Vector2() };
const eyeMat = new THREE.MeshStandardMaterial({ roughness: 0.1 });
eyeMat.onBeforeCompile = (s) => {
  s.uniforms.uOpen = eyeOpen;
  s.uniforms.uGaze = gaze;
  s.vertexShader = 'attribute vec4 aEye; varying vec4 vEye;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = aEye;');
  s.fragmentShader = 'varying vec4 vEye; uniform float uOpen; uniform vec2 uGaze;\n' + NOISE + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 e = vEye.xy;
      vec2 g = e - vec2(uGaze.x * vEye.w, uGaze.y);
      float rad = length(g);
      float fibre = vnoise(vec2(atan(g.y, g.x) * 14.0, rad * 3.0));
      vec3 iris = mix(vec3(0.34, 0.42, 0.07), vec3(0.72, 0.43, 0.06), smoothstep(0.15, 0.75, rad));
      iris *= 0.72 + 0.5 * fibre;
      float pupil = 1.0 - smoothstep(0.88, 1.08, length(g / vec2(0.21, 0.56)));
      iris = mix(iris, vec3(0.006, 0.005, 0.004), pupil);
      iris = mix(iris, vec3(0.028, 0.012, 0.007), smoothstep(0.8, 0.93, vEye.z));
      float arch = pow(max(0.0, 1.0 - e.x * e.x), 0.7);
      float up = mix(-0.28, 0.86, uOpen) * arch;
      float low = mix(-0.30, -0.70, uOpen) * arch;
      float dUp = up - e.y, dLow = e.y - low;
      float inside = min(dUp, dLow);
      float lid = 1.0 - smoothstep(-0.02, 0.02, inside);
      float liner = 1.0 - smoothstep(0.035, 0.085, abs(inside));
      vec3 lidColor = vec3(0.70, 0.36, 0.13);
      diffuseColor.rgb = mix(iris * (0.55 + 0.45 * smoothstep(0.0, 0.3, dUp)), lidColor, lid);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.013, 0.008), liner);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.9, lid);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float spark = 1.0 - smoothstep(0.09, 0.14, length(e - vec2(-0.27 * vEye.w, 0.27)));
      spark += 0.4 * (1.0 - smoothstep(0.04, 0.08, length(e - vec2(0.25 * vEye.w, -0.25))));
      totalEmissiveRadiance += vec3(0.95, 0.97, 1.0) * spark * (1.0 - lid);`);
};
eyeMat.customProgramCacheKey = () => 'cat-eye';
for (const s of [-1, 1]) {
  const R = 16, S = 48, pos = [], eye = [], idx = [];
  for (let i = 0; i <= R; i++)
    for (let j = 0; j < S; j++) {
      const r = i / R, a = (j / S) * Math.PI * 2, sa = Math.sin(a);
      const x = EW * r * Math.cos(a);
      const y = (sa > 0 ? 0.07 : 0.057) * r * Math.sign(sa) * Math.pow(Math.abs(sa), 1.2);
      const px = s * (EX + x * Math.cos(TILT) - y * Math.sin(TILT));
      const py = EY + x * Math.sin(TILT) + y * Math.cos(TILT);
      pos.push(px, py, surfaceZ(px, py) - 0.003 + 0.03 * (1 - r * r));
      eye.push(x / EW, y / EW, r, s);
      if (i < R) {
        const A = i * S + j, B = i * S + ((j + 1) % S), C = A + S, D = B + S;
        if (s > 0) idx.push(A, C, D, A, D, B); else idx.push(A, D, C, A, B, D);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aEye', new THREE.Float32BufferAttribute(eye, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(g, eyeMat, head, false, false);
}

/* 鼻と口 */
{
  const sdf = blend([
    [sym(ell(0.023, 0.006, 0, 0.022, 0.018, 0.021))],
    [ell(0, 0.004, 0.006, 0.022, 0.018, 0.021), 0.015],
    [ell(0, -0.016, 0.003, 0.015, 0.018, 0.018), 0.022]
  ]);
  const geo = polygonize(sdf, [-0.06, -0.05, -0.04], [0.06, 0.04, 0.045], 0.004);
  const dark = new THREE.Color(0x4a1d18);
  paint(geo, (p, n, out) => {
    const d = Math.hypot((Math.abs(p.x) - 0.024) / 1.4, p.y + 0.004);
    return out.set(0xd9776b).lerp(dark, (1 - ss(0.004, 0.009, d)) * ss(0, 0.008, p.z));
  });
  mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), head, false)
    .position.set(0, -0.062, surfaceZ(0, -0.062));

  const lipMat = new THREE.MeshStandardMaterial({ color: 0x6b3426, roughness: 0.8 });
  for (const s of [-1, 1]) {
    const pts = [[0, -0.086], [0, -0.122], [0.02, -0.152], [0.055, -0.168], [0.1, -0.155]]
      .map(([x, y]) => V(s * x, y, surfaceZ(s * x, y) + 0.007));
    mesh(taperedTube(pts, 0.0048, 0.003, 24, 6), lipMat, head, false);
  }
}

/* ひげ */
const whiskers = [];
{
  const mat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.4, emissive: 0x55504a });
  for (const s of [-1, 1]) {
    const group = new THREE.Group();
    head.add(group);
    whiskers.push({ group, s });
    for (let i = 0; i < 7; i++) {
      const row = i % 3, x = s * (0.072 + 0.017 * (i % 4)), y = -0.096 - row * 0.018;
      const p = V(x, y, surfaceZ(x, y) - 0.004), a = 0.05 - row * 0.05 + rr(-0.012, 0.012), l = rr(0.36, 0.47);
      mesh(taperedTube([
        p,
        V(p.x + s * l * 0.45, p.y + a * 0.8 + 0.022, p.z + 0.035),
        V(p.x + s * l, p.y + a * 1.5 - 0.025, p.z - 0.07)
      ], 0.003, 0.0007, 20), mat, group, false, false);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.125 + i * 0.022), y = 0.122;
      const p = V(x, y, surfaceZ(x, y));
      mesh(taperedTube([
        p, V(p.x + s * 0.035, p.y + 0.09, p.z + 0.05), V(p.x + s * (0.09 + i * 0.025), p.y + 0.18, p.z + 0.03)
      ], 0.0024, 0.0006, 14), mat, head, false, false);
    }
  }
}

/* 耳 */
const ears = [];
{
  const Y0 = -0.12, H = 0.39, NU = 18, NV = 20;
  const earW = (y) => 0.152 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (y - Y0) / H), 1.8)), 0.9) + 0.004;
  const pos = [], idx = [];
  for (let side = 0; side < 2; side++)
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1, y = Y0 + (j / NV) * H, w = earW(y);
        const back = side ? 0.024 * (1 - u ** 6) * (1 - (j / NV) ** 6) : 0;
        pos.push(u * w, y, -0.62 * w * (1 - u * u) - back);
        if (i < NU && j < NV) {
          const a = side * (NU + 1) * (NV + 1) + j * (NU + 1) + i, b = a + 1, d = a + NU + 1, c = d + 1;
          if (side) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
        }
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const edgeOf = (p) => Math.abs(p.x) / earW(p.y);
  const skin = (p, n, out) => {
    if (n.z <= 0) return out.copy(ORANGE).lerp(STRIPE, ss(0.1, 0.26, p.y) * 0.55);
    return out.copy(PINK).multiplyScalar(lerp(0.72, 1, ss(-0.02, 0.2, p.y))).lerp(ORANGE, ss(0.78, 0.96, edgeOf(p)));
  };
  const hair = (p, n, out) => (n.z > 0 ? out.copy(edgeOf(p) > 0.88 ? ORANGE : CREAM) : skin(p, n, out));
  paint(geo, skin, 0.92);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.235, 0.22, -0.03);
    head.add(ear);
    ears.push({ ear, s });
    mesh(geo, mat, ear);
    addFur(ear, geo, 6500, hair, (p, n, d) => {
      if (n.z <= 0) { d.set(0, 1, 0); return 0.032; }
      const e = edgeOf(p);
      if (e > 0.88) { d.set(Math.sign(p.x) * 0.2, 1, 0); return 0.022; }
      if (e < 0.42 || p.y > 0.17 || rnd() > 0.42) return 0;
      d.set(-Math.sign(p.x) * 0.65, 1, 0.2);
      return 0.075;
    }, 0.0055, 0.3);
  }
}

/* ---------- 庭 ---------- */
const GROUND = -0.6;
{
  const ground = mesh(new THREE.PlaneGeometry(50, 32).rotateX(-Math.PI / 2), procedural({ roughness: 1 }, `
    float gn = fbm(vP.xz * 1.3);
    diffuseColor.rgb = mix(vec3(0.055, 0.12, 0.022), vec3(0.17, 0.27, 0.055), gn);
  `), scene, false);
  ground.position.set(0, GROUND, -16.5);

  const grass = new THREE.InstancedMesh(strandGeo, leafMat, 15000);
  const c = new THREE.Color(), p = V(0, 0, 0), d = V(0, 0, 0), n = V(0, 0.6, 0.8);
  for (let i = 0; i < grass.count; i++) {
    p.set(rr(-7, 7), GROUND, rr(-10.5, -3));
    d.set(rr(-0.4, 0.4), 1, rr(-0.4, 0.4));
    grass.setMatrixAt(i, bladeMatrix(p, d, n, rr(0.012, 0.024), rr(0.09, 0.2)));
    grass.setColorAt(i, c.setHSL(rr(0.22, 0.29), rr(0.45, 0.65), rr(0.27, 0.43)));
  }
  grass.frustumCulled = false;
  grass.receiveShadow = true;
  scene.add(grass);

  // [中心, 半径, 葉の数, 葉の大きさ, 色相, 明るさ]
  const bushes = [
    [[2.9, -0.15, -5.4], [1.1, 0.8, 0.85], 2400, 0.12, 0.27, 0.34],
    [[-3.7, -0.15, -7.4], [1.2, 0.85, 0.9], 2200, 0.13, 0.29, 0.31],
    [[0.9, -0.28, -7.6], [1.0, 0.66, 0.75], 2000, 0.12, 0.25, 0.37]
  ];
  for (let i = 0; i < 9; i++)
    bushes.push([[-7.2 + i * 1.8, rr(0.6, 0.95), -10.6 + rr(-0.4, 0.4)], [1.45, rr(1.7, 2.1), 1], 1500, 0.2, rr(0.27, 0.32), rr(0.25, 0.32)]);
  for (let i = 0; i < 6; i++)
    bushes.push([[-7 + i * 2.8, rr(3.4, 4.4), -13 + rr(-0.8, 0.8)], [1.9, 1.5, 1.4], 1500, 0.26, rr(0.22, 0.28), rr(0.36, 0.44)]);

  const total = bushes.reduce((s, b) => s + b[2], 0);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, total);
  const sphere = new THREE.SphereGeometry(1, 28, 20);
  let q = 0;
  for (const [ctr, rad, count, size, hue, light] of bushes) {
    const core = mesh(sphere, new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(hue, 0.5, light * 0.5), roughness: 1
    }));
    core.position.set(...ctr);
    core.scale.set(rad[0] * 0.95, rad[1] * 0.95, rad[2] * 0.95);
    for (let i = 0; i < count; i++) {
      do n.set(rr(-1, 1), rr(-0.7, 1), rr(-0.45, 1)); while (n.lengthSq() > 1 || n.lengthSq() < 0.05);
      n.normalize();
      const k = rr(0.93, 1.07);
      p.set(ctr[0] + n.x * rad[0] * k, ctr[1] + n.y * rad[1] * k, ctr[2] + n.z * rad[2] * k);
      d.set(rr(-1, 1), rr(-0.6, 1), rr(-1, 1)).addScaledVector(n, 0.4);
      n.x += rr(-0.35, 0.35);
      n.y += rr(0, 0.5);
      n.normalize();
      leaves.setMatrixAt(q, bladeMatrix(p, d, n, size * rr(0.5, 0.8), size * rr(0.8, 1.3)));
      leaves.setColorAt(q++, c.setHSL(hue + rr(-0.025, 0.025), rr(0.45, 0.65), light * rr(0.75, 1.3)));
    }
  }
  leaves.frustumCulled = false;
  leaves.receiveShadow = true;
  scene.add(leaves);

  const bark = new THREE.MeshStandardMaterial({ color: 0x66503a, roughness: 1 });
  for (const [x, z] of [[-4.2, -9.4], [3.5, -9.2]])
    mesh(taperedTube([V(x, GROUND, z), V(x + 0.15, 1, z), V(x - 0.1, 2.6, z - 0.6), V(x + 0.2, 4.4, z - 2.6)], 0.17, 0.08, 24, 9), bark);

  const stone = procedural({ roughness: 0.95 }, `
    float sn = fbm(vP.xz * 7.0 + vP.y * 5.0);
    diffuseColor.rgb = mix(vec3(0.20, 0.21, 0.18), vec3(0.46, 0.46, 0.40), sn);
  `);
  for (const [x, z, r] of [[0.5, -4.6, 0.42], [-0.35, -5.5, 0.38], [0.1, -6.4, 0.34], [-0.8, -7.2, 0.33]]) {
    const st = mesh(sphere, stone);
    st.position.set(x, GROUND + 0.04, z);
    st.scale.set(r * 1.2, 0.09, r * 0.85);
    st.rotation.y = rr(0, 3);
  }

  const lantern = new THREE.Group();
  lantern.position.set(-2.6, GROUND, -6.6);
  scene.add(lantern);
  const part = (top, bottom, h, y, sides) =>
    (mesh(new THREE.CylinderGeometry(top, bottom, h, sides), stone, lantern).position.y = y);
  part(0.3, 0.36, 0.16, 0.08, 6);
  part(0.13, 0.16, 0.7, 0.5, 20);
  part(0.32, 0.18, 0.14, 0.9, 6);
  part(0.2, 0.2, 0.28, 1.1, 6);
  part(0.09, 0.44, 0.24, 1.35, 6);
  part(0.02, 0.09, 0.17, 1.54, 14);
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x1d1c17, roughness: 1 });
  mesh(new THREE.BoxGeometry(0.15, 0.16, 0.02), windowMat, lantern, false).position.set(0, 1.1, 0.19);
}

/* ---------- アニメーション ---------- */
const pulse = (t, start, length) => {
  const u = (t - start) / length;
  return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI) ** 2;
};

function animate(ms) {
  const t = ms / 1000;
  time.value = t;

  // ゆっくりした呼吸
  const breath = Math.sin(t * 1.65);
  torso.scale.set(1 + breath * 0.009, 1 + breath * 0.012, 1 + breath * 0.003);
  head.position.y = HEAD.y + breath * 0.008;

  // うとうとしながら、ときどき庭の音を気にする
  const listen = pulse(t % 17, 9, 4.5);
  head.rotation.set(
    0.015 + Math.sin(t * 0.43) * 0.022 + pulse(t % 14, 4, 3.2) * 0.05,
    0.4 + Math.sin(t * 0.27) * 0.05 - listen * 0.2,
    Math.sin(t * 0.35) * 0.022 + listen * 0.045
  );
  gaze.value.set(Math.sin(t * 0.27) * 0.04 - listen * 0.1, Math.sin(t * 0.4) * 0.02);

  // 通常のまばたきと、くつろいだ長いまばたき
  const blink = Math.max(pulse(t % 5.3, 2, 0.24), pulse(t % 14, 4, 3.2) ** 0.5);
  eyeOpen.value = 0.82 * (1 - Math.min(1, blink * 1.05));

  for (const { ear, s } of ears) {
    const u = (t + (s > 0 ? 0 : 3.1)) % 7.4;
    const flick = pulse(u, 2, 0.2) + pulse(u, 2.25, 0.16) * 0.6;
    ear.rotation.set(-0.02 - flick * 0.12, s * (0.3 + flick * 0.35 + listen * 0.1), -s * (0.35 + flick * 0.13));
  }
  for (const { group, s } of whiskers)
    group.rotation.z = s * (Math.sin(t * 1.65 + 0.6) * 0.008 + pulse(t % 6.1, 3, 0.5) * Math.sin(t * 24) * 0.012);

  // しっぽの先だけを、ゆるく動かす
  const flick = pulse(t % 6.7, 3.5, 1.4);
  tail.rotation.set(-0.02 - flick * 0.2, 0.08 + Math.sin(t * 0.9) * 0.07 + flick * 0.12, 0);

  steam.rotation.y = Math.atan2(camera.position.x - CUP.x, camera.position.z - CUP.z);
  controls.update();
  renderer.render(scene, camera);
}

/* ---------- リサイズ ---------- */
function resize() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  // 縦長の画面でも、正方形のときと同じ横幅が収まるようにする
  const half = Math.tan(THREE.MathUtils.degToRad(17.5));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / Math.min(1, camera.aspect)));
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
}
window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(animate);
