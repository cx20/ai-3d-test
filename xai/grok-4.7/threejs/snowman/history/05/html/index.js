import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd5e6f6, 16, 42);

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
camera.position.set(0.35, 1.55, 5.15);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.12, 1.18, 0.15);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 2.8;
controls.maxDistance = 16;
controls.update();

const hemi = new THREE.HemisphereLight(0xd6e7ff, 0xf3f7fb, 0.7);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff0cc, 1.65);
sun.position.set(5.5, 8.2, 6.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 28;
sun.shadow.camera.left = -10;
sun.shadow.camera.right = 10;
sun.shadow.camera.top = 10;
sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.0004;
scene.add(sun);

const fill = new THREE.DirectionalLight(0xb7d0f5, 0.38);
fill.position.set(-5, 3.2, 2);
scene.add(fill);

function skyDome() {
  const geo = new THREE.SphereGeometry(36, 40, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 36;
    const t = THREE.MathUtils.clamp((y + 0.15) / 1.05, 0, 1);
    c.setRGB(
      THREE.MathUtils.lerp(0.99, 0.55, t),
      THREE.MathUtils.lerp(0.82, 0.74, t),
      THREE.MathUtils.lerp(0.62, 0.9, t)
    );
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })
  );
  scene.add(sky);
}
skyDome();

const snowMat = new THREE.MeshStandardMaterial({
  color: 0xfbfefe,
  roughness: 0.82,
  metalness: 0,
});
const groundMat = new THREE.MeshStandardMaterial({
  color: 0xf4f8fc,
  roughness: 0.95,
});
const coalMat = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.42 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff7414, roughness: 0.5 });
const branchMat = new THREE.MeshStandardMaterial({ color: 0x6a4322, roughness: 0.88 });
const rabbitMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f7, roughness: 0.72 });
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf3a4b6, roughness: 0.55 });
const redEyeMat = new THREE.MeshStandardMaterial({
  color: 0xe10600,
  roughness: 0.32,
  emissive: 0x6a0000,
  emissiveIntensity: 0.35,
});

const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 72), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function mound(x, z, r, h) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    groundMat
  );
  m.scale.y = h;
  m.position.set(x, 0, z);
  m.receiveShadow = true;
  m.castShadow = true;
  scene.add(m);
}
mound(-4.2, -1.6, 2.6, 0.32);
mound(4.4, 0.8, 3.1, 0.26);
mound(-0.6, 4.2, 3.4, 0.2);
mound(2.2, -3.4, 2.2, 0.24);

function coal(parent, x, y, z, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), coalMat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function addFace(head, eyeR, carrotLen, carrotR, smileR) {
  coal(head, -eyeR * 2.5, eyeR * 1.5, head.geometry.parameters.radius * 0.86, eyeR);
  coal(head, eyeR * 2.5, eyeR * 1.5, head.geometry.parameters.radius * 0.86, eyeR);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(carrotR, carrotLen, 12), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.01, head.geometry.parameters.radius * 0.72 + carrotLen * 0.42);
  nose.castShadow = true;
  head.add(nose);
  const count = 5;
  for (let i = 0; i < count; i++) {
    const a = -0.62 + (i * 1.24) / (count - 1);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(smileR, 8, 8), coalMat);
    dot.position.set(
      Math.sin(a) * eyeR * 3.3,
      -eyeR * 2.1 - Math.cos(a) * eyeR * 0.35,
      head.geometry.parameters.radius * 0.9
    );
    head.add(dot);
  }
}

function addArm(parent, side, y, length, droop) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.46, y, 0.02);
  arm.rotation.z = side * -droop;
  arm.rotation.x = 0.18;
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(length * 0.035, length * 0.05, length, 6),
    branchMat
  );
  stick.position.y = length * 0.48;
  stick.castShadow = true;
  arm.add(stick);
  const twig = (rz, len, ox, oy) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, len, 5), branchMat);
    t.position.set(ox, oy, 0.01);
    t.rotation.z = rz;
    t.castShadow = true;
    arm.add(t);
  };
  twig(0.85 * side, length * 0.34, side * 0.05, length * 0.82);
  twig(-0.55 * side, length * 0.26, -side * 0.02, length * 0.68);
  parent.add(arm);
}

function snowman(x, z, scale, rotY, buttons) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = rotY;
  root.scale.setScalar(scale);

  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.74, 40, 28), snowMat);
  bottom.position.y = 0.6;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  root.add(bottom);

  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.54, 36, 26), snowMat);
  mid.position.y = 1.5;
  mid.castShadow = true;
  mid.receiveShadow = true;
  root.add(mid);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.37, 36, 26), snowMat);
  head.position.y = 2.18;
  head.castShadow = true;
  root.add(head);

  addFace(head, 0.045, 0.4, 0.07, 0.026);
  buttons.forEach((by, i) => {
    coal(mid, 0, by, 0.5 - i * 0.01, 0.042);
  });
  addArm(root, -1, 1.52, 0.92, 1.05);
  addArm(root, 1, 1.52, 0.92, 0.95);
  scene.add(root);
  return root;
}

snowman(-0.62, -0.05, 1, 0.28, [0.16, -0.05, -0.26]);
snowman(0.78, 0.22, 0.56, -0.42, [0.08, -0.14]);

function snowRabbit(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), rabbitMat);
  body.scale.set(1.05, 0.62, 1.55);
  body.position.y = 0.13;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), rabbitMat);
  head.position.set(0, 0.25, 0.18);
  head.castShadow = true;
  g.add(head);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 12), rabbitMat);
    ear.scale.set(0.5, 2.5, 0.38);
    ear.position.set(side * 0.045, 0.44, 0.16);
    ear.rotation.z = side * -0.18;
    ear.rotation.x = -0.15;
    ear.castShadow = true;
    g.add(ear);

    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat);
    inner.scale.set(0.35, 1.7, 0.22);
    inner.position.set(side * 0.045, 0.44, 0.175);
    inner.rotation.z = side * -0.18;
    g.add(inner);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), redEyeMat);
    eye.position.set(side * 0.04, 0.27, 0.285);
    g.add(eye);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pinkMat);
  nose.position.set(0, 0.235, 0.295);
  g.add(nose);
  scene.add(g);
}
snowRabbit(0.22, 1.05, 0.15);

const flakeCount = 160;
const flakes = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.03, 5, 4),
  new THREE.MeshBasicMaterial({ color: 0xffffff }),
  flakeCount
);
flakes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const flakeData = [];
const dummy = new THREE.Object3D();
for (let i = 0; i < flakeCount; i++) {
  flakeData.push({
    x: (Math.random() - 0.5) * 12,
    y: Math.random() * 7,
    z: (Math.random() - 0.5) * 8,
    s: 0.35 + Math.random() * 1.1,
    v: 0.25 + Math.random() * 0.55,
    drift: Math.random() * Math.PI * 2,
  });
}
scene.add(flakes);

function resize() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(size, size, false);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.style.display = "block";
  canvas.style.margin = "0 auto";
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener("resize", resize);

const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  flakeData.forEach((f, i) => {
    f.y -= f.v * 0.012;
    if (f.y < 0) f.y = 7;
    dummy.position.set(
      f.x + Math.sin(t * 0.6 + f.drift) * 0.25,
      f.y,
      f.z + Math.cos(t * 0.4 + f.drift) * 0.15
    );
    dummy.scale.setScalar(f.s);
    dummy.updateMatrix();
    flakes.setMatrixAt(i, dummy.matrix);
  });
  flakes.instanceMatrix.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
