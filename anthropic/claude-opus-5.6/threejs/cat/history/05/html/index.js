import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ===== 基本設定 ===== */
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8faaa5);
scene.fog = new THREE.Fog(0x8faaa5, 11, 23);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 60);
camera.position.set(1.3, 2.9, 9.2);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0.08, 1.5, 0.5);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.495;
controls.update();

/* ===== 数学ヘルパー ===== */
let seed = 20240222;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const k1 = Math.hypot(x / rx, y / ry, z / rz);
  return k1 < 1e-5 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
const cone = (x, y, z, a, b, ra, rb) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - lerp(ra, rb, t);
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);

function gradient(sdf, p, out) {
  const e = 0.004;
  return out.set(
    sdf(p.x + e, p.y, p.z) - sdf(p.x - e, p.y, p.z),
    sdf(p.x, p.y + e, p.z) - sdf(p.x, p.y - e, p.z),
    sdf(p.x, p.y, p.z + e) - sdf(p.x, p.y, p.z - e)
  ).normalize();
}

// 正面(+z)から見た (x, y) の表面位置
function hit(sdf, x, y) {
  let z = 1.4;
  for (let i = 0; i < 100; i++) {
    const d = sdf(x, y, z);
    if (d < 0.0005) break;
    z -= d * 0.8;
  }
  return V(x, y, z);
}

/* ===== 距離関数を滑らかなメッシュへ変換(Surface Nets) ===== */
function meshSDF(sdf, min, max, h) {
  const n = [0, 1, 2].map(a => Math.ceil((max[a] - min[a]) / h) + 1);
  const stride = [1, n[0], n[0] * n[1]];
  const total = n[0] * n[1] * n[2];
  const val = new Float32Array(total);
  const cell = new Int32Array(total).fill(-1);
  const pos = [], nor = [], idx = [];

  for (let k = 0, q = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++, q++)
        val[q] = sdf(min[0] + i * h, min[1] + j * h, min[2] + k * h);

  const p = V(0, 0, 0), g = V(0, 0, 0);
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const q = i + j * stride[1] + k * stride[2];
        let sx = 0, sy = 0, sz = 0, c = 0;
        for (let m = 0; m < 8; m++) {
          const va = val[q + (m & 1) + ((m >> 1) & 1) * stride[1] + (m >> 2) * stride[2]];
          for (let a = 0; a < 3; a++) {
            if (m & (1 << a)) continue;
            const m2 = m | (1 << a);
            const vb = val[q + (m2 & 1) + ((m2 >> 1) & 1) * stride[1] + (m2 >> 2) * stride[2]];
            if ((va < 0) === (vb < 0)) continue;
            const t = va / (va - vb);
            sx += (m & 1) + (a === 0 ? t : 0);
            sy += ((m >> 1) & 1) + (a === 1 ? t : 0);
            sz += (m >> 2) + (a === 2 ? t : 0);
            c++;
          }
        }
        if (!c) continue;
        p.set(min[0] + (i + sx / c) * h, min[1] + (j + sy / c) * h, min[2] + (k + sz / c) * h);
        gradient(sdf, p, g);
        p.addScaledVector(g, -clamp(sdf(p.x, p.y, p.z), -h * 0.5, h * 0.5));
        gradient(sdf, p, g);
        cell[q] = pos.length / 3;
        pos.push(p.x, p.y, p.z);
        nor.push(g.x, g.y, g.z);
      }

  const c = [0, 0, 0];
  for (c[2] = 0; c[2] < n[2]; c[2]++)
    for (c[1] = 0; c[1] < n[1]; c[1]++)
      for (c[0] = 0; c[0] < n[0]; c[0]++) {
        const q = c[0] + c[1] * stride[1] + c[2] * stride[2];
        for (let a = 0; a < 3; a++) {
          const u = (a + 1) % 3, v = (a + 2) % 3;
          if (c[a] >= n[a] - 1 || !c[u] || !c[v]) continue;
          const inside = val[q] < 0;
          if (inside === (val[q + stride[a]] < 0)) continue;
          const A = cell[q - stride[u] - stride[v]], B = cell[q - stride[v]];
          const C = cell[q], D = cell[q - stride[u]];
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

function gridGeometry(nu, nv, fn) {
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* ===== 毛並み:表面から実際の毛を1本ずつ生やす ===== */
const furMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.62, side: THREE.DoubleSide
});
// 毛の裏表に関係なく体表の法線で陰影を付ける
furMaterial.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `
    float faceDirection = 1.0;
    vec3 normal = normalize( vNormal );
    vec3 nonPerturbedNormal = normal;`);
};
furMaterial.customProgramCacheKey = () => 'cat-fur';
const skinMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.9, side: THREE.DoubleSide
});

