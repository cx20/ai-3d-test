import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x20252c);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const pmrem = new THREE.PMREMGenerator(renderer);
const environment = new RoomEnvironment();
scene.environment = pmrem.fromScene(environment, 0.04).texture;
environment.dispose();
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(6.2, 3.3, 7);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.minPolarAngle = 0.3;
controls.maxPolarAngle = Math.PI / 2 - 0.025;
controls.target.set(0, 0.72, 0);
controls.update();

scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x3b2d21, 1.35));

const keyLight = new THREE.DirectionalLight(0xffffff, 4.1);
keyLight.position.set(4.5, 7, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 20;
keyLight.shadow.bias = -0.00015;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x9fc8ff, 2.1);
rimLight.position.set(-5, 3, -4);
scene.add(rimLight);

const warmLight = new THREE.PointLight(0xffb36b, 35, 12, 2);
warmLight.position.set(3, 2.5, -3);
scene.add(warmLight);

const paint = new THREE.MeshPhysicalMaterial({
  color: 0x9e1524,
  metalness: 0.72,
  roughness: 0.2,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  envMapIntensity: 1.35
});

const paintDark = new THREE.MeshPhysicalMaterial({
  color: 0x5a0b14,
  metalness: 0.68,
  roughness: 0.24,
  clearcoat: 1,
  clearcoatRoughness: 0.1
});

const glass = new THREE.MeshPhysicalMaterial({
  color: 0x152634,
  metalness: 0.08,
  roughness: 0.08,
  transmission: 0.1,
  transparent: true,
  opacity: 0.78,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  side: THREE.DoubleSide,
  envMapIntensity: 1.5
});

const black = new THREE.MeshStandardMaterial({
  color: 0x090a0c,
  metalness: 0.15,
  roughness: 0.36
});

const tireMaterial = new THREE.MeshStandardMaterial({
  color: 0x111214,
  metalness: 0.02,
  roughness: 0.86
});

const rubberSidewall = new THREE.MeshStandardMaterial({
  color: 0x191b1d,
  roughness: 0.94
});

const metal = new THREE.MeshStandardMaterial({
  color: 0xb9c0c7,
  metalness: 0.95,
  roughness: 0.2
});

const darkMetal = new THREE.MeshStandardMaterial({
  color: 0x424850,
  metalness: 0.88,
  roughness: 0.28
});

const brakeMaterial = new THREE.MeshStandardMaterial({
  color: 0x555c63,
  metalness: 0.8,
  roughness: 0.34
});

const redLens = new THREE.MeshPhysicalMaterial({
  color: 0x8f0508,
  emissive: 0xff1720,
  emissiveIntensity: 2.3,
  roughness: 0.16,
  clearcoat: 1
});

const whiteLens = new THREE.MeshPhysicalMaterial({
  color: 0xe8f5ff,
  emissive: 0xd8f1ff,
  emissiveIntensity: 3.2,
  roughness: 0.1,
  clearcoat: 1
});

const amberLens = new THREE.MeshPhysicalMaterial({
  color: 0xd46b08,
  emissive: 0xff7300,
  emissiveIntensity: 1.7,
  roughness: 0.18,
  clearcoat: 1
});

function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...position);
  result.rotation.set(...rotation);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

function roundedBox(width, height, depth, radius, material, position, rotation) {
  return mesh(
    new RoundedBoxGeometry(width, height, depth, 5, radius),
    material,
    position,
    rotation
  );
}

