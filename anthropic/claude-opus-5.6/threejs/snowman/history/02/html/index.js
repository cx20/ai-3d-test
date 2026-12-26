import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------
// 基本設定
// ---------------------------------------------------------------
const canvas = document.querySelector('canvas');
document.documentElement.style.height = '100%';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.display = 'block';
canvas.style.touchAction = 'none';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0a68c);
scene.fog = new THREE.Fog(0xeeb09c, 28, 140);

const BASE_FOV = 35;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 400);
camera.position.set(0.2, 3.9, 11.4);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.15, 2.65, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 25;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

// ---------------------------------------------------------------
// ヘルパー
// ---------------------------------------------------------------
let seed = 20251;
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
const range = (min, max) => min + (max - min) * random();

function material(color, roughness = 0.85, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, ...options });
}

function addMesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 頂点を変形し、継ぎ目のない滑らかな法線を作り直す
function deform(geometry, callback) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const merged = mergeVertices(geometry, 1e-4);
  const position = merged.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    callback(p);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  merged.computeVertexNormals();
  return merged;
}

// 2点間を結ぶ、先細りの枝
function addLimb(parent, start, end, startRadius, endRadius, mat) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const mesh = addMesh(
    parent,
    new THREE.CylinderGeometry(endRadius, startRadius, direction.length(), 9),
    mat
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  return mesh;
}

// ---------------------------------------------------------------
// マテリアル
// ---------------------------------------------------------------
const snowMat = material(0xf3f6ff, 0.9);
const coalMat = material(0x090a0d, 0.28);
const carrotMat = material(0xf47716, 0.65);
const carrotLineMat = material(0xc95209, 0.8);
const branchMat = material(0x5b3825, 0.95);
const hatMat = material(0xcf1826, 0.95);
const cuffMat = material(0xe52c36, 0.95);
const scarfMat = material(0x168344, 0.95);
const scarfDarkMat = material(0x0c6434, 0.95);
const firMat = material(0x1e5b3b, 0.95, { side: THREE.DoubleSide });
const needleMat = material(0x2b7049, 0.95);

// ---------------------------------------------------------------
// 夕方の光
// ---------------------------------------------------------------
scene.add(new THREE.HemisphereLight(0xc3caff, 0xd8a7a0, 1.2));

const sunLight = new THREE.DirectionalLight(0xffd0a0, 2.3);
sunLight.position.set(-7, 7, 10);
sunLight.target.position.set(0, 2, 0);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -8;
sunLight.shadow.camera.right = 8;
sunLight.shadow.camera.top = 8;
sunLight.shadow.camera.bottom = -8;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 35;
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight, sunLight.target);

const rimLight = new THREE.DirectionalLight(0xff9b86, 0.8);
rimLight.position.set(7, 5, -8);
scene.add(rimLight);

// ---------------------------------------------------------------
// 空、太陽、雲
// ---------------------------------------------------------------
function createSky() {
  const geometry = new THREE.SphereGeometry(180, 48, 96);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const stops = [
    [-1, new THREE.Color(0xffc591)],
    [0, new THREE.Color(0xffc591)],
    [0.09, new THREE.Color(0xf4a08a)],
    [0.24, new THREE.Color(0xac7dab)],
    [0.6, new THREE.Color(0x48528f)],
    [1.01, new THREE.Color(0x29366e)]
  ];
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i) / 180;
    let k = 0;
    while (k < stops.length - 2 && h > stops[k + 1][0]) k++;
    const t = THREE.MathUtils.clamp(
      (h - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1
    );
    color.lerpColors(stops[k][1], stops[k + 1][1], t);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // 光の方向にある太陽(視点を回すと見える)
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(6, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe2a0, fog: false })
  );
  sun.position.set(-80, 45, 115);
  scene.add(sun);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf6b5a5, fog: false });
  const cloudGeometry = new THREE.SphereGeometry(1, 24, 14);
  for (const [x, y, z, s] of [
    [-18, 19, -75, 1], [15, 23, -85, 1.1], [-42, 25, -80, 1.3], [46, 19, -75, 1.2]
  ]) {
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(cloudGeometry, cloudMat);
      puff.position.set(x + (i - 1.5) * 3.4 * s, y + (i % 2) * 0.45 * s, z);
      puff.scale.set((3.8 - Math.abs(i - 1.5) * 0.7) * s, 0.65 * s, 1.2 * s);
      scene.add(puff);
    }
  }
}

