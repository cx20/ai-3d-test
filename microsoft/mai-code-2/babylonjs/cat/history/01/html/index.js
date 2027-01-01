function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color3(0.91, 0.95, 0.97);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    Math.PI / 2,
    Math.PI / 2 - 0.07,
    9.5,
    new BABYLON.Vector3(0, 2.65, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 6.5;
  camera.upperRadiusLimit = 15;
  camera.wheelPrecision = 45;
  camera.panningSensibility = 0;
  camera.minZ = 0.1;

  const mat = (name, diffuse, specular, power) => {
    const material = new BABYLON.StandardMaterial(name, scene);
    material.diffuseColor = diffuse;
    material.specularColor = specular;
    material.specularPower = power;
    return material;
  };

  const fur = mat(
    "fur",
    new BABYLON.Color3(0.92, 0.53, 0.22),
    new BABYLON.Color3(0.25, 0.18, 0.12),
    28
  );
  const lightFur = mat(
    "lightFur",
    new BABYLON.Color3(1.0, 0.84, 0.58),
    new BABYLON.Color3(0.2, 0.15, 0.1),
    24
  );
  const stripe = mat(
    "stripe",
    new BABYLON.Color3(0.56, 0.25, 0.1),
    new BABYLON.Color3(0.12, 0.07, 0.04),
    32
  );
  const pink = mat(
    "pink",
    new BABYLON.Color3(0.94, 0.46, 0.5),
    new BABYLON.Color3(0.18, 0.1, 0.1),
    18
  );
  const dark = mat(
    "dark",
    new BABYLON.Color3(0.035, 0.025, 0.035),
    new BABYLON.Color3(0.45, 0.45, 0.45),
    70
  );
  const iris = mat(
    "iris",
    new BABYLON.Color3(0.22, 0.58, 0.32),
    new BABYLON.Color3(0.4, 0.65, 0.45),
    90
  );
  const white = mat(
    "white",
    new BABYLON.Color3(1, 1, 0.96),
    new BABYLON.Color3(0.8, 0.8, 0.8),
    95
  );

  const castMeshes = [];

  const sphere = (name, position, scale, material) => {
    const mesh = BABYLON.MeshBuilder.CreateSphere(
      name,
      { diameter: 1, segments: 32 },
      scene
    );
    mesh.position.copyFrom(position);
    mesh.scaling.copyFrom(scale);
    mesh.material = material;
    castMeshes.push(mesh);
    return mesh;
  };

  sphere(
    "body",
    new BABYLON.Vector3(0, 1.9, -0.08),
    new BABYLON.Vector3(2.05, 2.9, 1.65),
    fur
  );
  sphere(
    "chest",
    new BABYLON.Vector3(0, 2.15, 0.78),
    new BABYLON.Vector3(1.18, 1.78, 0.28),
    lightFur
  );
  sphere(
    "head",
    new BABYLON.Vector3(0, 4.0, 0),
    new BABYLON.Vector3(2.8, 2.45, 2.0),
    fur
  );

  const ear = (name, x, rotationZ) => {
    const outer = BABYLON.MeshBuilder.CreateCylinder(
      name,
      {
        diameterTop: 0,
        diameterBottom: 1.36,
        height: 1.6,
        tessellation: 3
      },
      scene
    );
    outer.position.set(x, 5.06, -0.02);
    outer.scaling.z = 0.62;
    outer.rotation.z = rotationZ;
    outer.rotation.y = x < 0 ? -0.15 : 0.15;
    outer.material = fur;
    castMeshes.push(outer);

    const inner = BABYLON.MeshBuilder.CreateCylinder(
      name + "Inner",
      {
        diameterTop: 0,
        diameterBottom: 0.87,
        height: 1.08,
        tessellation: 3
      },
      scene
    );
    inner.position.set(x, 4.99, 0.39);
    inner.scaling.z = 0.28;
    inner.rotation.z = rotationZ;
    inner.rotation.y = x < 0 ? -0.15 : 0.15;
    inner.material = pink;
    castMeshes.push(inner);
  };

  ear("leftEar", -0.91, 0.17);
  ear("rightEar", 0.91, -0.17);

  sphere(
    "leftEye",
    new BABYLON.Vector3(-0.56, 4.2, 1.0),
    new BABYLON.Vector3(0.43, 0.55, 0.2),
    white
  );
  sphere(
    "rightEye",
    new BABYLON.Vector3(0.56, 4.2, 1.0),
    new BABYLON.Vector3(0.43, 0.55, 0.2),
    white
  );
  sphere(
    "leftIris",
    new BABYLON.Vector3(-0.5, 4.18, 1.13),
    new BABYLON.Vector3(0.28, 0.4, 0.1),
    iris
  );
  sphere(
    "rightIris",
    new BABYLON.Vector3(0.5, 4.18, 1.13),
    new BABYLON.Vector3(0.28, 0.4, 0.1),
    iris
  );
  sphere(
    "leftPupil",
    new BABYLON.Vector3(-0.49, 4.18, 1.19),
    new BABYLON.Vector3(0.115, 0.25, 0.06),
    dark
  );
  sphere(
    "rightPupil",
    new BABYLON.Vector3(0.49, 4.18, 1.19),
    new BABYLON.Vector3(0.115, 0.25, 0.06),
    dark
  );
  sphere(
    "leftEyeGlint",
    new BABYLON.Vector3(-0.57, 4.3, 1.235),
    new BABYLON.Vector3(0.09, 0.11, 0.035),
    white
  );
  sphere(
    "rightEyeGlint",
    new BABYLON.Vector3(0.43, 4.3, 1.235),
    new BABYLON.Vector3(0.09, 0.11, 0.035),
    white
  );

  sphere(
    "leftMuzzle",
    new BABYLON.Vector3(-0.32, 3.66, 0.99),
    new BABYLON.Vector3(0.66, 0.46, 0.4),
    lightFur
  );
  sphere(
    "rightMuzzle",
    new BABYLON.Vector3(0.32, 3.66, 0.99),
    new BABYLON.Vector3(0.66, 0.46, 0.4),
    lightFur
  );
  sphere(
    "nose",
    new BABYLON.Vector3(0, 3.81, 1.22),
    new BABYLON.Vector3(0.34, 0.22, 0.16),
    pink
  );
  sphere(
    "leftCheek",
    new BABYLON.Vector3(-0.9, 3.72, 0.91),
    new BABYLON.Vector3(0.28, 0.16, 0.08),
    pink
  );
  sphere(
    "rightCheek",
    new BABYLON.Vector3(0.9, 3.72, 0.91),
    new BABYLON.Vector3(0.28, 0.16, 0.08),
    pink
  );

  const tube = (name, points, radius, material) => {
    const curve = BABYLON.Curve3.CreateCatmullRomSpline(
      points,
      24,
      false
    );
    const mesh = BABYLON.MeshBuilder.CreateTube(
      name,
      {
        path: curve.getPoints(),
        radius,
        tessellation: 8,
        cap: BABYLON.Mesh.CAP_ALL
      },
      scene
    );
    mesh.material = material;
    castMeshes.push(mesh);
    return mesh;
  };

  tube(
    "leftSmile",
    [
      new BABYLON.Vector3(0, 3.67, 1.24),
      new BABYLON.Vector3(-0.16, 3.54, 1.22),
      new BABYLON.Vector3(-0.32, 3.53, 1.17)
    ],
    0.025,
    dark
  );
  tube(
    "rightSmile",
    [
      new BABYLON.Vector3(0, 3.67, 1.24),
      new BABYLON.Vector3(0.16, 3.54, 1.22),
      new BABYLON.Vector3(0.32, 3.53, 1.17)
    ],
    0.025,
    dark
  );

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 3; i++) {
      tube(
        "whisker",
        [
          new BABYLON.Vector3(side * 0.66, 3.68 - i * 0.11, 1.08),
          new BABYLON.Vector3(side * 1.16, 3.72 - i * 0.17, 1.14),
          new BABYLON.Vector3(side * 1.58, 3.69 - i * 0.23, 1.0)
        ],
        0.012,
        dark
      );
    }
  }

  const foreheadMarks = [
    [-0.34, 4.82, -0.32],
    [0, 4.94, 0],
    [0.34, 4.82, 0.32]
  ];
  foreheadMarks.forEach(([x, y, rotation], index) => {
    const mark = sphere(
      "foreheadStripe" + index,
      new BABYLON.Vector3(x, y, 0.88),
      new BABYLON.Vector3(0.16, 0.39, 0.08),
      stripe
    );
    mark.rotation.z = rotation;
  });

  for (const x of [-0.67, 0.67]) {
    sphere(
      "frontLeg",
      new BABYLON.Vector3(x, 0.85, 0.5),
      new BABYLON.Vector3(0.67, 1.5, 0.72),
      fur
    );
    sphere(
      "frontPaw",
      new BABYLON.Vector3(x, 0.24, 0.8),
      new BABYLON.Vector3(0.83, 0.48, 1.08),
      lightFur
    );
    for (const offset of [-0.21, 0.21]) {
      sphere(
        "toe",
        new BABYLON.Vector3(x + offset, 0.25, 1.3),
        new BABYLON.Vector3(0.16, 0.035, 0.07),
        stripe
      );
    }
  }

  sphere(
    "leftHaunch",
    new BABYLON.Vector3(-0.97, 0.84, -0.28),
    new BABYLON.Vector3(0.92, 1.25, 1.02),
    fur
  );
  sphere(
    "rightHaunch",
    new BABYLON.Vector3(0.97, 0.84, -0.28),
    new BABYLON.Vector3(0.92, 1.25, 1.02),
    fur
  );

  tube(
    "tail",
    [
      new BABYLON.Vector3(0.94, 1.18, -0.55),
      new BABYLON.Vector3(1.65, 1.22, -0.62),
      new BABYLON.Vector3(2.15, 1.78, -0.55),
      new BABYLON.Vector3(2.05, 2.5, -0.4),
      new BABYLON.Vector3(1.48, 2.83, -0.22),
      new BABYLON.Vector3(1.35, 3.02, -0.12)
    ],
    0.22,
    fur
  );
  sphere(
    "tailTip",
    new BABYLON.Vector3(1.35, 3.02, -0.12),
    new BABYLON.Vector3(0.48, 0.44, 0.48),
    lightFur
  );

  const groundMaterial = mat(
    "groundMaterial",
    new BABYLON.Color3(0.82, 0.9, 0.91),
    new BABYLON.Color3(0.08, 0.08, 0.08),
    8
  );
  const ground = BABYLON.MeshBuilder.CreateGround(
    "ground",
    { width: 18, height: 18 },
    scene
  );
  ground.material = groundMaterial;
  ground.receiveShadows = true;

  const ambient = new BABYLON.HemisphericLight(
    "ambient",
    new BABYLON.Vector3(-0.3, 1, 0.5),
    scene
  );
  ambient.diffuse = new BABYLON.Color3(0.88, 0.94, 1);
  ambient.groundColor = new BABYLON.Color3(0.48, 0.36, 0.3);
  ambient.intensity = 0.75;

  const keyLight = new BABYLON.DirectionalLight(
    "keyLight",
    new BABYLON.Vector3(-0.65, -1.0, 0.8),
    scene
  );
  keyLight.position = new BABYLON.Vector3(4, 8, -5);
  keyLight.diffuse = new BABYLON.Color3(1, 0.88, 0.72);
  keyLight.intensity = 1.35;

  const fill = new BABYLON.DirectionalLight(
    "fill",
    new BABYLON.Vector3(1, -0.5, 0.8),
    scene
  );
  fill.diffuse = new BABYLON.Color3(0.65, 0.78, 1);
  fill.intensity = 0.35;

  const shadows = new BABYLON.ShadowGenerator(2048, keyLight);
  shadows.useExponentialShadowMap = true;
  shadows.blurExponentialShadowMap = true;
  shadows.blurKernel = 32;
  castMeshes.forEach((mesh) => shadows.addShadowCaster(mesh));
  keyLight.shadowMinZ = 1;
  keyLight.shadowMaxZ = 30;

  return scene;
}
