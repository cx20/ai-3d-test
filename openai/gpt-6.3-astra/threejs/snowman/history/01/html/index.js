import { show } from "../../../viewer.js";
import { snowKit } from "../../../snow-kit.js";

function buildScene(THREE, scene) {
  const {
    snow,
    coal,
    rand,
    group,
    ball,
    drum,
    ring,
    curve,
    stick,
    twig,
    face,
    scarf,
    shadow,
    winter,
    pine,
    flakes
  } = snowKit(THREE, scene);
  winter(0x3679c0, 0xdaefff);
  for (let i = 0; i < 24; i++) pine(i * 0.86 - 8, -8 - rand() * 7, 2 + rand() * 4, 0x457582);
  pine(-1.72, -4.6, 4.4);
  pine(4.62, -4.1, 3.4);
  for (let i = 0; i < 14; i++) ball(scene, snow, rand() * 17 - 7, -0.4, -3 - rand() * 7, 2, 1.2, 1.5);
  flakes(300);
  shadow(scene, 0, 0.01, 0, 1.56, 1.38);
  ball(scene, snow, 0, 0.98, 0, 1.22);
  ball(scene, snow, 0, 2.405, 0, 0.97);
  face(scene, 3.72, 0.85, "smile", 0.08);
  for (let i = 0; i < 3; ++i) {
    const y = 2.76 - 0.344 * i;
    ball(scene, coal, 0, y, Math.sqrt(0.97 ** 2 - (y - 2.405) ** 2), 0.094, 0.096, 0.068);
  }
  twig(scene, [-0.74, 2.47, 0], [-1.48, 2.99, 0.12], [-1.66, 3.42, 0.14], [-1.9, 3.12, 0.1]);
  twig(scene, [0.73, 2.5, 0], [1.56, 2.79, 0.24], [2.18, 2.79, 0.29], [1.78, 2.56, 0.3]);

  // A silk hat with a little cluster of holly.
  const red = 0xd62632,
    gold = 0xffb533;
  const hat = group(scene, 0, 4.28, 0);
  hat.rotation.z = 0.135;
  drum(hat, coal, 0, 0.4, 0, 0.585, 0.63, 0.8);
  drum(hat, coal, 0, 0, 0, 0.955, 0.955, 0.088);
  ring(hat, coal, 0, 0.945, 0.044);
  ring(hat, coal, 0.79, 0.609, 0.028);
  drum(hat, red, 0, 0.174, 0, 0.618, 0.622, 0.215);
  ring(hat, gold, 0.275, 0.62, 0.012);
  ball(hat, snow, 0.065, 0.8, 0, 0.55, 0.076, 0.54);
  for (const s of [-1, 1])
    ball(hat, 0x1e8961, -0.28 + 0.115 * s, 0.33, 0.55, 0.09, 0.22, 0.049).rotation.z = -0.92 * s;
  for (const [x, y] of [
    [-0.32, 0.21],
    [-0.18, 0.22],
    [-0.25, 0.32]
  ])
    ball(hat, red, x, y, 0.624, 0.076);
  scarf(scene, 3.085, 0.683, red, gold);
  for (let i = 0; i < 2; ++i) {
    const drop = group(scene, -0.42 - 0.24 * i, 2.59 + 0.105 * i, 0.865 - 0.166 * i);
    drop.rotation.z = -0.14 - 0.1 * i;
    drop.rotation.x = -0.33;
    ball(drop, red, 0, 0, 0, 0.163, 0.566, 0.105);
    for (const y of [-0.317, -0.391]) ball(drop, gold, 0, y, 0, 0.145, 0.024, 0.095);
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.05;
      curve(drop, red, 0.023, [
        [x, -0.443, 0],
        [x * 1.12, -0.604 + 0.02 * (j % 2), 0.035]
      ]);
    }
  }

  // A robin perches on the outstretched branch.
  const bird = group(scene, 1.85, 2.83, 0.26);
  for (const x of [-0.07, 0.07]) stick(bird, coal, [x, 0, 0], [x, 0.15, 0], 0.02);
  ball(bird, 0x714331, 0.02, 0.285, 0, 0.32, 0.255, 0.222);
  ball(bird, 0xe64a1a, -0.108, 0.29, 0.045, 0.224, 0.222, 0.2);
  ball(bird, 0x704030, -0.134, 0.477, 0, 0.19);
  ball(bird, 0xf66823, -0.224, 0.417, 0.04, 0.154);
  ball(bird, 0x452d2c, 0.316, 0.28, -0.06, 0.263, 0.054, 0.105).rotation.z = 0.39;
  ball(bird, 0x432d2f, 0.148, 0.32, 0.173, 0.191, 0.101, 0.073).rotation.z = -0.34;
  stick(bird, gold, [-0.28, 0.453, 0.04], [-0.495, 0.483, 0.052], 0.073, 0.003);
  ball(bird, coal, -0.208, 0.521, 0.163, 0.047);
  ball(bird, snow, -0.223, 0.535, 0.203, 0.013);
  return { eye: [-3.4, 3.94, 10.45], target: [0.075, 2.54, 0], fov: 30 };
}

show(buildScene);
