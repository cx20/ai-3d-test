import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- 1. シーン・カメラ・レンダラーの初期設定 ---
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf2ebe1);
scene.fog = new THREE.FogExp2(0xf2ebe1, 0.045);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 50);
// 正方形の初期画面でかごの中の猫が大きく美しく収まる斜め俯瞰構図
camera.position.set(1.55, 2.35, 2.55);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 0.36, 0.05);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.5;
controls.maxDistance = 6.5;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();

// --- 2. プロシージャルテクスチャ生成（外部画像不使用・すべてCanvas描画） ---
function createCalicoTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // ベース：温かみのあるクリームホワイトの被毛
  cCtx.fillStyle = '#faf5ed';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // 三毛猫のブチ模様（有機的なブロッチを描画）
  const patches = [
    // 茶トラ（ジンジャー）のブチ
    { x: 0.22, y: 0.28, rx: 145, ry: 115, rot: 0.3, color: '#d6782c', sub: '#b85a16' },
    { x: 0.72, y: 0.32, rx: 165, ry: 130, rot: -0.4, color: '#dc7f32', sub: '#bd601a' },
    { x: 0.48, y: 0.76, rx: 180, ry: 120, rot: 0.15, color: '#d27328', sub: '#ae5312' },
    { x: 0.85, y: 0.72, rx: 110, ry: 95, rot: 0.6, color: '#de8336', sub: '#c0621b' },
    // 黒・濃焦げ茶のブチ
    { x: 0.34, y: 0.56, rx: 135, ry: 105, rot: -0.25, color: '#262220', sub: '#171413' },
    { x: 0.66, y: 0.58, rx: 140, ry: 110, rot: 0.45, color: '#2b2624', sub: '#191615' },
    { x: 0.16, y: 0.74, rx: 120, ry: 100, rot: -0.5, color: '#24201e', sub: '#141211' },
    { x: 0.50, y: 0.18, rx: 110, ry: 85, rot: 0.1, color: '#292422', sub: '#171413' }
  ];

  // UV境界のシームを目立たなくするため左右ラップ描画
  const drawPatch = (p, offsetX = 0) => {
    cCtx.save();
    cCtx.translate(p.x * size + offsetX, p.y * size);
    cCtx.rotate(p.rot);
    cCtx.beginPath();
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 1 + 0.16 * Math.sin(a * 3 + p.x * 10) + 0.09 * Math.cos(a * 5 + p.y * 12);
      const px = Math.cos(a) * p.rx * wobble;
      const py = Math.sin(a) * p.ry * wobble;
      if (i === 0) cCtx.moveTo(px, py);
      else cCtx.lineTo(px, py);
    }
    cCtx.closePath();
    cCtx.fillStyle = p.color;
    cCtx.fill();

    // ブチ内部に濃淡の縞・深みを入れる
    cCtx.clip();
    cCtx.strokeStyle = p.sub;
    cCtx.lineWidth = 14;
    cCtx.globalAlpha = 0.35;
    for (let s = -p.ry; s < p.ry; s += 26) {
      cCtx.beginPath();
      cCtx.moveTo(-p.rx * 1.2, s);
      cCtx.quadraticCurveTo(0, s + 12, p.rx * 1.2, s - 6);
      cCtx.stroke();
    }
    cCtx.restore();
  };

  patches.forEach(p => {
    drawPatch(p, 0);
    drawPatch(p, -size);
    drawPatch(p, size);
  });

  // 繊細な毛並みのストロークを数万本重ねて質感と境界の馴染みを作る
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const imgData = cCtx.getImageData(0, 0, size, size);
  const data = imgData.data;

  cCtx.lineCap = 'round';
  bCtx.lineCap = 'round';

  for (let i = 0; i < 42000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const idx = (iy * size + ix) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const shade = (rand() - 0.48) * 28;
    const nr = Math.min(255, Math.max(0, r + shade));
    const ng = Math.min(255, Math.max(0, g + shade));
    const nb = Math.min(255, Math.max(0, b + shade));

    const len = 7 + rand() * 11;
    const angle = Math.PI * 0.5 + (rand() - 0.5) * 0.45 + Math.sin(y * 0.015) * 0.15;
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;

    cCtx.strokeStyle = `rgba(${nr | 0}, ${ng | 0}, ${nb | 0}, 0.65)`;
    cCtx.lineWidth = 1.2 + rand() * 1.1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + dx, y + dy);
    cCtx.stroke();

    const bumpVal = (115 + rand() * 55) | 0;
    bCtx.strokeStyle = `rgba(${bumpVal}, ${bumpVal}, ${bumpVal}, 0.5)`;
    bCtx.lineWidth = 1.1;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createFabricTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, size, size);

  // 柔らかいニット・リネン風の織り目
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x / 4 + y / 4) % 2 === 0);
      ctx.fillStyle = checker ? 'rgba(255,252,246,0.45)' : 'rgba(195,182,165,0.28)';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

