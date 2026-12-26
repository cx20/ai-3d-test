import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------- レンダラー / シーン / カメラ ---------- */
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe0e4ea);

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
const target = new THREE.Vector3(0, 2.75, 0.45);
camera.position.set(2.8, 3.1, 5.6);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.copy(target);
controls.minDistance = 4;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.49;

/* ---------- ライティング ---------- */
scene.add(new THREE.HemisphereLight(0xcfdcf0, 0x514636, 1.2));

const key = new THREE.DirectionalLight(0xfff4e2, 3.0);
key.position.set(5, 8.5, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
const sc = key.shadow.camera;
sc.near = 1; sc.far = 30; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7;
scene.add(key);

const rim = new THREE.DirectionalLight(0xbcd0ff, 1.0);
rim.position.set(-5, 5, -5.5);
scene.add(rim);

/* ---------- 色・マテリアル ---------- */
const COAT_BLACK = 0x33333a;   // 真っ黒にせずチャコールで輪郭を残す
const COAT_WHITE = 0xf3f1ea;
const cBlack = new THREE.Color(COAT_BLACK);
const cWhite = new THREE.Color(COAT_WHITE);

const whiteMat = new THREE.MeshStandardMaterial({ color: COAT_WHITE, roughness: 0.85 });
const blackMat = new THREE.MeshStandardMaterial({ color: COAT_BLACK, roughness: 0.85 });
const skullMat = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true });
const innerEar = new THREE.MeshStandardMaterial({ color: 0xe6a3a3, roughness: 0.7 });
const noseMat  = new THREE.MeshStandardMaterial({ color: 0xcf7a7a, roughness: 0.4 });
const furMat   = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.3 });
const irisMat  = new THREE.MeshStandardMaterial({ color: 0x9fbf3c, roughness: 0.3, emissive: 0x2b3a0a, emissiveIntensity: 0.3 });
const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.2 });
const hiMat    = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6 });
const whiskMat = new THREE.MeshStandardMaterial({ color: 0xf0efe8, roughness: 0.5 });
const cardMat  = new THREE.MeshStandardMaterial({ color: 0xbb8c52, roughness: 0.95 });
const cardIn   = new THREE.MeshStandardMaterial({ color: 0x9c7238, roughness: 0.95 });

/* ---------- ハチワレ柄 ---------- */
// 方向ベクトル / 単位球上の点 p を受け取り、白黒を返す
function headCoat(p, noisy) {
  let w = 0.12 + Math.max(0, 0.55 - p.y) * 0.42;   // 逆V字ブレーズ（上が細く下へ広がる）
  if (noisy) w += (Math.random() - 0.5) * 0.14;
  let white = false;
  if (p.z > -0.05) {
    if (Math.abs(p.x) < w) white = true;           // 額〜鼻筋の白
    if (p.y < -0.02) white = true;                 // 口元・あご・頬の白
  }
  return white ? cWhite : cBlack;
}

/* ---------- ヘルパー ---------- */
function ellipsoid(rx, ry, rz, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat);
  m.scale.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function vcolor(geo, fn) {
  const pos = geo.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.copy(fn(v));
    arr[i*3] = c.r; arr[i*3+1] = c.g; arr[i*3+2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

// 毛並み（根元を原点に置いた低ポリの円錐をインスタンス配置）
const _d = new THREE.Object3D();
const _q = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const coneGeo = new THREE.ConeGeometry(1, 1, 5);
coneGeo.translate(0, 0.5, 0);

function makeFur(sx, sy, sz, count, colorFn, lenBase, lenVar, thick, filter) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u*u);
    const dir = new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t));
    if (filter && !filter(dir)) continue;
    const pos = new THREE.Vector3(dir.x * sx, dir.y * sy, dir.z * sz);
    const nrm = new THREE.Vector3(dir.x / (sx*sx), dir.y / (sy*sy), dir.z / (sz*sz)).normalize();
    list.push({ pos, nrm, col: colorFn(dir) });
  }
  const mesh = new THREE.InstancedMesh(coneGeo, furMat, list.length);
  mesh.castShadow = true;
  for (let i = 0; i < list.length; i++) {
    _q.setFromUnitVectors(_up, list[i].nrm);
    const len = lenBase + Math.random() * lenVar;
    _d.position.copy(list[i].pos);
    _d.quaternion.copy(_q);
    _d.scale.set(thick, len, thick);
    _d.updateMatrix();
    mesh.setMatrixAt(i, _d.matrix);
    mesh.setColorAt(i, list[i].col);
  }
  mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/* ---------- 地面 ---------- */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: 0xb9b9b1, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

