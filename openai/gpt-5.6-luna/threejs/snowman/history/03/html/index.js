import { show } from "../../../../viewer.js";
import { makeKit } from "../../../snowman-kit.js";

function buildScene(THREE, scene) {
  const { V, mat, sphere, cyl, cone, tube, torus, light, floor, shadow, eye, smile, buttons, cheeks } =
    makeKit(THREE, scene);
  scene.background = new THREE.Color(0x24163d);
  light(0xb6a7ff, 0x7e5cff);
  floor(0x493b72);
  const snow = mat(0xf6f7ff, 0.8),
    violet = mat(0x6640a0, 0.5),
    cyan = mat(0x59d8e6, 0.35, 0, 0x11475a),
    gold = mat(0xf5c451, 0.38),
    coal = mat(0x1d1a30),
    orange = mat(0xff7c3b);
  shadow();
  sphere(snow, [0, 1.19, 0], [1.38, 1.39, 1.05]);
  sphere(snow, [0, 3.25, 0], [1.02, 0.95, 0.82]);
  cyl(violet, [0, 4.45, 0], 0.78, 0.85);
  cyl(violet, [0, 4.0, 0], 1.04, 0.16);
  cyl(gold, [0, 4.9, 0], 0.08, 1.0);
  sphere(cyan, [0, 5.42, 0], [0.18, 0.18, 0.18]);
  torus(cyan, [0, 2.47, 0], 0.788, 0.18);
  eye([-0.35, 3.42, -0.76], 0x403061);
  eye([0.35, 3.42, -0.76], 0x403061);
  cone(orange, [0.085, 3.17, -1.05], 0.144, 0.62, [-Math.PI / 2, 0, -0.295]);
  cheeks();
  smile(coal, 2.96);
  buttons(coal);
  tube(violet, [V(-1.05, 1.7, 0), V(-2.0, 2.35, 0), V(-2.55, 2.15, 0)], 0.11);
  tube(violet, [V(1.05, 1.7, 0), V(2.0, 2.35, 0), V(2.5, 2.8, 0)], 0.11);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.25;
    sphere(gold, [Math.cos(a) * 2.8, 2.6 + (i % 2) * 1.3, 1.0], [0.1, 0.1, 0.1]);
  }
  torus(cyan, [0, 4.38, 0], 0.79, 0.055);
  for (const s of [-1, 1]) {
    const hand = s < 0 ? [-2.55, 2.15, 0] : [2.5, 2.8, 0];
    sphere(cyan, hand, [0.196, 0.202, 0.19]);
    sphere(gold, [s * 1.91, 2.31, 0], [0.178, 0.178, 0.178]);
  }
  torus(gold, [0, 5.42, 0], 0.258, 0.024, [0.64, 0.15, 0.33]);
  return { eye: [1.35, 4, -10.45], target: [0, 2.79, 0], fov: 34.8 };
}

show(buildScene);