const calicoTex = createCalicoTextures();
const fabricTex = createFabricTexture();

// --- 3. 照明と環境光・接地影の設定 ---
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xcab9a3, 1.15);
hemiLight.position.set(0, 5, 0);
scene.add(hemiLight);

// 窓辺からの柔らかな自然光（メインのキーライト＋影）
const sunLight = new THREE.DirectionalLight(0xfff2de, 1.85);
sunLight.position.set(2.8, 4.4, 2.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 12;
const d = 2.4;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.018;
scene.add(sunLight);

// 反対側からの淡いスカイフィルライト
const fillLight = new THREE.DirectionalLight(0xdce8f7, 0.55);
fillLight.position.set(-2.5, 2.2, -2.0);
scene.add(fillLight);

// --- 4. 床面と編みかご（ウィッカーバスケット）の構築 ---
const floorMat = new THREE.MeshStandardMaterial({
  color: 0xe6ddd0,
  roughness: 0.92,
  metalness: 0.0
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// 接地影を自然に強調するプロシージャルAOシャドウプレーン
function createContactShadow(radiusX, radiusZ, opacity = 0.42) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, `rgba(42, 30, 20, ${opacity})`);
  grad.addColorStop(0.55, `rgba(42, 30, 20, ${opacity * 0.45})`);
  grad.addColorStop(1, 'rgba(42, 30, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const basketShadow = createContactShadow(1.38, 1.28, 0.48);
basketShadow.position.y = 0.002;
scene.add(basketShadow);

// 編みかごグループ
const basketGroup = new THREE.Group();
scene.add(basketGroup);

const rattanMatLight = new THREE.MeshStandardMaterial({
  color: 0xc2935b,
  roughness: 0.72,
  metalness: 0.02
});
const rattanMatDark = new THREE.MeshStandardMaterial({
  color: 0x9e713e,
  roughness: 0.78,
  metalness: 0.02
});

// かごの底板
const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.98, 0.06, 48), rattanMatDark);
baseDisc.position.y = 0.03;
baseDisc.scale.set(1.08, 1, 0.96);
baseDisc.castShadow = true;
baseDisc.receiveShadow = true;
basketGroup.add(baseDisc);

// 編み目の横リング（ラタンの束を11段積み上げ）
const ringCount = 11;
for (let i = 0; i < ringCount; i++) {
  const t = i / (ringCount - 1);
  const y = 0.055 + t * 0.44;
  const r = 1.02 + Math.pow(t, 0.85) * 0.22;
  const tubeR = 0.024;
  const ringGeo = new THREE.TorusGeometry(r, tubeR, 12, 64);
  ringGeo.rotateX(Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, i % 2 === 0 ? rattanMatLight : rattanMatDark);
  ring.position.y = y;
  ring.scale.set(1.08, 1, 0.96);
  ring.castShadow = true;
  ring.receiveShadow = true;
  basketGroup.add(ring);
}

// 編み目の縦芯（ステーク）を全周に配置
const stakeCount = 36;
for (let i = 0; i < stakeCount; i++) {
  const angle = (i / stakeCount) * Math.PI * 2;
  const curvePts = [
    new THREE.Vector3(Math.cos(angle) * 1.02 * 1.08, 0.04, Math.sin(angle) * 1.02 * 0.96),
    new THREE.Vector3(Math.cos(angle) * 1.14 * 1.08, 0.27, Math.sin(angle) * 1.14 * 0.96),
    new THREE.Vector3(Math.cos(angle) * 1.24 * 1.08, 0.49, Math.sin(angle) * 1.24 * 0.96)
  ];
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const stakeGeo = new THREE.TubeGeometry(curve, 12, 0.015, 8, false);
  const stake = new THREE.Mesh(stakeGeo, i % 2 === 0 ? rattanMatDark : rattanMatLight);
  stake.castShadow = true;
  stake.receiveShadow = true;
  basketGroup.add(stake);
}

// かごの上縁（太い三つ編み風の縁取りリム）
const rimPts1 = [];
const rimPts2 = [];
const rimSegs = 96;
for (let i = 0; i <= rimSegs; i++) {
  const a = (i / rimSegs) * Math.PI * 2;
  const wave = Math.sin(a * 18) * 0.016;
  const rx = (1.24 + wave) * 1.08;
  const rz = (1.24 - wave) * 0.96;
  const ry = 0.51 + Math.cos(a * 18) * 0.014;
  rimPts1.push(new THREE.Vector3(Math.cos(a) * rx, ry, Math.sin(a) * rz));

  const rx2 = (1.24 - wave) * 1.08;
  const rz2 = (1.24 + wave) * 0.96;
  const ry2 = 0.51 - Math.cos(a * 18) * 0.014;
  rimPts2.push(new THREE.Vector3(Math.cos(a) * rx2, ry2, Math.sin(a) * rz2));
}
const rim1 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts1, true), 120, 0.028, 10, true), rattanMatLight);
const rim2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts2, true), 120, 0.028, 10, true), rattanMatDark);
rim1.castShadow = rim2.castShadow = true;
rim1.receiveShadow = rim2.receiveShadow = true;
basketGroup.add(rim1, rim2);