function createBodyGeometry(profiles, radialSegments = 24) {
  const positions = [];
  const indices = [];
  const ringSize = radialSegments;

  for (const [z, width, bottom, top] of profiles) {
    const centerY = (bottom + top) * 0.5;
    const halfHeight = (top - bottom) * 0.5;

    for (let i = 0; i < radialSegments; i++) {
      const angle = (i / radialSegments) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const exponent = 2 / 3.2;

      const x = Math.sign(cos) * width * Math.pow(Math.abs(cos), exponent);
      const y = centerY
        + Math.sign(sin) * halfHeight * Math.pow(Math.abs(sin), exponent);

      positions.push(x, y, z);
    }
  }

  for (let p = 0; p < profiles.length - 1; p++) {
    for (let i = 0; i < radialSegments; i++) {
      const next = (i + 1) % radialSegments;
      const a = p * ringSize + i;
      const b = p * ringSize + next;
      const c = (p + 1) * ringSize + i;
      const d = (p + 1) * ringSize + next;
      indices.push(a, b, c, b, d, c);
    }
  }

  const firstCenter = positions.length / 3;
  positions.push(0, (profiles[0][2] + profiles[0][3]) * 0.5, profiles[0][0]);
  const lastProfile = profiles[profiles.length - 1];
  const lastCenter = positions.length / 3;
  positions.push(
    0,
    (lastProfile[2] + lastProfile[3]) * 0.5,
    lastProfile[0]
  );

  for (let i = 0; i < radialSegments; i++) {
    const next = (i + 1) % radialSegments;
    indices.push(firstCenter, next, i);

    const a = (profiles.length - 1) * ringSize + i;
    const b = (profiles.length - 1) * ringSize + next;
    indices.push(lastCenter, a, b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createCabinGeometry(profiles) {
  const pointsPerRing = 10;
  const positions = [];
  const indices = [];

  for (const [z, width, base, roof] of profiles) {
    const ring = [
      [-0.93, base],
      [-1, base + 0.18],
      [-0.72, roof - 0.05],
      [-0.46, roof],
      [0.46, roof],
      [0.72, roof - 0.05],
      [1, base + 0.18],
      [0.93, base],
      [0.5, base - 0.01],
      [-0.5, base - 0.01]
    ];

    for (const [x, y] of ring) {
      positions.push(x * width, y, z);
    }
  }

  for (let p = 0; p < profiles.length - 1; p++) {
    for (let i = 0; i < pointsPerRing; i++) {
      const next = (i + 1) % pointsPerRing;
      const a = p * pointsPerRing + i;
      const b = p * pointsPerRing + next;
      const c = (p + 1) * pointsPerRing + i;
      const d = (p + 1) * pointsPerRing + next;
      indices.push(a, b, c, b, d, c);
    }
  }

  const frontCenter = positions.length / 3;
  const first = profiles[0];
  positions.push(0, (first[2] + first[3]) * 0.5, first[0]);

  const rearCenter = positions.length / 3;
  const last = profiles[profiles.length - 1];
  positions.push(0, (last[2] + last[3]) * 0.5, last[0]);

  for (let i = 0; i < pointsPerRing; i++) {
    const next = (i + 1) % pointsPerRing;
    indices.push(frontCenter, next, i);

    const offset = (profiles.length - 1) * pointsPerRing;
    indices.push(rearCenter, offset + i, offset + next);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addTube(parent, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point))
  );
  const tube = mesh(
    new THREE.TubeGeometry(curve, Math.max(12, points.length * 5), radius, 6, false),
    material
  );
  parent.add(tube);
  return tube;
}

const car = new THREE.Group();
scene.add(car);

const bodyProfiles = [
  [-2.24, 0.70, 0.38, 0.83],
  [-2.12, 0.86, 0.34, 0.94],
  [-1.78, 0.94, 0.32, 1.00],
  [-1.35, 0.98, 0.31, 1.02],
  [-0.85, 0.96, 0.31, 1.03],
  [-0.30, 0.94, 0.30, 1.01],
  [0.35, 0.95, 0.31, 1.02],
  [0.90, 0.94, 0.32, 1.04],
  [1.40, 0.90, 0.34, 0.98],
  [1.88, 0.83, 0.36, 0.88],
  [2.24, 0.68, 0.40, 0.76]
];

car.add(mesh(createBodyGeometry(bodyProfiles), paint, [0, 0, 0]));

car.add(
  roundedBox(1.50, 0.15, 3.70, 0.07, paintDark, [0, 0.31, 0.02])
);

car.add(
  roundedBox(1.52, 0.12, 1.02, 0.045, paint, [0, 1.035, 1.47], [-0.035, 0, 0])
);

car.add(
  roundedBox(1.53, 0.11, 0.48, 0.045, paint, [0, 0.99, -1.67], [0.025, 0, 0])
);

const cabinProfiles = [
  [-1.48, 0.68, 0.95, 1.02],
  [-1.18, 0.75, 0.94, 1.38],
  [-0.76, 0.79, 0.94, 1.52],
  [-0.18, 0.80, 0.94, 1.56],
  [0.37, 0.78, 0.94, 1.51],
  [0.75, 0.70, 0.95, 1.34],
  [1.12, 0.58, 0.96, 1.01]
];

car.add(mesh(createCabinGeometry(cabinProfiles), glass, [0, 0, 0]));

car.add(
  roundedBox(1.10, 0.065, 1.02, 0.035, paint, [0, 1.555, -0.14])
);

for (const side of [-1, 1]) {
  addTube(
    car,
    [
      [side * 0.58, 1.00, 1.08],
      [side * 0.66, 1.25, 0.86],
      [side * 0.62, 1.49, 0.42]
    ],
    0.025,
    paint
  );

  addTube(
    car,
    [
      [side * 0.59, 1.49, 0.42],
      [side * 0.61, 1.51, -0.23],
      [side * 0.60, 1.43, -0.80]
    ],
    0.022,
    paintDark
  );

  addTube(
    car,
    [
      [side * 0.60, 1.43, -0.80],
      [side * 0.64, 1.18, -1.10],
      [side * 0.64, 1.00, -1.42]
    ],
    0.026,
    paint
  );

  addTube(
    car,
    [
      [side * 0.79, 0.96, -0.13],
      [side * 0.79, 1.18, -0.18],
      [side * 0.73, 1.51, -0.22]
    ],
    0.018,
    black
  );

  addTube(
    car,
    [
      [side * 0.946, 0.46, 0.03],
      [side * 0.955, 0.74, 0.07],
      [side * 0.948, 0.99, 0.16]
    ],
    0.009,
    paintDark
  );

  addTube(
    car,
    [
      [side * 0.95, 0.98, 0.14],
      [side * 0.94, 0.98, -0.72],
      [side * 0.91, 0.91, -1.08]
    ],
    0.008,
    paintDark
  );

  car.add(
    roundedBox(0.20, 0.035, 0.045, 0.015, darkMetal, [
      side * 0.965,
      0.91,
      -0.43
    ])
  );

  car.add(
    roundedBox(0.23, 0.15, 0.28, 0.06, paint, [
      side * 0.99,
      1.13,
      0.73
    ], [0, side * -0.18, 0])
  );

  addTube(
    car,
    [
      [side * 0.77, 1.06, 0.72],
      [side * 0.90, 1.10, 0.73],
      [side * 1.00, 1.14, 0.73]
    ],
    0.018,
    black
  );

  car.add(
    roundedBox(0.21, 0.115, 0.018, 0.025, glass, [
      side * 0.995,
      1.14,
      0.58
    ], [0, side * -0.18, 0])
  );
}

for (const z of [-1.34, 1.31]) {
  for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const angle = (i / 20) * Math.PI;
      points.push([
        side * 0.91,
        0.43 + Math.sin(angle) * 0.53,
        z + Math.cos(angle) * 0.53
      ]);
    }
    addTube(car, points, 0.055, paint);
  }
}

