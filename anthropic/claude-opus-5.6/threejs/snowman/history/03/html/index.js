import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------
// 基本設定
// ---------------------------------------------------------------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
canvas.style.display = 'block';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d3b60);

const BASE_FOV = 35;
const CAMERA_DISTANCE = 9;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 60);
const target = new THREE.Vector3(0, -0.42, 0);
camera.position
  .setFromSphericalCoords(CAMERA_DISTANCE, THREE.MathUtils.degToRad(82), 0.2)
  .add(target);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(target);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 5;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.53;
controls.update();

// ---------------------------------------------------------------
// ライト
// ---------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x58739c, 1.35));

const keyLight = new THREE.DirectionalLight(0xfff0dc, 2.1);
keyLight.position.set(-4, 7, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
Object.assign(keyLight.shadow.camera, {
  left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22,
});
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x86b8ff, 1.3);
rimLight.position.set(5, 3, -5);
scene.add(rimLight);

// ---------------------------------------------------------------
// 材質と補助関数
// ---------------------------------------------------------------
const standard = (color, roughness = 0.8, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const snowMat = standard(0xf5f9ff, 0.9);
const coalMat = standard(0x11131a, 0.35);
const carrotMat = standard(0xff7614, 0.65);
const carrotLineMat = standard(0xd45508, 0.75);
const branchMat = standard(0x68401f, 0.95);
const redMat = standard(0xd9161e, 0.38);
const darkRedMat = standard(0xb20d16, 0.42);
const metalMat = standard(0xb9c2cc, 0.35, 0.3);
const scarfMat = standard(0x16877f, 0.9);
const brassMat = standard(0xd9a441, 0.35, 0.3);

function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addRing(parent, radius, tube, material, y) {
  const ring = addMesh(parent, new THREE.TorusGeometry(radius, tube, 16, 96), material, 0, y, 0);
  ring.rotation.x = Math.PI / 2;
  return ring;
}

function addBranch(parent, from, to, startRadius, endRadius) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a);
  const length = direction.length();
  const mesh = addMesh(
    parent,
    new THREE.CylinderGeometry(endRadius, startRadius, length, 10),
    branchMat
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  addMesh(parent, new THREE.SphereGeometry(endRadius, 10, 8), branchMat, ...to);
}

// 方位角と仰角から、球面上の位置を求める
function onSphere(radius, azimuth, elevation) {
  return [
    radius * Math.sin(azimuth) * Math.cos(elevation),
    radius * Math.sin(elevation),
    radius * Math.cos(azimuth) * Math.cos(elevation),
  ];
}

// ---------------------------------------------------------------
// 木の台座（木目は頂点カラーで表現）
// ---------------------------------------------------------------
const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
const woodDark = new THREE.Color(0x6b3516);
const woodLight = new THREE.Color(0xa9602c);

function paintWood(geometry, offsetY) {
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) + offsetY;
    const angle = Math.atan2(position.getZ(i), x);
    const wave = Math.sin(
      y * 42 + Math.sin(angle * 3) * 1.8 + Math.sin(angle * 7 + y * 5) * 0.7
    );
    color.lerpColors(woodDark, woodLight, 0.5 + wave * 0.5).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const pedestal = new THREE.Group();
scene.add(pedestal);

function addWoodCylinder(topRadius, bottomRadius, bottomY, topY) {
  const height = topY - bottomY;
  const y = (topY + bottomY) / 2;
  const geometry = new THREE.CylinderGeometry(
    topRadius, bottomRadius, height, 160, Math.ceil(height / 0.015)
  );
  addMesh(pedestal, paintWood(geometry, y), woodMat, 0, y, 0);
}

function addWoodRing(radius, tube, y) {
  const geometry = new THREE.TorusGeometry(radius, tube, 16, 160);
  geometry.rotateX(Math.PI / 2);
  addMesh(pedestal, paintWood(geometry, y), woodMat, 0, y, 0);
}

addWoodCylinder(1.78, 1.78, -2.35, -2.09);
addWoodRing(1.77, 0.05, -2.29);
addWoodRing(1.77, 0.05, -2.14);
addWoodCylinder(1.6, 1.7, -2.09, -1.59);
addWoodCylinder(1.65, 1.65, -1.6, -1.43);
addWoodRing(1.64, 0.05, -1.54);
addWoodRing(1.64, 0.05, -1.48);
addRing(pedestal, 1.45, 0.05, brassMat, -1.41);

