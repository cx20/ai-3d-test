import { show } from "../../../../viewer.js";
import { makeKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, sphere, ears, stripes, eyes, noseMouth, whiskers, light, tube, faceZ } = makeKit(
    THREE,
    scene
  );
  scene.background = new THREE.Color(0xffb37e);
  light(0xfff0d0, 0xffa15b);
  const gold = mat(0xffb52b, 0.5),
    orange = mat(0xd96e1d, 0.62),
    pink = mat(0xf48da0),
    dark = mat(0x55321e),
    blue = mat(0x4c9dcc, 0.3, 0, 0x174c68);
  sphere(gold, [0, 2, 0], [2.05, 1.84, 0.62]);
  ears(gold, pink);
  stripes(orange);
  eyes(dark, 2.38, true, true);
  // Replace the right eye with a friendly wink while keeping a large catchlit left eye.
  tube(
    dark,
    [
      V(0.38, 2.38, faceZ(0.38, 2.38, 0.029)),
      V(0.62, 2.52, faceZ(0.62, 2.52, 0.029)),
      V(0.86, 2.38, faceZ(0.86, 2.38, 0.029))
    ],
    0.055
  );
  noseMouth(pink, dark);
  whiskers(dark);
  sphere(blue, [-1.13, 3.546, -0.629], [0.096, 0.096, 0.067]);
  return { eye: [0, 2.15, -8.9], target: [0, 2.16, 0], fov: 34.2 };
}

show(buildScene, { allowBelow: true });
