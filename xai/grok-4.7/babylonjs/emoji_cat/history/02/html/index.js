function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.91, 0.94, 0.97, 1);
  const camera = new BABYLON.ArcRotateCamera("camera", 0, 0, 8, new BABYLON.Vector3(0, 0.18, 0), scene);
  camera.setPosition(new BABYLON.Vector3(0, 0.38, -3.95));
  camera.attachControl(canvas, true);
  camera.minZ = 0.05;
  camera.wheelPrecision = 50;
  camera.lowerRadiusLimit = 2.2;
  camera.upperRadiusLimit = 12;
  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, -0.4), scene);
  hemi.intensity = 0.9;
  hemi.groundColor = new BABYLON.Color3(0.4, 0.32, 0.2);
  const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.28, -0.42, 1), scene);
  key.intensity = 0.55;
  const mat = (name, hex, spec = 0.06) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(spec, spec, spec);
    return m;
  };
  const faceM = mat("face", "#FFCC4D");
  const furA = mat("furA", "#D9A02E");
  const furB = mat("furB", "#FFE6A3");
  const stripeM = mat("stripe", "#C47A28");
  const earM = mat("ear", "#E89255");
  const noseM = mat("nose", "#E1844C");
  const dark = mat("dark", "#292F33", 0.18);
  const face = BABYLON.MeshBuilder.CreateSphere("face", { diameter: 2, segments: 24 }, scene);
  face.material = faceM;
  const P = (x, y, lift = 0.04) => {
    const v = new BABYLON.Vector3(x, y, -1);
    return v.scale((1 + lift) / v.length());
  };
  const aimY = (mesh, dir) => {
    const q = new BABYLON.Quaternion();
    BABYLON.Quaternion.FromUnitVectorsToRef(BABYLON.Axis.Y, dir.normalize(), q);
    mesh.rotationQuaternion = q;
  };
  const lay = (mesh, n, ang) => {
    const z = n.normalize();
    let y = new BABYLON.Vector3(Math.sin(ang), Math.cos(ang), 0);
    y = y.subtract(z.scale(BABYLON.Vector3.Dot(y, z)));
    if (y.lengthSquared() < 1e-5) y = new BABYLON.Vector3(0, 1, 0);
    y.normalize();
    const M = BABYLON.Matrix.FromXYZAxesToRef(BABYLON.Vector3.Cross(y, z).normalize(), y, z, new BABYLON.Matrix());
    mesh.rotationQuaternion = BABYLON.Quaternion.FromRotationMatrix(M);
  };
  const cone = (name, h, d, material, tess = 5) => {
    const m = BABYLON.MeshBuilder.CreateCylinder(name, { height: h, diameterTop: 0, diameterBottom: d, tessellation: tess }, scene);
    m.material = material;
    return m;
  };
  for (const s of [-1, 1]) {
    const tip = new BABYLON.Vector3(s * 0.5, 1, -0.04).normalize();
    const ear = cone("ear" + s, 1.12, 0.7, faceM, 8);
    aimY(ear, tip);
    ear.position = P(s * 0.34, 0.68, -0.02).add(tip.scale(0.4));
    const inner = cone("in" + s, 0.55, 0.34, earM, 7);
    aimY(inner, tip);
    inner.position = ear.position.add(new BABYLON.Vector3(0, 0.05, -0.24)).add(tip.scale(0.04));
    for (let i = 0; i < 6; i++) {
      const side = new BABYLON.Vector3(s * (i % 2 ? 0.14 : -0.04), 0.02, -0.06);
      const fur = cone("ef" + s + i, 0.12 + (i % 3) * 0.02, 0.04, i % 2 ? furB : furA, 4);
      const flow = tip.add(side).normalize();
      aimY(fur, flow);
      fur.position = ear.position.add(tip.scale(-0.28 + i * 0.12)).add(side).add(flow.scale(0.05));
    }
    for (const tilt of [0.36, 0.02, -0.32]) {
      const len = 1.05;
      const w = BABYLON.MeshBuilder.CreateCylinder("w" + s + tilt, { height: len, diameter: 0.018, tessellation: 4 }, scene);
      w.material = dark;
      const dir = new BABYLON.Vector3(s, tilt, -0.12).normalize();
      w.position = P(s * 0.4, -0.02 + tilt * 0.25, 0.06).add(dir.scale(len * 0.5));
      aimY(w, dir);
    }
  }
  for (const [x, y, ang] of [[0, 0.56, 0], [-0.2, 0.52, 0.5], [0.2, 0.52, -0.5]]) {
    const st = BABYLON.MeshBuilder.CreateBox("st" + x, { width: 0.1, height: 0.3, depth: 0.04 }, scene);
    st.material = stripeM;
    const n = new BABYLON.Vector3(x, y, -1);
    st.position = n.normalize().scale(1.06);
    lay(st, n, ang);
  }
  for (const s of [-1, 1]) {
    const eye = BABYLON.MeshBuilder.CreateSphere("eye" + s, { diameter: 0.3, segments: 10 }, scene);
    eye.material = dark;
    eye.scaling.set(0.72, 1.16, 0.58);
    eye.position = new BABYLON.Vector3(s * 0.34, 0.07, -1).normalize().scale(1.2);
    eye.rotation.z = s * -0.15;
  }
  const nose = BABYLON.MeshBuilder.CreateSphere("nose", { diameter: 0.15, segments: 8 }, scene);
  nose.material = noseM;
  nose.scaling.set(1.2, 0.82, 0.72);
  nose.position = P(0, -0.1, 0.1);
  const mouth = BABYLON.MeshBuilder.CreateTube("mouth", {
    path: [[-0.25, -0.18], [-0.14, -0.36], [-0.05, -0.26], [0, -0.22], [0.05, -0.26], [0.14, -0.36], [0.25, -0.18]].map(([x, y]) => P(x, y, 0.055)),
    radius: 0.026, tessellation: 5, cap: BABYLON.Mesh.CAP_ALL
  }, scene);
  mouth.material = dark;
  let id = 0;
  for (let a = 0; a < 14; a++) {
    for (let b = 0; b < 9; b++) {
      const x = -0.84 + a * 0.13;
      const y = -0.72 + b * 0.175;
      if (x * x + y * y > 0.9) continue;
      if (Math.abs(x) > 0.14 && Math.abs(x) < 0.58 && y > -0.22 && y < 0.36) continue;
      if (Math.abs(x) < 0.34 && y < 0.06 && y > -0.5) continue;
      if (Math.abs(x) < 0.36 && y > 0.34 && y < 0.72) continue;
      const n = new BABYLON.Vector3(x, y, -1).normalize();
      if (n.z > -0.25) continue;
      const len = 0.09 + ((a + b) % 3) * 0.028;
      const fur = cone("f" + id++, len, 0.028, (a + b) % 2 ? furB : furA, 4);
      const flow = n.add(new BABYLON.Vector3(n.x * 0.7, -0.34, -0.05)).normalize();
      aimY(fur, flow);
      fur.position = n.scale(1 + len * 0.5);
    }
  }
  return scene;
}