function growFur(geo, { count, len, width = 0.0055, lift = 0.4, color, flow, length = () => 1 }) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  const triangles = I.count / 3, sum = new Float32Array(triangles);
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
  const p = V(0, 0, 0), n = V(0, 0, 0), f = V(0, 0, 0), s = V(0, 0, 0), m = V(0, 0, 0);
  const col = new THREE.Color();
  let area = 0;
  for (let t = 0; t < triangles; t++) {
    a.fromBufferAttribute(P, I.getX(t * 3));
    b.fromBufferAttribute(P, I.getX(t * 3 + 1)).sub(a);
    c.fromBufferAttribute(P, I.getX(t * 3 + 2)).sub(a);
    area += b.cross(c).length() * 0.5;
    sum[t] = area;
  }

  const pos = new Float32Array(count * 15), nor = new Float32Array(count * 15);
  const cols = new Float32Array(count * 15), idx = new Uint32Array(count * 9);
  let made = 0;
  for (let q = 0; q < count; q++) {
    const target = rnd() * area;
    let lo = 0, hi = triangles - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sum[mid] < target) lo = mid + 1; else hi = mid;
    }
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v, ia = I.getX(lo * 3), ib = I.getX(lo * 3 + 1), ic = I.getX(lo * 3 + 2);
    p.set(0, 0, 0)
      .addScaledVector(a.fromBufferAttribute(P, ia), w)
      .addScaledVector(b.fromBufferAttribute(P, ib), u)
      .addScaledVector(c.fromBufferAttribute(P, ic), v);
    n.set(0, 0, 0)
      .addScaledVector(a.fromBufferAttribute(N, ia), w)
      .addScaledVector(b.fromBufferAttribute(N, ib), u)
      .addScaledVector(c.fromBufferAttribute(N, ic), v).normalize();

    const factor = length(p, n);
    if (factor <= 0) continue;
    flow(p, n, f);
    f.normalize();
    f.x += rr(-0.28, 0.28); f.y += rr(-0.28, 0.28); f.z += rr(-0.28, 0.28);
    f.addScaledVector(n, -f.dot(n)).normalize();
    s.crossVectors(n, f).addScaledVector(n, rr(-0.7, 0.7)).normalize();

    const L = len * factor * rr(0.65, 1.3), W = width * rr(0.7, 1.3), up = lift * rr(0.6, 1.4);
    color(p, n, col);
    const shade = rr(0.82, 1.12), o = made * 15, base = made * 5;
    for (let k = 0; k < 5; k++) {
      const level = k < 2 ? 0 : k < 4 ? 1 : 2;
      const side = k === 4 ? 0 : k % 2 ? 1 : -1;
      m.copy(p)
        .addScaledVector(f, L * [0, 0.45, 0.95][level])
        .addScaledVector(n, level ? L * up * [0, 0.75, 1][level] : -0.008)
        .addScaledVector(s, side * W * (level ? 0.75 : 1));
      m.toArray(pos, o + k * 3);
      const tint = shade * [0.68, 0.95, 1.1][level];
      cols[o + k * 3] = col.r * tint;
      cols[o + k * 3 + 1] = col.g * tint;
      cols[o + k * 3 + 2] = col.b * tint;
    }
    m.copy(n).addScaledVector(s, rr(-0.3, 0.3)).addScaledVector(f, 0.12).normalize();
    for (let k = 0; k < 5; k++) m.toArray(nor, o + k * 3);
    idx.set([base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4], made * 9);
    made++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, made * 15), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, made * 15), 3));
  g.setAttribute('color', new THREE.BufferAttribute(cols.slice(0, made * 15), 3));
  g.setIndex(new THREE.BufferAttribute(idx.slice(0, made * 9), 1));
  const mesh = new THREE.Mesh(g, furMaterial);
  mesh.receiveShadow = true;
  return mesh;
}

function addFurry(parent, geo, options) {
  const P = geo.attributes.position, N = geo.attributes.normal;
  const colors = new Float32Array(P.count * 3);
  const p = V(0, 0, 0), n = V(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    (options.skin || options.color)(p, n, c);
    c.multiplyScalar(0.8).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, skinMaterial);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh, growFur(geo, options));
}

