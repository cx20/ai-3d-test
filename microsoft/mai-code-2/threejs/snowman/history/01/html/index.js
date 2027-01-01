import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const canvas = document.querySelector("canvas");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe2eb);
scene.fog = new THREE.Fog(0xcfe2eb, 11, 22);

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 3.0, 9.2);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 2.65, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 6.2;
controls.maxDistance = 14;
controls.minPolarAngle = Math.PI * 0.18;
controls.maxPolarAngle = Math.PI * 0.49;
controls.update();

scene.add(new THREE.HemisphereLight(0xe9f6ff, 0x718595, 1.8));

const keyLight = new THREE.DirectionalLight(0xfff1df, 3.1);
keyLight.position.set(-4, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 7;
keyLight.shadow.camera.bottom = -2;
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 20;
keyLight.shadow.bias = -0.0002;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xb7dbff, 1.0);
fillLight.position.set(5, 4, 2);
scene.add(fillLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(18, 96),
  new THREE.MeshStandardMaterial({
    color: 0xe8f3f6,
    roughness: 0.94,
    metalness: 0,
  })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const snowMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xf8fbff,
  roughness: 0.82,
  metalness: 0,
  clearcoat: 0.08,
  clearcoatRoughness: 0.9,
});

function makeSnowball(radius, detail = 64) {
  const geometry = new THREE.SphereGeometry(radius, detail, Math.floor(detail * 0.75));
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const ripple =
      1 +
      0.008 * Math.sin(x * 12 + y * 3) * Math.cos(z * 10 - y * 2) +
      0.005 * Math.sin((x + z) * 19 + y * 7);

    positions.setXYZ(i, x * ripple, y * ripple, z * ripple);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, snowMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const snowman = new THREE.Group();
scene.add(snowman);

const lowerBody = makeSnowball(1.25);
lowerBody.position.y = 1.23;
snowman.add(lowerBody);

const middleBody = makeSnowball(0.94);
middleBody.position.set(0, 2.56, 0);
middleBody.scale.set(1.02, 1.04, 0.98);
snowman.add(middleBody);

const head = makeSnowball(0.75);
head.position.set(0, 3.82, 0.01);
head.scale.set(1.01, 0.98, 0.98);
snowman.add(head);

const coalMaterial = new THREE.MeshStandardMaterial({
  color: 0x172129,
  roughness: 0.45,
  metalness: 0.08,
});

const eyes = [
  new THREE.Vector3(-0.25, 4.02, 0.697),
  new THREE.Vector3(0.25, 4.02, 0.697),
];

for (const position of eyes) {
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 24, 16),
    coalMaterial
  );
  eye.position.copy(position);
  eye.scale.z = 0.72;
  eye.castShadow = true;
  snowman.add(eye);

  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.position.set(position.x - 0.018, position.y + 0.02, position.z + 0.06);
  snowman.add(glint);
}

const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.13, 0.5, 32),
  new THREE.MeshStandardMaterial({
    color: 0xf28a2d,
    roughness: 0.72,
  })
);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, 3.79, 0.87);
nose.castShadow = true;
snowman.add(nose);

for (let i = 0; i < 7; i++) {
  const x = (i - 3) * 0.09;
  const y = 3.57 - 0.075 * (1 - Math.pow(x / 0.27, 2));
  const z =
    0.01 +
    Math.sqrt(Math.max(0, 0.75 * 0.75 - x * x - (y - 3.82) ** 2)) +
    0.025;

  const coal = new THREE.Mesh(
    new THREE.SphereGeometry(i === 3 ? 0.032 : 0.03, 16, 12),
    coalMaterial
  );
  coal.position.set(x, y, z);
  coal.castShadow = true;
  snowman.add(coal);
}

for (const y of [2.85, 2.43, 2.02]) {
  const button = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 24, 16),
    coalMaterial
  );
  const z = Math.sqrt(0.94 * 0.94 - (y - 2.56) ** 2) + 0.055;
  button.position.set(0, y, z);
  button.scale.z = 0.55;
  button.castShadow = true;
  snowman.add(button);
}

const scarfMaterial = new THREE.MeshStandardMaterial({
  color: 0xa72f45,
  roughness: 0.88,
  metalness: 0,
});

const scarfRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.67, 0.14, 24, 72),
  scarfMaterial
);
scarfRing.rotation.x = Math.PI / 2;
scarfRing.position.set(0, 3.19, 0);
scarfRing.castShadow = true;
snowman.add(scarfRing);

const scarfKnot = makeSnowball(0.16, 32);
scarfKnot.material = scarfMaterial;
scarfKnot.position.set(0.39, 3.08, 0.58);
scarfKnot.castShadow = true;
snowman.add(scarfKnot);

const scarfTail = new THREE.Mesh(
  new THREE.BoxGeometry(0.27, 0.84, 0.11, 2, 8, 1),
  scarfMaterial
);
scarfTail.position.set(0.43, 2.72, 0.7);
scarfTail.rotation.z = -0.12;
scarfTail.rotation.x = -0.06;
scarfTail.castShadow = true;
snowman.add(scarfTail);

const scarfTailTip = new THREE.Mesh(
  new THREE.BoxGeometry(0.27, 0.11, 0.13),
  scarfMaterial
);
scarfTailTip.position.set(0.48, 2.31, 0.73);
scarfTailTip.rotation.z = -0.12;
scarfTailTip.castShadow = true;
snowman.add(scarfTailTip);

const hatMaterial = new THREE.MeshStandardMaterial({
  color: 0x243746,
  roughness: 0.65,
  metalness: 0.05,
});

const hatRibbonMaterial = new THREE.MeshStandardMaterial({
  color: 0xd6534d,
  roughness: 0.72,
});

const brim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.91, 0.91, 0.11, 64),
  hatMaterial
);
brim.position.set(0, 4.54, 0);
brim.castShadow = true;
snowman.add(brim);

const hatCrown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.53, 0.6, 0.76, 64),
  hatMaterial
);
hatCrown.position.set(0, 4.95, 0);
hatCrown.castShadow = true;
snowman.add(hatCrown);

const ribbon = new THREE.Mesh(
  new THREE.CylinderGeometry(0.605, 0.605, 0.13, 64),
  hatRibbonMaterial
);
ribbon.position.set(0, 4.67, 0);
ribbon.castShadow = true;
snowman.add(ribbon);

const woodMaterial = new THREE.MeshStandardMaterial({
  color: 0x684638,
  roughness: 0.92,
});

function cylinderBetween(start, end, radius, material) {
  const midpoint = start.clone().add(end).multiplyScalar(0.5);
  const direction = end.clone().sub(start);
  const branch = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius, direction.length(), 12),
    material
  );
  branch.position.copy(midpoint);
  branch.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  branch.castShadow = true;
  snowman.add(branch);
}

const armRoots = [
  new THREE.Vector3(-0.75, 2.88, -0.04),
  new THREE.Vector3(0.75, 2.88, -0.04),
];
const armEnds = [
  new THREE.Vector3(-1.72, 3.43, 0.03),
  new THREE.Vector3(1.72, 3.43, 0.03),
];

cylinderBetween(armRoots[0], armEnds[0], 0.065, woodMaterial);
cylinderBetween(armRoots[1], armEnds[1], 0.065, woodMaterial);

cylinderBetween(
  new THREE.Vector3(-1.42, 3.26, 0.02),
  new THREE.Vector3(-1.72, 3.79, 0.02),
  0.035,
  woodMaterial
);
cylinderBetween(
  new THREE.Vector3(-1.49, 3.3, 0.02),
  new THREE.Vector3(-1.95, 3.36, 0.04),
  0.032,
  woodMaterial
);
cylinderBetween(
  new THREE.Vector3(1.42, 3.26, 0.02),
  new THREE.Vector3(1.72, 3.79, 0.02),
  0.035,
  woodMaterial
);
cylinderBetween(
  new THREE.Vector3(1.49, 3.3, 0.02),
  new THREE.Vector3(1.95, 3.36, 0.04),
  0.032,
  woodMaterial
);

for (let i = 0; i < 18; i++) {
  const angle = (i / 18) * Math.PI * 2;
  const radius = 1.05 + (i % 3) * 0.16;
  const snowMound = makeSnowball(0.18 + (i % 2) * 0.04, 24);
  snowMound.position.set(
    Math.cos(angle) * radius,
    0.08,
    Math.sin(angle) * radius - 0.08
  );
  snowMound.scale.y = 0.52;
  snowMound.receiveShadow = true;
  scene.add(snowMound);
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

window.addEventListener("resize", resize);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
