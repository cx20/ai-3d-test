import { show } from "../../../viewer.js";
import { catKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { group, mat, mesh, oval, line, soft, studio, shadow, paw, head, pi, sides, cream } = catKit(
    THREE,
    scene
  );
  studio("#8bb7ec", "#f8e4ff");
  const rose = "#d84062",
    vanilla = "#ffe2bc",
    chocolate = "#704544";
  const glaze = mat("#fa6080", { roughness: 0.283 }),
    ivory = mat(cream, { roughness: 0.327 });
  const gold = mat("#ffb83a", { roughness: 0.305, metalness: 0.213 });
  shadow(0.066, 0, 2.752, 1.858, 0.442);
  const tea = group(scene);
  // A closed radial section gives the cup a rounded lip and a hollow interior.
  function lathe(color, points) {
    const shape = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
    mesh(tea, new THREE.LatheGeometry(shape.getPoints(128), 112), color);
  }
  function trim(color, r, y, width) {
    mesh(tea, new THREE.TorusGeometry(r, width, 12, 128), color, [0, y, 0], [pi / 2, 0, 0]);
  }
  lathe(ivory, [
    [0, 0.038],
    [0.82, 0.038],
    [1.241, 0.076],
    [1.637, 0.196],
    [1.654, 0.253],
    [1.611, 0.269],
    [1.228, 0.177],
    [0.93, 0.131],
    [0, 0.131]
  ]);
  trim(gold, 1.633, 0.251, 0.019);
  trim(rose, 1.474, 0.239, 0.012);
  trim(rose, 0.716, 0.192, 0.067);
  line(
    tea,
    glaze,
    [
      [0.956, 1.204, 0],
      [1.329, 1.312, 0],
      [1.647, 1.218, 0],
      [1.672, 0.917, 0],
      [1.422, 0.673, 0],
      [0.839, 0.541, 0]
    ],
    0.105
  );
  lathe(glaze, [
    [0, 0.204],
    [0.59, 0.204],
    [0.791, 0.281],
    [0.966, 0.493],
    [1.087, 0.862],
    [1.106, 1.298],
    [1.086, 1.38],
    [1.017, 1.371],
    [0.993, 1.298],
    [0.97, 0.909],
    [0.85, 0.55],
    [0.681, 0.376],
    [0, 0.376]
  ]);
  trim(gold, 1.09, 1.365, 0.023);
  trim(ivory, 1.106, 1.244, 0.023);
  trim(ivory, 0.974, 0.509, 0.014);
  for (let i = 0; i < 14; i++) {
    const a = (pi * i) / 7;
    const mark = group(tea, [1.091 * Math.sin(a), 0.905, 1.091 * Math.cos(a)], [0.171, a, 0, "YXZ"]);
    soft(
      mark,
      ivory,
      [0, 0, 0],
      (s) => {
        s.moveTo(0, 0.061);
        s.bezierCurveTo(-0.088, 0.205, -0.237, 0.054, 0, -0.105);
        s.bezierCurveTo(0.237, 0.054, 0.088, 0.205, 0, 0.061);
      },
      0.012,
      0.011
    );
    for (const sign of sides)
      oval(mark, gold, [sign * 0.122, sign * 0.183, -0.014], [0.024, 0.024, 0.019]);
  }
  oval(tea, "#dfa177", [0, 1.249, 0], [1.018, 0.108, 1.018]);
  oval(tea, vanilla, [0, 1.395, -0.109], [0.717, 0.631, 0.791]);
  for (const s of sides) {
    line(
      tea,
      vanilla,
      [
        [s * 0.432, 1.517, 0.377],
        [s * 0.521, 1.525, 0.691],
        [s * 0.448, 1.467, 0.896]
      ],
      0.189
    );
    paw(tea, [s * 0.456, 1.455, 1.004], chocolate, [0.37, s * 0.134, 0], 1.013);
  }
  const h = head(tea, [0, 2.153, 0.064], [-0.153, 0.071, -0.122, "YXZ"], {
    fur: vanilla,
    ears: [chocolate, chocolate],
    iris: "#42c9ff",
    muzzle: "#ffebd9",
    eyeScale: 1.062,
    scale: 0.943,
    look: [-0.012, 0.019],
    nose: "#ba6e78",
    paint: (c) => {
      const mask = c.createRadialGradient(0, -0.141, 0.59, 0, -0.141, 1.193);
      mask.addColorStop(0, chocolate);
      mask.addColorStop(0.541, "#ac7160");
      mask.addColorStop(1, vanilla);
      c.fillStyle = mask;
      c.fillRect(-pi, -pi / 2, 2 * pi, pi);
    }
  });
  // A swirl of cream and a cherry sit between the kitten's ears.
  const topping = group(h, [-0.042, 0.829, 0.093], [0.085, 0, 0.113]);
  for (let i = 0; i < 9; i++) {
    const t = (i * 2 * pi) / 9;
    oval(
      topping,
      cream,
      [0.187 * Math.sin(t), 0.043, 0.158 * Math.cos(t)],
      [0.114, 0.148, 0.131],
      [0.216, t, 0.35]
    );
  }
  oval(topping, cream, [0, 0.125, 0], [0.213, 0.134, 0.206]);
  oval(topping, mat("#dd1644", { roughness: 0.215 }), [0.027, 0.314, -0.015], [0.188, 0.168, 0.181]);
  line(
    topping,
    "#794230",
    [
      [0.036, 0.44, -0.023],
      [0.089, 0.548, -0.037],
      [0.23, 0.627, -0.048]
    ],
    0.016
  );
  oval(topping, "#54b579", [-0.064, 0.518, -0.029], [0.137, 0.056, 0.061], [0, 0, -0.351]);
  return { eye: [1.041, 4.246, 8.87], target: [0.126, 1.643, 0], fov: 27.3 };
}

show(buildScene);
