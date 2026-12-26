import { show } from "../../../viewer.js";
import { snowKit } from "../../../snow-kit.js";

function buildScene(THREE, scene) {
  const { snow, coal, bark, rand, group, ball, drum, ring, stick, curve, twig, shadow, winter, flakes } =
    snowKit(THREE, scene);
  winter(0xef9db0, 0xffe3c3, 0xffe0cb, 2.28, 1.98);
  scene.fog.far = 22;
  flakes(240);
  const red = 0xe13028,
    blue = 0x168ea7,
    gold = 0xffb43c;
  for (let i = 0; i < 10; i++)
    ball(scene, 0xc5afd6, rand() * 22 - 11, -1, -12 - rand() * 6, 6, rand() * 4 + 3, 5);
  const sunset = new THREE.MeshBasicMaterial({ color: 0xfffaf1, fog: false });
  ball(scene, sunset, 2.8, 5.26, -12, 1.31).castShadow = false;

  // A snow-covered bridge and the first plum blossoms.
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.64,
      y = 2.2 - 0.022 * x * x;
    drum(scene, 0xb52a29, x, y / 2, -4.4, 0.106, 0.106, y);
    ball(scene, coal, x, y, -4.4, 0.143, 0.173, 0.143);
    ball(scene, snow, x, y + 0.134, -4.4, 0.168, 0.081, 0.16);
  }
  for (const y of [1.05, 1.94, 2.034]) {
    curve(
      scene,
      y > 2 ? snow : 0xb52a29,
      0.086,
      [-9, -6, -3, 0, 3, 6, 9].map((x) => [x, y - 0.022 * x * x, -4.4])
    );
  }
  const plum = group(scene, 0, 0, -2.7);
  curve(plum, bark, 0.122, [
    [5.1, 0.1, 0],
    [4.56, 2.7, 0],
    [3.39, 3.84, 0],
    [2.63, 4.13, 0]
  ]);
  curve(plum, bark, 0.055, [
    [3.74, 3.58, 0],
    [3.18, 4.58, 0],
    [3.21, 5.56, 0]
  ]);
  curve(plum, bark, 0.048, [
    [3.15, 3.97, 0],
    [2.24, 4.28, 0],
    [1.64, 4.92, 0]
  ]);
  for (const [x, y] of [
    [3.46, 3.8],
    [3, 4.04],
    [3.18, 4.46],
    [3.24, 5.04],
    [2.32, 4.3],
    [1.9, 4.62],
    [1.65, 4.92]
  ]) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      ball(plum, 0xff6482, x + 0.116 * Math.cos(a), y + 0.116 * Math.sin(a), 0.08, 0.103, 0.106, 0.07);
    }
    ball(plum, gold, x, y, 0.153, 0.063);
  }

  function daruma(x, z, size, turn, color, accent) {
    const body = group(scene, x, 0, z);
    body.scale.setScalar(size);
    body.rotation.y = turn;
    shadow(body, 0, 0.007, 0, 1.84, 1.69);
    ball(body, snow, 0, 1.012, 0, 1.351, 1.247, 1.351);
    const head = group(body, 0, 2.85, 0);
    head.rotation.z = -0.104 * Math.sign(turn);
    ball(head, snow, 0, 0, 0, 1.091, 1.042, 1.091);
    for (const s of [-1, 1]) {
      ball(head, coal, 0.363 * s, 0.096, 1.021, 0.086, 0.125, 0.086);
      ball(head, snow, 0.363 * s - 0.021, 0.127, 1.093, 0.024);
      ball(head, 0xff8e91, 0.56 * s, -0.107, 0.918, 0.193, 0.104, 0.043).rotation.y = 0.549 * s;
      twig(
        body,
        [s * 1.084, 1.327, 0],
        [s * 1.56, 1.67, 0.19],
        [s * 1.78, 1.949, 0.23],
        [s * 1.816, 1.619, 0.194]
      );
    }
    ball(head, 0xdb321d, 0, -0.08, 1.118, 0.128, 0.102, 0.134);
    curve(head, bark, 0.031, [
      [-0.194, -0.25, 1.041],
      [0, -0.333, 1.043],
      [0.194, -0.25, 1.041]
    ]);
    const pail = group(head, 0, 0.807, 0);
    pail.rotation.z = -0.162 * Math.sign(turn);
    drum(pail, color, 0, 0.385, 0, 0.81, 0.607, 0.778);
    ring(pail, color, 0, 0.795, 0.065);
    ring(pail, accent, 0.634, 0.644, 0.022);
    ball(pail, snow, 0.035, 0.786, 0, 0.573, 0.092, 0.577);
    curve(pail, coal, 0.022, [
      [-0.777, 0.191, 0],
      [-0.754, 0.012, 0.356],
      [0, -0.132, 1.014],
      [0.754, 0.012, 0.356],
      [0.777, 0.191, 0]
    ]);
    for (const s of [-1, 1]) ball(pail, accent, 0.79 * s, 0.191, 0, 0.068);
    ring(body, color, 1.997, 0.862, 0.163);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6;
      ball(body, accent, 1.02 * Math.sin(a), 1.989, 1.02 * Math.cos(a), 0.043);
    }
    ball(body, gold, 0, 1.845, 1.061, 0.157);
    ball(body, coal, 0, 1.789, 1.204, 0.039);
  }
  daruma(-0.948, 0, 1, 0.185, red, 0xffeda2);
  daruma(1.278, 0.397, 0.674, -0.38, blue, 0xf7f1dd);

  const rabbit = group(scene, 0.25, 0, 1.53);
  shadow(rabbit, 0, 0.018, 0, 0.62, 0.46);
  ball(rabbit, snow, 0, 0.171, 0, 0.4, 0.316, 0.349);
  for (const s of [-1, 1]) {
    ball(rabbit, 0x25844f, 0.156 * s, 0.535, -0.08, 0.102, 0.26, 0.054).rotation.z = -0.286 * s;
    ball(rabbit, red, 0.153 * s, 0.251, 0.304, 0.043);
  }
  return { eye: [0.43, 3.26, 10.5], target: [-0.11, 2.16, 0], fov: 32.6 };
}

show(buildScene);
