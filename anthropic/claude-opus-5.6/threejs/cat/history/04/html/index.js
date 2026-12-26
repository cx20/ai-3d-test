import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/* 基本設定                                                             */
/* ------------------------------------------------------------------ */
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color().setRGB(0.05, 0.095, 0.22), 7, 38);

const BASE_FOV = 32;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 200);
camera.position.set(0.5, 1.25, 4.7);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.05, 0.92, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 2;
controls.maxDistance = 9;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.68;
controls.update();

let seed = 20241;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const { lerp, smoothstep } = THREE.MathUtils;
const mod = (a, n) => ((a % n) + n) % n;

const NOISE = /* glsl */ `
float hash31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise3(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(
    mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ return noise3(p)*.55+noise3(p*2.03+7.1)*.29+noise3(p*4.1+3.7)*.16; }
`;

/* ------------------------------------------------------------------ */
/* 照明                                                                 */
/* ------------------------------------------------------------------ */
const MOON_POS = new THREE.Vector3(-5.5, 6.0, -42.3);
const MOON_LIGHT_DIR = new THREE.Vector3(-2.6, 4.6, -3.8).normalize();

scene.add(new THREE.HemisphereLight(0x7d9be0, 0x141826, 0.75));

const moonLight = new THREE.DirectionalLight(0xd3e2ff, 4.4);
moonLight.position.copy(MOON_LIGHT_DIR).multiplyScalar(8);
moonLight.position.y += 0.7;
moonLight.target.position.set(0, 0.7, 0);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
Object.assign(moonLight.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: 1, far: 16 });
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.018;
moonLight.shadow.radius = 4;
scene.add(moonLight, moonLight.target);

const rimLight = new THREE.DirectionalLight(0x9dbbff, 1.7);
rimLight.position.set(4.5, 2.6, -3.2);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0x86a5ea, 0.85);
fillLight.position.set(2.5, 3, 6);
scene.add(fillLight);

const lampLight = new THREE.PointLight(0xffae62, 5, 9, 2);
lampLight.position.set(2.9, 0.7, 2.2);
scene.add(lampLight);

/* ------------------------------------------------------------------ */
/* 空・月・星                                                           */
/* ------------------------------------------------------------------ */
const skyUniforms = {
  uTime: { value: 0 },
  uMoon: { value: MOON_POS.clone().sub(camera.position).normalize() },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(90, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uTime; uniform vec3 uMoon;
      ${NOISE}
      void main(){
        vec3 d=normalize(vDir);
        float h=clamp(d.y,0.,1.);
        vec3 c=mix(vec3(.075,.14,.32),vec3(.01,.022,.075),pow(clamp(h*1.5,0.,1.),.65));
        float m=max(dot(d,uMoon),0.);
        c+=vec3(.12,.17,.27)*pow(m,60.)+vec3(.04,.065,.12)*pow(m,10.);
        vec2 q=d.xz/(max(d.y,0.)+.22);
        float cl=smoothstep(.5,.82,fbm(vec3(q.x*.75+uTime*.012,q.y*1.5,uTime*.008)));
        c+=cl*(vec3(.035,.055,.10)+vec3(.13,.15,.19)*pow(m,24.))*smoothstep(-.02,.12,d.y);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
);
sky.renderOrder = -10;
scene.add(sky);

{
  const p = [], c = [];
  for (let i = 0; i < 1100; i++) {
    const y = rnd() * 0.97 + 0.02, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    p.push(Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80);
    const b = 0.2 + Math.pow(rnd(), 4) * 1.1;
    c.push(b * 0.85, b * 0.93, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({
    size: 1.7, sizeAttenuation: false, vertexColors: true, fog: false,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  })));

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.9, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP=normalize(position); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `
        varying vec3 vP; varying vec3 vN;
        ${NOISE}
        void main(){
          float sea=smoothstep(.42,.64,fbm(vP*2.1+vec3(4.2,1.3,2.)));
          float fine=fbm(vP*11.);
          float rays=smoothstep(.62,.8,fbm(vP*6.+9.));
          float l=1.-.30*sea+(fine-.5)*.20+rays*.09;
          l*=mix(.74,1.,pow(max(vN.z,0.),.4));
          gl_FragColor=vec4(vec3(1.,.93,.77)*l*1.55,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  moon.position.copy(MOON_POS);
  scene.add(moon);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float r=length(vUv); float a=exp(-r*5.2)*.75*smoothstep(1.,.35,r); gl_FragColor=vec4(vec3(.62,.72,.95)*a,1.); }`,
    })
  );
  halo.position.copy(MOON_POS).add(new THREE.Vector3(-0.5, 0.5, -4));
  halo.lookAt(camera.position);
  scene.add(halo);
}

/* ------------------------------------------------------------------ */
/* 塀（猫の歩行に合わせて周期的に流す）                                   */
/* ------------------------------------------------------------------ */
const WALL_PERIOD = 3.6;
const wallGroup = new THREE.Group();
scene.add(wallGroup);