// 台座の下に落ちる影
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.ShadowMaterial({ color: 0x061120, opacity: 0.38 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = -2.355;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// ---------------------------------------------------------------
// ガラス球の中の雪原
// ---------------------------------------------------------------
const groundProfile = [
  [1.27, -1.5], [1.42, -1.36], [1.53, -1.23], [1.48, -1.18],
  [1.3, -1.15], [0.9, -1.1], [0.4, -1.06], [0, -1.05],
].map(([x, y]) => new THREE.Vector2(x, y));
addMesh(scene, new THREE.LatheGeometry(groundProfile, 96), snowMat);

// ---------------------------------------------------------------
// 雪だるま
// ---------------------------------------------------------------
const snowman = new THREE.Group();
snowman.scale.setScalar(1.15);
snowman.position.y = 0.1575; // 拡大しても足元が雪面に合う高さ
scene.add(snowman);

const BODY_RADIUS = 0.72;
const BODY_Y = -0.5;
const BODY_SCALE_Y = 0.9;
const HEAD_RADIUS = 0.52;

const body = addMesh(
  snowman, new THREE.SphereGeometry(BODY_RADIUS, 64, 48), snowMat, 0, BODY_Y, 0
);
body.scale.y = BODY_SCALE_Y;

function bodySurfaceZ(x, y) {
  const dy = (y - BODY_Y) / BODY_SCALE_Y;
  return Math.sqrt(Math.max(0, BODY_RADIUS ** 2 - x * x - dy * dy));
}

const head = new THREE.Group();
head.position.y = 0.5;
snowman.add(head);
addMesh(head, new THREE.SphereGeometry(HEAD_RADIUS, 64, 48), snowMat);

// 黒い目と小さなハイライト
const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (const side of [-1, 1]) {
  const [x, y, z] = onSphere(0.51, side * 0.37, 0.18);
  const eye = addMesh(head, new THREE.SphereGeometry(0.064, 24, 18), coalMat, x, y, z);
  eye.scale.y = 1.12;
  const glint = addMesh(
    head, new THREE.SphereGeometry(0.014, 12, 8), glintMat,
    x - 0.018, y + 0.027, z + 0.056
  );
  glint.castShadow = false;
}

// にんじんの鼻
const nose = new THREE.Group();
nose.position.set(0, -0.015, 0.47);
nose.rotation.x = -0.05;
head.add(nose);

const noseLength = 0.5;
const noseRadius = 0.088;
const carrotGeometry = new THREE.ConeGeometry(noseRadius, noseLength, 32);
carrotGeometry.rotateX(Math.PI / 2);
addMesh(nose, carrotGeometry, carrotMat, 0, 0, noseLength / 2);
for (const z of [0.13, 0.23, 0.33]) {
  const radius = noseRadius * (1 - z / noseLength);
  addMesh(nose, new THREE.TorusGeometry(radius, 0.004, 8, 32), carrotLineMat, 0, 0, z);
}

// 笑った口
for (let i = 0; i < 7; i++) {
  const u = i / 3 - 1;
  const position = onSphere(0.515, u * 0.43, -0.5 + u * u * 0.2);
  addMesh(head, new THREE.SphereGeometry(0.025, 16, 12), coalMat, ...position);
}

// 逆さにかぶった赤いバケツ
const bucket = new THREE.Group();
bucket.rotation.set(-0.06, 0, -0.09);
head.add(bucket);
addMesh(bucket, new THREE.CylinderGeometry(0.34, 0.46, 0.55, 64), redMat, 0, 0.555, 0);
addRing(bucket, 0.462, 0.032, redMat, 0.285);
addRing(bucket, 0.425, 0.012, darkRedMat, 0.44);
addRing(bucket, 0.36, 0.012, darkRedMat, 0.74);
addRing(bucket, 0.332, 0.02, redMat, 0.825);

for (const side of [-1, 1]) {
  addMesh(bucket, new THREE.SphereGeometry(0.043, 20, 14), metalMat, side * 0.485, 0.32, 0);
}
const handle = addMesh(
  bucket, new THREE.TorusGeometry(0.49, 0.014, 10, 64, Math.PI), metalMat, 0, 0.32, 0
);
handle.scale.y = 1.25;
handle.rotation.x = -1.92;

// マフラー
const scarf = addRing(snowman, 0.36, 0.085, scarfMat, 0.08);
scarf.scale.z = 0.9;

const tailGeometry = new THREE.BoxGeometry(0.16, 0.44, 0.05, 6, 20, 2);
const tailPosition = tailGeometry.attributes.position;
for (let i = 0; i < tailPosition.count; i++) {
  const y = tailPosition.getY(i) - 0.16;
  const x = tailPosition.getX(i) + 0.21 - y * 0.12;
  tailPosition.setXYZ(i, x, y, bodySurfaceZ(x, y) + tailPosition.getZ(i) + 0.022);
}
tailGeometry.computeVertexNormals();
addMesh(snowman, tailGeometry, scarfMat);

// 胴体のボタン
for (const y of [-0.2, -0.43, -0.66]) {
  const button = addMesh(
    snowman, new THREE.SphereGeometry(0.047, 20, 14), coalMat, 0, y, bodySurfaceZ(0, y)
  );
  button.scale.z = 0.7;
}

// 枝の腕
for (const side of [-1, 1]) {
  const lift = side === 1 ? 0.1 : 0;
  const elbow = [side * 0.94, -0.06 + lift * 0.4, 0.1];
  const wrist = [side * 1.18, 0.2 + lift, 0.14];
  addBranch(snowman, [side * 0.58, -0.28, 0.06], elbow, 0.041, 0.033);
  addBranch(snowman, elbow, wrist, 0.033, 0.024);
  addBranch(snowman, wrist, [side * 1.22, 0.42 + lift, 0.13], 0.021, 0.01);
  addBranch(snowman, wrist, [side * 1.36, 0.31 + lift, 0.17], 0.02, 0.01);
  addBranch(snowman, wrist, [side * 1.06, 0.38 + lift, 0.18], 0.018, 0.009);
  addBranch(snowman, elbow, [side * 1.13, -0.04 + lift, 0.2], 0.02, 0.009);
}

// ---------------------------------------------------------------
// 透明なガラス球（輪郭の反射とハイライトは計算で表現）
// ---------------------------------------------------------------
const glassGeometry = new THREE.SphereGeometry(
  2, 128, 80, 0, Math.PI * 2, 0, Math.acos(-0.735)
);

function createGlass(side, strength, highlight, renderOrder) {
  const material = new THREE.ShaderMaterial({
    side,
    transparent: true,
    depthWrite: false,
    uniforms: {
      strength: { value: strength },
      highlight: { value: highlight },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vToCamera;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalMatrix * normal;
        vToCamera = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float strength;
      uniform float highlight;
      varying vec3 vNormalView;
      varying vec3 vToCamera;
      void main() {
        vec3 n = normalize(vNormalView);
        float facing = abs(dot(n, normalize(vToCamera)));
        float fresnel = pow(1.0 - facing, 3.0);

        float radius = length(n.xy);
        vec2 direction = n.xy / max(radius, 0.001);
        float arc = smoothstep(0.80, 0.83, radius)
          * (1.0 - smoothstep(0.87, 0.90, radius))
          * smoothstep(0.90, 0.96, dot(direction, normalize(vec2(-0.8, 0.6))));
        float spot = smoothstep(0.994, 0.997, dot(n, normalize(vec3(-0.40, 0.74, 0.54))));
        float shine = max(arc * 0.55, spot * 0.65) * highlight;

        float alpha = clamp((0.025 + fresnel * 0.65) * strength + shine, 0.0, 0.9);
        vec3 color = mix(vec3(0.55, 0.78, 1.0), vec3(1.0), clamp(fresnel + shine, 0.0, 1.0));
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(glassGeometry, material);
  mesh.renderOrder = renderOrder;
  scene.add(mesh);
}

createGlass(THREE.BackSide, 0.35, 0, 1);
createGlass(THREE.FrontSide, 1, 1, 2);

// ---------------------------------------------------------------
// 舞う雪
// ---------------------------------------------------------------
const FLAKE_COUNT = 280;
const SNOW_TOP = 1.8;
const SNOW_BOTTOM = -1.12;
const flakeMesh = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(1, 1),
  new THREE.MeshBasicMaterial({ color: 0xf6faff }),
  FLAKE_COUNT
);
flakeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
flakeMesh.frustumCulled = false;
scene.add(flakeMesh);

const flakes = Array.from({ length: FLAKE_COUNT }, () => ({
  y: THREE.MathUtils.lerp(SNOW_BOTTOM, SNOW_TOP, Math.random()),
  angle: Math.random() * Math.PI * 2,
  spread: Math.sqrt(Math.random()),
  fall: THREE.MathUtils.randFloat(0.1, 0.25),
  spin: THREE.MathUtils.randFloat(0.08, 0.26),
  phase: Math.random() * Math.PI * 2,
  size: THREE.MathUtils.randFloat(0.011, 0.026),
}));
const flakeTransform = new THREE.Object3D();

function updateSnow(delta, time) {
  flakes.forEach((flake, i) => {
    flake.y -= flake.fall * delta;
    flake.angle += flake.spin * delta;
    if (flake.y < SNOW_BOTTOM) {
      flake.y = SNOW_TOP;
      flake.angle = Math.random() * Math.PI * 2;
      flake.spread = Math.sqrt(Math.random());
    }

    // 常にガラスの内側、かつ雪だるまの外側を通す
    const outer = Math.sqrt(1.88 ** 2 - flake.y ** 2);
    const inner = 0.85 * (1 - THREE.MathUtils.smoothstep(flake.y, 1.4, 1.8));
    const radius = THREE.MathUtils.lerp(inner, outer, flake.spread);
    const angle = flake.angle + Math.sin(time * 0.8 + flake.phase) * 0.12;

    flakeTransform.position.set(Math.cos(angle) * radius, flake.y, Math.sin(angle) * radius);
    flakeTransform.scale.setScalar(flake.size);
    flakeTransform.updateMatrix();
    flakeMesh.setMatrixAt(i, flakeTransform.matrix);
  });
  flakeMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------
// リサイズとアニメーション
// ---------------------------------------------------------------
function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  camera.aspect = width / height;

  // 縦長の画面では画角を広げ、左右が切れないようにする
  const fit = Math.min(1, camera.aspect / 0.8);
  const halfFov = THREE.MathUtils.degToRad(BASE_FOV / 2);
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / fit));
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05);
  updateSnow(delta, clock.elapsedTime);
  controls.update();
  renderer.render(scene, camera);
});