const frontIntake = roundedBox(1.12, 0.18, 0.07, 0.055, black, [
  0,
  0.49,
  2.245
]);
car.add(frontIntake);

for (const side of [-1, 1]) {
  car.add(
    roundedBox(0.50, 0.22, 0.11, 0.055, black, [
      side * 0.58,
      0.75,
      2.135
    ], [0, side * 0.12, side * -0.025])
  );

  car.add(
    roundedBox(0.40, 0.105, 0.035, 0.032, whiteLens, [
      side * 0.57,
      0.79,
      2.205
    ], [0, side * 0.14, side * -0.03])
  );

  car.add(
    roundedBox(0.12, 0.075, 0.04, 0.018, amberLens, [
      side * 0.81,
      0.76,
      2.19
    ])
  );

  car.add(
    roundedBox(0.58, 0.13, 0.065, 0.035, redLens, [
      side * 0.49,
      0.82,
      -2.245
    ], [0, side * -0.08, side * 0.04])
  );

  car.add(
    roundedBox(0.31, 0.09, 0.035, 0.025, black, [
      side * 0.48,
      0.66,
      -2.27
    ])
  );

  car.add(
    mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.25, 20),
      darkMetal,
      [side * 0.65, 0.35, -2.20],
      [Math.PI / 2, 0, 0]
    )
  );
}

car.add(
  roundedBox(1.70, 0.055, 0.32, 0.025, darkMetal, [
    0,
    0.29,
    1.98
  ], [0.08, 0, 0])
);

car.add(
  roundedBox(1.52, 0.08, 0.28, 0.035, black, [
    0,
    0.31,
    -2.02
  ])
);

for (const x of [-0.36, 0.36]) {
  car.add(
    roundedBox(0.024, 0.018, 0.72, 0.008, paintDark, [
      x,
      1.095,
      1.53
    ], [-0.025, 0, 0])
  );
}

for (let i = 0; i < 2; i++) {
  const side = i === 0 ? -1 : 1;
  const seat = roundedBox(0.44, 0.58, 0.25, 0.08, black, [
    side * 0.37,
    0.98,
    -0.38
  ], [-0.12, 0, 0]);
  car.add(seat);
  car.add(
    roundedBox(0.38, 0.20, 0.50, 0.08, darkMetal, [
      side * 0.37,
      0.68,
      -0.12
    ])
  );
}

