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
    box,
    light,
    floor,
    shadow,
    eye,
    smile,
    fork,
    buttons,
    cheeks
  } = makeKit(THREE, scene);
  scene.background = new THREE.Color(0x172f50);
  light(0xffe6c2, 0x8cb9ff);
  floor(0x365b85);
  const snow = mat(0xf8fbff, 0.82),
    navy = mat(0x202c68, 0.5),
    pink = mat(0xed6e99, 0.5),
    gold = mat(0xf5bf4e, 0.35),
    coal = mat(0x22293c),
    orange = mat(0xf57b38),
    gift = mat(0xd95a5d, 0.65);
  shadow();
  sphere(snow, [0, 1.19, 0], [1.38, 1.39, 1.05]);
  sphere(snow, [0, 3.25, 0], [1.02, 0.95, 0.82]);
  cyl(navy, [0, 4.48, 0], 0.76, 0.8);
  cyl(navy, [0, 4.03, 0], 1.04, 0.14);
  torus(pink, [0, 4.43, 0], 0.76, 0.08);
  torus(pink, [0, 2.46, 0], 0.787, 0.209);
  tube(pink, [V(-0.53, 2.45, -0.68), V(-0.76, 2, -0.72), V(-0.78, 1.54, -0.875)], 0.155);
  eye([-0.35, 3.42, -0.76], 0x35244e);
  eye([0.35, 3.42, -0.76], 0x35244e);
  cone(orange, [0.085, 3.17, -1.05], 0.144, 0.62, [-Math.PI / 2, 0, -0.295]);
  cheeks();
  smile(coal, 2.96);
  buttons(coal);
  tube(coal, [V(-1.05, 1.65, 0), V(-1.9, 2.35, 0), V(-2.35, 2.7, 0)], 0.11);
  tube(coal, [V(1.05, 1.65, 0), V(1.9, 2.25, 0), V(2.3, 2.05, 0)], 0.11);
  fork(coal, [-2.04, 2.54, 0], [-2.17, 2.94, 0]);
  fork(coal, [2.01, 2.19, 0], [2.23, 2.46, 0]);
  const x = -1.78,
    z = -0.62;
  box(gift, [x, 0.431, z], [0.97, 0.86, 0.85]);
  box(gift, [x, 0.824, z], [1.04, 0.19, 0.895]);
  box(gold, [x, 0.47, z], [0.157, 0.94, 0.92]);
  box(gold, [x, 0.47, z], [1.055, 0.94, 0.135]);
  for (const s of [-1, 1]) {
    const ribbon = torus(gold, [x + s * 0.163, 1.03, z], 0.164, 0.039, [0, 0, s * 0.45]);
    ribbon.scale.set(1.22, 0.62, 1);
  }
  sphere(gold, [x, 1, z], [0.096, 0.096, 0.096]);
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    sphere(gold, [0.765 * Math.sin(t), 4.245, 0.765 * Math.cos(t)], [0.052, 0.052, 0.052]);
  }
  return { eye: [1, 3.65, -10.45], target: [0, 2.48, 0], fov: 31.6 };
}

show(buildScene);