function stoneMaterial(color) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSeed; varying vec3 vSt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt=position+aSeed;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSt;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb*=.55+.75*fbm(vSt*6.);
        diffuseColor.rgb*=.86+.28*noise3(vSt*70.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q=vSt*13.; float e=.06; float h0=fbm(q);
          vec3 g=vec3(fbm(q+vec3(e,0.,0.)),fbm(q+vec3(0.,e,0.)),fbm(q+vec3(0.,0.,e)))-h0;
          normal=normalize(normal-(viewMatrix*vec4(g/e,0.)).xyz*.22); }`);
  };
  return m;
}

function addStones(geo, color, items) {
  const seeds = new Float32Array(items.length * 3);
  const mesh = new THREE.InstancedMesh(geo, stoneMaterial(color), items.length);
  const M = new THREE.Matrix4(), C = new THREE.Color();
  items.forEach((it, i) => {
    mesh.setMatrixAt(i, M.makeTranslation(it.x, it.y, it.z || 0));
    const h = (n) => mod(Math.sin(it.key * 12.9898 + n * 78.233) * 43758.5453, 1);
    seeds.set([h(1) * 20, h(2) * 20, h(3) * 20], i * 3);
    const b = 0.8 + h(4) * 0.4;
    mesh.setColorAt(i, C.setRGB(b, b, b * (0.97 + h(5) * 0.06)));
  });
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  wallGroup.add(mesh);
}

{
  const slabs = [], bricks = [];
  for (let i = -20; i <= 25; i++) slabs.push({ x: i * 0.9, y: -0.065, key: mod(i, 4) + 1 });
  for (let r = 0; r < 14; r++) {
    for (let i = -40; i <= 50; i++) {
      bricks.push({ x: i * 0.45 + (r % 2) * 0.225, y: -0.225 - r * 0.185, key: mod(i, 8) + r * 8 + 20 });
    }
  }
  addStones(new RoundedBoxGeometry(0.888, 0.13, 0.74, 3, 0.022), 0x8d95a6, slabs);
  addStones(new RoundedBoxGeometry(0.436, 0.172, 0.58, 2, 0.016), 0x6f7486, bricks);

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(44, 2.7, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x30343f, roughness: 1 })
  );
  core.position.y = -1.42;
  core.receiveShadow = true;
  scene.add(core);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: 0x1c2436, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2.78;
  scene.add(ground);
}

/* ------------------------------------------------------------------ */
/* 家並みと瓦屋根                                                       */
/* ------------------------------------------------------------------ */
const TOWN_PERIOD = 14;
const town = new THREE.Group();
scene.add(town);

{
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x5b6d90, roughness: 0.48, metalness: 0.12 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x35425e, roughness: 0.8 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x5d6071, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x1d1b20, roughness: 0.9 });
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.78, 0.27) });
  const farMat = new THREE.MeshStandardMaterial({ color: 0x33415f, roughness: 1 });

  const tileMatrices = [];
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';

  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    town.add(m);
    return m;
  };
  const prism = (w, run, drop) => {
    const s = new THREE.Shape();
    s.moveTo(-run, -drop); s.lineTo(run, -drop); s.lineTo(0, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(Math.PI / 2);
    return g;
  };

  function house(x, z, w, ridge, lit) {
    const run = 1.65, drop = 0.92, a = Math.atan2(drop, run), L = Math.hypot(run, drop);
    add(prism(w - 0.35, run - 0.12, drop - 0.06), wallMat, x, ridge - 0.07, z);
    for (const s of [1, -1]) {
      add(new THREE.BoxGeometry(w, 0.06, L), plateMat, x, ridge - drop / 2, z + (s * run) / 2, s * a);
      const cols = Math.floor(w / 0.22), rows = 7, step = L / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dummy.rotation.set(a, s > 0 ? 0 : Math.PI, 0);
          dummy.position.set((c - (cols - 1) / 2) * 0.22, 0.045, (r + 0.55) * step).applyEuler(dummy.rotation);
          dummy.position.add(new THREE.Vector3(x, ridge, z));
          dummy.updateMatrix();
          tileMatrices.push(dummy.matrix.clone());
        }
      }
    }
    const cyl = new THREE.CylinderGeometry(0.1, 0.1, w + 0.08, 12);
    cyl.rotateZ(Math.PI / 2);
    add(cyl, tileMat, x, ridge + 0.13, z);
    add(new THREE.BoxGeometry(w, 0.13, 0.2), plateMat, x, ridge + 0.04, z);
    for (const s of [-1, 1]) {
      add(new RoundedBoxGeometry(0.12, 0.34, 0.32, 2, 0.05), tileMat, x + (s * w) / 2, ridge + 0.13, z);
    }

    const top = ridge - drop, h = top + 2.78;
    add(new THREE.BoxGeometry(w - 0.35, h, 2.6), wallMat, x, top - h / 2 + 0.05, z);
    const zf = z + 1.31;
    const n = Math.max(2, Math.floor(w / 1.5));
    for (let i = 0; i < n; i++) {
      const wx = x + (i - (n - 1) / 2) * 1.4, wy = top - 0.4;
      add(new THREE.BoxGeometry(0.82, 0.54, 0.05), woodMat, wx, wy, zf);
      if ((lit >> i) & 1) {
        for (const o of [-0.185, 0.185]) {
          for (const v of [-0.115, 0.115]) add(new THREE.BoxGeometry(0.335, 0.2, 0.03), winMat, wx + o, wy + v, zf + 0.025);
        }
      }
    }
  }

  for (let k = -1; k <= 2; k++) {
    const o = k * TOWN_PERIOD;
    house(o - 5.0, -6.3, 4.0, 0.12, 0b10);
    house(o - 0.7, -7.6, 3.9, 0.38, 0b01);
    house(o + 3.2, -6.0, 3.3, -0.05, 0b01);
    house(o + 6.9, -7.2, 3.5, 0.3, 0b10);
    [[-6, 4.6, 0.7], [-1.6, 3.8, 0.35], [2.2, 4.4, 0.9], [6, 3.6, 0.5]].forEach(([x, w, r]) => {
      add(prism(w, 2.1, 1.1), farMat, o + x, r, -15);
      add(new THREE.BoxGeometry(w - 0.4, 4, 3), farMat, o + x, r - 3.05, -15);
    });
  }

  const tileGeo = new THREE.CylinderGeometry(0.082, 0.062, 0.3, 9);
  tileGeo.rotateX(Math.PI / 2);
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, tileMatrices.length);
  const C = new THREE.Color();
  tileMatrices.forEach((m, i) => {
    tiles.setMatrixAt(i, m);
    const b = 0.78 + mod(Math.sin((i % (tileMatrices.length / 4)) * 91.7) * 4375.5, 1) * 0.42;
    tiles.setColorAt(i, C.setRGB(b, b, b));
  });
  tiles.frustumCulled = false;
  town.add(tiles);
}

/* ------------------------------------------------------------------ */
/* 陰関数形状 → メッシュ（Surface Nets）                                 */
/* ------------------------------------------------------------------ */
const ell = (c, r) => (x, y, z) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const e = a / r[0], f = b / r[1], g = d / r[2];
  const k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt(e * e + f * f + g * g);
  return k1 < 1e-8 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
};
const cap = (a, b, r1, r2) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / L));
    const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h);
  };
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const ssub = (a, b, k) => -smin(-a, b, k);

function surfaceNets(sdf, lo, hi, cell) {
  const dims = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / cell) + 1);
  const [nx, ny, nz] = dims, st = [1, nx, nx * ny];
  const f = new Float32Array(nx * ny * nz), map = new Int32Array(f.length).fill(-1);
  let id = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    f[id++] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }

  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const pos = [], nor = [], idx = [], v = new Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * nx + k * st[2];
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      v[c] = f[q + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * st[2]];
      if (v[c] < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      X += lerp(a & 1, b & 1, t);
      Y += lerp((a >> 1) & 1, (b >> 1) & 1, t);
      Z += lerp(a >> 2, b >> 2, t);
      n++;
    }
    const x = lo[0] + (i + X / n) * cell, y = lo[1] + (j + Y / n) * cell, z = lo[2] + (k + Z / n) * cell;
    map[q] = pos.length / 3;
    pos.push(x, y, z);
    const e = cell * 0.6;
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z);
    const gy = sdf(x, y + e, z) - sdf(x, y - e, z);
    const gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    nor.push(gx / l, gy / l, gz / l);
  }

  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [i, j, k], q = i + j * nx + k * st[2];
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, w = (a + 2) % 3;
      if (p[a] + 1 >= dims[a] || !p[u] || !p[w]) continue;
      const s0 = f[q] < 0;
      if (s0 === f[q + st[a]] < 0) continue;
      const A = map[q - st[u] - st[w]], B = map[q - st[w]], C = map[q], D = map[q - st[u]];
      if (A < 0 || B < 0 || C < 0 || D < 0) continue;
      if (s0) idx.push(A, B, C, A, C, D);
      else idx.push(A, C, B, A, D, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function setFlow(geo, fn) {
  const p = geo.attributes.position, out = [];
  for (let i = 0; i < p.count; i++) out.push(...fn(p.getX(i), p.getY(i), p.getZ(i)));
  geo.setAttribute('flow', new THREE.Float32BufferAttribute(out, 3));
  return geo;
}

/* ------------------------------------------------------------------ */
/* 毛：表面から生やす、曲がった先細りの立体毛                              */
/* ------------------------------------------------------------------ */
function makeFur(geo, count, width, lenFn, tint = [0.03, 0.032, 0.043]) {
  const P = geo.attributes.position, N = geo.attributes.normal, F = geo.attributes.flow;
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index.array;
  const tri = I.length / 3, cum = new Float32Array(tri);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < tri; i++) {
    a.fromBufferAttribute(P, I[i * 3]);
    b.fromBufferAttribute(P, I[i * 3 + 1]).sub(a);
    c.fromBufferAttribute(P, I[i * 3 + 2]).sub(a);
    sum += b.cross(c).length();
    cum[i] = sum;
  }
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), w = new THREE.Vector3();
  const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const mix3 = (attr, i0, i1, i2, u, v, out) => {
    const r = 1 - u - v;
    return out.set(
      attr.getX(i0) * r + attr.getX(i1) * u + attr.getX(i2) * v,
      attr.getY(i0) * r + attr.getY(i1) * u + attr.getY(i2) * v,
      attr.getZ(i0) * r + attr.getZ(i1) * u + attr.getZ(i2) * v
    );
  };

  for (let h = 0; h < count; h++) {
    const target = rnd() * sum;
    let lo = 0, hi = tri - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < target) lo = m + 1; else hi = m; }
    const i0 = I[lo * 3], i1 = I[lo * 3 + 1], i2 = I[lo * 3 + 2];
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    mix3(P, i0, i1, i2, u, v, p);
    let L = lenFn(p.x, p.y, p.z);
    if (L <= 0) continue;
    L *= 0.7 + rnd() * 0.6;
    mix3(N, i0, i1, i2, u, v, n).normalize();
    mix3(F, i0, i1, i2, u, v, t).normalize();
    t.x += (rnd() - 0.5) * 0.4; t.y += (rnd() - 0.5) * 0.4; t.z += (rnd() - 0.5) * 0.4;
    t.addScaledVector(n, -t.dot(n)).normalize();
    p.addScaledVector(n, -0.003);
    p1.copy(p).addScaledVector(t, L * 0.36).addScaledVector(n, L * 0.29);
    p2.copy(p1).addScaledVector(t, L * 0.54).addScaledVector(n, L * 0.12);
    const phi = (rnd() - 0.5) * 2.4, W = width * (0.7 + rnd() * 0.6) * 0.5;
    w.crossVectors(n, t).multiplyScalar(Math.cos(phi)).addScaledVector(n, Math.sin(phi)).multiplyScalar(W);
    nn.copy(n);
    nn.x += (rnd() - 0.5) * 0.35; nn.y += (rnd() - 0.5) * 0.35; nn.z += (rnd() - 0.5) * 0.35;
    nn.normalize();

    const base = pos.length / 3, s = 0.65 + rnd() * 0.75;
    pos.push(
      p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z,
      p1.x - w.x * 0.75, p1.y - w.y * 0.75, p1.z - w.z * 0.75,
      p1.x + w.x * 0.75, p1.y + w.y * 0.75, p1.z + w.z * 0.75,
      p2.x, p2.y, p2.z
    );
    for (let q = 0; q < 5; q++) {
      nor.push(nn.x, nn.y, nn.z);
      const k = s * (q < 2 ? 0.4 : q < 4 ? 0.85 : 1.35);
      col.push(tint[0] * k, tint[1] * k, tint[2] * k);
      if (SI) {
        si.push(SI.getX(i0), SI.getY(i0), SI.getZ(i0), SI.getW(i0));
        sw.push(SW.getX(i0), SW.getY(i0), SW.getZ(i0), SW.getW(i0));
      }
    }
    // 両向きの面を張り、裏面で法線が反転しないようにする
    for (const [x, y, z] of [[0, 1, 3], [0, 3, 2], [2, 3, 4]]) {
      idx.push(base + x, base + y, base + z, base + x, base + z, base + y);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (SI) {
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  }
  g.setIndex(idx);
  return g;
}

/* 月に面した輪郭だけを光らせる材質 */
function catMaterial(params, rim) {
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = (s) => {
    s.uniforms.uMoonDir = { value: MOON_LIGHT_DIR };
    s.uniforms.uRim = { value: rim };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uMoonDir; uniform float uRim;')
      .replace('#include <opaque_fragment>', `
        float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        float rimM=smoothstep(-.15,.85,dot(normal,normalize((viewMatrix*vec4(uMoonDir,0.)).xyz)));
        outgoingLight+=vec3(.55,.70,1.)*rimF*(rimM*uRim+.025);
        #include <opaque_fragment>`);
  };
  return m;
}
const skinMat = catMaterial({ color: 0x0b0c11, roughness: 0.7 }, 0.35);
const furMat = catMaterial({ vertexColors: true, roughness: 0.5 }, 0.6);

