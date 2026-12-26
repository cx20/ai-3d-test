import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b16);
scene.fog = new THREE.Fog(0x070b16, 7.5, 18);

const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 80);
camera.position.set(0.12, 0.74, 3.02);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.06, 0.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 1.45;
controls.maxDistance = 7.5;
controls.minPolarAngle = 0.28;
controls.maxPolarAngle = Math.PI * 0.52;
controls.update();

scene.add(makeSky());
scene.add(makeStars());

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 32, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false })
);
moon.position.set(-1.35, 1.92, -2.55);
scene.add(moon);

const halo = new THREE.Mesh(
  new THREE.RingGeometry(0.5, 0.95, 48),
  new THREE.MeshBasicMaterial({
    color: 0xffe2a4,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  })
);
halo.position.copy(moon.position);
scene.add(halo);

const hemi = new THREE.HemisphereLight(0x243454, 0x100e0c, 0.55);
scene.add(hemi);

const moonLight = new THREE.DirectionalLight(0xc9d7ff, 1.85);
moonLight.position.set(-4.2, 6.2, 2.4);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 0.5;
moonLight.shadow.camera.far = 18;
moonLight.shadow.camera.left = -4.5;
moonLight.shadow.camera.right = 4.5;
moonLight.shadow.camera.top = 4.5;
moonLight.shadow.camera.bottom = -4.5;
moonLight.shadow.bias = -0.00035;
moonLight.target.position.set(0, 0.35, 0);
scene.add(moonLight, moonLight.target);

const rim = new THREE.DirectionalLight(0xffe3b0, 2.6);
rim.position.set(0.4, 2.4, -4.2);
scene.add(rim);

const fill = new THREE.DirectionalLight(0x7e92b8, 0.38);
fill.position.set(1.6, 1.1, 3.4);
scene.add(fill);

const moonPoint = new THREE.PointLight(0xffe7b8, 6, 14, 2);
moonPoint.position.copy(moon.position);
scene.add(moonPoint);

const furMat = new THREE.MeshPhysicalMaterial({
  color: 0x0c0c0f,
  roughness: 0.58,
  metalness: 0.04,
  sheen: 1,
  sheenColor: new THREE.Color(0x9a917f),
  sheenRoughness: 0.42,
});
const bellyMat = furMat.clone();
bellyMat.color = new THREE.Color(0x17161c);
const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x4a2b34, roughness: 0.72 });
const noseMat = new THREE.MeshPhysicalMaterial({
  color: 0x241016,
  roughness: 0.28,
  metalness: 0.02,
  clearcoat: 0.7,
  clearcoatRoughness: 0.18,
});
const eyeMat = new THREE.MeshPhysicalMaterial({
  color: 0xffc83d,
  emissive: 0xffb000,
  emissiveIntensity: 0.9,
  roughness: 0.16,
  metalness: 0.04,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
});
const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070608 });
const catchMat = new THREE.MeshBasicMaterial({ color: 0xfff6df });
const whiskerMat = new THREE.MeshStandardMaterial({
  color: 0xd5cfc4,
  roughness: 0.45,
  metalness: 0.05,
});
const outlineMat = new THREE.MeshBasicMaterial({
  color: 0xffe1aa,
  side: THREE.BackSide,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

function addOutline(mesh, scale = 1.045) {
  const shell = new THREE.Mesh(mesh.geometry, outlineMat);
  shell.scale.setScalar(scale);
  shell.castShadow = false;
  shell.receiveShadow = false;
  mesh.add(shell);
  return mesh;
}

function furMesh(geometry, material = furMat, outline = 1.04) {
  const mesh = new THREE.Mesh(geometry, material);
  if (outline) addOutline(mesh, outline);
  return mesh;
}

const whiskerPivots = [];
const tailSegs = [];
const legs = [];
const eyes = [];

const cat = new THREE.Group();
const body = new THREE.Group();
cat.add(body);
scene.add(cat);

const torso = furMesh(new THREE.SphereGeometry(0.34, 28, 20));
torso.scale.set(1.55, 0.92, 0.78);
torso.position.set(0.02, 0.6, 0);
body.add(torso);

const chest = furMesh(new THREE.SphereGeometry(0.22, 24, 18));
chest.scale.set(1.05, 0.92, 0.82);
chest.position.set(0.36, 0.56, 0);
body.add(chest);

const belly = furMesh(new THREE.SphereGeometry(0.2, 20, 16), bellyMat, 0);
belly.scale.set(1.15, 0.72, 0.7);
belly.position.set(0.05, 0.5, 0);
body.add(belly);

const rump = furMesh(new THREE.SphereGeometry(0.24, 24, 18));
rump.scale.set(1.05, 0.98, 0.86);
rump.position.set(-0.4, 0.62, 0);
body.add(rump);

const neck = furMesh(new THREE.SphereGeometry(0.12, 16, 12));
neck.scale.set(1.15, 1.05, 0.9);
neck.position.set(0.52, 0.7, 0);
body.add(neck);

const head = new THREE.Group();
head.position.set(0.74, 0.9, 0);
body.add(head);

const cranium = furMesh(new THREE.SphereGeometry(0.2, 28, 20));
cranium.scale.set(1.05, 0.96, 0.92);
head.add(cranium);

const cheek = furMesh(new THREE.SphereGeometry(0.1, 16, 12), furMat, 0);
cheek.scale.set(1.1, 0.85, 1.15);
cheek.position.set(0.08, -0.04, 0);
head.add(cheek);

const muzzle = furMesh(new THREE.SphereGeometry(0.09, 18, 14), bellyMat, 1.03);
muzzle.scale.set(1.25, 0.78, 0.95);
muzzle.position.set(0.16, -0.07, 0.015);
head.add(muzzle);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), noseMat);
nose.scale.set(1.05, 0.75, 0.8);
nose.position.set(0.268, -0.055, 0.02);
head.add(nose);

