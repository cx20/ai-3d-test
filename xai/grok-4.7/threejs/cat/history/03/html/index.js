import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#241f1b');
scene.fog = new THREE.Fog('#241f1b', 6.5, 12);

const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
camera.position.set(1.28, 1.02, 1.72);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.02, 0.4, 0.02);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.15;
controls.maxDistance = 5.5;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

scene.add(new THREE.HemisphereLight('#fff4e8', '#4a3428', 0.55));
scene.add(new THREE.AmbientLight('#ffe8d4', 0.28));

const key = new THREE.DirectionalLight('#fff1df', 2.6);
key.position.set(2.4, 4.2, 1.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 12;
key.shadow.camera.left = -2.4;
key.shadow.camera.right = 2.4;
key.shadow.camera.top = 2.4;
key.shadow.camera.bottom = -2.4;
key.shadow.bias = -0.00025;
key.shadow.normalBias = 0.02;
scene.add(key);

const fill = new THREE.DirectionalLight('#c9d7ee', 0.42);
fill.position.set(-2.2, 1.4, 1.2);
scene.add(fill);

const rim = new THREE.DirectionalLight('#ffd8b0', 0.7);
rim.position.set(-1.2, 2.2, -2.4);
scene.add(rim);

const cream = furMat('#f6f1e8', '#fff6ec');
const orange = furMat('#d06a32', '#ffc2a0');
const black = furMat('#1a1614', '#5a4038');
const white = furMat('#fffaf6', '#ffffff');
const pink = new THREE.MeshStandardMaterial({ color: '#e7a090', roughness: 0.55 });
const dark = new THREE.MeshStandardMaterial({ color: '#14110f', roughness: 0.4 });
const wicker = new THREE.MeshStandardMaterial({ color: '#c4a06a', roughness: 0.86 });
const wickerDark = new THREE.MeshStandardMaterial({ color: '#8a6844', roughness: 0.9 });
const floorMat = new THREE.MeshStandardMaterial({ color: '#3c342e', roughness: 0.95 });

const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

const contact = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'varying vec2 vUv; void main(){ float d=length(vUv*2.0-1.0); float a=smoothstep(1.0,0.15,d)*0.42; gl_FragColor=vec4(0.05,0.03,0.02,a); }'
}));
contact.rotation.x = -Math.PI / 2;
contact.position.y = 0.001;
contact.renderOrder = 1;
scene.add(contact);

const basket = new THREE.Group();
scene.add(basket);
buildBasket(basket);

const cat = new THREE.Group();
cat.position.y = 0.16;
scene.add(cat);

const breath = new THREE.Group();
cat.add(breath);

const body = mesh(new THREE.SphereGeometry(0.46, 48, 36), cream);
body.scale.set(1.55, 0.92, 1.18);
body.position.set(0.02, 0.28, 0.0);
body.rotation.set(0.15, 0.35, 0.2);
breath.add(body);

const haunch = mesh(new THREE.SphereGeometry(0.34, 36, 28), cream);
haunch.scale.set(1.15, 0.95, 1.05);
haunch.position.set(-0.28, 0.3, -0.18);
haunch.rotation.z = 0.4;
breath.add(haunch);

const chest = mesh(new THREE.SphereGeometry(0.28, 32, 24), white);
chest.scale.set(1.05, 0.82, 0.95);
chest.position.set(0.28, 0.24, 0.22);
breath.add(chest);

addPatch(breath, orange, new THREE.Vector3(0.18, 0.42, -0.05), new THREE.Vector3(0.42, 0.28, 0.36), new THREE.Euler(0.2, 0.4, 0.3));
addPatch(breath, black, new THREE.Vector3(-0.22, 0.4, 0.08), new THREE.Vector3(0.38, 0.24, 0.32), new THREE.Euler(-0.2, -0.5, 0.1));
addPatch(breath, orange, new THREE.Vector3(-0.05, 0.22, -0.28), new THREE.Vector3(0.34, 0.2, 0.28), new THREE.Euler(0.5, 0.2, 0));

const headPivot = new THREE.Group();
headPivot.position.set(0.34, 0.34, 0.28);
breath.add(headPivot);
const head = new THREE.Group();
head.rotation.set(0.55, -0.35, 0.15);
headPivot.add(head);

const skull = mesh(new THREE.SphereGeometry(0.25, 40, 32), cream);
skull.scale.set(1.05, 0.96, 1.08);
head.add(skull);
addPatch(head, orange, new THREE.Vector3(-0.08, 0.06, 0.08), new THREE.Vector3(0.2, 0.16, 0.16), new THREE.Euler(0.2, 0.3, 0.4));
addPatch(head, black, new THREE.Vector3(0.1, 0.02, -0.06), new THREE.Vector3(0.16, 0.14, 0.18), new THREE.Euler(0, -0.4, -0.2));

