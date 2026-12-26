import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ====== 基本セットアップ ======
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();

// sRGB 指定で色を作るヘルパ（テクスチャは使わず頂点カラー／マテリアル色のみ）
const col = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

scene.background = col(0.70, 0.83, 0.93);
scene.fog = new THREE.Fog(scene.background, 7, 22);

// 正方形の初期画面を想定した三分の一前方・やや上からの構図
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(1.55, 1.12, 2.35);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 0.55, 0);
controls.minDistance = 1.3;
controls.maxDistance = 7;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// ====== ライティング（日なた）======
const hemi = new THREE.HemisphereLight(col(0.78, 0.86, 1.0), col(0.42, 0.37, 0.28), 0.55);
scene.add(hemi);

// 太陽は前方やや右・高い位置から → 顔が順光になる（庭は背面 -Z）
const sun = new THREE.DirectionalLight(col(1.0, 0.96, 0.84), 2.7);
sun.position.set(3.6, 5.2, 3.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 20;
sun.shadow.camera.left = -3;
sun.shadow.camera.right = 3;
sun.shadow.camera.top = 3;
sun.shadow.camera.bottom = -3;
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.02;
sun.target.position.set(0, 0.45, 0);
scene.add(sun);
scene.add(sun.target);

const fill = new THREE.DirectionalLight(col(0.55, 0.65, 0.85), 0.35);
fill.position.set(-3, 2.5, 1.5);
scene.add(fill);

// ====== ジオメトリ着色ヘルパ ======
function paintGeometry(geo, toneFn) {
  const pos = geo.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(toneFn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}
function solidColor(geo, color) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i*3]=color.r; arr[i*3+1]=color.g; arr[i*3+2]=color.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

// 茶トラの毛色パターン（ux,uy,uz は単位球座標 / +Z が前）
const C_ORANGE = col(0.80, 0.45, 0.19);
const C_DARK   = col(0.50, 0.26, 0.10);
const C_CREAM  = col(0.96, 0.91, 0.80);

function bodyTone(ux, uy, uz) {
  const c = C_ORANGE.clone();
  const band = Math.sin(uz * 8.5 + Math.sin(ux * 5.0) * 0.5);
  if (uy > -0.15 && band > 0.30) c.copy(C_DARK);
  const belly = THREE.MathUtils.clamp((-uy - 0.1) / 0.6, 0, 1);
  c.lerp(C_CREAM, belly * 0.9);
  if (uz > 0.55) c.lerp(C_CREAM, 0.35);      // 胸元
  return c;
}
function headTone(ux, uy, uz) {
  const c = C_ORANGE.clone();
  if (uy > 0.18 && uz > 0.05) {              // 額の "M" 字縞
    if (Math.abs(Math.sin(ux * 10.0)) > 0.55) c.copy(C_DARK);
  }
  if (uy < 0.02 && uz > 0.22) c.lerp(C_CREAM, 0.75); // 口まわり・頬
  return c;
}

const catMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.0 });

// ====== 毛並み（インスタンス化した極小コーン）======
function addFur(group, cx, cy, cz, sx, sy, sz, count, len, toneFn) {
  const g = new THREE.ConeGeometry(0.014, len, 4);
  g.translate(0, len / 2, 0);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.0 });
  const inst = new THREE.InstancedMesh(g, m, count);
  inst.castShadow = false;
  inst.receiveShadow = false;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const nrm = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const color = new THREE.Color();
  let placed = 0;
  const gold = Math.PI * (1 + Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const k = i + 0.5;
    const phi = Math.acos(1 - 2 * k / count);
    const theta = gold * k;
    const ux = Math.sin(phi) * Math.cos(theta);
    const uy = Math.cos(phi);
    const uz = Math.sin(phi) * Math.sin(theta);
    if (uy < -0.45) continue;                // 腹側には生やさない
    nrm.set(ux / (sx * sx), uy / (sy * sy), uz / (sz * sz)).normalize();
    nrm.z -= 0.25; nrm.y += 0.05; nrm.normalize(); // 後方へ寝かせる
    q.setFromUnitVectors(up, nrm);
    dummy.position.set(cx + ux * sx, cy + uy * sy, cz + uz * sz);
    dummy.quaternion.copy(q);
    dummy.scale.set(1, 0.8 + Math.random() * 0.5, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    color.copy(toneFn(ux, uy, uz));
    color.offsetHSL(0, 0, (Math.random() - 0.5) * 0.06);
    inst.setColorAt(placed, color);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);
  return inst;
}

// ====== 猫 ======
const catGroup = new THREE.Group();
scene.add(catGroup);

// 胴（香箱 = 丸い食パン型）
const bodyGroup = new THREE.Group();
bodyGroup.position.set(0, 0.47, 0);
catGroup.add(bodyGroup);