function makeEye(z) {
  const socket = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.6 })
  );
  socket.scale.set(1.05, 0.82, 0.55);
  socket.position.set(0.1, 0.03, z);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 18, 14), eyeMat);
  eye.scale.set(1.12, 0.78, 0.52);
  eye.position.set(0.012, 0, 0.012 * Math.sign(z || 1));
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), pupilMat);
  pupil.scale.set(0.45, 1.7, 0.35);
  pupil.position.set(0.02, 0, 0.02);
  const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), catchMat);
  catchLight.position.set(0.012, 0.012, 0.026);
  eye.add(pupil, catchLight);
  socket.add(eye);
  head.add(socket);
  eyes.push(eye);
}
makeEye(0.1);
makeEye(-0.1);

function makeEar(z, tilt) {
  const ear = new THREE.Group();
  ear.position.set(-0.02, 0.15, z);
  ear.rotation.z = tilt;
  ear.rotation.y = z > 0 ? -0.25 : 0.25;
  const outer = furMesh(new THREE.ConeGeometry(0.075, 0.2, 4), furMat, 1.05);
  outer.rotation.y = Math.PI / 4;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), innerEarMat);
  inner.rotation.y = Math.PI / 4;
  inner.position.set(0.015, -0.02, 0.01 * Math.sign(z));
  ear.add(outer, inner);
  const tuft = furMesh(new THREE.ConeGeometry(0.012, 0.05, 4), furMat, 0);
  tuft.position.set(0, 0.11, 0);
  ear.add(tuft);
  head.add(ear);
  return ear;
}
const earL = makeEar(0.07, -0.18);
const earR = makeEar(-0.07, 0.18);

