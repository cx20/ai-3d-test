import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0xe6ddd2);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe6ddd2);
scene.fog = new THREE.Fog(0xe6ddd2, 5.5, 10);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.09).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
camera.position.set(0.22, 1.2, 1.78);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.02, 1.04, 0.22);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.15;
controls.maxDistance = 4.2;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

const root = new THREE.Group();
root.rotation.y = -0.22;
scene.add(root);

const blackFur = new THREE.MeshPhysicalMaterial({
  color: 0x1b1714,
  roughness: 0.84,
  metalness: 0,
  sheen: 1,
  sheenRoughness: 0.62,
  sheenColor: new THREE.Color(0x4a433c)
});
const whiteFur = new THREE.MeshPhysicalMaterial({
  color: 0xf6f3ec,
  roughness: 0.74,
  metalness: 0,
  sheen: 1,
  sheenRoughness: 0.4,
  sheenColor: new THREE.Color(0xfffaf4)
});
const blazeMat = whiteFur.clone();
blazeMat.polygonOffset = true;
blazeMat.polygonOffsetFactor = -2;
blazeMat.polygonOffsetUnits = -2;
const earMat = new THREE.MeshPhysicalMaterial({
  color: 0xf0a8ad,
  roughness: 0.55,
  sheen: 0.4,
  sheenColor: new THREE.Color(0xffd0d4)
});
const noseMat = new THREE.MeshPhysicalMaterial({
  color: 0xf29aab,
  roughness: 0.42,
  sheen: 0.6,
  sheenColor: new THREE.Color(0xffc0cc)
});
const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7a3d48, roughness: 0.6 });
const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.45 });
const irisMat = new THREE.MeshPhysicalMaterial({
  color: 0x8ea24a,
  roughness: 0.18,
  metalness: 0.04,
  clearcoat: 1,
  clearcoatRoughness: 0.08
});
const cardboard = new THREE.MeshStandardMaterial({ color: 0xc4956a, roughness: 0.93, metalness: 0.02 });
const cardboardDark = new THREE.MeshStandardMaterial({ color: 0x8d6846, roughness: 0.96 });
const yarnMat = new THREE.MeshStandardMaterial({ color: 0xd4212c, roughness: 0.62 });
const yarnDeep = new THREE.MeshStandardMaterial({ color: 0xa3121c, roughness: 0.7 });

function unit(i, salt) {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function displace(geo, amount, seed) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);
    const face = Math.max(0, nz) * (1 - Math.min(1, Math.abs(ny)));
    const amp = amount * (1 - face * 0.78);
    const s = (unit(i, seed) - 0.45) * amp;
    pos.setXYZ(i, pos.getX(i) + nx * s, pos.getY(i) + ny * s, pos.getZ(i) + nz * s);
  }
  geo.computeVertexNormals();
}

function furrySphere(radius, w, h, material, fluff, seed) {
  const geo = new THREE.SphereGeometry(radius, w, h);
  displace(geo, fluff, seed);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function tufts(parent, material, count, radius, length, placer) {
  const geo = new THREE.ConeGeometry(radius, length, 4);
  geo.translate(0, length * 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    placer(dummy, i);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);
}

function softDisc(radius, strength, color) {
  const group = new THREE.Group();
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * t, 36),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: strength * Math.pow(1 - t, 1.5) + 0.012,
        depthWrite: false
      })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = i * 0.0004;
    group.add(disc);
  }
  return group;
}

function addTube(parent, a, b, radius, material) {
  const path = new THREE.LineCurve3(a, b);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 1, radius, 5, false), material);
  parent.add(mesh);
  return mesh;
}

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(7, 48),
  new THREE.MeshStandardMaterial({ color: 0xd3c6b6, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const boxShade = softDisc(1.15, 0.07, 0x3a312a);
boxShade.position.set(0, 0.001, 0.02);
root.add(boxShade);
const yarnShade = softDisc(0.28, 0.08, 0x3a312a);
yarnShade.position.set(0.78, 0.001, 1.02);
root.add(yarnShade);

const hemi = new THREE.HemisphereLight(0xfff6ec, 0x8d7562, 0.55);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff3e4, 2.35);
key.position.set(-1.7, 3.5, 2.1);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.4;
key.shadow.camera.far = 8;
key.shadow.camera.left = -2.2;
key.shadow.camera.right = 2.2;
key.shadow.camera.top = 2.2;
key.shadow.camera.bottom = -2.2;
key.shadow.bias = -0.00035;
scene.add(key);
const fill = new THREE.DirectionalLight(0xd7e4ff, 0.42);
fill.position.set(2.4, 1.4, 1.2);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffe7c8, 0.85);
rim.position.set(-2.4, 2.1, -1.8);
scene.add(rim);

