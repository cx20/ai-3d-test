import { show } from "../../../viewer.js";
import { snowKit } from "../../../snow-kit.js";

function buildScene(THREE, scene) {
  const {
    add,
    group,
    mesh,
    ball,
    ring,
    drum,
    curve,
    stick,
    face,
    scarf,
    shadow,
    winter,
    pine,
    flakes,
    rand,
    bark
  } = snowKit(THREE, scene);
  winter(0x110f43, 0x3886ae, 0x89beff, 1.4, 0.86);
  scene.fog.far = 36;
  for (let i = 0; i < 30; ++i) pine(-15 + rand() * 24, -6 - rand() * 11, 1.6 + rand() * 3.6, 0x132b47);
  flakes(425);
  const moon = new THREE.MeshBasicMaterial({ color: 0xfff5c5, fog: false });
  ball(scene, moon, 1.32, 6.86, -12, 1.085).castShadow = false;

  // The transparent upper edge of each curtain dissolves into the sky.
  for (let j = 0; j < 2; j++) {
    const vertices = [],
      indices = [],
      colors = [];
    const c = new THREE.Color(j ? 0x43e2bc : 0x5381fd);
    for (let i = 0; i <= 100; ++i) {
      const x = i * 0.34 - 22,
        y = 5.3 + 1.56 * Math.sin(x * 0.46 + j) + 1.22 * j;
      vertices.push(x, y, -17 + j, x + 0.72, y + 3.65, -17 + j);
      colors.push(...c.toArray(), 0.34 + rand() * 0.09, ...c.toArray(), 0);
      const a = 2 * i;
      if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      fog: false,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const curtain = mesh(scene, geo, mat, 0, 0, 0);
    curtain.castShadow = false;
  }

  const amber = 0xffa012,
    aqua = 0x148d92,
    trim = 0x85ede2,
    wool = 0xffce52;
  shadow(scene, 0, 0.008, 0, 1.8, 1.8);
  ball(scene, 0xf4faff, 0, 1.13, 0, 1.454);
  face(scene, 3.185, 1.145, "happy", -0.055);
  scarf(scene, 2.336, 0.857, aqua, trim);
  const tail = group(scene, 0.68, 1.843, 1.133);
  tail.rotation.set(-0.36, 0.36, 0.28);
  ball(tail, aqua, 0, 0, 0, 0.236, 0.71, 0.103);
  for (let i = 0; i < 3; i++)
    ball(tail, trim, 0, -0.324 - 0.081 * i, 0, 0.221 - 0.018 * i, 0.027, 0.101);
  const cap = group(scene, 0, 3.865, 0);
  cap.rotation.z = -0.144;
  ball(cap, amber, 0, 0.085, 0, 1.046, 0.881, 1.046);
  for (let i = 0; i < 40; ++i) {
    const rib = group(cap);
    rib.rotation.y = (Math.PI * i) / 20;
    curve(rib, amber, 0.026, [
      [0, 0.17, 1.039],
      [0, 0.51, 0.916],
      [0, 0.802, 0.61],
      [0, 0.945, 0.216]
    ]);
    ball(rib, wool, 0, 0.014, 1.024, 0.105, 0.203, 0.095);
  }
  ring(cap, amber, 0.032, 0.986, 0.121);
  ball(cap, wool, 0, 1.082, 0, 0.334);
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4,
      y = i / 27 - 1,
      d = Math.sqrt(1 - y * y) * 0.282;
    ball(cap, wool, d * Math.sin(a), 1.082 + y * 0.282, d * Math.cos(a), 0.081);
  }

  // Brass hurricane lantern and a matching pair of mittens.
  for (const s of [-1, 1]) {
    const y = s < 0 ? 2.24 : 1.73;
    stick(scene, bark, [s * 0.84, 1.47, 0], [s * 1.84, y, 0.46], 0.112, 0.074);
    const hand = group(scene, s * 1.824, y, 0.46);
    hand.rotation.z = -0.94 * s;
    ball(hand, aqua, 0, 0.121, 0, 0.217, 0.297, 0.216);
    ball(hand, aqua, -s * 0.14, 0.057, 0.159, 0.111, 0.15, 0.103);
    drum(hand, trim, 0, -0.109, 0, 0.174, 0.178, 0.145);
  }
  const lamp = group(scene, -1.947, 1.165, 0.578);
  const metal = 0x503734;
  curve(lamp, metal, 0.032, [
    [-0.25, 0.685, 0],
    [-0.272, 0.976, 0],
    [0, 1.2, 0],
    [0.272, 0.976, 0],
    [0.25, 0.685, 0]
  ]);
  drum(lamp, metal, 0, 0.06, 0, 0.345, 0.285, 0.121);
  drum(lamp, metal, 0, 0.733, 0, 0.356, 0.154, 0.17);
  for (const y of [0.137, 0.637]) ring(lamp, amber, y, 0.256, 0.028);
  for (const x of [-0.275, 0.275]) stick(lamp, metal, [x, 0.099, 0], [x, 0.682, 0], 0.036);
  drum(lamp, moon, 0, 0.381, 0, 0.235, 0.235, 0.532).castShadow = false;
  add(lamp, new THREE.PointLight(0xff852e, 6.8, 4.7), 0.15, 0.46, 0.11);
  return { eye: [3.24, 3.13, 10.7], target: [-0.17, 2.62, 0], fov: 33.5 };
}

show(buildScene);
