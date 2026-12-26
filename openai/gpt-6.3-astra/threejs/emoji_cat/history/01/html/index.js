import { show } from "../../../viewer.js";
import { emojiKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { sides, group, mat, studio, oval, line, shape, ear, nose, smile, bead, stripes, sculpt } =
    emojiKit(THREE, scene);
  studio("#88d6dc", "#d8f5d8");
  const cat = group(scene);
  const gold = mat("#ffbd29", 0.32),
    orange = mat("#ed7517", 0.37);
  const dark = mat("#42212a", 0.46),
    rose = mat("#fb7385", 0.35),
    milk = mat("#fff2c7", 0.46);
  const project = (x, y, z, r) => [r * x * 1.285 * (1 - 0.093 * y), r * y * 1.088, r * z * 0.982];
  sculpt(cat, gold, project);
  stripes(
    cat,
    orange,
    project,
    [
      [0, 0.219, 0.084, 0.791, 0],
      [-0.298, 0.196, 0.073, 0.683, 0.031],
      [0.298, 0.196, 0.073, 0.683, -0.031]
    ],
    [
      [0.11, 0.176, 0.543, 0.072, -0.127],
      [0.08, -0.025, 0.442, 0.064, -0.061]
    ]
  );
  for (const s of sides) {
    const e = group(cat, [s * 0.748, 0.789, -0.082], [0, s * 0.382, 0]);
    e.scale.x = s;
    shape(e, gold, [0, 0, 0], ear, 0.245, 0.118);
    const inner = shape(e, rose, [0.042, 0.028, 0.24], ear, 0.018, 0.039);
    inner.scale.set(0.738, 0.74, 1);
    bead(cat, [s * 0.514, 0.047, 0.902], [0.169, 0.201, 0.095], dark, s * 0.303);
    oval(cat, milk, [s * 0.212, -0.322, 0.903], [0.326, 0.235, 0.105], [0, s * 0.1, 0]);
    for (let n = 0; n < 3; n++) {
      const y = -0.228 - n * 0.119,
        x = 0.782 + 0.043 * n;
      line(
        cat,
        dark,
        [
          [s * x, y, 0.736 - 0.064 * n],
          [s * 1.19, y + 0.094 - 0.094 * n, 0.644 - 0.061 * n],
          [s * (1.556 - 0.041 * n), y + 0.124 - 0.204 * n, 0.556 - 0.063 * n]
        ],
        0.0195
      );
    }
  }
  line(
    cat,
    dark,
    [
      [0, -0.165, 1.029],
      [0, -0.304, 1.01]
    ],
    0.023
  );
  smile(cat, dark, [0, -0.289, 1.01], 0.302, 0.113, 0.025, 0.005);
  shape(cat, rose, [0, -0.16, 1.036], nose, 0.039, 0.027);
  oval(cat, "#ffcbcb", [-0.049, -0.124, 1.083], [0.028, 0.013, 0.006]);
  return { eye: [0, 0.281, 8.163], target: [0, 0.142, 0], fov: 25.65 };
}

show(buildScene);
