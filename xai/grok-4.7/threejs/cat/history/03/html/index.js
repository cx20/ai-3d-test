import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.autoClear = false;
renderer.setClearColor(0xf3eee6);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3eee6);
scene.fog = new THREE.Fog(0xf3eee6, 5, 11);

const camera = new THREE.PerspectiveCamera(34, 1, 0.08, 30);
camera.position.set(1.42, 1.22, 1.78);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0.02, 0.34, 0.04);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 0.85;
controls.maxDistance = 4.2;
controls.update();

scene.add(new THREE.HemisphereLight(0xfff6ee, 0xb79a82, 0.7));
const sun = new THREE.DirectionalLight(0xfff0dc, 1.7);
sun.position.set(2.4, 5, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const sc = sun.shadow.camera;
sc.near = 1.5; sc.far = 9; sc.left = -1.5; sc.right = 1.5; sc.top = 1.5; sc.bottom = -1.5;
sc.updateProjectionMatrix();
sun.shadow.bias = -0.001;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd6e3ff, 0.28);
fill.position.set(-2.2, 1.5, -1.2);
scene.add(fill);

const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshStandardMaterial({ color: 0xe3d5c6, roughness: 1 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const contact = new THREE.Mesh(
  new THREE.CircleGeometry(0.78, 32),
  new THREE.MeshBasicMaterial({ color: 0x2c261f, transparent: true, opacity: 0.22, depthWrite: false })
);
contact.rotation.x = -Math.PI / 2;
contact.position.y = 0.005;
scene.add(contact);

const wood = new THREE.MeshStandardMaterial({ color: 0xc89558, roughness: 0.8, side: THREE.DoubleSide });
const bark = new THREE.MeshStandardMaterial({ color: 0x7a522c, roughness: 0.86 });
const bowl = new THREE.Mesh(new THREE.LatheGeometry([
  new THREE.Vector2(0.02, 0.02), new THREE.Vector2(0.52, 0.03),
  new THREE.Vector2(0.7, 0.14), new THREE.Vector2(0.78, 0.34), new THREE.Vector2(0.73, 0.48)
], 32), wood);
bowl.castShadow = bowl.receiveShadow = true;
scene.add(bowl);
for (let i = 0; i < 6; i++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64 + i * 0.016, 0.013, 5, 36), i % 2 ? bark : wood);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08 + i * 0.066;
  ring.castShadow = true;
  scene.add(ring);
}
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.42, 4), bark);
  rib.position.set(Math.cos(a) * 0.71, 0.26, Math.sin(a) * 0.71);
  rib.castShadow = true;
  scene.add(rib);
}

const cat = new THREE.Group();
const coat = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.94 });
const white = coat(0xf7f4ef), orange = coat(0xdc8232), black = coat(0x2a2320), pink = coat(0xf09aaa);
const ball = new THREE.SphereGeometry(1, 26, 18);
const put = (parent, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(ball, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};
const body = put(cat, white, -0.02, 0.3, 0, 0.46, 0.2, 0.34);
put(cat, orange, -0.22, 0.34, -0.08, 0.26, 0.16, 0.22);
put(cat, black, 0.08, 0.38, -0.1, 0.16, 0.09, 0.14);
put(cat, orange, -0.04, 0.4, 0.08, 0.13, 0.07, 0.11);
put(cat, white, 0.16, 0.27, 0.12, 0.22, 0.14, 0.18);

const head = new THREE.Group();
head.position.set(0.28, 0.34, 0.16);
head.lookAt(1.1, 0.22, 1.15);
cat.add(head);
put(head, white, 0, 0, 0, 0.2, 0.17, 0.18);
put(head, orange, -0.06, 0.05, 0.03, 0.08, 0.055, 0.07);
put(head, black, 0.06, 0.04, -0.02, 0.07, 0.05, 0.06);
const earGeo = new THREE.ConeGeometry(0.055, 0.13, 6);
const earL = new THREE.Mesh(earGeo, orange);
earL.position.set(-0.08, 0.13, 0.02);
earL.rotation.z = 0.42;
earL.castShadow = true;
const earR = new THREE.Mesh(earGeo, black);
earR.position.set(0.08, 0.12, 0.02);
earR.rotation.z = -0.38;
earR.castShadow = true;
head.add(earL, earR);
const inner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 5), pink);
inner.position.set(-0.08, 0.11, 0.025);
inner.rotation.z = 0.42;
head.add(inner);
[-1, 1].forEach((s) => {
  const e = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), black);
  e.position.set(0.055 * s, 0.015, -0.175);
  e.scale.set(0.042, 0.008, 0.014);
  e.rotation.z = -s * 0.3;
  head.add(e);
});
put(head, pink, 0, -0.03, -0.175, 0.026, 0.018, 0.022);
put(cat, white, 0.3, 0.2, 0.28, 0.07, 0.035, 0.055);
put(cat, white, 0.18, 0.19, 0.24, 0.065, 0.032, 0.05);

const tail = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.34, 0.28, -0.12), new THREE.Vector3(-0.42, 0.4, 0.04),
  new THREE.Vector3(-0.14, 0.44, 0.24), new THREE.Vector3(0.1, 0.34, 0.28),
  new THREE.Vector3(0.24, 0.24, 0.16)
]);
for (let i = 0; i < 8; i++) {
  const p = tail.getPoint(i / 7), s = 0.058 - i * 0.003;
  put(cat, i % 3 === 0 ? black : i % 3 === 1 ? orange : white, p.x, p.y, p.z, s, s * 0.72, s);
}
const whisk = [];
[-1, 1].forEach((side) => [0.02, -0.008, -0.034].forEach((dy, k) => {
  whisk.push(side * -0.015, dy, -0.17, side * 0.14, dy + (k - 1) * 0.016, -0.34);
}));
const wg = new THREE.BufferGeometry();
wg.setAttribute('position', new THREE.Float32BufferAttribute(whisk, 3));
head.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x564e47 })));
scene.add(cat);

let vw = 1, vh = 1;
function layout() {
  vw = canvas.clientWidth || innerWidth;
  vh = canvas.clientHeight || innerHeight;
  renderer.setSize(vw, vh, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
layout();
addEventListener('resize', layout);
new ResizeObserver(layout).observe(canvas);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime(), br = Math.sin(t * 1.15);
  body.scale.y = 0.2 + br * 0.01;
  body.position.y = 0.3 + br * 0.004;
  head.position.y = 0.34 + br * 0.0025;
  earR.rotation.z = -0.38 - Math.max(0, Math.sin(t * 0.45)) ** 2 * 0.1;
  const s = Math.min(vw, vh), x = (vw - s) / 2, y = (vh - s) / 2;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, vw, vh);
  renderer.clear();
  renderer.setScissorTest(true);
  renderer.setViewport(x, y, s, s);
  renderer.setScissor(x, y, s, s);
  controls.update();
  renderer.render(scene, camera);
});