// かごの中に敷かれたふかふかのクッション＆ブランケット
const cushionMat = new THREE.MeshStandardMaterial({
  map: fabricTex,
  bumpMap: fabricTex,
  bumpScale: 0.008,
  color: 0xf5efe6,
  roughness: 0.9
});
const cushionGeo = new THREE.SphereGeometry(1.06, 48, 32);
const cPos = cushionGeo.attributes.position;
for (let i = 0; i < cPos.count; i++) {
  let x = cPos.getX(i);
  let y = cPos.getY(i);
  let z = cPos.getZ(i);
  const r2 = x * x + z * z;
  // 中央が猫の重みで自然に窪み、周囲がふんわり盛り上がる形状
  if (y > 0) {
    y = y * 0.24 - Math.exp(-r2 * 1.9) * 0.09 + Math.sin(x * 7) * Math.cos(z * 7) * 0.012;
  } else {
    y = y * 0.12;
  }
  cPos.setXYZ(i, x * 1.07, y + 0.18, z * 0.95);
}
cushionGeo.computeVertexNormals();
const cushion = new THREE.Mesh(cushionGeo, cushionMat);
cushion.receiveShadow = true;
cushion.castShadow = true;
basketGroup.add(cushion);

// クッションの上の接地影
const catContactShadow = createContactShadow(0.88, 0.78, 0.38);
catContactShadow.position.set(0.0, 0.265, 0.02);
basketGroup.add(catContactShadow);

// --- 5. 三毛猫の立体モデリング（すべてコードによる有機曲面生成） ---
const catRoot = new THREE.Group();
catRoot.position.set(0.0, 0.25, 0.02);
scene.add(catRoot);

