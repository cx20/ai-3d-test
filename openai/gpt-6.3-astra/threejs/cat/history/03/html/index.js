import { show } from "../../../viewer.js";
import { catKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { group, oval, line, tail, soft, studio, shadow, paw, head, pi, sides, cream, ink } = catKit(
    THREE,
    scene
  );
  studio("#a498df", "#ffdeeb");
  const fur = "#a9b9d0",
    slate = "#687499",
    milk = "#fffaf4";
  shadow(0, 0, 3, 2.28, 0.421);
  const pillow = group(scene);
  oval(pillow, "#7362aa", [0, 0.242, 0], [1.916, 0.295, 1.576]);
  oval(pillow, "#c1a1ed", [0, 0.29, 0], [1.926, 0.322, 1.581]);
  const welt = [];
  for (let i = 0; i <= 64; i++) {
    const t = (i * pi) / 32;
    welt.push([1.919 * Math.cos(t), 0.284, 1.577 * Math.sin(t)]);
  }
  line(pillow, "#fff1cb", welt, 0.026, false);
  for (let i = 0; i < 54; i++) {
    const t = (i * pi) / 27;
    oval(
      pillow,
      "#f7dcff",
      [1.832 * Math.cos(t), 0.39, 1.507 * Math.sin(t)],
      [0.013, 0.016, 0.044],
      [0, -t, 0]
    );
  }
  const cat = group(scene);
  oval(cat, fur, [0.278, 1.017, -0.493], [1.298, 0.723, 0.846], [0.04, -0.178, -0.104]);
  oval(cat, fur, [0.996, 0.935, 0.038], [0.688, 0.665, 0.772], [0.134, 0, 0.103]);
  line(
    cat,
    milk,
    [
      [-0.88, 0.702, 0.348],
      [-0.704, 0.65, 0.942],
      [-0.444, 0.665, 1.012]
    ],
    0.224
  );
  paw(cat, [-0.338, 0.657, 1.03], milk, [0, 0.624, 0], 1.15);
  paw(cat, [0.094, 0.716, 0.876], milk, [-0.233, -0.278, 0], 1.125);
  tail(
    cat,
    [
      [1.233, 0.961, -0.401],
      [1.526, 0.836, 0.018],
      [1.453, 0.71, 0.588],
      [1.057, 0.627, 1.033],
      [0.534, 0.616, 1.215],
      [0.156, 0.627, 1.198]
    ],
    0.196,
    [
      [0, fur],
      [0.24, slate],
      [0.342, fur],
      [0.435, slate],
      [0.552, fur],
      [0.648, slate],
      [0.76, fur],
      [0.841, milk]
    ]
  );
  head(cat, [-0.578, 1.295, 0.334], [-0.351, 0.252, -0.192, "YXZ"], {
    fur,
    bib: milk,
    whisker: "#635675",
    stripe: slate,
    sleep: true,
    scale: 0.949,
    pink: "#efa2b2"
  });
  function star(parent, pos, scale, rot) {
    const toy = group(parent, pos, rot);
    toy.scale.setScalar(scale);
    soft(
      toy,
      "#ffbf3e",
      [0, 0, 0],
      (s) => {
        for (let i = 0; i < 10; i++) {
          const a = (i * pi) / 5,
            r = i % 2 ? 0.188 : 0.339;
          s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
        }
        s.closePath();
      },
      0.076,
      0.079
    );
    return toy;
  }
  const plush = star(cat, [0.568, 1.035, 0.852], 1.095, [-0.583, 0.091, -0.265]);
  for (const s of sides) {
    oval(plush, ink, [s * 0.086, 0.006, 0.121], [0.022, 0.033, 0.013]);
    oval(plush, "#fa8470", [s * 0.144, -0.044, 0.118], [0.034, 0.018, 0.009]);
  }
  line(
    plush,
    ink,
    [
      [-0.032, -0.043, 0.121],
      [0, -0.062, 0.121],
      [0.032, -0.043, 0.121]
    ],
    0.009
  );
  paw(cat, [0.954, 1.204, 0.673], milk, [-0.663, -0.836, -0.276], 0.936);
  star(scene, [0.673, 2.2, -0.691], 0.473, [-0.413, 0.082, 0.264]);
  star(scene, [1.313, 1.885, -0.558], 0.238, [-0.465, 0.022, -0.211]);
  return { eye: [0.134, 6.046, 7.328], target: [0, 1.063, 0], fov: 26.4 };
}

show(buildScene);