/* ------------------------------------------------------------------ */
/* 猫の骨格（+X が進行方向）                                             */
/* ------------------------------------------------------------------ */
const cat = new THREE.Group();
scene.add(cat);

const bones = [], B = {}, REST = {};
function bone(name, p, parent) {
  const b = new THREE.Bone();
  const o = parent ? REST[parent] : [0, 0, 0];
  b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
  (parent ? B[parent] : cat).add(b);
  REST[name] = p;
  B[name] = b;
  b.userData.index = bones.length;
  bones.push(b);
}
bone('hips', [-0.5, 0.78, 0]);
bone('mid', [-0.05, 0.78, 0]);
bone('chest', [0.35, 0.78, 0]);
bone('neck', [0.55, 0.86, 0], 'chest');

const TAIL = [[-0.7, 0.86], [-0.84, 1.02], [-0.92, 1.22], [-0.95, 1.43], [-0.92, 1.63], [-0.84, 1.79], [-0.73, 1.875]]
  .map(([x, y]) => [x, y, 0]);
for (let i = 0; i < 6; i++) bone('tail' + i, TAIL[i], i ? 'tail' + (i - 1) : 'hips');

const legs = [
  { n: 'LH', side: -1, hind: true, land: 0 },
  { n: 'LF', side: -1, hind: false, land: 0.25 },
  { n: 'RH', side: 1, hind: true, land: 0.5 },
  { n: 'RF', side: 1, hind: false, land: 0.75 },
];
for (const l of legs) {
  const s = l.side;
  l.p = l.hind
    ? [[-0.5, 0.74, s * 0.095], [-0.36, 0.46, s * 0.11], [-0.62, 0.24, s * 0.09], [-0.56, 0.045, s * 0.085]]
    : [[0.42, 0.74, s * 0.095], [0.31, 0.5, s * 0.105], [0.395, 0.17, s * 0.09], [0.42, 0.045, s * 0.085]];
  ['up', 'lo', 'ft', 'pw'].forEach((k, i) => bone(l.n + k, l.p[i], i ? l.n + ['up', 'lo', 'ft'][i - 1] : null));
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  l.l1 = len(l.p[0], l.p[1]); l.l2 = len(l.p[1], l.p[2]);
  l.a1 = ang(l.p[0], l.p[1]); l.a2 = ang(l.p[1], l.p[2]);
}