// 被毛マテリアル（Sheenを使ってビロードのような産毛の光沢を再現）
const furMaterial = new THREE.MeshPhysicalMaterial({
  map: calicoTex.map,
  bumpMap: calicoTex.bumpMap,
  bumpScale: 0.014,
  roughness: 0.84,
  metalness: 0.0,
  sheen: 0.75,
  sheenRoughness: 0.65,
  sheenColor: new THREE.Color(0xfff5e8)
});

// 顔まわり用の白い被毛マテリアル（鼻筋や頬のハチワレ模様用）
const whiteFurMaterial = new THREE.MeshPhysicalMaterial({
  bumpMap: calicoTex.bumpMap,
  bumpScale: 0.01,
  color: 0xfbf7f0,
  roughness: 0.82,
  sheen: 0.8,
  sheenRoughness: 0.6,
  sheenColor: new THREE.Color(0xffffff)
});

const gingerFurMaterial = new THREE.MeshPhysicalMaterial({
  bumpMap: calicoTex.bumpMap,
  bumpScale: 0.012,
  color: 0xd97a2e,
  roughness: 0.83,
  sheen: 0.7,
  sheenRoughness: 0.65,
  sheenColor: new THREE.Color(0xffcfa3)
});

const darkFurMaterial = new THREE.MeshPhysicalMaterial({
  bumpMap: calicoTex.bumpMap,
  bumpScale: 0.012,
  color: 0x26211f,
  roughness: 0.82,
  sheen: 0.6,
  sheenRoughness: 0.65,
  sheenColor: new THREE.Color(0x6e645f)
});

// 5-1. 丸まって眠る胴体（首〜肩〜背中〜腰〜お尻を一体の有機チューブで構築）
const spineCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.32, 0.23, 0.24),   // 首の付け根（前側・右寄り）
  new THREE.Vector3(0.46, 0.27, -0.04),  // 肩甲骨〜前背
  new THREE.Vector3(0.28, 0.30, -0.38),  // 背中の中央（一番高く丸まる部分）
  new THREE.Vector3(-0.14, 0.28, -0.44), // 腰のカーブ
  new THREE.Vector3(-0.46, 0.24, -0.18), // 骨盤・お尻
  new THREE.Vector3(-0.44, 0.17, 0.16)   // お尻の下端・太もも付け根
]);

function buildCatTorso(curve) {
  const tubularSegments = 72;
  const radialSegments = 40;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const pt = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // 猫らしい肉付きプロファイル（肩と腰がふっくら、首とお尻端で自然にすぼまる）
    const profile = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const shoulderBulge = Math.exp(-Math.pow((u - 0.22) / 0.16, 2)) * 0.045;
    const hipBulge = Math.exp(-Math.pow((u - 0.74) / 0.18, 2)) * 0.055;

    const radiusW = 0.11 + profile * 0.24 + shoulderBulge + hipBulge;
    const radiusH = 0.10 + profile * 0.20 + shoulderBulge * 0.8 + hipBulge * 0.9;

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;

      // 断面を丸みのある楕円にしつつ、背中側をややふっくら・お腹側を床に接地させる
      let lx = Math.cos(theta) * radiusW;
      let ly = Math.sin(theta) * radiusH;
      if (ly < 0) ly *= 0.78; // 底面を少し平らにしてクッションに沈み込ませる

      const vx = pt.x + lx * N.x + ly * B.x;
      let vy = pt.y + lx * N.y + ly * B.y;
      const vz = pt.z + lx * N.z + ly * B.z;

      // 床面より下にめり込まないようソフトクランプ
      if (vy < 0.01) vy = 0.01 + (vy - 0.01) * 0.2;

      positions.push(vx, vy, vz);
      uvs.push(u * 1.4, v * 1.4);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const torsoGeo = buildCatTorso(spineCurve);
// 呼吸アニメーション用に元の頂点座標を保持
const baseTorsoPos = new Float32Array(torsoGeo.attributes.position.array);
const torsoMesh = new THREE.Mesh(torsoGeo, furMaterial);
torsoMesh.castShadow = true;
torsoMesh.receiveShadow = true;
catRoot.add(torsoMesh);

// 折りたたまれた後ろ足（太もも〜かかと）のボリュームを追加して立体感を強化
const hindLegGeo = new THREE.SphereGeometry(0.21, 28, 22);
hindLegGeo.scale(1.15, 0.72, 0.88);
const hindLeg = new THREE.Mesh(hindLegGeo, furMaterial);
hindLeg.position.set(-0.34, 0.14, 0.04);
hindLeg.rotation.y = 0.45;
hindLeg.castShadow = true;
hindLeg.receiveShadow = true;
catRoot.add(hindLeg);

// 前足（顎の下にそっと添えられた白い前足と肉球の丸み）
const frontPawLeft = new THREE.Mesh(new THREE.SphereGeometry(0.088, 24, 18), whiteFurMaterial);
frontPawLeft.scale.set(1.25, 0.62, 0.92);
frontPawLeft.position.set(0.08, 0.065, 0.34);
frontPawLeft.rotation.y = -0.35;
frontPawLeft.castShadow = true;
frontPawLeft.receiveShadow = true;
catRoot.add(frontPawLeft);

const frontPawRight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), whiteFurMaterial);
frontPawRight.scale.set(1.2, 0.6, 0.9);
frontPawRight.position.set(0.22, 0.06, 0.38);
frontPawRight.rotation.y = -0.15;
frontPawRight.castShadow = true;
frontPawRight.receiveShadow = true;
catRoot.add(frontPawRight);