// ---------------------------------------------------------------
// 雪の野原
// ---------------------------------------------------------------
function groundHeight(x, z) {
  const blend = THREE.MathUtils.smoothstep(Math.hypot(x, z), 4, 22);
  return blend * (
    0.32 * Math.sin(x * 0.17 + 0.7) * Math.cos(z * 0.14) +
    0.18 * Math.sin(x * 0.31 + z * 0.22)
  );
}

function createField() {
  const geometry = new THREE.PlaneGeometry(300, 300, 180, 180);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, groundHeight(position.getX(i), position.getZ(i)));
  }
  geometry.computeVertexNormals();
  const ground = addMesh(scene, geometry, material(0xe9ecfb, 0.95));
  ground.castShadow = false;

  // 遠くの丘
  const hillGeometry = new THREE.SphereGeometry(1, 48, 24);
  const hillMat = material(0xc4b9d8, 1);
  for (const [x, z, w, h] of [
    [-42, -85, 40, 8], [4, -100, 46, 10], [48, -88, 38, 7],
    [-90, -20, 38, 9], [92, -10, 40, 8], [-35, 100, 48, 8], [50, 95, 45, 7]
  ]) {
    const hill = new THREE.Mesh(hillGeometry, hillMat);
    hill.position.set(x, -1, z);
    hill.scale.set(w, h, 24);
    scene.add(hill);
  }

  const dummy = new THREE.Object3D();

  // 遠景の木立
  const farTreeCount = 46;
  const farTrees = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1, 3.8, 9), material(0x586b7b, 1), farTreeCount
  );
  for (let i = 0; i < farTreeCount; i++) {
    const angle = range(0, Math.PI * 2);
    const distance = range(42, 66);
    const scale = range(0.6, 1.25);
    const x = Math.sin(angle) * distance;
    const z = Math.cos(angle) * distance;
    dummy.position.set(x, groundHeight(x, z) + 1.8 * scale, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    farTrees.setMatrixAt(i, dummy.matrix);
  }
  farTrees.computeBoundingSphere();
  scene.add(farTrees);

  // 雪から顔を出す枯れ草
  const tuftCount = 65;
  const bladesPerTuft = 6;
  const blades = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.018, 0.55, 5).translate(0, 0.24, 0),
    material(0xa98357, 1),
    tuftCount * bladesPerTuft
  );
  let index = 0;
  for (let i = 0; i < tuftCount; i++) {
    const angle = range(0, Math.PI * 2);
    const distance = range(4.7, 24);
    const cx = Math.sin(angle) * distance;
    const cz = Math.cos(angle) * distance;
    for (let j = 0; j < bladesPerTuft; j++) {
      const x = cx + range(-0.13, 0.13);
      const z = cz + range(-0.13, 0.13);
      dummy.position.set(x, groundHeight(x, z), z);
      dummy.rotation.set(range(-0.45, 0.45), 0, range(-0.45, 0.45));
      dummy.scale.setScalar(range(0.55, 1.15));
      dummy.updateMatrix();
      blades.setMatrixAt(index++, dummy.matrix);
    }
  }
  blades.castShadow = true;
  blades.computeBoundingSphere();
  scene.add(blades);
}

// ---------------------------------------------------------------
// 雪だるま
// ---------------------------------------------------------------
function createSnowball(radius, phase) {
  return deform(new THREE.SphereGeometry(radius, 72, 48), (p) => {
    const bump =
      Math.sin(p.x * 6 + phase) * Math.sin(p.y * 7 - phase) +
      Math.sin(p.z * 8 + p.x * 3 + phase);
    p.multiplyScalar(1 + bump * 0.005);
  });
}

