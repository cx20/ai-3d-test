const createScene = function () {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.94, 0.95, 0.96, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.38,
    4.55,
    new BABYLON.Vector3(0, 0.32, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.fov = 0.72;
  camera.minZ = 0.05;
  camera.wheelPrecision = 40;
  camera.lowerRadiusLimit = 2.8;
  camera.upperRadiusLimit = 12;
  camera.panningSensibility = 70;

  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, 0.35), scene);
  hemi.intensity = 0.95;
  hemi.groundColor = new BABYLON.Color3(0.62, 0.48, 0.28);
  const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-0.35, -0.55, -1), scene);
  dir.intensity = 0.38;

  const R = 1.02;

  function mat(name, hex, spec) {
    const m = new BABYLON.StandardMaterial(name, scene);
    const c = BABYLON.Color3.FromHexString(hex);
    m.diffuseColor = c;
    m.emissiveColor = c.scale(0.16);
    m.specularColor = new BABYLON.Color3(spec, spec, spec);
    m.specularPower = 28;
    return m;
  }

  const faceMat = mat("face", "#FFCC4D", 0.1);
  const furLightMat = mat("furLight", "#FFE6A3", 0.03);
  const furMidMat = mat("furMid", "#F0B83A", 0.03);
  const earInMat = mat("earIn", "#F0A02E", 0.08);
  const stripeMat = mat("stripe", "#C47B28", 0.05);
  const eyeMat = mat("eye", "#1C1614", 0.22);
  const noseMat = mat("nose", "#E88832", 0.16);
  const mouthMat = mat("mouth", "#5C3A1E", 0.04);
  const whiskerMat = mat("whisker", "#6B4A2E", 0.04);

  const face = BABYLON.MeshBuilder.CreateSphere("face", { diameter: R * 2, segments: 48 }, scene);
  face.material = faceMat;

  function quatFromTo(from, to) {
    const a = from.normalizeToNew();
    const b = to.normalizeToNew();
    const d = BABYLON.Vector3.Dot(a, b);
    if (d > 0.9999) return BABYLON.Quaternion.Identity();
    if (d < -0.9999) return BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI);
    const axis = BABYLON.Vector3.Cross(a, b).normalize();
    return BABYLON.Quaternion.RotationAxis(axis, Math.acos(Math.max(-1, Math.min(1, d))));
  }

  function quatFromY(dir) {
    return quatFromTo(BABYLON.Axis.Y, dir);
  }

  function surface(x, y) {
    const z = Math.sqrt(Math.max(R * R - x * x - y * y, 0.0001));
    const p = new BABYLON.Vector3(x, y, z);
    return { p: p, n: p.normalizeToNew() };
  }

  function basisQuat(normal, tangentHint) {
    const n = normal.normalizeToNew();
    let t = tangentHint.subtract(n.scale(BABYLON.Vector3.Dot(tangentHint, n)));
    if (t.lengthSquared() < 1e-8) t = BABYLON.Vector3.Cross(n, BABYLON.Axis.Z);
    t.normalize();
    const b = BABYLON.Vector3.Cross(n, t).normalize();
    return BABYLON.Quaternion.FromRotationMatrix(BABYLON.Matrix.FromValues(
      b.x, b.y, b.z, 0,
      t.x, t.y, t.z, 0,
      n.x, n.y, n.z, 0,
      0, 0, 0, 1
    ));
  }

  function commitInstances(proto, items) {
    proto.alwaysSelectAsActiveMesh = true;
    proto.isPickable = false;
    if (!items.length) return;
    const first = items[0];
    proto.position.copyFrom(first.pos);
    proto.rotationQuaternion = first.quat;
    proto.scaling.copyFrom(first.scale);
    proto.computeWorldMatrix(true);
    const inv = proto.getWorldMatrix().clone();
    inv.invert();
    const world = new BABYLON.Matrix();
    const local = new BABYLON.Matrix();
    for (let i = 1; i < items.length; i++) {
      const it = items[i];
      BABYLON.Matrix.ComposeToRef(it.scale, it.quat, it.pos, world);
      world.multiplyToRef(inv, local);
      proto.thinInstanceAdd(local.clone());
    }
    proto.thinInstanceRefreshBoundingInfo(true);
  }

  // 三角の耳（円錐）
  function makeEar(side) {
    const baseDir = new BABYLON.Vector3(side * 0.42, 0.82, 0.02);
    const base = baseDir.scale(R / baseDir.length());
    const axis = new BABYLON.Vector3(side * 0.5, 0.92, 0.06).normalize();
    const qAlign = quatFromY(axis);
    const qTwist = BABYLON.Quaternion.RotationAxis(axis, -Math.PI / 3);
    const q = qTwist.multiply(qAlign);

    const ear = BABYLON.MeshBuilder.CreateCylinder("ear" + side, {
      diameterTop: 0,
      diameterBottom: 0.58,
      height: 0.74,
      tessellation: 3
    }, scene);
    ear.material = faceMat;
    ear.rotationQuaternion = q;
    ear.position = base.add(axis.scale(0.3));

    const inner = BABYLON.MeshBuilder.CreateCylinder("earIn" + side, {
      diameterTop: 0,
      diameterBottom: 0.34,
      height: 0.42,
      tessellation: 3
    }, scene);
    inner.material = earInMat;
    inner.rotationQuaternion = q;
    inner.position = ear.position.add(axis.scale(-0.06)).add(new BABYLON.Vector3(0, 0, 0.1));

    const items = [];
    const sideA = BABYLON.Vector3.Cross(axis, BABYLON.Axis.Z).normalize();
    const sideB = BABYLON.Vector3.Cross(axis, sideA).normalize();
    for (let i = 0; i < 8; i++) {
      for (let k = 0; k < 10; k++) {
        const h = (i / 7) * 0.62;
        const ang = (k / 10) * Math.PI * 2 + i * 0.3;
        const radius = 0.26 * (1 - i / 8.2);
        const offset = sideA.scale(Math.cos(ang) * radius).add(sideB.scale(Math.sin(ang) * radius));
        if (BABYLON.Vector3.Dot(offset, new BABYLON.Vector3(0, 0, 1)) < -0.04) continue;
        const root = base.add(axis.scale(0.08 + h)).add(offset);
        const flow = axis.scale(0.9).add(offset.scale(1.4)).normalize();
        const len = 0.07 + (1 - i / 8) * 0.035;
        items.push({
          pos: root.add(flow.scale(len * 0.5)),
          quat: quatFromY(flow),
          scale: new BABYLON.Vector3(0.75, len / 0.08, 0.75)
        });
      }
    }
    return items;
  }

  const earFurItems = makeEar(-1).concat(makeEar(1));

  // 額の縞
  function addStripe(name, x, y, hint, len) {
    const s = surface(x, y);
    const stripe = BABYLON.MeshBuilder.CreateCylinder(name, {
      diameter: 0.1,
      height: len,
      tessellation: 10
    }, scene);
    stripe.material = stripeMat;
    stripe.scaling = new BABYLON.Vector3(1, 1, 0.42);
    stripe.position = s.p.add(s.n.scale(0.075));
    stripe.rotationQuaternion = basisQuat(s.n, hint);
  }
  addStripe("stripeC", 0, 0.58, new BABYLON.Vector3(0, 1, 0), 0.34);
  addStripe("stripeL", -0.2, 0.56, new BABYLON.Vector3(-0.55, 1, 0), 0.3);
  addStripe("stripeR", 0.2, 0.56, new BABYLON.Vector3(0.55, 1, 0), 0.3);

  // 黒い目
  function addEye(side) {
    const x = side * 0.34;
    const y = 0.06;
    const s = surface(x, y);
    const eye = BABYLON.MeshBuilder.CreateSphere("eye" + side, { diameter: 0.25, segments: 16 }, scene);
    eye.material = eyeMat;
    eye.scaling = new BABYLON.Vector3(0.82, 1.12, 0.48);
    eye.position = s.p.add(s.n.scale(0.07));
    eye.rotationQuaternion = basisQuat(s.n, new BABYLON.Vector3(0, 1, 0));
  }
  addEye(-1);
  addEye(1);

  // 小さな鼻（三角錐）
  const noseS = surface(0, -0.1);
  const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
    diameterTop: 0,
    diameterBottom: 0.16,
    height: 0.13,
    tessellation: 3
  }, scene);
  nose.material = noseMat;
  const noseDown = quatFromY(new BABYLON.Vector3(0, -1, 0.15).normalize());
  const noseTwist = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.Y, Math.PI / 3);
  nose.rotationQuaternion = noseDown.multiply(noseTwist);
  nose.position = noseS.p.add(noseS.n.scale(0.09));

  // ω形の口
  const mouthPath = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const x = (t - 0.5) * 0.48;
    const y = -0.4 + 0.07 * Math.cos(2 * Math.PI * t) + 0.055 * (1 - Math.abs(2 * t - 1));
    const s = surface(x, y);
    mouthPath.push(s.p.add(s.n.scale(0.055)));
  }
  const mouth = BABYLON.MeshBuilder.CreateTube("mouth", {
    path: mouthPath,
    radius: 0.02,
    tessellation: 6,
    cap: BABYLON.Mesh.CAP_ALL
  }, scene);
  mouth.material = mouthMat;

  // 左右のひげ
  const whiskerFan = [
    { dy: 0.08, tilt: 0.2 },
    { dy: -0.02, tilt: 0.02 },
    { dy: -0.12, tilt: -0.18 }
  ];
  for (const side of [-1, 1]) {
    for (let i = 0; i < whiskerFan.length; i++) {
      const w = whiskerFan[i];
      const s = surface(side * 0.58, w.dy - 0.02);
      const root = s.p.add(s.n.scale(0.045));
      const aim = new BABYLON.Vector3(side * 1, w.tilt * 0.55, 0.12).normalize();
      const len = 1.08;
      const whisker = BABYLON.MeshBuilder.CreateCylinder("whisker" + side + i, {
        diameterTop: 0,
        diameterBottom: 0.018,
        height: len,
        tessellation: 5
      }, scene);
      whisker.material = whiskerMat;
      whisker.rotationQuaternion = quatFromY(aim);
      whisker.position = root.add(aim.scale(len * 0.5));

      const spot = BABYLON.MeshBuilder.CreateSphere("spot" + side + i, { diameter: 0.045, segments: 8 }, scene);
      spot.material = whiskerMat;
      spot.position = root;
    }
  }

  function blocked(x, y) {
    if (Math.hypot(Math.abs(x) - 0.34, y - 0.06) < 0.18) return true;
    if (Math.abs(x) < 0.16 && y < 0.02 && y > -0.22) return true;
    if (Math.abs(x) < 0.28 && y < -0.28 && y > -0.52) return true;
    if (Math.abs(x) < 0.07 && y > 0.4 && y < 0.78) return true;
    if (Math.abs(Math.abs(x) - 0.2) < 0.08 && y > 0.4 && y < 0.74) return true;
    return false;
  }

  function flowAt(p) {
    const n = p.normalizeToNew();
    let tangent = new BABYLON.Vector3(p.x * 0.65, p.y + 0.08, 0);
    tangent = tangent.subtract(n.scale(BABYLON.Vector3.Dot(tangent, n)));
    if (p.y > 0.32) tangent.addInPlace(new BABYLON.Vector3(Math.sign(p.x) * 0.2, 0.85, 0));
    else if (p.y < 0.05) tangent.addInPlace(new BABYLON.Vector3(Math.sign(p.x) * 0.45, -0.55, 0));
    if (tangent.lengthSquared() < 1e-8) tangent = new BABYLON.Vector3(0, 1, 0);
    tangent.normalize();
    return { n: n, flow: n.scale(0.38).add(tangent).normalize(), tangent: tangent };
  }

  const lieItems = [];
  const fluffItems = [];
  for (let iy = 0; iy < 26; iy++) {
    for (let ix = 0; ix < 34; ix++) {
      const x = ((ix + 0.5) / 34 - 0.5) * 1.72;
      const y = ((iy + 0.5) / 26 - 0.5) * 1.9 + 0.02;
      if (x * x + y * y > 0.9) continue;
      if (blocked(x, y)) continue;
      const s = surface(x, y);
      const f = flowAt(s.p);
      const cheek = Math.abs(x) > 0.45 && y < 0.2 && y > -0.45;
      const len = (cheek ? 0.125 : 0.078) + ((ix * 3 + iy) % 4) * 0.008;
      lieItems.push({
        pos: s.p.add(s.n.scale(0.012)).add(f.flow.scale(len * 0.5)),
        quat: quatFromY(f.flow),
        scale: new BABYLON.Vector3(0.65 + (ix % 3) * 0.12, len / 0.08, 0.65 + (iy % 3) * 0.1)
      });
      if ((ix + iy) % 2 === 0) {
        const stand = f.n.scale(0.82).add(f.tangent.scale(0.35)).normalize();
        const sl = cheek ? 0.1 : 0.055;
        fluffItems.push({
          pos: s.p.add(stand.scale(sl * 0.5 + 0.01)),
          quat: quatFromY(stand),
          scale: new BABYLON.Vector3(0.8, sl / 0.08, 0.8)
        });
      }
    }
  }

  const lie = BABYLON.MeshBuilder.CreateCylinder("furLie", {
    diameterTop: 0,
    diameterBottom: 0.02,
    height: 0.08,
    tessellation: 4
  }, scene);
  lie.material = furMidMat;
  commitInstances(lie, lieItems);

  const fluff = BABYLON.MeshBuilder.CreateCylinder("furFluff", {
    diameterTop: 0,
    diameterBottom: 0.018,
    height: 0.08,
    tessellation: 4
  }, scene);
  fluff.material = furLightMat;
  commitInstances(fluff, fluffItems.concat(earFurItems));

  return scene;
};