const muzzle = mesh(new THREE.SphereGeometry(0.11, 24, 18), white);
muzzle.scale.set(1.15, 0.72, 0.85);
muzzle.position.set(0, -0.06, 0.18);
head.add(muzzle);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), pink);
nose.scale.set(1.15, 0.72, 0.85);
nose.position.set(0, -0.02, 0.27);
head.add(nose);

const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 12, Math.PI), dark);
mouth.position.set(0, -0.055, 0.265);
mouth.rotation.z = Math.PI;
head.add(mouth);

function addEye(x, tint) {
  const g = new THREE.Group();
  g.position.set(x, 0.045, 0.19);
  g.rotation.y = x > 0 ? -0.35 : 0.35;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 12), tint);
  lid.scale.set(1.35, 0.22, 0.42);
  g.add(lid);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.012), dark);
  slit.position.z = 0.02;
  slit.rotation.z = x > 0 ? -0.08 : 0.08;
  g.add(slit);
  for (let i = 0; i < 4; i++) {
    const lash = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.03, 4), dark);
    lash.position.set(-0.03 + i * 0.02, 0.012, 0.02);
    lash.rotation.z = -0.4 + i * 0.15;
    g.add(lash);
  }
  head.add(g);
  return g;
}
addEye(-0.09, cream);
addEye(0.09, orange);

function addEar(x, mat, inner) {
  const g = new THREE.Group();
  g.position.set(x, 0.18, -0.02);
  g.rotation.z = x > 0 ? -0.35 : 0.45;
  g.rotation.x = -0.25;
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 16), mat);
  outer.castShadow = true;
  g.add(outer);
  const liner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 12), inner);
  liner.position.y = -0.02;
  liner.position.z = 0.02;
  g.add(liner);
  head.add(g);
  return g;
}
const earL = addEar(-0.12, orange, pink);
const earR = addEar(0.12, black, pink);

const whiskers = new THREE.Group();
head.add(whiskers);
for (const side of [-1, 1]) {
  for (let i = 0; i < 3; i++) {
    const origin = new THREE.Vector3(side * 0.04, -0.03 - i * 0.012, 0.24);
    const end = origin.clone().add(new THREE.Vector3(side * 0.28, -0.02 + i * 0.03, 0.08));
    const mid = origin.clone().lerp(end, 0.5);
    mid.y -= 0.015;
    const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(origin, mid, end), 8, 0.0035, 4, false);
    whiskers.add(new THREE.Mesh(geo, dark));
  }
}

const paws = new THREE.Group();
paws.position.set(0.4, 0.08, 0.34);
breath.add(paws);
function paw(x, z, rot) {
  const p = mesh(new THREE.SphereGeometry(0.09, 24, 16), white);
  p.scale.set(1.25, 0.55, 0.85);
  p.position.set(x, 0, z);
  p.rotation.y = rot;
  paws.add(p);
  for (let i = 0; i < 3; i++) {
    const toe = mesh(new THREE.SphereGeometry(0.028, 12, 10), white);
    toe.scale.y = 0.6;
    toe.position.set(x + (i - 1) * 0.03, 0.01, z + 0.06);
    paws.add(toe);
  }
}
paw(-0.08, 0.02, 0.3);
paw(0.07, -0.02, -0.15);

const hind = mesh(new THREE.SphereGeometry(0.12, 20, 14), cream);
hind.scale.set(1.3, 0.55, 0.8);
hind.position.set(-0.42, 0.08, 0.12);
breath.add(hind);

const tail = new THREE.Group();
cat.add(tail);
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.35, 0.22, -0.2),
  new THREE.Vector3(-0.55, 0.16, 0.05),
  new THREE.Vector3(-0.35, 0.12, 0.38),
  new THREE.Vector3(0.05, 0.1, 0.48),
  new THREE.Vector3(0.32, 0.14, 0.32)
]);
const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 40, 0.045, 10, false), orange);
tailMesh.castShadow = true;
tail.add(tailMesh);
const tailTip = mesh(new THREE.SphereGeometry(0.055, 16, 12), black);
tailTip.position.copy(tailCurve.getPoint(1));
tail.add(tailTip);

sprinkleFur(breath, body, 80, 0.045);
sprinkleFur(breath, haunch, 36, 0.04);
sprinkleFur(head, skull, 40, 0.03);

const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({
  color: '#f4ebe3', transparent: true, opacity: 0, depthWrite: false
}));
puff.position.set(0, -0.02, 0.36);
head.add(puff);

