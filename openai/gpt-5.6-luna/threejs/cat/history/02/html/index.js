import { show } from "../../../../viewer.js";
import { makeKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, sphere, ellipsoid, cone, tube, torus, light, floor, softShadow, eye, muzzle, paw } =
    makeKit(THREE, scene);
  scene.background = new THREE.Color(0x202b55);
  light(0xb8d7ff, 0x6a82ff);
  floor(0x33467c);
  const black = mat(0x171a27, 0.78),
    white = mat(0xf7f3eb, 0.9),
    gold = mat(0xe9b84d, 0.5),
    red = mat(0xb8364b, 0.62),
    pink = mat(0xf39aa9);
  softShadow([0, 0.04, 0.05], [2.25, 0.08, 1.35]);
  ellipsoid(black, [0, 1.096, 0.1], [1.1, 1.14, 0.875]);
  ellipsoid(black, [0, 2.75, 0.02], [1.026, 0.875, 0.7]);
  cone(black, [-0.5, 3.48, 0], 0.4, 0.82, [0, 0, 0.28]);
  cone(black, [0.5, 3.48, 0], 0.4, 0.82, [0, 0, -0.28]);
  cone(pink, [-0.5, 3.49, -0.198], 0.21, 0.48, [0, 0, 0.28]);
  cone(pink, [0.5, 3.49, -0.198], 0.21, 0.48, [0, 0, -0.28]);
  ellipsoid(white, [0, 1.37, -0.55], [0.702, 0.832, 0.325]);
  for (const side of [-1, 1]) {
    eye([side * 0.366, 2.822, -0.633], 0x55a9c7);
  }
  muzzle(2.612, -0.68, pink, white);
  for (const side of [-1, 1]) {
    ellipsoid(black, [side * 0.782, 0.529, 0.034], [0.387, 0.455, 0.499]);
    paw(white, side * 0.855, 0.215, -0.251);
  }
  tube(black, [V(1.0, 1.45, 0.18), V(1.8, 1.65, 0.28), V(2.0, 2.2, 0.3), V(1.7, 2.48, 0.28)], 0.2);
  for (const s of [-1, 1]) ellipsoid(red, [s * 0.29, 1.981, -0.819], [0.31, 0.205, 0.115]);
  sphere(gold, [0, 1.98, -0.934], [0.118, 0.118, 0.106]);
  torus(gold, [0, 1.91, 0], 0.708, 0.047, [Math.PI / 2, 0, 0]);
  tube(black, [V(-0.68, 1.362, -0.357), V(-1.235, 1.556, -0.574), V(-1.44, 2.108, -0.64)], 0.205);
  paw(white, -1.44, 2.17, -0.64, true);
  ellipsoid(black, [0.633, 1.165, -0.554], [0.241, 0.633, 0.256]);
  paw(white, 0.633, 0.64, -0.711);
  torus(gold, [1.73, 2.42, 0.279], 0.21, 0.038, [Math.PI / 2, 0, -0.77]);
  return { eye: [0.89, 3.29, -8.9], target: [0.26, 1.88, 0], fov: 29 };
}

show(buildScene);