function makeBox() {
  const g = new THREE.Group();
  const W = 1.62;
  const H = 0.8;
  const D = 1.28;
  const T = 0.045;
  const add = (w, h, d, x, y, z, mat = cardboard) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.012), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  add(W, 0.04, D, 0, 0.02, 0);
  add(T, H - 0.04, D, -W / 2 + T / 2, H / 2, 0);
  add(T, H - 0.04, D, W / 2 - T / 2, H / 2, 0);
  add(W - T * 2, H - 0.04, T, 0, H / 2, -D / 2 + T / 2);
  add(W - T * 2, H - 0.04, T, 0, H / 2, D / 2 - T / 2);
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(W - T * 2 - 0.02, 0.68, D - T * 2 - 0.02),
    new THREE.MeshStandardMaterial({ color: 0x6a4c34, roughness: 1, side: THREE.BackSide })
  );
  cavity.position.y = 0.36;
  g.add(cavity);
  for (let i = 0; i < 4; i++) {
    const groove = add(W - 0.18, 0.012, 0.008, 0, 0.22 + i * 0.14, D / 2 + 0.004, cardboardDark);
    groove.castShadow = false;
  }
  const flap = (w, h, x, y, z, rx, ry) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.set(rx, ry, 0);
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.032, 2, 0.008), cardboard);
    mesh.position.y = h / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pivot.add(mesh);
    g.add(pivot);
  };
  flap(0.72, 0.42, -0.4, H, -D / 2, -1.15, 0.15);
  flap(0.72, 0.42, 0.4, H, -D / 2, -1.05, -0.2);
  flap(0.46, 0.5, -W / 2, H, 0, 0, 1.2);
  flap(0.46, 0.5, W / 2, H, 0, 0, -1.15);
  const frontFlap = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.46, 0.032, 2, 0.008), cardboard);
  frontFlap.rotation.x = Math.PI / 2;
  frontFlap.position.set(0, 0.018, D / 2 + 0.2);
  frontFlap.castShadow = true;
  frontFlap.receiveShadow = true;
  g.add(frontFlap);
  return g;
}

function makeEar(side) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 16), blackFur);
  outer.scale.set(0.72, 1, 0.4);
  outer.castShadow = true;
  g.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 12), earMat);
  inner.scale.set(0.68, 1, 0.32);
  inner.position.set(0, -0.03, 0.028);
  g.add(inner);
  tufts(g, blackFur, 8, 0.007, 0.045, (dummy, i) => {
    const a = (i / 8) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.04, 0.12, Math.sin(a) * 0.02);
    dummy.lookAt(dummy.position.x * 2, 0.28, dummy.position.z * 2);
  });
  g.position.set(side * 0.23, 0.3, -0.03);
  g.rotation.z = -side * 0.46;
  g.rotation.x = -0.28;
  return g;
}

function makeEye(side) {
  const eye = new THREE.Group();
  eye.position.set(side * 0.125, 0.045, 0.33);
  const almond = new THREE.Group();
  almond.scale.set(1.02, 0.6, 0.72);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 24, 18), irisMat);
  iris.position.z = 0.01;
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x100c0a, roughness: 0.3 })
  );
  pupil.scale.set(0.72, 1.35, 0.7);
  pupil.position.z = 0.05;
  almond.add(iris, pupil);
  eye.add(almond);
  const catchlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  catchlight.position.set(-0.014, 0.014, 0.058);
  eye.add(catchlight);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 12), blackFur);
  lid.scale.set(1.12, 0.42, 0.55);
  lid.position.set(0, 0.048, 0.02);
  eye.add(lid);
  eye.userData.almond = almond;
  eye.userData.lid = lid;
  return eye;
}

function makePaw(side) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.22, 0.825, 0.645);
  const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.1, 4, 10), whiteFur);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, 0.005, 0.05);
  wrist.castShadow = true;
  pivot.add(wrist);
  const paw = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.062, 0.15, 3, 0.028), whiteFur);
  paw.position.set(0, -0.008, 0.15);
  paw.castShadow = true;
  pivot.add(paw);
  for (let i = -1; i <= 1; i++) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), whiteFur);
    toe.scale.set(1, 0.68, 1.2);
    toe.position.set(i * 0.038, -0.01, 0.22);
    toe.castShadow = true;
    pivot.add(toe);
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), noseMat);
    bean.position.set(i * 0.038, -0.018, 0.246);
    pivot.add(bean);
  }
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), noseMat);
  pad.scale.set(1.1, 0.45, 0.8);
  pad.position.set(0, -0.03, 0.16);
  pivot.add(pad);
  return pivot;
}

