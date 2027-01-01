function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.15, 0.08, 0.05, 1);
  scene.metadata = { coat: "ginger", sleeping: false, spinning: false };

  const cam = new BABYLON.ArcRotateCamera("cam", Math.PI * 0.72, 1.12, 8.2, new BABYLON.Vector3(0, 0.55, 0), scene);
  cam.attachControl(canvas, true);
  cam.fovMode = BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED;
  cam.fov = 0.68;
  cam.lowerRadiusLimit = 3.5;
  cam.upperRadiusLimit = 20;

  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.2, 1, 0.4), scene);
  hemi.intensity = 0.48;
  hemi.groundColor = new BABYLON.Color3(0.2, 0.14, 0.09);
  const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.4, -1, -0.3), scene);
  sun.position = new BABYLON.Vector3(4, 8, 3);
  sun.intensity = 0.9;
  sun.orthoLeft = sun.orthoBottom = -5;
  sun.orthoRight = sun.orthoTop = 5;
  sun.shadowMinZ = 0.1;
  sun.shadowMaxZ = 24;

  const ground = BABYLON.MeshBuilder.CreateGround("floor", { width: 16, height: 16 }, scene);
  const gmat = new BABYLON.StandardMaterial("gmat", scene);
  gmat.diffuseColor = new BABYLON.Color3(0.3, 0.2, 0.12);
  gmat.specularColor = new BABYLON.Color3(0.02, 0.02, 0.02);
  ground.material = gmat;
  ground.receiveShadows = true;
  const shadow = new BABYLON.ShadowGenerator(1024, sun);
  shadow.useBlurExponentialShadowMap = true;
  shadow.blurKernel = 20;
  shadow.darkness = 0.4;

  const cat = new BABYLON.TransformNode("cat", scene);
  const coats = {
    ginger: [new BABYLON.Color3(0.8, 0.42, 0.15), new BABYLON.Color3(0.45, 0.2, 0.07)],
    gray: [new BABYLON.Color3(0.55, 0.55, 0.58), new BABYLON.Color3(0.3, 0.3, 0.33)],
    calico: [new BABYLON.Color3(0.9, 0.75, 0.58), new BABYLON.Color3(0.16, 0.12, 0.1)],
    black: [new BABYLON.Color3(0.09, 0.09, 0.1), new BABYLON.Color3(0.03, 0.03, 0.03)]
  };
  const mat = (name, color) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = color;
    m.specularColor = new BABYLON.Color3(0.07, 0.07, 0.07);
    return m;
  };
  const fur = mat("fur", coats.ginger[0]);
  const dark = mat("dark", coats.ginger[1]);
  const white = mat("white", new BABYLON.Color3(0.96, 0.91, 0.84));
  const pink = mat("pink", new BABYLON.Color3(0.93, 0.48, 0.5));
  const eyeMat = mat("eye", new BABYLON.Color3(0.32, 0.62, 0.2));
  const pupilMat = mat("pupil", new BABYLON.Color3(0.04, 0.04, 0.04));
  const whiskerMat = mat("whisker", new BABYLON.Color3(0.93, 0.9, 0.82));
  const cast = (mesh, parent) => {
    mesh.parent = parent || cat;
    mesh.material = fur;
    shadow.addShadowCaster(mesh);
    return mesh;
  };
  const sphere = (name, opt, parent, pos, material) => {
    const mesh = cast(BABYLON.MeshBuilder.CreateSphere(name, opt, scene), parent);
    if (pos) mesh.position = pos;
    if (material) mesh.material = material;
    return mesh;
  };
  const tube = (name, opt, parent, pos, material) => {
    const mesh = cast(BABYLON.MeshBuilder.CreateCylinder(name, opt, scene), parent);
    if (pos) mesh.position = pos;
    if (material) mesh.material = material;
    return mesh;
  };

  const body = sphere("body", { diameterX: 1.12, diameterY: 0.84, diameterZ: 1.62 }, cat, new BABYLON.Vector3(0, 0.78, 0));
  for (let i = 0; i < 4; i++) sphere("stripe" + i, { diameterX: 1.14, diameterY: 0.15, diameterZ: 0.13 }, body, new BABYLON.Vector3(0, 0.28, -0.42 + i * 0.26), dark);
  sphere("chest", { diameter: 0.48 }, body, new BABYLON.Vector3(0, -0.16, 0.5), white);

  const head = new BABYLON.TransformNode("head", scene);
  head.parent = cat;
  head.position = new BABYLON.Vector3(0, 1.08, 0.8);
  sphere("skull", { diameter: 0.76 }, head, BABYLON.Vector3.Zero());
  sphere("muzzle", { diameterX: 0.36, diameterY: 0.24, diameterZ: 0.26 }, head, new BABYLON.Vector3(0, -0.12, 0.3), white);
  sphere("nose", { diameter: 0.09 }, head, new BABYLON.Vector3(0, -0.01, 0.4), pink);
  const blink = [];
  [-1, 1].forEach((side, i) => {
    tube("ear" + i, { height: 0.3, diameterBottom: 0.2, diameterTop: 0, tessellation: 8 }, head, new BABYLON.Vector3(side * 0.2, 0.36, -0.02));
    tube("earIn" + i, { height: 0.16, diameterBottom: 0.08, diameterTop: 0, tessellation: 8 }, head, new BABYLON.Vector3(side * 0.17, 0.34, 0.05), pink);
    blink.push(sphere("eye" + i, { diameter: 0.13 }, head, new BABYLON.Vector3(side * 0.15, 0.06, 0.32), eyeMat));
    blink.push(sphere("pupil" + i, { diameterX: 0.04, diameterY: 0.09, diameterZ: 0.03 }, head, new BABYLON.Vector3(side * 0.15, 0.05, 0.38), pupilMat));
  });
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? 1 : -1, row = i % 3;
    const w = tube("whisker" + i, { height: 0.4, diameter: 0.012, tessellation: 5 }, head, new BABYLON.Vector3(side * 0.22, -0.08 - row * 0.045, 0.3), whiskerMat);
    w.rotation.z = Math.PI / 2;
    w.rotation.y = side * (0.4 - row * 0.25);
  }

  const legs = [[-0.28, 0.4], [0.28, 0.4], [-0.26, -0.48], [0.26, -0.48]].map((p, i) => {
    const leg = tube("leg" + i, { height: 0.48, diameter: 0.15, tessellation: 10 }, cat, new BABYLON.Vector3(p[0], 0.3, p[1]));
    sphere("paw" + i, { diameterX: 0.18, diameterY: 0.09, diameterZ: 0.2 }, cat, new BABYLON.Vector3(p[0], 0.055, p[1] + 0.03), white);
    return leg;
  });
  const tail = new BABYLON.TransformNode("tail", scene);
  tail.parent = cat;
  tail.position = new BABYLON.Vector3(0, 0.84, -0.8);
  const tailMesh = tube("tailMesh", { height: 0.78, diameter: 0.11, tessellation: 10 }, tail, new BABYLON.Vector3(0, 0.3, 0.08));
  tailMesh.rotation.x = -1.05;
  sphere("tailTip", { diameter: 0.15 }, tail, new BABYLON.Vector3(0, 0.58, 0.34), dark);

  let time = 0, coat = "";
  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() * 0.001;
    time += dt;
    const md = scene.metadata;
    const key = coats[md.coat] ? md.coat : "ginger";
    if (key !== coat) {
      coat = key;
      fur.diffuseColor = coats[key][0];
      dark.diffuseColor = coats[key][1];
    }
    const sleep = !!md.sleeping;
    if (md.spinning && !sleep) cat.rotation.y += dt * 0.5;
    const drop = sleep ? 0.28 : 0;
    body.position.y = BABYLON.Scalar.Lerp(body.position.y, 0.78 - drop, 0.1);
    head.position.y = BABYLON.Scalar.Lerp(head.position.y, 1.08 - drop * 1.15, 0.1);
    tail.position.y = BABYLON.Scalar.Lerp(tail.position.y, 0.84 - drop * 0.7, 0.1);
    head.rotation.y = sleep ? 0.25 : Math.sin(time * 0.85) * 0.3;
    head.rotation.x = sleep ? 0.45 : Math.sin(time * 0.7) * 0.07;
    tail.rotation.y = sleep ? 0.35 : Math.sin(time * 2.2) * 0.55;
    tail.rotation.z = sleep ? 1.1 : Math.sin(time * 2.2) * 0.12;
    legs.forEach((leg) => { leg.scaling.y = BABYLON.Scalar.Lerp(leg.scaling.y, sleep ? 0.42 : 1, 0.1); });
    blink.forEach((part) => { part.scaling.y = sleep ? 0.12 : 1; });
  });
  return scene;
}