/* ------------------------------------------------------------------ */
/* 胴体・脚・尾                                                         */
/* ------------------------------------------------------------------ */
const prims = [];
const prim = (d, k, b, flow) => prims.push({ d, k, b, flow });
prim(ell([0.3, 0.745, 0], [0.4, 0.222, 0.165]), 0.05, 'torso', [-1, -0.45, 0]);
prim(ell([-0.12, 0.76, 0], [0.44, 0.18, 0.148]), 0.14, 'torso', [-1, -0.35, 0]);
prim(ell([-0.5, 0.765, 0], [0.27, 0.2, 0.15]), 0.12, 'torso', [-1, -0.5, 0]);
prim(ell([-0.2, 0.63, 0], [0.32, 0.075, 0.095]), 0.1, 'torso', [-1, -0.4, 0]);
prim(cap([0.5, 0.82, 0], [0.8, 1.02, 0], 0.158, 0.118), 0.12, 'neck', [-0.75, -0.8, 0]);
prim(ell([0.6, 0.76, 0], [0.12, 0.15, 0.115]), 0.1, 'torso', [-0.25, -1, 0]);
for (const l of legs) {
  const [a, b, c, d] = l.p, s = l.side;
  if (l.hind) {
    prim(ell([-0.47, 0.645, s * 0.092], [0.175, 0.205, 0.078]), 0.08, l.n + 'up', [-0.35, -1, 0]);
    prim(cap(a, b, 0.12, 0.08), 0.06, l.n + 'up', [-0.2, -1, 0]);
    prim(cap(b, c, 0.074, 0.036), 0.05, l.n + 'lo', [-0.6, -0.8, 0]);
    prim(cap(c, d, 0.036, 0.035), 0.025, l.n + 'ft', [0.1, -1, 0]);
  } else {
    prim(ell([0.42, 0.765, s * 0.095], [0.125, 0.19, 0.075]), 0.07, l.n + 'up', [-0.5, -1, 0]);
    prim(cap(a, b, 0.095, 0.064), 0.06, l.n + 'up', [-0.3, -1, 0]);
    prim(cap(b, c, 0.06, 0.038), 0.035, l.n + 'lo', [-0.1, -1, 0]);
    prim(cap(c, d, 0.038, 0.036), 0.025, l.n + 'ft', [0.1, -1, 0]);
  }
}
for (let i = 0; i < 6; i++) {
  const a = TAIL[i], b = TAIL[i + 1];
  prim(cap(a, b, 0.056 - i * 0.003, 0.053 - i * 0.003), i ? 0.02 : 0.08, 'tail' + i, [b[0] - a[0], b[1] - a[1], 0]);
}
const bodySDF = (x, y, z) => {
  let d = 10;
  for (let i = 0; i < prims.length; i++) d = smin(d, prims[i].d(x, y, z), prims[i].k);
  return d;
};
const bodyGeo = surfaceNets(bodySDF, [-1.1, -0.04, -0.3], [1.0, 2.0, 0.3], 0.02);

