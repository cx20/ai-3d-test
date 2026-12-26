import { show } from "../../../viewer.js";
import { catKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { group, oval, line, tail, studio, shadow, paw, head, pi, sides, cream } = catKit(THREE, scene);
  studio("#ffb9a2", "#fff0bd");
  const coal = "#343247",
    ivory = "#fff9ee",
    wool = "#e63963";
  shadow(-0.455, -0.08, 2.22, 1.29, 0.35);
  shadow(0.04, 0.68, 1.59, 0.97, 0.27);
  const cat = group(scene);
  tail(
    cat,
    [
      [-0.804, 1.073, -0.607],
      [-1.203, 1.372, -0.595],
      [-1.484, 1.995, -0.542],
      [-1.407, 2.469, -0.413],
      [-1.1, 2.617, -0.368],
      [-0.941, 2.472, -0.36]
    ],
    0.162,
    [
      [0, coal],
      [0.785, ivory]
    ]
  );
  oval(cat, coal, [-0.513, 0.897, -0.322], [0.667, 1.025, 0.676], [0, -0.64, 0.95, "YXZ"]);
  for (const s of sides) {
    const x = -0.874 + 0.327 * s,
      z = -0.566 - 0.327 * s;
    oval(cat, coal, [x, 0.797, z], [0.37, 0.563, 0.34], [0.29, 0, -0.19]);
    line(
      cat,
      coal,
      [
        [x, 0.731, z],
        [x - 0.109, 0.464, z - 0.054],
        [x - 0.024, 0.234, z + 0.054]
      ],
      0.179
    );
    paw(cat, [x + 0.041, 0.161, z + 0.135], ivory, [0, 0.56, 0], 1.06);
    shadow(x + 0.041, z + 0.135, 0.61, 0.455, 0.328);
    const toe = [s * 0.466 + 0.066, 0.17, s < 0 ? 1.032 : 1.263];
    line(
      cat,
      coal,
      [
        [s * 0.318 - 0.133, 0.665, 0.149],
        [s * 0.491 - 0.069, 0.358, 0.598],
        [toe[0], 0.207, toe[2] - 0.122]
      ],
      0.19
    );
    paw(cat, toe, ivory, [0, s * 0.352, 0], 1.119);
    shadow(toe[0], toe[2], 0.535, 0.49, 0.37);
  }
  head(cat, [0.186, 1.273, 0.51], [0.067, 0.229, -0.181, "YXZ"], {
    fur: coal,
    bib: ivory,
    iris: "#ffbd4d",
    whisker: "#906265",
    eyeScale: 1.086,
    look: [0.016, -0.025],
    blush: "#f79490",
    nose: "#ec7880"
  });
  const ball = group(scene, [1.105, 0.423, 1.306], [0, 0, -0.31]);
  shadow(1.105, 1.306, 0.819, 0.613, 0.416);
  oval(ball, wool, [0, 0, 0], [0.409, 0.409, 0.409]);
  for (let i = 0; i < 5; i++) {
    const bundle = group(ball, [0, 0, 0], [0.623 * i, 0.894 * i, i * 1.263]);
    for (let j = -3; j <= 3; j++) {
      const y = j * 0.049,
        r = Math.sqrt((0.41 + i * 0.0045) ** 2 - y * y),
        pts = [];
      for (let n = 0; n <= 24; n++) {
        const t = (n * pi) / 12;
        pts.push([r * Math.cos(t), y, r * Math.sin(t)]);
      }
      line(bundle, j % 3 ? wool : "#fd5a75", pts, 0.026, false);
    }
  }
  line(
    scene,
    wool,
    [
      [1.067, 0.275, 1.446],
      [0.97, 0.038, 1.512],
      [0.482, 0.032, 1.76],
      [-0.22, 0.032, 1.639],
      [-0.768, 0.032, 1.786],
      [-1.02, 0.032, 1.613],
      [-0.8, 0.032, 1.46],
      [-0.806, 0.037, 1.742],
      [-1.31, 0.033, 1.977]
    ],
    0.029
  );
  return { eye: [-0.87, 4.133, 8.65], target: [-0.02, 1.053, 0.311], fov: 25.4 };
}

show(buildScene);