function createHat(head) {
  const hat = new THREE.Group();
  hat.rotation.z = -0.07;
  head.add(hat);

  // 縦の編み目がある帽子本体
  const dome = deform(
    new THREE.SphereGeometry(0.62, 144, 32, 0, Math.PI * 2, 0, Math.PI / 2),
    (p) => {
      const angle = Math.atan2(p.z, p.x);
      const edge = Math.min(1, Math.hypot(p.x, p.z) / 0.3);
      const rib = 1 + 0.026 * edge * Math.cos(angle * 24);
      p.x *= rib;
      p.z *= rib;
      p.y *= 1.1;
    }
  );
  addMesh(hat, dome, hatMat, 0, 0.42, 0);

  // 折り返しのゴム編み
  const ribGeometry = new THREE.CapsuleGeometry(0.065, 0.15, 5, 10);
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    addMesh(
      hat, ribGeometry, cuffMat,
      Math.sin(angle) * 0.6, 0.41, Math.cos(angle) * 0.6
    );
  }

  // 毛糸のポンポン
  const pompom = new THREE.Group();
  pompom.position.y = 1.18;
  hat.add(pompom);
  addMesh(pompom, new THREE.SphereGeometry(0.15, 20, 14), cuffMat);
  const yarnGeometry = new THREE.SphereGeometry(0.047, 8, 6);
  for (let i = 0; i < 70; i++) {
    const y = 1 - (2 * (i + 0.5)) / 70;
    const r = Math.sqrt(1 - y * y);
    const angle = i * 2.399963;
    addMesh(
      pompom, yarnGeometry, cuffMat,
      Math.cos(angle) * r * 0.15, y * 0.15, Math.sin(angle) * r * 0.15
    );
  }
}

function createScarf(parent, bodyY, bodyRadius) {
  const ringRadius = 0.58;
  const ringGeometry = deform(
    new THREE.TorusGeometry(ringRadius, 0.17, 20, 180),
    (p) => {
      const angle = Math.atan2(p.y, p.x);
      const cx = Math.cos(angle) * ringRadius;
      const cy = Math.sin(angle) * ringRadius;
      const k = 1 + 0.055 * Math.cos(angle * 36);
      p.set(cx + (p.x - cx) * k, cy + (p.y - cy) * k, p.z * k);
    }
  );
  ringGeometry.rotateX(Math.PI / 2);
  addMesh(parent, ringGeometry, scarfMat, 0, 3.47, 0);

  const bodySurfaceZ = (x, y) => Math.sqrt(
    Math.max(0, bodyRadius ** 2 - x ** 2 - (y - bodyY) ** 2)
  );

  // 胴体の丸みに沿って垂れる布
  function addTail(centerX, topY, length, lean, zOffset, mat) {
    const place = (x, y, z) => {
      const px = centerX + x + (topY - y) * lean;
      return [px, y, Math.max(bodySurfaceZ(px, y), 0.48) + zOffset + z];
    };
    const geometry = new THREE.BoxGeometry(0.29, length, 0.08, 12, 28, 1);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i) + topY - length / 2;
      const ridge = 0.01 * Math.cos((x / 0.29) * Math.PI * 8);
      position.setXYZ(i, ...place(x, y, position.getZ(i) + ridge));
    }
    geometry.computeVertexNormals();
    addMesh(parent, geometry, mat);

    const bottom = topY - length;
    for (let i = 0; i < 6; i++) {
      const x = -0.12 + i * 0.048;
      addLimb(
        parent,
        place(x, bottom + 0.025, 0),
        place(x * 1.1, bottom - 0.12, 0),
        0.018, 0.013, mat
      );
    }
  }

  addTail(0.48, 3.37, 0.68, 0.24, 0.055, scarfDarkMat);
  addTail(0.33, 3.38, 0.92, 0.04, 0.1, scarfMat);

  const knot = addMesh(
    parent, new THREE.SphereGeometry(0.19, 28, 20), scarfMat, 0.36, 3.43, 0.61
  );
  knot.scale.set(1, 0.88, 0.75);
  knot.rotation.z = -0.25;
}

