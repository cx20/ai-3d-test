import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- 基本設定 ----------
const canvas = document.querySelector('canvas');
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const HORIZON = 0x1c2c5c;
const scene = new THREE.Scene();
scene.background = new THREE.Color(HORIZON);
scene.fog = new THREE.Fog(HORIZON, 16, 65);

const BASE_FOV = 35;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 250);
camera.position.set(1.2, 2.95, 10);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.5, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 18;
controls.maxPolarAngle = Math.PI * 0.53;
controls.update();

// ---------- ヘルパー ----------
// 毎回同じ配置になる疑似乱数
let seed = 20;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

function standard(color, roughness = 0.8, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...options });
}

function add(parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

// 継ぎ目の頂点を結合し、滑らかな法線を作り直す
function smooth(geometry) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const merged = mergeVertices(geometry, 1e-4);
  merged.computeVertexNormals();
  return merged;
}

function cylinderBetween(parent, from, to, r1, r2, material) {
  const direction = to.clone().sub(from);
  const mesh = add(
    parent,
    new THREE.CylinderGeometry(r2, r1, direction.length(), 10),
    material
  );
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  add(parent, new THREE.SphereGeometry(r2, 10, 8), material, to.x, to.y, to.z);
}

// 中心が明るく、縁に向かって消える光
function createGlow(color, radius, strength) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uStrength: { value: strength }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-p.xyz);
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float d = max(dot(normalize(vNormal), normalize(vView)), 0.0);
        gl_FragColor = vec4(uColor, pow(d, 3.0) * uStrength);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), material);
}

// ---------- 照明 ----------
scene.add(new THREE.HemisphereLight(0x9db4f0, 0x2a3566, 1.1));

const keyLight = new THREE.DirectionalLight(0xd0dcff, 2.1);
keyLight.position.set(-5, 8, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 7;
keyLight.shadow.camera.bottom = -5;
keyLight.shadow.camera.far = 30;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.03;
scene.add(keyLight);

// 帽子や体の輪郭を夜空から浮かせる逆光
const rimLight = new THREE.DirectionalLight(0x8fb2ff, 2.4);
rimLight.position.set(-6, 7, -8);
scene.add(rimLight);

// ---------- 夜空 ----------
{
  const geometry = new THREE.SphereGeometry(110, 48, 32);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const low = new THREE.Color(HORIZON);
  const high = new THREE.Color(0x030612);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = THREE.MathUtils.smoothstep(position.getY(i) / 110, 0, 0.45);
    color.lerpColors(low, high, t).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false
    })
  ));

  // 星も小さな立体で表現
  const count = 2600;
  const stars = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ fog: false, toneMapped: false }),
    count
  );
  const dummy = new THREE.Object3D();
  const palette = [0xffffff, 0xcddcff, 0xfff0cf, 0xa9c3ff];
  for (let i = 0; i < count; i++) {
    const y = 0.03 + random() * 0.97;
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    dummy.position
      .set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      .multiplyScalar(95);
    dummy.scale.setScalar(0.08 + Math.pow(random(), 5) * 0.24);
    dummy.updateMatrix();
    stars.setMatrixAt(i, dummy.matrix);
    stars.setColorAt(i, color.set(palette[Math.floor(random() * 4)]));
  }
  stars.frustumCulled = false;
  scene.add(stars);

  const moon = add(
    scene,
    new THREE.SphereGeometry(1, 40, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfff1c9,
      fog: false,
      toneMapped: false
    }),
    -10, 9, -25,
    false
  );
  moon.add(createGlow(0x8daeff, 2.4, 0.35));
}

// ---------- 雪原と木 ----------
function groundHeight(x, z) {
  const hill = THREE.MathUtils.smoothstep(Math.hypot(x, z), 5, 35);
  return hill * (
    1.1 +
    0.8 * Math.sin(x * 0.13 + 1) +
    0.6 * Math.cos(z * 0.16 + x * 0.05)
  ) + 0.015 * Math.sin(x * 2.1) * Math.cos(z * 1.8);
}