/* ===== コードで模様を描くマテリアル ===== */
const NOISE = `
varying vec3 vP;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1,0)), f.x), mix(hh(i + vec2(0,1)), hh(i + vec2(1,1)), f.x), f.y);
}
`;
function paint(material, body, uniforms = {}, declarations = '') {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = NOISE + declarations + s.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ ${body} }`);
  };
  material.customProgramCacheKey = () => body;
  return material;
}

/* ===== 照明 ===== */
scene.add(new THREE.HemisphereLight(0xe8f3ff, 0x8a6545, 0.7));
const key = new THREE.DirectionalLight(0xffecd2, 3.1);
key.position.set(-4, 7.5, 6);
key.target.position.set(0, 1, 0.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.shadow.radius = 5;
const rim = new THREE.DirectionalLight(0xbfdcff, 2.8);
rim.position.set(4.5, 5, -5);
scene.add(key, key.target, rim);

/* ===== 床と接地影 ===== */
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(30, 64),
  paint(new THREE.MeshStandardMaterial({ color: 0xb98a62, roughness: 0.6 }), `
    float plank = floor(vP.y / 0.85);
    float shift = hh(vec2(plank, 3.0)) * 5.0;
    float board = floor((vP.x + shift) / 4.5);
    float tone = hh(vec2(plank, board));
    float grain = nz(vec2(vP.x * 1.6 + shift, vP.y * 36.0)) * 0.6
                + nz(vec2(vP.x * 5.0, vP.y * 90.0)) * 0.4;
    float fy = fract(vP.y / 0.85), fx = fract((vP.x + shift) / 4.5);
    float gap = smoothstep(0.0, 0.014, min(fy, 1.0 - fy)) * smoothstep(0.0, 0.003, min(fx, 1.0 - fx));
    diffuseColor.rgb *= (0.78 + tone * 0.24) * (0.8 + grain * 0.35) * mix(0.42, 1.0, gap);
  `)
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

function contactShadow(x, z, halfX, halfZ, round, spread, strength, y) {
  const w = halfX + spread, d = halfZ + spread;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 2, d * 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        size: { value: new THREE.Vector2(halfX - round, halfZ - round) },
        info: { value: new THREE.Vector3(round, spread, strength) }
      },
      vertexShader: `varying vec2 q;
        void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 q; uniform vec2 size; uniform vec3 info;
        void main(){
          float d = length(max(abs(q) - size, 0.0)) - info.x;
          float a = 1.0 - clamp(d / info.y, 0.0, 1.0);
          gl_FragColor = vec4(0.045, 0.022, 0.012, a * a * a * info.z);
        }`
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  scene.add(mesh);
}
contactShadow(0, 0, 1.45, 1.2, 0.05, 0.6, 0.7, 0.005);

/* ===== 段ボール箱 ===== */
const BW = 2.9, BD = 2.4, BH = 1.6, BT = 0.05;
const cardboard = paint(new THREE.MeshStandardMaterial({ color: 0xc99a62, roughness: 0.93 }), `
  float fiber = nz(vP.xy * vec2(24.0, 95.0)) * 0.5 + nz(vP.xy * 7.0) * 0.5;
  diffuseColor.rgb *= 0.86 + fiber * 0.23;
  diffuseColor.rgb *= 0.985 + 0.025 * sin(vP.x * 62.0);
  if (abs(vP.z) < 0.019) {
    float wave = sin((vP.x + vP.y) * 85.0) * 0.014;
    float line = 1.0 - smoothstep(0.002, 0.007, abs(vP.z - wave));
    diffuseColor.rgb *= mix(0.32, 1.12, line);
  }
