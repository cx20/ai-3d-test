import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================
//  基本セットアップ
// ============================================================
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const BG = 0x241d18;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 11, 24);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(2.9, 2.25, 3.5);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.1, 0.55, 0.35);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.2;
controls.maxDistance = 10;
controls.maxPolarAngle = Math.PI * 0.49;

// ============================================================
//  ライティング（温かい寝室の空気感 ＋ 接地影）
// ============================================================
const hemi = new THREE.HemisphereLight(0xffe9d0, 0x332a22, 0.55);
scene.add(hemi);
scene.add(new THREE.AmbientLight(0x2a221b, 0.35));

const key = new THREE.DirectionalLight(0xfff2e0, 2.4);
key.position.set(4.5, 7.5, 5.0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 25;
key.shadow.camera.left = -5;
key.shadow.camera.right = 5;
key.shadow.camera.top = 5;
key.shadow.camera.bottom = -5;
key.shadow.bias = -0.0004;
key.shadow.radius = 4;
scene.add(key);

const fill = new THREE.DirectionalLight(0xaec6ff, 0.5);
fill.position.set(-5, 3, -2.5);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffd9b0, 0.6);
rim.position.set(-2, 2.5, -5);
scene.add(rim);

// ============================================================
//  床
// ============================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x3a322b, roughness: 0.95, metalness: 0 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ============================================================
//  三毛柄（猫ローカル空間の座標からパッチを決定 → 全パーツで連続）
// ============================================================
const C_WHITE  = new THREE.Color(0xefe7d8);
const C_ORANGE = new THREE.Color(0xc9772f);
const C_BLACK  = new THREE.Color(0x2b231d);

function noise(x, y, z) {
  return Math.sin(x * 1.3 + y * 1.7 + z * 0.9)
       + 0.6 * Math.sin(x * 2.9 - y * 1.3 + z * 2.1 + 1.7)
       + 0.4 * Math.sin(x * 5.1 + y * 3.3 - z * 2.7 + 4.2)
       + 0.25 * Math.sin(x * 8.3 - y * 6.1 + z * 5.3 + 2.1);
}
function colorAt(x, y, z, out) {
  const a = noise(x * 0.8, y * 0.8 + 1.3, z * 0.8);
  const b = noise(x * 1.4 + 9.1, y * 1.4, z * 1.4 - 4.0);
  if (a > 0.75) out.copy(C_ORANGE);
  else if (a < -0.95 || b > 1.15) out.copy(C_BLACK);
  else if (b < -1.15) out.copy(C_ORANGE);
  else out.copy(C_WHITE);
  const shade = 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(x * 11 + y * 13 + z * 9));
  out.multiplyScalar(shade);
  return out;
}

const _v = new THREE.Vector3();
const _c = new THREE.Color();
// mesh を配置済みにしてから呼ぶ。offset は親グループのオフセット（猫空間へ変換）
function paintVC(mesh, offset) {
  mesh.updateMatrix();
  const g = mesh.geometry;
  const p = g.attributes.position;
  const arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix);
    if (offset) _v.add(offset);
    colorAt(_v.x, _v.y, _v.z, _c);
    arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

// ============================================================
//  マテリアル
// ============================================================
const furCoat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xd99a9a, roughness: 0.6 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xb76b66, roughness: 0.45 });
const eyeMat  = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.5 });
const whiskMat = new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.4, transparent: true, opacity: 0.85 });

const cat = new THREE.Group();
scene.add(cat);

// 猫空間の塊（球を変形）を追加して三毛柄を塗るヘルパー
function addBlob(cx, cy, cz, sx, sy, sz, rot) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), furCoat);
  m.position.set(cx, cy, cz);
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  paintVC(m);
  cat.add(m);
  return m;
}

// ----- 胴体（丸くなった塊）＋ 腰・肩の膨らみで自然な体形に -----
addBlob(0, 0.78, 0, 1.22, 0.74, 1.45);            // 胴
addBlob(-0.45, 0.86, -0.55, 0.78, 0.62, 0.72);    // 腰／お尻
const shoulder = addBlob(0.28, 0.76, 0.72, 0.68, 0.6, 0.62); // 肩

// ----- 頭（前方・やや低く、顔を手足に寄せる） -----
const head = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 26), furCoat);
head.position.set(0.3, 0.66, 1.2);
head.scale.set(0.56, 0.52, 0.55);
head.castShadow = true;
paintVC(head);
cat.add(head);

