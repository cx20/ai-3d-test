import { createEngine, createSceneContext, createArcRotateCamera, attachControl, setCameraLimits, createHemisphericLight, createDirectionalLight, createStandardMaterial, createSphere, createBox, createCylinder, createTorus, createTube, createMeshFromData, createTransformNode, setParent, addToScene, registerScene, startEngine, resizeEngine } from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.6, g: 0.8, b: 0.9, a: 1 };
  const camera = createArcRotateCamera(-Math.PI / 2, 1.28, 4.5, { x: 0.02, y: 1.05, z: -0.12 });
  const fit = () => {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.fov = 2 * Math.atan(Math.tan(0.35) * Math.max(1, 0.52 / Math.max(0.01, aspect)));
  };
  fit();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, { lowerRadiusLimit: 2.8, upperRadiusLimit: 14 }, scene);
  addToScene(scene, createHemisphericLight([0.15, 1, -0.2], 0.82));
  addToScene(scene, createDirectionalLight([0.25, -0.85, 0.5], 0.72));

  const M = (d, s, p, e) => {
    const m = createStandardMaterial();
    m.diffuseColor = d; m.specularColor = s; m.specularPower = p; m.emissiveColor = e;
    return m;
  };
  const fur = M([0.94, 0.5, 0.15], [0.07, 0.05, 0.03], 18, [0.045, 0.016, 0]);
  const stripe = M([0.58, 0.26, 0.07], [0.04, 0.03, 0.02], 12, [0.02, 0.006, 0]);
  const white = M([0.98, 0.96, 0.93], [0.12, 0.12, 0.11], 22, [0.05, 0.045, 0.04]);
  const eye = M([0.2, 0.7, 0.26], [0.4, 0.45, 0.32], 56, [0.05, 0.12, 0.04]);
  const dark = M([0.1, 0.07, 0.05], [0.04, 0.04, 0.04], 8, [0, 0, 0]);
  const pink = M([0.95, 0.46, 0.5], [0.16, 0.1, 0.1], 24, [0.06, 0.015, 0.02]);
  const red = M([0.8, 0.07, 0.09], [0.22, 0.06, 0.06], 30, [0.06, 0, 0]);
  const gold = M([0.96, 0.74, 0.16], [0.9, 0.72, 0.28], 72, [0.14, 0.08, 0]);
  const yarn = M([0.75, 0.16, 0.36], [0.1, 0.06, 0.06], 18, [0.04, 0, 0.01]);
  const yarnB = M([0.92, 0.58, 0.22], [0.1, 0.07, 0.04], 16, [0.03, 0.01, 0]);
  const shade = M([0.32, 0.28, 0.26], [0, 0, 0], 1, [0, 0, 0]);
  const whisk = M([0.9, 0.88, 0.84], [0.2, 0.2, 0.2], 8, [0.02, 0.02, 0.02]);

  const put = (mesh, material, p, s, r) => {
    mesh.material = material;
    if (p) { mesh.position.x = p[0]; mesh.position.y = p[1]; mesh.position.z = p[2]; }
    if (s) { mesh.scaling.x = s[0]; mesh.scaling.y = s[1]; mesh.scaling.z = s[2]; }
    if (r) { mesh.rotation.x = r[0]; mesh.rotation.y = r[1]; mesh.rotation.z = r[2]; }
    addToScene(scene, mesh);
    return mesh;
  };
  const ball = (material, d, p, s, r) => put(createSphere(engine, { diameter: d, segments: 20 }), material, p, s, r);
  const cyl = (material, h, a, b, p, s, r) => put(createCylinder(engine, { height: h, diameterTop: a, diameterBottom: b, tessellation: 24 }), material, p, s, r);
  const ring = (material, d, t, p, s, r) => put(createTorus(engine, { diameter: d, thickness: t, tessellation: 32 }), material, p, s, r);

  cyl(shade, 0.02, 1.45, 1.45, [0, 0.01, -0.14], [1, 1, 1.02]);
  ball(fur, 1.08, [0, 0.46, 0.05], [1.14, 0.8, 1]);
  ball(fur, 0.9, [0, 0.98, -0.02], [1.04, 1.1, 0.94]);
  ball(white, 0.52, [0, 0.78, -0.34], [0.82, 1.2, 0.58]);
  ball(fur, 0.4, [-0.38, 0.28, 0.12], [1, 0.78, 1.05]);
  ball(fur, 0.4, [0.38, 0.28, 0.12], [1, 0.78, 1.05]);
  cyl(fur, 0.4, 0.18, 0.24, [-0.2, 0.26, -0.405], null, [0.4, 0, 0]);
  cyl(fur, 0.4, 0.18, 0.24, [0.2, 0.26, -0.405], null, [0.4, 0, 0]);
  ball(white, 0.23, [-0.21, 0.09, -0.48], [1.08, 0.62, 1.2]);
  ball(white, 0.23, [0.21, 0.09, -0.48], [1.08, 0.62, 1.2]);
  ball(white, 0.2, [-0.34, 0.07, 0.2], [1.15, 0.5, 1.2]);
  ball(white, 0.2, [0.34, 0.07, 0.2], [1.15, 0.5, 1.2]);
  ball(fur, 0.96, [0, 1.56, -0.12], [1.08, 0.98, 1]);
  ball(white, 0.26, [-0.13, 1.4, -0.48], [1, 0.72, 0.65]);
  ball(white, 0.26, [0.13, 1.4, -0.48], [1, 0.72, 0.65]);
  cyl(fur, 0.36, 0.03, 0.26, [-0.28, 2.02, -0.1], null, [0.18, 0, 0.45]);
  cyl(fur, 0.36, 0.03, 0.26, [0.28, 2.02, -0.1], null, [0.18, 0, -0.45]);
  cyl(pink, 0.2, 0.015, 0.13, [-0.28, 2.0, -0.16], null, [0.22, 0, 0.45]);
  cyl(pink, 0.2, 0.015, 0.13, [0.28, 2.0, -0.16], null, [0.22, 0, -0.45]);
  ball(eye, 0.17, [-0.18, 1.6, -0.56]);
  ball(eye, 0.17, [0.18, 1.6, -0.56]);
  ball(dark, 0.075, [-0.18, 1.59, -0.63]);
  ball(dark, 0.075, [0.18, 1.59, -0.63]);
  ball(white, 0.045, [-0.145, 1.635, -0.65]);
  ball(white, 0.045, [0.215, 1.635, -0.65]);
  ball(pink, 0.085, [0, 1.45, -0.6], [1.15, 0.75, 0.7]);
  ball(dark, 0.03, [0, 1.39, -0.56]);
  for (const side of [-1, 1]) {
    ball(stripe, 0.11, [side * 0.11, 1.86, -0.472], [0.62, 1.9, 0.42], [0.70, 0, -side * 0.16]);
    ball(stripe, 0.14, [side * 0.41, 1.56, -0.41], [1.4, 0.42, 0.42], [0, -side * 0.88, 0]);
  }
  ball(stripe, 0.11, [0, 1.875, -0.465], [0.7, 2.35, 0.44], [0.73, 0, 0]);
  ring(stripe, 0.88, 0.055, [0, 0.95, 0.01], [1.02, 0.7, 0.91], [0.24, 0.15, 0]);
  ring(stripe, 1.01, 0.055, [0, 0.68, 0.04], [1.04, 0.7, 0.87], [-0.08, -0.2, 0]);
  ball(stripe, 0.09, [-0.2, 0.38, -0.34], [1.3, 0.32, 0.7]);
  ball(stripe, 0.09, [0.2, 0.38, -0.34], [1.3, 0.32, 0.7]);
  ball(stripe, 0.13, [0, 0.72, 0.36], [1.5, 0.28, 0.35]);
  ball(stripe, 0.11, [0.12, 1.02, 0.32], [1.1, 0.26, 0.32]);
  for (const s of [-1, 1]) {
    for (const [dy, pitch] of [[0.06, 0.2], [0, 0], [-0.06, -0.22]]) {
      cyl(whisk, 0.43, 0.01, 0.015, [s * 0.36, 1.42 + dy, -0.55], null, [0, 0, -s * (Math.PI / 2 - pitch)]);
    }
  }
  ring(red, 0.66, 0.065, [0, 1.2, -0.14], null, [-0.35, 0, 0]);
  ball(gold, 0.13, [0, 1.06, -0.5]);
  ring(gold, 0.07, 0.018, [0, 1.13, -0.44], null, [1.2, 0, 0]);
  cyl(dark, 0.05, 0.018, 0.018, [0, 1.04, -0.555], null, [Math.PI / 2, 0, 0]);
  put(createTube(engine, {
    path: [
      { x: 0.12, y: 0.42, z: 0.36 }, { x: 0.4, y: 0.36, z: 0.28 }, { x: 0.62, y: 0.52, z: 0.08 },
      { x: 0.69, y: 0.68, z: -0.02 }, { x: 0.7, y: 0.82, z: -0.08 },
      { x: 0.66, y: 0.97, z: -0.14 }, { x: 0.65, y: 1.07, z: -0.1 }, { x: 0.7, y: 1.14, z: -0.02 }
    ],
    radius: 0.072, tessellation: 8, cap: 3
  }), fur);
  ball(stripe, 0.1, [0.45, 0.4, 0.24], [0.7, 0.55, 0.7]);
  ball(stripe, 0.16, [0.69, 0.68, -0.02], [1, 0.55, 1]);
  ball(stripe, 0.16, [0.66, 0.97, -0.14], [1, 0.55, 1]);
  ball(fur, 0.144, [0.7, 1.14, -0.02]);
  ball(yarn, 0.32, [0.02, 0.18, -0.66]);
  ring(yarnB, 0.316, 0.024, [0.02, 0.18, -0.66], null, [0.7, 0.3, 0.4]);
  ring(white, 0.316, 0.018, [0.02, 0.18, -0.66], null, [1.3, 0.6, 0.8]);
  put(createTube(engine, {
    path: [{ x: 0.1, y: 0.26, z: -0.58 }, { x: 0.2, y: 0.16, z: -0.78 }, { x: 0.06, y: 0.08, z: -0.86 }],
    radius: 0.014, tessellation: 8, cap: 3
  }), yarnB);

  await registerScene(scene);
  await startEngine(engine);
  window.addEventListener("resize", () => { resizeEngine(engine); fit(); });
}
main().catch(console.error);
