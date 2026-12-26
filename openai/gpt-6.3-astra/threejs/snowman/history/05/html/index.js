import { show } from "../../../viewer.js";
import { snowKit } from "../../../snow-kit.js";

function buildScene(THREE, scene) {
  const { snow, coal, bark, group, ball, drum, ring, curve, stick, face, shadow, winter, rand } =
    snowKit(THREE, scene);
  const pink = 0xdf2158,
    mint = 0x02887d,
    cookie = 0xb45722,
    cream = 0xfff1cd;
  winter(0xe773a3, 0xffbbcb, 0xffe6db, 2.19, 1.92);
  const floor = scene.children.find((o) => o.geometry?.type === "PlaneGeometry");
  floor.material = new THREE.MeshStandardMaterial({ color: 0xffa5bc });
  scene.fog.near = 5.3;
  scene.fog.far = 31;
  shadow(scene, 0, 0.007, 0, 3.44, 3.44);
  drum(scene, cookie, 0, 0.203, 0, 2.616, 2.616, 0.337);
  ring(scene, cookie, 0.183, 2.588, 0.138);
  drum(scene, cream, 0, 0.39, 0, 2.589, 2.589, 0.112);
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * i) / 24,
      x = Math.cos(a),
      z = Math.sin(a);
    ball(scene, cream, x * 2.496, 0.367, z * 2.496, 0.217, 0.118, 0.217);
    if (i % 2 === 0) ball(scene, [pink, mint, 0xffaa13][i % 3], x * 2.347, 0.468, z * 2.347, 0.095);
  }
  shadow(scene, 0, 0.452, 0, 1.626, 1.474);
  ball(scene, snow, 0, 1.446, 0, 1.37, 1.266, 1.37);
  const head = face(scene, 3.27, 1.055, "wink", 0.093);
  for (const s of [-1, 1]) {
    for (const y of [1.235, 1.642]) ball(scene, mint, s * 0.303, y, 1.309, 0.089);
  }
  // Chef's toque with a folded band and embroidered strawberry.
  const hat = group(head, 0, 0.702, 0);
  hat.rotation.z = 0.139;
  drum(hat, cream, 0, 0.172, 0, 0.867, 0.94, 0.45);
  ring(hat, cream, -0.039, 0.851, 0.051);
  ring(hat, pink, 0.008, 0.874, 0.024);
  for (let i = 0; i < 8; ++i) {
    const a = (Math.PI * i) / 4;
    ball(hat, cream, 0.688 * Math.cos(a), 0.573, 0.688 * Math.sin(a), 0.478, 0.462, 0.468);
  }
  ball(hat, cream, 0, 0.725, 0, 0.804, 0.454, 0.818);
  ball(hat, pink, 0, 0.175, 0.92, 0.116, 0.121, 0.056);
  for (const s of [-1, 1])
    ball(hat, mint, 0.048 * s, 0.294, 0.954, 0.04, 0.076, 0.03).rotation.z = -0.82 * s;
  for (const x of [-0.041, 0.041]) ball(hat, cream, x, 0.186, 0.971, 0.012);
  ring(scene, pink, 2.419, 0.811, 0.119);
  for (const s of [-1, 1]) {
    const bow = group(scene, 0.286 * s, 2.319, 1.042);
    bow.rotation.z = 0.251 * s;
    ball(bow, pink, 0, 0, 0, 0.297, 0.219, 0.15);
    ball(bow, 0xa81646, 0.032 * s, 0, 0.134, 0.109, 0.05, 0.022);
  }
  ball(scene, pink, 0, 2.331, 1.15, 0.153);

  // Gingerbread biscuit decorated with piped icing.
  const biscuit = group(scene, -1.761, 2.529, 0.824);
  biscuit.rotation.set(-0.124, 0.173, 0.254);
  biscuit.scale.z = 0.5;
  ball(biscuit, cookie, 0, 0.414, 0, 0.366);
  ball(biscuit, cookie, 0, -0.028, 0, 0.29, 0.421, 0.292);
  for (const s of [-1, 1]) {
    stick(scene, bark, [s * 0.992, 1.726, 0], [s * 1.686, 1.963, 0.715], 0.097, 0.075);
    ball(scene, mint, s * 1.686, 1.972, 0.746, 0.236, 0.241, 0.216);
    ball(scene, mint, s * 1.54, 2.046, 0.878, 0.118);
    curve(biscuit, cookie, 0.139, [
      [s * 0.145, 0.097, 0],
      [s * 0.509, 0.133, 0]
    ]);
    curve(biscuit, cookie, 0.158, [
      [s * 0.116, -0.232, 0],
      [s * 0.349, -0.505, 0]
    ]);
    ball(biscuit, cream, 0.135 * s, 0.466, 0.338, 0.044);
    curve(biscuit, cream, 0.025, [
      [s * 0.384, 0.228, 0.096],
      [s * 0.358, 0.132, 0.145],
      [s * 0.384, 0.027, 0.096]
    ]);
  }
  curve(biscuit, cream, 0.021, [
    [-0.125, 0.342, 0.334],
    [0, 0.29, 0.343],
    [0.125, 0.342, 0.334]
  ]);
  for (const y of [0.063, -0.133]) ball(biscuit, pink, 0, y, 0.29, 0.055);

  // Candy cane stripes follow the curve around the crook.
  function cane(x, y, z, size, angle) {
    const parent = group(scene, x, y, z);
    parent.rotation.z = angle;
    parent.scale.setScalar(size);
    const path = new THREE.CatmullRomCurve3(
      [
        [0, -0.547, 0],
        [0, 0.31, 0],
        [0, 1.132, 0],
        [0.117, 1.391, 0],
        [0.384, 1.473, 0],
        [0.627, 1.326, 0],
        [0.686, 1.127, 0]
      ].map((p) => new THREE.Vector3(...p))
    );
    for (let i = 0; i < 24; ++i) {
      const stripe = i % 2 ? pink : cream;
      const a = path.getPointAt(i / 24).toArray(),
        b = path.getPointAt((i + 1) / 24).toArray();
      stick(parent, stripe, a, b, 0.104);
      ball(parent, stripe, ...b, 0.104);
    }
  }
  cane(1.69, 1.951, 0.741, 1, -0.187);
  for (let i = 0; i < 42; ++i) {
    const color = [0xff8eae, 0xffdf99, 0x86dbce][i % 3];
    ball(scene, color, rand() * 16 - 8, rand() * 0.34, -4 - rand() * 6, 0.18 + rand() * 0.56);
  }
  return { eye: [-0.96, 4.64, 10.647], target: [0, 2.19, 0], fov: 36.7 };
}

show(buildScene);