function makeCat() {
  const cat = new THREE.Group();
  const body = furrySphere(0.42, 40, 28, blackFur, 0.028, 2);
  body.scale.set(1.12, 0.78, 1.28);
  body.position.set(0, 0.4, -0.08);
  cat.add(body);
  const chest = furrySphere(0.24, 28, 20, whiteFur, 0.016, 3);
  chest.scale.set(0.95, 0.85, 0.72);
  chest.position.set(0, 0.58, 0.22);
  cat.add(chest);

  const head = new THREE.Group();
  head.position.set(0, 1.16, 0.04);
  const skull = furrySphere(0.4, 64, 48, blackFur, 0.012, 1);
  skull.scale.set(1.08, 0.96, 0.98);
  head.add(skull);
  const muzzle = furrySphere(0.155, 32, 24, whiteFur, 0.008, 4);
  muzzle.scale.set(1.2, 0.7, 0.86);
  muzzle.position.set(0, -0.11, 0.3);
  head.add(muzzle);
  const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), blazeMat);
  blaze.scale.set(0.28, 1.15, 0.22);
  blaze.position.set(0, 0.08, 0.36);
  head.add(blaze);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 14), whiteFur);
  chin.scale.set(1.1, 0.7, 0.7);
  chin.position.set(0, -0.2, 0.3);
  head.add(chin);

  const earL = makeEar(-1);
  const earR = makeEar(1);
  head.add(earL, earR);
  const eyeL = makeEye(-1);
  const eyeR = makeEye(1);
  head.add(eyeL, eyeR);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), noseMat);
  nose.scale.set(1.15, 0.72, 0.8);
  nose.position.set(0, -0.075, 0.455);
  head.add(nose);
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x6e3040, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), nostrilMat);
    nostril.position.set(s * 0.012, -0.084, 0.478);
    head.add(nostril);
  }
  addTube(head, new THREE.Vector3(0, -0.1, 0.47), new THREE.Vector3(0, -0.128, 0.45), 0.004, mouthMat);
  addTube(head, new THREE.Vector3(0, -0.128, 0.45), new THREE.Vector3(-0.04, -0.145, 0.44), 0.0035, mouthMat);
  addTube(head, new THREE.Vector3(0, -0.128, 0.45), new THREE.Vector3(0.04, -0.145, 0.44), 0.0035, mouthMat);

  const whiskers = new THREE.Group();
  const pads = [
    [-0.07, -0.09, 0.44],
    [0.07, -0.09, 0.44]
  ];
  for (const [x, y, z] of pads) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), nostrilMat);
    dot.position.set(x, y, z);
    whiskers.add(dot);
  }
  const specs = [
    [-1, 0.08],
    [-1, 0],
    [-1, -0.07],
    [1, 0.08],
    [1, 0],
    [1, -0.07]
  ];
  for (const [side, lift] of specs) {
    const origin = new THREE.Vector3(side * 0.08, -0.09, 0.45);
    const end = new THREE.Vector3(side * 0.42, -0.09 + lift, 0.52);
    const mid = origin.clone().lerp(end, 0.5);
    mid.y -= 0.03;
    const curve = new THREE.QuadraticBezierCurve3(origin, mid, end);
    const hair = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0032, 4, false), whiskerMat);
    whiskers.add(hair);
  }
  head.add(whiskers);
  tufts(head, whiteFur, 18, 0.007, 0.04, (dummy, i) => {
    const a = (i / 18) * Math.PI - Math.PI / 2;
    dummy.position.set(Math.sin(a) * 0.2, -0.12 + (i % 3) * 0.015, 0.34);
    dummy.lookAt(dummy.position.x * 1.4, dummy.position.y - 0.05, 0.7);
  });
  tufts(head, blackFur, 22, 0.008, 0.05, (dummy, i) => {
    const side = i < 11 ? -1 : 1;
    const k = i % 11;
    dummy.position.set(side * (0.28 + (k % 3) * 0.02), -0.02 + (k % 4) * 0.03, 0.12 + (k % 5) * 0.02);
    dummy.lookAt(side * 0.7, dummy.position.y, 0.4);
  });

  const pawL = makePaw(-1);
  const pawR = makePaw(1);
  cat.add(head, pawL, pawR);
  cat.userData = { head, earL, earR, eyeL, eyeR, whiskers, pawL, pawR, body, chest };
  return cat;
}

