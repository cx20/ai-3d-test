import { show } from "../../../../viewer.js";
import { makeKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { mat, sphere, ears, stripes, eyes, noseMouth, whiskers, light, torus } = makeKit(THREE, scene);
  scene.background = new THREE.Color(0x57659b);
  light(0xb9d4ff, 0x6f8cff);
  const gold = mat(0xe9a51f, 0.6),
    orange = mat(0xc66d1d, 0.72),
    pink = mat(0xf18ca1),
    dark = mat(0x44301e),
    moon = mat(0xf3d36d, 0.35, 0, 0x7b4d0b);
  sphere(gold, [0, 2, 0], [2.05, 1.84, 0.62]);
  ears(gold, pink);
  stripes(orange);
  eyes(dark, 2.38, false);
  noseMouth(pink, dark, 1.98, 1.76);
  whiskers(dark);
  torus(moon, [0, 4.01, -0.06], 0.2, 0.04);
  sphere(moon, [0.273, 4.178, -0.088], [0.1, 0.1, 0.1]);
  return { eye: [0, 2.15, -8.9], target: [0, 2.16, 0], fov: 34.2 };
}

show(buildScene, { allowBelow: true });
