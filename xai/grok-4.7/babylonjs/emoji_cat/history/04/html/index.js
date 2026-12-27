function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.16, 0.17, 0.2, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    Math.PI / 2.05,
    5.5,
    new BABYLON.Vector3(0, 0.12, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 2.4;
  camera.upperRadiusLimit = 16;
  camera.wheelPrecision = 40;

  const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.45, -0.65, -1), scene);
  key.intensity = 0.78;
  const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(-0.7, -0.15, -0.4), scene);
  fill.intensity = 0.28;
  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0.2), scene);
  hemi.intensity = 0.38;
  hemi.diffuse = new BABYLON.Color3(1, 0.96, 0.88);
  hemi.groundColor = new BABYLON.Color3(0.32, 0.2, 0.1);

  const faceColor = new BABYLON.Color3(1, 0.8, 0.3);
  const markColor = new BABYLON.Color3(0.82, 0.48, 0.16);
  const darkColor = new BABYLON.Color3(0.28, 0.16, 0.08);
  const noseColor = new BABYLON.Color3(0.9, 0.45, 0.18);

  function mat(name, color) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = color;
    m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    m.specularPower = 24;
    return m;
  }

  const faceMat = mat("faceMat", faceColor);
  const markMat = mat("markMat", markColor);
  const darkMat = mat("darkMat", darkColor);
  const noseMat = mat("noseMat", noseColor);

  function alignY(mesh, dir) {
    const d = dir.clone().normalize();
    const dot = BABYLON.Vector3.Dot(BABYLON.Axis.Y, d);
    if (dot > 0.9999) {
      mesh.rotationQuaternion = BABYLON.Quaternion.Identity();
    } else if (dot < -0.9999) {
      mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI);
    } else {
      const axis = BABYLON.Vector3.Cross(BABYLON.Axis.Y, d).normalize();
      mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis, Math.acos(dot));
    }
    return mesh;
  }

  const headR = 1.16;
  const head = BABYLON.MeshBuilder.CreateIcoSphere("head", {
    radius: headR,
    subdivisions: 1,
    flat: true
  }, scene);
  head.material = faceMat;

  function onFace(x, y, lift) {
    const z = Math.sqrt(Math.max(headR * headR - x * x - y * y, 0.02));
    const n = new BABYLON.Vector3(x, y, z).normalize();
    return new BABYLON.Vector3(x, y, z).add(n.scale(lift));
  }

  function cone(name, height, diameter, material) {
    const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
      height: height,
      diameterTop: 0,
      diameterBottom: diameter,
      tessellation: 3
    }, scene);
    mesh.material = material;
    mesh.convertToFlatShadedMesh();
    return mesh;
  }

  function prism(name, height, diameter, material) {
    const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
      height: height,
      diameterTop: diameter,
      diameterBottom: diameter,
      tessellation: 3
    }, scene);
    mesh.material = material;
    mesh.convertToFlatShadedMesh();
    return mesh;
  }

  [-1, 1].forEach(function (side) {
    const dir = new BABYLON.Vector3(side * 0.48, 1, 0.05).normalize();
    const base = new BABYLON.Vector3(side * 0.52, 0.82, -0.02);
    const ear = cone("ear" + side, 0.86, 0.6, faceMat);
    ear.position = base.add(dir.scale(0.4));
    alignY(ear, dir);

    const innerDir = dir.add(new BABYLON.Vector3(0, -0.05, 0.55)).normalize();
    const inner = cone("earIn" + side, 0.46, 0.3, markMat);
    inner.position = base.add(new BABYLON.Vector3(0, 0.16, 0.1)).add(innerDir.scale(0.32));
    alignY(inner, innerDir);
  });

  [[-0.3, 0.66, -0.55], [0, 0.72, 0], [0.3, 0.66, 0.55]].forEach(function (s, i) {
    const stripe = cone("stripe" + i, 0.34, 0.2, markMat);
    stripe.scaling = new BABYLON.Vector3(0.7, 1, 0.42);
    stripe.position = onFace(s[0], s[1], 0.07);
    alignY(stripe, new BABYLON.Vector3(Math.sin(s[2]) * 0.65, 0.85, 0.35));
  });

  [-1, 1].forEach(function (side) {
    const eye = BABYLON.MeshBuilder.CreateIcoSphere("eye" + side, {
      radius: 0.15,
      subdivisions: 1,
      flat: true
    }, scene);
    eye.material = darkMat;
    eye.scaling = new BABYLON.Vector3(0.82, 1.15, 0.5);
    eye.position = onFace(side * 0.38, 0.14, 0.07);
  });

  const nose = cone("nose", 0.2, 0.2, noseMat);
  nose.position = onFace(0, -0.05, 0.1);
  alignY(nose, new BABYLON.Vector3(0, -0.55, 1));

  const mouth = [
    [-0.32, -0.2],
    [-0.16, -0.4],
    [0, -0.18],
    [0.16, -0.4],
    [0.32, -0.2]
  ].map(function (p) {
    return onFace(p[0], p[1], 0.07);
  });
  for (let i = 0; i < mouth.length - 1; i++) {
    const a = mouth[i];
    const b = mouth[i + 1];
    const piece = prism("mouth" + i, BABYLON.Vector3.Distance(a, b), 0.07, darkMat);
    piece.position = a.add(b).scale(0.5);
    alignY(piece, b.subtract(a));
  }

  [-1, 1].forEach(function (side) {
    [[0.08, 0.22], [-0.08, 0.02], [-0.24, -0.2]].forEach(function (w, i) {
      const a = onFace(side * 0.48, w[0], 0.05);
      const b = new BABYLON.Vector3(side * 1.48, w[0] + w[1] * 0.35, a.z - 0.08);
      const whisker = prism("whisker" + side + i, BABYLON.Vector3.Distance(a, b), 0.035, darkMat);
      whisker.position = a.add(b).scale(0.5);
      alignY(whisker, b.subtract(a));
    });
  });

  return scene;
}