const BX = 0.52, BY = 0.42, BZ = 0.70;
const bodyGeo = new THREE.SphereGeometry(1, 64, 48);
paintGeometry(bodyGeo, bodyTone);
const bodyMesh = new THREE.Mesh(bodyGeo, catMat);
bodyMesh.scale.set(BX, BY, BZ);
bodyMesh.castShadow = true;
bodyMesh.receiveShadow = true;
bodyGroup.add(bodyMesh);
addFur(bodyGroup, 0, 0, 0, BX, BY, BZ, 1500, 0.055, bodyTone);

// 後脚の盛り上がり（左右）
function haunch(sign) {
  const g = new THREE.SphereGeometry(1, 28, 20);
  paintGeometry(g, bodyTone);
  const m = new THREE.Mesh(g, catMat);
  m.scale.set(0.27, 0.30, 0.36);
  m.position.set(sign * 0.34, -0.02, -0.26);
  m.castShadow = true; m.receiveShadow = true;
  bodyGroup.add(m);
}
haunch(1); haunch(-1);

// 前足（香箱に折り込んだ爪先の膨らみ・白いソックス）
function paw(sign) {
  const g = new THREE.SphereGeometry(1, 20, 16);
  solidColor(g, C_CREAM);
  const m = new THREE.Mesh(g, catMat);
  m.scale.set(0.12, 0.08, 0.2);
  m.position.set(sign * 0.17, -0.33, 0.44);
  m.castShadow = true; m.receiveShadow = true;
  bodyGroup.add(m);
}
paw(1); paw(-1);

// 尾（右の脇腹に沿って巻く）
const tailGroup = new THREE.Group();
bodyGroup.add(tailGroup);
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.00, -0.14, -0.66),
  new THREE.Vector3(0.32, -0.18, -0.52),
  new THREE.Vector3(0.50, -0.10, -0.15),
  new THREE.Vector3(0.52, -0.02, 0.22),
  new THREE.Vector3(0.42, 0.04, 0.48),
  new THREE.Vector3(0.22, 0.06, 0.60),
]);
const TSEG = 90, TRAD = 12;
const tailGeo = new THREE.TubeGeometry(tailCurve, TSEG, 0.082, TRAD, false);
{
  const pos = tailGeo.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const seg = Math.floor(i / (TRAD + 1));
    const u = seg / TSEG;
    c.copy(C_ORANGE);
    if (Math.sin(u * 42) > 0.3) c.copy(C_DARK);  // 縞の輪
    if (u > 0.9) c.copy(C_DARK);                  // 尾の先
    arr[i*3]=c.r; arr[i*3+1]=c.g; arr[i*3+2]=c.b;
  }
  tailGeo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}
const tailMesh = new THREE.Mesh(tailGeo, catMat);
tailMesh.castShadow = true;
tailGroup.add(tailMesh);

// 頭
const headGroup = new THREE.Group();
headGroup.position.set(0, 0.66, 0.50);
catGroup.add(headGroup);

const HX = 0.33, HY = 0.31, HZ = 0.31;
const headGeo = new THREE.SphereGeometry(1, 56, 42);
paintGeometry(headGeo, headTone);
const headMesh = new THREE.Mesh(headGeo, catMat);
headMesh.scale.set(HX, HY, HZ);
headMesh.castShadow = true; headMesh.receiveShadow = true;
headGroup.add(headMesh);
addFur(headGroup, 0, 0, 0, HX, HY, HZ, 520, 0.04, headTone);

// あご・ほお（少し前へ）
const muzzleGeo = new THREE.SphereGeometry(1, 28, 20);
solidColor(muzzleGeo, C_CREAM);
const muzzle = new THREE.Mesh(muzzleGeo, catMat);
muzzle.scale.set(0.16, 0.11, 0.12);
muzzle.position.set(0, -0.11, 0.26);
muzzle.castShadow = true;
headGroup.add(muzzle);

// 耳（外=茶 / 内=ピンク）
const innerMat = new THREE.MeshStandardMaterial({ color: col(0.85, 0.55, 0.52), roughness: 0.8 });
function makeEar(sign) {
  const ear = new THREE.Group();
  const og = new THREE.ConeGeometry(0.13, 0.26, 20);
  const c = new THREE.Color();
  const arr = new Float32Array(og.attributes.position.count * 3);
  for (let i = 0; i < og.attributes.position.count; i++) {
    const y = og.attributes.position.getY(i);
    c.copy(y > 0.06 ? C_DARK : C_ORANGE);   // 先端が濃い
    arr[i*3]=c.r; arr[i*3+1]=c.g; arr[i*3+2]=c.b;
  }
  og.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  const outer = new THREE.Mesh(og, catMat);
  outer.castShadow = true;
  ear.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 16), innerMat);
  inner.position.set(0, -0.01, 0.045);
  ear.add(inner);
  ear.position.set(sign * 0.18, 0.26, -0.01);
  ear.rotation.z = sign * -0.28;
  ear.rotation.x = -0.12;
  headGroup.add(ear);
  return ear;
}
const earR = makeEar(1);
const earL = makeEar(-1);

