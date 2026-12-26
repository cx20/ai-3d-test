import { show } from "../../../../viewer.js";
import { makeKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, sphere, ellipsoid, cone, tube, light, floor, softShadow, eye, muzzle, paw } = makeKit(
    THREE,
    scene
  );
  scene.background = new THREE.Color(0x9ed9ef);
  light(0xffe0bd, 0x9bd7ff);
  floor(0xc8e9ed);
  const fur = mat(0xd97932, 0.86),
    cream = mat(0xffe1aa, 0.92),
    dark = mat(0x513027),
    pink = mat(0xf49a9f),
    teal = mat(0x397b8f, 0.5),
    fish = mat(0xf8a83b, 0.55);
  softShadow([0, 0.04, 0.1], [2.5, 0.08, 1.55]);
  ellipsoid(fur, [0, 1.096, 0.1], [1.28, 1.14, 0.875]);
  ellipsoid(fur, [0, 2.42, 0.02], [1.026, 0.875, 0.74]);
  // ears and face
  cone(fur, [-0.57, 3.2, 0.03], 0.43, 0.9, [0, 0, 0.28]);
  cone(fur, [0.52, 3.2, 0.03], 0.43, 0.9, [0, 0, -0.28]);
  cone(pink, [-0.57, 3.21, -0.198], 0.24, 0.52, [0, 0, 0.28]);
  cone(pink, [0.52, 3.21, -0.198], 0.24, 0.52, [0, 0, -0.28]);
  for (const side of [-1, 1]) {
    eye([side * 0.366, 2.492, -0.673], 0x4d2417);
  }
  muzzle(2.282, -0.72, pink, dark);
  ellipsoid(cream, [0, 1.203, -0.524], [0.59, 0.701, 0.31]);
  for (const side of [-1, 1]) {
    ellipsoid(fur, [side * 0.782, 0.529, 0.034], [0.387, 0.455, 0.499]);
    paw(cream, side * 0.855, 0.215, -0.251);
    ellipsoid(fur, [side * 0.411, 0.817, -0.68], [0.236, 0.647, 0.228]);
    paw(cream, side * 0.411, 0.215, -0.807);
  }
  tube(fur, [V(1.0, 1.25, 0.25), V(1.75, 1.45, 0.4), V(1.95, 2.15, 0.42), V(1.55, 2.55, 0.38)], 0.22);
  ellipsoid(fish, [-1.49, 0.22, -0.67], [0.401, 0.222, 0.177]);
  cone(fish, [-1.896, 0.217, -0.665], 0.211, 0.283, [0, 0, -Math.PI / 2]);
  sphere(dark, [-1.308, 0.267, -0.829], [0.038, 0.038, 0.022]);
  ellipsoid(teal, [-1.587, 0.215, -0.824], [0.083, 0.127, 0.033]);
  softShadow([-1.49, 0, -0.67], [0.84, 0.01, 0.465]);
  const rust = mat(0x993f1d);
  for (const x of [-0.222, 0, 0.222]) {
    const stripe = ellipsoid(rust, [x, 3.08, -0.405], [0.064, 0.226, 0.08]);
    stripe.rotation.x = 0.76;
  }
  return { eye: [1.02, 3.29, -8.9], target: [0, 1.762, 0], fov: 29.3 };
}

show(buildScene);
