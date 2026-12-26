import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================
// 基本セットアップ
// ============================================================
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d18);
scene.fog = new THREE.FogExp2(0x0b1120, 0.018);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
camera.position.set(0.4, 0.95, 4.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.2;
controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI * 0.52;
controls.target.set(0, 0.62, 0);

// ============================================================
// 共通ユーティリティ
// ============================================================
// 球などの頂点を法線方向に微小に揺らし、毛並み的な有機表面にする
function jitter(geo, amt) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = (Math.sin(v.x * 19.1 + v.y * 7.3) * Math.cos(v.z * 13.7 + v.y * 5.1)) * 0.5
            + (Math.random() - 0.5) * 0.5;
    v.addScaledVector(n, d * amt);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================
// 毛皮マテリアル（sheen + フレネル輪郭光）
// ============================================================
const furMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a0a10,
  roughness: 0.82,
  metalness: 0.0,
  sheen: 1.0,
  sheenRoughness: 0.55,
  sheenColor: new THREE.Color(0x4a5a80),
});
furMat.onBeforeCompile = (shader) => {
  shader.fragmentShader =
    'uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;\n' +
    shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec3 nrm = normalize(vNormal);
        vec3 vd  = normalize(vViewPosition);
        float fres = pow(1.0 - clamp(dot(nrm, vd), 0.0, 1.0), uRimPower);
        totalEmissiveRadiance += uRimColor * fres * uRimStrength;
      }`
    );
  shader.uniforms.uRimColor = { value: new THREE.Color(0x9fc0ff) };
  shader.uniforms.uRimPower = { value: 2.6 };
  shader.uniforms.uRimStrength = { value: 0.95 };
};

const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x2a1822, roughness: 1.0 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0x271318, roughness: 0.6 });
const eyeMat = new THREE.MeshStandardMaterial({
  color: 0x3a2600, emissive: 0xffce4a, emissiveIntensity: 2.1, roughness: 0.3,
});
const pupilMat = new THREE.MeshStandardMaterial({ color: 0x050300, roughness: 0.4 });
const glintMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 1.6 });
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0x222222, emissive: 0xaab6d0, emissiveIntensity: 0.35, roughness: 0.5,
});

// ============================================================
// 猫の組み立て
// ============================================================
const cat = new THREE.Group();
scene.add(cat);

function furBall(r, sx, sy, sz, x, y, z) {
  const g = jitter(new THREE.SphereGeometry(r, 26, 18), 0.018);
  const m = new THREE.Mesh(g, furMat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// --- 胴体（胸・腹・腰）---
const body = new THREE.Group();
body.add(furBall(0.33, 1.65, 1.02, 1.0, 0.02, 0.55, 0));   // 胴
body.add(furBall(0.30, 1.0, 1.08, 1.02, -0.46, 0.56, 0));  // 腰（ハイ）
body.add(furBall(0.28, 1.0, 1.0, 1.0, 0.52, 0.56, 0));     // 胸・肩
body.add(furBall(0.17, 1.4, 1.0, 1.0, 0.78, 0.66, 0));     // 首の付け根
cat.add(body);

// --- 頭 ---
const head = new THREE.Group();
head.position.set(0.95, 0.80, 0);
const skull = furBall(0.25, 1.02, 0.96, 0.98, 0, 0, 0);
head.add(skull);
head.add(furBall(0.13, 1.1, 0.82, 0.95, 0.18, -0.07, 0));   // 鼻口（マズル）
head.add(furBall(0.10, 0.9, 1.0, 1.0, 0.05, -0.02, 0.17));  // 頬ふさ
head.add(furBall(0.10, 0.9, 1.0, 1.0, 0.05, -0.02, -0.17));
head.add(furBall(0.09, 1.0, 0.8, 1.0, 0.12, -0.2, 0));      // あご

// 耳
function makeEar(side) {
  const ear = new THREE.Group();
  const outer = new THREE.Mesh(jitter(new THREE.ConeGeometry(0.13, 0.26, 16), 0.01), furMat);
  outer.castShadow = true;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 14), innerEarMat);
  inner.position.set(0, -0.01, 0.03);
  ear.add(outer, inner);
  ear.position.set(-0.02, 0.23, 0.14 * side);
  ear.rotation.z = -0.18 * side;
  ear.rotation.x = -0.12;
  ear.rotation.y = 0.2 * side;
  return ear;
}
const earL = makeEar(1), earR = makeEar(-1);
head.add(earL, earR);

// 目（金色・スリット瞳孔・ハイライト）
function makeEye(side) {
  const g = new THREE.Group();
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 16), eyeMat);
  eye.scale.set(1.0, 0.8, 0.6);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), pupilMat);
  pupil.scale.set(0.28, 0.85, 0.5);
  pupil.position.z = 0.025;
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), glintMat);
  glint.position.set(0.02, 0.02, 0.05);
  g.add(eye, pupil, glint);
  g.position.set(0.19, 0.04, 0.13 * side);
  g.rotation.y = 0.5 * side;
  return g;
}
head.add(makeEye(1), makeEye(-1));

// 鼻
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.05, 4), noseMat);
nose.rotation.x = Math.PI;
nose.rotation.y = Math.PI / 4;
nose.position.set(0.31, -0.06, 0);
head.add(nose);

// ひげ
function addWhiskers(side) {
  const base = new THREE.Vector3(0.27, -0.05, 0.1 * side);
  const angs = [0.22, 0.0, -0.22];
  for (const a of angs) {
    const len = 0.42;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.004, len, 5), whiskerMat);
    w.position.copy(base).add(new THREE.Vector3(len * 0.5, Math.sin(a) * 0.12, len * 0.5 * side));
    w.rotation.z = Math.PI / 2;
    w.rotation.y = (-0.55 - a * 0.2) * side;
    w.rotation.x = a * 0.6;
    head.add(w);
  }
}
addWhiskers(1); addWhiskers(-1);
cat.add(head);

// ============================================================
// 脚（2関節IK）
// ============================================================
const L1 = 0.28, L2 = 0.28; // 上腿・下腿
function makeLeg(hipX, hipY, hipZ, bendDir, isFront) {
  const root = new THREE.Group();
  root.position.set(hipX, hipY, hipZ);

  const upper = new THREE.Group();
  const upperMesh = new THREE.Mesh(
    jitter(new THREE.CylinderGeometry(0.075, 0.055, L1, 12), 0.006), furMat);
  upperMesh.position.y = -L1 / 2;
  upperMesh.castShadow = true;
  upper.add(upperMesh);

  const knee = new THREE.Group();
  knee.position.y = -L1;
  const lowerMesh = new THREE.Mesh(
    jitter(new THREE.CylinderGeometry(0.05, 0.035, L2, 12), 0.006), furMat);
  lowerMesh.position.y = -L2 / 2;
  lowerMesh.castShadow = true;
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), furMat);
  paw.scale.set(1.25, 0.7, 1.0);
  paw.position.set(0.02, -L2, 0);
  paw.castShadow = true;
  knee.add(lowerMesh, paw);

  upper.add(knee);
  root.add(upper);
  cat.add(root);
  return { root, upper, knee, hipY, bendDir, isFront };
}

const legs = [
  makeLeg(0.50, 0.54, 0.17, -1, true),   // 前左
  makeLeg(0.50, 0.54, -0.17, -1, true),  // 前右
  makeLeg(-0.48, 0.56, 0.18, 1, false),  // 後左
  makeLeg(-0.48, 0.56, -0.18, 1, false), // 後右
];
const legPhase = [0.0, 0.5, 0.75, 0.25]; // 前左, 前右, 後左, 後右

function solveLeg(leg, tx, ty) {
  // 股関節ローカルで目標 (tx 前方, ty 下向きは負) に足先を合わせる
  const dist = Math.min(Math.hypot(tx, ty), L1 + L2 - 0.002);
  const D = (tx * tx + ty * ty - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const kRel = leg.bendDir * Math.acos(THREE.MathUtils.clamp(D, -1, 1));
  const u = Math.atan2(ty, tx) - Math.atan2(L2 * Math.sin(kRel), L1 + L2 * Math.cos(kRel));
  leg.upper.rotation.z = u + Math.PI / 2;
  leg.knee.rotation.z = kRel;
}

// ============================================================
// しっぽ（上向き・揺れる）
// ============================================================
const tailRoot = new THREE.Group();
tailRoot.position.set(-0.76, 0.6, 0);
tailRoot.rotation.z = 0.5; // 付け根は後方へ立ち上げ
cat.add(tailRoot);
const tailSegs = [];
const TN = 14;
let parent = tailRoot;
for (let i = 0; i < TN; i++) {
  const seg = new THREE.Group();
  if (i > 0) seg.position.y = 0.072;
  // 立ち上がってから先端で前へ巻く形
  const baseZ = i < TN * 0.55 ? -0.06 : 0.14;
  seg.rotation.z = baseZ;
  const r = 0.052 * (1 - i / (TN + 2));
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.85, r, 0.072, 10), furMat);
  mesh.position.y = 0.036;
  mesh.castShadow = true;
  seg.add(mesh);
  parent.add(seg);
  parent = seg;
  tailSegs.push({ seg, baseZ });
}

// ============================================================
// 塀・屋根・空・月・星
// ============================================================
// 塀（猫が歩く上面 y=0）
const wallMat = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.95 });
const wall = new THREE.Mesh(new THREE.BoxGeometry(400, 4, 1.1), wallMat);
wall.position.set(0, -2.0, 0);
wall.receiveShadow = true;
scene.add(wall);
const coping = new THREE.Mesh(new THREE.BoxGeometry(400, 0.12, 1.3),
  new THREE.MeshStandardMaterial({ color: 0x343a47, roughness: 0.9 }));
coping.position.set(0, -0.06, 0);
coping.receiveShadow = true;
scene.add(coping);

// 背景の屋根群（シルエット、スクロールしてリサイクル）
const roofMat = new THREE.MeshStandardMaterial({ color: 0x141926, roughness: 1.0 });
const roofs = [];
const ROOF_SPACING = 3.0, ROOF_N = 20;
const roofSpan = ROOF_SPACING * ROOF_N;
for (let i = 0; i < ROOF_N; i++) {
  const g = new THREE.Group();
  const w = 1.6 + Math.random() * 1.0;
  const h = 0.6 + Math.random() * 0.9;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), roofMat);
  base.position.y = h / 2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, w * 0.6, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + w * 0.3;
  g.add(base, roof);
  g.position.set((i - ROOF_N / 2) * ROOF_SPACING + (Math.random() - 0.5), -3.0, -6 - Math.random() * 4);
  g.castShadow = false;
  scene.add(g);
  roofs.push(g);
}

// 空・星・月（カメラに追従する sky グループ）
const sky = new THREE.Group();
scene.add(sky);

const domeMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x05070f) }, bot: { value: new THREE.Color(0x1b2c4a) } },
  vertexShader: `varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
  fragmentShader: `varying float h; uniform vec3 top; uniform vec3 bot;
    void main(){ gl_FragColor = vec4(mix(bot, top, clamp(h*1.2+0.15,0.0,1.0)), 1.0);} `,
});
sky.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), domeMat));