// 目（日なたでうっすら細める・琥珀色＋縦スリット瞳孔）
function makeEye(sign) {
  const eye = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 16),
    new THREE.MeshStandardMaterial({ color: col(0.80, 0.62, 0.16), roughness: 0.3, emissive: col(0.12,0.09,0.0) })
  );
  ball.scale.set(0.075, 0.05, 0.03);
  eye.add(ball);
  const pupil = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.055, 0.01),
    new THREE.MeshStandardMaterial({ color: col(0.03,0.03,0.03), roughness: 0.4 })
  );
  pupil.position.set(0, 0, 0.025);
  eye.add(pupil);
  eye.position.set(sign * 0.135, 0.05, 0.255);
  eye.rotation.y = sign * -0.25;
  headGroup.add(eye);
  return eye;
}
const eyeR = makeEye(1);
const eyeL = makeEye(-1);

// 鼻
const nose = new THREE.Mesh(
  new THREE.SphereGeometry(1, 16, 12),
  new THREE.MeshStandardMaterial({ color: col(0.88, 0.45, 0.45), roughness: 0.5 })
);
nose.scale.set(0.035, 0.025, 0.025);
nose.position.set(0, -0.02, 0.32);
headGroup.add(nose);

// ひげ（細いテーパー円柱）
const whiskGeo = new THREE.CylinderGeometry(0.0015, 0.004, 0.34, 6);
whiskGeo.translate(0, 0.17, 0);
const whiskMat = new THREE.MeshStandardMaterial({ color: col(0.95, 0.94, 0.9), roughness: 0.6 });
function addWhisker(sign, up, fwd) {
  const w = new THREE.Mesh(whiskGeo, whiskMat);
  w.position.set(sign * 0.08, -0.05, 0.27);
  w.rotation.z = sign * (-Math.PI / 2) + sign * up;
  w.rotation.y = sign * fwd;
  headGroup.add(w);
}
[-0.18, 0.02, 0.2].forEach((u, i) => { addWhisker(1, u, 0.35 - i * 0.12); addWhisker(-1, u, 0.35 - i * 0.12); });

// ====== 縁側（板の間）======
const deck = new THREE.Group();
scene.add(deck);
for (let z = -1.0; z <= 2.0; z += 0.36) {
  const shade = 0.5 + Math.random() * 0.12;
  const plank = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.12, 0.33),
    new THREE.MeshStandardMaterial({ color: col(0.62 * shade + 0.2, 0.42 * shade + 0.14, 0.24 * shade + 0.07), roughness: 0.75 })
  );
  plank.position.set(0, -0.06, z);
  plank.receiveShadow = true;
  plank.castShadow = false;
  deck.add(plank);
}

// 青い座布団
const zabuton = new THREE.Group();
zabuton.position.set(0, 0.0, 0.05);
scene.add(zabuton);
const zMat = new THREE.MeshStandardMaterial({ color: col(0.18, 0.32, 0.62), roughness: 0.9 });
const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.15), zMat);
cushion.position.y = 0.1;
cushion.castShadow = true;
cushion.receiveShadow = true;
zabuton.add(cushion);
// 四隅のふくらみと中央のとじ
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const corner = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), zMat);
  corner.scale.set(1, 0.7, 1);
  corner.position.set(sx * 0.68, 0.1, sz * 0.56);
  corner.castShadow = true; corner.receiveShadow = true;
  zabuton.add(corner);
}
const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10),
  new THREE.MeshStandardMaterial({ color: col(0.9, 0.85, 0.5), roughness: 0.6 }));
tuft.position.set(0, 0.2, 0.05);
zabuton.add(tuft);

// 接地影（柔らかい黒い円盤を重ねる）
function contactShadow(x, z, r, op) {
  for (let i = 0; i < 3; i++) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(r * (1 - i * 0.18), 32),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: op, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.202 + i * 0.001, z);
    zabuton.add(disc);
  }
}
contactShadow(0, 0.05, 0.55, 0.12);

// ====== 湯のみ ======
const cup = new THREE.Group();
cup.position.set(0.86, 0, 0.42);
scene.add(cup);
const cupMat = new THREE.MeshStandardMaterial({ color: col(0.45, 0.55, 0.58), roughness: 0.4, metalness: 0.05 });
const cupWall = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.16, 28, 1, true), cupMat);
cupWall.position.y = 0.08;
cupWall.castShadow = true; cupWall.receiveShadow = true;
cup.add(cupWall);
const cupBottom = new THREE.Mesh(new THREE.CircleGeometry(0.085, 28), cupMat);
cupBottom.rotation.x = -Math.PI / 2;
cupBottom.position.y = 0.0;
cup.add(cupBottom);
const tea = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28),
  new THREE.MeshStandardMaterial({ color: col(0.35, 0.22, 0.08), roughness: 0.2 }));
