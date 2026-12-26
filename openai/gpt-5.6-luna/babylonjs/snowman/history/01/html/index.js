var createScene = function () {
  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.035, 0.07, 0.14, 1);

  var camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.18,
    10,
    new BABYLON.Vector3(0, 3.1, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 6.4;
  camera.upperRadiusLimit = 14;
  camera.lowerBetaLimit = 0.55;
  camera.upperBetaLimit = 1.45;
  camera.wheelPrecision = 55;
  camera.panningSensibility = 0;
  function syncFov() {
    camera.fovMode =
      engine.getAspectRatio(camera) < 1
        ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
        : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
  }
  syncFov();
  const resizeObserver = engine.onResizeObservable.add(syncFov);
  scene.onDisposeObservable.add(() => engine.onResizeObservable.remove(resizeObserver));

  var hemi = new BABYLON.HemisphericLight("moonFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new BABYLON.Color3(0.48, 0.62, 0.92);
  hemi.groundColor = new BABYLON.Color3(0.48, 0.55, 0.66);
  var key = new BABYLON.DirectionalLight("moonKey", new BABYLON.Vector3(-0.45, -1, 0.55), scene);
  key.position = new BABYLON.Vector3(5, 8, -6);
  key.intensity = 0.75;
  key.diffuse = new BABYLON.Color3(0.7, 0.84, 1);
  var faceFill = new BABYLON.PointLight("faceFill", new BABYLON.Vector3(0, 4, -5), scene);
  faceFill.intensity = 0.35;
  faceFill.diffuse = new BABYLON.Color3(0.55, 0.72, 1);

  function material(name, color, emissive) {
    var m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(color);
    m.specularColor = new BABYLON.Color3(0.32, 0.38, 0.5);
    m.specularPower = 64;
    if (emissive) m.emissiveColor = BABYLON.Color3.FromHexString(emissive);
    return m;
  }
  var snow = material("snow", "#f5fbff"),
    navy = material("midnightHat", "#122245"),
    blue = material("scarf", "#2d7dd2"),
    gold = material("gold", "#f5b642", "#6a3d09"),
    coal = material("coal", "#171d2b"),
    rose = material("nose", "#ff724c");
  function sphere(name, diameter, position, mat, scale) {
    var m = BABYLON.MeshBuilder.CreateSphere(name, { diameter: diameter, segments: 32 }, scene);
    m.position = position;
    if (scale) m.scaling = scale;
    m.material = mat;
    return m;
  }
  function cyl(name, height, diameter, position, mat, rot) {
    var m = BABYLON.MeshBuilder.CreateCylinder(
      name,
      { height: height, diameter: diameter, tessellation: 32 },
      scene
    );
    m.position = position;
    if (rot) m.rotation = rot;
    m.material = mat;
    return m;
  }
  function torus(name, diameter, thickness, position, mat, rot) {
    var m = BABYLON.MeshBuilder.CreateTorus(
      name,
      { diameter: diameter, thickness: thickness, tessellation: 32 },
      scene
    );
    m.position = position;
    if (rot) m.rotation = rot;
    m.material = mat;
    return m;
  }
  function tube(name, points, radius, mat) {
    var m = BABYLON.MeshBuilder.CreateTube(
      name,
      { path: points, radius: radius, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL },
      scene
    );
    m.material = mat;
    return m;
  }

  var floor = BABYLON.MeshBuilder.CreateGround("snowFloor", { width: 140, height: 40 }, scene);
  floor.material = material("floor", "#18305a");
  var shadowMat = material("contactShadow", "#071326");
  shadowMat.alpha = 0.22;
  var contact = sphere(
    "contactShadow",
    3.6,
    new BABYLON.Vector3(0, 0.035, 0.25),
    shadowMat,
    new BABYLON.Vector3(1.15, 0.035, 0.72)
  );
  var halo = sphere(
    "softMoon",
    1.85,
    new BABYLON.Vector3(-3.45, 5.55, 3),
    material("halo", "#778daf", "#ffdc92")
  );
  halo.scaling = new BABYLON.Vector3(1, 1, 0.08);
  sphere("body", 3.35, new BABYLON.Vector3(0, 1.72, 0), snow, new BABYLON.Vector3(1, 0.92, 0.92));
  sphere("head", 2.45, new BABYLON.Vector3(0, 4.25, 0), snow);
  cyl("hatTop", 0.9, 1.55, new BABYLON.Vector3(0, 5.82, 0), navy);
  cyl("hatBrim", 0.18, 2.3, new BABYLON.Vector3(0, 5.36, 0), navy);
  torus("hatBand", 1.62, 0.16, new BABYLON.Vector3(0, 5.55, 0), gold);
  cyl("scarf", 0.32, 2.5, new BABYLON.Vector3(0, 3.24, 0), blue);
  var tailScarf = tube(
    "scarfTail",
    [
      new BABYLON.Vector3(0.62, 3.2, -0.55),
      new BABYLON.Vector3(1.15, 2.65, -1.0),
      new BABYLON.Vector3(1.05, 1.95, -1.2)
    ],
    0.17,
    blue
  );
  sphere("eyeL", 0.22, new BABYLON.Vector3(-0.43, 4.43, -1.08), coal);
  sphere("eyeR", 0.22, new BABYLON.Vector3(0.43, 4.43, -1.08), coal);
  var nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { height: 0.9, diameterBottom: 0.23, diameterTop: 0.02, tessellation: 24 },
    scene
  );
  nose.position = new BABYLON.Vector3(0, 4.08, -1.23);
  nose.rotation = new BABYLON.Vector3(-Math.PI / 2, 0, 0);
  nose.material = rose;
  tube(
    "smile",
    [
      new BABYLON.Vector3(-0.36, 3.86, -1.14),
      new BABYLON.Vector3(-0.18, 3.72, -1.18),
      new BABYLON.Vector3(0, 3.68, -1.2),
      new BABYLON.Vector3(0.18, 3.72, -1.18),
      new BABYLON.Vector3(0.36, 3.86, -1.14)
    ],
    0.035,
    coal
  );
  [-0.48, 0, 0.48].forEach(function (x, i) {
    sphere("button" + i, 0.18, new BABYLON.Vector3(x, 1.95 - i * 0.03, -1.52), coal);
  });
  tube(
    "armL",
    [
      new BABYLON.Vector3(-1.2, 2.15, 0),
      new BABYLON.Vector3(-2.2, 2.58, 0),
      new BABYLON.Vector3(-2.8, 3.2, 0)
    ],
    0.12,
    material("woodL", "#5b321f")
  );
  tube(
    "armR",
    [
      new BABYLON.Vector3(1.2, 2.15, 0),
      new BABYLON.Vector3(2.25, 2.72, 0),
      new BABYLON.Vector3(2.75, 3.35, 0)
    ],
    0.12,
    material("woodR", "#5b321f")
  );
  for (var i = 0; i < 4; i++) {
    var star = sphere("spark" + i, 0.1, new BABYLON.Vector3(-3 + i * 2, 4.6 + (i % 2) * 1.4, 0.6), gold);
    star.material.emissiveColor = new BABYLON.Color3(1, 0.5, 0.08);
  }
  return scene;
};