function buildWheel(side, z) {
  const wheel = new THREE.Group();
  wheel.position.set(side * 0.96, 0.43, z);

  const tire = mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 0.30, 48, 1),
    tireMaterial,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  wheel.add(tire);

  for (const x of [-0.13, -0.08, 0.08, 0.13]) {
    wheel.add(
      mesh(
        new THREE.TorusGeometry(0.421, 0.009, 8, 48),
        rubberSidewall,
        [x, 0, 0],
        [0, Math.PI / 2, 0]
      )
    );
  }

  const outerX = side * 0.158;
  wheel.add(
    mesh(
      new THREE.TorusGeometry(0.295, 0.032, 12, 48),
      darkMetal,
      [outerX, 0, 0],
      [0, Math.PI / 2, 0]
    )
  );

  wheel.add(
    mesh(
      new THREE.CylinderGeometry(0.285, 0.285, 0.036, 48),
      darkMetal,
      [outerX - side * 0.012, 0, 0],
      [0, 0, Math.PI / 2]
    )
  );

  wheel.add(
    mesh(
      new THREE.CylinderGeometry(0.225, 0.225, 0.025, 48),
      brakeMaterial,
      [outerX - side * 0.027, 0, 0],
      [0, 0, Math.PI / 2]
    )
  );

  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const spoke = roundedBox(
      0.055,
      0.25,
      0.034,
      0.012,
      metal,
      [
        outerX + side * 0.022,
        Math.cos(angle) * 0.15,
        Math.sin(angle) * 0.15
      ],
      [angle, 0, 0]
    );
    wheel.add(spoke);
  }

  wheel.add(
    mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.075, 32),
      metal,
      [outerX + side * 0.035, 0, 0],
      [0, 0, Math.PI / 2]
    )
  );

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.2;
    wheel.add(
      mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.08, 16),
        darkMetal,
        [
          outerX + side * 0.078,
          Math.cos(angle) * 0.045,
          Math.sin(angle) * 0.045
        ],
        [0, 0, Math.PI / 2]
      )
    );
  }

  wheel.add(
    roundedBox(0.06, 0.18, 0.085, 0.025, paintDark, [
      outerX - side * 0.045,
      0.01,
      0.22
    ])
  );

  car.add(wheel);
}

for (const side of [-1, 1]) {
  for (const z of [-1.34, 1.31]) {
    buildWheel(side, z);
  }
}

const ground = mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: 0x30353b,
    roughness: 0.82,
    metalness: 0.08
  }),
  [0, -0.004, 0],
  [-Math.PI / 2, 0, 0]
);
ground.castShadow = false;
ground.receiveShadow = true;
scene.add(ground);

const contactShadow = mesh(
  new THREE.CircleGeometry(1.85, 64),
  new THREE.MeshBasicMaterial({
    color: 0x050608,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  }),
  [0, 0.002, 0],
  [-Math.PI / 2, 0, 0]
);
contactShadow.scale.set(1, 1.62, 1);
scene.add(contactShadow);

const bounds = new THREE.Box3().setFromObject(car);
const center = new THREE.Vector3(0, 0.72, 0);
const corners = [];

for (const x of [bounds.min.x, bounds.max.x]) {
  for (const y of [bounds.min.y, bounds.max.y]) {
    for (const z of [bounds.min.z, bounds.max.z]) {
      corners.push(new THREE.Vector3(x, y, z).sub(center));
    }
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || window.innerWidth));
  const height = Math.max(1, Math.round(rect.height || window.innerHeight));

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const direction = camera.position.clone().sub(controls.target).normalize();
  if (direction.lengthSq() === 0) {
    direction.set(0.82, 0.43, 1).normalize();
  }

  const right = new THREE.Vector3().crossVectors(
    new THREE.Vector3(0, 1, 0),
    direction
  ).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right).normalize();

  const verticalTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const horizontalTangent = verticalTangent * camera.aspect;
  const margin = 1.13;
  let distance = 0;

  for (const point of corners) {
    const depth = point.dot(direction);
    const horizontal = Math.abs(point.dot(right));
    const vertical = Math.abs(point.dot(up));

    distance = Math.max(
      distance,
      (horizontal * margin) / horizontalTangent + depth,
      (vertical * margin) / verticalTangent + depth
    );
  }

  camera.position.copy(center).addScaledVector(direction, distance);
  controls.target.copy(center);
  controls.minDistance = Math.max(3.2, distance * 0.45);
  controls.maxDistance = Math.max(12, distance * 2.2);
  controls.update();
}

window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