{
  const P = bodyGeo.attributes.position, si = [], sw = [], flow = [];
  const W = new Float32Array(bones.length);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    W.fill(0);
    let fx = 0, fy = 0, fz = 0;
    for (const q of prims) {
      const w = Math.exp(-Math.max(q.d(x, y, z), -0.03) / 0.025);
      const fl = Math.hypot(...q.flow);
      fx += (q.flow[0] / fl) * w; fy += (q.flow[1] / fl) * w; fz += (q.flow[2] / fl) * w;
      if (q.b === 'torso') {
        const h = smoothstep(x, -0.5, -0.05), c = smoothstep(x, -0.05, 0.35);
        W[B.hips.userData.index] += w * (1 - h);
        W[B.mid.userData.index] += w * h * (1 - c);
        W[B.chest.userData.index] += w * c;
      } else W[B[q.b].userData.index] += w;
    }
    const top = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4);
    const s = top.reduce((v, k) => v + W[k], 0);
    si.push(...top);
    sw.push(...top.map((k) => W[k] / s));
    flow.push(fx, fy, fz);
  }
  bodyGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  bodyGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  bodyGeo.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 3));
}

const bodyFurGeo = makeFur(bodyGeo, 56000, 0.0062, (x, y) => {
  if (x < -0.76 && y > 0.92) return 0.056;
  return lerp(0.02, 0.046, smoothstep(y, 0.18, 0.62));
});

cat.updateMatrixWorld(true);
const skeleton = new THREE.Skeleton(bones);
for (const [g, m, shadow] of [[bodyGeo, skinMat, true], [bodyFurGeo, furMat, false]]) {
  const mesh = new THREE.SkinnedMesh(g, m);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  cat.add(mesh);
  mesh.bind(skeleton);
}

function addFurred(parent, geo, furGeo) {
  const m = new THREE.Mesh(geo, skinMat), f = new THREE.Mesh(furGeo, furMat);
  m.castShadow = m.receiveShadow = f.receiveShadow = true;
  parent.add(m, f);
}

/* 足先：四本の指 */
{
  const toes = [-0.036, -0.012, 0.012, 0.036].map((z, i) =>
    ell([i === 1 || i === 2 ? 0.063 : 0.053, -0.018, z], [0.029, 0.025, 0.0155]));
  const main = ell([0.008, -0.002, 0], [0.062, 0.042, 0.049]);
  const geo = surfaceNets((x, y, z) => {
    let d = main(x, y, z);
    for (const t of toes) d = smin(d, t(x, y, z), 0.012);
    return Math.max(d, -(y + 0.044));
  }, [-0.08, -0.06, -0.075], [0.12, 0.07, 0.075], 0.0065);
  setFlow(geo, () => [1, -0.35, 0]);
  const fur = makeFur(geo, 1700, 0.0045, (x, y) => (y < -0.03 ? 0 : 0.014));
  for (const l of legs) addFurred(B[l.n + 'pw'], geo, fur);
}

