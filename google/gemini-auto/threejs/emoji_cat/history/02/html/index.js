import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f3ea);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0.15, 7.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.08, 0);
controls.minDistance = 3.5;
controls.maxDistance = 14;
controls.update();

// ライティング（毛並みの陰影と顔の立体感が際立つよう調整）
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8c788, 1.35);
hemiLight.position.set(0, 6, 3);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff9ed, 1.35);
keyLight.position.set(3.2, 4.5, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xffe9c4, 0.55);
fillLight.position.set(-4.0, -1.5, 3.5);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.65);
rimLight.position.set(0, 3.5, -4.5);
scene.add(rimLight);

// 擬似乱数（毎回安定した美しい毛並みを生成）
let seed = 4219;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// 絵文字 🐱 の配色定義
const PALETTE = {
  baseYellow: new THREE.Color(0xfdcb58),
  lightCream: new THREE.Color(0xffe599),
  warmOrange: new THREE.Color(0xf4900c),
  stripeBrown: new THREE.Color(0xc1694f),
  earInnerPink: new THREE.Color(0xf490a0),
  nosePink: new THREE.Color(0xea596e),
  darkBrown: new THREE.Color(0x292f33),
  mouthBrown: new THREE.Color(0x662113),
  whiskerColor: new THREE.Color(0x553739),
  eyeHighlight: new THREE.Color(0xffffff)
};

// 頭部の形状定義関数（少し下膨れで丸みのある猫顔）
const HEAD_RX = 1.62;
const HEAD_RY = 1.44;
const HEAD_RZ = 1.32;

function deformHeadPoint(v) {
  // v は単位球上のベクトル
  let x = v.x * HEAD_RX;
  let y = v.y * HEAD_RY;
  let z = v.z * HEAD_RZ;

  // 頬（下半分）をふっくら広げる
  if (y < 0.25) {
    const cheekFactor = Math.sin(Math.min(1, (0.25 - y) / 1.69) * Math.PI);
    x *= 1.0 + 0.11 * cheekFactor;
    z += 0.08 * cheekFactor * Math.max(0, v.z);
  }
  // 顎先をほんのり丸く絞る
  if (y < -0.75) {
    const chinFactor = (-0.75 - y) / 0.69;
    x *= 1.0 - 0.08 * chinFactor * chinFactor;
  }
  // マズル（鼻・口元周辺）のわずかな立体的な盛り上がり
  const muzzleDist = Math.hypot(v.x * 1.15, (v.y + 0.22) * 1.25);
  if (v.z > 0.3 && muzzleDist < 0.65) {
    const m = Math.cos((muzzleDist / 0.65) * (Math.PI * 0.5));
    z += 0.14 * m * m * v.z;
  }

  return new THREE.Vector3(x, y, z);
}

// 任意の方向ベクトルから頭部表面の座標と外向き法線を取得
function getHeadSurface(dir) {
  const d = dir.clone().normalize();
  const pos = deformHeadPoint(d);

  // 数値微分で正確な法線を算出
  const eps = 0.005;
  const up = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const t1 = new THREE.Vector3().crossVectors(up, d).normalize();
  const t2 = new THREE.Vector3().crossVectors(d, t1).normalize();

  const p1 = deformHeadPoint(d.clone().addScaledVector(t1, eps).normalize());
  const p2 = deformHeadPoint(d.clone().addScaledVector(t2, eps).normalize());

  const v1 = p1.sub(pos);
  const v2 = p2.sub(pos);
  const normal = new THREE.Vector3().crossVectors(v1, v2).normalize();
  if (normal.dot(d) < 0) normal.negate();

  return { pos, normal };
}

const catGroup = new THREE.Group();
scene.add(catGroup);

// 1. 頭部のベースメッシュ（毛の隙間から肌が見えないよう同系色のふんわりベース）
const headGeo = new THREE.SphereGeometry(1, 64, 48);
const posAttr = headGeo.attributes.position;
const headColors = new Float32Array(posAttr.count * 3);

for (let i = 0; i < posAttr.count; i++) {
  const v = new THREE.Vector3().fromBufferAttribute(posAttr, i);
  const deformed = deformHeadPoint(v);
  posAttr.setXYZ(i, deformed.x, deformed.y, deformed.z);

  // ベースカラーにもほのかなグラデーション
  const c = PALETTE.baseYellow.clone();
  if (deformed.y < -0.15 && deformed.z > 0.3) {
    c.lerp(PALETTE.lightCream, 0.35);
  }
  headColors[i * 3] = c.r;
  headColors[i * 3 + 1] = c.g;
  headColors[i * 3 + 2] = c.b;
}
headGeo.setAttribute('color', new THREE.BufferAttribute(headColors, 3));
headGeo.computeVertexNormals();

const headMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  metalness: 0.02
});
const headMesh = new THREE.Mesh(headGeo, headMat);
headMesh.castShadow = true;
headMesh.receiveShadow = true;
catGroup.add(headMesh);

// 2. 三角の耳（左右対称の丸みを帯びた三角形メッシュ + 内側のピンク）
function createEarGeometry(isLeft) {
  const sign = isLeft ? -1 : 1;
  // 丸みのある三角錐をベースに頂点変形
  const geo = new THREE.ConeGeometry(0.68, 1.35, 32, 16);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);

  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i); // -0.675 ～ +0.675
    let z = p.getZ(i);

    const t = (y + 0.675) / 1.35; // 0 (根元) -> 1 (耳先)
    // 前後に少し平たくし、三角のシルエットに近づける
    z *= 0.56;
    x *= 1.08;

    // 耳先を少し丸める
    if (t > 0.85) {
      const tipT = (t - 0.85) / 0.15;
      y -= 0.08 * tipT * tipT;
    }

    // 前面（z > 0）の中央を少し凹ませて耳のカップ形状を作る
    const rNorm = Math.hypot(x / 0.68, z / 0.38);
    if (z > 0 && t > 0.12 && t < 0.85 && rNorm < 0.85) {
      const cup = Math.cos((rNorm / 0.85) * Math.PI * 0.5) * Math.sin(((t - 0.12) / 0.73) * Math.PI);
      z -= 0.14 * cup;
    }

    // 外側へわずかに反らす
    x += sign * 0.08 * t * t;

    p.setXYZ(i, x, y, z);

    // 色分け：前面の内側はピンク、外側・縁・背面は黄色
    const isInner = z > 0.02 && Math.abs(x) < 0.44 * (1 - t * 0.78) && t > 0.12 && t < 0.82;
    const col = isInner ? PALETTE.earInnerPink : PALETTE.baseYellow;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const leftEarMesh = new THREE.Mesh(
  createEarGeometry(true),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
);
leftEarMesh.position.set(-0.98, 1.32, -0.06);
leftEarMesh.rotation.set(0.08, 0.16, 0.36);
leftEarMesh.castShadow = true;
leftEarMesh.receiveShadow = true;
catGroup.add(leftEarMesh);

const rightEarMesh = new THREE.Mesh(
  createEarGeometry(false),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
);
rightEarMesh.position.set(0.98, 1.32, -0.06);
rightEarMesh.rotation.set(0.08, -0.16, -0.36);
rightEarMesh.castShadow = true;
rightEarMesh.receiveShadow = true;
catGroup.add(rightEarMesh);

// 3. 毛並み（短いふわふわした毛の束を InstancedMesh で高密度配置し毛流れを表現）
// 1本1本の毛束は少しカーブした細長い円錐（根元が太く先端が尖る）
const furStrandGeo = new THREE.ConeGeometry(0.032, 0.19, 5, 3);
// 根元を原点 (0,0,0) に移動し、+Y 方向に伸びるように調整
furStrandGeo.translate(0, 0.095, 0);
const fPos = furStrandGeo.attributes.position;
for (let i = 0; i < fPos.count; i++) {
  const fy = fPos.getY(i);
  const ratio = fy / 0.19;
  // 毛先にわずかな自然な反り（カール）を付ける
  fPos.setZ(i, fPos.getZ(i) + 0.022 * ratio * ratio);
}
furStrandGeo.computeVertexNormals();

const furMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.78,
  metalness: 0.02
});

const furTransforms = [];
const furColors = [];
const upVec = new THREE.Vector3(0, 1, 0);

// 額の縞模様判定（トラ猫風の縦3本縞）
function isForeheadStripe(x, y, z) {
  if (z < 0.25 || y < 0.48 || y > 1.26) return false;
  // 中央の縞（少し長め）
  if (Math.abs(x) < 0.075 && y > 0.50 && y < 1.22) return true;
  // 左右の縞（やや短め・少しハの字）
  const sideDist = Math.abs(Math.abs(x) - 0.28);
  if (sideDist < 0.068 && y > 0.56 && y < 1.14) return true;
  return false;
}

