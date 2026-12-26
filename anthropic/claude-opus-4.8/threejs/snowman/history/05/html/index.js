import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ===== 基本セットアップ =====
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
// 朝焼けの淡い空の色
scene.background = new THREE.Color(0xbcd4ef);
scene.fog = new THREE.Fog(0xbcd4ef, 40, 90);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.02; // 地面より下へ回り込まない
controls.minDistance = 8;
controls.maxDistance = 80;

// ===== 光源(朝の低い太陽) =====
const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
sun.position.set(-12, 10, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 60;
sun.shadow.camera.left = -20;
sun.shadow.camera.right = 20;
sun.shadow.camera.top = 20;
sun.shadow.camera.bottom = -20;
sun.shadow.bias = -0.0005;
scene.add(sun);

// 空と雪原からの冷たい補助光
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0xdfe7ef, 0.9);
scene.add(hemi);
scene.add(new THREE.AmbientLight(0xffffff, 0.15));

// 朝日そのもの(発光する球)
const sunDisk = new THREE.Mesh(
  new THREE.SphereGeometry(3, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff3cf })
);
sunDisk.position.set(-30, 14, -35);
scene.add(sunDisk);

// ===== 雪原 =====
const groundGeo = new THREE.CircleGeometry(120, 80);
groundGeo.rotateX(-Math.PI / 2);
// ゆるやかな起伏
const pos = groundGeo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const d = Math.sqrt(x * x + z * z);
  if (d > 6) {
    pos.setY(i, Math.sin(x * 0.15) * Math.cos(z * 0.15) * 0.6);
  }
}
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(
  groundGeo,
  new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95 })
);
ground.receiveShadow = true;
scene.add(ground);

// 遠景の雪の丘
const moundMat = new THREE.MeshStandardMaterial({ color: 0xeaf1fb, roughness: 1 });
function addMound(x, z, r, h) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), moundMat);
  m.scale.set(1, h, 1);
  m.position.set(x, -r * (1 - h) + 0.2, z);
  scene.add(m);
}
addMound(-26, -22, 10, 0.35);
addMound(22, -28, 14, 0.3);
addMound(34, -10, 9, 0.4);

// 針葉樹(円錐のみ)
const treeMat = new THREE.MeshStandardMaterial({ color: 0x3f6b4f, roughness: 1 });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 1 });
function addTree(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 1.2 * s, 8), trunkMat);
  trunk.position.y = 0.6 * s;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((1.6 - i * 0.4) * s, 2 * s, 10), treeMat);
    cone.position.y = (1.4 + i * 1.3) * s;
    cone.castShadow = true;
    g.add(cone);
  }
  g.position.set(x, 0, z);
  scene.add(g);
}
addTree(-16, -14, 1.6);
addTree(14, -16, 1.3);
addTree(20, -6, 1.0);

// ===== 共通マテリアル =====
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xff7722, roughness: 0.6 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 1 });

// ===== 雪だるま生成関数 =====
// scale で親子の大きさを変える。顔は +Z を向く。
function createSnowman(scale) {
  const g = new THREE.Group();

  const rBot = 1.6 * scale; // 下の玉
  const rMid = 1.15 * scale; // 中の玉
  const rHead = 0.85 * scale; // 頭

  const yBot = rBot;
  const yMid = yBot + rBot * 0.55 + rMid * 0.25;
  const yHead = yMid + rMid * 0.5 + rHead * 0.35;

  const bot = new THREE.Mesh(new THREE.SphereGeometry(rBot, 32, 24), snowMat);
  bot.position.y = yBot;
  const mid = new THREE.Mesh(new THREE.SphereGeometry(rMid, 32, 24), snowMat);
  mid.position.y = yMid;
  const head = new THREE.Mesh(new THREE.SphereGeometry(rHead, 32, 24), snowMat);
  head.position.y = yHead;
  for (const m of [bot, mid, head]) { m.castShadow = true; m.receiveShadow = true; }
  g.add(bot, mid, head);

  // 黒い目(頭表面に配置)
  const eyeR = 0.12 * scale;
  const eyeAng = 0.42; // 正面から左右へ開く角
  const eyeUp = 0.28; // 上向き角
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 16, 16), eyeMat);
    const dir = new THREE.Vector3(
      Math.sin(eyeAng) * s,
      Math.sin(eyeUp),
      Math.cos(eyeAng) * Math.cos(eyeUp)
    ).normalize();
    eye.position.copy(dir.multiplyScalar(rHead * 0.96));
    eye.position.y += yHead;
    g.add(eye);
  }

  // にんじんの鼻(+Z へ突き出す)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.7 * scale, 16), noseMat);
  nose.rotation.x = Math.PI / 2; // 軸を +Z 方向へ
  nose.position.set(0, yHead - 0.05 * scale, rHead * 0.95 + 0.3 * scale);
  g.add(nose);

  // 枝の腕(肩のピボットから外・上へ、枝分かれ付き)
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * rMid * 0.85, yMid + rMid * 0.15, 0);

    const armLen = 1.5 * scale;
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.08 * scale, armLen, 8),
      branchMat
    );
    arm.geometry.translate(0, armLen / 2, 0); // 根元を原点に
    arm.castShadow = true;
    pivot.add(arm);

    // 枝分かれ
    for (const f of [-1, 1]) {
      const fork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04 * scale, 0.05 * scale, 0.5 * scale, 6),
        branchMat
      );
      fork.geometry.translate(0, 0.25 * scale, 0);
      fork.position.y = armLen * 0.7;
      fork.rotation.z = f * 0.7;
      fork.castShadow = true;
      pivot.add(fork);
    }

    // 外側・やや上向きに
    pivot.rotation.z = -side * (Math.PI / 2 - 0.5);
    pivot.rotation.x = -0.15;
    return pivot;
  }
  g.add(makeArm(1), makeArm(-1));

  g.userData.totalHeight = yHead + rHead;
  return g;
}

