import { show } from "../../../viewer.js";
import { emojiKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { sides, group, mat, studio, oval, line, shape, nose, smile, stripes, sculpt } = emojiKit(
    THREE,
    scene
  );
  studio("#f6b97d", "#fff1d7", 1.88, 1.96);
  const cat = group(scene);
  const lemon = mat("#ffca3d", 0.935),
    cinnamon = mat("#e97a1d", 0.896);
  const milk = mat("#fff3d2", 0.853),
    peach = mat("#ff9179", 0.819),
    rose = mat("#fa7280", 0.6);
  const ink = mat("#522b31", 0.753),
    gloss = mat("#321e2a", 0.339);
  const white = new THREE.MeshBasicMaterial({ color: "#fffef4" });
  // Flatten the chin and ease the silhouette outward at cheek height.
  const project = (x, y, z, r) => [
    1.302 * r * x * (1 - 0.153 * y + 0.049 * Math.exp(-((y + 0.284) ** 2) / 0.067)),
    1.077 * r * y * (1 + 0.165 * (1 - y * y)),
    0.995 * r * z * (1 - 0.118 * y)
  ];
  sculpt(cat, lemon, project);
  stripes(
    cat,
    cinnamon,
    project,
    [
      [0, 0.146, 0.109, 0.879, 0],
      [-0.292, 0.109, 0.091, 0.784, 0.056],
      [0.292, 0.109, 0.091, 0.784, -0.056]
    ],
    [
      [0.153, 0.161, 0.523, 0.078, -0.112],
      [0.107, -0.056, 0.416, 0.066, -0.072]
    ]
  );
  for (const s of sides) {
    const ear = group(cat, [s * 0.813, 0.748, -0.044], [0, s * 0.387, 0]);
    ear.scale.x = s;
    const lobe = (x, y, z) => [
      0.464 * x * (1 - 0.418 * y) + 0.179 * y,
      0.663 * y,
      0.354 * z * (1 - 0.291 * y)
    ];
    sculpt(ear, lemon, lobe);
    const inside = sculpt(ear, peach, lobe);
    inside.scale.set(0.66, 0.714, 0.544);
    inside.position.set(0.051, 0.082, 0.19);
    for (let j = 0; j < 2; j++) {
      oval(
        ear,
        milk,
        [0.013 + j * 0.146, 0.022, 0.376],
        [0.061, 0.143 - j * 0.022, 0.059],
        [0, 0, -0.268 - 0.361 * j]
      );
    }
    const eye = group(cat, [s * 0.552, -0.117, 0.925], [0.009, s * 0.311, 0]);
    oval(eye, ink, [0, 0, 0], [0.235, 0.259, 0.112]);
    oval(eye, "#ac5735", [0, -0.028, 0.026], [0.209, 0.218, 0.113]);
    oval(eye, gloss, [0, 0.025, 0.048], [0.203, 0.214, 0.122]);
    oval(eye, white, [-0.067, 0.091, 0.16], [0.064, 0.062, 0.026]);
    oval(eye, white, [0.083, -0.033, 0.16], [0.028, 0.026, 0.019]);
    oval(eye, "#ffcc77", [-0.035, -0.181, 0.107], [0.057, 0.019, 0.013], [0, 0, -0.167]);
    oval(cat, peach, [s * 0.807, -0.411, 0.801], [0.178, 0.088, 0.038], [0.251, 0.461 * s, -0.092 * s]);
    oval(cat, milk, [s * 0.17, -0.346, 0.962], [0.263, 0.184, 0.101], [0.138, 0.126 * s, 0]);
    for (let i = 0; i < 3; i++) {
      const y = -0.295 - 0.118 * i;
      line(
        cat,
        ink,
        [
          [s * 1.014, y, 0.623 - i * 0.05],
          [s * 1.326, y + 0.084 - i * 0.072, 0.567 - i * 0.048],
          [s * (1.624 - 0.033 * i), y + 0.089 - 0.151 * i, 0.504 - i * 0.045]
        ],
        0.019
      );
    }
  }
  smile(cat, ink, [0, -0.315, 1.064], 0.241, 0.097, 0.022, 0.006);
  line(
    cat,
    ink,
    [
      [0, -0.244, 1.064],
      [0, -0.324, 1.064]
    ],
    0.021
  );
  const button = shape(cat, rose, [0, -0.219, 1.066], nose, 0.055, 0.034);
  button.scale.set(0.79, 0.814, 0.866);
  oval(cat, "#ffd5c8", [-0.036, -0.201, 1.122], [0.019, 0.012, 0.006]);
  return { eye: [0, 0.266, 8.62], target: [0, 0.123, 0], fov: 25.37 };
}

show(buildScene);