const snowMaterial = standard(0xf3f7ff, 0.92);
{
  const geometry = new THREE.PlaneGeometry(120, 120, 180, 180);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
  }
  geometry.computeVertexNormals();
  const ground = add(scene, geometry, standard(0xc9d8f7, 0.95));
  ground.castShadow = false;

  const leaf = standard(0x234b57, 0.95);
  const bark = standard(0x4b352b, 0.95);
  const trees = [
    [-10, -17, 1.1], [-7.3, -20, 0.85], [-13, -13, 1.2],
    [4.6, -18, 1], [7, -15, 1.15], [10, -19, 1.3],
    [-15, 3, 1.2], [15, 1, 1.1], [-11, 15, 1.2],
    [3, 20, 1.1], [12, 14, 1.2]
  ];
  for (const [x, z, scale] of trees) {
    const tree = new THREE.Group();
    tree.position.set(x, groundHeight(x, z), z);
    tree.scale.setScalar(scale);
    add(tree, new THREE.CylinderGeometry(0.14, 0.18, 0.8, 8), bark, 0, 0.3, 0, false);
    for (let i = 0; i < 3; i++) {
      const radius = 1.05 - i * 0.25;
      const y = 1.1 + i * 0.7;
      add(tree, new THREE.ConeGeometry(radius, 1.25, 12), leaf, 0, y, 0, false);
      add(
        tree,
        new THREE.ConeGeometry(radius * 0.56, 0.68, 12),
        snowMaterial,
        0, y + 0.31, 0,
        false
      );
    }
    scene.add(tree);
  }
}

// ---------- 雪だるま ----------
const snowman = new THREE.Group();
scene.add(snowman);

const LOWER = { y: 1.0, r: 1.15 };
const MIDDLE = { y: 2.5, r: 0.85 };
const HEAD = { y: 3.65, r: 0.66 };

function snowBall({ y, r }, phase) {
  const geometry = new THREE.SphereGeometry(r, 72, 52);
  const p = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bump =
      Math.sin(v.x * 7 + phase) * Math.sin(v.y * 8 + phase) *
      Math.cos(v.z * 7) * 0.009 +
      Math.sin(v.x * 17 + v.y * 13) * Math.cos(v.z * 19) * 0.0025;
    v.multiplyScalar(1 + bump);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  add(snowman, smooth(geometry), snowMaterial, 0, y, 0);
}
snowBall(LOWER, 0);
snowBall(MIDDLE, 1.7);
snowBall(HEAD, 3.1);

// 目・口・ボタン
const coal = standard(0x080a0f, 0.35);
const sparkle = new THREE.MeshBasicMaterial({ color: 0xffffff });

function headZ(x, y) {
  return Math.sqrt(HEAD.r ** 2 - x * x - y * y);
}

for (const x of [-0.22, 0.22]) {
  const y = 0.17;
  const z = headZ(x, y);
  const eye = add(
    snowman,
    new THREE.SphereGeometry(0.08, 28, 20),
    coal,
    x, HEAD.y + y, z
  );
  eye.scale.y = 1.15;
  add(
    snowman,
    new THREE.SphereGeometry(0.018, 12, 8),
    sparkle,
    x - 0.022, HEAD.y + y + 0.035, z + 0.071,
    false
  );
}

for (let i = -3; i <= 3; i++) {
  const x = i * 0.078;
  const y = -0.24 + 0.1 * (i / 3) ** 2;
  add(
    snowman,
    new THREE.SphereGeometry(0.031, 16, 12),
    coal,
    x, HEAD.y + y, headZ(x, y) + 0.008
  );
}

for (const y of [2.72, 2.4]) {
  const z = Math.sqrt(MIDDLE.r ** 2 - (y - MIDDLE.y) ** 2);
  add(snowman, new THREE.SphereGeometry(0.07, 20, 14), coal, 0, y, z + 0.01);
}

// にんじんの鼻
{
  const profile = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const ridge = 1 + 0.045 * Math.sin(t * 42);
    profile.push(new THREE.Vector2(
      0.108 * Math.pow(1 - t, 0.8) * ridge,
      t * 0.68
    ));
  }
  const geometry = new THREE.LatheGeometry(profile, 32);
  geometry.rotateX(Math.PI / 2);
  const nose = add(
    snowman,
    geometry,
    standard(0xff7418, 0.65),
    0, HEAD.y, HEAD.r - 0.06
  );
  nose.rotation.set(0.04, -0.16, 0);
}