// ===== 親と子の配置 =====
const group = new THREE.Group();

const parent = createSnowman(1.6);
parent.position.set(-1.9, 0, 0);
parent.rotation.y = 0.12; // 子の方へわずかに傾ける
group.add(parent);

const child = createSnowman(0.95);
child.position.set(1.7, 0, 0.4);
child.rotation.y = -0.12;
group.add(child);

// ===== 雪うさぎ(手前・足元、顔を隠さない位置) =====
function createYukiUsagi() {
  const g = new THREE.Group();

  // 白いだんご状の胴(扁平な楕円体)
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), snowMat);
  body.scale.set(1.2, 0.9, 1.15);
  body.position.y = 0.8;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 赤い目(南天の実)
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd32020, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), redMat);
    eye.position.set(s * 0.32, 1.0, 1.02);
    g.add(eye);
  }

  // 緑の葉の耳(平たい葉状)
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x3f8f4f, roughness: 0.8 })
    );
    ear.scale.set(0.18, 0.7, 0.4);
    ear.position.set(s * 0.28, 1.55, 0.35);
    ear.rotation.z = s * 0.25;
    ear.rotation.x = -0.35;
    ear.castShadow = true;
    g.add(ear);
  }

  return g;
}
const rabbit = createYukiUsagi();
rabbit.position.set(2.8, 0, 4.2);
rabbit.rotation.y = -0.3;
group.add(rabbit);

scene.add(group);

// ===== 初期視点のフレーミング =====
// 自前の寸法から全体のバウンディングを概算
const parentH = parent.userData.totalHeight;   // 最大の高さ
const halfWidth = 6.5;   // 腕を含む左右の広がりの半分
const halfDepth = 5.0;   // うさぎを含む奥行きの半分
const centerY = parentH * 0.62; // 顔寄りの中心高さ
const sceneRadius = Math.sqrt(halfWidth * halfWidth + (parentH * 0.6) * (parentH * 0.6) + halfDepth * halfDepth);

controls.target.set(0, centerY, 0);

function frameCamera() {
  const fov = camera.fov * Math.PI / 180;
  const aspect = camera.aspect;
  // 縦FOVから必要距離。横が狭い(aspect<1)ときは横FOVに合わせる
  const vFit = sceneRadius / Math.sin(fov / 2);
  const hFov = 2 * Math.atan(Math.tan(fov / 2) * aspect);
  const hFit = sceneRadius / Math.sin(hFov / 2);
  let dist = Math.max(vFit, hFit) * 0.92; // 画面の約85-90%に収める

  // ほぼ正面、わずかに上・横から
  const yaw = 0.18;
  const pitch = 0.16;
  const dir = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch)
  );
  camera.position.copy(controls.target).add(dir.multiplyScalar(dist));
}

// ===== リサイズ対応 =====
function resize() {
  let w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) { w = window.innerWidth; h = window.innerHeight; }
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  frameCamera();
  camera.lookAt(controls.target);
}
window.addEventListener('resize', resize);
resize();

// ===== 描画ループ =====
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