function addWhiskers(zSign) {
  const origin = new THREE.Group();
  origin.position.set(0.2, -0.07, 0.05 * zSign);
  for (let i = 0; i < 4; i++) {
    const len = 0.3 + (i % 2) * 0.07;
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0015, len, 4), whiskerMat);
    hair.rotation.z = Math.PI / 2;
    hair.position.x = len / 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = (i - 1.5) * 0.14;
    pivot.rotation.y = zSign * (0.42 + i * 0.1);
    pivot.userData.baseZ = pivot.rotation.z;
    pivot.userData.baseY = pivot.rotation.y;
    pivot.add(hair);
    origin.add(pivot);
    whiskerPivots.push(pivot);
  }
  head.add(origin);
}
addWhiskers(1);
addWhiskers(-1);

function makeLeg(x, z, front) {
  const upperLen = front ? 0.28 : 0.3;
  const lowerLen = front ? 0.26 : 0.28;
  const hip = new THREE.Group();
  hip.position.set(x, 0.58, z);
  const upper = furMesh(new THREE.CapsuleGeometry(front ? 0.045 : 0.05, upperLen * 0.72, 4, 8), furMat, 1.03);
  upper.position.y = -upperLen * 0.42;
  const knee = new THREE.Group();
  knee.position.y = -upperLen;
  const lower = furMesh(new THREE.CapsuleGeometry(front ? 0.034 : 0.032, lowerLen * 0.7, 3, 8), furMat, 1.03);
  lower.position.y = -lowerLen * 0.4;
  const paw = furMesh(new THREE.SphereGeometry(0.046, 12, 10), furMat, 1.03);
  paw.scale.set(1.2, 0.5, 0.78);
  paw.position.y = -lowerLen;
  paw.position.x = 0.015;
  const bean = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x2a161c, roughness: 0.5 })
  );
  bean.scale.set(1.1, 0.45, 0.7);
  bean.position.set(0.02, -0.012, 0.02 * Math.sign(z || 1));
  paw.add(bean);
  knee.add(lower, paw);
  hip.add(upper, knee);
  body.add(hip);
  legs.push({ hip, knee, paw, front, left: z > 0 });
}
makeLeg(0.4, 0.09, true);
makeLeg(0.26, -0.09, true);
makeLeg(-0.34, 0.1, false);
makeLeg(-0.18, -0.1, false);

const tail = new THREE.Group();
tail.position.set(-0.56, 0.66, 0);
body.add(tail);
const tailBaseZ = [0.72, -0.26, -0.18, -0.08, -0.03, 0.0, -0.04, -0.1, -0.18, -0.12];
let tailParent = tail;
for (let i = 0; i < 10; i++) {
  const seg = new THREE.Group();
  const len = 0.1;
  const radius = 0.042 - i * 0.003;
  const mesh = furMesh(new THREE.CapsuleGeometry(radius, len * 0.85, 3, 8), furMat, 1.04);
  mesh.position.y = len * 0.45;
  const next = new THREE.Group();
  next.position.y = len;
  seg.add(mesh, next);
  seg.userData.baseZ = tailBaseZ[i];
  tailParent.add(seg);
  tailSegs.push(seg);
  tailParent = next;
}

const tuftGeo = new THREE.ConeGeometry(0.014, 0.055, 4);
const tufts = new THREE.InstancedMesh(tuftGeo, furMat, 90);
const dummy = new THREE.Object3D();
for (let i = 0; i < 90; i++) {
  const u = i / 90;
  const along = -0.5 + u * 1.25;
  const arch = Math.sin(u * Math.PI) * 0.06;
  dummy.position.set(along, 0.74 + arch + (i % 5) * 0.004, ((i * 17) % 7) * 0.012 - 0.036);
  dummy.rotation.set(((i % 5) - 2) * 0.18, i, -0.6 + u * 0.3);
  dummy.scale.setScalar(0.55 + (i % 4) * 0.18);
  dummy.updateMatrix();
  tufts.setMatrixAt(i, dummy.matrix);
}
tufts.castShadow = false;
body.add(tufts);

cat.traverse((obj) => {
  if (!obj.isMesh || (obj.material && obj.material.transparent)) return;
  obj.castShadow = true;
  obj.receiveShadow = true;
});
tufts.castShadow = false;
tufts.receiveShadow = false;

