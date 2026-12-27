import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9def6);
scene.fog = new THREE.Fog(0xc5e7ef, 5.5, 13);

const camera = new THREE.PerspectiveCamera(29, 1, 0.05, 40);
camera.position.set(0.46, 0.78, 1.22);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.02, 0.36, 0.04);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.75;
controls.maxDistance = 4.2;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

const sun = new THREE.DirectionalLight(0xfff1cc, 2.55);
sun.position.set(-2.4, 3.6, -1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.4;
sun.shadow.camera.far = 9;
sun.shadow.camera.left = -2.2;
sun.shadow.camera.right = 2.2;
sun.shadow.camera.top = 2.2;
sun.shadow.camera.bottom = -2.2;
sun.shadow.bias = -0.00012;
sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target);
sun.target.position.set(0, 0.3, 0);

scene.add(new THREE.HemisphereLight(0xd7ecff, 0x8fba62, 0.72));
const fill = new THREE.DirectionalLight(0xffe4c8, 0.42);
fill.position.set(1.4, 1.1, 2.2);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xd5ecff, 0.38);
rim.position.set(2.2, 1.6, -0.8);
scene.add(rim);

function tabbyMaterial(hex, stripeHex, strength, roughness = 0.94) {
  const mat = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.stripeColor = { value: new THREE.Color(stripeHex) };
    shader.uniforms.uStrength = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLp;\nuniform vec3 stripeColor;\nuniform float uStrength;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bands = sin(vLp.z * 16.0 + vLp.y * 5.0) * 0.65 + sin(vLp.x * 10.0 - vLp.y * 7.0) * 0.35;
        float headM = smoothstep(0.55, 0.9, sin(vLp.x * 28.0) * sin(vLp.y * 22.0));
        float stripe = smoothstep(0.08, 0.48, bands) * (1.0 - headM * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, stripeColor, stripe * uStrength);`);
  };
  mat.customProgramCacheKey = () => `tabby-${hex}-${strength}`;
  return mat;
}

const fur = tabbyMaterial(0xc47c3c, 0x5a3116, 0.78);
const furHead = tabbyMaterial(0xcc8444, 0x5c3418, 0.62);
const furChest = tabbyMaterial(0xf0d3b4, 0xb88858, 0.18, 0.96);
const furTail = tabbyMaterial(0xb86e34, 0x4e2a12, 0.88);
const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf0a090, roughness: 0.72 });
const noseMat = new THREE.MeshStandardMaterial({ color: 0xee8d8a, roughness: 0.38 });
const cushionMat = new THREE.MeshStandardMaterial({ color: 0x2f62d0, roughness: 0.82 });
const cushionDeep = new THREE.MeshStandardMaterial({ color: 0x1d3f96, roughness: 0.9 });

function addMesh(geo, mat, x, y, z, parent, shadow = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function scaledSphere(r, sx, sy, sz, w = 40, h = 28) {
  const geo = new THREE.SphereGeometry(r, w, h);
  geo.scale(sx, sy, sz);
  geo.computeVertexNormals();
  return geo;
}

function addFur(mesh, count, length, colors) {
  const pos = mesh.geometry.attributes.position;
  const nor = mesh.geometry.attributes.normal;
  const hair = new THREE.ConeGeometry(0.011, 1, 4);
  hair.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const inst = new THREE.InstancedMesh(hair, mat, count);
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let made = 0;
  let guard = 0;
  while (made < count && guard < count * 12) {
    guard += 1;
    const i = (Math.random() * pos.count) | 0;
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i).normalize();
    if (n.y < -0.45) continue;
    dummy.position.copy(p);
    dummy.quaternion.setFromUnitVectors(up, n);
    const long = length * (0.45 + Math.random() * 0.85);
    dummy.scale.set(0.35 + Math.random() * 0.7, long, 0.35 + Math.random() * 0.7);
    dummy.updateMatrix();
    inst.setMatrixAt(made, dummy.matrix);
    inst.setColorAt(made, colors[Math.random() > 0.62 ? 1 : 0]);
    made += 1;
  }
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = made; i < count; i += 1) inst.setMatrixAt(i, dummy.matrix);
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  mesh.add(inst);
}

const deckUnder = addMesh(new THREE.BoxGeometry(2.8, 0.06, 2.35), new THREE.MeshStandardMaterial({ color: 0x6a4528, roughness: 0.92 }), 0, 0.02, -0.02, scene);
for (let i = 0; i < 8; i += 1) {
  const wood = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(0.08, 0.42, 0.4 + (i % 3) * 0.035),
    roughness: 0.8,
  });
  addMesh(new THREE.BoxGeometry(2.55, 0.07, 0.26), wood, 0, 0.07, 0.92 - i * 0.28, scene);
}
addMesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.78 }), -1.22, 0.42, -0.55, scene);
addMesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.78 }), 1.22, 0.42, -0.55, scene);
addMesh(new THREE.BoxGeometry(2.52, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0x7a4e2c, roughness: 0.8 }), 0, 0.76, -0.55, scene);

const garden = addMesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshStandardMaterial({ color: 0x4c9846, roughness: 1 }), 0, 0.0, -2.4, scene);
garden.rotation.x = -Math.PI / 2;
[[-1.5, -1.7, 0.42, 0x3e8a3c], [1.3, -1.9, 0.5, 0x2f7a34], [-0.2, -2.5, 0.62, 0x57a84a], [0.9, -2.8, 0.36, 0x347a38], [-1.8, -2.7, 0.48, 0x2c6e32]].forEach(([x, z, s, c]) => {
  const b = addMesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }), x, s * 0.72, z, scene);
  b.scale.y = 0.82;
});
addMesh(new THREE.CylinderGeometry(0.07, 0.09, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.9 }), -1.7, 0.4, -3.1, scene);
addMesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0x2f7d38, roughness: 0.92 }), -1.7, 0.95, -3.1, scene);
addMesh(new THREE.DodecahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.7 }), 0.85, 0.08, -1.15, scene);

const grasses = [];
const grassGeo = new THREE.ConeGeometry(0.018, 0.18, 4);
const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f8c3a, roughness: 1 });
for (let i = 0; i < 22; i += 1) {
  const g = new THREE.Mesh(grassGeo, grassMat);
  g.position.set(-1.4 + Math.random() * 2.8, 0.09, -1.05 - Math.random() * 0.55);
  g.rotation.z = (Math.random() - 0.5) * 0.5;
  g.userData.phase = Math.random() * Math.PI * 2;
  scene.add(g);
  grasses.push(g);
}

const cushion = addMesh(new RoundedBoxGeometry(1.22, 0.11, 1.02, 4, 0.045), cushionMat, 0, 0.145, 0.02, scene);
addMesh(new RoundedBoxGeometry(1.28, 0.035, 1.08, 3, 0.03), cushionDeep, 0, 0.09, 0.02, scene);
const contact = addMesh(
  new THREE.CircleGeometry(0.62, 32),
  new THREE.MeshBasicMaterial({ color: 0x243058, transparent: true, opacity: 0.2, depthWrite: false }),
  0, 0.201, 0.02, scene, false
);
contact.rotation.x = -Math.PI / 2;

const cat = new THREE.Group();
cat.position.y = 0.2;
cat.rotation.y = -0.42;
scene.add(cat);

const torso = new THREE.Group();
cat.add(torso);
const body = addMesh(scaledSphere(0.34, 1.22, 0.7, 1.08), fur, 0, 0.2, -0.02, torso);
const chest = addMesh(scaledSphere(0.2, 1.05, 0.82, 0.95), furChest, 0, 0.175, 0.3, torso);
addMesh(scaledSphere(0.16, 1.15, 0.9, 0.85), fur, -0.2, 0.16, -0.16, torso);
addMesh(scaledSphere(0.16, 1.15, 0.9, 0.85), fur, 0.2, 0.16, -0.16, torso);
addMesh(scaledSphere(0.1, 1.1, 0.55, 0.85), furChest, -0.12, 0.08, 0.4, torso, false);
addMesh(scaledSphere(0.1, 1.1, 0.55, 0.85), furChest, 0.12, 0.08, 0.4, torso, false);

const coat = [new THREE.Color(0xd3924e), new THREE.Color(0x6a3b1c)];
const coatLight = [new THREE.Color(0xf3d7b8), new THREE.Color(0xd7b08a)];
addFur(body, 260, 0.055, coat);
addFur(chest, 80, 0.04, coatLight);

const head = new THREE.Group();
head.position.set(0, 0.4, 0.36);
cat.add(head);
const skull = addMesh(scaledSphere(0.2, 1.08, 0.96, 1.02), furHead, 0, 0.02, 0, head);
addFur(skull, 140, 0.035, coat);
addMesh(scaledSphere(0.07, 1.2, 0.85, 0.9), furChest, -0.07, -0.03, 0.12, head);
addMesh(scaledSphere(0.07, 1.2, 0.85, 0.9), furChest, 0.07, -0.03, 0.12, head);
const muzzle = addMesh(scaledSphere(0.075, 1.15, 0.72, 0.85), furChest, 0, -0.05, 0.15, head);

function addEar(side) {
  const pivot = new THREE.Group();
  pivot.position.set(0.1 * side, 0.14, -0.02);
  pivot.rotation.z = -0.35 * side;
  pivot.rotation.x = -0.15;
  head.add(pivot);
  addMesh(new THREE.ConeGeometry(0.075, 0.16, 5), furHead, 0, 0.07, 0, pivot);
  const inner = addMesh(new THREE.ConeGeometry(0.042, 0.1, 5), earInnerMat, 0, 0.055, 0.02, pivot, false);
  inner.rotation.x = 0.15;
  return pivot;
}
const earL = addEar(1);
const earR = addEar(-1);

function addEye(side) {
  const g = new THREE.Group();
  g.position.set(0.072 * side, 0.02, 0.155);
  g.rotation.y = -0.25 * side;
  head.add(g);
  const white = addMesh(scaledSphere(0.042, 1.2, 0.62, 0.42, 20, 16), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.45 }), 0, 0, 0, g, false);
  const iris = addMesh(
    scaledSphere(0.03, 1.05, 0.85, 0.45, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xe39a22, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
    0, -0.002, 0.012, g, false
  );
  addMesh(scaledSphere(0.012, 0.45, 1.35, 0.35, 12, 10), new THREE.MeshBasicMaterial({ color: 0x1a100c }), 0, -0.002, 0.028, g, false);
  addMesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), -0.01 * side, 0.01, 0.034, g, false);
  const lid = addMesh(scaledSphere(0.046, 1.25, 0.7, 0.5, 16, 12), furHead, 0, 0.02, 0.012, g, false);
  return { group: g, lid, white, iris };
}
const eyeL = addEye(1);
const eyeR = addEye(-1);
addMesh(scaledSphere(0.028, 1.05, 0.72, 0.8, 14, 10), noseMat, 0, -0.045, 0.205, head, false);
const mouth = addMesh(new THREE.TorusGeometry(0.028, 0.004, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a4d48 }), 0, -0.078, 0.2, head, false);
mouth.rotation.x = Math.PI * 0.15;
mouth.rotation.z = Math.PI;

[[-0.22, 0.04, 0.55], [0.22, 0.04, -0.55], [0, 0.09, 0]].forEach(([x, y, rz]) => {
  const mark = addMesh(new THREE.BoxGeometry(0.055, 0.012, 0.008), new THREE.MeshStandardMaterial({ color: 0x4e2b14, roughness: 1 }), x, y, 0.188, head, false);
  mark.rotation.z = rz;
});

const whiskers = new THREE.Group();
whiskers.position.set(0, -0.04, 0.18);
head.add(whiskers);
for (const side of [-1, 1]) {
  for (let i = 0; i < 4; i += 1) {
    const w = addMesh(
      new THREE.CylinderGeometry(0.0022, 0.0012, 0.28, 4),
      new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.4 }),
      0.05 * side, (i - 1.5) * 0.012, 0.02, whiskers, false
    );
    w.rotation.z = Math.PI / 2 + side * 0.15;
    w.rotation.y = (i - 1.5) * 0.16;
    w.rotation.x = 0.18 - i * 0.08;
  }
}

const tailPivot = new THREE.Group();
tailPivot.position.set(0.05, 0.18, -0.34);
torso.add(tailPivot);
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.22, -0.02, 0.08),
  new THREE.Vector3(0.34, -0.03, 0.28),
  new THREE.Vector3(0.18, 0.01, 0.48),
  new THREE.Vector3(-0.02, 0.05, 0.42),
]);
const tail = addMesh(new THREE.TubeGeometry(tailCurve, 28, 0.042, 8, false), furTail, 0, 0, 0, tailPivot);
addFur(tail, 70, 0.03, coat);

const cupGroup = new THREE.Group();
cupGroup.position.set(0.5, 0.105, 0.28);
scene.add(cupGroup);
const cupGeo = new THREE.LatheGeometry([
  new THREE.Vector2(0.002, 0),
  new THREE.Vector2(0.062, 0),
  new THREE.Vector2(0.066, 0.012),
  new THREE.Vector2(0.07, 0.045),
  new THREE.Vector2(0.082, 0.09),
  new THREE.Vector2(0.086, 0.098),
  new THREE.Vector2(0.074, 0.102),
  new THREE.Vector2(0.072, 0.055),
  new THREE.Vector2(0.058, 0.016),
], 24);
addMesh(cupGeo, new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.42 }), 0, 0, 0, cupGroup);
const tea = addMesh(new THREE.CircleGeometry(0.07, 20), new THREE.MeshStandardMaterial({ color: 0x6f8f3a, roughness: 0.35 }), 0, 0.078, 0, cupGroup, false);
tea.rotation.x = -Math.PI / 2;
addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 20), new THREE.MeshStandardMaterial({ color: 0xc49a62, roughness: 0.72 }), 0, 0.004, 0, cupGroup);
const steams = [0, 1, 2].map((i) => {
  const s = addMesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }),
    (i - 1) * 0.012, 0.12, 0, cupGroup, false
  );
  s.userData.offset = i * 0.33;
  return s;
});

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(size, size, false);
  canvas.style.position = 'fixed';
  canvas.style.left = '50%';
  canvas.style.top = '50%';
  canvas.style.transform = 'translate(-50%, -50%)';
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  document.documentElement.style.background = '#8eb7c8';
  document.body.style.margin = '0';
  document.body.style.background = '#8eb7c8';
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
function blinkOf(t) {
  const p = t % 5.4;
  const pulse = (start) => {
    const u = (p - start) / 0.14;
    return u >= 0 && u <= 1 ? Math.sin(u * Math.PI) : 0;
  };
  return Math.max(pulse(0.15), pulse(3.05));
}

function frame() {
  const t = clock.getElapsedTime();
  const breath = Math.sin(t * 1.45);
  torso.scale.y = 1 + breath * 0.014;
  torso.position.y = breath * 0.004;
  head.rotation.x = -0.06 + Math.sin(t * 0.45) * 0.02;
  head.rotation.y = Math.sin(t * 0.32) * 0.05;
  head.position.y = 0.4 + breath * 0.006;
  whiskers.rotation.x = breath * 0.012;

  const blink = blinkOf(t);
  for (const eye of [eyeL, eyeR]) {
    eye.lid.scale.y = 0.55 + blink * 0.95;
    eye.lid.position.y = 0.018 - blink * 0.012;
  }

  const twitchWindow = t % 7.2;
  const twitch = twitchWindow < 0.22 ? Math.sin((twitchWindow / 0.22) * Math.PI * 2) * 0.22 : 0;
  earL.rotation.z = -0.35 + twitch;
  earR.rotation.z = 0.35 - twitch * 0.35;
  tailPivot.rotation.y = Math.sin(t * 0.7) * 0.07;
  tailPivot.rotation.z = Math.sin(t * 0.55 + 0.6) * 0.035;

  grasses.forEach((g) => {
    g.rotation.z = Math.sin(t * 1.3 + g.userData.phase) * 0.12;
  });
  steams.forEach((s) => {
    const u = (t * 0.18 + s.userData.offset) % 1;
    s.position.y = 0.11 + u * 0.28;
    s.scale.setScalar(0.45 + u);
    s.material.opacity = (1 - u) * 0.2;
  });

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
