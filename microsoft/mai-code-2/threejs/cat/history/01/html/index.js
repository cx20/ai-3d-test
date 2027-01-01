import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3eee6);
scene.fog = new THREE.Fog(0xf3eee6, 10, 22);

const camera = new THREE.PerspectiveCamera(
  37,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 1.9, 6.5);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.65, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 4.5;
controls.maxDistance = 9;
controls.minPolarAngle = Math.PI * 0.25;
controls.maxPolarAngle = Math.PI * 0.55;
controls.update();

scene.add(new THREE.HemisphereLight(0xfff7e8, 0x8c7c82, 2.1));

const keyLight = new THREE.DirectionalLight(0xffead2, 4);
keyLight.position.set(-3.5, 6, 4.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -4;
keyLight.shadow.camera.right = 4;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -2;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xcbdcff, 1.7);
fillLight.position.set(4, 3, 3);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffc9a5, 2);
rimLight.position.set(-2, 4, -4);
scene.add(rimLight);

const fur = new THREE.MeshStandardMaterial({
  color: 0xd99a62,
  roughness: 0.82,
  metalness: 0,
});
const paleFur = new THREE.MeshStandardMaterial({
  color: 0xffe7c8,
  roughness: 0.9,
});
const stripe = new THREE.MeshStandardMaterial({
  color: 0x8f563b,
  roughness: 0.92,
});
const dark = new THREE.MeshStandardMaterial({
  color: 0x241c25,
  roughness: 0.58,
});
const pink = new THREE.MeshStandardMaterial({
  color: 0xe99591,
  roughness: 0.8,
});
const amber = new THREE.MeshPhysicalMaterial({
  color: 0x8dbb59,
  roughness: 0.25,
  clearcoat: 0.7,
  clearcoatRoughness: 0.15,
});
const highlight = new THREE.MeshBasicMaterial({ color: 0xffffff });

const cat = new THREE.Group();
cat.rotation.y = 0;
scene.add(cat);

function addMesh(geometry, material, position, scale, parent = cat) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(material, position, scale, parent = cat) {
  return addMesh(
    new THREE.SphereGeometry(1, 48, 32),
    material,
    position,
    scale,
    parent
  );
}

function limb(material, from, to, radius) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(
      radius,
      Math.max(0.01, direction.length() - radius * 2),
      8,
      24
    ),
    material
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  cat.add(mesh);
  return mesh;
}

function tube(points, radius, material, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point))
  );
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, segments, radius, 12, false),
    material
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  cat.add(mesh);
  return mesh;
}

// Body and seated hind legs.
sphere(fur, [0, 1.18, -0.05], [0.72, 1.05, 0.64]);
sphere(paleFur, [0, 1.1, 0.49], [0.43, 0.82, 0.18]);
sphere(fur, [-0.61, 0.64, 0.02], [0.47, 0.62, 0.55]);
sphere(fur, [0.61, 0.64, 0.02], [0.47, 0.62, 0.55]);
sphere(paleFur, [-0.67, 0.31, 0.34], [0.43, 0.22, 0.56]);
sphere(paleFur, [0.67, 0.31, 0.34], [0.43, 0.22, 0.56]);

// Front legs and paws.
limb(fur, [-0.29, 1.42, 0.45], [-0.32, 0.34, 0.58], 0.18);
limb(fur, [0.29, 1.42, 0.45], [0.32, 0.34, 0.58], 0.18);
sphere(paleFur, [-0.32, 0.18, 0.66], [0.3, 0.19, 0.43]);
sphere(paleFur, [0.32, 0.18, 0.66], [0.3, 0.19, 0.43]);

for (const x of [-0.32, 0.32]) {
  for (const offset of [-0.075, 0.075]) {
    tube(
      [
        [x + offset, 0.14, 0.935],
        [x + offset, 0.2, 0.963],
        [x + offset, 0.28, 0.93],
      ],
      0.009,
      stripe,
      10
    );
  }
}

// Tail curls behind the body and remains visible beside it.
tube(
  [
    [0.45, 0.52, -0.3],
    [0.95, 0.32, -0.32],
    [1.5, 0.43, -0.05],
    [1.72, 0.9, 0.02],
    [1.52, 1.38, 0.04],
  ],
  0.16,
  fur,
  64
);
tube(
  [
    [1.45, 1.28, 0.17],
    [1.55, 1.39, 0.18],
    [1.62, 1.31, 0.18],
  ],
  0.115,
  dark,
  16
);