`);
function panel(w, h, parent, hinged = false) {
  const geo = new THREE.BoxGeometry(w, h, BT);
  if (hinged) geo.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(geo, cardboard);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const box = new THREE.Group();
scene.add(box);
panel(BW, BH, box).position.set(0, BH / 2, BD / 2 - BT / 2);
panel(BW, BH, box).position.set(0, BH / 2, -BD / 2 + BT / 2);
for (const s of [-1, 1]) {
  const wall = panel(BD - BT * 2, BH, box);
  wall.position.set(s * (BW / 2 - BT / 2), BH / 2, 0);
  wall.rotation.y = Math.PI / 2;
  const hinge = new THREE.Group();
  hinge.position.set(s * BW / 2, BH, 0);
  hinge.rotation.y = s * Math.PI / 2;
  box.add(hinge);
  panel(BD - 0.06, 0.6, hinge, true).rotation.x = s > 0 ? 2.4 : 2.25;
}
const bottom = panel(BW - 0.1, BD - 0.1, box);
bottom.rotation.x = -Math.PI / 2;
bottom.position.y = 0.035;
const frontFlap = panel(BW - 0.04, 0.55, box, true);
frontFlap.position.set(0, BH - 0.005, BD / 2 + 0.028);
frontFlap.rotation.x = Math.PI - 0.05;
const backFlap = panel(BW - 0.04, 0.72, box, true);
backFlap.position.set(0, BH, -BD / 2 + 0.02);
backFlap.rotation.x = -0.38;

// 天地マークの印刷
const ink = new THREE.MeshStandardMaterial({ color: 0x67452b, roughness: 1 });
for (const x of [-1.12, -0.86]) {
  const arrow = new THREE.Shape();
  arrow.moveTo(-0.035, 0); arrow.lineTo(0.035, 0); arrow.lineTo(0.035, 0.2);
  arrow.lineTo(0.095, 0.2); arrow.lineTo(0, 0.34); arrow.lineTo(-0.095, 0.2);
  arrow.lineTo(-0.035, 0.2); arrow.closePath();
  const mark = new THREE.Mesh(new THREE.ShapeGeometry(arrow), ink);
  mark.position.set(x, 0.36, BD / 2 + 0.003);
  mark.receiveShadow = true;
  box.add(mark);
}
const underline = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.035), ink);
underline.position.set(-0.99, 0.3, BD / 2 + 0.003);
underline.receiveShadow = true;
box.add(underline);

/* ===== 猫:共通の毛色 ===== */
const BLACK = new THREE.Color(0x1b1917), WHITE = new THREE.Color(0xf5eee3);
const wobble = p => Math.sin(p.x * 31 + p.y * 17) * 0.5 + Math.sin(p.y * 43 - p.z * 23) * 0.5;
const coat = (white, out) => out.copy(white ? WHITE : BLACK);
const cat = new THREE.Group();
scene.add(cat);

/* ===== 胴体 ===== */
const torso = new THREE.Group();
cat.add(torso);
const torsoSDF = (x, y, z) => {
  let d = ell(x, y, z, 0, 1.3, 0.3, 0.74, 0.75, 0.6);
  d = smin(d, ell(x, y, z, 0, 1.1, -0.35, 0.84, 0.78, 0.76), 0.3);
  return smin(d, ell(x, y, z, 0, 1.9, 0.4, 0.55, 0.5, 0.46), 0.3);
};
addFurry(torso, meshSDF(torsoSDF, [-1.05, 0.15, -1.3], [1.05, 2.6, 1.1], 0.06), {
  count: 26000, len: 0.17, lift: 0.4,
  color: (p, n, c) => coat(p.z > 0.4 && Math.abs(p.x) < 0.44 + wobble(p) * 0.03, c),
  flow: (p, n, f) => f.set(p.x * 0.3, -1, p.z > 0.2 ? 0 : -0.5),
  length: p => (p.y > 1.05 ? 1 : 0)
});

/* ===== 尻尾 ===== */
const tail = new THREE.Group();
tail.position.set(0.72, 0.9, -0.72);
cat.add(tail);
const tailCurve = new THREE.CatmullRomCurve3([
  V(0, 0, 0), V(0.27, 0.6, -0.08), V(0.4, 1.2, -0.05), V(0.36, 1.68, 0), V(0.5, 2.02, 0.04)
]);
const tailPoints = tailCurve.getPoints(16).map(p => p.toArray());
const tailSDF = (x, y, z) => {
  let d = 9;
  for (let i = 0; i < 16; i++)
    d = Math.min(d, cone(x, y, z, tailPoints[i], tailPoints[i + 1], 0.125 - i * 0.0018, 0.1232 - i * 0.0018));
  return d;
};
addFurry(tail, meshSDF(tailSDF, [-0.25, -0.25, -0.35], [0.75, 2.25, 0.3], 0.04), {
  count: 11000, len: 0.15, lift: 0.5,
  color: (p, n, c) => coat(false, c),
  flow: (p, n, f) => f.set(0.2, 1, 0),
  length: p => (p.y > 0.4 ? 1 : 0)
});

/* ===== 前足 ===== */
const limbSDF = (x, y, z) => {
  let d = cone(x, y, z, [0, -0.45, -0.65], [0, 0.06, 0], 0.24, 0.195);
  d = smin(d, cone(x, y, z, [0, 0.06, 0], [0, -0.06, 0.2], 0.195, 0.205), 0.1);
  d = smin(d, ell(x, y, z, 0, -0.15, 0.27, 0.25, 0.22, 0.2), 0.1);
  const a = Math.abs(x);
  let toes = ell(a, y, z, 0.056, -0.3, 0.35, 0.071, 0.115, 0.115);
  toes = Math.min(toes, ell(a, y, z, 0.168, -0.265, 0.325, 0.068, 0.11, 0.11));
  return smin(d, toes, 0.045);
};
const limbGeometry = meshSDF(limbSDF, [-0.36, -0.82, -1.0], [0.36, 0.38, 0.58], 0.028);
const limbs = [-1, 1].map(s => {
  const limb = new THREE.Group();
  limb.position.set(s * 0.6, 1.76, 1.24);
  limb.rotation.y = s * 0.06;
  addFurry(limb, limbGeometry.clone(), {
    count: 13000, len: 0.07, width: 0.0045, lift: 0.3,
    color: (p, n, c) => {
      coat(p.z > -0.14 + wobble(p) * 0.03, c);
      // 指の間の溝に落ちる柔らかな影
      if (p.y < -0.2 && p.z > 0.2) {
        const a = Math.abs(p.x), groove = Math.min(a, Math.abs(a - 0.112));
        c.multiplyScalar(lerp(0.42, 1, smoothstep(groove, 0.004, 0.026)));
      }
    },
    flow: (p, n, f) => (p.z < 0 ? f.set(0, 0.6, 0.8) : f.set(0, -0.9, 0.45)),
    length: p => (p.y < -0.18 && p.z > 0.15 ? 0.55 : 1)
  });
  cat.add(limb);
  return limb;
});

/* ===== 頭 ===== */
const head = new THREE.Group();
head.position.set(0, 2.38, 0.74);
cat.add(head);
const headBase = (x, y, z) => {
  const a = Math.abs(x);
  let d = ell(x, y, z, 0, 0.08, -0.05, 0.86, 0.76, 0.78);
  d = smin(d, ell(a, y, z, 0.42, -0.22, 0.14, 0.46, 0.4, 0.46), 0.22);
  d = smin(d, ell(x, y, z, 0, -0.08, 0.5, 0.22, 0.24, 0.36), 0.18);
  d = smin(d, ell(a, y, z, 0.15, -0.27, 0.72, 0.2, 0.16, 0.2), 0.1);
  return smin(d, ell(x, y, z, 0, -0.42, 0.62, 0.17, 0.12, 0.18), 0.08);
};

// 頭蓋の面に沿わせた目の座標系
function eyeMatrix(side) {
  const p = hit(headBase, side * 0.365, 0.07);
  const z = gradient(headBase, p, V(0, 0, 0)).lerp(V(0, 0, 1), 0.3).normalize();
  const x = V(0, 1, 0).cross(z).normalize();
  const y = z.clone().cross(x);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p)
    .multiply(new THREE.Matrix4().makeRotationZ(side * 0.17));
}
const eyeInverse = eyeMatrix(1).invert();
const ev = V(0, 0, 0);
const headSDF = (x, y, z) => {
  const d = headBase(x, y, z);
  if (z < 0.2) return d;
  ev.set(Math.abs(x), y, z).applyMatrix4(eyeInverse);
  return smax(d, -ell(ev.x, ev.y, ev.z, 0, 0.01, 0, 0.235, 0.185, 0.07), 0.05);
};

const mouthXY = [[0, -0.21], [0, -0.31], [0.055, -0.365], [0.135, -0.385], [0.215, -0.35]];
const mouthSamples = new THREE.CatmullRomCurve3(mouthXY.map(([x, y]) => V(x, y, 0))).getPoints(24);
const nosePosition = hit(headSDF, 0, -0.14);

// 額から口元へ八の字に広がる白い模様
const blaze = [[0.52, 0], [0.12, 0.095], [-0.1, 0.2], [-0.24, 0.48], [-0.42, 0.84], [-0.7, 1]];
function isWhiteFace(p) {
  const y = p.y + wobble(p) * 0.018;
  let w = y >= blaze[0][0] ? 0 : 1;
  for (let i = 0; i < blaze.length - 1; i++) {
    const [y0, w0] = blaze[i], [y1, w1] = blaze[i + 1];
    if (y < y0 && y >= y1) w = lerp(w0, w1, (y0 - y) / (y0 - y1));
  }
  if (p.z < 0) w += p.z * 1.5;
  return Math.abs(p.x) < w;
}
addFurry(head, meshSDF(headSDF, [-1.05, -0.85, -1], [1.05, 1.02, 1.12], 0.036), {
  count: 52000, len: 0.145, width: 0.005, lift: 0.36,
  color: (p, n, c) => coat(isWhiteFace(p), c),
  flow: (p, n, f) => f.set(p.x, p.y + 0.14, p.z - 1),
  length: p => {
    let k = lerp(1, 0.32, smoothstep(p.z, 0.3, 0.82));
    if (Math.abs(p.x) > 0.52 && p.y < 0.05) k *= 1.4;
    if (p.z > 0.2) {
      ev.set(Math.abs(p.x), p.y, p.z).applyMatrix4(eyeInverse);
      const e = Math.hypot(ev.x / 0.235, (ev.y - 0.01) / 0.19);
      if (e < 1.04) return 0;
      k *= lerp(0.3, 1, smoothstep(e, 1.04, 1.8));
    }
    if (p.z > 0.6) {
      if (Math.hypot(p.x / 0.095, (p.y - nosePosition.y) / 0.07) < 1) return 0;
      let d = 1;
      for (const q of mouthSamples) d = Math.min(d, Math.hypot(Math.abs(p.x) - q.x, p.y - q.y));
      if (d < 0.013) return 0;
      k *= lerp(0.4, 1, smoothstep(d, 0.013, 0.1));
    }
    return k;
  }
});

/* ===== 目 ===== */
const eyeUniforms = { uGaze: { value: new THREE.Vector2() }, uPupil: { value: 0.075 } };
const eyeMaterial = paint(new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04
}), `
  vec2 e = vP.xy - uGaze;
  float r = length(e), a = atan(e.y, e.x);
  float streak = 0.5 + 0.5 * sin(a * 46.0 + sin(a * 17.0) * 2.0 + r * 30.0);
  vec3 iris = mix(vec3(0.78, 0.52, 0.07), vec3(0.24, 0.43, 0.10), smoothstep(0.06, 0.18, r));
  iris *= 0.82 + 0.3 * streak;
  iris *= 1.0 - 0.75 * smoothstep(0.17, 0.225, r);
  float pupil = length(e / vec2(uPupil, 0.135));
  iris = mix(vec3(0.003), iris, smoothstep(0.94, 1.06, pupil));
  iris *= 1.0 - 0.6 * smoothstep(0.06, 0.19, vP.y);
  diffuseColor.rgb = iris;
  totalEmissiveRadiance += iris * 0.28;
  float glint = 1.0 - smoothstep(0.026, 0.034, length(vP.xy - vec2(-0.062, 0.075)));
  glint += 0.4 * (1.0 - smoothstep(0.011, 0.018, length(vP.xy - vec2(0.062, -0.065))));
  totalEmissiveRadiance += vec3(glint * 1.7);