// 紺のシルクハット
{
  const hat = new THREE.Group();
  hat.position.set(0, HEAD.y + 0.41, 0);
  hat.rotation.z = -0.07;
  snowman.add(hat);

  const points = [
    [0, 0], [0.8, 0], [0.83, 0.008], [0.85, 0.035],
    [0.83, 0.065], [0.8, 0.073], [0.54, 0.075], [0.51, 0.085],
    [0.5, 0.115], [0.5, 0.14], [0.565, 0.88], [0.567, 0.91],
    [0.55, 0.94], [0.52, 0.95], [0, 0.95]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  add(
    hat,
    new THREE.LatheGeometry(points, 72),
    standard(0x203b87, 0.42)
  );
  add(
    hat,
    new THREE.CylinderGeometry(0.529, 0.513, 0.17, 72, 1, true),
    standard(0xe0b45c, 0.55),
    0, 0.21, 0
  );
}

// オレンジのマフラー
{
  const orange = standard(0xff7a1c, 0.9);
  const darkOrange = standard(0xd94e0b, 0.95);

  // 首に巻いた、ねじれのある布
  const wrap = new THREE.TorusGeometry(0.56, 0.16, 48, 160);
  const p = wrap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const u = Math.atan2(y, x);
    const v = Math.atan2(z, Math.hypot(x, y) - 0.56);
    const r = 0.16 * (1 + 0.065 * Math.cos(6 * v + 8 * u));
    const ring = 0.56 + r * Math.cos(v);
    p.setXYZ(i, Math.cos(u) * ring, Math.sin(u) * ring, r * Math.sin(v));
  }
  wrap.rotateX(Math.PI / 2);
  add(snowman, smooth(wrap), orange, 0, 3.17, 0);

  // 胴体の丸みに沿って垂れる布
  function hangingZ(x, y) {
    const body = Math.sqrt(Math.max(
      0,
      MIDDLE.r ** 2 - x * x - (y - MIDDLE.y) ** 2
    )) + 0.055;
    const free = 0.66;
    return 0.5 * (body + free + Math.sqrt((body - free) ** 2 + 0.006));
  }

  function drape(width, height, depth, x0, centerY, slant, material) {
    const geometry = new THREE.BoxGeometry(
      width, height, depth,
      8, Math.max(2, Math.ceil(height * 28)), 1
    );
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const y = centerY + position.getY(i);
      const x = x0 + position.getX(i) + (3.12 - y) * slant;
      position.setXYZ(i, x, y, hangingZ(x, y) + position.getZ(i));
    }
    geometry.computeVertexNormals();
    add(snowman, geometry, material);
  }

  function scarfTail(x, bottom, slant) {
    const top = 3.12;
    drape(0.27, top - bottom, 0.07, x, (top + bottom) / 2, slant, orange);
    for (const offset of [0.13, 0.25]) {
      drape(0.276, 0.05, 0.082, x, bottom + offset, slant, darkOrange);
    }
    for (let i = -3; i <= 3; i++) {
      drape(0.022, 0.13, 0.035, x + i * 0.039, bottom - 0.055, slant, orange);
    }
  }
  scarfTail(0.27, 2.03, 0.06);
  scarfTail(0.37, 2.3, 0.36);

  const knot = add(
    snowman,
    new THREE.SphereGeometry(0.18, 32, 24),
    orange,
    0.3, 3.12, 0.65
  );
  knot.scale.set(1, 0.92, 0.72);
  knot.rotation.z = -0.25;
}

// 枝の腕
{
  const wood = standard(0x865638, 0.95);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  for (const side of [-1, 1]) {
    const lift = side < 0 ? 0.12 : 0;
    const shoulder = v(side * 0.68, 2.65, 0.1);
    const elbow = v(side * 1.22, 2.88 + lift, 0.2);
    const wrist = v(side * 1.65, 3.2 + lift, 0.25);

    cylinderBetween(snowman, shoulder, elbow, 0.066, 0.052, wood);
    cylinderBetween(snowman, elbow, wrist, 0.052, 0.038, wood);

    for (const [dx, dy, dz] of [
      [0.3, 0.12, 0.05],
      [0.2, 0.32, 0.02],
      [-0.03, 0.32, 0.08]
    ]) {
      cylinderBetween(
        snowman,
        wrist,
        wrist.clone().add(v(side * dx, dy, dz)),
        0.032, 0.015, wood
      );
    }
    cylinderBetween(
      snowman,
      elbow,
      elbow.clone().add(v(side * 0.1, 0.27, 0.06)),
      0.034, 0.016, wood
    );
  }
}