// Head.
sphere(fur, [0, 2.39, 0.04], [0.82, 0.69, 0.66]);
sphere(paleFur, [-0.2, 2.18, 0.6], [0.3, 0.23, 0.18]);
sphere(paleFur, [0.2, 2.18, 0.6], [0.3, 0.23, 0.18]);

// Ears: triangular silhouettes with inset pink surfaces.
for (const side of [-1, 1]) {
  const ear = addMesh(
    new THREE.ConeGeometry(0.43, 0.96, 3, 1),
    fur,
    [side * 0.55, 3.02, 0.02],
    [1, 1, 0.75]
  );
  ear.rotation.set(-0.04, side * Math.PI / 6, -side * 0.17);

  const inner = addMesh(
    new THREE.ConeGeometry(0.27, 0.66, 3, 1),
    pink,
    [side * 0.55, 3.04, 0.29],
    [1, 1, 0.36]
  );
  inner.rotation.set(-0.12, side * Math.PI / 6, -side * 0.17);
}

// Expressive eyes and pupils.
for (const side of [-1, 1]) {
  sphere(dark, [side * 0.3, 2.49, 0.62], [0.205, 0.25, 0.09]);
  sphere(amber, [side * 0.3, 2.49, 0.685], [0.135, 0.18, 0.045]);
  sphere(dark, [side * 0.3, 2.49, 0.727], [0.055, 0.145, 0.025]);
  sphere(highlight, [side * 0.3 - 0.04, 2.57, 0.752], [0.038, 0.047, 0.015]);
  sphere(highlight, [side * 0.3 + 0.035, 2.43, 0.75], [0.015, 0.018, 0.01]);
}

// Nose and a soft muzzle smile.
const nose = sphere(pink, [0, 2.2, 0.79], [0.12, 0.08, 0.055]);
nose.rotation.x = 0.12;
tube(
  [
    [0, 2.13, 0.765],
    [0, 2.06, 0.79],
    [-0.11, 2.02, 0.78],
  ],
  0.018,
  dark,
  18
);
tube(
  [
    [0, 2.13, 0.765],
    [0, 2.06, 0.79],
    [0.11, 2.02, 0.78],
  ],
  0.018,
  dark,
  18
);

// Forehead and cheek markings.
for (const side of [-1, 1]) {
  tube(
    [
      [side * 0.09, 2.98, 0.49],
      [side * 0.16, 2.86, 0.61],
      [side * 0.22, 2.76, 0.63],
    ],
    0.045,
    stripe,
    20
  );

  for (let index = 0; index < 2; index++) {
    const y = 2.24 - index * 0.13;
    tube(
      [
        [side * 0.55, y + 0.04, 0.53],
        [side * 0.7, y, 0.43],
        [side * 0.75, y - 0.02, 0.28],
      ],
      0.035,
      stripe,
      16
    );
  }
}

// Whiskers.
for (const side of [-1, 1]) {
  for (let index = 0; index < 3; index++) {
    const y = 2.18 - index * 0.09;
    const droop = index * 0.035;
    tube(
      [
        [side * 0.22, y, 0.72],
        [side * 0.62, y + 0.06 - droop, 0.73],
        [side * 0.94, y + 0.04 - droop * 2, 0.65],
      ],
      0.009,
      dark,
      20
    );
  }
}

// Subtle body stripes.
for (const side of [-1, 1]) {
  tube(
    [
      [side * 0.32, 1.52, 0.47],
      [side * 0.47, 1.38, 0.34],
      [side * 0.57, 1.2, 0.13],
    ],
    0.055,
    stripe,
    24
  );
  tube(
    [
      [side * 0.38, 1.14, 0.48],
      [side * 0.53, 1.02, 0.35],
      [side * 0.64, 0.92, 0.17],
    ],
    0.05,
    stripe,
    24
  );
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: 0xeee4d8,
    roughness: 1,
  })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.02;
ground.receiveShadow = true;
scene.add(ground);

const contactShadow = new THREE.Mesh(
  new THREE.CircleGeometry(1.55, 64),
  new THREE.MeshBasicMaterial({
    color: 0x7e6253,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0, 0.001, 0.12);
contactShadow.scale.set(1.15, 0.65, 1);
scene.add(contactShadow);

window.addEventListener("resize", () => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
});

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
