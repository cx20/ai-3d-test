import { show } from "../../../../viewer.js";
import { makeKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { mat, sphere, ears, stripes, eyes, noseMouth, whiskers, light } = makeKit(THREE, scene);
  scene.background = new THREE.Color(0x86c999);
  light(0xfff0d2, 0x8bffbd);
  const gold = mat(0xffb62a, 0.48),
    orange = mat(0xe87a1f, 0.58),
    pink = mat(0xf48da0),
    dark = mat(0x51301f),
    mouth = mat(0xa72b42, 0.5);
  sphere(gold, [0, 2, 0], [2.05, 1.84, 0.62]);
  ears(gold, pink);
  stripes(orange);
  eyes(dark, 2.38, true);
  noseMouth(pink, dark);
  whiskers(dark);
  // Wide surprised mouth, seated tightly on the lower muzzle.
  sphere(mouth, [0, 1.507, -0.618], [0.317, 0.32, 0.085]);
  sphere(pink, [0, 1.345, -0.695], [0.201, 0.107, 0.027]);
  return { eye: [0, 2.15, -8.9], target: [0, 2.16, 0], fov: 34.2 };
}

show(buildScene, { allowBelow: true });