tea.rotation.x = -Math.PI / 2;
tea.position.y = 0.14;
cup.add(tea);
// 湯のみの接地影
{
  const d = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  d.rotation.x = -Math.PI / 2;
  d.position.set(0.86, 0.001, 0.42);
  scene.add(d);
}

// 湯気
const steam = [];
const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
for (let i = 0; i < 7; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random() * 0.02, 10, 8), steamMat.clone());
  p.userData.phase = Math.random();
  cup.add(p);
  steam.push(p);
}

// ====== 奥の庭 ======
const garden = new THREE.Group();
scene.add(garden);
const grass = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 30),
  new THREE.MeshStandardMaterial({ color: col(0.30, 0.52, 0.22), roughness: 1.0 })
);
grass.rotation.x = -Math.PI / 2;
grass.position.set(0, -0.5, -8);
grass.receiveShadow = true;
garden.add(grass);

const bushMat = new THREE.MeshStandardMaterial({ color: col(0.22, 0.46, 0.20), roughness: 1.0 });
const bushMat2 = new THREE.MeshStandardMaterial({ color: col(0.30, 0.55, 0.26), roughness: 1.0 });
const foliage = [];
function addBush(x, z, s) {
  const b = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(s * (0.6 + Math.random() * 0.5), 14, 10),
      Math.random() > 0.5 ? bushMat : bushMat2);
    leaf.position.set((Math.random() - 0.5) * s, -0.5 + s * 0.6 + Math.random() * s * 0.6, z + (Math.random() - 0.5) * s);
    leaf.castShadow = true; leaf.receiveShadow = true;
    b.add(leaf);
  }
  b.position.x = x;
  b.userData.phase = Math.random() * Math.PI * 2;
  garden.add(b);
  foliage.push(b);
}
addBush(-2.2, -3.5, 0.8);
addBush(1.8, -4.2, 1.1);
addBush(3.2, -3.2, 0.7);
addBush(-3.4, -4.5, 1.0);
// 奥の生垣
const hedge = new THREE.Mesh(new THREE.BoxGeometry(18, 1.2, 0.8), bushMat);
hedge.position.set(0, -0.1, -6.5);
hedge.castShadow = true; hedge.receiveShadow = true;
garden.add(hedge);

// ====== アニメーション ======
function animate(tms) {
  const t = tms * 0.001;

  // 寝息（胴がゆっくり膨らむ）
  const breath = Math.sin(t * 1.6);
  bodyGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.02, 1 - breath * 0.008);

  // うとうと頭の上下
  headGroup.rotation.x = -0.05 + Math.sin(t * 0.5) * 0.035;
  headGroup.position.y = 0.66 + Math.sin(t * 0.5) * 0.01;

  // まばたき（普段はうっすら細め、ときどきぱちり）
  const bt = t % 4.2;
  let blink = 0;
  if (bt < 0.22) blink = Math.sin((bt / 0.22) * Math.PI);
  const open = 0.6 * (1 - blink) + 0.05;
  eyeL.scale.y = open; eyeR.scale.y = open;

  // 耳をときどきぴくっと
  const tw = Math.max(0, Math.sin(t * 0.8) - 0.95) * 6;
  earR.rotation.z = -0.28 - tw * 0.15;
  earL.rotation.z = 0.28 + Math.max(0, Math.sin(t * 0.8 + 1.3) - 0.96) * 6 * 0.15;

  // 尾の先をゆらり
  tailGroup.rotation.y = Math.sin(t * 1.1) * 0.05;
  tailGroup.rotation.z = Math.sin(t * 0.7) * 0.03;

  // 湯気
  for (const p of steam) {
    const u = (t * 0.25 + p.userData.phase) % 1;
    p.position.set(Math.sin(u * 7 + p.userData.phase * 6) * 0.03, 0.17 + u * 0.4, 0);
    p.material.opacity = Math.sin(u * Math.PI) * 0.35;
    const sc = 1 + u * 1.5;
    p.scale.set(sc, sc, sc);
  }

  // 庭の葉が風に揺れる
  for (const b of foliage) {
    b.rotation.z = Math.sin(t * 0.9 + b.userData.phase) * 0.04;
  }

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

// ====== リサイズ対応（縦長でも猫が切れないよう水平画角を保つ）======
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  const aspect = w / h;
  camera.aspect = aspect;
  if (aspect >= 1) {
    camera.fov = 42;
  } else {
    const hTan = Math.tan((42 * Math.PI / 180) / 2); // aspect=1 のときの水平 tan
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(hTan / aspect));
  }
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
onResize();
