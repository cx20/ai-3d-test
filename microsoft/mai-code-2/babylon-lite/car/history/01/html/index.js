import {
  createEngine,
  createSceneContext,
  createArcRotateCamera,
  attachControl,
  setCameraLimits,
  createHemisphericLight,
  createDirectionalLight,
  createStandardMaterial,
  createSphere,
  createBox,
  createCylinder,
  createTorus,
  createTube,
  createMeshFromData,
  createTransformNode,
  setParent,
  addToScene,
  registerScene,
  startEngine,
  resizeEngine
} from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.055, g: 0.075, b: 0.105, a: 1 };

  const target = { x: 0, y: 0.78, z: 0 };
  const camera = createArcRotateCamera(-Math.PI / 3, 1.15, 7.5, target);
  camera.fov = 0.72;
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(
    camera,
    { lowerRadiusLimit: 4.2, upperRadiusLimit: 24 },
    scene
  );

  const hemi = createHemisphericLight([0, 1, 0], 0.72);
  const key = createDirectionalLight([0.55, -1, -0.75], 1.15);
  const fill = createDirectionalLight([-0.65, -0.4, 0.45], 0.38);
  addToScene(scene, hemi);
  addToScene(scene, key);
  addToScene(scene, fill);

  function material(diffuse, specular, power, emissive = [0, 0, 0]) {
    const result = createStandardMaterial();
    result.diffuseColor = diffuse;
    result.specularColor = specular;
    result.specularPower = power;
    result.emissiveColor = emissive;
    result.backFaceCulling = false;
    return result;
  }

  const paint = material([0.48, 0.025, 0.045], [0.8, 0.82, 0.88], 120);
  const glass = material([0.035, 0.095, 0.13], [0.85, 0.92, 1], 145);
  const rubber = material([0.018, 0.021, 0.026], [0.05, 0.06, 0.07], 18);
  const rim = material([0.48, 0.53, 0.58], [0.95, 0.95, 0.95], 110);
  const dark = material([0.025, 0.032, 0.04], [0.18, 0.2, 0.23], 40);
  const brake = material([0.22, 0.24, 0.26], [0.55, 0.56, 0.58], 72);
  const brakeCaliper = material([0.55, 0.055, 0.02], [0.55, 0.3, 0.2], 80);
  const headlight = material(
    [0.85, 0.94, 1],
    [1, 1, 1],
    110,
    [0.45, 0.65, 0.9]
  );
  const taillight = material(
    [0.8, 0.015, 0.01],
    [0.7, 0.2, 0.15],
    90,
    [0.55, 0.015, 0.005]
  );
  const groundMaterial = material([0.12, 0.145, 0.17], [0.04, 0.05, 0.06], 16);
  const shadowMaterial = material([0.008, 0.01, 0.014], [0, 0, 0], 1);
  shadowMaterial.alpha = 0.38;

  const root = createTransformNode("car");
  addToScene(scene, root);

  function finish(mesh, mat, parent = root) {
    mesh.material = mat;
    setParent(mesh, parent);
    addToScene(scene, mesh);
    return mesh;
  }

  function place(node, x, y, z) {
    node.position.x = x;
    node.position.y = y;
    node.position.z = z;
    return node;
  }

  function scale(node, x, y, z) {
    node.scaling.x = x;
    node.scaling.y = y;
    node.scaling.z = z;
    return node;
  }

  function customMesh(name, positions, indices, mat, parent = root) {
    const normalValues = new Float32Array(positions.length);

    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i] * 3;
      const ib = indices[i + 1] * 3;
      const ic = indices[i + 2] * 3;
      const ax = positions[ib] - positions[ia];
      const ay = positions[ib + 1] - positions[ia + 1];
      const az = positions[ib + 2] - positions[ia + 2];
      const bx = positions[ic] - positions[ia];
      const by = positions[ic + 1] - positions[ia + 1];
      const bz = positions[ic + 2] - positions[ia + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;

      for (const vertex of [ia, ib, ic]) {
        normalValues[vertex] += nx;
        normalValues[vertex + 1] += ny;
        normalValues[vertex + 2] += nz;
      }
    }

    for (let i = 0; i < normalValues.length; i += 3) {
      const x = normalValues[i];
      const y = normalValues[i + 1];
      const z = normalValues[i + 2];
      const length = Math.hypot(x, y, z) || 1;
      normalValues[i] = x / length;
      normalValues[i + 1] = y / length;
      normalValues[i + 2] = z / length;
    }

    return finish(
      createMeshFromData(
        engine,
        name,
        new Float32Array(positions),
        normalValues,
        new Uint32Array(indices)
      ),
      mat,
      parent
    );
  }

  function faceMesh(name, faces, mat) {
    const positions = [];
    const indices = [];

    for (const face of faces) {
      const offset = positions.length / 3;
      for (const point of face) positions.push(point.x, point.y, point.z);
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
    }

    return customMesh(name, positions, indices, mat);
  }

  function loft(name, sections, mat, segments = 24) {
    const positions = [];
    const indices = [];

    for (const section of sections) {
      for (let j = 0; j < segments; j++) {
        const angle = (j / segments) * Math.PI * 2;
        const x = Math.sin(angle) * section.width;
        const y =
          (section.bottom + section.top) * 0.5 +
          Math.cos(angle) * (section.top - section.bottom) * 0.5;
        positions.push(x, y, section.z);
      }
    }

    for (let i = 0; i < sections.length - 1; i++) {
      for (let j = 0; j < segments; j++) {
        const next = (j + 1) % segments;
        const a = i * segments + j;
        const b = i * segments + next;
        const c = (i + 1) * segments + next;
        const d = (i + 1) * segments + j;
        indices.push(a, c, b, a, d, c);
      }
    }

    const firstCenter = positions.length / 3;
    const first = sections[0];
    positions.push(0, (first.bottom + first.top) * 0.5, first.z);
    const lastCenter = positions.length / 3;
    const last = sections[sections.length - 1];
    positions.push(0, (last.bottom + last.top) * 0.5, last.z);

    for (let j = 0; j < segments; j++) {
      const next = (j + 1) % segments;
      indices.push(firstCenter, j, next);
      const rearStart = (sections.length - 1) * segments;
      indices.push(lastCenter, rearStart + next, rearStart + j);
    }

    return customMesh(name, positions, indices, mat);
  }

  function tube(name, path, radius, mat, parent = root) {
    return finish(
      createTube(engine, {
        path,
        radius,
        tessellation: 8,
        cap: 3
      }),
      mat,
      parent
    );
  }

  const ground = createBox(engine, { width: 160, height: 0.08, depth: 160 });
  place(ground, 0, -0.04, 0);
  finish(ground, groundMaterial, null);

  const mainShadow = createSphere(engine, { diameter: 1, segments: 24 });
  scale(mainShadow, 2.45, 0.012, 5.15);
  place(mainShadow, 0, 0.012, 0);
  finish(mainShadow, shadowMaterial, null);

  loft(
    "sculpted-body",
    [
      { z: -2.28, width: 0.56, bottom: 0.48, top: 0.68 },
      { z: -2.12, width: 0.88, bottom: 0.34, top: 0.82 },
      { z: -1.68, width: 1.00, bottom: 0.31, top: 0.96 },
      { z: -0.92, width: 1.02, bottom: 0.32, top: 1.05 },
      { z: 0.18, width: 1.03, bottom: 0.31, top: 1.04 },
      { z: 0.72, width: 1.03, bottom: 0.33, top: 1.02 },
      { z: 1.47, width: 0.98, bottom: 0.34, top: 0.96 },
      { z: 2.08, width: 0.86, bottom: 0.39, top: 0.83 },
      { z: 2.28, width: 0.62, bottom: 0.48, top: 0.69 }
    ],
    paint,
    28
  );

  const cabin = [
    { x: -0.86, y: 1.01, z: -1.00 },
    { x: 0.86, y: 1.01, z: -1.00 },
    { x: 0.69, y: 1.66, z: -0.29 },
    { x: -0.69, y: 1.66, z: -0.29 },
    { x: -0.84, y: 1.01, z: 1.30 },
    { x: 0.84, y: 1.01, z: 1.30 },
    { x: 0.70, y: 1.61, z: 0.84 },
    { x: -0.70, y: 1.61, z: 0.84 }
  ];

  faceMesh(
    "glass-cabin",
    [
      [cabin[0], cabin[1], cabin[2], cabin[3]],
      [cabin[1], cabin[5], cabin[6], cabin[2]],
      [cabin[4], cabin[7], cabin[6], cabin[5]],
      [cabin[0], cabin[4], cabin[7], cabin[3]],
      [cabin[3], cabin[7], cabin[6], cabin[2]],
      [cabin[0], cabin[1], cabin[5], cabin[4]]
    ],
    glass
  );

  const roof = createSphere(engine, { diameter: 1, segments: 28 });
  scale(roof, 1.46, 0.17, 1.18);
  place(roof, 0, 1.65, 0.27);
  finish(roof, paint);

  for (const side of [-1, 1]) {
    tube(
      "a-pillar",
      [
        { x: side * 0.86, y: 1.02, z: -1.00 },
        { x: side * 0.69, y: 1.66, z: -0.29 }
      ],
      0.055,
      paint
    );
    tube(
      "b-pillar",
      [
        { x: side * 0.86, y: 1.02, z: 0.43 },
        { x: side * 0.70, y: 1.63, z: 0.40 }
      ],
      0.045,
      dark
    );
    tube(
      "c-pillar",
      [
        { x: side * 0.84, y: 1.02, z: 1.30 },
        { x: side * 0.70, y: 1.61, z: 0.84 }
      ],
      0.06,
      paint
    );
    tube(
      "window-sill",
      [
        { x: side * 0.87, y: 1.015, z: -0.98 },
        { x: side * 0.85, y: 1.015, z: 1.27 }
      ],
      0.035,
      paint
    );

    const mirrorStem = tube(
      "mirror-stem",
      [
        { x: side * 0.78, y: 1.20, z: -0.69 },
        { x: side * 1.03, y: 1.18, z: -0.65 }
      ],
      0.025,
      dark
    );

    const mirror = createSphere(engine, { diameter: 1, segments: 18 });
    scale(mirror, 0.27, 0.13, 0.20);
    place(mirror, side * 1.04, 1.21, -0.66);
    finish(mirror, paint);

    tube(
      "front-door-seam",
      [
        { x: side * 0.93, y: 0.53, z: -0.87 },
        { x: side * 1.025, y: 0.68, z: -0.85 },
        { x: side * 0.97, y: 0.81, z: -0.84 },
        { x: side * 0.96, y: 0.81, z: 0.38 }
      ],
      0.012,
      dark
    );
    tube(
      "rear-door-seam",
      [
        { x: side * 0.96, y: 0.81, z: 0.41 },
        { x: side * 1.03, y: 0.68, z: 0.43 },
        { x: side * 0.94, y: 0.53, z: 0.45 },
        { x: side * 0.93, y: 0.53, z: 1.03 }
      ],
      0.012,
      dark
    );

    const doorHandle = createBox(engine, { width: 0.025, height: 0.035, depth: 0.27 });
    place(doorHandle, side * 0.955, 0.81, 0.47);
    finish(doorHandle, rim);
  }

  const grille = createBox(engine, { width: 0.92, height: 0.20, depth: 0.055 });
  place(grille, 0, 0.57, -2.275);
  finish(grille, dark);

  const frontBumper = createBox(engine, { width: 1.48, height: 0.09, depth: 0.11 });
  place(frontBumper, 0, 0.39, -2.19);
  finish(frontBumper, dark);

  const rearBumper = createBox(engine, { width: 1.42, height: 0.10, depth: 0.10 });
  place(rearBumper, 0, 0.42, 2.20);
  finish(rearBumper, dark);

  for (const side of [-1, 1]) {
    const lamp = createBox(engine, { width: 0.43, height: 0.16, depth: 0.065 });
    place(lamp, side * 0.60, 0.70, -2.16);
    lamp.rotation.x = -0.10;
    lamp.rotation.y = -side * 0.35;
    finish(lamp, headlight);

    const rearLamp = createBox(engine, { width: 0.43, height: 0.14, depth: 0.065 });
    place(rearLamp, side * 0.58, 0.70, 2.16);
    rearLamp.rotation.y = side * 0.35;
    finish(rearLamp, taillight);

    const exhaust = createCylinder(engine, {
      height: 0.18,
      diameterTop: 0.14,
      diameterBottom: 0.14,
      tessellation: 20
    });
    place(exhaust, side * 0.60, 0.32, 2.23);
    exhaust.rotation.x = Math.PI / 2;
    finish(exhaust, dark);
  }

  function wheel(name, side, z) {
    const wheelRoot = createTransformNode(name);
    setParent(wheelRoot, root);
    addToScene(scene, wheelRoot);

    const tire = createCylinder(engine, {
      height: 0.29,
      diameterTop: 0.90,
      diameterBottom: 0.90,
      tessellation: 36
    });
    tire.rotation.z = Math.PI / 2;
    finish(tire, rubber, wheelRoot);

    const sidewall = createTorus(engine, {
      diameter: 0.80,
      thickness: 0.09,
      tessellation: 36
    });
    place(sidewall, side * 0.155, 0, 0);
    sidewall.rotation.z = Math.PI / 2;
    finish(sidewall, rubber, wheelRoot);

    const disc = createCylinder(engine, {
      height: 0.025,
      diameterTop: 0.56,
      diameterBottom: 0.56,
      tessellation: 32
    });
    place(disc, side * 0.163, 0, 0);
    disc.rotation.z = Math.PI / 2;
    finish(disc, brake, wheelRoot);

    for (let i = 0; i < 6; i++) {
      const spoke = createBox(engine, { width: 0.035, height: 0.46, depth: 0.055 });
      place(spoke, side * 0.19, 0, 0);
      spoke.rotation.x = (i * Math.PI) / 3;
      finish(spoke, rim, wheelRoot);
    }

    const hub = createCylinder(engine, {
      height: 0.045,
      diameterTop: 0.18,
      diameterBottom: 0.18,
      tessellation: 24
    });
    place(hub, side * 0.205, 0, 0);
    hub.rotation.z = Math.PI / 2;
    finish(hub, rim, wheelRoot);

    const caliper = createBox(engine, { width: 0.045, height: 0.22, depth: 0.09 });
    place(caliper, side * 0.17, 0.02, -0.22);
    finish(caliper, brakeCaliper, wheelRoot);

    const contactShadow = createSphere(engine, { diameter: 1, segments: 18 });
    scale(contactShadow, 0.40, 0.012, 0.62);
    place(contactShadow, 0, -0.438, 0);
    finish(contactShadow, shadowMaterial, wheelRoot);

    // setParent preserves world coordinates, so move the assembled wheel last.
    place(wheelRoot, side * 1.02, 0.45, z);
  }

  wheel("front-left", -1, -1.55);
  wheel("front-right", 1, -1.55);
  wheel("rear-left", -1, 1.45);
  wheel("rear-right", 1, 1.45);

  const hoodAccent = tube(
    "hood-highlight",
    [
      { x: -0.54, y: 0.94, z: -1.70 },
      { x: 0, y: 1.03, z: -1.05 },
      { x: 0.54, y: 0.94, z: -1.70 }
    ],
    0.009,
    headlight
  );

  const rearStrip = createBox(engine, { width: 1.08, height: 0.035, depth: 0.035 });
  place(rearStrip, 0, 0.735, 2.235);
  finish(rearStrip, taillight);

  function narrowFactor() {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    return Math.max(1, 0.95 / aspect);
  }

  let previousFactor = narrowFactor();
  camera.radius = 7.5 * previousFactor;

  window.addEventListener("resize", () => {
    const nextFactor = narrowFactor();
    camera.radius *= nextFactor / previousFactor;
    previousFactor = nextFactor;
    resizeEngine(engine);
  });

  await registerScene(scene);
  await startEngine(engine);
}

main().catch(console.error);