/* ------------------------------------------------------------------ */
/* 頭部                                                                 */
/* ------------------------------------------------------------------ */
const head = new THREE.Group();
head.rotation.order = 'YZX';
head.position.set(0.86 - 0.55, 1.08 - 0.86, 0);
B.neck.add(head);

const EYE = [0.118, 0.03, 0.082];
{
  const add = [
    [ell([0, 0, 0], [0.185, 0.165, 0.178]), 0.02],
    [cap([0.09, 0.045, 0], [0.193, -0.012, 0], 0.062, 0.03), 0.05],
    [ell([0.145, -0.1, 0], [0.052, 0.034, 0.042]), 0.03],
    [ell([-0.09, -0.07, 0], [0.12, 0.12, 0.12]), 0.08],
  ];
  const sub = [[cap([0.236, -0.03, 0], [0.232, -0.07, 0], 0.008, 0.008), 0.008]];
  for (const s of [-1, 1]) {
    add.push([ell([0.035, -0.052, s * 0.098], [0.112, 0.09, 0.074]), 0.06]);
    add.push([ell([0.16, -0.055, s * 0.034], [0.065, 0.043, 0.048]), 0.022]);
    sub.push([ell([0.174, 0.033, s * 0.09], [0.033, 0.036, 0.046]), 0.016]);
    sub.push([cap([0.222, -0.082, 0], [0.155, -0.092, s * 0.078], 0.007, 0.005), 0.008]);
  }
  const headGeo = surfaceNets((x, y, z) => {
    let d = 10;
    for (const [f, k] of add) d = smin(d, f(x, y, z), k);
    for (const [f, k] of sub) d = ssub(d, f(x, y, z), k);
    return d;
  }, [-0.25, -0.23, -0.22], [0.27, 0.2, 0.22], 0.0088);
  setFlow(headGeo, (x, y, z) => [x - 0.25, y + 0.015, z]);
  const headFur = makeFur(headGeo, 24000, 0.0048, (x, y, z) => {
    if (Math.hypot(x - EYE[0], y - EYE[1], Math.abs(z) - EYE[2]) < 0.063) return 0;
    const d = Math.hypot(x - 0.225, y + 0.015, z);
    return d < 0.032 ? 0 : lerp(0.009, 0.04, smoothstep(d, 0.05, 0.27));
  });
  addFurred(head, headGeo, headFur);

  // 鼻鏡と鼻孔
  const n1 = ell([0, 0.004, 0], [0.016, 0.012, 0.026]), n2 = ell([0, -0.01, 0], [0.014, 0.014, 0.012]);
  const h1 = ell([0.013, -0.002, 0.014], [0.008, 0.005, 0.006]), h2 = ell([0.013, -0.002, -0.014], [0.008, 0.005, 0.006]);
  const nose = new THREE.Mesh(
    surfaceNets((x, y, z) => {
      const d = smin(n1(x, y, z), n2(x, y, z), 0.012);
      return ssub(ssub(d, h1(x, y, z), 0.003), h2(x, y, z), 0.003);
    }, [-0.025, -0.032, -0.035], [0.025, 0.025, 0.035], 0.0026),
    new THREE.MeshStandardMaterial({ color: 0x39292e, roughness: 0.28 })
  );
  nose.position.set(0.219, -0.012, 0);
  head.add(nose);
}