// 顔のパーツ（目・鼻・口）のすぐ上は毛を短くするか避けて、パーツが埋まらないようにする
function getFaceFeatureMask(x, y, z) {
  if (z < 0.5) return 1.0;
  // 左目・右目周辺
  const dEyeL = Math.hypot((x + 0.54) / 0.28, (y - 0.14) / 0.30);
  const dEyeR = Math.hypot((x - 0.54) / 0.28, (y - 0.14) / 0.30);
  // 鼻・口周辺
  const dMouth = Math.hypot(x / 0.44, (y + 0.34) / 0.32);

  const minD = Math.min(dEyeL, dEyeR, dMouth);
  if (minD < 0.85) return 0.0; // パーツ直下は生やさない
  if (minD < 1.15) return (minD - 0.85) / 0.30; // 周囲は短く馴染ませる
  return 1.0;
}

// 頭部の毛並みサンプリング（フィボナッチ球面分布＋ジッターで均一かつ自然な密度）
const HEAD_FUR_COUNT = 5400;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

for (let i = 0; i < HEAD_FUR_COUNT; i++) {
  const t = i / HEAD_FUR_COUNT;
  const y0 = 1 - 2 * t;
  const radius = Math.sqrt(Math.max(0, 1 - y0 * y0));
  const theta = goldenAngle * i + (rand() - 0.5) * 0.12;

  const dir = new THREE.Vector3(
    Math.cos(theta) * radius + (rand() - 0.5) * 0.04,
    y0 + (rand() - 0.5) * 0.04,
    Math.sin(theta) * radius + (rand() - 0.5) * 0.04
  ).normalize();

  const { pos, normal } = getHeadSurface(dir);
  const featureScale = getFaceFeatureMask(pos.x, pos.y, pos.z);
  if (featureScale <= 0.05) continue;

  // 毛流れの方向ベクトルを計算：
  // 1. 額〜頭頂部は後ろ・上へ流れる
  // 2. 頬は外側・斜め下へふわっと流れる
  // 3. 顎下は下へ流れる
  const flowDir = new THREE.Vector3();
  if (pos.y > 0.35) {
    // 額から頭頂・後頭部へ
    flowDir.set(pos.x * 0.45, 0.65, -0.55);
  } else if (pos.y > -0.45) {
    // 目の横〜頬：左右外向き＋やや下向き＋少し後ろへ
    flowDir.set(Math.sign(pos.x || 1) * 0.95, -0.28, -0.35);
  } else {
    // 顎・首元：下向き＋外側
    flowDir.set(pos.x * 0.5, -0.85, -0.25);
  }
  flowDir.normalize();

  // 法線（立ち上がり）と毛流れ（寝かせ）をブレンド（頬の輪郭は少し立ち上げてふわふわ感を強調）
  const isCheekEdge = Math.abs(pos.z) < 0.55 && Math.abs(pos.x) > 1.15;
  const layFactor = isCheekEdge ? 0.52 : 0.68;
  const strandDir = normal.clone().lerp(flowDir, layFactor).normalize();

  // わずかなランダム揺らぎで生きた毛並みに
  strandDir.x += (rand() - 0.5) * 0.14;
  strandDir.y += (rand() - 0.5) * 0.14;
  strandDir.z += (rand() - 0.5) * 0.14;
  strandDir.normalize();

  const quat = new THREE.Quaternion().setFromUnitVectors(upVec, strandDir);

  // スケール（輪郭付近と頬は少し長めでふわふわ、顔の中心付近は短め）
  const centerFront = Math.max(0, pos.z / HEAD_RZ);
  const baseLen = (0.72 + 0.42 * (1 - centerFront) + (isCheekEdge ? 0.25 : 0)) * featureScale;
  const scaleLen = baseLen * (0.85 + rand() * 0.35);
  const scaleThick = (0.8 + rand() * 0.35) * (0.7 + 0.3 * featureScale);

  const rootPos = pos.clone().addScaledVector(normal, -0.025);
  const mat4 = new THREE.Matrix4().compose(
    rootPos,
    quat,
    new THREE.Vector3(scaleThick, scaleLen, scaleThick)
  );
  furTransforms.push(mat4);

  // 毛色の決定（額の縞、頬・口元のハイライト、全体のイエローグラデーション）
  const col = PALETTE.baseYellow.clone();
  if (isForeheadStripe(pos.x, pos.y, pos.z)) {
    col.copy(PALETTE.stripeBrown);
    col.offsetHSL(0, 0, (rand() - 0.5) * 0.04);
  } else {
    // 口元・頬の下半分は少し明るいクリームイエロー
    if (pos.y < -0.05 && pos.z > 0.2) {
      const mFactor = Math.min(1, (-pos.y) / 1.1) * Math.min(1, pos.z / 1.0);
      col.lerp(PALETTE.lightCream, mFactor * 0.42);
    }
    // 頭頂・輪郭・影になる部分は少し温かみのあるオレンジ寄り
    if (pos.y > 0.6 || pos.z < -0.2) {
      col.lerp(PALETTE.warmOrange, 0.22 * rand());
    }
    col.offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05);
  }
  furColors.push(col);
}

