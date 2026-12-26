var createScene = function () {
  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.11, 0.2, 0.17, 1);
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
  var hemi = new BABYLON.HemisphericLight("forestFill", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.72;
  hemi.diffuse = new BABYLON.Color3(0.62, 0.82, 0.7);
  hemi.groundColor = new BABYLON.Color3(0.48, 0.55, 0.5);
  var key = new BABYLON.DirectionalLight("forestSun", new BABYLON.Vector3(-0.4, -1, 0.5), scene);
  key.position = new BABYLON.Vector3(-5, 8, -6);
  key.intensity = 0.75;
  key.diffuse = new BABYLON.Color3(0.9, 1, 0.8);
  var faceFill = new BABYLON.PointLight("faceFill", new BABYLON.Vector3(0, 4, -5), scene);
  faceFill.intensity = 0.4;
  faceFill.diffuse = new BABYLON.Color3(0.7, 1, 0.75);
  function mat(n, h, e) {
    var m = new BABYLON.StandardMaterial(n, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(h);
    m.specularColor = new BABYLON.Color3(0.3, 0.35, 0.28);
    if (e) m.emissiveColor = BABYLON.Color3.FromHexString(e);
    return m;
  }
  var snow = mat("snow", "#f7fff8"),
    red = mat("coat", "#bd3e38"),
    green = mat("green", "#315d43"),
    brown = mat("wood", "#61391f"),
    gold = mat("gold", "#e5b84b", "#6d4310"),
    coal = mat("coal", "#1b211d"),
    carrot = mat("carrot", "#ef7737");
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
  var floor = BABYLON.MeshBuilder.CreateGround("forestFloor", { width: 140, height: 40 }, scene);
  floor.material = mat("mossSnow", "#92b28b");
  var shadowMat = mat("contactShadow", "#3e6044");
  shadowMat.alpha = 0.2;
  s(
    "contactShadow",
    3.7,
    new BABYLON.Vector3(0, 0.04, 0.22),
    shadowMat,
    new BABYLON.Vector3(1.15, 0.035, 0.72)
  );
  // Cozy winter ranger: cap, belt and a tiny lantern.
  s("body", 3.45, new BABYLON.Vector3(0, 1.7, 0), snow, new BABYLON.Vector3(1, 0.94, 0.9));
  s("head", 2.42, new BABYLON.Vector3(0, 4.25, 0), snow);
  c("cap", 0.72, 1.72, new BABYLON.Vector3(0, 5.78, 0), green);
  c("capBrim", 0.16, 2.4, new BABYLON.Vector3(0, 5.42, 0), green);
  s("capPom", 0.34, new BABYLON.Vector3(0, 6.2, 0), red);
  c("coatCollar", 0.3, 2.5, new BABYLON.Vector3(0, 3.22, 0), red);
  tor("belt", 3.22, 0.19, new BABYLON.Vector3(0, 2.25, 0), red).scaling.z = 0.91;
  s("buckle", 0.4, new BABYLON.Vector3(0, 2.25, -1.56), gold, new BABYLON.Vector3(1, 0.75, 0.28));
  s("eyeL", 0.2, new BABYLON.Vector3(-0.43, 4.43, -1.08), coal);
  s("eyeR", 0.2, new BABYLON.Vector3(0.43, 4.43, -1.08), coal);
  var nose = BABYLON.MeshBuilder.CreateCylinder(
    "nose",
    { height: 0.84, diameterBottom: 0.2, diameterTop: 0.02, tessellation: 24 },
    scene
  );
  nose.position = new BABYLON.Vector3(0, 4.1, -1.24);
  nose.rotation = new BABYLON.Vector3(-Math.PI / 2, 0, 0);
  nose.material = carrot;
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
  [-0.44, 0, 0.44].forEach(function (x, i) {
    s("button" + i, 0.17, new BABYLON.Vector3(x, 1.95, -1.5), gold);
  });
  tube(
    "armL",
    [
      new BABYLON.Vector3(-1.2, 2.1, 0),
      new BABYLON.Vector3(-2.2, 2.6, 0),
      new BABYLON.Vector3(-2.7, 3.3, 0)
    ],
    0.12,
    brown
  );
  tube(
    "armR",
    [
      new BABYLON.Vector3(1.2, 2.1, 0),
      new BABYLON.Vector3(2.2, 2.55, 0),
      new BABYLON.Vector3(2.55, 2.78, -0.05)
    ],
    0.12,
    brown
  );
  // Hanging lantern on the raised branch.
  c("lanternHandle", 0.42, 0.06, new BABYLON.Vector3(2.55, 2.55, -0.05), brown);
  c("lantern", 0.5, 0.35, new BABYLON.Vector3(2.55, 2.18, -0.05), gold);
  s("lanternGlow", 0.23, new BABYLON.Vector3(2.55, 2.18, -0.27), gold);
  for (var i = 0; i < 3; i++) {
    var tx = -3.8 + i * 3.8;
    c("pineTrunk" + i, 1.5, 0.3, new BABYLON.Vector3(tx, 0.8, 3.8), brown);
    var p1 = BABYLON.MeshBuilder.CreateCylinder(
      "pineLower" + i,
      { height: 3.6, diameterTop: 0.15, diameterBottom: 2.8, tessellation: 24 },
      scene
    );
    p1.position = new BABYLON.Vector3(tx, 2.35, 3.8);
    p1.material = green;
    var snow1 = BABYLON.MeshBuilder.CreateCylinder(
      "snowShelf1" + i,
      { height: 1.4, diameterTop: 0.4, diameterBottom: 2.05, tessellation: 24 },
      scene
    );
    snow1.position = new BABYLON.Vector3(tx, 2.48, 3.8);
    snow1.material = snow;
    var p2 = BABYLON.MeshBuilder.CreateCylinder(
      "pineUpper" + i,
      { height: 2.5, diameterTop: 0.08, diameterBottom: 2.05, tessellation: 24 },
      scene
    );
    p2.position = new BABYLON.Vector3(tx, 4.05, 3.8);
    p2.material = green;
    var snow2 = BABYLON.MeshBuilder.CreateCylinder(
      "snowShelf2" + i,
      { height: 0.18, diameterTop: 0.08, diameterBottom: 1.1, tessellation: 24 },
      scene
    );
    snow2.position = new BABYLON.Vector3(tx, 4.7, 3.8);
    snow2.material = snow;
    var cap = BABYLON.MeshBuilder.CreateCylinder(
      "snowCap" + i,
      { height: 1.25, diameterTop: 0.08, diameterBottom: 1.12, tessellation: 24 },
      scene
    );
    cap.position = new BABYLON.Vector3(tx, 4.82, 3.8);
    cap.material = snow;
  }
  return scene;
};
