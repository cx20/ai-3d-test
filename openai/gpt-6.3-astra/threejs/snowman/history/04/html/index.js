import { show } from "../../../viewer.js";
import { snowKit } from "../../../snow-kit.js";

function buildScene(THREE, scene) {
  const { snow, coal, bark, group, ball, curve, stick, drum, face, scarf, shadow, winter, pine, rand } =
    snowKit(THREE, scene);
  winter(0x107bc3, 0x8edbff);
  scene.fog.far = 35;
  for (let i = 0; i < 15; i++) {
    const h = rand() * 6 + 6,
      x = 3 * i - 28,
      z = -16 - rand() * 8;
    drum(scene, 0x799abf, x, h / 2, z, 6, 0.003, h);
    drum(scene, snow, x, h * 0.835, z, 2.17, 0.002, h * 0.36);
  }
  for (let i = 0; i < 20; i++) pine(i - 13, -5 - rand() * 7, 1.5 + rand() * 3, 0x164577);

  const blue = 0x114abe,
    orange = 0xff4a13,
    ice = 0x74f7fc;
  for (const s of [-1, 1]) {
    const ski = group(scene, s * 0.65, 0.119, 0);
    ski.rotation.y = -0.064 * s;
    const blade = group(ski);
    blade.scale.x = 2.9;
    curve(blade, blue, 0.078, [
      [0, 0.073, -2.018],
      [0, 0, -1.576],
      [0, 0, 1.284],
      [0, 0.145, 1.896],
      [0, 0.379, 2.126]
    ]);
    curve(ski, ice, 0.034, [
      [0, 0.078, 0.235],
      [0, 0.078, 1.284],
      [0, 0.223, 1.882],
      [0, 0.433, 2.081]
    ]);
    ball(ski, orange, 0, 0.167, 0, 0.244, 0.155, 0.362);
    shadow(ski, 0, -0.107, 0, 0.527, 2.567);
    stick(scene, bark, [0.83 * s, 1.59, 0], [1.848 * s, 1.517, 0.172], 0.102, 0.081);
    const hand = group(scene, 1.838 * s, 1.508, 0.188);
    ball(hand, blue, 0, 0, 0, 0.24, 0.27, 0.23);
    ball(hand, blue, -s * 0.137, 0.075, 0.152, 0.135);
    const top = [s * 1.83, 1.985, 0.473],
      tip = [s * 2.206, 0.04, -1.19];
    stick(scene, coal, top, tip, 0.036);
    stick(scene, orange, top, [s * 1.932, 1.305, -0.096], 0.066);
    ball(scene, orange, s * 2.163, 0.261, -1.01, 0.14, 0.03, 0.14).rotation.x = 0.686;
  }
  const body = group(scene, 0, 1.119, 0);
  body.rotation.z = 0.19;
  ball(body, snow, 0, 0, 0, 1.236, 1.092, 1.236);
  for (let i = 0; i < 2; i++) ball(body, coal, 0, 0.266 - i * 0.385, 1.189, 0.117);
  scarf(body, 0.881, 0.778, orange, 0xffd62d);
  const flutter = group(body);
  flutter.scale.x = 1.47;
  for (const d of [0, 0.345]) {
    curve(flutter, orange, 0.136, [
      [0.35, 0.853, -0.373],
      [0.78, 0.882, -1.024],
      [1.082, 1.056 + d, -1.694],
      [1.367, 0.938 + d, -2.46]
    ]);
  }
  const head = face(body, 1.746, 1.04, "goggles", -0.105);
  // Oversized headphones and mirrored ski goggles.
  curve(head, coal, 0.103, [
    [-1, 0, 0],
    [-0.873, 0.646, 0],
    [0, 1.063, 0],
    [0.873, 0.646, 0],
    [1, 0, 0]
  ]);
  ball(head, coal, 0, 0.204, 0, 1.037, 0.135, 1.016);
  const lens = new THREE.MeshStandardMaterial({ color: 0x313885, metalness: 0.19, roughness: 0.18 });
  for (const s of [-1, 1]) {
    ball(head, orange, 1.042 * s, 0.05, 0, 0.22, 0.406, 0.392);
    ball(head, coal, 1.218 * s, 0.05, 0, 0.081, 0.284, 0.287);
    ball(head, ice, 1.284 * s, 0.05, 0, 0.037, 0.185, 0.182);
    const glass = group(head, s * 0.376, 0.208, 0.899);
    glass.rotation.y = s * 0.436;
    ball(glass, orange, 0, 0, 0, 0.487, 0.302, 0.153);
    ball(glass, lens, 0, 0, 0.064, 0.426, 0.243, 0.144);
    for (const x of [-0.14, -0.038]) {
      ball(glass, ice, x, 0.051, 0.202, 0.024, 0.132, 0.012).rotation.z = -0.607;
    }
  }
  // Two arcing sprays of powder.
  for (let i = 0; i < 140; i++) {
    const f = rand(),
      k = rand();
    ball(
      scene,
      snow,
      (i % 2 ? 1 : -1) * (0.84 + 0.96 * f + rand() * 0.27),
      0.087 + f * f * k * 1.46,
      -0.41 - 1.47 * f + rand() * 0.43,
      0.018 + rand() * 0.125 * (1 - f * 0.75)
    );
  }
  return { eye: [3.904, 3.736, 9.246], target: [0, 1.945, 0], fov: 30.5 };
}

show(buildScene);