function createSnowman() {
  const snowman = new THREE.Group();
  snowman.position.set(-1.15, 0, 0);
  snowman.rotation.y = 0.3;
  scene.add(snowman);

  const bodyY = 2.7;
  const bodyRadius = 0.92;
  addMesh(snowman, createSnowball(1.25, 0.4), snowMat, 0, 1.1, 0);
  addMesh(snowman, createSnowball(bodyRadius, 1.8), snowMat, 0, bodyY, 0);

  const mound = addMesh(
    snowman, new THREE.SphereGeometry(1, 40, 20), snowMat, 0, 0, 0
  );
  mound.scale.set(1.35, 0.17, 1.3);

  const head = new THREE.Group();
  head.position.y = 3.95;
  snowman.add(head);
  addMesh(head, createSnowball(0.7, 3.1), snowMat);
  const faceZ = (x, y) => Math.sqrt(0.7 ** 2 - x * x - y * y);

  // 黒い目と小さなハイライト
  const eyeGeometry = new THREE.SphereGeometry(0.083, 24, 18);
  const glintGeometry = new THREE.SphereGeometry(0.017, 10, 8);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const x of [-0.235, 0.235]) {
    const y = 0.13;
    const z = faceZ(x, y) + 0.018;
    addMesh(head, eyeGeometry, coalMat, x, y, z);
    const glint = addMesh(
      head, glintGeometry, glintMat, x - 0.026, y + 0.03, z + 0.071
    );
    glint.castShadow = false;
  }

  // にんじんの鼻
  const nose = new THREE.Group();
  nose.position.set(0, -0.02, 0.94);
  nose.rotation.x = 0.06;
  head.add(nose);
  addMesh(
    nose,
    new THREE.ConeGeometry(0.115, 0.64, 24).rotateX(Math.PI / 2),
    carrotMat
  );
  for (const z of [-0.16, -0.04, 0.09]) {
    const radius = 0.115 * (0.32 - z) / 0.64;
    addMesh(
      nose, new THREE.TorusGeometry(radius, 0.005, 6, 24), carrotLineMat, 0, 0, z
    );
  }

  // 小石を並べた笑顔
  const mouthGeometry = new THREE.SphereGeometry(0.034, 14, 10);
  for (let i = 0; i < 7; i++) {
    const angle = -1.1 + (i / 6) * 2.2;
    const x = Math.sin(angle) * 0.27;
    const y = -0.05 - Math.cos(angle) * 0.18;
    addMesh(head, mouthGeometry, coalMat, x, y, faceZ(x, y) + 0.008);
  }

  createHat(head);
  createScarf(snowman, bodyY, bodyRadius);

  // ボタン
  const buttonGeometry = new THREE.SphereGeometry(0.075, 20, 14);
  for (const y of [3.0, 2.68, 2.36]) {
    const z = Math.sqrt(bodyRadius ** 2 - (y - bodyY) ** 2);
    addMesh(snowman, buttonGeometry, coalMat, 0, y, z + 0.015);
  }

  // 枝の腕
  for (const side of [-1, 1]) {
    const elbow = [side * 1.22, 3.02, 0.15];
    const wrist = [side * 1.62, side < 0 ? 3.55 : 3.4, 0.2];
    addLimb(snowman, [side * 0.72, 2.8, 0.08], elbow, 0.066, 0.052, branchMat);
    addLimb(snowman, elbow, wrist, 0.052, 0.034, branchMat);
    addMesh(snowman, new THREE.SphereGeometry(0.053, 12, 8), branchMat, ...elbow);
    addMesh(snowman, new THREE.SphereGeometry(0.035, 10, 8), branchMat, ...wrist);
    for (const [dx, dy, dz] of [
      [0.27, 0.12, 0.03], [0.14, 0.32, 0.06], [-0.08, 0.29, -0.02]
    ]) {
      addLimb(
        snowman, wrist,
        [wrist[0] + side * dx, wrist[1] + dy, wrist[2] + dz],
        0.028, 0.012, branchMat
      );
    }
    addLimb(
      snowman, [side * 1.34, 3.17, 0.16], [side * 1.6, 3.12, 0.28],
      0.026, 0.011, branchMat
    );
  }
}