// 5-2. 頭部グループ（丸まって前足の上に顎を預け、少し傾けて眠る愛らしい角度）
const headGroup = new THREE.Group();
headGroup.position.set(0.21, 0.22, 0.31);
// 顔が正面〜やや斜め前を向き、少し首をかしげて気持ちよさそうに眠る姿勢
headGroup.rotation.set(0.18, -0.42, -0.22);
catRoot.add(headGroup);

// 頭蓋骨のベース（猫らしい丸みと頬のふくらみ）
const craniumGeo = new THREE.SphereGeometry(0.215, 40, 32);
const crPos = craniumGeo.attributes.position;
for (let i = 0; i < crPos.count; i++) {
  let x = crPos.getX(i);
  let y = crPos.getY(i);
  let z = crPos.getZ(i);

  // 頭頂部はやや丸く、頬（下半分・横）をふっくらさせる
  if (y < 0) {
    x *= 1.12;
    y *= 0.86;
  } else {
    x *= 1.04;
    y *= 0.95;
  }
  // 前後奥行きの調整
  z *= 1.02;
  crPos.setXYZ(i, x, y, z);
}
craniumGeo.computeVertexNormals();
const cranium = new THREE.Mesh(craniumGeo, whiteFurMaterial);
cranium.castShadow = true;
cranium.receiveShadow = true;
headGroup.add(cranium);

// 三毛猫のチャームポイント：左右非対称の「ハチワレ」ブチ模様キャップ（右側に茶トラ、左側に黒ブチ）
function createHeadPatch(side, material) {
  const geo = new THREE.SphereGeometry(0.219, 36, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (y < 0) {
      x *= 1.12;
      y *= 0.86;
    } else {
      x *= 1.04;
      y *= 0.95;
    }
    z *= 1.02;

    // 鼻筋の白いハチワレラインを残すように、片側だけ表面を少し外側に浮かせて被せる
    const isTargetSide = side > 0 ? x > 0.015 : x < -0.015;
    const isUpperBack = y > -0.04 || z < 0.02;
    const mask = (isTargetSide && isUpperBack) ? 1.006 : 0.97;

    pos.setXYZ(i, x * mask, y * mask, z * mask);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
headGroup.add(createHeadPatch(1, gingerFurMaterial)); // 向かって右（猫の左額）：茶トラブチ
headGroup.add(createHeadPatch(-1, darkFurMaterial));  // 向かって左（猫の右額）：黒ブチ

// マズル（ω型のぷっくりしたウィスカーパッド＆下顎）
const muzzleLeft = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), whiteFurMaterial);
muzzleLeft.scale.set(1.15, 0.85, 1.05);
muzzleLeft.position.set(0.044, -0.055, 0.195);
muzzleLeft.castShadow = true;
headGroup.add(muzzleLeft);

