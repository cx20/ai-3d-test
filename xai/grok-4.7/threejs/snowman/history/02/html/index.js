import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6a4a62);
scene.fog = new THREE.Fog(0x6a4a62, 18, 48);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(4.2, 2.35, 6.6);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.15, 1.55, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 3.2;
controls.maxDistance = 16;
controls.update();

scene.add(new THREE.AmbientLight(0xb7a0c4, 0.42));
scene.add(new THREE.HemisphereLight(0xffc8a0, 0x3d4a32, 0.55));

const sun = new THREE.DirectionalLight(0xffb070, 1.35);
sun.position.set(-8, 6.5, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 28;
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12;
sun.shadow.camera.bottom = -12;
scene.add(sun);

const fill = new THREE.DirectionalLight(0x8aa0c8, 0.28);
fill.position.set(6, 3, -4);
scene.add(fill);

const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.82, metalness: 0 });
const darkSnow = new THREE.MeshStandardMaterial({ color: 0xdfe6ef, roughness: 0.9 });
const coalMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.55 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf07a1a, roughness: 0.45 });
const hatMat = new THREE.MeshStandardMaterial({ color: 0xc4232a, roughness: 0.72 });
const brimMat = new THREE.MeshStandardMaterial({ color: 0xa81c24, roughness: 0.7 });
const pomMat = new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.85 });
const scarfMat = new THREE.MeshStandardMaterial({ color: 0x2f8a45, roughness: 0.78 });
const scarfDark = new THREE.MeshStandardMaterial({ color: 0x246b36, roughness: 0.8 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 });
const needleMat = new THREE.MeshStandardMaterial({ color: 0x1f5a32, roughness: 0.86 });
const needleDark = new THREE.MeshStandardMaterial({ color: 0x174628, roughness: 0.9 });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a24, roughness: 0.92 });
const grassMat = new THREE.MeshStandardMaterial({ color: 0x8a9a62, roughness: 1 });
const groundMat = new THREE.MeshStandardMaterial({ color: 0xe7eef4, roughness: 0.95 });

const ground = new THREE.Mesh(new THREE.CircleGeometry(22, 64), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function tuft(x, z, h, color) {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, h, 5),
    new THREE.MeshStandardMaterial({ color, roughness: 1 })
  );
  m.position.set(x, h * 0.45, z);
  m.castShadow = true;
  scene.add(m);
}
for (let i = 0; i < 80; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 2.4 + Math.random() * 14;
  tuft(Math.cos(a) * r, Math.sin(a) * r, 0.18 + Math.random() * 0.28, Math.random() > 0.5 ? 0x7d9158 : 0x6e8450);
}

const snowman = new THREE.Group();
scene.add(snowman);

function ball(r, y) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), snowMat);
  m.position.y = y;
  m.castShadow = true;
  m.receiveShadow = true;
  snowman.add(m);
  return m;
}
ball(0.95, 0.82);
ball(0.72, 2.15);
ball(0.52, 3.12);

function coal(x, y, z, s = 0.055) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), coalMat);
  m.position.set(x, y, z);
  m.castShadow = true;
  snowman.add(m);
}
coal(-0.16, 3.22, 0.44, 0.055);
coal(0.16, 3.22, 0.44, 0.055);
coal(0, 2.95, 0.46, 0.035);
[0.72, 0.5, 0.28, 0.08].forEach((dy, i) => {
  coal(0, 2.15 + dy * 0.15 - 0.15, 0.68 - i * 0.02, 0.045);
});

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 12), carrotMat);
nose.position.set(0, 3.08, 0.68);
nose.rotation.x = Math.PI / 2;
nose.castShadow = true;
snowman.add(nose);

function arm(side) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8), woodMat);
  main.rotation.z = side * 0.95;
  main.position.set(side * 0.72, 2.25, 0.05);
  main.castShadow = true;
  g.add(main);
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.38, 6), woodMat);
  twig.position.set(side * 1.15, 2.62, 0.05);
  twig.rotation.z = side * 0.25;
  twig.castShadow = true;
  g.add(twig);
  const twig2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 6), woodMat);
  twig2.position.set(side * 1.05, 2.38, 0.12);
  twig2.rotation.z = side * 1.4;
  twig2.castShadow = true;
  g.add(twig2);
  snowman.add(g);
}
arm(1);
arm(-1);

const hat = new THREE.Group();
hat.position.set(0, 3.52, 0);
hat.rotation.z = -0.08;
hat.rotation.y = 0.15;
const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 32), brimMat);
brim.castShadow = true;
hat.add(brim);
const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.55, 28), hatMat);
crown.position.y = 0.3;
crown.castShadow = true;
hat.add(crown);
const rib = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 24), brimMat);
rib.rotation.x = Math.PI / 2;
rib.position.y = 0.12;
hat.add(rib);
const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), pomMat);
pom.position.set(0.08, 0.6, 0);
pom.castShadow = true;
hat.add(pom);
snowman.add(hat);

const scarf = new THREE.Group();
scarf.position.set(0, 2.72, 0);
const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 10, 28), scarfMat);
wrap.rotation.x = Math.PI / 2;
wrap.scale.set(1, 1, 0.72);
wrap.castShadow = true;
scarf.add(wrap);
const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.028, 8, 24), scarfDark);
stripe.rotation.x = Math.PI / 2;
stripe.scale.set(1.02, 1.02, 0.7);
scarf.add(stripe);
function tail(x, z, ry) {
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.06), scarfMat);
  t.position.set(x, -0.32, z);
  t.rotation.y = ry;
  t.rotation.z = 0.12;
  t.castShadow = true;
  scarf.add(t);
  const end = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.07), scarfDark);
  end.position.set(x + 0.04, -0.66, z);
  end.castShadow = true;
  scarf.add(end);
}
tail(0.22, 0.38, 0.4);
tail(0.38, 0.28, -0.2);
snowman.add(scarf);

function tree(x, z, scale) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.7, 8), trunkMat);
  trunk.position.y = 0.35;
  trunk.castShadow = true;
  g.add(trunk);
  const tiers = [
    [0.95, 1.15, 0.85, needleDark],
    [0.72, 1.0, 1.7, needleMat],
    [0.5, 0.9, 2.4, needleMat],
  ];
  tiers.forEach(([r, h, y, mat]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat);
    cone.position.y = y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, 0.16, 10), snowMat);
    cap.position.y = y + h * 0.28;
    cap.castShadow = true;
    g.add(cap);
  });
  const topSnow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), snowMat);
  topSnow.position.y = 2.95;
  g.add(topSnow);
  scene.add(g);
}
tree(2.35, -0.35, 1.15);

function mound(x, z, s) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 12), darkSnow);
  m.scale.y = 0.35;
  m.position.set(x, s * 0.12, z);
  m.receiveShadow = true;
  m.castShadow = true;
  scene.add(m);
}
mound(-2.4, 1.2, 0.7);
mound(3.6, 1.4, 0.55);
mound(-1.2, -2.2, 0.4);

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(40, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0x8a6270, side: THREE.BackSide })
);
scene.add(sky);
const glow = new THREE.Mesh(
  new THREE.SphereGeometry(3.2, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xffb060 })
);
glow.position.set(-14, 2.2, -10);
scene.add(glow);

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

function tick() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();
