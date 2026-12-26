import { show } from "../../../../viewer.js";
import { makeKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, ellipsoid, cone, tube, torus, cyl, light, floor, softShadow, eye, muzzle, paw } =
    makeKit(THREE, scene);
  scene.background = new THREE.Color(0x183b3b);
  light(0xffdfb0, 0x73e1c2);
  floor(0x2d7168);
  const fur = mat(0x253337, 0.7),
    stripe = mat(0x6b8a86),
    gold = mat(0xf4c45a, 0.4),
    cream = mat(0xe8d4aa),
    pink = mat(0xe78f9a),
    brown = mat(0x6b3e27);
  softShadow([0, 0.04, 0], [2.4, 0.08, 1.4]);
  ellipsoid(fur, [0, 1.096, 0.1], [1.05, 1.14, 0.875]);
  ellipsoid(fur, [0, 2.7, 0], [1.026, 0.875, 0.7]);
  cone(fur, [-0.52, 3.4, 0], 0.42, 0.92, [0, 0, 0.28]);
  cone(fur, [0.52, 3.4, 0], 0.42, 0.92, [0, 0, -0.28]);
  cone(pink, [-0.52, 3.41, -0.198], 0.23, 0.53, [0, 0, 0.28]);
  cone(pink, [0.52, 3.41, -0.198], 0.23, 0.53, [0, 0, -0.28]);
  for (const side of [-1, 1]) {
    eye([side * 0.366, 2.772, -0.653], 0xb58b35);
  }
  muzzle(2.562, -0.7, pink, cream);
  ellipsoid(cream, [0, 1.203, -0.524], [0.59, 0.701, 0.31]);
  for (const side of [-1, 1]) {
    ellipsoid(fur, [side * 0.782, 0.529, 0.034], [0.387, 0.455, 0.499]);
    paw(cream, side * 0.855, 0.215, -0.251);
  }
  tube(fur, [V(1.0, 1.35, 0.1), V(1.8, 1.8, 0.25), V(2.0, 2.55, 0.2), V(1.6, 3.1, 0.2)], 0.19);
  torus(gold, [0, 1.845, 0.016], 0.764, 0.052, [Math.PI / 2, 0, 0]);
  ellipsoid(fur, [0.621, 1.1, -0.541], [0.237, 0.601, 0.241]);
  paw(cream, 0.62, 0.57, -0.686);
  tube(fur, [V(-0.737, 1.301, -0.213), V(-1.137, 1.579, -0.451), V(-1.588, 1.832, -0.563)], 0.218);
  paw(cream, -1.58, 1.834, -0.571);
  torus(brown, [-1.58, 1.563, -0.65], 0.248, 0.035);
  cyl(mat(0xffd65b, 0.44, 0, 0xff8822), [-1.58, 1.069, -0.65], 0.251, 0.555);
  for (const y of [0.782, 1.369]) cyl(brown, [-1.58, y, -0.65], 0.307, 0.086);
  for (const side of [-1, 1]) cyl(gold, [-1.58 + side * 0.215, 1.081, -0.777], 0.024, 0.574);
  const glow = new THREE.PointLight(0xffb033, 1.695, 2.7);
  glow.position.set(-1.234, 1.06, -0.925);
  scene.add(glow);
  for (const x of [-0.214, 0, 0.214])
    ellipsoid(stripe, [x, 3.358, -0.402], [0.06, 0.202, 0.069]).rotation.x = 0.795;
  return { eye: [0.73, 3.29, -8.9], target: [0, 1.888, 0], fov: 29.4 };
}

show(buildScene);