function resize() {
  const side = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(side, side, false);
  canvas.style.width = side + 'px';
  canvas.style.height = side + 'px';
  canvas.style.display = 'block';
  canvas.style.margin = '0 auto';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  const breathWave = Math.sin(t * 1.15);
  const inhale = breathWave * 0.5 + 0.5;
  breath.scale.set(1 + inhale * 0.018, 1 + inhale * 0.035, 1 + inhale * 0.012);
  breath.position.y = inhale * 0.012;
  head.rotation.x = 0.55 + Math.sin(t * 1.15 - 0.4) * 0.012;
  whiskers.rotation.z = Math.sin(t * 0.7) * 0.015;
  whiskers.rotation.x = Math.sin(t * 0.55) * 0.01;
  tail.rotation.y = Math.sin(t * 0.45) * 0.02;
  tailTip.position.y = tailCurve.getPoint(1).y + Math.sin(t * 0.8) * 0.008;

  const tw = earTwitch(t, 8.2);
  earL.rotation.z = 0.45 + tw;
  earR.rotation.z = -0.35 + earTwitch(t + 3.1, 11.4) * 0.6;

  const cycle = (t * 0.28) % 1;
  const visibility = Math.sin(cycle * Math.PI);
  puff.scale.setScalar(0.35 + cycle * 1.1);
  puff.position.z = 0.34 + cycle * 0.12;
  puff.material.opacity = visibility * 0.07;

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

function furMat(color, sheen) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.82, metalness: 0, sheen: 1, sheenRoughness: 0.62, sheenColor: sheen
  });
}
function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function addPatch(parent, mat, pos, scale, rot) {
  const p = mesh(new THREE.SphereGeometry(1, 28, 20), mat);
  p.position.copy(pos);
  p.scale.copy(scale);
  p.rotation.copy(rot);
  p.material = mat.clone();
  p.material.polygonOffset = true;
  p.material.polygonOffsetFactor = -2;
  parent.add(p);
}
function buildBasket(root) {
  const rand = mulberry32(7);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const rx = Math.cos(a) * 0.92;
    const rz = Math.sin(a) * 0.78;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx * 0.35, 0.03, rz * 0.35),
      new THREE.Vector3(rx * 0.85, 0.05, rz * 0.85),
      new THREE.Vector3(rx * 1.08, 0.22, rz * 1.08),
      new THREE.Vector3(rx * 1.02, 0.42, rz * 1.02)
    ]);
    const stake = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 5, false), i % 2 ? wicker : wickerDark);
    stake.castShadow = true;
    stake.receiveShadow = true;
    root.add(stake);
  }
  for (let b = 0; b < 7; b++) {
    const y = 0.06 + b * 0.055;
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const wave = Math.sin(t * 11 + b) * 0.028;
      const r = 0.98 + wave + b * 0.008;
      pts.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r * 0.84));
    }
    const band = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.016, 5, true),
      rand() > 0.45 ? wicker : wickerDark
    );
    band.castShadow = true;
    band.receiveShadow = true;
    root.add(band);
  }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.035, 10, 48), wickerDark);
  rim.scale.z = 0.84;
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.45;
  rim.castShadow = true;
  root.add(rim);
  const liner = new THREE.Mesh(new THREE.SphereGeometry(0.86, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#6b5038', roughness: 1, side: THREE.BackSide }));
  liner.scale.set(1.05, 0.42, 0.88);
  liner.position.y = 0.08;
  liner.receiveShadow = true;
  root.add(liner);
}
function sprinkleFur(parent, source, count, length) {
  source.updateMatrix();
  const pos = source.geometry.attributes.position;
  const nor = source.geometry.attributes.normal;
  const geo = new THREE.ConeGeometry(0.007, length, 4);
  geo.translate(0, length * 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#f3ece3', roughness: 1 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const rand = mulberry32(count * 17 + source.id);
  for (let i = 0; i < count; i++) {
    const vi = Math.floor(rand() * pos.count);
    const p = new THREE.Vector3().fromBufferAttribute(pos, vi).applyMatrix4(source.matrix);
    const n = new THREE.Vector3().fromBufferAttribute(nor, vi).transformDirection(source.matrix).normalize();
    dummy.position.copy(p).addScaledVector(n, 0.01);
    dummy.quaternion.setFromUnitVectors(up, n);
    dummy.scale.set(0.7 + rand() * 0.8, 0.6 + rand() * 0.9, 0.7 + rand() * 0.8);
    const h = p.x * 2 + p.z;
    inst.setColorAt(i, new THREE.Color(h > 0.3 ? '#c86a38' : h < -0.15 ? '#2a2422' : '#f7f1e8'));
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  parent.add(inst);
}
function earTwitch(t, period) {
  const p = (t % period) / period;
  if (p < 0.9) return 0;
  return Math.sin(((p - 0.9) / 0.1) * Math.PI) * 0.12;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