/* ---------- 段ボール箱 ---------- */
const box = new THREE.Group();
const W = 1.65, D = 1.5, H = 2.2, T = 0.08;

function wall(w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cardMat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  box.add(m);
}
wall(W*2 + T*2, H, T, 0, H/2, D);     // 前
wall(W*2 + T*2, H, T, 0, H/2, -D);    // 後
wall(T, H, D*2, -W, H/2, 0);          // 左
wall(T, H, D*2,  W, H/2, 0);          // 右
const floor = new THREE.Mesh(new THREE.BoxGeometry(W*2, T, D*2), cardIn);
floor.position.set(0, T/2, 0);
floor.receiveShadow = true;
box.add(floor);

// フラップは外側へ倒して顔を隠さないようにする
function flap(w, d, px, py, pz, axis, angle) {
  const pivot = new THREE.Group();
  pivot.position.set(px, py, pz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, T, d), cardMat);
  m.castShadow = true; m.receiveShadow = true;
  if (axis === 'x') { m.position.set(0, 0, Math.sign(pz) * d/2); pivot.rotation.x = angle; }
  else { m.position.set(Math.sign(px) * w/2, 0, 0); pivot.rotation.z = angle; }
  pivot.add(m);
  box.add(pivot);
}
flap(W*2, 0.9,  0, H,  D, 'x',  1.65);
flap(W*2, 0.9,  0, H, -D, 'x', -1.65);
flap(0.9, D*2, -W, H,  0, 'z', -1.65);
flap(0.9, D*2,  W, H,  0, 'z',  1.65);
scene.add(box);

/* ---------- 猫 ---------- */
const cat = new THREE.Group();
scene.add(cat);

// 胴体（箱の中。OrbitControlsで見下ろしても実在する）
const bodyGroup = new THREE.Group();
cat.add(bodyGroup);
const haunch = ellipsoid(1.25, 0.95, 1.3, blackMat);
haunch.position.set(0, 1.0, -0.3);
bodyGroup.add(haunch);
const chest = ellipsoid(0.85, 0.82, 0.72, whiteMat);
chest.position.set(0, 1.62, 0.55);
bodyGroup.add(chest);
const chestFur = makeFur(0.85, 0.82, 0.72, 500, () => cWhite, 0.05, 0.05, 0.05,
  d => d.z > 0.1 && d.y < 0.4);
chestFur.position.copy(chest.position);
bodyGroup.add(chestFur);
const backFur = makeFur(1.25, 0.95, 1.3, 700, () => cBlack, 0.05, 0.06, 0.05,
  d => d.y > 0.0);
backFur.position.copy(haunch.position);
bodyGroup.add(backFur);

// 前足（肩から前縁を越えて、白い前足が箱のふちに乗る）
function makeLeg(side, tapping) {
  const shoulder = new THREE.Vector3(side * 0.34, 1.78, 0.72);
  const pawPos = new THREE.Vector3(side * 0.36, 2.25, 1.42);
  const pivot = new THREE.Group();
  pivot.position.copy(shoulder);
  const v = new THREE.Vector3().subVectors(pawPos, shoulder);
  const len = v.length();
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, len, 16), whiteMat);
  leg.castShadow = true;
  leg.quaternion.setFromUnitVectors(_up, v.clone().normalize());
  leg.position.copy(v).multiplyScalar(0.5);
  pivot.add(leg);
  // 前足（肉球・指のふくらみ）
  const paw = new THREE.Group();
  paw.position.copy(v);
  const pawBall = ellipsoid(0.2, 0.14, 0.24, whiteMat);
  paw.add(pawBall);
  for (let i = -1; i <= 1; i++) {
    const toe = ellipsoid(0.055, 0.05, 0.07, whiteMat);
    toe.position.set(i * 0.1, -0.02, 0.2);
    paw.add(toe);
  }
  pivot.add(paw);
  cat.add(pivot);
  return { pivot, tapping };
}
const legL = makeLeg(-1, true);
const legR = makeLeg(1, false);

// しっぽ（箱の後ろで先が覗く）
const tailPivot = new THREE.Group();
tailPivot.position.set(0, 1.0, -1.25);
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.15, 0.6, -0.15),
  new THREE.Vector3(0.05, 1.1, 0.0),
  new THREE.Vector3(-0.1, 1.45, 0.25),
]);
const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.14, 10), blackMat);
tail.castShadow = true;
tailPivot.add(tail);
cat.add(tailPivot);