// 耳の毛並みサンプリング（外側・縁・付け根のふわふわ毛）
function addEarFur(earMesh, isLeft) {
  earMesh.updateMatrixWorld(true);
  const sign = isLeft ? -1 : 1;
  const EAR_FUR_COUNT = 680;

  for (let i = 0; i < EAR_FUR_COUNT; i++) {
    const t = Math.pow(rand(), 0.75); // 0: 根元 -> 1: 耳先
    const angle = rand() * Math.PI * 2;
    const rMax = 0.68 * (1 - t * 0.94);

    let lx = Math.cos(angle) * rMax * 1.08;
    let ly = -0.675 + t * 1.35;
    let lz = Math.sin(angle) * rMax * 0.56;

    if (t > 0.85) {
      const tipT = (t - 0.85) / 0.15;
      ly -= 0.08 * tipT * tipT;
    }
    const rNorm = Math.hypot(lx / 0.68, lz / 0.38);
    if (lz > 0 && t > 0.12 && t < 0.85 && rNorm < 0.85) {
      const cup = Math.cos((rNorm / 0.85) * Math.PI * 0.5) * Math.sin(((t - 0.12) / 0.73) * Math.PI);
      lz -= 0.14 * cup;
    }
    lx += sign * 0.08 * t * t;

    // 耳の内側ピンク部分の中央は毛を控えめに（根元だけ白いほわ毛を生やす）
    const isInnerPink = lz > 0.02 && Math.abs(lx) < 0.42 * (1 - t * 0.78) && t > 0.16 && t < 0.82;
    if (isInnerPink) continue;

    const localPos = new THREE.Vector3(lx, ly, lz);
    const worldPos = localPos.clone().applyMatrix4(earMesh.matrixWorld);

    // 耳の毛流れは根元から耳先（+Y）へ向かう
    const localOut = new THREE.Vector3(Math.cos(angle) * 0.55, 0.85, Math.sin(angle) * 0.45).normalize();
    const worldDir = localOut.transformDirection(earMesh.matrixWorld).normalize();
    worldDir.x += (rand() - 0.5) * 0.12;
    worldDir.y += (rand() - 0.5) * 0.12;
    worldDir.z += (rand() - 0.5) * 0.12;
    worldDir.normalize();

    const quat = new THREE.Quaternion().setFromUnitVectors(upVec, worldDir);

    // 耳の付け根内側に少し長めのふわふわ耳毛
    const isEarTuft = lz > 0 && t < 0.25 && Math.abs(lx) < 0.32;
    const lenScale = isEarTuft ? 0.95 + rand() * 0.35 : 0.68 + rand() * 0.32;
    const thickScale = 0.75 + rand() * 0.3;

    const mat4 = new THREE.Matrix4().compose(
      worldPos.addScaledVector(worldDir, -0.02),
      quat,
      new THREE.Vector3(thickScale, lenScale, thickScale)
    );
    furTransforms.push(mat4);

    const col = isEarTuft
      ? PALETTE.lightCream.clone()
      : PALETTE.baseYellow.clone().lerp(PALETTE.warmOrange, t * 0.25 * rand());
    col.offsetHSL(0, 0, (rand() - 0.5) * 0.04);
    furColors.push(col);
  }
}

addEarFur(leftEarMesh, true);
addEarFur(rightEarMesh, false);

const furInstanced = new THREE.InstancedMesh(furStrandGeo, furMat, furTransforms.length);
for (let i = 0; i < furTransforms.length; i++) {
  furInstanced.setMatrixAt(i, furTransforms[i]);
  furInstanced.setColorAt(i, furColors[i]);
}
furInstanced.instanceMatrix.needsUpdate = true;
if (furInstanced.instanceColor) furInstanced.instanceColor.needsUpdate = true;
furInstanced.castShadow = true;
furInstanced.receiveShadow = true;
catGroup.add(furInstanced);