const muzzleRight = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), whiteFurMaterial);
muzzleRight.scale.set(1.15, 0.85, 1.05);
muzzleRight.position.set(-0.044, -0.055, 0.195);
muzzleRight.castShadow = true;
headGroup.add(muzzleRight);

const chin = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), whiteFurMaterial);
chin.scale.set(1.1, 0.72, 0.95);
chin.position.set(0, -0.095, 0.165);
headGroup.add(chin);

// ピンク色の小さな逆三角形の鼻
const noseGeo = new THREE.SphereGeometry(0.024, 20, 16);
const nPos = noseGeo.attributes.position;
for (let i = 0; i < nPos.count; i++) {
  let x = nPos.getX(i);
  let y = nPos.getY(i);
  let z = nPos.getZ(i);
  // 上辺が広く下にすぼまる鼻の形
  const taper = y > 0 ? 1.25 : 0.75;
  nPos.setXYZ(i, x * taper, y * 0.85, z * 0.85);
}
noseGeo.computeVertexNormals();
const noseMat = new THREE.MeshStandardMaterial({
  color: 0xe88d92,
  roughness: 0.42,
  metalness: 0.02
});
const nose = new THREE.Mesh(noseGeo, noseMat);
nose.position.set(0, -0.032, 0.236);
headGroup.add(nose);

// 口元の繊細なライン（人中とωのカーブ）
const mouthMat = new THREE.MeshStandardMaterial({ color: 0x6b4c4c, roughness: 0.7 });
const mouthCurveL = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, -0.048, 0.235),
  new THREE.Vector3(0.016, -0.072, 0.232),
  new THREE.Vector3(0.042, -0.068, 0.218)
]);
const mouthCurveR = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, -0.048, 0.235),
  new THREE.Vector3(-0.016, -0.072, 0.232),
  new THREE.Vector3(-0.042, -0.068, 0.218)
]);
headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurveL, 12, 0.0032, 6, false), mouthMat));
headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurveR, 12, 0.0032, 6, false), mouthMat));

// 閉じた目（穏やかに目を細めて眠る、わずかに下向きの弧を描くまぶたのライン）
const eyelidMat = new THREE.MeshStandardMaterial({ color: 0x3b2d28, roughness: 0.65 });
function createClosedEye(side) {
  const eyeGroup = new THREE.Group();
  const s = side; // 1 = 左目, -1 = 右目
  const pts = [
    new THREE.Vector3(s * 0.052, 0.018, 0.205),
    new THREE.Vector3(s * 0.088, 0.007, 0.194),
    new THREE.Vector3(s * 0.122, 0.019, 0.172)
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const lid = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0046, 8, false), eyelidMat);
  eyeGroup.add(lid);

  // まぶたのわずかなふくらみ
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), whiteFurMaterial);
  brow.scale.set(1.1, 0.65, 0.65);
  brow.position.set(s * 0.088, 0.018, 0.184);
  eyeGroup.add(brow);

  return eyeGroup;
}
headGroup.add(createClosedEye(1));
headGroup.add(createClosedEye(-1));

// 5-3. 耳（外側が被毛、内側が淡いピンクの耳介を持つ立体的な三角耳）
const innerEarMat = new THREE.MeshStandardMaterial({
  color: 0xf0b5b5,
  roughness: 0.72
});

