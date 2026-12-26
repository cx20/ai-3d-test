var createScene = function () {
  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.92, 0.55, 0.34, 1);
  var camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.17,
    10,
    new BABYLON.Vector3(0, 3.1, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 6.6;
  camera.upperRadiusLimit = 15;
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
  var hemi = new BABYLON.HemisphericLight("warmFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new BABYLON.Color3(1, 0.72, 0.55);
  hemi.groundColor = new BABYLON.Color3(0.52, 0.5, 0.48);
  var sun = new BABYLON.DirectionalLight("sunset", new BABYLON.Vector3(-0.5, -1, 0.35), scene);
  sun.position = new BABYLON.Vector3(-5, 9, -6);
  sun.intensity = 0.75;
  sun.diffuse = new BABYLON.Color3(1, 0.72, 0.45);
  var faceFill = new BABYLON.PointLight("faceFill", new BABYLON.Vector3(0, 4, -5), scene);
  faceFill.intensity = 0.4;
  faceFill.diffuse = new BABYLON.Color3(1, 0.55, 0.35);
  function mat(n, h, e) {
    var m = new BABYLON.StandardMaterial(n, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(h);
    m.specularColor = new BABYLON.Color3(0.38, 0.3, 0.24);
    if (e) m.emissiveColor = BABYLON.Color3.FromHexString(e);
    return m;
  }
  var snow = mat("snow", "#fff4df"),
    terra = mat("terracotta", "#b9412e"),
    cream = mat("cream", "#f8be72"),
    coal = mat("eyes", "#382327"),
    carrot = mat("carrot", "#ef782d"),
    green = mat("holly", "#2f7547");
  function s(n, d, p, m, sc) {
    var o = BABYLON.MeshBuilder.CreateSphere(n, { diameter: d, segments: 32 }, scene);
    o.position = p;
    o.material = m;
    if (sc) o.scaling = sc;
    return o;
  }
  function c(n, h, d, p, m, r) {
    var o = BABYLON.MeshBuilder.CreateCylinder(n, { height: h, diameter: d, tessellation: 32 }, scene);
    o.position = p;
    o.material = m;
    if (r) o.rotation = r;
    return o;
  }
  function t(n, d, th, p, m, r) {
    var o = BABYLON.MeshBuilder.CreateTorus(n, { diameter: d, thickness: th, tessellation: 32 }, scene);
    o.position = p;
    o.material = m;
    if (r) o.rotation = r;
    return o;
  }
  function tube(n, pts, rad, m) {
    var o = BABYLON.MeshBuilder.CreateTube(
      n,
      { path: pts, radius: rad, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL },
      scene
    );
    o.material = m;
    return o;
  }
  var floor = BABYLON.MeshBuilder.CreateGround("warmSnow", { width: 140, height: 40 }, scene);
  floor.material = mat("ground", "#d88957");
  var shadowMat = mat("contactShadow", "#7b3b37");
  shadowMat.alpha = 0.2;
  s(
    "contactShadow",
    3.7,
    new BABYLON.Vector3(0, 0.04, 0.22),
    shadowMat,
    new BABYLON.Vector3(1.15, 0.035, 0.72)
  );
  // A jaunty, oversized scarf creates a diagonal silhouette.
  s("body", 3.4, new BABYLON.Vector3(0, 1.7, 0), snow, new BABYLON.Vector3(1, 0.94, 0.9));
  s("head", 2.42, new BABYLON.Vector3(0, 4.25, 0), snow);
  t(
    "earBand",
    2.16,
    0.13,
    new BABYLON.Vector3(0, 4.48, 0),
    terra,
    new BABYLON.Vector3(Math.PI / 2, 0, 0)
  );
  s("earPadL", 0.77, new BABYLON.Vector3(-1.23, 4.38, -0.05), terra);
  s("earPadR", 0.77, new BABYLON.Vector3(1.23, 4.38, -0.05), terra);
  s("earWarmL", 0.3, new BABYLON.Vector3(-1.23, 4.38, -0.3), cream);
  s("earWarmR", 0.3, new BABYLON.Vector3(1.23, 4.38, -0.3), cream);
  c("scarfWrap", 0.34, 2.55, new BABYLON.Vector3(0, 3.28, 0), terra);
  tube(
    "scarfLong",
    [
      new BABYLON.Vector3(0.65, 3.25, -0.55),
      new BABYLON.Vector3(1.15, 2.65, -1.0),
      new BABYLON.Vector3(0.9, 1.55, -1.2),
      new BABYLON.Vector3(1.35, 1.1, -1.25)
    ],
    0.22,
    terra
  );
  s("eyeL", 0.2, new BABYLON.Vector3(-0.42, 4.42, -1.09), coal);
  s("eyeR", 0.2, new BABYLON.Vector3(0.42, 4.42, -1.09), coal);
  var nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { height: 0.85, diameterBottom: 0.2, diameterTop: 0.02, tessellation: 24 },
    scene
  );
  nose.position = new BABYLON.Vector3(0, 4.12, -1.25);
  nose.rotation = new BABYLON.Vector3(-Math.PI / 2, 0, 0);
  nose.material = carrot;
  // Happy cheeks and a curved smile.
  s("cheekL", 0.23, new BABYLON.Vector3(-0.72, 4.03, -1.08), cream);
  s("cheekR", 0.23, new BABYLON.Vector3(0.72, 4.03, -1.08), cream);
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
  [-0.42, 0, 0.42].forEach(function (x, i) {
    s("button" + i, 0.17, new BABYLON.Vector3(x, 2 - 0.04 * i, -1.5), terra);
  });
  tube(
    "armL",
    [
      new BABYLON.Vector3(-1.15, 2.1, 0),
      new BABYLON.Vector3(-2, 2.45, 0),
      new BABYLON.Vector3(-2.6, 2.95, 0)
    ],
    0.12,
    mat("twigL", "#6d3b23")
  );
  tube(
    "armR",
    [
      new BABYLON.Vector3(1.15, 2.1, 0),
      new BABYLON.Vector3(2.1, 2.45, 0),
      new BABYLON.Vector3(2.75, 2.25, 0)
    ],
    0.12,
    mat("twigR", "#6d3b23")
  );
  for (var j = 0; j < 5; j++) {
    s("berry" + j, 0.12, new BABYLON.Vector3(-0.36 + j * 0.18, 5.56, -0.15), green);
  }
  return scene;
};