// マズル（頬）
const muzzle = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), furCoat);
muzzle.position.set(0.3, 0.55, 1.62);
muzzle.scale.set(0.34, 0.24, 0.26);
muzzle.castShadow = true;
paintVC(muzzle);
cat.add(muzzle);

// ----- 耳（外：三毛／内：ピンク） -----
function addEar(x, rotZ) {
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 20), furCoat);
  outer.position.set(x, 1.04, 1.06);
  outer.scale.set(1, 1, 0.5);
  outer.rotation.set(-0.25, 0, rotZ);
  outer.castShadow = true;
  paintVC(outer);
  cat.add(outer);

  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 16), pinkMat);
  inner.position.set(x - rotZ * 0.04, 1.0, 1.17);
  inner.scale.set(1, 1, 0.4);
  inner.rotation.set(-0.3, 0, rotZ);
  cat.add(inner);
}
addEar(0.08, 0.28);
addEar(0.55, -0.28);

// ----- 閉じた目（下向きに弧を描く三日月） -----
function addClosedEye(x) {
  const g = new THREE.TorusGeometry(0.1, 0.016, 8, 20, Math.PI);
  const e = new THREE.Mesh(g, eyeMat);
  e.position.set(x, 0.72, 1.6);
  e.scale.set(1, 0.55, 1);
  e.rotation.z = Math.PI;        // 上弧を反転して伏し目の ⌒ に
  cat.add(e);
}
addClosedEye(0.12);
addClosedEye(0.48);

// ----- 鼻 -----
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.06, 3), noseMat);
nose.position.set(0.3, 0.52, 1.8);
nose.rotation.x = Math.PI;
cat.add(nose);

// ----- ひげ -----
const whiskers = new THREE.Group();
function addWhisker(x, z, yaw, pitch) {
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.55, 5), whiskMat);
  w.position.set(x, 0.53, z);
  w.rotation.z = Math.PI / 2;
  w.rotation.y = yaw;
  w.rotation.x = pitch;
  w.translateY(0.27);
  whiskers.add(w);
}
for (let i = -1; i <= 1; i++) {
  addWhisker(0.5, 1.72, -0.35, 0.1 * i - 0.1);   // 右
  addWhisker(0.1, 1.72, Math.PI + 0.35, 0.1 * i - 0.1); // 左
}
cat.add(whiskers);

// ----- 前足（顔の下にのぞく） -----
function addPaw(x, z) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), furCoat);
  p.position.set(x, 0.23, z);
  p.scale.set(0.24, 0.18, 0.34);
  p.castShadow = true;
  paintVC(p);
  cat.add(p);
}
addPaw(0.16, 1.55);
addPaw(0.5, 1.5);

// ----- しっぽ（体に沿って巻きつき、先端は顔のそば） -----
const tailPts = [
  new THREE.Vector3(-0.1, 0.55, -1.25),
  new THREE.Vector3(1.0, 0.45, -0.7),
  new THREE.Vector3(1.45, 0.42, 0.3),
  new THREE.Vector3(1.15, 0.45, 1.15),
  new THREE.Vector3(0.5, 0.5, 1.55),
  new THREE.Vector3(-0.05, 0.62, 1.4),
];
const p0 = tailPts[0].clone();
const tailGroup = new THREE.Group();
tailGroup.position.copy(p0);
const tailCurve = new THREE.CatmullRomCurve3(tailPts);
const TN = 28;
for (let i = 0; i <= TN; i++) {
  const t = i / TN;
  const pt = tailCurve.getPoint(t);
  const r = 0.26 * (1 - t) + 0.1 * t;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), furCoat);
  m.position.copy(pt).sub(p0);
  m.castShadow = true;
  paintVC(m, p0);
  tailGroup.add(m);
}
cat.add(tailGroup);