// ---------------------------------------------------------------
// 雪をかぶったモミの木
// ---------------------------------------------------------------
function createRadialSurface(rows, columns, pointAt) {
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < columns; j++) {
      positions.push(...pointAt(i / rows, (j / columns) * Math.PI * 2));
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const next = (j + 1) % columns;
      const a = i * columns + j;
      const b = i * columns + next;
      const c = (i + 1) * columns + j;
      const d = (i + 1) * columns + next;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createFirTree() {
  const tree = new THREE.Group();
  tree.position.set(2.05, 0, -1);
  scene.add(tree);

  addMesh(tree, new THREE.CylinderGeometry(0.15, 0.24, 1.7, 14), branchMat, 0, 0.8, 0);
  const mound = addMesh(tree, new THREE.SphereGeometry(1, 36, 18), snowMat);
  mound.scale.set(0.85, 0.18, 0.8);

  const tierCount = 5;
  const needlesPerTier = 150;
  const needles = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.033, 0.26, 5).translate(0, 0.09, 0),
    needleMat,
    tierCount * needlesPerTier
  );
  needles.castShadow = true;
  needles.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  let needleIndex = 0;

  for (let i = 0; i < tierCount; i++) {
    const baseY = 0.65 + i * 0.93;
    const radius = 1.3 - i * 0.235;
    const height = 1.5 - i * 0.1;
    const lobes = 11 - i;
    const phase = i * 1.37;

    const branchPoint = (t, angle) => {
      const lobe = Math.cos(angle * lobes + phase);
      const r = 0.015 + radius * Math.pow(t, 1.1) * (1 + 0.11 * t * lobe);
      const y = baseY + height * (1 - t) - 0.1 * t * t * lobe;
      return [Math.cos(angle) * r, y, Math.sin(angle) * r];
    };

    addMesh(tree, createRadialSurface(18, 132, branchPoint), firMat);

    // 枝の上に積もった、厚みと不規則な縁のある雪
    const snow = createRadialSurface(24, 132, (s, angle) => {
      const edge =
        0.76 +
        0.11 * Math.cos(angle * lobes + phase) +
        0.045 * Math.sin(angle * 3 + phase);
      const [x, y, z] = branchPoint(s * edge, angle);
      const thickness = 0.085 * Math.sqrt(1 - Math.pow(s, 6)) - 0.012;
      return [
        x + Math.cos(angle) * thickness * 0.65 * Math.min(1, s * 5),
        y + thickness,
        z + Math.sin(angle) * thickness * 0.65 * Math.min(1, s * 5)
      ];
    });
    addMesh(tree, snow, snowMat);

    for (let j = 0; j < needlesPerTier; j++) {
      const angle = range(0, Math.PI * 2);
      dummy.position.set(...branchPoint(range(0.86, 1), angle));
      direction.set(Math.cos(angle), range(-0.85, -0.25), Math.sin(angle)).normalize();
      dummy.quaternion.setFromUnitVectors(up, direction);
      dummy.scale.setScalar(range(0.7, 1.1) * (1 - i * 0.08));
      dummy.updateMatrix();
      needles.setMatrixAt(needleIndex++, dummy.matrix);
    }
  }
  needles.computeBoundingSphere();
  tree.add(needles);
}

createSky();
createField();
createSnowman();
createFirTree();

// ---------------------------------------------------------------
// リサイズと描画
// ---------------------------------------------------------------
function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const aspect = width / height;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);

  // 縦長画面では画角を広げ、横方向が切れないようにする
  const halfTan = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
  camera.fov = THREE.MathUtils.radToDeg(
    2 * Math.atan(halfTan / Math.min(1, aspect))
  );
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