// 星
const starN = 900, starPos = new Float32Array(starN * 3);
for (let i = 0; i < starN; i++) {
  const u = Math.random(), v = Math.random() * 0.75 + 0.05;
  const th = u * Math.PI * 2, ph = Math.acos(1 - 2 * v * 0.5);
  const R = 90;
  starPos[i * 3] = R * Math.sin(ph) * Math.cos(th);
  starPos[i * 3 + 1] = R * Math.cos(ph);
  starPos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
  color: 0xdfe8ff, size: 0.28, sizeAttenuation: true, transparent: true, opacity: 0.9, fog: false,
}));
sky.add(stars);

// 満月（本体 + グロー）
const moon = new THREE.Group();
moon.position.set(-2.2, 3.1, -22);
const moonCore = new THREE.Mesh(new THREE.SphereGeometry(2.1, 48, 32),
  new THREE.MeshBasicMaterial({ color: 0xf4f1dc, fog: false }));
moon.add(moonCore);
for (let i = 1; i <= 3; i++) {
  const glow = new THREE.Mesh(new THREE.SphereGeometry(2.1 + i * 1.3, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xaecbff, transparent: true, opacity: 0.16 / i,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
  moon.add(glow);
}
sky.add(moon);

// ============================================================
// 照明
// ============================================================
const hemi = new THREE.HemisphereLight(0x5577aa, 0x0a0a12, 0.45);
scene.add(hemi);

const moonLight = new THREE.DirectionalLight(0xbcd2ff, 2.2); // 背後やや上からの月光
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.radius = 5;
moonLight.shadow.bias = -0.0008;
const sc = moonLight.shadow.camera;
sc.left = -2.2; sc.right = 2.2; sc.top = 2.2; sc.bottom = -2.2; sc.near = 0.5; sc.far = 14;
scene.add(moonLight);
scene.add(moonLight.target);

const key = new THREE.DirectionalLight(0x8ea6d8, 0.3); // 控えめの正面フィル
key.position.set(3, 2, 5);
scene.add(key);

// ============================================================
// アニメーション
// ============================================================
const clock = new THREE.Clock();
const P = 1.15, duty = 0.68, stride = 0.46, lift = 0.11;
const v = stride / (duty * P); // 接地中に足が世界で静止するよう前進速度を決める
let catX = 0;

function footTarget(phase) {
  let tx, ly;
  if (phase < duty) {
    const s = phase / duty;         // 接地：前→後へ
    tx = stride / 2 - stride * s;
    ly = 0;
  } else {
    const s = (phase - duty) / (1 - duty); // 遊脚：後→前、持ち上げ
    tx = -stride / 2 + stride * s;
    ly = Math.sin(Math.PI * s) * lift;
  }
  return { tx, ly };
}

function resize() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const prevX = catX;
  catX += v * dt;
  cat.position.x = catX;

  const gPhase = (t / P) % 1;

  // 4脚IK
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const ph = (gPhase + legPhase[i]) % 1;
    const { tx, ly } = footTarget(ph);
    solveLeg(leg, tx, -(leg.hipY) + ly);
  }

  // 胴の上下バウンス＆わずかな前後ピッチ
  const bob = Math.sin(gPhase * Math.PI * 4) * 0.012;
  body.position.y = bob;
  body.rotation.z = Math.sin(gPhase * Math.PI * 2) * 0.012;

  // 頭の微揺れ・見回し
  head.position.y = 0.80 + bob + Math.sin(t * 1.3) * 0.006;
  head.rotation.y = Math.sin(t * 0.5) * 0.12;
  head.rotation.z = Math.sin(t * 0.9) * 0.03;

  // 耳のピクつき
  const tw = Math.max(0, Math.sin(t * 2.2)) * Math.max(0, Math.sin(t * 0.47)) * 0.25;
  earL.rotation.z = -0.18 + tw;
  earR.rotation.z = 0.18 - tw * 0.6;

  // しっぽ：上向きを保ちつつ揺れる
  for (let i = 0; i < tailSegs.length; i++) {
    const s = tailSegs[i];
    const k = i / tailSegs.length;
    s.seg.rotation.z = s.baseZ + Math.sin(t * 2.0 - i * 0.35) * 0.045 * (0.3 + k);
    s.seg.rotation.x = Math.sin(t * 1.4 - i * 0.3) * 0.07 * (0.2 + k);
  }

  // 月光（影）を猫に追従
  moonLight.position.set(catX - 2.4, 4.2, -3.2);
  moonLight.target.position.set(catX, 0.4, 0);

  // 空・星・月はカメラ/猫に追従（無限の夜空）
  sky.position.x = catX;

  // 屋根は世界固定でスクロール→端でリサイクル
  for (const g of roofs) {
    if (g.position.x < catX - roofSpan / 2) g.position.x += roofSpan;
  }

  // カメラは前進分だけ平行移動して猫を画面中央に保つ（ユーザー操作は維持）
  const dx = catX - prevX;
  camera.position.x += dx;
  controls.target.set(catX, 0.62, 0);

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
