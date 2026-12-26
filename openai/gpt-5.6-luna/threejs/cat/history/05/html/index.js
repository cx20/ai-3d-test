import { show } from "../../../../viewer.js";
import { makeKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, ellipsoid, cone, tube, light, floor, softShadow, eye, muzzle, paw } = makeKit(
    THREE,
    scene
  );
  scene.background = new THREE.Color(0xf2dff0);
  light(0xffe5f1, 0xa98cff);
  floor(0xe5c8e4);
  const white = mat(0xfffaf5, 0.75),
    gray = mat(0xaab5c4),
    pink = mat(0xef96b0),
    purple = mat(0x8961ba, 0.45),
    dark = mat(0x30394b);
  softShadow([0, 0.04, 0.15], [2.7, 0.08, 1.6]);
  ellipsoid(white, [0, 1.096, 0.1], [1.18, 1.14, 0.875]);
  ellipsoid(white, [0, 2.73, 0], [1.026, 0.875, 0.72]);
  cone(white, [-0.56, 3.42, 0], 0.44, 0.9, [0, 0, 0.28]);
  cone(white, [0.56, 3.42, 0], 0.44, 0.9, [0, 0, -0.28]);
  cone(pink, [-0.56, 3.43, -0.198], 0.24, 0.52, [0, 0, 0.28]);
  cone(pink, [0.56, 3.43, -0.198], 0.24, 0.52, [0, 0, -0.28]);
  ellipsoid(gray, [0, 3.205, -0.522], [0.405, 0.245, 0.108]);
  for (const side of [-1, 1]) {
    tube(
      dark,
      [V(side * 0.216, 2.765, -0.707), V(side * 0.362, 2.715, -0.682), V(side * 0.494, 2.804, -0.622)],
      0.024
    );
  }
  muzzle(2.592, -0.72, pink, dark);
  for (const side of [-1, 1]) {
    ellipsoid(white, [side * 0.782, 0.529, 0.034], [0.387, 0.455, 0.499]);
    paw(white, side * 0.855, 0.215, -0.251);
    ellipsoid(white, [side * 0.411, 0.817, -0.68], [0.236, 0.647, 0.228]);
    paw(white, side * 0.411, 0.215, -0.807);
  }
  tube(white, [V(1.0, 1.25, 0.15), V(1.8, 1.55, 0.3), V(2.0, 2.25, 0.3), V(1.55, 2.7, 0.3)], 0.2);
  for (const s of [-1, 1]) {
    const upper = ellipsoid(purple, [-0.65 + s * 0.16, 3.49, -0.494], [0.154, 0.215, 0.088]);
    upper.rotation.z = -s * 0.56;
    ellipsoid(pink, [-0.65 + s * 0.125, 3.238, -0.52], [0.119, 0.112, 0.089]);
  }
  ellipsoid(dark, [-0.65, 3.373, -0.588], [0.046, 0.155, 0.045]);
  for (const s of [-1, 1])
    tube(
      dark,
      [
        V(-0.65, 3.496, -0.586),
        V(-0.65 + s * 0.035, 3.598, -0.591),
        V(-0.65 + s * 0.096, 3.635, -0.582)
      ],
      0.011
    );
  return { eye: [-0.66, 3.29, -8.9], target: [0.206, 1.896, 0], fov: 29.6 };
}

show(buildScene);