// 頭（首ピボットで動かす）
const headPivot = new THREE.Group();
headPivot.position.set(0, 2.45, 0.05);
cat.add(headPivot);
const headGroup = new THREE.Group();
headGroup.position.set(0, 0.5, 0.35);   // 頭の中心
headPivot.add(headGroup);

// 頭骨（単位球をmesh.scaleで変形→法線の継ぎ目を避ける。頂点色でハチワレ）
const skullGeo = new THREE.SphereGeometry(1, 48, 32);
vcolor(skullGeo, p => headCoat(p, false));
const skull = new THREE.Mesh(skullGeo, skullMat);
skull.scale.set(1.02, 0.96, 1.0);
skull.castShadow = true; skull.receiveShadow = true;
headGroup.add(skull);

// 頬・鼻先の白い盛り上がり
const muzzle = ellipsoid(0.44, 0.32, 0.42, whiteMat);
muzzle.position.set(0, -0.2, 0.72);
headGroup.add(muzzle);
[-1, 1].forEach(s => {
  const cheek = ellipsoid(0.32, 0.3, 0.32, whiteMat);
  cheek.position.set(s * 0.42, -0.16, 0.55);
  headGroup.add(cheek);
});

// 頭の毛並み（顔の前面＝目鼻口は避ける）
const headFur = makeFur(1.02, 0.96, 1.0, 1600, d => headCoat(d, true), 0.055, 0.07, 0.045,
  d => !(d.z > 0.42 && d.y > -0.35 && d.y < 0.45 && Math.abs(d.x) < 0.55));
headGroup.add(headFur);
// 頬の長めの白いファー
const cheekFur = makeFur(0.95, 0.75, 0.9, 400, () => cWhite, 0.08, 0.08, 0.05,
  d => d.z > 0.2 && d.y < -0.05 && Math.abs(d.x) > 0.35);
headGroup.add(cheekFur);

// 耳（厚みと内側ピンク、根元ピボットで動く）
const ears = [];
[-1, 1].forEach(s => {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.44, 0.6, 0.02);
  pivot.rotation.z = -s * 0.3;
  pivot.rotation.x = -0.12;
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 6), blackMat);
  outer.scale.set(1, 1, 0.55);
  outer.position.y = 0.27;
  outer.castShadow = true;
  pivot.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.4, 6), innerEar);
  inner.scale.set(1, 1, 0.5);
  inner.position.set(0, 0.24, 0.08);
  pivot.add(inner);
  // 耳の中の毛
  const ef = makeFur(0.2, 0.3, 0.12, 60, () => cWhite, 0.06, 0.05, 0.03, d => d.z > 0);
  ef.position.set(0, 0.22, 0.08);
  pivot.add(ef);
  headGroup.add(pivot);
  ears.push(pivot);
});

// 目（白目＋黄緑の虹彩＋縦スリット瞳＋ハイライト＋まぶた）
const lids = [];
[-1, 1].forEach(s => {
  const ex = s * 0.3, ey = 0.1, ez = 0.8;
  const eye = new THREE.Group();
  eye.position.set(ex, ey, ez);
  eye.lookAt(ex * 3, ey, ez + 3);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 16), eyeWhite);
  eye.add(ball);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), irisMat);
  iris.scale.set(1, 1, 0.5); iris.position.z = 0.06;
  eye.add(iris);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), pupilMat);
  pupil.scale.set(0.28, 0.95, 0.4); pupil.position.z = 0.1;
  eye.add(pupil);
  const hi = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), hiMat);
  hi.position.set(-0.04, 0.05, 0.14);
  eye.add(hi);
  headGroup.add(eye);
  // まぶた（上半球キャップ。blinkでxに回して閉じる）
  const lidPivot = new THREE.Group();
  lidPivot.position.set(ex, ey, ez);
  lidPivot.quaternion.copy(eye.quaternion);
  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    skullMat
  );
  vcolor(lid.geometry, () => cBlack);
  lid.position.z = 0.015;
  lidPivot.add(lid);
  headGroup.add(lidPivot);
  lids.push(lidPivot);
});

