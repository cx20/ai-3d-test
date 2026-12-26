var createScene = function () {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.93, 0.94, 0.95, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "cam", -Math.PI / 2, 1.15, 5.5,
    new BABYLON.Vector3(0, 0.2, 0), scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 2.5;
  camera.upperRadiusLimit = 12;

  new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0.2, 1, 0.4), scene);

  function mat(hex) {
    const m = new BABYLON.StandardMaterial(hex, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    return m;
  }

  const yellow = mat("#FFCC4D");
  const orange = mat("#F18F26");
  const ink = mat("#292F33");
  const cream = mat("#FEE7B8");
  const mouth = mat("#67757F");
  const noseC = mat("#E75A70");

  const face = BABYLON.MeshBuilder.CreateSphere("face", {
    diameterX: 2.15, diameterY: 2.0, diameterZ: 1.55, segments: 24
  }, scene);
  face.material = yellow;

  function ear(name, side) {
    const outer = BABYLON.MeshBuilder.CreateCylinder(name, {
      height: 0.95, diameterTop: 0, diameterBottom: 0.85, tessellation: 3
    }, scene);
    outer.position = new BABYLON.Vector3(side * 0.72, 1.15, 0.05);
    outer.rotation.z = side * 0.35;
    outer.material = orange;

    const inner = BABYLON.MeshBuilder.CreateCylinder(name + "In", {
      height: 0.55, diameterTop: 0, diameterBottom: 0.48, tessellation: 3
    }, scene);
    inner.parent = outer;
    inner.position.y = -0.08;
    inner.position.z = -0.02;
    inner.material = yellow;
  }
  ear("earL", -1);
  ear("earR", 1);

  const stripe = BABYLON.MeshBuilder.CreateBox("stripe", {
    width: 0.12, height: 0.55, depth: 0.08
  }, scene);
  stripe.position = new BABYLON.Vector3(0, 0.72, -0.72);
  stripe.material = orange;

  function eye(name, x) {
    const e = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.28, segments: 12 }, scene);
    e.position = new BABYLON.Vector3(x, 0.18, -0.74);
    e.material = ink;
  }
  eye("eyeL", -0.42);
  eye("eyeR", 0.42);

  const nose = BABYLON.MeshBuilder.CreateSphere("nose", { diameter: 0.2, segments: 10 }, scene);
  nose.position = new BABYLON.Vector3(0, -0.18, -0.78);
  nose.scaling.y = 0.75;
  nose.material = noseC;

  const smile = BABYLON.MeshBuilder.CreateTorus("mouth", {
    diameter: 0.42, thickness: 0.045, tessellation: 24
  }, scene);
  smile.position = new BABYLON.Vector3(0, -0.42, -0.7);
  smile.rotation.x = Math.PI / 2;
  smile.scaling = new BABYLON.Vector3(1.15, 0.55, 1);
  smile.material = mouth;

  function cheek(name, side) {
    const c = BABYLON.MeshBuilder.CreateBox(name, {
      width: 0.55, height: 0.08, depth: 0.06
    }, scene);
    c.position = new BABYLON.Vector3(side * 0.85, -0.05, -0.62);
    c.rotation.z = side * -0.25;
    c.material = cream;
  }
  cheek("cheekL", -1);
  cheek("cheekR", 1);

  return scene;
};
