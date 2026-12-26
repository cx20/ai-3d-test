import { show } from "../../../viewer.js";
import { emojiKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { sides, group, mat, studio, oval, line, shape, nose, smile } = emojiKit(THREE, scene);
  studio("#f5adc1", "#ffe7bd", 1.995, 1.758);
  const biscuit = group(scene);
  const rim = mat("#58262b", 0.365),
    gold = mat("#ffcb24", 0.418),
    ginger = mat("#ee7518", 0.482);
  const pink = mat("#f86a77", 0.377),
    milk = mat("#fff3cd", 0.488);
  function silhouette(p) {
    p.moveTo(0, 0.936);
    p.bezierCurveTo(0.21, 0.936, 0.355, 0.908, 0.543, 0.856);
    p.lineTo(1.035, 1.192);
    p.bezierCurveTo(1.149, 1.264, 1.197, 1.128, 1.176, 0.907);
    p.lineTo(1.128, 0.383);
    p.bezierCurveTo(1.739, -0.591, 0.809, -1.063, 0, -1.063);
    p.bezierCurveTo(-0.809, -1.063, -1.739, -0.591, -1.128, 0.383);
    p.lineTo(-1.176, 0.907);
    p.bezierCurveTo(-1.197, 1.128, -1.149, 1.264, -1.035, 1.192);
    p.lineTo(-0.543, 0.856);
    p.bezierCurveTo(-0.355, 0.908, -0.21, 0.936, 0, 0.936);
  }
  shape(biscuit, rim, [0, 0, -0.091], silhouette, 0.221, 0.119);
  shape(biscuit, gold, [0, 0, 0.054], silhouette, 0.179, 0.044);
  for (const s of sides) {
    const ear = group(biscuit, [0.918 * s, 0.808, 0.198]);
    ear.scale.x = s;
    function inside(p) {
      p.moveTo(-0.153, -0.016);
      p.lineTo(0.097, 0.162);
      p.quadraticCurveTo(0.153, 0.187, 0.139, 0.078);
      p.lineTo(0.115, -0.189);
      p.quadraticCurveTo(0.047, -0.089, -0.153, -0.016);
    }
    shape(ear, rim, [0, 0, 0], inside, 0.009, 0.057);
    shape(ear, pink, [0, 0, 0.048], inside, 0.021, 0.019);
    oval(biscuit, rim, [s * 0.521, 0.025, 0.208], [0.147, 0.211, 0.065]);
    oval(biscuit, "#fff9e3", [s * 0.521 - 0.033, 0.098, 0.268], [0.039, 0.047, 0.013]);
    oval(biscuit, "#ff9270", [s * 0.721, -0.257, 0.194], [0.145, 0.072, 0.029]);
    oval(biscuit, milk, [s * 0.191, -0.382, 0.188], [0.336, 0.241, 0.051]);
    for (let j = 0; j < 2; j++) {
      const x = s * (1.12 - 0.05 * j),
        y = 0.176 - 0.161 * j;
      oval(biscuit, ginger, [x, y, 0.192], [0.166, 0.053, 0.03], [0, 0, s * (0.22 - j * 0.137)]);
    }
    for (let j = 0; j < 3; j++) {
      const y = -0.267 - j * 0.15;
      line(
        biscuit,
        rim,
        [
          [s * 0.961, y, 0.2],
          [s * 1.286, y + 0.071 - 0.109 * j, 0.204],
          [s * (1.637 - 0.046 * j), y + 0.091 - 0.212 * j, 0.2]
        ],
        0.033
      );
    }
  }
  for (let j = -1; j <= 1; j++) {
    line(
      biscuit,
      ginger,
      [
        [j * 0.319, 0.854 - 0.047 * j * j, 0.18],
        [j * 0.287, 0.634 - 0.013 * j * j, 0.187],
        [j * 0.261, 0.471 + 0.083 * j * j, 0.187]
      ],
      0.074
    );
  }
  line(
    biscuit,
    rim,
    [
      [0, -0.192, 0.259],
      [0, -0.337, 0.259]
    ],
    0.034
  );
  smile(biscuit, rim, [0, -0.32, 0.26], 0.324, 0.139, 0.032, 0.015);
  shape(biscuit, rim, [0, -0.201, 0.277], nose, 0.018, 0.055);
  shape(biscuit, pink, [0, -0.201, 0.335], nose, 0.011, 0.011);
  return { eye: [0, 0.229, 8.85], target: [0, 0.081, 0], fov: 23.94 };
}

show(buildScene);
