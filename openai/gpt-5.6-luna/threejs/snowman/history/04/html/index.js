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
  scene.background = new THREE.Color(0x8eb59b);
  light(0xffe7b8, 0x8de3b7);
  floor(0xb8d7bc);
  const snow = mat(0xfafff5, 0.84),
    green = mat(0x275b49, 0.8),
    red = mat(0xb94242, 0.58),
    gold = mat(0xf2c14d, 0.35),
    brown = mat(0x694127),
    orange = mat(0xf27b38),
    coal = mat(0x1d2c26);
  shadow();
  sphere(snow, [0, 1.19, 0], [1.38, 1.39, 1.05]);
  sphere(snow, [0, 3.25, 0], [1.02, 0.95, 0.82]);
  cone(green, [0, 4.48, 0], 0.82, 1.15);
  cyl(green, [0, 3.95, 0], 0.96, 0.14);
  torus(red, [0, 2.46, 0], 0.787, 0.209);
  tube(red, [V(0.53, 2.45, -0.68), V(0.76, 2, -0.72), V(0.78, 1.54, -0.875)], 0.155);
  eye([-0.35, 3.42, -0.76], 0x1d3d30);
  eye([0.35, 3.42, -0.76], 0x1d3d30);
  cone(orange, [0.085, 3.17, -1.05], 0.144, 0.62, [-Math.PI / 2, 0, -0.295]);
  cheeks();
  smile(coal, 2.96);
  buttons(coal);
  tube(brown, [V(-1.05, 1.7, 0), V(-1.8, 2.25, 0), V(-2.4, 2.0, 0)], 0.11);
  tube(brown, [V(1.05, 1.7, 0), V(1.75, 2.15, 0), V(2.15, 2.8, 0)], 0.11);
  cyl(mat(0xffdf78, 0.45, 0, 0xff9426), [2.2, 2.44, -0.15], 0.222, 0.43);
  torus(brown, [2.2, 2.83, -0.15], 0.177, 0.033, [0, 0, 0]);
  sphere(snow, [0, 5.066, 0], [0.167, 0.167, 0.167]);
  torus(gold, [0, 4.097, 0], 0.698, 0.055);
  fork(brown, [-2.12, 2.17, 0], [-2.35, 2.51, 0]);
  for (const y of [2.21, 2.675]) cyl(brown, [2.2, y, -0.15], 0.279, 0.065);
  for (const side of [-1, 1]) cyl(brown, [2.2 + 0.186 * side, 2.44, -0.27], 0.026, 0.459);
  const fire = new THREE.PointLight(0xffac32, 1.5, 2.8);
  fire.position.set(1.93, 2.45, -0.48);
  scene.add(fire);
  for (const x of [-3.4, 3.52, -2.52]) {
    const size = x === -2.52 ? 0.74 : 1,
      z = x === -2.52 ? 4.1 : 2.85;
    cyl(brown, [x, 0.45, z], 0.16, 1);
    for (let i = 0; i < 3; i++) {
      const y = (1.25 + 0.72 * i) * size,
        r = (1.06 - 0.205 * i) * size;
      cone(green, [x, y, z], r, 1.65 * size);
      cone(snow, [x, y + 0.206 * size, z], r * 0.814, 1.41 * size);
    }
  }
  return { eye: [-1.2, 3.65, -10.45], target: [0, 2.56, 0], fov: 32.4 };
}

show(buildScene);