/* 目：金色の虹彩、縦長の瞳孔、まぶた */
const eyeMat = new THREE.ShaderMaterial({
  vertexShader: `
    varying vec3 vP; varying vec3 vN; varying vec3 vW;
    void main(){
      vP=position; vN=normalize(mat3(modelMatrix)*normal);
      vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
  fragmentShader: `
    varying vec3 vP; varying vec3 vN; varying vec3 vW;
    ${NOISE}
    void main(){
      vec3 p=normalize(vP), N=normalize(vN), V=normalize(cameraPosition-vW);
      vec2 q=p.zy;
      float r=length(q)/.86, a=atan(q.y,q.x);
      float fib=noise3(vec3(cos(a)*9.,sin(a)*9.,r*2.5))*.6+noise3(vec3(cos(a)*24.,sin(a)*24.,r*3.))*.4;
      vec3 c=mix(vec3(1.,.66,.08),vec3(.82,.30,.015),smoothstep(.25,.95,r));
      c*=.65+.65*fib;
      c+=vec3(.35,.34,.05)*smoothstep(.62,.28,r);
      c*=1.-.9*smoothstep(.82,1.02,r);
      float pupil=length(q/vec2(.19,.53));
      c=mix(vec3(.002,.002,.004),c,smoothstep(.93,1.07,pupil));
      if(p.x<0.) c=vec3(.01);
      c*=.82+.45*smoothstep(.55,-.5,q.y);
      vec3 R=reflect(-V,N);
      c+=vec3(.9,.95,1.)*smoothstep(.972,.985,dot(R,normalize(vec3(-.18,.62,.76))))*1.6;
      c+=vec3(.6,.7,1.)*smoothstep(.988,.996,dot(R,normalize(vec3(.62,.02,.78))))*.45;
      c+=vec3(.12,.18,.30)*pow(1.-max(dot(N,V),0.),4.);
      gl_FragColor=vec4(c*1.25,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const lidMat = catMaterial({ color: 0x090a0e, roughness: 0.5, side: THREE.DoubleSide }, 0.15);
const upperLids = [];
for (const s of [-1, 1]) {
  const eye = new THREE.Group();
  eye.position.set(EYE[0], EYE[1], s * EYE[2]);
  eye.rotation.order = 'YXZ';
  eye.rotation.set(-0.17 * s, -0.33 * s, 0);
  eye.scale.setScalar(0.052);
  eye.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), eyeMat));
  const up = new THREE.Mesh(new THREE.SphereGeometry(1.06, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
  const low = new THREE.Mesh(new THREE.SphereGeometry(1.05, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat);
  low.rotation.z = -0.68;
  eye.add(up, low);
  upperLids.push(up);
  head.add(eye);
}

/* 耳：くぼみと厚みのある耳介 */
const ears = [];
{
  const sheet = (outer) => {
    const U = 18, V = 16, pos = [], idx = [];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const v = j / V, u = (i / U) * 2 - 1;
      const w = 0.086 * Math.pow(1 - Math.pow(v, 1.3), 0.85);
      let x = -0.052 * (1 - u * u) * (1 - v) - 0.012 * v;
      if (outer) x -= 0.015 * (1 - u ** 4) * (1 - v * 0.9);
      pos.push(x, v * 0.215, u * w);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i, b = a + U + 1, c = b + 1, d = a + 1;
      if (outer) idx.push(a, c, b, a, d, c);
      else idx.push(a, b, c, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return setFlow(g, () => [0, 1, 0]);
  };
  const outer = sheet(true), inner = sheet(false);
  const outerFur = makeFur(outer, 2600, 0.0045, () => 0.017);
  const innerFur = makeFur(inner, 330, 0.0036, (x, y, z) => (y < 0.13 && Math.abs(z) > 0.018 ? 0.052 : 0), [0.09, 0.085, 0.095]);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x55383d, roughness: 0.8 });
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(-0.012, 0.1, s * 0.097);
    ear.rotation.order = 'YXZ';
    ear.rotation.set(0.24 * s, -0.36 * s, 0);
    addFurred(ear, outer, outerFur);
    const im = new THREE.Mesh(inner, innerMat);
    im.castShadow = im.receiveShadow = true;
    ear.add(im, new THREE.Mesh(innerFur, furMat));
    ears.push({ g: ear, s });
    head.add(ear);
  }
}

/* ひげ・眉ひげ */
const whiskers = [];
{
  const mat = new THREE.MeshStandardMaterial({ color: 0xdfe7f7, emissive: 0x7d8cab, emissiveIntensity: 0.35, roughness: 0.4 });
  const hair = (parent, a, b, c, r) => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c));
    const seg = 18, rad = 5, g = new THREE.TubeGeometry(curve, seg, r, rad, false);
    const P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const o = curve.getPointAt(i / seg), k = 1 - 0.85 * (i / seg);
      for (let j = 0; j <= rad; j++) {
        const q = i * (rad + 1) + j;
        v.fromBufferAttribute(P, q).sub(o).multiplyScalar(k).add(o);
        P.setXYZ(q, v.x, v.y, v.z);
      }
    }
    parent.add(new THREE.Mesh(g, mat));
  };
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
      const y = -0.036 - r * 0.014, L = 0.2 + rnd() * 0.07 - i * 0.012, up = (1 - r) * 0.055 + (rnd() - 0.5) * 0.025;
      const x = 0.196 - i * 0.012, z = 0.052 + i * 0.007;
      hair(g, [x, y, s * z], [x + 0.035 - i * 0.012, y + up + 0.015, s * (z + L * 0.55)],
        [x - 0.045 - i * 0.02, y + up * 1.4 - 0.045, s * (z + L)], 0.0017);
    }
    for (let i = 0; i < 3; i++) {
      hair(g, [0.135 - i * 0.008, 0.083, s * (0.068 + i * 0.012)], [0.16, 0.15, s * (0.085 + i * 0.022)],
        [0.115, 0.2 - i * 0.012, s * (0.12 + i * 0.035)], 0.0013);
    }
    whiskers.push({ g, s });
    head.add(g);
  }
}

