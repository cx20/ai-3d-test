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
  scene.background = new THREE.Color(0x162d59);
  light(0xc6ddff, 0x6c9cff);
  floor(0x365b91);
  const snow = mat(0xf5fbff, 0.82),
    navy = mat(0x12244d, 0.58),
    red = mat(0xc9474c, 0.6),
    gold = mat(0xf5bd50, 0.38),
    coal = mat(0x202b38),
    orange = mat(0xf27d3d);
  shadow();
  sphere(snow, [0, 1.19, 0], [1.38, 1.39, 1.05]);
  sphere(snow, [0, 3.25, 0], [1.02, 0.95, 0.82]);
  cyl(navy, [0, 4.55, 0], 0.72, 0.8);
  cyl(navy, [0, 4.12, 0], 1.02, 0.14);
  torus(gold, [0, 4.43, 0], 0.74, 0.09);
  torus(red, [0, 2.46, 0], 0.787, 0.209);
  tube(red, [V(0.68, 2.42, -0.2), V(1.05, 1.9, -0.78), V(0.92, 1.18, -0.88)], 0.17);
  eye([-0.35, 3.42, -0.76], 0x182235);
  eye([0.35, 3.42, -0.76], 0x182235);
  cone(orange, [0.085, 3.17, -1.05], 0.144, 0.62, [-Math.PI / 2, 0, -0.295]);
  cheeks();
  smile(coal, 2.96);
  buttons(coal);
  tube(coal, [V(-1.05, 1.65, 0), V(-1.85, 2.05, 0), V(-2.25, 2.7, 0)], 0.11);
  tube(coal, [V(1.05, 1.65, 0), V(1.85, 2.05, 0), V(2.25, 2.65, 0)], 0.11);
  for (const side of [-1, 1]) {
    fork(coal, [side * 2.07, 2.35, 0], [side * 2.42, 2.48, 0]);
    fork(coal, [side * 2.16, 2.5, 0], [side * 1.99, 2.78, 0]);
  }
  const holly = mat(0x1d8761);
  for (const side of [-1, 1]) {
    const leaf = sphere(holly, [0.46 + 0.15 * side, 4.52, -0.58], [0.123, 0.255, 0.075]);
    leaf.rotation.z = -side * 0.72;
  }
  for (const x of [0.34, 0.5, 0.42])
    sphere(red, [x, x === 0.42 ? 4.48 : 4.35, -0.69], [0.098, 0.098, 0.098]);
  return { eye: [0.9, 3.65, -10.45], target: [0, 2.53, 0], fov: 31.2 };
}

show(buildScene);