// 鼻・口（ω）
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), noseMat);
nose.scale.set(1.2, 0.8, 0.8);
nose.position.set(0, -0.18, 0.92);
headGroup.add(nose);
[-1, 1].forEach(s => {
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.012, 6, 10, Math.PI),
    pupilMat
  );
  mouth.position.set(s * 0.07, -0.34, 0.86);
  mouth.rotation.z = Math.PI + s * 0.2;
  headGroup.add(mouth);
});

// ひげ（先細りの細い円柱。Lineは1pxなので使わない）
const whiskerGroup = new THREE.Group();
headGroup.add(whiskerGroup);
[-1, 1].forEach(s => {
  for (let i = 0; i < 3; i++) {
    const wk = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.009, 0.6, 4), whiskMat);
    wk.geometry.translate(0, 0.3, 0);
    wk.position.set(s * 0.2, -0.14 + i * 0.07, 0.8);
    wk.rotation.z = -s * (Math.PI / 2 - 0.25);
    wk.rotation.y = s * (0.3 - i * 0.18);
    whiskerGroup.add(wk);
  }
});

/* ---------- 赤い毛糸玉 ---------- */
const yarn = new THREE.Group();
yarn.position.set(2.3, 0, 1.3);
const ballMat = new THREE.MeshStandardMaterial({ color: 0xcc2f2f, roughness: 0.55 });
const ringMat = new THREE.MeshStandardMaterial({ color: 0xb42626, roughness: 0.55 });
const R = 0.42;
const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 18), ballMat);
ball.position.y = R;
ball.castShadow = true; ball.receiveShadow = true;
yarn.add(ball);
for (let i = 0; i < 6; i++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.98, 0.04, 8, 28), ringMat);
  ring.position.y = R;
  ring.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  ring.castShadow = true;
  yarn.add(ring);
}
const strandCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(R * 0.9, R * 0.4, 0),
  new THREE.Vector3(0.9, 0.04, 0.3),
  new THREE.Vector3(0.6, 0.04, -0.6),
  new THREE.Vector3(-0.3, 0.04, -0.4),
  new THREE.Vector3(-0.6, 0.04, 0.4),
]);
const strand = new THREE.Mesh(new THREE.TubeGeometry(strandCurve, 40, 0.03, 6), ballMat);
strand.castShadow = true; strand.receiveShadow = true;
yarn.add(strand);
scene.add(yarn);

/* ---------- 構図フィット & リサイズ ---------- */
function fit() {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const bound = 2.9;
  const distV = bound / Math.tan(vfov / 2);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const distH = bound / Math.tan(hfov / 2);
  const dist = Math.max(distV, distH);
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, dist);
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  fit();
}
window.addEventListener('resize', onResize);
onResize();

/* ---------- アニメーション ---------- */
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // 呼吸
  const breath = Math.sin(t * 1.6);
  bodyGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.01, 1 + breath * 0.012);
  chest.scale.set(1 + breath * 0.02, 1, 1 + breath * 0.02);

  // 頭：ゆっくり傾け、毛糸玉（右前方）をちらと見る
  headPivot.position.y = 2.45 + breath * 0.02;
  headPivot.rotation.x = -0.1 + Math.sin(t * 0.7) * 0.03;
  headPivot.rotation.y = 0.05 + Math.sin(t * 0.4) * 0.13;

  // まばたき
  const cyc = t % 4.2;
  const blink = cyc < 0.16 ? Math.sin((cyc / 0.16) * Math.PI) : 0;
  lids.forEach(l => { l.rotation.x = blink * 1.35; });

  // 耳のピクッ
  ears.forEach((e, i) => {
    e.rotation.x = -0.12 + Math.sin(t * 0.6 + i) * 0.04
      + (Math.sin(t * 1.3 + i * 2) > 0.95 ? 0.15 : 0);
  });

  // ひげの微振動
  whiskerGroup.rotation.z = Math.sin(t * 6) * 0.015;

  // 左前足でふちをトントン
  legL.pivot.rotation.x = Math.max(0, Math.sin(t * 2.4)) * -0.14;
  legR.pivot.rotation.x = Math.sin(t * 1.1) * 0.015;

  // しっぽの先を揺らす
  tailPivot.rotation.z = Math.sin(t * 1.1) * 0.22;
  tailPivot.rotation.x = Math.sin(t * 0.8) * 0.1;

  // 毛糸玉はほんのり揺れる程度
  yarn.rotation.y = Math.sin(t * 0.5) * 0.03;

  controls.update();
  renderer.render(scene, camera);
}
animate();
