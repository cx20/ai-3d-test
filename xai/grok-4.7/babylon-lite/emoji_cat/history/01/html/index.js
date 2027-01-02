import { createEngine, createSceneContext, createArcRotateCamera, attachControl, setCameraLimits, createHemisphericLight, createDirectionalLight, createStandardMaterial, createSphere, createBox, createCylinder, createTorus, createTube, createTransformNode, setParent, addToScene, registerScene, startEngine, resizeEngine } from "@babylonjs/lite";

function material(diffuse, specular, power, emissive) {
  const m = createStandardMaterial();
  m.diffuseColor = diffuse;
  m.specularColor = specular || [0.2, 0.16, 0.1];
  m.specularPower = power || 32;
  m.emissiveColor = emissive || [0, 0, 0];
  return m;
}
function put(scene, mesh, mat, parent, x, y, z) {
  mesh.material = mat;
  mesh.position.x = x; mesh.position.y = y; mesh.position.z = z;
  if (parent) setParent(mesh, parent);
  addToScene(scene, mesh);
  return mesh;
}
function onFace(x, y, push = 0.03) {
  const d = 1 - x * x - y * y;
  return -(d > 0.02 ? Math.sqrt(d) : 0.4) - push;
}

async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.55, g: 0.78, b: 0.93, a: 1 };
  const camera = createArcRotateCamera(-Math.PI / 2, 1.48, 4.35, { x: 0, y: 0.10, z: 0 });
  const fit = () => {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.fov = 2 * Math.atan(Math.tan(0.33) / Math.max(0.01, Math.min(1, aspect)));
  };
  fit();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, { lowerRadiusLimit: 2.4, upperRadiusLimit: 14 }, scene);
  addToScene(scene, createHemisphericLight([0, 1, 0], 0.58));
  addToScene(scene, createDirectionalLight([0.28, -0.9, 0.62], 0.72));

  const root = createTransformNode("cat");
  addToScene(scene, root);
  const yellow = material([1, 0.78, 0.16], [0.42, 0.32, 0.12], 36, [0.06, 0.035, 0]);
  const pink = material([1, 0.52, 0.64], [0.3, 0.16, 0.18], 20, [0.07, 0.02, 0.03]);
  const noseMat = material([1, 0.4, 0.55], [0.75, 0.4, 0.45], 56, [0.05, 0.01, 0.02]);
  const orange = material([0.96, 0.42, 0.06], [0.22, 0.1, 0.04], 18, [0.05, 0.015, 0]);
  const eyeMat = material([0.02, 0.02, 0.03], [0.95, 0.95, 1], 72);
  const shine = material([1, 1, 1], [0.2, 0.2, 0.2], 8, [0.9, 0.93, 1]);
  const mouthMat = material([0.58, 0.2, 0.3], [0.12, 0.06, 0.06], 10, [0.03, 0, 0]);
  const whiskerMat = material([0.2, 0.12, 0.09], [0.08, 0.08, 0.08], 6);

  put(scene, createSphere(engine, { diameter: 2, segments: 32 }), yellow, root, 0, 0, 0);

  for (const side of [-1, 1]) {
    const ear = put(scene, createCylinder(engine, { height: 0.68, diameterTop: 0.001, diameterBottom: 0.56, tessellation: 3 }), yellow, root, side * 0.46, 0.9, -0.02);
    ear.rotation.x = 0.2; ear.rotation.y = Math.PI / 6; ear.rotation.z = -side * 0.52;
    const inner = put(scene, createCylinder(engine, { height: 0.34, diameterTop: 0.001, diameterBottom: 0.28, tessellation: 3 }), pink, root, side * 0.49, 0.96, -0.13);
    inner.rotation.x = 0.32; inner.rotation.y = Math.PI / 6; inner.rotation.z = -side * 0.52;
    put(scene, createSphere(engine, { diameter: 0.3, segments: 24 }), eyeMat, root, side * 0.32, 0.12, -0.89);
    put(scene, createSphere(engine, { diameter: 0.08, segments: 12 }), shine, root, side * 0.32 - 0.04, 0.18, -1.014);
    put(scene, createSphere(engine, { diameter: 0.05, segments: 10 }), shine, root, side * 0.32 - 0.08, 0.115, -1.01);
    put(scene, createSphere(engine, { diameter: 0.5, segments: 12 }), yellow, root, side * 0.56, -0.18, -0.7);
    for (let i = 0; i < 3; i++) {
      const y0 = -0.02 - i * 0.12, rise = [0.13, 0.02, -0.11][i], path = [];
      path.push({ x: side * 0.44, y: y0, z: -0.86 });
      for (let t = 0; t <= 5; t++) {
        const u = t / 5;
        path.push({ x: side * (0.46 + u * 0.52), y: y0 + rise * u, z: -0.95 - 0.02 * Math.sin(Math.PI * u) + 0.12 * u * u });
      }
      put(scene, createTube(engine, { path, radius: 0.012, tessellation: 6, cap: 3 }), whiskerMat, root, 0, 0, 0);
    }
  }

  for (const [x, y, rz, len] of [[0, 0.58, 0, 0.4], [-0.18, 0.5, 0.42, 0.3], [0.18, 0.5, -0.42, 0.3]]) {
    const path = [];
    for (let i = 0; i <= 10; i++) {
      const t = len * (i / 10 - 0.5);
      const px = x - Math.sin(rz) * t, py = y + Math.cos(rz) * t;
      path.push({ x: px, y: py, z: onFace(px, py, 0.002) });
    }
    put(scene, createTube(engine, { path, radius: 0.032, tessellation: 10, cap: 3 }), orange, root, 0, 0, 0);
  }

  const nose = put(scene, createSphere(engine, { diameter: 0.2, segments: 12 }), noseMat, root, 0, -0.06, -1.05);
  nose.scaling.y = 0.72; nose.scaling.z = 0.82;
  put(scene, createSphere(engine, { diameter: 0.05, segments: 8 }), shine, root, -0.035, -0.02, -1.11);

  const smile = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + 0.38 + (Math.PI - 0.76) * (i / 10);
    const x = Math.cos(a) * 0.32, y = -0.32 + Math.sin(a) * 0.18;
    smile.push({ x, y, z: onFace(x, y, 0.015) });
  }
  put(scene, createTube(engine, { path: smile, radius: 0.03, tessellation: 8, cap: 3 }), mouthMat, root, 0, 0, 0);
  const bridge = Array.from({length: 11}, (_, i) => {
    const y = -0.08 - i * 0.042;
    return { x: 0, y, z: onFace(0, y, 0.005) };
  });
  put(scene, createTube(engine, { path: bridge, radius: 0.014, tessellation: 8, cap: 3 }), mouthMat, root, 0, 0, 0);

  await registerScene(scene);
  await startEngine(engine);
  window.addEventListener("resize", () => { resizeEngine(engine); fit(); });
}
main().catch(console.error);