const contact = new THREE.Mesh(
  new THREE.CircleGeometry(0.62, 28),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false })
);
contact.rotation.x = -Math.PI / 2;
contact.position.set(0.02, 0.012, 0);
contact.scale.set(1.25, 1, 0.42);
scene.add(contact);

const wallMat = new THREE.MeshStandardMaterial({ color: 0x241f1b, roughness: 0.92 });
const wall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.45, 0.42), wallMat);
wall.position.y = -0.725;
wall.receiveShadow = true;
wall.castShadow = true;
scene.add(wall);

const cap = new THREE.Mesh(
  new THREE.BoxGeometry(7.28, 0.07, 0.5),
  new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.8 })
);
cap.position.y = -0.02;
cap.receiveShadow = true;
cap.castShadow = true;
scene.add(cap);

const brickGeo = new THREE.BoxGeometry(0.29, 0.07, 0.035);
const brickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
const cols = 23;
const rows = 13;
const bricks = new THREE.InstancedMesh(brickGeo, brickMat, cols * rows);
const brickColor = new THREE.Color();
let brickIndex = 0;
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    dummy.position.set(-3.25 + c * 0.305 + (r % 2) * 0.15, -0.1 - r * 0.092, 0.222);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bricks.setMatrixAt(brickIndex, dummy.matrix);
    brickColor.setHSL(0.07, 0.14, 0.15 + ((r * 3 + c) % 5) * 0.015);
    bricks.setColorAt(brickIndex, brickColor);
    brickIndex++;
  }
}
bricks.receiveShadow = true;
scene.add(bricks);

for (const x of [-3.45, 3.45]) {
  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 1.62, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x2c261f, roughness: 0.84 })
  );
  post.position.set(x, -0.7, 0.28);
  post.castShadow = true;
  post.receiveShadow = true;
  scene.add(post);
}

const street = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 10),
  new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 1 })
);
street.rotation.x = -Math.PI / 2;
street.position.set(0, -1.45, 1.6);
street.receiveShadow = true;
scene.add(street);

function createRoofGeometry(width, depth, height) {
  const hw = width / 2;
  const hd = depth / 2;
  const positions = [
    -hw, 0, -hd, hw, 0, -hd, hw, height, 0,
    -hw, 0, -hd, hw, height, 0, -hw, height, 0,
    -hw, 0, hd, hw, height, 0, hw, 0, hd,
    -hw, 0, hd, -hw, height, 0, hw, height, 0,
    hw, 0, -hd, hw, 0, hd, hw, height, 0,
    -hw, 0, hd, -hw, 0, -hd, -hw, height, 0,
    -hw, 0, -hd, -hw, 0, hd, hw, 0, hd,
    -hw, 0, -hd, hw, 0, hd, hw, 0, -hd,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function makeHouse(x, z, w, d, h, roofH, color) {
  const group = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
  );
  walls.position.y = h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  const roof = new THREE.Mesh(
    createRoofGeometry(w + 0.2, d + 0.18, roofH),
    new THREE.MeshStandardMaterial({ color: 0x1a2734, roughness: 0.7, side: THREE.DoubleSide })
  );
  roof.position.y = h;
  roof.castShadow = true;
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffc48a,
    emissive: 0xff8e3a,
    emissiveIntensity: 0.85,
    roughness: 0.32,
  });
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.04), winMat);
  win.position.set(-w * 0.18, h * 0.58, d / 2 + 0.02);
  const win2 = win.clone();
  win2.position.x = w * 0.2;
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.36, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x2a231e, roughness: 0.86 })
  );
  chimney.position.set(w * 0.22, h + roofH * 0.42, -0.04);
  chimney.castShadow = true;
  group.add(walls, roof, win, win2, chimney);
  group.position.set(x, -0.62, z);
  const lamp = new THREE.PointLight(0xffa05a, 0.35, 2.8, 2);
  lamp.position.set(x, h * 0.5 - 0.62, z + d / 2 + 0.2);
  scene.add(lamp);
  return group;
}

