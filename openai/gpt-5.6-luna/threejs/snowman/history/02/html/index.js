import { show } from "../../../../viewer.js";
import { makeKit } from "../../../snowman-kit.js";

function buildScene(THREE, scene) {
  const {
    V,
    mat,
    sphere,
    cyl,
    cone,
    tube,
    torus,
    light,
    floor,
    shadow,
    eye,
    smile,
    fork,
    buttons,
    cheeks
  } = makeKit(THREE, scene);
  scene.background = new THREE.Color(0xffb37a);
  light(0xfff0cc, 0xff9b68);
  floor(0xf1c58b);
  const snow = mat(0xfffaf0, 0.86),
    brown = mat(0x6b3d28, 0.85),
    teal = mat(0x2c8f95, 0.45),
    cream = mat(0xffd28a),
    coal = mat(0x312725),
    orange = mat(0xf07b38),
    pink = mat(0xe86f86);
  shadow();
  sphere(snow, [0, 1.19, 0], [1.38, 1.39, 1.05]);
  sphere(snow, [0, 3.25, 0], [1.02, 0.95, 0.82]);
  torus(teal, [0, 3.4, 0.07], 1.034, 0.094, [0, 0, 0]);
  sphere(teal, [-0.98, 3.4, 0], [0.32, 0.36, 0.24]);
  sphere(teal, [0.98, 3.4, 0], [0.32, 0.36, 0.24]);
  torus(teal, [0, 2.46, 0], 0.787, 0.209);
  tube(teal, [V(0.53, 2.45, -0.68), V(0.76, 2, -0.72), V(0.78, 1.54, -0.875)], 0.155);
  eye([-0.35, 3.42, -0.76], 0x3d5a55);
  eye([0.35, 3.42, -0.76], 0x3d5a55);
  cone(orange, [0.085, 3.17, -1.05], 0.144, 0.62, [-Math.PI / 2, 0, -0.295]);
  cheeks();
  smile(coal, 2.96);
  buttons(coal);
  tube(brown, [V(-1.06, 1.72, 0), V(-1.56, 1.46, -0.47), V(-1.85, 1.25, -0.67)], 0.1);
  tube(brown, [V(1.1, 1.68, 0), V(1.78, 2.04, 0), V(2.05, 2.58, 0)], 0.1);
  fork(brown, [1.91, 2.3, 0], [2.22, 2.35, 0]);
  for (const s of [-1, 1]) {
    sphere(cream, [s * 1.08, 3.4, -0.134], [0.177, 0.23, 0.136]);
  }
  const cup = mat(0xe74f65, 0.34);
  cyl(cup, [-1.79, 1.49, -0.88], 0.335, 0.54, 0.29, 0.36);
  torus(cream, [-1.79, 1.76, -0.88], 0.345, 0.037);
  cyl(brown, [-1.79, 1.758, -0.88], 0.319, 0.014);
  torus(cup, [-2.13, 1.5, -0.88], 0.165, 0.05, [0, 0, 0]);
  for (const s of [-1, 1]) {
    const x = -1.79 + s * 0.087;
    const heart = sphere(cream, [x, 1.486, -1.19], [0.079, 0.144, 0.033]);
    heart.rotation.z = -s * 0.58;
    tube(mat(0xfff6e9), [V(x, 1.88, -0.9), V(x + 0.055, 2.07, -0.92), V(x, 2.25, -0.89)], 0.019);
  }
  return { eye: [-0.8, 3.65, -10.45], target: [0, 2.18, 0], fov: 29 };
}

show(buildScene);