`, eyeUniforms, 'uniform vec2 uGaze; uniform float uPupil;\n');

function eyePoint(x, v, offset = 0) {
  const s = Math.max(0, 1 - x * x), w = Math.pow(s, 0.6), k = 2 * v - 1;
  const dome = Math.pow(Math.max(0, s * (1 - k * k)), 0.8);
  return [x * 0.23, lerp(-0.165, 0.188, v) * w, -0.035 + 0.1 * dome + offset];
}
const linerMaterial = new THREE.MeshStandardMaterial({ color: 0x090808, roughness: 0.45 });
const lidMaterial = new THREE.MeshStandardMaterial({ color: 0x171513, roughness: 0.9, side: THREE.DoubleSide });
const LU = 28, LV = 10;
const lids = [];
for (const side of [-1, 1]) {
  const eye = new THREE.Group();
  eyeMatrix(side).decompose(eye.position, eye.quaternion, eye.scale);
  head.add(eye);
  eye.add(new THREE.Mesh(
    gridGeometry(56, 40, (u, v) => eyePoint(-Math.cos(u * Math.PI), v)), eyeMaterial));
  const outline = [];
  for (let i = 0; i < 56; i++) {
    const a = i / 56 * Math.PI * 2;
    outline.push(V(...eyePoint(Math.cos(a), Math.sin(a) > 0 ? 1 : 0, 0.004)));
  }
  eye.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline, true), 112, 0.016, 8, true), linerMaterial));
  const lid = new THREE.Mesh(
    gridGeometry(LU, LV, (u, v) => eyePoint(-Math.cos(u * Math.PI), 1 - (1 - v) * 0.1, 0.012)), lidMaterial);
  lid.frustumCulled = false;
  eye.add(lid);
  lids.push(lid);
}
let lidNow = -1;
function setLids(close) {
  if (Math.abs(close - lidNow) < 0.001) return;
  lidNow = close;
  for (const lid of lids) {
    const P = lid.geometry.attributes.position;
    for (let j = 0, i = 0; j <= LV; j++)
      for (let u = 0; u <= LU; u++, i++)
        P.setXYZ(i, ...eyePoint(-Math.cos(u / LU * Math.PI), 1 - (1 - j / LV) * close, 0.012));
    P.needsUpdate = true;
    lid.geometry.computeVertexNormals();
  }
}

/* ===== 鼻・口・ひげ ===== */
const noseSDF = (x, y, z) => {
  let d = smin(
    ell(x, y, z, 0, 0.022, 0, 0.092, 0.038, 0.058),
    ell(x, y, z, 0, -0.026, 0.004, 0.046, 0.044, 0.052), 0.05);
  return smax(d, -ell(Math.abs(x), y, z, 0.05, -0.004, 0.052, 0.021, 0.013, 0.03), 0.012);
};
const noseGeometry = meshSDF(noseSDF, [-0.13, -0.1, -0.09], [0.13, 0.1, 0.1], 0.008);
{
  const P = noseGeometry.attributes.position, colors = [];
  const pink = new THREE.Color(0xd98583), dark = new THREE.Color(0x4a2023), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const d = Math.hypot((Math.abs(P.getX(i)) - 0.05) / 0.024, (P.getY(i) + 0.004) / 0.016);
    c.lerpColors(dark, pink, smoothstep(d, 0.65, 1.15));
    colors.push(c.r, c.g, c.b);
  }
  noseGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
}
const nose = new THREE.Mesh(noseGeometry, new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35
}));
nose.position.copy(nosePosition);
nose.position.z += 0.008;
nose.rotation.x = -0.12;
nose.castShadow = true;
head.add(nose);

const mouthMaterial = new THREE.MeshStandardMaterial({ color: 0x573432, roughness: 0.8 });
for (const s of [-1, 1]) {
  const pts = mouthSamples.map(q => {
    const p = hit(headSDF, q.x * s, q.y);
    p.z += 0.005;
    return p;
  });
  head.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0085, 6), mouthMaterial));
}

const whiskerMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.18
});
function whisker(parent, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points), seg = 24, radial = 5;
  const geo = new THREE.TubeGeometry(curve, seg, radius, radial);
  const P = geo.attributes.position, p = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const center = curve.getPointAt(i / seg), scale = 1 - 0.88 * i / seg;
    for (let j = 0; j <= radial; j++) {
      const q = i * (radial + 1) + j;
      p.fromBufferAttribute(P, q).sub(center).multiplyScalar(scale).add(center);
      P.setXYZ(q, p.x, p.y, p.z);
    }
  }
  parent.add(new THREE.Mesh(geo, whiskerMaterial));
}
const whiskers = [-1, 1].map(s => {
  const group = new THREE.Group();
  const root = hit(headSDF, s * 0.22, -0.26);
  group.position.copy(root);
  head.add(group);
  for (let i = 0; i < 7; i++) {
    const row = i % 2, k = i / 6;
    const start = hit(headSDF, s * (0.18 + row * 0.075), -0.2 - k * 0.12).sub(root);
    const L = rr(0.88, 1.12), rise = lerp(0.26, -0.2, k) + rr(-0.03, 0.03);
    whisker(group, [
      start,
      start.clone().add(V(s * L * 0.35, rise * 0.5 + 0.03, 0.13)),
      start.clone().add(V(s * L * 0.72, rise * 0.9 + 0.01, 0.1)),
      start.clone().add(V(s * L, rise - 0.08, -0.04))
    ], 0.0065);
  }
  for (let i = 0; i < 3; i++) {
    const p = hit(headSDF, s * (0.29 + i * 0.05), 0.33 + i * 0.012);
    whisker(head, [
      p, p.clone().add(V(s * (0.05 + i * 0.05), 0.2, 0.13)),
      p.clone().add(V(s * (0.17 + i * 0.09), 0.42 - i * 0.04, 0.12))
    ], 0.0045);
  }
  return group;
});

/* ===== 耳 ===== */
const earWidth = v => 0.37 * Math.pow(Math.max(0, 1 - v), 0.72);
const earSheet = (u, v, depth) => [
  u * earWidth(v), -0.22 + 0.92 * v,
  -(1 - u * u) * depth * Math.pow(Math.max(0, 1 - v), 0.7)
];
const earU = p => Math.abs(p.x) / Math.max(0.001, earWidth((p.y + 0.22) / 0.92));
const PINK = new THREE.Color(0xc98279), CREAM = new THREE.Color(0xd9cbbb);
const ears = [-1, 1].map(s => {
  const ear = new THREE.Group();
  ear.position.set(s * 0.52, 0.58, -0.04);
  addFurry(ear, gridGeometry(24, 24, (u, v) => earSheet(1 - 2 * u, v, 0.25)), {
    count: 6500, len: 0.085, width: 0.0045, lift: 0.3,
    color: (p, n, c) => coat(false, c),
    flow: (p, n, f) => f.set(p.x * 0.6, 1, 0)
  });
  addFurry(ear, gridGeometry(32, 24, (u, v) => earSheet(2 * u - 1, v, 0.14)), {
    count: 5200, len: 0.075, width: 0.004, lift: 0.4,
    skin: (p, n, c) => c.copy(earU(p) > 0.76 ? BLACK : PINK),
    color: (p, n, c) => c.copy(earU(p) > 0.74 ? BLACK : CREAM),
    flow: (p, n, f) => (earU(p) > 0.74 ? f.set(p.x * 0.8, 1, 0) : f.set(s * 0.55, 1, 0.1)),
    length: p => {
      if (earU(p) > 0.74) return 0.8;
      const inner = p.x * s < 0.02;
      return p.y < 0.36 && rnd() < (inner ? 0.42 : 0.12) ? 2.5 : 0;
    }
  });
  head.add(ear);
  return ear;
});

/* ===== 赤い毛糸玉 ===== */
const yarnData = { pos: [], col: [], idx: [] };
function yarnStrand(pointAt, normalAt, segments, radius, twists) {
  const { pos, col, idx } = yarnData;
  const start = pos.length / 3, radial = 8;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, p = pointAt(t);
    const T = pointAt(t + 0.002).sub(pointAt(t - 0.002)).normalize();
    const B = T.clone().cross(normalAt(p)).normalize(), N = B.clone().cross(T);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2;
      const ply = Math.cos(2 * a - t * twists * Math.PI * 4);
      const r = radius * (1 + ply * 0.17), q = p.clone()
        .addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
      pos.push(q.x, q.y, q.z);
      const shade = 0.78 + ply * 0.24;
      col.push(shade, shade, shade);
      if (i < segments && j < radial) {
        const k = start + i * (radial + 1) + j, m = k + radial + 1;
        idx.push(k, k + 1, m + 1, k, m + 1, m);
      }
    }
  }
}
function finishYarn() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(yarnData.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(yarnData.col, 3));
  geo.setIndex(yarnData.idx);
  geo.computeVertexNormals();
  yarnData.pos = []; yarnData.col = []; yarnData.idx = [];
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xd3202b, vertexColors: true, roughness: 0.82
  }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const yarn = new THREE.Group();
yarn.position.set(1.02, 0.51, 1.95);
scene.add(yarn);
const core = new THREE.Mesh(
  new THREE.SphereGeometry(0.445, 40, 28), new THREE.MeshStandardMaterial({ color: 0x8b1019, roughness: 1 }));
core.castShadow = true;
yarn.add(core);
for (let b = 0; b < 12; b++) {
  const y = 1 - (b + 0.5) / 12, a = b * 2.39996, q = Math.sqrt(1 - y * y);
  const axis = V(Math.cos(a) * q, y, Math.sin(a) * q);
  const X = V(0.31, 0.72, -0.62).cross(axis).normalize(), Y = axis.clone().cross(X);
  const R = 0.449 + b * 0.003;
  for (let k = -3; k <= 3; k++) {
    const d = k * 0.055 + rr(-0.005, 0.005), radius = Math.sqrt(R * R - d * d);
    yarnStrand(t => axis.clone().multiplyScalar(d)
      .addScaledVector(X, Math.cos(t * Math.PI * 2) * radius)
      .addScaledVector(Y, Math.sin(t * Math.PI * 2) * radius),
    p => p.clone().normalize(), 200, 0.027, 20);
  }
}
yarn.add(finishYarn());
yarn.add(growFur(new THREE.SphereGeometry(0.495, 40, 28), {
  count: 2600, len: 0.055, width: 0.0018, lift: 0.7,
  color: (p, n, c) => c.set(0xd93a40),
  flow: (p, n, f) => f.set(rr(-1, 1), rr(-1, 1), rr(-1, 1))
}));
const trail = new THREE.CatmullRomCurve3([
  V(1.0, 0.032, 1.95), V(0.62, 0.032, 2.3), V(0.15, 0.032, 2.2), V(-0.2, 0.032, 1.85),
  V(-0.6, 0.032, 1.9), V(-0.82, 0.032, 2.15), V(-1.2, 0.032, 2.08)
]);
yarnStrand(t => trail.getPoint(clamp(t, 0, 1)), () => V(0, 1, 0), 260, 0.026, 24);
scene.add(finishYarn());
contactShadow(1.02, 1.95, 0.2, 0.2, 0.2, 0.42, 0.8, 0.008);

/* ===== リサイズ ===== */
function resize() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  // 縦長画面でも猫と箱の横幅が収まるよう画角を広げる
  const half = Math.tan(THREE.MathUtils.degToRad(16));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / Math.min(1, camera.aspect)));
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

/* ===== アニメーション ===== */
const pulse = (t, start, end, fade) =>
  smoothstep(t, start, start + fade) * (1 - smoothstep(t, end - fade, end));
let startTime = null;

renderer.setAnimationLoop(now => {
  if (startTime === null) startTime = now;
  const t = (now - startTime) / 1000;
  const breath = Math.sin(t * 1.9);

  // 正面を見る → 毛糸玉が気になる → 首をかしげる
  const cycle = t % 13;
  const look = pulse(cycle, 3.6, 7.4, 0.9);
  const tilt = pulse(cycle, 8.6, 11.6, 0.8);
  head.position.y = 2.38 + breath * 0.012 - look * 0.02;
  head.rotation.set(
    0.015 + look * 0.13 + breath * 0.006,
    0.09 + look * 0.27 + Math.sin(t * 0.55) * 0.035,
    -0.02 - tilt * 0.17 + Math.sin(t * 0.7) * 0.012
  );
  eyeUniforms.uGaze.value.set(
    0.006 + look * 0.024 + Math.sin(t * 0.8) * 0.003, 0.008 - look * 0.026);
  eyeUniforms.uPupil.value = 0.074 + look * 0.022 + Math.sin(t * 0.6) * 0.003;

  // 普段のまばたきと、ときどきのゆっくりしたまばたき
  const quick = pulse(t % 4.7, 2.6, 2.84, 0.1);
  const slow = pulse(t % 13, 11.7, 12.7, 0.38);
  setLids(lerp(0.1, 1, Math.max(quick, slow)));

  ears.forEach((ear, i) => {
    const s = i ? 1 : -1;
    const phase = (t + i * 2.3) % 5.9;
    const twitch = pulse(phase, 3.9, 4.4, 0.12) * Math.sin(phase * 34) * 0.1;
    ear.rotation.set(0.05 + look * 0.05, s * 0.3 + twitch, -s * (0.34 - look * 0.05) + twitch * 0.5);
  });
  whiskers.forEach((w, i) => {
    const s = i ? 1 : -1;
    w.rotation.y = -s * look * 0.12 + Math.sin(t * 2.3 + i) * 0.012;
    w.rotation.z = s * Math.sin(t * 1.7) * 0.014;
  });

  // 箱の縁で前足を交互にふみふみ
  limbs.forEach((limb, i) => {
    const knead = Math.max(0, Math.sin(t * 2.5 + i * Math.PI)) * (1 - look * 0.75);
    limb.position.y = 1.76 + knead * 0.045;
    limb.rotation.x = -knead * 0.1;
  });

  torso.scale.set(1 + breath * 0.008, 1 + breath * 0.004, 1 + breath * 0.01);
  tail.rotation.z = Math.sin(t * 1.15) * 0.055 - look * Math.sin(t * 4) * 0.018;
  tail.rotation.x = Math.sin(t * 0.85 + 1) * 0.035;
  yarn.rotation.z = Math.sin(t * 0.9) * 0.025;

  controls.update();
  renderer.render(scene, camera);
});
