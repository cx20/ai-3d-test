import { show } from "../../../../viewer.js";
import { makeKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { V, tube, mat, sphere, ears, stripes, eyes, noseMouth, whiskers, light, torus } = makeKit(
    THREE,
    scene
  );
  scene.background = new THREE.Color(0xcab6e4);
  light(0xffe4c5, 0xc5a0ff);
  const gold = mat(0xffb52a, 0.42),
    orange = mat(0xd96b1c, 0.58),
    pink = mat(0xf58ca4),
    dark = mat(0x3f294b, 0.45),
    violet = mat(0x6d43a5, 0.28, 0.05, 0x21102f);
  sphere(gold, [0, 2, 0], [2.05, 1.84, 0.62]);
  ears(gold, pink);
  stripes(orange);
  eyes(dark, 2.38, true);
  noseMouth(pink, dark);
  whiskers(dark);
  // Front-facing glasses: TorusGeometry already lies in the XY plane, so no rotation is needed.
  torus(violet, [-0.62, 2.38, -0.78], 0.42, 0.1);
  torus(violet, [0.62, 2.38, -0.78], 0.42, 0.1);
  tube(violet, [V(-0.25, 2.37, -0.78), V(0, 2.426, -0.78), V(0.25, 2.37, -0.78)], 0.052);
  for (const s of [-1, 1])
    tube(
      violet,
      [V(s * 1.076, 2.45, -0.78), V(s * 1.88, 2.48, -0.394), V(s * 1.939, 2.38, 0.137)],
      0.057
    );
  return { eye: [0, 2.15, -8.9], target: [0, 2.16, 0], fov: 34.2 };
}

show(buildScene, { allowBelow: true });
