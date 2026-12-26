var createScene = function () {
  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.015, 0.025, 0.055, 1);
  var camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.2,
    10,
    new BABYLON.Vector3(0, 3.1, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 6.5;
  camera.upperRadiusLimit = 15;
  camera.lowerBetaLimit = 0.55;
  camera.upperBetaLimit = 1.48;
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
  var hemi = new BABYLON.HemisphericLight("auroraFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new BABYLON.Color3(0.42, 0.7, 1);
  hemi.groundColor = new BABYLON.Color3(0.48, 0.54, 0.66);
  var cyan = new BABYLON.PointLight("cyanLight", new BABYLON.Vector3(-4, 5, -3), scene);
  cyan.diffuse = new BABYLON.Color3(0.1, 0.85, 1);
  cyan.intensity = 0.8;
  var pink = new BABYLON.PointLight("pinkLight", new BABYLON.Vector3(4, 4, -2), scene);
  pink.diffuse = new BABYLON.Color3(1, 0.15, 0.45);
  pink.intensity = 0.65;
  var faceFill = new BABYLON.PointLight("faceFill", new BABYLON.Vector3(0, 4, -5), scene);
  faceFill.diffuse = new BABYLON.Color3(0.35, 0.7, 1);
  faceFill.intensity = 0.45;
  function mat(n, h, e) {
    var m = new BABYLON.StandardMaterial(n, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(h);
    m.specularColor = new BABYLON.Color3(0.4, 0.5, 0.65);
    m.specularPower = 72;
    if (e) m.emissiveColor = BABYLON.Color3.FromHexString(e);
    return m;
  }
  var snow = mat("snow", "#eafaff"),
    violet = mat("violet", "#582b88", "#24113b"),
    cyanM = mat("cyan", "#45e7ed", "#087d91"),
    pinkM = mat("pink", "#ff4b9b", "#7b164e"),
    black = mat("black", "#10172b"),
    orange = mat("nose", "#ff8a32");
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
  function tor(n, d, th, p, m, r) {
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
  var floor = BABYLON.MeshBuilder.CreateGround("ice", { width: 140, height: 40 }, scene);
  floor.material = mat("iceMat", "#101d3c", "#071329");
  var shadowMat = mat("contactShadow", "#050b1b");
  shadowMat.alpha = 0.22;
  s(
    "contactShadow",
    3.7,
    new BABYLON.Vector3(0, 0.04, 0.22),
    shadowMat,
    new BABYLON.Vector3(1.15, 0.035, 0.72)
  );
  // Futuristic snow-robot with luminous rings and antennae.
  s("body", 3.4, new BABYLON.Vector3(0, 1.7, 0), snow, new BABYLON.Vector3(1, 0.95, 0.9));
  s("head", 2.4, new BABYLON.Vector3(0, 4.23, 0), snow);
  tor("neckGlow", 2.4, 0.16, new BABYLON.Vector3(0, 3.3, 0), cyanM);
  tor("bodyGlow", 3.08, 0.12, new BABYLON.Vector3(0, 1.72, 0), pinkM);
  c("helmet", 0.24, 2.48, new BABYLON.Vector3(0, 5.2, 0), violet);
  tor("helmetRim", 2.45, 0.16, new BABYLON.Vector3(0, 5.12, 0), cyanM);
  s("antenna", 0.18, new BABYLON.Vector3(0, 6.25, 0), pinkM);
  c("antennaStem", 0.9, 0.07, new BABYLON.Vector3(0, 5.78, 0), cyanM);
  // Visor-like eyes.
  s("eyeL", 0.28, new BABYLON.Vector3(-0.45, 4.4, -1.13), cyanM);
  s("eyeR", 0.28, new BABYLON.Vector3(0.45, 4.4, -1.13), cyanM);
  s("pupilL", 0.12, new BABYLON.Vector3(-0.45, 4.4, -1.28), black);
  s("pupilR", 0.12, new BABYLON.Vector3(0.45, 4.4, -1.28), black);
  var nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { height: 0.7, diameterBottom: 0.18, diameterTop: 0.02, tessellation: 24 },
    scene
  );
  nose.position = new BABYLON.Vector3(0, 4.03, -1.23);
  nose.rotation = new BABYLON.Vector3(-Math.PI / 2, 0, 0);
  nose.material = orange;
  tube(
    "smile",
    [
      new BABYLON.Vector3(-0.34, 3.84, -1.15),
      new BABYLON.Vector3(-0.17, 3.72, -1.19),
      new BABYLON.Vector3(0, 3.68, -1.21),
      new BABYLON.Vector3(0.17, 3.72, -1.19),
      new BABYLON.Vector3(0.34, 3.84, -1.15)
    ],
    0.03,
    black
  );
  [-0.45, 0, 0.45].forEach(function (x, i) {
    s("power" + i, 0.2, new BABYLON.Vector3(x, 1.95, -1.52), i === 1 ? pinkM : cyanM);
  });
  tube(
    "armL",
    [
      new BABYLON.Vector3(-1.2, 2.1, 0),
      new BABYLON.Vector3(-2.25, 2.6, 0),
      new BABYLON.Vector3(-2.75, 3.2, 0)
    ],
    0.11,
    violet
  );
  tube(
    "armR",
    [
      new BABYLON.Vector3(1.2, 2.1, 0),
      new BABYLON.Vector3(2.25, 2.65, 0),
      new BABYLON.Vector3(2.75, 3.25, 0)
    ],
    0.11,
    violet
  );
  for (var i = 0; i < 7; i++) {
    var p = s(
      "star" + i,
      0.09,
      new BABYLON.Vector3(-3.5 + (i % 4) * 2.2, 2.5 + Math.floor(i / 4) * 2.4, 0.8),
      i % 2 ? cyanM : pinkM
    );
    p.material.emissiveColor = p.material.diffuseColor;
  }
  return scene;
};
