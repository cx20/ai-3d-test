import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------------------------------------------------------------------------
// Scene & Fog (evening dusk atmosphere)
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf0b27a, 25, 70);

// ---------------------------------------------------------------------------
// Camera (square-friendly framing; face clearly visible)
// ---------------------------------------------------------------------------
const BASE_FOV = 45;
const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 500);
camera.position.set(3, 3.6, 10);

// ---------------------------------------------------------------------------
// Gradient dusk sky (vertex-colored BackSide sphere, no texture)
// ---------------------------------------------------------------------------
{
  const skyGeo = new THREE.SphereGeometry(200, 32, 24);
  const pos = skyGeo.attributes.position;
  const colorArr = [];
  const topColor = new THREE.Color(0x1f2b4d);  // deep dusk blue
  const midColor = new THREE.Color(0x9b6aa6);  // purple band
  const botColor = new THREE.Color(0xffb26b);  // warm horizon glow
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) / 200 + 1) / 2, 0, 1);
    const c = new THREE.Color();
    if (t < 0.5) c.copy(botColor).lerp(midColor, t / 0.5);
    else c.copy(midColor).lerp(topColor, (t - 0.5) / 0.5);
    colorArr.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colorArr, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

// ---------------------------------------------------------------------------
// Lights (low warm sun, front-left so the face is lit toward the camera)
// ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0xbfd2ff, 0xdcc3a0, 0.55);
scene.add(hemi);

scene.add(new THREE.AmbientLight(0xffe4c4, 0.25));

const sun = new THREE.DirectionalLight(0xffd39a, 1.6);
sun.position.set(-7, 8, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 45;
sun.shadow.camera.left = -10;
sun.shadow.camera.right = 10;
sun.shadow.camera.top = 10;
sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.0005;
scene.add(sun);

// ---------------------------------------------------------------------------
// Ground (snowy field)
// ---------------------------------------------------------------------------
{
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------
const snowMat   = new THREE.MeshStandardMaterial({ color: 0xf5f8ff, roughness: 0.85 });
const redMat    = new THREE.MeshStandardMaterial({ color: 0xcc2b2b, roughness: 0.7 });
const greenMat  = new THREE.MeshStandardMaterial({ color: 0x2e8b4f, roughness: 0.75 });
const blackMat  = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, metalness: 0.1 });
const noseMat   = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.9 });

// ---------------------------------------------------------------------------
// Snowman (built facing +Z)
// ---------------------------------------------------------------------------
const snowman = new THREE.Group();

const R_BOTTOM = 1.2, R_MIDDLE = 0.85, R_HEAD = 0.6;
const Y_BOTTOM = R_BOTTOM;                                 // 1.20
const Y_MIDDLE = Y_BOTTOM + (R_BOTTOM + R_MIDDLE - 0.35);  // 2.90
const Y_HEAD   = Y_MIDDLE + (R_MIDDLE + R_HEAD - 0.25);    // 4.10

function ball(r, y) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), snowMat);
  m.position.y = y;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
snowman.add(ball(R_BOTTOM, Y_BOTTOM));
snowman.add(ball(R_MIDDLE, Y_MIDDLE));
snowman.add(ball(R_HEAD,   Y_HEAD));

// --- Eyes (on head surface) ---
function eye(xOff) {
  const dx = xOff, dy = 0.17;
  const dz = Math.sqrt(R_HEAD * R_HEAD - dx * dx - dy * dy);
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), blackMat);
  m.position.set(dx, Y_HEAD + dy, dz);
  m.castShadow = true;
  return m;
}
snowman.add(eye(-0.22));
snowman.add(eye(0.22));

// --- Carrot nose (cone pointing +Z) ---
{
  const dy = -0.02;
  const dz = Math.sqrt(R_HEAD * R_HEAD - dy * dy);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 20), noseMat);
  nose.rotation.x = Math.PI / 2;            // +Y tip -> +Z
  nose.position.set(0, Y_HEAD + dy, dz + 0.27);
  nose.castShadow = true;
  snowman.add(nose);
}

// --- Mouth (small black dots) ---
for (let i = -2; i <= 2; i++) {
  const dx = i * 0.11, dy = -0.27;
  const dz = Math.sqrt(Math.max(R_HEAD * R_HEAD - dx * dx - dy * dy, 0.01));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), blackMat);
  dot.position.set(dx, Y_HEAD + dy, dz);
  snowman.add(dot);
}

// --- Buttons on the belly ---
for (let i = 0; i < 3; i++) {
  const by = Y_MIDDLE + 0.3 - i * 0.32;
  const dy = by - Y_MIDDLE;
  const dz = Math.sqrt(Math.max(R_MIDDLE * R_MIDDLE - dy * dy, 0.01));
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), blackMat);
  btn.position.set(0, by, dz);
  btn.castShadow = true;
  snowman.add(btn);
}