// 4. 顔の部品（表面に沿って配置し、毛並みに埋まらないよう明確に浮かせる）
const featuresGroup = new THREE.Group();
catGroup.add(featuresGroup);

// 4-1. 黒い目（縦長の丸みのあるアーモンド〜楕円立体＋つややかなハイライト）
function createEye(isLeft) {
  const sign = isLeft ? -1 : 1;
  const eyeGroup = new THREE.Group();

  const eyeGeo = new THREE.SphereGeometry(1, 32, 24);
  eyeGeo.scale(0.145, 0.225, 0.085);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.darkBrown,
    roughness: 0.18,
    metalness: 0.05
  });
  const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
  eyeMesh.castShadow = true;
  eyeGroup.add(eyeMesh);

  // 小さな光のハイライト球（表情を生き生きさせる）
  const hiGeo = new THREE.SphereGeometry(0.032, 16, 16);
  const hiMat = new THREE.MeshBasicMaterial({ color: PALETTE.eyeHighlight });
  const hiMesh = new THREE.Mesh(hiGeo, hiMat);
  hiMesh.position.set(-0.042, 0.072, 0.074);
  eyeGroup.add(hiMesh);

  const dir = new THREE.Vector3(sign * 0.34, 0.10, 0.93).normalize();
  const { pos, normal } = getHeadSurface(dir);
  eyeGroup.position.copy(pos).addScaledVector(normal, 0.055);
  eyeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

  return eyeGroup;
}

featuresGroup.add(createEye(true));
featuresGroup.add(createEye(false));

// 4-2. 小さなピンクの鼻（丸みのある逆三角形メッシュ）
function createNose() {
  const shape = new THREE.Shape();
  const w = 0.135;
  const h = 0.095;
  shape.moveTo(0, -h);
  shape.quadraticCurveTo(w * 0.85, -h * 0.15, w, h * 0.55);
  shape.quadraticCurveTo(w * 0.95, h, 0, h * 0.92);
  shape.quadraticCurveTo(-w * 0.95, h, -w, h * 0.55);
  shape.quadraticCurveTo(-w * 0.85, -h * 0.15, 0, -h);

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035
  });
  extrudeGeo.center();

  const noseMat = new THREE.MeshStandardMaterial({
    color: PALETTE.nosePink,
    roughness: 0.32,
    metalness: 0.02
  });
  const noseMesh = new THREE.Mesh(extrudeGeo, noseMat);
  noseMesh.castShadow = true;

  const dir = new THREE.Vector3(0, -0.14, 0.99).normalize();
  const { pos, normal } = getHeadSurface(dir);
  noseMesh.position.copy(pos).addScaledVector(normal, 0.068);
  noseMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

  return noseMesh;
}

featuresGroup.add(createNose());

// 4-3. ω形の口（鼻の下から左右に丸くカーブする立体チューブ）
function createMouth() {
  const mouthGroup = new THREE.Group();
  const mouthMat = new THREE.MeshStandardMaterial({
    color: PALETTE.mouthBrown,
    roughness: 0.45
  });

  // 鼻の下の縦線＋左右のωカーブを頭部表面に沿って生成
  function buildMouthCurve(sideSign) {
    const pts = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0: 鼻下中央 -> 1: 口角の外側
      let dirX, dirY;
      if (t < 0.28) {
        // 鼻の下から少し下へ降りる
        const st = t / 0.28;
        dirX = 0;
        dirY = -0.17 - 0.07 * st;
      } else {
        // ωの丸いカーブを描いて外側へ上がる
        const ct = (t - 0.28) / 0.72;
        const angle = Math.PI * (1.0 - ct * 0.88); // π -> 0.12π
        dirX = sideSign * (0.115 + 0.115 * Math.cos(angle));
        dirY = -0.24 - 0.085 * Math.sin(angle);
      }
      const dir = new THREE.Vector3(dirX, dirY, 1.0).normalize();
      const { pos, normal } = getHeadSurface(dir);
      // 毛に埋まらないよう表面からしっかり浮かせる
      pts.push(pos.addScaledVector(normal, 0.068));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 28, 0.024, 12, false);
  }

  const leftCurveMesh = new THREE.Mesh(buildMouthCurve(-1), mouthMat);
  const rightCurveMesh = new THREE.Mesh(buildMouthCurve(1), mouthMat);
  leftCurveMesh.castShadow = true;
  rightCurveMesh.castShadow = true;

  mouthGroup.add(leftCurveMesh, rightCurveMesh);

  // 口端を丸く整えるキャップ球
  [-1, 1].forEach((sideSign) => {
    const endDir = new THREE.Vector3(sideSign * 0.222, -0.271, 1.0).normalize();
    const { pos, normal } = getHeadSurface(endDir);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), mouthMat);
    cap.position.copy(pos).addScaledVector(normal, 0.068);
    mouthGroup.add(cap);
  });

  return mouthGroup;
}