function createCatEar(side, outerMat) {
  const earGroup = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.088, 0.19, 24, 10);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // 耳を前後に薄くし、前面（z > 0）を少し凹ませて耳の穴のくぼみを作る
    z *= 0.48;
    if (z > 0 && y < 0.06) {
      z *= 0.35;
    }
    // 耳の先端にわずかな丸みと反りを持たせる
    const hNorm = (y + 0.095) / 0.19;
    z += Math.sin(hNorm * Math.PI) * 0.012;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();

  const outerEar = new THREE.Mesh(geo, outerMat);
  outerEar.castShadow = true;
  outerEar.receiveShadow = true;
  earGroup.add(outerEar);

  // 耳の内側のピンク部分
  const innerGeo = geo.clone();
  const innerEar = new THREE.Mesh(innerGeo, innerEarMat);
  innerEar.scale.set(0.72, 0.82, 0.65);
  innerEar.position.set(0, -0.01, 0.014);
  earGroup.add(innerEar);

  // 頭頂部の左右に配置
  earGroup.position.set(side * 0.135, 0.195, -0.015);
  earGroup.rotation.set(0.14, side * -0.18, side * -0.34);
  return earGroup;
}

const leftEar = createCatEar(1, gingerFurMaterial);
const rightEar = createCatEar(-1, darkFurMaterial);
headGroup.add(leftEar, rightEar);

// 5-4. ひげ（頬の左右から各4本、眉上から各1本、繊細でしなやかな白いひげ）
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.35,
  transparent: true,
  opacity: 0.85
});

function addWhiskers(side) {
  const s = side;
  const cheekConfigs = [
    { y: -0.044, z: 0.212, spreadY: 0.025, len: 0.22 },
    { y: -0.055, z: 0.215, spreadY: -0.005, len: 0.24 },
    { y: -0.066, z: 0.210, spreadY: -0.032, len: 0.21 },
    { y: -0.075, z: 0.200, spreadY: -0.055, len: 0.17 }
  ];

  cheekConfigs.forEach(cfg => {
    const pts = [
      new THREE.Vector3(s * 0.058, cfg.y, cfg.z),
      new THREE.Vector3(s * (0.058 + cfg.len * 0.55), cfg.y + cfg.spreadY * 0.5 + 0.008, cfg.z - 0.015),
      new THREE.Vector3(s * (0.058 + cfg.len), cfg.y + cfg.spreadY - 0.012, cfg.z - 0.055)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0016, 5, false), whiskerMat);
    headGroup.add(mesh);
  });

  // 眉上の触毛（1本）
  const browPts = [
    new THREE.Vector3(s * 0.085, 0.072, 0.175),
    new THREE.Vector3(s * 0.115, 0.125, 0.165),
    new THREE.Vector3(s * 0.145, 0.165, 0.140)
  ];
  const browCurve = new THREE.CatmullRomCurve3(browPts);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.0014, 5, false), whiskerMat));
}
addWhiskers(1);
addWhiskers(-1);

// 5-5. 体に沿うしなやかなしっぽ（お尻から出て、前足と顔の横を優しく包み込むように沿う）
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.43, 0.17, 0.15),  // お尻の付け根
  new THREE.Vector3(-0.45, 0.085, 0.36), // 左後ろ足の脇を通って前方へ
  new THREE.Vector3(-0.24, 0.062, 0.53), // かごの手前側の縁に沿ってカーブ
  new THREE.Vector3(0.05, 0.058, 0.56),  // 前足の手前を沿う
  new THREE.Vector3(0.32, 0.062, 0.49),  // 顔の右斜め前へ
  new THREE.Vector3(0.47, 0.072, 0.34)   // ふんわり丸まったしっぽの先
]);

