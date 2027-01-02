import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7c5d1);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
pm.dispose();

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
camera.position.set(7.1, 2.8, 9.8);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.7, 0);
controls.enableDamping = true;
controls.minDistance = 4.2;
controls.maxDistance = 24;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight(0xe7eef8, 0x3e463c, 0.6));
const sun = new THREE.DirectionalLight(0xfff6ec, 2.5);
sun.position.set(6.5, 10, 4.5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -6; sc.right = sc.top = 6; sc.near = 2; sc.far = 26;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 40), new THREE.MeshStandardMaterial({ color: 0x8a9188, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const shade = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: 0x111, transparent: true, opacity: 0.3, depthWrite: false }));
shade.rotation.x = -Math.PI / 2; shade.position.y = 0.01; shade.scale.set(1.15, 2.1, 1); scene.add(shade);

const P = new THREE.MeshPhysicalMaterial({ color: 0xc5162c, metalness: 0.7, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 });
const D = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5, metalness: 0.35 });
const G = new THREE.MeshStandardMaterial({ color: 0x163040, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.6 });
const Tm = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.95 });
const A = new THREE.MeshStandardMaterial({ color: 0xd8dbe0, metalness: 1, roughness: 0.22 });
const H = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff3c4, emissiveIntensity: 2 });
const R = new THREE.MeshStandardMaterial({ color: 0xe01818, emissive: 0xff2020, emissiveIntensity: 1.5 });

const car = new THREE.Group(); scene.add(car);
const rb = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w * 0.45, h * 0.45, d * 0.45));
const put = (g, m, x, y, z, rx = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; car.add(o);
};
put(rb(1.78, 0.5, 4.22, 0.14), P, 0, 0.52, 0);
put(rb(1.7, 0.14, 1.4, 0.05), P, 0, 0.8, 1.2, 0.12);
put(rb(1.66, 0.14, 1.05, 0.05), P, 0, 0.8, -1.45, -0.16);
put(rb(1.56, 0.5, 1.9, 0.14), P, 0, 0.98, -0.16);
put(rb(1.42, 0.1, 1.45, 0.04), P, 0, 1.26, -0.2);
put(rb(1.74, 0.14, 0.2, 0.04), D, 0, 0.34, 2.1);
put(rb(1.74, 0.14, 0.16, 0.04), D, 0, 0.34, -2.1);
put(rb(1.46, 0.38, 0.04, 0.015), G, 0, 1.04, 0.8, -0.45);
put(rb(1.38, 0.32, 0.04, 0.015), G, 0, 1.02, -1.12, 0.4);
put(rb(0.6, 0.14, 0.04, 0.015), D, 0, 0.5, 2.13);
for (const s of [-1, 1]) {
  put(rb(0.04, 0.3, 1.12, 0.012), G, 0.8 * s, 1.02, -0.16);
  put(rb(0.12, 0.07, 0.18, 0.03), D, 0.9 * s, 0.9, 0.52);
  put(rb(0.3, 0.1, 0.07, 0.02), H, 0.55 * s, 0.58, 2.13);
  put(rb(0.32, 0.09, 0.06, 0.02), R, 0.55 * s, 0.58, -2.12);
}
const tire = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20);
const rim = new THREE.CylinderGeometry(0.18, 0.18, 0.23, 16);
const cap = new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8);
const spoke = new THREE.BoxGeometry(0.03, 0.16, 0.03);
const lipG = new THREE.TorusGeometry(0.2, 0.016, 6, 14);
// Keep the outer tire faces clear of the body panels at x = ±0.89.
for (const x of [-0.79, 0.79]) for (const z of [1.32, -1.38]) {
  const g = new THREE.Group(); g.position.set(x, 0.33, z);
  for (const [geo, mat] of [[tire, Tm], [rim, A], [cap, A]]) {
    const m = new THREE.Mesh(geo, mat); m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m);
  }
  const lip = new THREE.Mesh(lipG, A); lip.rotation.y = Math.PI / 2; g.add(lip);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(spoke, A); s.rotation.x = i * 1.2566; s.translateY(0.08); g.add(s); }
  car.add(g);
}
function fit() {
  const b = canvas.getBoundingClientRect();
  const w = b.width || innerWidth, h = b.height || innerHeight, a = w / h, v = 30;
  camera.aspect = a;
  camera.fov = a >= 1 ? v : Math.min(68, 2 * Math.atan(Math.tan(v * Math.PI / 360) / a) * 180 / Math.PI);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
addEventListener('resize', fit); fit();
(function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