// ----- 毛並み（短い円錐を体表に沿って植毛：シルエットに毛羽立ち） -----
function addFur(center, scale, count, baseLen) {
  const g = new THREE.ConeGeometry(0.022, baseLen, 4, 1, true);
  g.translate(0, baseLen / 2, 0);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), count);
  mesh.castShadow = false;
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3(), nrm = new THREE.Vector3(), pos = new THREE.Vector3();
  const q = new THREE.Quaternion(), sv = new THREE.Vector3(), mat = new THREE.Matrix4(), col = new THREE.Color();
  let i = 0, guard = 0;
  while (i < count && guard < count * 5) {
    guard++;
    dir.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (dir.lengthSq() < 1e-4) continue;
    dir.normalize();
    if (dir.y < -0.1) continue;                     // お腹側には生やさない
    pos.set(center.x + dir.x * scale.x, center.y + dir.y * scale.y, center.z + dir.z * scale.z);
    nrm.set(dir.x / scale.x, dir.y / scale.y, dir.z / scale.z).normalize();
    nrm.x += (Math.random() - 0.5) * 0.3;
    nrm.y += (Math.random() - 0.5) * 0.12;
    nrm.z += (Math.random() - 0.5) * 0.3;
    nrm.normalize();
    q.setFromUnitVectors(up, nrm);
    const sc = 0.65 + Math.random() * 0.7;
    sv.set(sc, sc, sc);
    mat.compose(pos, q, sv);
    mesh.setMatrixAt(i, mat);
    colorAt(pos.x, pos.y, pos.z, col);
    mesh.setColorAt(i, col);
    i++;
  }
  mesh.count = i;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  cat.add(mesh);
}
addFur(new THREE.Vector3(0, 0.78, 0), new THREE.Vector3(1.22, 0.74, 1.45), 2200, 0.17);
addFur(new THREE.Vector3(-0.45, 0.86, -0.55), new THREE.Vector3(0.78, 0.62, 0.72), 600, 0.16);
addFur(new THREE.Vector3(0.3, 0.66, 1.2), new THREE.Vector3(0.56, 0.52, 0.55), 450, 0.1);

// ============================================================
//  編みかご（縦の骨＋横の編み＋縁）すべてジオメトリで
// ============================================================
const basket = new THREE.Group();
const wick = (shade) => new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb5894f).multiplyScalar(shade), roughness: 0.85, metalness: 0 });

// 底
const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.42, 0.1, 40), wick(0.85));
base.position.y = 0.05;
base.castShadow = true; base.receiveShadow = true;
basket.add(base);

// 縦の骨
const stakeN = 30;
for (let i = 0; i < stakeN; i++) {
  const a = (i / stakeN) * Math.PI * 2;
  const r = 1.72;
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.12, 6), wick(0.9 + Math.random() * 0.15));
  s.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r);
  s.rotation.z = -Math.cos(a) * 0.14;   // 上に向かって外へ開く
  s.rotation.x = Math.sin(a) * 0.14;
  s.castShadow = true; s.receiveShadow = true;
  basket.add(s);
}

// 横の編み（上下で半径を揺らして編み目に見せる）
const ringN = 8;
for (let i = 0; i < ringN; i++) {
  const y = 0.18 + i * 0.12;
  const r = 1.55 + i * 0.045 + (i % 2 ? 0.045 : -0.045);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075, 10, 56), wick(0.78 + (i % 2) * 0.22));
  ring.position.y = y;
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = true; ring.receiveShadow = true;
  basket.add(ring);
}

// 縁
const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.11, 12, 60), wick(0.72));
rimRing.position.y = 1.12;
rimRing.rotation.x = Math.PI / 2;
rimRing.castShadow = true; rimRing.receiveShadow = true;
basket.add(rimRing);

scene.add(basket);

// ============================================================
//  アニメーション（静かな寝息＝ゆるやかな呼吸・耳のピクつき・尾の揺れ）
// ============================================================
const clock = new THREE.Clock();
const headBaseY = head.position.y;

function animate() {
  const t = clock.getElapsedTime();
  const breath = Math.sin(t * 1.5);          // 周期 ≈ 4.2s のゆるい寝息

  cat.scale.set(1 + 0.012 * breath, 1 + 0.02 * breath, 1 + 0.012 * breath);
  head.position.y = headBaseY + 0.012 * breath;

  // 尾の先がときどき微かに揺れる
  tailGroup.rotation.y = 0.03 * Math.sin(t * 0.9);
  tailGroup.rotation.x = 0.02 * Math.sin(t * 0.6 + 1.0);

  // 耳のかすかなピクつき
  const tw = Math.max(0, Math.sin(t * 0.8)) * 0.05;
  cat.children.forEach(() => {}); // noop
  whiskers.rotation.z = 0.015 * Math.sin(t * 1.3);

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

// ============================================================
//  リサイズ対応（初期は正方形キャンバス想定）
// ============================================================
function onResize() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
onResize();