// ---------- ランタン ----------
const lantern = new THREE.Group();
lantern.position.set(1.45, 0.01, 1.25);
lantern.rotation.y = 0.3;
lantern.scale.setScalar(1.15);
scene.add(lantern);

const metal = standard(0x9a6839, 0.38, { metalness: 0.45 });
const part = (geometry, material, x, y, z) =>
  add(lantern, geometry, material, x, y, z, false);

part(new THREE.CylinderGeometry(0.27, 0.31, 0.09, 40), metal, 0, 0.045, 0);
part(new THREE.CylinderGeometry(0.24, 0.27, 0.05, 40), metal, 0, 0.11, 0);
part(new THREE.CylinderGeometry(0.27, 0.27, 0.045, 40), metal, 0, 0.62, 0);
part(new THREE.CylinderGeometry(0.1, 0.32, 0.19, 40), metal, 0, 0.735, 0);
part(new THREE.CylinderGeometry(0.08, 0.1, 0.07, 32), metal, 0, 0.86, 0);
part(new THREE.TorusGeometry(0.13, 0.018, 12, 40), metal, 0, 0.98, 0);

for (let i = 0; i < 4; i++) {
  const angle = i * Math.PI / 2 + Math.PI / 4;
  part(
    new THREE.CylinderGeometry(0.018, 0.018, 0.5, 12),
    metal,
    Math.cos(angle) * 0.235, 0.37, Math.sin(angle) * 0.235
  );
}

part(
  new THREE.CylinderGeometry(0.085, 0.09, 0.15, 28),
  standard(0xffe4b0, 0.7, {
    emissive: 0xff8a2a,
    emissiveIntensity: 0.45
  }),
  0, 0.21, 0
);

const flame = part(
  new THREE.SphereGeometry(0.07, 28, 20),
  new THREE.MeshBasicMaterial({ color: 0xffc457, toneMapped: false }),
  0, 0.4, 0
);
flame.scale.y = 1.8;

const flameCore = part(
  new THREE.SphereGeometry(0.035, 20, 14),
  new THREE.MeshBasicMaterial({ color: 0xfff6cf, toneMapped: false }),
  0, 0.37, 0.045
);
flameCore.scale.y = 1.7;

part(
  new THREE.CylinderGeometry(0.21, 0.21, 0.47, 40, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0xffc56b,
    emissive: 0xff8420,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.22,
    roughness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  }),
  0, 0.37, 0
);

const lanternGlow = createGlow(0xff9a35, 0.62, 0.42);
lanternGlow.position.y = 0.4;
lantern.add(lanternGlow);

const lanternLight = new THREE.PointLight(0xff9b42, 4.5, 14, 1.4);
lanternLight.position.y = 0.42;
lanternLight.castShadow = true;
lanternLight.shadow.mapSize.set(1024, 1024);
lanternLight.shadow.camera.near = 0.1;
lanternLight.shadow.bias = -0.001;
lanternLight.shadow.normalBias = 0.03;
lantern.add(lanternLight);

// ---------- 画面サイズへの対応 ----------
function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const aspect = width / height;
  const halfFov = THREE.MathUtils.degToRad(BASE_FOV / 2);

  camera.aspect = aspect;
  // 縦長画面では視野を広げ、横幅が切れないようにする
  camera.fov = aspect < 1
    ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / aspect))
    : BASE_FOV;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();

// ---------- アニメーション ----------
renderer.setAnimationLoop((time) => {
  const t = time * 0.001;
  const flicker =
    1 + 0.055 * Math.sin(t * 7.3) + 0.035 * Math.sin(t * 12.7 + 1);

  lanternLight.intensity = 4.5 * flicker;
  lanternGlow.material.uniforms.uStrength.value = 0.42 * flicker;
  flame.scale.set(1, 1.8 * flicker, 1);
  flame.rotation.z = Math.sin(t * 4.1) * 0.06;

  controls.update();
  renderer.render(scene, camera);
});
