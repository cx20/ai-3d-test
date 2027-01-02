function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.035, 0.045, 0.06, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -2.25,
    1.27,
    8.2,
    new BABYLON.Vector3(0, 0.82, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 4.5;
  camera.upperRadiusLimit = 14;
  camera.wheelPrecision = 18;
  camera.panningSensibility = 0;
  camera.inertia = 0.88;
  camera.minZ = 0.1;
  camera.maxZ = 100;

  const hemi = new BABYLON.HemisphericLight(
    "sky",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  hemi.intensity = 0.85;
  hemi.groundColor = new BABYLON.Color3(0.12, 0.14, 0.18);

  const key = new BABYLON.DirectionalLight(
    "key",
    new BABYLON.Vector3(-0.7, -1.3, 0.8),
    scene
  );
  key.position = new BABYLON.Vector3(4, 7, -5);
  key.intensity = 3.2;

  const rimLight = new BABYLON.DirectionalLight(
    "rim",
    new BABYLON.Vector3(0.8, -0.6, -1),
    scene
  );
  rimLight.position = new BABYLON.Vector3(-4, 4, 5);
  rimLight.intensity = 1.6;

  const frontFill = new BABYLON.PointLight(
    "frontFill",
    new BABYLON.Vector3(0, 2.5, -6),
    scene
  );
  frontFill.intensity = 45;
  frontFill.range = 12;
  frontFill.diffuse = new BABYLON.Color3(0.72, 0.84, 1);

  const makePbr = (name, color, metallic, roughness) => {
    const material = new BABYLON.PBRMaterial(name, scene);
    material.albedoColor = color;
    material.metallic = metallic;
    material.roughness = roughness;
    return material;
  };

  const paint = makePbr(
    "paint",
    new BABYLON.Color3(0.055, 0.31, 0.78),
    0.62,
    0.2
  );
  paint.clearCoat.isEnabled = true;
  paint.clearCoat.intensity = 1;
  paint.clearCoat.roughness = 0.07;

  const paintDark = makePbr(
    "paintDark",
    new BABYLON.Color3(0.018, 0.075, 0.2),
    0.48,
    0.24
  );
  const glass = makePbr(
    "glass",
    new BABYLON.Color3(0.025, 0.105, 0.16),
    0.25,
    0.09
  );
  glass.alpha = 0.72;
  glass.transparencyMode = BABYLON.PBRMaterial.PBRMATERIAL_ALPHABLEND;
  glass.clearCoat.isEnabled = true;
  glass.clearCoat.intensity = 0.8;

  const rubber = makePbr(
    "rubber",
    new BABYLON.Color3(0.012, 0.014, 0.018),
    0.02,
    0.78
  );
  const tread = makePbr(
    "tread",
    new BABYLON.Color3(0.025, 0.028, 0.034),
    0,
    0.9
  );
  const black = makePbr(
    "black",
    new BABYLON.Color3(0.006, 0.008, 0.012),
    0.18,
    0.36
  );
  const trim = makePbr(
    "trim",
    new BABYLON.Color3(0.035, 0.045, 0.055),
    0.72,
    0.24
  );
  const chrome = makePbr(
    "chrome",
    new BABYLON.Color3(0.52, 0.58, 0.66),
    0.94,
    0.14
  );
  const brake = makePbr(
    "brake",
    new BABYLON.Color3(0.22, 0.24, 0.27),
    0.78,
    0.34
  );
  const caliper = makePbr(
    "caliper",
    new BABYLON.Color3(0.8, 0.055, 0.025),
    0.35,
    0.28
  );

  const headlamp = makePbr(
    "headlamp",
    new BABYLON.Color3(0.72, 0.88, 1),
    0.12,
    0.12
  );
  headlamp.emissiveColor = new BABYLON.Color3(0.68, 0.82, 1);

  const tailLamp = makePbr(
    "tailLamp",
    new BABYLON.Color3(0.8, 0.015, 0.018),
    0.18,
    0.18
  );
  tailLamp.emissiveColor = new BABYLON.Color3(1, 0.015, 0.01);

  const loft = (name, stations, material, segments = 32) => {
    const positions = [];
    const indices = [];

    for (const station of stations) {
      const centerY = (station.bottom + station.top) * 0.5;
      const height = (station.top - station.bottom) * 0.5;
      for (let j = 0; j < segments; j++) {
        const angle = (j / segments) * Math.PI * 2;
        const sine = Math.sin(angle);
        const cosine = Math.cos(angle);
        const shapedY =
          Math.sign(sine) * Math.pow(Math.abs(sine), 2 / station.power);
        positions.push(
          cosine * station.width,
          centerY + shapedY * height,
          station.z
        );
      }
    }

    for (let i = 0; i < stations.length - 1; i++) {
      for (let j = 0; j < segments; j++) {
        const next = (j + 1) % segments;
        const a = i * segments + j;
        const b = i * segments + next;
        const c = (i + 1) * segments + j;
        const d = (i + 1) * segments + next;
        indices.push(a, b, c, b, d, c);
      }
    }

    const frontCenter = positions.length / 3;
    const front = stations[0];
    positions.push(0, (front.bottom + front.top) * 0.5, front.z);
    for (let j = 0; j < segments; j++) {
      indices.push(frontCenter, (j + 1) % segments, j);
    }

    const rearCenter = positions.length / 3;
    const rear = stations[stations.length - 1];
    positions.push(0, (rear.bottom + rear.top) * 0.5, rear.z);
    const offset = (stations.length - 1) * segments;
    for (let j = 0; j < segments; j++) {
      indices.push(rearCenter, offset + j, offset + ((j + 1) % segments));
    }

    const mesh = new BABYLON.Mesh(name, scene);
    const normals = [];
    const vertexData = new BABYLON.VertexData();
    // Babylon.js の左手系で車体と窓の外側が表を向くようにする。
    indices.reverse();
    BABYLON.VertexData.ComputeNormals(positions, indices, normals);
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;
    vertexData.applyToMesh(mesh);
    mesh.material = material;
    return mesh;
  };

  const body = loft(
    "body",
    [
      { z: -2.34, width: 0.57, bottom: 0.59, top: 0.96, power: 2.8 },
      { z: -2.2, width: 0.77, bottom: 0.47, top: 1.16, power: 3.1 },
      { z: -1.9, width: 0.87, bottom: 0.43, top: 1.27, power: 3.25 },
      { z: -1.45, width: 0.9, bottom: 0.42, top: 1.29, power: 3.2 },
      { z: -0.75, width: 0.88, bottom: 0.43, top: 1.22, power: 3.35 },
      { z: 0, width: 0.86, bottom: 0.44, top: 1.2, power: 3.4 },
      { z: 0.8, width: 0.87, bottom: 0.43, top: 1.22, power: 3.35 },
      { z: 1.42, width: 0.9, bottom: 0.43, top: 1.31, power: 3.15 },
      { z: 1.9, width: 0.87, bottom: 0.47, top: 1.27, power: 3.1 },
      { z: 2.2, width: 0.75, bottom: 0.55, top: 1.12, power: 2.9 },
      { z: 2.3, width: 0.58, bottom: 0.61, top: 1.02, power: 2.8 }
    ],
    paint,
    40
  );

  loft(
    "glassCabin",
    [
      { z: -0.98, width: 0.69, bottom: 1.08, top: 1.23, power: 2.3 },
      { z: -0.78, width: 0.74, bottom: 1.1, top: 1.43, power: 2.45 },
      { z: -0.48, width: 0.7, bottom: 1.12, top: 1.73, power: 2.65 },
      { z: -0.18, width: 0.66, bottom: 1.12, top: 1.87, power: 2.8 },
      { z: 0.55, width: 0.66, bottom: 1.12, top: 1.89, power: 2.8 },
      { z: 0.9, width: 0.68, bottom: 1.11, top: 1.8, power: 2.65 },
      { z: 1.25, width: 0.75, bottom: 1.1, top: 1.51, power: 2.35 },
      { z: 1.43, width: 0.72, bottom: 1.08, top: 1.28, power: 2.2 }
    ],
    glass,
    40
  );

  loft(
    "roof",
    [
      { z: -0.5, width: 0.59, bottom: 1.7, top: 1.76, power: 2.8 },
      { z: -0.2, width: 0.64, bottom: 1.8, top: 1.9, power: 3 },
      { z: 0.65, width: 0.64, bottom: 1.8, top: 1.91, power: 3 },
      { z: 0.92, width: 0.6, bottom: 1.73, top: 1.81, power: 2.8 }
    ],
    paint,
    32
  );

  const box = (name, dimensions, position, material, parent) => {
    const mesh = BABYLON.MeshBuilder.CreateBox(
      name,
      {
        width: dimensions[0],
        height: dimensions[1],
        depth: dimensions[2]
      },
      scene
    );
    mesh.position = position;
    mesh.material = material;
    if (parent) {
      mesh.parent = parent;
    }
    return mesh;
  };

  const sphere = (name, scaling, position, material) => {
    const mesh = BABYLON.MeshBuilder.CreateSphere(
      name,
      { diameter: 1, segments: 24 },
      scene
    );
    mesh.scaling = new BABYLON.Vector3(...scaling);
    mesh.position = position;
    mesh.material = material;
    return mesh;
  };

  const beam = (name, start, end, thickness, material) => {
    const midpoint = BABYLON.Vector3.Center(start, end);
    const length = BABYLON.Vector3.Distance(start, end);
    const mesh = box(
      name,
      [thickness, thickness, 1],
      midpoint,
      material
    );
    mesh.scaling.z = length;
    mesh.lookAt(end);
    return mesh;
  };

  const tube = (name, points, radius, material) => {
    const mesh = BABYLON.MeshBuilder.CreateTube(
      name,
      { path: points, radius, tessellation: 16 },
      scene
    );
    mesh.material = material;
    return mesh;
  };

  for (const side of [-1, 1]) {
    beam(
      "frontPillar",
      new BABYLON.Vector3(side * 0.69, 1.1, -0.88),
      new BABYLON.Vector3(side * 0.62, 1.77, -0.43),
      0.065,
      paint
    );
    beam(
      "centerPillar",
      new BABYLON.Vector3(side * 0.735, 1.12, 0.32),
      new BABYLON.Vector3(side * 0.635, 1.84, 0.32),
      0.075,
      paintDark
    );
    beam(
      "rearPillar",
      new BABYLON.Vector3(side * 0.7, 1.1, 1.3),
      new BABYLON.Vector3(side * 0.62, 1.78, 0.87),
      0.09,
      paint
    );

    tube(
      "sideWindowBase",
      [
        new BABYLON.Vector3(side * 0.755, 1.13, -0.84),
        new BABYLON.Vector3(side * 0.755, 1.13, 0.3),
        new BABYLON.Vector3(side * 0.75, 1.12, 1.28)
      ],
      0.028,
      trim
    );

    tube(
      "doorOutline",
      [
        new BABYLON.Vector3(side * 0.887, 1.12, -0.78),
        new BABYLON.Vector3(side * 0.875, 0.62, -0.66),
        new BABYLON.Vector3(side * 0.865, 0.55, 0.9),
        new BABYLON.Vector3(side * 0.89, 1.16, 1.02)
      ],
      0.012,
      paintDark
    );

    box(
      "doorHandle",
      [0.035, 0.045, 0.25],
      new BABYLON.Vector3(side * 0.895, 1.03, 0.68),
      chrome
    );

    box(
      "sideSkirt",
      [0.13, 0.11, 2.65],
      new BABYLON.Vector3(side * 0.78, 0.5, 0),
      paintDark
    );

    const mirrorStem = beam(
      "mirrorStem",
      new BABYLON.Vector3(side * 0.72, 1.28, -0.63),
      new BABYLON.Vector3(side * 1.02, 1.34, -0.62),
      0.045,
      trim
    );
    mirrorStem.material = trim;
    sphere(
      "mirrorShell",
      [0.25, 0.12, 0.18],
      new BABYLON.Vector3(side * 1.035, 1.36, -0.61),
      paint
    );
    sphere(
      "mirrorGlass",
      [0.012, 0.085, 0.14],
      new BABYLON.Vector3(side * 1.15, 1.36, -0.61),
      glass
    );
  }

  const wheelCenterY = 0.43;
  for (const side of [-1, 1]) {
    for (const axleZ of [-1.45, 1.45]) {
      const wheelX = side * 0.91;

      const tire = BABYLON.MeshBuilder.CreateCylinder(
        "tire",
        {
          height: 0.28,
          diameter: 0.86,
          tessellation: 48
        },
        scene
      );
      tire.position = new BABYLON.Vector3(
        wheelX,
        wheelCenterY,
        axleZ
      );
      tire.rotation.z = Math.PI / 2;
      tire.material = rubber;

      const sidewall = BABYLON.MeshBuilder.CreateTorus(
        "sidewall",
        {
          diameter: 0.69,
          thickness: 0.15,
          tessellation: 48
        },
        scene
      );
      sidewall.position = new BABYLON.Vector3(
        side * 1.045,
        wheelCenterY,
        axleZ
      );
      sidewall.rotation.z = Math.PI / 2;
      sidewall.material = rubber;

      const brakeDisc = BABYLON.MeshBuilder.CreateCylinder(
        "brakeDisc",
        {
          height: 0.025,
          diameter: 0.5,
          tessellation: 36
        },
        scene
      );
      brakeDisc.position = new BABYLON.Vector3(
        side * 1.062,
        wheelCenterY,
        axleZ
      );
      brakeDisc.rotation.z = Math.PI / 2;
      brakeDisc.material = brake;

      const rim = BABYLON.MeshBuilder.CreateTorus(
        "rim",
        {
          diameter: 0.53,
          thickness: 0.055,
          tessellation: 40
        },
        scene
      );
      rim.position = new BABYLON.Vector3(
        side * 1.08,
        wheelCenterY,
        axleZ
      );
      rim.rotation.z = Math.PI / 2;
      rim.material = chrome;

      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const spoke = box(
          "spoke",
          [0.038, 0.28, 0.045],
          new BABYLON.Vector3(
            side * 1.095,
            wheelCenterY + Math.cos(angle) * 0.135,
            axleZ + Math.sin(angle) * 0.135
          ),
          chrome
        );
        spoke.rotation.x = angle;
      }

      const hub = BABYLON.MeshBuilder.CreateCylinder(
        "hub",
        {
          height: 0.055,
          diameter: 0.13,
          tessellation: 32
        },
        scene
      );
      hub.position = new BABYLON.Vector3(
        side * 1.105,
        wheelCenterY,
        axleZ
      );
      hub.rotation.z = Math.PI / 2;
      hub.material = trim;

      const caliperBlock = box(
        "caliper",
        [0.055, 0.23, 0.075],
        new BABYLON.Vector3(
          side * 1.08,
          wheelCenterY + 0.18,
          axleZ + 0.13
        ),
        caliper
      );
      caliperBlock.rotation.x = -0.45;

      const archPoints = [];
      for (let i = 0; i <= 24; i++) {
        const angle = (i / 24) * Math.PI;
        archPoints.push(
          new BABYLON.Vector3(
            side * 0.905,
            wheelCenterY + Math.sin(angle) * 0.5,
            axleZ + Math.cos(angle) * 0.5
          )
        );
      }
      tube("wheelArch", archPoints, 0.025, paintDark);

      for (const grooveOffset of [-0.17, -0.085, 0, 0.085, 0.17]) {
        const groove = BABYLON.MeshBuilder.CreateTorus(
          "treadGroove",
          {
            diameter: 0.82,
            thickness: 0.009,
            tessellation: 40
          },
          scene
        );
        groove.position = new BABYLON.Vector3(
          wheelX + grooveOffset,
          wheelCenterY,
          axleZ
        );
        groove.rotation.z = Math.PI / 2;
        groove.material = tread;
      }
    }
  }

  for (const side of [-1, 1]) {
    sphere(
      "headlightHousing",
      [0.53, 0.18, 0.09],
      new BABYLON.Vector3(side * 0.58, 1.04, -2.19),
      trim
    );
    sphere(
      "headlight",
      [0.42, 0.105, 0.045],
      new BABYLON.Vector3(side * 0.58, 1.055, -2.245),
      headlamp
    );

    sphere(
      "tailLightHousing",
      [0.45, 0.13, 0.08],
      new BABYLON.Vector3(side * 0.59, 1.02, 2.18),
      trim
    );
    sphere(
      "tailLight",
      [0.35, 0.075, 0.04],
      new BABYLON.Vector3(side * 0.59, 1.03, 2.235),
      tailLamp
    );
  }

  box(
    "frontGrille",
    [1.02, 0.34, 0.055],
    new BABYLON.Vector3(0, 0.73, -2.25),
    black
  );
  for (const y of [0.62, 0.72, 0.82]) {
    box(
      "grilleBar",
      [0.93, 0.025, 0.06],
      new BABYLON.Vector3(0, y, -2.285),
      chrome
    );
  }

  sphere(
    "frontBumper",
    [1.72, 0.16, 0.1],
    new BABYLON.Vector3(0, 0.56, -2.23),
    paintDark
  );
  sphere(
    "rearBumper",
    [1.65, 0.17, 0.11],
    new BABYLON.Vector3(0, 0.58, 2.2),
    paintDark
  );

  box(
    "rearPanel",
    [1.15, 0.25, 0.05],
    new BABYLON.Vector3(0, 0.73, 2.25),
    black
  );
  box(
    "frontSplitter",
    [1.55, 0.06, 0.28],
    new BABYLON.Vector3(0, 0.43, -2.23),
    trim
  );
  box(
    "rearDiffuser",
    [1.5, 0.12, 0.34],
    new BABYLON.Vector3(0, 0.45, 2.18),
    trim
  );

  for (const side of [-1, 1]) {
    const exhaust = BABYLON.MeshBuilder.CreateCylinder(
      "exhaust",
      {
        height: 0.22,
        diameter: 0.14,
        tessellation: 24
      },
      scene
    );
    exhaust.position = new BABYLON.Vector3(
      side * 0.57,
      0.43,
      2.33
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.material = chrome;

    const exhaustCore = BABYLON.MeshBuilder.CreateCylinder(
      "exhaustCore",
      {
        height: 0.015,
        diameter: 0.105,
        tessellation: 24
      },
      scene
    );
    exhaustCore.position = new BABYLON.Vector3(
      side * 0.57,
      0.43,
      2.445
    );
    exhaustCore.rotation.x = Math.PI / 2;
    exhaustCore.material = black;
  }

  box(
    "underbody",
    [1.3, 0.11, 3.35],
    new BABYLON.Vector3(0, 0.4, 0),
    black
  );

  tube(
    "hoodLeftSeam",
    [
      new BABYLON.Vector3(-0.7, 1.16, -2.03),
      new BABYLON.Vector3(-0.66, 1.24, -1.35),
      new BABYLON.Vector3(-0.63, 1.22, -0.94)
    ],
    0.009,
    paintDark
  );
  tube(
    "hoodRightSeam",
    [
      new BABYLON.Vector3(0.7, 1.16, -2.03),
      new BABYLON.Vector3(0.66, 1.24, -1.35),
      new BABYLON.Vector3(0.63, 1.22, -0.94)
    ],
    0.009,
    paintDark
  );

  const groundMaterial = makePbr(
    "groundMaterial",
    new BABYLON.Color3(0.15, 0.17, 0.2),
    0.05,
    0.68
  );
  const ground = BABYLON.MeshBuilder.CreateGround(
    "ground",
    { width: 30, height: 30 },
    scene
  );
  ground.material = groundMaterial;
  ground.receiveShadows = true;

  const shadowGenerator = new BABYLON.ShadowGenerator(2048, key);
  shadowGenerator.usePercentageCloserFiltering = true;
  shadowGenerator.bias = 0.0008;
  shadowGenerator.normalBias = 0.025;
  shadowGenerator.darkness = 0.55;
  for (const mesh of scene.meshes) {
    if (mesh !== ground) {
      shadowGenerator.addShadowCaster(mesh);
    }
  }

  const glow = new BABYLON.GlowLayer("glow", scene);
  glow.intensity = 0.22;
  glow.addIncludedOnlyMesh(
    scene.getMeshByName("headlight")
  );

  let previousAspect = -1;
  scene.onBeforeRenderObservable.add(() => {
    const aspect = engine.getRenderWidth() / engine.getRenderHeight();
    if (Math.abs(aspect - previousAspect) < 0.001) {
      return;
    }
    previousAspect = aspect;
    const landscapeFov = 0.64;
    camera.fov =
      aspect < 1
        ? 2 * Math.atan(Math.tan(landscapeFov / 2) / aspect)
        : landscapeFov;
  });

  return scene;
}