// --- Red knit hat (dome + brim + rib rings + pompom) ---
{
  const hat = new THREE.Group();
  const domeY = Y_HEAD + 0.25;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.63, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    redMat
  );
  dome.position.y = domeY;
  dome.castShadow = true;
  hat.add(dome);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.11, 16, 40), redMat);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = domeY + 0.02;
  brim.castShadow = true;
  hat.add(brim);

  // knit rib rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58 - i * 0.14, 0.035, 10, 36), redMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = domeY + 0.12 + i * 0.14;
    hat.add(ring);
  }

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), snowMat);
  pom.position.y = domeY + 0.6;
  pom.castShadow = true;
  hat.add(pom);

  snowman.add(hat);
}

// --- Green scarf (wrap torus + hanging tail) ---
{
  const neckY = (Y_HEAD - R_HEAD + Y_MIDDLE + R_MIDDLE) / 2 + 0.05;
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.15, 16, 40), greenMat);
  wrap.rotation.x = Math.PI / 2;
  wrap.position.y = neckY;
  wrap.scale.y = 0.85;
  wrap.castShadow = true;
  snowman.add(wrap);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.14), greenMat);
  tail.position.set(0.28, neckY - 0.55, 0.5);
  tail.rotation.z = 0.12;
  tail.castShadow = true;
  snowman.add(tail);

  // fringe
  for (let i = -1; i <= 1; i++) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), greenMat);
    fr.position.set(0.28 + i * 0.09, neckY - 1.12, 0.5);
    snowman.add(fr);
  }
}

// --- Branch arms ---
function makeArm(side) {
  // side: -1 left, +1 right
  const g = new THREE.Group();

  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 1.4, 8), branchMat);
  main.position.y = 0.7;
  main.castShadow = true;
  g.add(main);

  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), branchMat);
  t1.position.set(0, 1.05, 0);
  t1.rotation.z = side * -0.7;
  g.add(t1);

  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 6), branchMat);
  t2.position.set(0, 1.2, 0);
  t2.rotation.z = side * 0.5;
  g.add(t2);

  g.position.set(side * 0.55, Y_MIDDLE + 0.15, 0.15);
  g.rotation.z = side * 1.15;
  return g;
}
snowman.add(makeArm(-1));
snowman.add(makeArm(1));

snowman.position.set(-0.3, 0, 0);
scene.add(snowman);

// ---------------------------------------------------------------------------
// Snow-capped fir tree (beside, slightly behind)
// ---------------------------------------------------------------------------
{
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.95 });
  const treeGreen = new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.8 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.0, 12), trunkMat);
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const layers = [
    { r: 1.35, h: 1.9, y: 1.7 },
    { r: 1.05, h: 1.7, y: 2.75 },
    { r: 0.72, h: 1.5, y: 3.75 },
  ];
  for (const L of layers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(L.r, L.h, 24), treeGreen);
    cone.position.y = L.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);

    // snow cap on the upper part of each layer
    const cap = new THREE.Mesh(new THREE.ConeGeometry(L.r * 0.72, L.h * 0.55, 24), snowMat);
    cap.position.y = L.y + L.h * 0.22;
    cap.castShadow = true;
    tree.add(cap);
  }

  const topSnow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), snowMat);
  topSnow.position.y = layers[2].y + layers[2].h / 2;
  tree.add(topSnow);

  tree.position.set(3.4, 0, -0.6);
  scene.add(tree);
}

// A few snow mounds on the field
for (let i = 0; i < 6; i++) {
  const ang = (i / 6) * Math.PI * 2 + 0.4;
  const rad = 5 + (i % 3) * 1.5;
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.4 + (i % 3) * 0.15, 16, 12), snowMat);
  mound.position.set(Math.cos(ang) * rad, 0.05, Math.sin(ang) * rad - 2);
  mound.scale.y = 0.4;
  mound.receiveShadow = true;
  mound.castShadow = true;
  scene.add(mound);
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0.3, 2.7, 0);
controls.minDistance = 4;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.update();

// ---------------------------------------------------------------------------
// Resize (keeps horizontal framing on narrow/portrait canvases)
// ---------------------------------------------------------------------------
function onResize() {
  let w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) { w = window.innerWidth; h = window.innerHeight; }
  const aspect = w / h;
  camera.aspect = aspect;
  if (aspect < 1) {
    // widen vertical FOV so horizontal FOV (set for square) is preserved
    const hTan = Math.tan(THREE.MathUtils.degToRad(BASE_FOV) / 2);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(hTan / aspect));
  } else {
    camera.fov = BASE_FOV;
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', onResize);
onResize();

// ---------------------------------------------------------------------------
// Render loop
// ---------------------------------------------------------------------------
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