function buildTail(curve) {
  const tubularSegments = 64;
  const radialSegments = 24;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const pt = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // 根元から中ほどまでふっくら、先端で丸く細くなるしっぽの太さ
    const tipTaper = u > 0.82 ? Math.cos(((u - 0.82) / 0.18) * (Math.PI * 0.48)) : 1.0;
    const radius = (0.044 + Math.sin(u * Math.PI) * 0.014) * Math.max(0.18, tipTaper);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const lx = Math.cos(theta) * radius;
      const ly = Math.sin(theta) * radius * 0.88;

      const vx = pt.x + lx * N.x + ly * B.x;
      const vy = Math.max(0.02, pt.y + lx * N.y + ly * B.y);
      const vz = pt.z + lx * N.z + ly * B.z;

      positions.push(vx, vy, vz);
      uvs.push(u * 2.2, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const tailGeo = buildTail(tailCurve);
const baseTailPos = new Float32Array(tailGeo.attributes.position.array);
const tailMesh = new THREE.Mesh(tailGeo, furMaterial);
tailMesh.castShadow = true;
tailMesh.receiveShadow = true;
catRoot.add(tailMesh);

// --- 6. 静かな寝息と微細な仕草のアニメーション ---
const clock = new THREE.Clock();
const baseHeadPos = headGroup.position.clone();
const baseHeadRot = headGroup.rotation.clone();
const baseRightEarRot = rightEar.rotation.clone();
const baseLeftEarRot = leftEar.rotation.clone();

function animate() {
  requestAnimationFrame(animate);

  const t = clock.getElapsedTime();

  // 1) 静かな寝息のサイクル（吸ってゆっくり吐く非対称な正弦波・約3.8秒周期）
  const breathCycle = t * 1.65;
  const breath = Math.pow((Math.sin(breathCycle) + 1) * 0.5, 1.45);

  // 胴体の肋骨〜背中付近が呼吸に合わせて優しく膨らみ、沈む
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const bx = baseTorsoPos[i * 3];
    const by = baseTorsoPos[i * 3 + 1];
    const bz = baseTorsoPos[i * 3 + 2];

    // 胸〜背中の中央エリア（x: 0.0〜0.45, z: -0.45〜0.1）を中心に膨張
    const dx = (bx - 0.25) / 0.38;
    const dz = (bz + 0.16) / 0.38;
    const weight = Math.exp(-(dx * dx + dz * dz)) * Math.max(0, by - 0.06);

    const expand = breath * 0.065 * weight;
    tPos.setXYZ(
      i,
      bx + (bx - 0.05) * expand * 0.65,
      by + expand * 1.15,
      bz + (bz + 0.05) * expand * 0.65
    );
  }
  tPos.needsUpdate = true;

  // 2) 呼吸に連動した頭のわずかな上下と傾き
  headGroup.position.y = baseHeadPos.y + breath * 0.0055;
  headGroup.rotation.x = baseHeadRot.x - breath * 0.014;
  headGroup.rotation.z = baseHeadRot.z + Math.sin(t * 0.7) * 0.008;

  // 3) 時折ぴくりと動く耳の微細な反応（眠りの中で音に反応する仕草）
  const earTwitchPhase = t % 7.5;
  let twitch = 0;
  if (earTwitchPhase > 5.8 && earTwitchPhase < 6.25) {
    twitch = Math.sin(((earTwitchPhase - 5.8) / 0.45) * Math.PI * 2) * 0.085;
  }
  rightEar.rotation.z = baseRightEarRot.z + twitch;
  leftEar.rotation.z = baseLeftEarRot.z - twitch * 0.4;

  // 4) しっぽの先端が夢を見るようにごくわずかに揺らぐ動き
  const tailPos = tailGeo.attributes.position;
  const tailWave = Math.sin(t * 1.15) * 0.009;
  for (let i = 0; i < tailPos.count; i++) {
    const bx = baseTailPos[i * 3];
    const by = baseTailPos[i * 3 + 1];
    const bz = baseTailPos[i * 3 + 2];

    // しっぽの後半（x > 0.0）ほどしなやかに動く
    const tipFactor = Math.max(0, (bx + 0.1) / 0.6);
    const w = tipFactor * tipFactor;
    tailPos.setXYZ(
      i,
      bx + tailWave * w * 0.5,
      by + Math.max(0, tailWave * w * 0.4),
      bz + tailWave * w
    );
  }
  tailPos.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

// --- 7. ウィンドウリサイズ対応 ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

animate();
