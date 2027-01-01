function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.91, 0.94, 0.96, 1);

  const cam = new BABYLON.ArcRotateCamera(
    "cam", 0, Math.PI / 2.06, 4.7, new BABYLON.Vector3(0, 0.06, 0), scene
  );
  cam.attachControl(canvas, true);
  cam.fov = 0.82;
  cam.lowerRadiusLimit = 2.6;
  cam.upperRadiusLimit = 12;
  cam.wheelPrecision = 50;

  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, 0.4), scene);
  hemi.intensity = 0.78;
  hemi.groundColor = new BABYLON.Color3(0.5, 0.36, 0.24);
  const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(0.2, -0.45, -1), scene);
  dir.intensity = 0.55;

  const mat = (name, hex, spec = 0.04) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(hex);
    m.specularColor = new BABYLON.Color3(spec, spec, spec);
    return m;
  };
  const yarn = mat("yarn", "#FFCC4D");
  const yarnAlt = mat("yarnAlt", "#F0B43A");
  const stuffing = mat("stuffing", "#E39B2A");
  const stripeMat = mat("stripe", "#C47A32");
  const earIn = mat("earIn", "#F19A3E");
  const eyeMat = mat("eye", "#1A1A1A", 0.4);
  const shineMat = mat("shine", "#FFF8EE", 0.2);
  const noseMat = mat("nose", "#E1843A");
  const ink = mat("ink", "#6B4423");

  const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.86, segments: 20 }, scene);
  head.material = stuffing;

  const proto = (name, material) => {
    const t = BABYLON.MeshBuilder.CreateTorus(name, {
      diameter: 0.23, thickness: 0.08, tessellation: 6
    }, scene);
    t.material = material;
    t.isVisible = false;
    return t;
  };
  const protoA = proto("protoA", yarn);
  const protoB = proto("protoB", yarnAlt);

  const orient = (n, spin) => {
    const base = Math.abs(n.y) > 0.9 ? BABYLON.Axis.Z : BABYLON.Axis.Y;
    const t0 = BABYLON.Vector3.Cross(base, n).normalize();
    const t1 = BABYLON.Vector3.Cross(n, t0);
    const tangent = t0.scale(Math.cos(spin)).add(t1.scale(Math.sin(spin)));
    return BABYLON.Quaternion.FromLookDirectionLH(tangent, n);
  };
  const alignY = (axis) => {
    const a = axis.normalize();
    const ref = Math.abs(a.y) > 0.95 ? BABYLON.Axis.Z : BABYLON.Axis.Y;
    return BABYLON.Quaternion.FromLookDirectionLH(BABYLON.Vector3.Cross(ref, a).normalize(), a);
  };

  const rows = 12;
  for (let lat = 1; lat < rows; lat++) {
    const phi = (lat / rows) * Math.PI;
    const ring = Math.sin(phi);
    const count = Math.max(7, Math.round(ring * 20));
    const src = lat % 2 ? protoA : protoB;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2 + (lat % 2) * Math.PI / count;
      const n = new BABYLON.Vector3(Math.sin(theta) * ring, Math.cos(phi), Math.cos(theta) * ring);
      const inst = src.createInstance("st" + lat + "x" + i);
      inst.position = n.scale(1);
      inst.rotationQuaternion = orient(n, (lat % 2) * 0.6);
    }
  }

  const ear = (s) => {
    const outer = BABYLON.MeshBuilder.CreateCylinder("ear" + s, {
      diameterTop: 0, diameterBottom: 0.58, height: 0.72, tessellation: 3
    }, scene);
    outer.material = yarn;
    outer.position.set(0.44 * s, 1.06, 0.08);
    outer.rotation.set(0.16, 0.15 * s, -0.5 * s);
    const inner = BABYLON.MeshBuilder.CreateCylinder("earIn" + s, {
      diameterTop: 0, diameterBottom: 0.3, height: 0.38, tessellation: 3
    }, scene);
    inner.material = earIn;
    inner.position = outer.position.add(new BABYLON.Vector3(0.03 * s, 0.06, 0.13));
    inner.rotation.copyFrom(outer.rotation);
  };
  ear(1);
  ear(-1);

  const stripe = (x, y, ax, ay, len) => {
    const m = BABYLON.MeshBuilder.CreateCylinder("stripe", {
      diameterTop: 0, diameterBottom: 0.09, height: len, tessellation: 5
    }, scene);
    m.material = stripeMat;
    const n = new BABYLON.Vector3(x, y, 0.64).normalize();
    m.position = n.scale(1.15);
    m.rotationQuaternion = alignY(new BABYLON.Vector3(ax, ay, -0.12));
  };
  stripe(0, 0.55, 0, 1, 0.38);
  stripe(-0.2, 0.52, -0.55, 0.85, 0.32);
  stripe(0.2, 0.52, 0.55, 0.85, 0.32);

  const eye = (s) => {
    const n = new BABYLON.Vector3(0.3 * s, 0.09, 0.9).normalize();
    const e = BABYLON.MeshBuilder.CreateSphere("eye" + s, { diameter: 0.26, segments: 10 }, scene);
    e.material = eyeMat;
    e.scaling.set(0.9, 1.16, 0.7);
    e.position = n.scale(1.22);
    const h = BABYLON.MeshBuilder.CreateSphere("hl" + s, { diameter: 0.065, segments: 6 }, scene);
    h.material = shineMat;
    h.position = e.position.add(new BABYLON.Vector3(0.04 * s, 0.055, 0.08));
  };
  eye(1);
  eye(-1);

  const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
    diameterTop: 0, diameterBottom: 0.13, height: 0.1, tessellation: 3
  }, scene);
  nose.material = noseMat;
  nose.position.set(0, -0.04, 1.24);
  nose.rotation.x = Math.PI / 2;

  const mouth = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const x = (t - 0.5) * 0.34;
    const y = -0.2 + Math.cos(t * Math.PI * 4) * 0.05;
    mouth.push(new BABYLON.Vector3(x, y, 0.84).normalize().scale(1.2));
  }
  const lip = BABYLON.MeshBuilder.CreateTube("mouth", {
    path: mouth, radius: 0.026, tessellation: 6, cap: BABYLON.Mesh.CAP_ALL
  }, scene);
  lip.material = ink;

  const whisker = (s, y, tilt) => {
    const start = new BABYLON.Vector3(0.42 * s, y, 0.76).normalize().scale(1.16);
    const end = start.add(new BABYLON.Vector3(0.82 * s, tilt, 0.06));
    const axis = end.subtract(start);
    const w = BABYLON.MeshBuilder.CreateCylinder("wh", {
      diameter: 0.02, height: axis.length(), tessellation: 5
    }, scene);
    w.material = ink;
    w.position = start.add(end).scale(0.5);
    w.rotationQuaternion = alignY(axis);
  };
  [0.1, 0, -0.1].forEach((tilt, i) => {
    whisker(1, 0.05 - i * 0.09, tilt);
    whisker(-1, 0.05 - i * 0.09, tilt);
  });

  return scene;
}
