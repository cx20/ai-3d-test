var createScene = function () {
  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.07, 0.12, 0.2, 1);
  var camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.19,
    10,
    new BABYLON.Vector3(0, 3.1, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 6.5;
  camera.upperRadiusLimit = 15;
  camera.lowerBetaLimit = 0.55;
  camera.upperBetaLimit = 1.46;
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
  var hemi = new BABYLON.HemisphericLight("carnivalFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new BABYLON.Color3(0.65, 0.75, 1);
  hemi.groundColor = new BABYLON.Color3(0.48, 0.55, 0.66);
  var key = new BABYLON.DirectionalLight("carnivalKey", new BABYLON.Vector3(-0.5, -1, 0.4), scene);
  key.position = new BABYLON.Vector3(-5, 8, -6);
  key.intensity = 0.75;
  key.diffuse = new BABYLON.Color3(1, 0.85, 0.7);
  var faceFill = new BABYLON.PointLight("faceFill", new BABYLON.Vector3(0, 4, -5), scene);
  faceFill.intensity = 0.4;
  faceFill.diffuse = new BABYLON.Color3(1, 0.75, 0.75);
  function mat(n, h, e) {
    var m = new BABYLON.StandardMaterial(n, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(h);
    m.specularColor = new BABYLON.Color3(0.42, 0.35, 0.46);
    m.specularPower = 80;
    if (e) m.emissiveColor = BABYLON.Color3.FromHexString(e);
    return m;
  }
  var snow = mat("snow", "#fffaff"),
    purple = mat("purple", "#6a3da8"),
    teal = mat("teal", "#22b7b0"),
    pink = mat("pink", "#f04f91", "#7b194b"),
    yellow = mat("yellow", "#ffd34e", "#7f5b13"),
    black = mat("black", "#20202c"),
    orange = mat("orange", "#f47b35");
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
  var floor = BABYLON.MeshBuilder.CreateGround("showFloor", { width: 140, height: 40 }, scene);
  floor.material = mat("floor", "#263d63");
  var shadowMat = mat("contactShadow", "#121b31");
  shadowMat.alpha = 0.2;
  s(
    "contactShadow",
    3.7,
    new BABYLON.Vector3(0, 0.04, 0.22),
    shadowMat,
    new BABYLON.Vector3(1.15, 0.035, 0.72)
  );
  // Showman snowman with a tall top hat, bow tie and floating spotlight stars.
  s("body", 3.4, new BABYLON.Vector3(0, 1.7, 0), snow, new BABYLON.Vector3(1, 0.93, 0.9));
  s("head", 2.42, new BABYLON.Vector3(0, 4.25, 0), snow);
  c("topHat", 1.0, 1.62, new BABYLON.Vector3(0, 5.82, 0), purple);
  c("hatBrim", 0.16, 2.45, new BABYLON.Vector3(0, 5.35, 0), purple);
  tor("hatRibbon", 1.65, 0.17, new BABYLON.Vector3(0, 5.65, 0), pink);
  // Bow tie and lapel give a distinctly theatrical silhouette.
  s("bowL", 0.85, new BABYLON.Vector3(-0.5, 3.08, -1.12), pink, new BABYLON.Vector3(1, 0.7, 0.28));
  s("bowR", 0.85, new BABYLON.Vector3(0.5, 3.08, -1.12), pink, new BABYLON.Vector3(1, 0.7, 0.28));
  s("bowKnot", 0.28, new BABYLON.Vector3(0, 3.08, -1.3), yellow);
  s("eyeL", 0.2, new BABYLON.Vector3(-0.43, 4.43, -1.08), black);
  s("eyeR", 0.2, new BABYLON.Vector3(0.43, 4.43, -1.08), black);
  var nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { height: 0.85, diameterBottom: 0.2, diameterTop: 0.02, tessellation: 24 },
    scene
  );
  nose.position = new BABYLON.Vector3(0, 4.1, -1.24);
  nose.rotation = new BABYLON.Vector3(-Math.PI / 2, 0, 0);
  nose.material = orange;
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
    black
  );
  [-0.45, 0, 0.45].forEach(function (x, i) {
    s("button" + i, 0.17, new BABYLON.Vector3(x, 1.95, -1.5), teal);
  });
  tube(
    "armL",
    [
      new BABYLON.Vector3(-1.2, 2.15, 0),
      new BABYLON.Vector3(-2.25, 2.7, 0),
      new BABYLON.Vector3(-2.7, 3.45, 0)
    ],
    0.12,
    purple
  );
  tube(
    "armR",
    [
      new BABYLON.Vector3(1.2, 2.15, 0),
      new BABYLON.Vector3(2.25, 2.7, 0),
      new BABYLON.Vector3(2.75, 3.35, 0)
    ],
    0.12,
    purple
  );
  // Rotating-looking stage marquee (static geometry, bright enough for a thumbnail).
  c("stagePlatform", 0.24, 8.3, new BABYLON.Vector3(0, 0.12, 1.2), purple);
  tor("stageRing", 7.2, 0.14, new BABYLON.Vector3(0, 0.28, 1.2), yellow);
  tor(
    "stageArch",
    7.3,
    0.16,
    new BABYLON.Vector3(0, 3.25, 2.25),
    pink,
    new BABYLON.Vector3(Math.PI / 2, 0, 0)
  );
  for (var i = 0; i < 10; i++) {
    var a = (i * Math.PI * 2) / 10;
    var p = s(
      "bulb" + i,
      0.16,
      new BABYLON.Vector3(Math.cos(a) * 3.5, 0.32, 1.2 + Math.sin(a) * 3.5),
      i % 2 ? yellow : pink
    );
    p.material.emissiveColor = p.material.diffuseColor;
  }
  c("curtainL", 5.2, 1.0, new BABYLON.Vector3(-4.2, 2.8, 2.3), pink);
  c("curtainR", 5.2, 1.0, new BABYLON.Vector3(4.2, 2.8, 2.3), pink);
  for (var j = 0; j < 6; j++) {
    var a2 = (j * Math.PI) / 3;
    var star = s(
      "confetti" + j,
      0.12,
      new BABYLON.Vector3(Math.cos(a2) * 3.4, 3.8 + (j % 2) * 1.1, 0.8),
      j % 2 ? teal : yellow
    );
    star.material.emissiveColor = star.material.diffuseColor;
  }
  return scene;
};
