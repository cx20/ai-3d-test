import { show } from "../../../../viewer.js";
import { makeKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { mat, sphere, ears, stripes, eyes, noseMouth, whiskers, light } = makeKit(THREE, scene);
  scene.background = new THREE.Color(0x83cbe3);
  light(0xffe3bd, 0x9bcfff);
  const gold = mat(0xffb52a, 0.48),
    orange = mat(0xe87520, 0.58),
    pink = mat(0xf38ba0),
    dark = mat(0x4a2a22);
  sphere(gold, [0, 2, 0], [2.05, 1.84, 0.62]);
  ears(gold, pink);
  stripes(orange);
  eyes(dark, 2.38, true);
  noseMouth(pink, dark);
  whiskers(dark);
  return { eye: [0, 2.15, -8.9], target: [0, 2.16, 0], fov: 34.2 };
}

show(buildScene, { allowBelow: true });