featuresGroup.add(createMouth());

// 4-4. 左右のひげ（頬から外側へ優雅に伸びる2本×左右の立体チューブ）
function createWhiskers() {
  const whiskerGroup = new THREE.Group();
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.whiskerColor,
    roughness: 0.5
  });

  const configs = [
    // 上段のひげ（少し上向き〜水平に広がる）
    { yStart: -0.16, yEnd: -0.06, zEndOffset: 0.12, lenX: 2.38 },
    // 下段のひげ（やや下向きにカーブして広がる）
    { yStart: -0.28, yEnd: -0.36, zEndOffset: 0.05, lenX: 2.28 }
  ];

  [-1, 1].forEach((sideSign) => {
    configs.forEach((cfg) => {
      const startDir = new THREE.Vector3(sideSign * 0.68, cfg.yStart, 0.72).normalize();
      const { pos: p0, normal: n0 } = getHeadSurface(startDir);
      // 根元も頬の毛並みより外側から生やす
      const startPt = p0.clone().addScaledVector(n0, 0.075);

      const midPt = new THREE.Vector3(
        sideSign * (cfg.lenX * 0.68),
        (cfg.yStart + cfg.yEnd) * 0.5 + 0.03,
        startPt.z * 0.72 + cfg.zEndOffset
      );

      const endPt = new THREE.Vector3(
        sideSign * cfg.lenX,
        cfg.yEnd,
        startPt.z * 0.42 + cfg.zEndOffset
      );

      const curve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
      // 根元から先端にかけて少しずつ細くなるカスタムチューブ
      const tubularSegments = 24;
      const radialSegments = 10;
      const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.022, radialSegments, false);

      const tPos = tubeGeo.attributes.position;
      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        const center = curve.getPointAt(u);
        const taper = 1.0 - 0.55 * u; // 先端に向かって細く
        for (let j = 0; j <= radialSegments; j++) {
          const idx = i * (radialSegments + 1) + j;
          const vx = tPos.getX(idx) - center.x;
          const vy = tPos.getY(idx) - center.y;
          const vz = tPos.getZ(idx) - center.z;
          tPos.setXYZ(
            idx,
            center.x + vx * taper,
            center.y + vy * taper,
            center.z + vz * taper
          );
        }
      }
      tubeGeo.computeVertexNormals();

      const whiskerMesh = new THREE.Mesh(tubeGeo, whiskerMat);
      whiskerMesh.castShadow = true;
      whiskerGroup.add(whiskerMesh);

      // 先端の丸みキャップ
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.022 * 0.45, 8, 8), whiskerMat);
      tipCap.position.copy(endPt);
      whiskerGroup.add(tipCap);
    });
  });

  return whiskerGroup;
}

featuresGroup.add(createWhiskers());

// ウィンドウリサイズ対応 & 画面サイズに応じた最適なフレーミング調整
function updateCameraFraming() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);

  // 正面から耳先と左右のひげ先（幅約4.9、高さ約3.6）が大きく余裕をもって収まる距離を計算
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const targetWidth = 5.35;
  const targetHeight = 4.15;
  const distV = targetHeight / (2 * Math.tan(fovRad / 2));
  const distH = targetWidth / (2 * Math.tan(fovRad / 2) * aspect);
  const idealDist = Math.max(distV, distH);

  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
  camera.position.copy(controls.target).addScaledVector(dir, idealDist);
  controls.update();
}

updateCameraFraming();
window.addEventListener('resize', updateCameraFraming);

// アニメーションループ
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  // 生き生きとしたごくわずかな呼吸のような揺れ
  catGroup.position.y = Math.sin(elapsed * 1.8) * 0.025;
  catGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.015;

  controls.update();
  renderer.render(scene, camera);
}

animate();