function makeYarn() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 16), yarnDeep);
  core.castShadow = true;
  g.add(core);
  for (let i = 0; i < 16; i++) {
    const strand = new THREE.Mesh(
      new THREE.TorusGeometry(0.118 + (i % 3) * 0.006, i % 2 ? 0.011 : 0.008, 8, 40),
      i % 3 === 0 ? yarnDeep : yarnMat
    );
    strand.rotation.set(unit(i, 1) * Math.PI, unit(i, 2) * Math.PI, unit(i, 3) * Math.PI);
    strand.castShadow = true;
    g.add(strand);
  }
  const loose = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.08, -0.06, 0.06),
    new THREE.Vector3(-0.12, -0.14, 0.2),
    new THREE.Vector3(-0.28, -0.155, 0.02)
  );
  const end = new THREE.Mesh(new THREE.TubeGeometry(loose, 24, 0.01, 5, false), yarnMat);
  end.castShadow = true;
  g.add(end);
  g.position.set(0.78, 0.15, 1.0);
  return g;
}

const box = makeBox();
const cat = makeCat();
const yarn = makeYarn();
root.add(box, cat, yarn);
const parts = cat.userData;

function reachEnvelope(time) {
  const cycle = (time % 5.4) / 5.4;
  if (cycle < 0.52 || cycle > 0.9) return 0;
  const u = (cycle - 0.52) / 0.38;
  return Math.sin(u * Math.PI);
}

function blinkEnvelope(time) {
  const cycle = time % 3.8;
  const d = Math.abs(cycle - 2.55);
  if (d > 0.09) return 0;
  return Math.sin((1 - d / 0.09) * Math.PI);
}

function twitch(time, every, at) {
  const x = (time + at) % every;
  if (x > 0.42) return 0;
  return Math.sin((x / 0.42) * Math.PI * 4) * (1 - x / 0.42);
}

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size, size, true);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  canvas.style.position = 'fixed';
  canvas.style.left = '50%';
  canvas.style.top = '50%';
  canvas.style.transform = 'translate(-50%, -50%)';
  document.body.style.margin = '0';
  document.body.style.background = '#cfc6ba';
}
resize();
window.addEventListener('resize', resize);

renderer.setAnimationLoop((stamp) => {
  const time = stamp * 0.001;
  const reach = reachEnvelope(time);
  const blink = blinkEnvelope(time);
  const breath = 1 + Math.sin(time * 1.55) * 0.028;

  parts.body.scale.set(1.12, 0.78 * breath, 1.28);
  parts.chest.scale.set(0.95, 0.85 * breath, 0.72);
  parts.head.rotation.y = -0.06 - reach * 0.22 + Math.sin(time * 0.35) * 0.05;
  parts.head.rotation.x = 0.06 + reach * 0.16 + Math.sin(time * 0.27) * 0.02;
  parts.head.rotation.z = Math.sin(time * 0.23) * 0.035;
  parts.head.position.y = 1.16 + Math.sin(time * 1.55) * 0.008;

  const earTwitch = twitch(time, 4.6, 0.4);
  parts.earL.rotation.z = 0.46 + Math.sin(time * 1.4) * 0.03 + earTwitch * 0.18;
  parts.earR.rotation.z = -0.46 - Math.sin(time * 1.1) * 0.025 - twitch(time, 6.1, 2.2) * 0.16;
  parts.whiskers.rotation.x = Math.sin(time * 0.9) * 0.03;
  parts.whiskers.rotation.y = Math.sin(time * 1.25) * 0.04;

  for (const eye of [parts.eyeL, parts.eyeR]) {
    eye.userData.almond.scale.y = 0.6 * (1 - blink * 0.92);
    eye.userData.lid.position.y = 0.048 - blink * 0.05;
    eye.userData.lid.scale.y = 0.42 + blink * 0.45;
  }

  parts.pawL.rotation.x = 0.18 + Math.sin(time * 2.1) * 0.08;
  parts.pawL.position.y = 0.825 + Math.sin(time * 2.1) * 0.012;
  parts.pawR.rotation.x = 0.22 + reach * 1.05;
  parts.pawR.rotation.z = -reach * 0.35;
  parts.pawR.position.x = 0.24 + reach * 0.14;
  parts.pawR.position.y = 0.825 - reach * 0.02;

  const hit = Math.exp(-(((time % 5.4) - 3.85) ** 2) / 0.02);
  yarn.rotation.z = Math.sin(time * 0.7) * 0.05 + reach * 0.28;
  yarn.rotation.x = Math.sin(time * 0.45) * 0.04 + hit * 0.55;
  yarn.position.x = 0.78 + reach * 0.03 + hit * 0.02;

  controls.update();
  renderer.render(scene, camera);
});
