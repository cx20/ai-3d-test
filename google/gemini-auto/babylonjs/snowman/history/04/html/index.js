const createScene = () => {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.02, 0.04, 0.11, 1);

  // 星空の夜に合わせたフォグと環境光
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.022;
  scene.fogColor = new BABYLON.Color3(0.02, 0.04, 0.11);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    Math.PI / 2.25,
    8.2,
    new BABYLON.Vector3(0, 1.85, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 3.2;
  camera.upperRadiusLimit = 18;
  camera.wheelPrecision = 25;
  camera.panningSensibility = 0;

  // ライティング（月光・星空の環境光 + ランタンの暖色ポイントライト）
  const hemiLight = new BABYLON.HemisphericLight(
    "hemiLight",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  hemiLight.intensity = 0.35;
  hemiLight.diffuse = new BABYLON.Color3(0.45, 0.62, 0.95);
  hemiLight.groundColor = new BABYLON.Color3(0.12, 0.16, 0.28);

  const moonLight = new BABYLON.DirectionalLight(
    "moonLight",
    new BABYLON.Vector3(-0.6, -1, -0.5),
    scene
  );
  moonLight.position = new BABYLON.Vector3(8, 12, 6);
  moonLight.intensity = 0.55;
  moonLight.diffuse = new BABYLON.Color3(0.65, 0.78, 1.0);

  // マテリアル作成
  const makeMat = (name, diffuse, emissive = null, specular = 0.2) => {
    const mat = new BABYLON.StandardMaterial(name, scene);
    mat.diffuseColor = diffuse;
    if (emissive) mat.emissiveColor = emissive;
    mat.specularColor = new BABYLON.Color3(specular, specular, specular);
    return mat;
  };

  const snowMat = makeMat(
    "snowMat",
    new BABYLON.Color3(0.92, 0.95, 1.0),
    new BABYLON.Color3(0.03, 0.05, 0.09),
    0.25
  );
  const groundMat = makeMat(
    "groundMat",
    new BABYLON.Color3(0.82, 0.89, 0.98),
    new BABYLON.Color3(0.02, 0.03, 0.07),
    0.1
  );
  const navyHatMat = makeMat(
    "navyHatMat",
    new BABYLON.Color3(0.06, 0.12, 0.32),
    new BABYLON.Color3(0.01, 0.02, 0.06),
    0.45
  );
  const ribbonMat = makeMat(
    "ribbonMat",
    new BABYLON.Color3(0.15, 0.32, 0.65),
    new BABYLON.Color3(0.01, 0.03, 0.08),
    0.35
  );
  const scarfMat = makeMat(
    "scarfMat",
    new BABYLON.Color3(0.95, 0.38, 0.08),
    new BABYLON.Color3(0.08, 0.02, 0.0),
    0.2
  );
  const coalMat = makeMat(
    "coalMat",
    new BABYLON.Color3(0.06, 0.06, 0.08),
    null,
    0.5
  );
  const carrotMat = makeMat(
    "carrotMat",
    new BABYLON.Color3(0.96, 0.42, 0.06),
    new BABYLON.Color3(0.05, 0.015, 0.0),
    0.25
  );
  const branchMat = makeMat(
    "branchMat",
    new BABYLON.Color3(0.28, 0.17, 0.1),
    null,
    0.1
  );
  const lanternMetalMat = makeMat(
    "lanternMetalMat",
    new BABYLON.Color3(0.14, 0.15, 0.18),
    null,
    0.6
  );
  const lanternGlowMat = makeMat(
    "lanternGlowMat",
    new BABYLON.Color3(1.0, 0.78, 0.35),
    new BABYLON.Color3(1.0, 0.65, 0.18),
    0.1
  );

  // 雪原
  const ground = BABYLON.MeshBuilder.CreateGround(
    "ground",
    { width: 45, height: 45, subdivisions: 24 },
    scene
  );
  ground.material = groundMat;

  // 雪だるま本体
  const snowman = new BABYLON.TransformNode("snowman", scene);

  const lowerBody = BABYLON.MeshBuilder.CreateSphere(
    "lowerBody",
    { diameter: 2.3, segments: 28 },
    scene
  );
  lowerBody.position.y = 1.05;
  lowerBody.scaling.y = 0.92;
  lowerBody.material = snowMat;
  lowerBody.parent = snowman;

  const midBody = BABYLON.MeshBuilder.CreateSphere(
    "midBody",
    { diameter: 1.65, segments: 28 },
    scene
  );
  midBody.position.y = 2.48;
  midBody.scaling.y = 0.95;
  midBody.material = snowMat;
  midBody.parent = snowman;

  const head = BABYLON.MeshBuilder.CreateSphere(
    "head",
    { diameter: 1.18, segments: 28 },
    scene
  );
  head.position.y = 3.56;
  head.material = snowMat;
  head.parent = snowman;

  // 黒い目
  [-0.21, 0.21].forEach((x, idx) => {
    const eye = BABYLON.MeshBuilder.CreateSphere(
      `eye_${idx}`,
      { diameter: 0.14, segments: 14 },
      scene
    );
    eye.position = new BABYLON.Vector3(x, 3.68, -0.52);
    eye.parent = snowman;
    eye.material = coalMat;
  });

  // 胸元の黒いボタン
  [2.72, 2.45, 2.18].forEach((y, idx) => {
    const button = BABYLON.MeshBuilder.CreateSphere(
      `button_${idx}`,
      { diameter: 0.13, segments: 12 },
      scene
    );
    button.position = new BABYLON.Vector3(0, y, -0.81 - (idx === 1 ? 0.02 : -0.02));
    button.parent = snowman;
    button.material = coalMat;
  });

  // にんじんの鼻（円錐は diameterTop: 0）
  const nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { diameterTop: 0, diameterBottom: 0.18, height: 0.68, tessellation: 16 },
    scene
  );
  nose.rotation.x = -Math.PI / 2;
  nose.position = new BABYLON.Vector3(0, 3.54, -0.84);
  nose.material = carrotMat;
  nose.parent = snowman;

  // 紺のシルクハット
  const hatGroup = new BABYLON.TransformNode("hatGroup", scene);
  hatGroup.position = new BABYLON.Vector3(0, 4.05, 0);
  hatGroup.rotation.z = -0.08;
  hatGroup.parent = snowman;

  const hatBrim = BABYLON.MeshBuilder.CreateCylinder(
    "hatBrim",
    { diameter: 1.52, height: 0.09, tessellation: 28 },
    scene
  );
  hatBrim.material = navyHatMat;
  hatBrim.parent = hatGroup;

  const hatCrown = BABYLON.MeshBuilder.CreateCylinder(
    "hatCrown",
    { diameter: 0.92, height: 0.88, tessellation: 28 },
    scene
  );
  hatCrown.position.y = 0.46;
  hatCrown.material = navyHatMat;
  hatCrown.parent = hatGroup;

  const hatRibbon = BABYLON.MeshBuilder.CreateCylinder(
    "hatRibbon",
    { diameter: 0.95, height: 0.16, tessellation: 28 },
    scene
  );
  hatRibbon.position.y = 0.11;
  hatRibbon.material = ribbonMat;
  hatRibbon.parent = hatGroup;

  // オレンジのマフラー
  const scarfRing = BABYLON.MeshBuilder.CreateTorus(
    "scarfRing",
    { diameter: 1.24, thickness: 0.24, tessellation: 28 },
    scene
  );
  scarfRing.rotation.x = Math.PI / 2 - 0.08;
  scarfRing.position = new BABYLON.Vector3(0, 3.04, 0);
  scarfRing.material = scarfMat;
  scarfRing.parent = snowman;

  const scarfTail1 = BABYLON.MeshBuilder.CreateBox(
    "scarfTail1",
    { width: 0.34, height: 0.95, depth: 0.12 },
    scene
  );
  scarfTail1.position = new BABYLON.Vector3(-0.26, 2.58, -0.58);
  scarfTail1.rotation.set(0.18, 0.22, -0.14);
  scarfTail1.material = scarfMat;
  scarfTail1.parent = snowman;

  const scarfTail2 = BABYLON.MeshBuilder.CreateBox(
    "scarfTail2",
    { width: 0.3, height: 0.72, depth: 0.11 },
    scene
  );
  scarfTail2.position = new BABYLON.Vector3(-0.54, 2.66, -0.52);
  scarfTail2.rotation.set(0.24, 0.38, -0.42);
  scarfTail2.material = scarfMat;
  scarfTail2.parent = snowman;

  // 枝の腕（左右＋小枝）
  const buildArm = (side) => {
    const armRoot = new BABYLON.TransformNode(`arm_${side}`, scene);
    armRoot.position = new BABYLON.Vector3(side * 0.72, 2.6, 0);
    armRoot.parent = snowman;

    const mainBranch = BABYLON.MeshBuilder.CreateCylinder(
      `mainBranch_${side}`,
      { diameterTop: 0.05, diameterBottom: 0.12, height: 1.45, tessellation: 10 },
      scene
    );
    mainBranch.position = new BABYLON.Vector3(side * 0.65, 0.28, -0.05);
    mainBranch.rotation.z = -side * 1.18;
    mainBranch.material = branchMat;
    mainBranch.parent = armRoot;

    const twig1 = BABYLON.MeshBuilder.CreateCylinder(
      `twig1_${side}`,
      { diameterTop: 0.025, diameterBottom: 0.06, height: 0.45, tessellation: 8 },
      scene
    );
    twig1.position = new BABYLON.Vector3(side * 1.05, 0.62, -0.08);
    twig1.rotation.z = -side * 0.65;
    twig1.material = branchMat;
    twig1.parent = armRoot;

    const twig2 = BABYLON.MeshBuilder.CreateCylinder(
      `twig2_${side}`,
      { diameterTop: 0.02, diameterBottom: 0.05, height: 0.36, tessellation: 8 },
      scene
    );
    twig2.position = new BABYLON.Vector3(side * 1.25, 0.44, 0.08);
    twig2.rotation.set(0.4, 0, -side * 1.45);
    twig2.material = branchMat;
    twig2.parent = armRoot;
  };
  buildArm(-1);
  buildArm(1);

  // 足元に暖かく光るランタン
  const lantern = new BABYLON.TransformNode("lantern", scene);
  lantern.position = new BABYLON.Vector3(1.55, 0, -0.75);

  const lanternBase = BABYLON.MeshBuilder.CreateCylinder(
    "lanternBase",
    { diameter: 0.56, height: 0.1, tessellation: 6 },
    scene
  );
  lanternBase.position.y = 0.05;
  lanternBase.material = lanternMetalMat;
  lanternBase.parent = lantern;

  const lanternCore = BABYLON.MeshBuilder.CreateCylinder(
    "lanternCore",
    { diameter: 0.4, height: 0.56, tessellation: 6 },
    scene
  );
  lanternCore.position.y = 0.38;
  lanternCore.material = lanternGlowMat;
  lanternCore.parent = lantern;

  const lanternCap = BABYLON.MeshBuilder.CreateCylinder(
    "lanternCap",
    { diameterTop: 0.12, diameterBottom: 0.64, height: 0.24, tessellation: 6 },
    scene
  );
  lanternCap.position.y = 0.78;
  lanternCap.material = lanternMetalMat;
  lanternCap.parent = lantern;

  const lanternHandle = BABYLON.MeshBuilder.CreateTorus(
    "lanternHandle",
    { diameter: 0.26, thickness: 0.035, tessellation: 16 },
    scene
  );
  lanternHandle.position.y = 0.96;
  lanternHandle.material = lanternMetalMat;
  lanternHandle.parent = lantern;

  const lanternLight = new BABYLON.PointLight(
    "lanternLight",
    new BABYLON.Vector3(1.55, 0.45, -0.75),
    scene
  );
  lanternLight.diffuse = new BABYLON.Color3(1.0, 0.68, 0.28);
  lanternLight.specular = new BABYLON.Color3(1.0, 0.75, 0.4);
  lanternLight.intensity = 18;
  lanternLight.range = 11;

  // 星空（立体球の星をドーム状に配置）
  const starMat = makeMat(
    "starMat",
    new BABYLON.Color3(1, 1, 1),
    new BABYLON.Color3(0.95, 0.97, 1.0),
    0
  );
  const starCount = 260;
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.46);
    const radius = 19 + Math.random() * 8;
    const star = BABYLON.MeshBuilder.CreateSphere(
      `star_${i}`,
      { diameter: 0.06 + Math.random() * 0.11, segments: 6 },
      scene
    );
    star.position = new BABYLON.Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) + 1.2,
      radius * Math.sin(phi) * Math.sin(theta)
    );
    star.material = starMat;
  }

  // ランタンのゆらぎ演出
  let t = 0;
  scene.registerBeforeRender(() => {
    t += engine.getDeltaTime() * 0.004;
    lanternLight.intensity = 17.5 + Math.sin(t * 5.2) * 1.4 + Math.cos(t * 9.7) * 0.7;
  });

  return scene;
};