/* ------------------------------------------------------------------ */
/* 接地影（シャドウマップを補う柔らかい影）                                */
/* ------------------------------------------------------------------ */
function contactShadow(sx, sz, opacity) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uO: { value: opacity } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; uniform float uO; void main(){ float a=1.-smoothstep(.1,1.,length(vUv)); gl_FragColor=vec4(.0,.002,.008,a*uO); }`,
    })
  );
  m.scale.set(sx, 1, sz);
  m.position.y = 0.004;
  cat.add(m);
  return m;
}
contactShadow(1.75, 0.62, 0.42);
for (const l of legs) l.shadow = contactShadow(0.25, 0.19, 0.85);

/* ------------------------------------------------------------------ */
/* 歩行アニメーション                                                    */
/* ------------------------------------------------------------------ */
const CYCLE = 1.25, DUTY = 0.64, STRIDE = 0.38;
const SPEED = STRIDE / (CYCLE * DUTY); // 接地中の足と塀の速度を一致させる
const TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function poseLeg(l, phase, bodyY) {
  const p = mod(phase - l.land, 1);
  const [S, , A, T] = l.p;
  let x, y = 0, pitch, paw = 0;
  if (p < DUTY) {
    const s = p / DUTY;
    x = STRIDE * (0.5 - s);
    pitch = -0.45 * smoothstep(s, 0.6, 1);
  } else {
    const s = (p - DUTY) / (1 - DUTY);
    x = STRIDE * (smoothstep(s, 0, 1) - 0.5);
    y = (l.hind ? 0.085 : 0.105) * Math.sin(Math.PI * s);
    pitch = -0.45 * (1 - smoothstep(s, 0.15, 0.9)) - 0.5 * Math.sin(Math.PI * Math.min(1, s * 1.2));
    paw = -0.7 * Math.sin(Math.PI * s) * (1 - s * 0.7);
  }

  const sx = S[0] + x * (l.hind ? 0.08 : 0.3), sy = S[1] + bodyY;
  const ox = A[0] - T[0], oy = A[1] - T[1], c = Math.cos(pitch), n = Math.sin(pitch);
  const ax = T[0] + x + ox * c - oy * n, ay = T[1] + y + ox * n + oy * c;

  const dx = ax - sx, dy = ay - sy;
  const D = Math.min(Math.hypot(dx, dy), l.l1 + l.l2 - 0.0005);
  const bend = Math.acos(THREE.MathUtils.clamp((l.l1 ** 2 + D * D - l.l2 ** 2) / (2 * l.l1 * D), -1, 1));
  const upper = Math.atan2(dy, dx) + (l.hind ? bend : -bend);
  const kx = sx + Math.cos(upper) * l.l1, ky = sy + Math.sin(upper) * l.l1;
  const r1 = wrap(upper - l.a1), r2 = wrap(Math.atan2(ay - ky, ax - kx) - l.a2);

  B[l.n + 'up'].position.set(sx, sy, S[2]);
  B[l.n + 'up'].rotation.z = r1;
  B[l.n + 'lo'].rotation.z = r2 - r1;
  B[l.n + 'ft'].rotation.z = pitch - r2;
  B[l.n + 'pw'].rotation.z = paw - pitch;

  l.shadow.position.x = T[0] + x + 0.012;
  l.shadow.position.z = T[2];
  l.shadow.material.uniforms.uO.value = 0.85 * (1 - smoothstep(y, 0, 0.1) * 0.85);
  l.shadow.scale.set(0.25 + y * 1.2, 1, 0.19 + y);
}

function animate(t) {
  const phase = t / CYCLE, w = phase * TAU;
  const chestY = -0.024 + 0.009 * Math.sin(w * 2 + 0.6);
  const hipY = -0.02 + 0.01 * Math.sin(w * 2 + 2.2);

  B.hips.position.set(REST.hips[0], REST.hips[1] + hipY, 0.008 * Math.sin(w));
  B.hips.rotation.set(0.045 * Math.sin(w), 0.045 * Math.cos(w), 0.012 * Math.sin(w * 2));
  B.mid.position.set(REST.mid[0], REST.mid[1] + (hipY + chestY) / 2, -0.006 * Math.sin(w));
  B.chest.position.set(REST.chest[0], REST.chest[1] + chestY, 0.006 * Math.sin(w + 1));
  B.chest.rotation.set(-0.035 * Math.sin(w + 0.6), -0.035 * Math.cos(w), 0);

  B.neck.rotation.set(0, -0.3 + 0.03 * Math.cos(w), 0.025 * Math.sin(w * 2 + 2.6));
  const look = Math.sin(t * 0.43) * 0.09 + Math.sin(t * 0.19 + 1) * 0.06;
  head.rotation.set(0.03 * Math.sin(t * 0.5), -0.56 + look, -0.035 - 0.022 * Math.sin(w * 2 + 2.6));

  for (const l of legs) poseLeg(l, phase, l.hind ? hipY : chestY);

  for (let i = 0; i < 6; i++) {
    B['tail' + i].rotation.set(
      0.085 * Math.sin(t * 1.9 - i * 0.6) * (0.35 + i * 0.17),
      0,
      0.042 * Math.sin(w - i * 0.65) + 0.025 * Math.sin(t * 0.8 - i * 0.4)
    );
  }

  const bt = mod(t + 1.5, 4.4), blink = bt < 0.24 ? Math.sin((bt / 0.24) * Math.PI) : 0;
  for (const u of upperLids) u.rotation.z = lerp(0.64, -0.62, blink);

  ears.forEach(({ g, s }, i) => {
    const e = mod(t + i * 2.7, 5.9);
    const tw = e < 0.42 ? Math.sin((e / 0.42) * Math.PI * 2) * (1 - e / 0.42) : 0;
    g.rotation.y = -0.36 * s - 0.3 * tw * s + 0.03 * Math.sin(t * 0.9 + i);
    g.rotation.z = 0.06 * tw;
  });
  for (const q of whiskers) q.g.rotation.y = q.s * 0.018 * Math.sin(t * 3.1);

  const dist = t * SPEED;
  wallGroup.position.x = -mod(dist, WALL_PERIOD);
  town.position.x = -mod(dist, TOWN_PERIOD);
  skyUniforms.uTime.value = t;
}

/* ------------------------------------------------------------------ */
/* リサイズと描画                                                        */
/* ------------------------------------------------------------------ */
function resize() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  camera.aspect = w / h;
  // 縦長の画面でも猫の全身が横幅に収まるよう画角を広げる
  const half = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / Math.min(1, camera.aspect)));
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  animate(clock.getElapsedTime());
  controls.update();
  renderer.render(scene, camera);
});
