import { show } from "../../../../viewer.js";
import { makeKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, sphere, ellipsoid, cone, tube, torus, light, floor, softShadow, eye, muzzle, paw } =
    makeKit(THREE, scene);
  scene.background = new THREE.Color(0xffd7b1);
  light(0xfff0cf, 0xffa366);
  floor(0xf4c38f);
  const cream = mat(0xfff2d2),
    ginger = mat(0xc86a32),
    brown = mat(0x59352b),
    pink = mat(0xff9c9c),
    yarn = mat(0x4c72d8, 0.6);
  softShadow([0, 0.04, 0], [2.6, 0.08, 1.45]);
  ellipsoid(cream, [0, 1.096, 0.1], [1.2, 1.14, 0.875]);
  ellipsoid(cream, [0, 2.65, 0.02], [1.026, 0.875, 0.7]);
  cone(cream, [-0.58, 3.38, 0.02], 0.43, 0.9, [0, 0, 0.28]);
  cone(cream, [0.58, 3.38, 0.02], 0.43, 0.9, [0, 0, -0.28]);
  cone(pink, [-0.58, 3.4, -0.198], 0.24, 0.52, [0, 0, 0.28]);
  cone(pink, [0.58, 3.4, -0.198], 0.24, 0.52, [0, 0, -0.28]);
  // calico patches and stripes

  ellipsoid(ginger, [-0.52, 2.934, -0.507], [0.287, 0.315, 0.132]);
  ellipsoid(ginger, [0.63, 2.431, -0.474], [0.247, 0.194, 0.135]);
  for (const side of [-1, 1]) {
    eye([side * 0.366, 2.722, -0.633], 0x488a61);
  }
  muzzle(2.512, -0.68, pink, brown);
  for (const side of [-1, 1]) {
    ellipsoid(cream, [side * 0.782, 0.529, 0.034], [0.387, 0.455, 0.499]);
    paw(cream, side * 0.855, 0.215, -0.251);
  }
  tube(cream, [V(1.0, 1.4, 0.2), V(1.7, 2.0, 0.22), V(1.55, 2.7, 0.2), V(1.1, 2.75, 0.18)], 0.2);
  for (const s of [-1, 1]) {
    tube(
      cream,
      [V(s * 0.71, 1.519, -0.363), V(s * 0.657, 1.212, -0.927), V(s * 0.475, 1.205, -1.252)],
      0.223
    );
    paw(cream, s * 0.48, 1.216, -1.265);
  }
  sphere(yarn, [0, 1.192, -1.089], [0.487, 0.487, 0.487]);
  for (let j = -2; j <= 2; j++) {
    torus(mat(0x93b9fa), [0, 1.192, -1.089], 0.485, 0.016, [1.28, j * 0.184, 0.4]);
    torus(yarn, [0, 1.192, -1.089], 0.49, 0.017, [0.56, 1.47 + j * 0.151, 0.6]);
  }
  tube(
    yarn,
    [
      V(0.214, 0.928, -1.378),
      V(0.356, 0.055, -1.301),
      V(0.94, 0.048, -1.06),
      V(1.525, 0.048, -0.58),
      V(1.256, 0.048, -0.61),
      V(1.694, 0.05, -0.93)
    ],
    0.027
  );
  return { eye: [-0.92, 3.29, -8.9], target: [0, 1.861, 0], fov: 28.6 };
}

show(buildScene);