scene.add(makeHouse(-2.55, -1.55, 1.35, 1.05, 1.05, 0.48, 0x2a3038));
scene.add(makeHouse(-1.15, -2.35, 1.15, 0.95, 0.85, 0.4, 0x34302a));
scene.add(makeHouse(1.45, -1.7, 1.4, 1.1, 1.2, 0.55, 0x2e3338));
scene.add(makeHouse(2.7, -2.7, 1.25, 1.0, 0.95, 0.5, 0x3a332c));

function makeSky() {
  const geo = new THREE.SphereGeometry(36, 28, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 36;
    c.setHSL(0.62, 0.42, THREE.MathUtils.lerp(0.012, 0.07, Math.max(0, y)));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })
  );
}

function makeStars() {
  const positions = [];
  for (let i = 0; i < 160; i++) {
    const theta = (i * 2.399) % (Math.PI * 2);
    const phi = ((i * 0.37) % 1) * 0.7;
    const r = 28;
    positions.push(
      Math.cos(theta) * Math.sin(phi) * r,
      3.5 + Math.cos(phi) * 10,
      -6 + Math.sin(theta) * Math.sin(phi) * r
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xfff4d2, size: 1.35, sizeAttenuation: false, fog: false })
  );
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  let width = rect.width;
  let height = rect.height;
  if (width < 2 || height < 2) {
    const side = Math.min(window.innerWidth, window.innerHeight) || 800;
    width = side;
    height = side;
  }
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener("resize", resize);
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(resize).observe(canvas);
}

const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();
  const gait = t * 6.1;

  body.position.y = Math.abs(Math.sin(gait)) * 0.022;
  body.rotation.z = Math.sin(gait) * 0.018;
  chest.scale.y = 0.92 + Math.sin(t * 1.7) * 0.015;

  head.rotation.z = Math.sin(gait + 0.6) * 0.035;
  head.rotation.x = Math.sin(t * 0.7) * 0.03;
  head.position.y = 0.9 + Math.sin(gait * 2) * 0.008;

  const blinkWave = Math.sin(t * 0.52);
  const blink = blinkWave > 0.965 ? (blinkWave - 0.965) / 0.035 : 0;
  for (const eye of eyes) eye.scale.y = 0.78 * (1 - blink * 0.92);

  earL.rotation.z = -0.18 + Math.sin(t * 1.6) * 0.035;
  earR.rotation.z = 0.18 + Math.sin(t * 1.6 + 0.4) * 0.035;

  for (const leg of legs) {
    const phase = (leg.front ? 0 : Math.PI) + (leg.left ? 0 : Math.PI);
    const swing = Math.sin(gait + phase);
    const lift = Math.max(0, Math.cos(gait + phase));
    leg.hip.rotation.z = swing * (leg.front ? 0.42 : 0.38);
    const bend = 0.28 + lift * 0.85;
    leg.knee.rotation.z = leg.front ? -bend : bend * 0.85;
    leg.paw.rotation.z = -leg.hip.rotation.z - leg.knee.rotation.z;
  }

  tailSegs.forEach((seg, i) => {
    seg.rotation.z = seg.userData.baseZ + Math.sin(t * 2.1 - i * 0.45) * 0.035 * (0.3 + i / 10);
    seg.rotation.x = Math.sin(t * 1.4 - i * 0.35) * 0.025;
  });

  whiskerPivots.forEach((pivot, i) => {
    pivot.rotation.z = pivot.userData.baseZ + Math.sin(t * 2.8 + i) * 0.025;
    pivot.rotation.y = pivot.userData.baseY + Math.sin(t * 1.9 + i * 0.7) * 0.03;
  });

  contact.scale.set(1.22 + Math.sin(gait) * 0.04, 1, 0.4);
  contact.position.x = Math.sin(gait) * 0.03;
  halo.lookAt(camera.position);

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
