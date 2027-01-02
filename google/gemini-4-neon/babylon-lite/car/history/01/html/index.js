import {
  createEngine,
  createSceneContext,
  createArcRotateCamera,
  attachControl,
  setCameraLimits,
  createHemisphericLight,
  createDirectionalLight,
  createStandardMaterial,
  createSphere,
  createBox,
  createCylinder,
  createTorus,
  createTube,
  createMeshFromData,
  createTransformNode,
  setParent,
  addToScene,
  registerScene,
  startEngine,
  resizeEngine,
} from "@babylonjs/lite";

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const gauss = (x, mu, sigma) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2);

function setVec3(target, v) {
  if (!v) return;
  if (v[0] !== undefined) target.x = v[0];
  if (v[1] !== undefined) target.y = v[1];
  if (v[2] !== undefined) target.z = v[2];
}

function makeMat(diffuse, specular = [0.2, 0.2, 0.2], power = 32, emissive = [0, 0, 0]) {
  const mat = createStandardMaterial();
  mat.diffuseColor = diffuse;
  mat.specularColor = specular;
  mat.specularPower = power;
  mat.emissiveColor = emissive;
  return mat;
}

function place(scene, mesh, mat, opts = {}) {
  mesh.material = mat;
  if (opts.pos) setVec3(mesh.position, opts.pos);
  if (opts.rot) setVec3(mesh.rotation, opts.rot);
  if (opts.scale) setVec3(mesh.scaling, opts.scale);
  if (opts.parent) setParent(mesh, opts.parent);
  addToScene(scene, mesh);
  return mesh;
}

function computeNormals(positions, indices) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;
    const ax = positions[i1] - positions[i0];
    const ay = positions[i1 + 1] - positions[i0 + 1];
    const az = positions[i1 + 2] - positions[i0 + 2];
    const bx = positions[i2] - positions[i0];
    const by = positions[i2 + 1] - positions[i0 + 1];
    const bz = positions[i2 + 2] - positions[i0 + 2];
    // Left-handed outward normal: (p2 - p0) x (p1 - p0)
    const nx = by * az - bz * ay;
    const ny = bz * ax - bx * az;
    const nz = bx * ay - by * ax;
    normals[i0] += nx; normals[i0 + 1] += ny; normals[i0 + 2] += nz;
    normals[i1] += nx; normals[i1 + 1] += ny; normals[i1 + 2] += nz;
    normals[i2] += nx; normals[i2 + 1] += ny; normals[i2 + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= len;
    normals[i + 1] /= len;
    normals[i + 2] /= len;
  }
  return normals;
}

function createLoftMesh(engine, name, rings, capEnds = true) {
  const ringCount = rings.length;
  const segCount = rings[0].length;
  const pos = [];
  const idx = [];

  for (let i = 0; i < ringCount; i++) {
    for (let j = 0; j < segCount; j++) {
      const p = rings[i][j];
      pos.push(p[0], p[1], p[2]);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < segCount; j++) {
      const jn = (j + 1) % segCount;
      const a = i * segCount + j;
      const b = (i + 1) * segCount + j;
      const c = (i + 1) * segCount + jn;
      const d = i * segCount + jn;
      idx.push(a, c, b, a, d, c);
    }
  }

  if (capEnds) {
    const addCap = (ring, reverse) => {
      let cx = 0, cy = 0, cz = 0;
      for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; }
      cx /= ring.length; cy /= ring.length; cz /= ring.length;
      const base = pos.length / 3;
      pos.push(cx, cy, cz);
      for (const p of ring) pos.push(p[0], p[1], p[2]);
      for (let j = 0; j < ring.length; j++) {
        const jn = (j + 1) % ring.length;
        if (reverse) idx.push(base, base + 1 + j, base + 1 + jn);
        else idx.push(base, base + 1 + jn, base + 1 + j);
      }
    };
    addCap(rings[0], false);
    addCap(rings[ringCount - 1], true);
  }

  const positions = new Float32Array(pos);
  const indices = new Uint32Array(idx);
  const normals = computeNormals(positions, indices);
  return createMeshFromData(engine, name, positions, normals, indices);
}

function createTireMesh(engine, name, outerR = 0.34, rimR = 0.225, halfW = 0.13) {
  const profile = [
    [-halfW * 0.88, rimR],
    [-halfW * 0.98, rimR + 0.032],
    [-halfW, outerR - 0.032],
    [-halfW * 0.84, outerR - 0.004],
    [-halfW * 0.45, outerR],
    [halfW * 0.45, outerR],
    [halfW * 0.84, outerR - 0.004],
    [halfW, outerR - 0.032],
    [halfW * 0.98, rimR + 0.032],
    [halfW * 0.88, rimR],
  ];
  const radialSegs = 36;
  const pLen = profile.length;
  const pos = [];
  const idx = [];

  for (let i = 0; i <= radialSegs; i++) {
    const a = (i / radialSegs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let j = 0; j < pLen; j++) {
      const [x, r] = profile[j];
      pos.push(x, r * ca, r * sa);
    }
  }

  for (let i = 0; i < radialSegs; i++) {
    for (let j = 0; j < pLen - 1; j++) {
      const a = i * pLen + j;
      const b = i * pLen + j + 1;
      const c = (i + 1) * pLen + j + 1;
      const d = (i + 1) * pLen + j;
      idx.push(a, b, c, a, c, d);
    }
  }

  const positions = new Float32Array(pos);
  const indices = new Uint32Array(idx);
  const normals = computeNormals(positions, indices);
  return createMeshFromData(engine, name, positions, normals, indices);
}

function createShadowOval(engine, name, rx, rz, y, segs = 36) {
  const pos = [0, y, 0];
  const norm = [0, 1, 0];
  const idx = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pos.push(Math.cos(a) * rx, y, Math.sin(a) * rz);
    norm.push(0, 1, 0);
  }
  for (let i = 0; i < segs; i++) {
    const next = ((i + 1) % segs) + 1;
    idx.push(0, i + 1, next);
  }
  return createMeshFromData(
    engine,
    name,
    new Float32Array(pos),
    new Float32Array(norm),
    new Uint32Array(idx)
  );
}

function buildBodyRings() {
  const zStations = [
    -2.25, -2.22, -2.16, -2.06, -1.92, -1.78, -1.70, -1.60, -1.48, -1.36,
    -1.24, -1.12, -1.02, -0.94, -0.82, -0.62, -0.35, 0.0, 0.35, 0.65,
    0.90, 1.00, 1.12, 1.25, 1.38, 1.51, 1.64, 1.74, 1.84, 1.98, 2.10, 2.19, 2.24,
  ];
  const frontAxle = -1.36;
  const rearAxle = 1.38;
  const archR = 0.395;

  const archCut = (z) => {
    let y = 0.16;
    const df = Math.abs(z - frontAxle);
    if (df < archR) y = Math.max(y, 0.34 + Math.sqrt(archR * archR - df * df));
    const dr = Math.abs(z - rearAxle);
    if (dr < archR) y = Math.max(y, 0.34 + Math.sqrt(archR * archR - dr * dr));
    return y;
  };

  return zStations.map((z) => {
    const noseT = smoothstep(-2.25, -1.75, z);
    const tailT = 1 - smoothstep(1.75, 2.24, z);
    const frontFlare = 0.055 * gauss(z, frontAxle, 0.36);
    const rearFlare = 0.075 * gauss(z, rearAxle, 0.42);
    const waist = -0.025 * gauss(z, 0.0, 0.55);

    const halfW = (0.62 + 0.27 * Math.min(noseT, tailT)) + frontFlare + rearFlare + waist;
    const deckY =
      0.54 +
      0.24 * smoothstep(-2.25, -1.30, z) +
      0.11 * smoothstep(-1.10, 0.45, z) +
      0.04 * gauss(z, 1.38, 0.45) -
      0.09 * smoothstep(2.05, 2.24, z);

    const noseDrop = -0.18 * (1 - smoothstep(-2.25, -1.90, z));
    const topY = deckY + noseDrop;

    const baseBot =
      0.16 +
      0.06 * (1 - smoothstep(-2.25, -1.95, z)) +
      0.08 * smoothstep(1.85, 2.24, z);
    const sideBot = Math.max(baseBot, archCut(z));
    const midY = sideBot + (topY - sideBot) * 0.52;
    const shoulderY = sideBot + (topY - sideBot) * 0.84;

    const underW = halfW * 0.86;
    const topW = halfW * (0.80 - 0.08 * smoothstep(-0.8, 0.8, z));
    const hoodDome = 0.032 * gauss(z, -1.35, 0.55) + 0.015;
    const crownY = topY + hoodDome * Math.min(noseT, tailT);

    return [
      [-underW, sideBot, z],
      [-halfW * 0.96, sideBot + (midY - sideBot) * 0.45, z],
      [-halfW, midY, z],
      [-halfW * 0.96, shoulderY, z],
      [-topW, topY, z],
      [-topW * 0.45, crownY - 0.008, z],
      [0, crownY, z],
      [topW * 0.45, crownY - 0.008, z],
      [topW, topY, z],
      [halfW * 0.96, shoulderY, z],
      [halfW, midY, z],
      [halfW * 0.96, sideBot + (midY - sideBot) * 0.45, z],
      [underW, sideBot, z],
      [underW * 0.62, baseBot, z],
      [-underW * 0.62, baseBot, z],
    ];
  });
}

function buildCabinRings(yOffset = 0, wOffset = 0, zStart = -0.80, zEnd = 1.66) {
  const steps = 18;
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = zStart + (zEnd - zStart) * t;
    const rise = smoothstep(-0.80, -0.10, z);
    const fall = 1 - smoothstep(0.55, 1.66, z);
    const arch = Math.min(rise, fall);

    const baseY = 0.83 + 0.08 * smoothstep(-0.80, 1.55, z) + yOffset;
    const roofY = baseY + 0.44 * arch + 0.03 * gauss(z, 0.18, 0.55);
    const baseW = (0.76 - 0.07 * Math.abs(t - 0.42)) * (0.92 + 0.08 * arch) + wOffset;
    const roofW = baseW * (0.73 + 0.07 * (1 - arch));
    const midY = baseY + (roofY - baseY) * 0.58;
    const midW = baseW * 0.88 + roofW * 0.12;
    const crownY = roofY + 0.025 * arch;

    rings.push([
      [-baseW, baseY, z],
      [-midW, midY, z],
      [-roofW, roofY, z],
      [-roofW * 0.48, crownY - 0.006, z],
      [0, crownY, z],
      [roofW * 0.48, crownY - 0.006, z],
      [roofW, roofY, z],
      [midW, midY, z],
      [baseW, baseY, z],
    ]);
  }
  return rings;
}

function buildRoofCapRings() {
  const zList = [-0.18, -0.05, 0.12, 0.30, 0.50, 0.70, 0.88];
  return zList.map((z) => {
    const rise = smoothstep(-0.80, -0.10, z);
    const fall = 1 - smoothstep(0.55, 1.66, z);
    const arch = Math.min(rise, fall);
    const baseY = 0.83 + 0.08 * smoothstep(-0.80, 1.55, z);
    const roofY = baseY + 0.44 * arch + 0.03 * gauss(z, 0.18, 0.55);
    const w = 0.545 * (0.96 + 0.04 * arch);
    const crown = roofY + 0.040;
    const edge = roofY + 0.004;
    return [
      [-w, edge, z],
      [-w * 0.55, crown - 0.007, z],
      [0, crown, z],
      [w * 0.55, crown - 0.007, z],
      [w, edge, z],
      [w * 0.92, edge - 0.025, z],
      [-w * 0.92, edge - 0.025, z],
    ];
  });
}

function buildWheel(engine, scene, parent, mats, x, z, isFront) {
  const side = Math.sign(x);
  const wheelNode = createTransformNode(`wheel_${x}_${z}`);
  setParent(wheelNode, parent);

  // Sculpted tire touching y = 0
  place(scene, createTireMesh(engine, `tire_${x}_${z}`), mats.tire, { parent: wheelNode });

  // Outer machined rim lip & dark inner barrel
  place(
    scene,
    createTorus(engine, { diameter: 0.455, thickness: 0.024, tessellation: 28 }),
    mats.rim,
    { pos: [side * 0.112, 0, 0], rot: [0, 0, Math.PI / 2], parent: wheelNode }
  );
  place(
    scene,
    createCylinder(engine, { height: 0.14, diameterTop: 0.44, diameterBottom: 0.44, tessellation: 24 }),
    mats.darkTrim,
    { pos: [-side * 0.05, 0, 0], rot: [0, 0, Math.PI / 2], parent: wheelNode }
  );

  // Center hub & cap
  place(
    scene,
    createCylinder(engine, { height: 0.06, diameterTop: 0.11, diameterBottom: 0.12, tessellation: 18 }),
    mats.rim,
    { pos: [side * 0.088, 0, 0], rot: [0, 0, Math.PI / 2], parent: wheelNode }
  );
  place(
    scene,
    createCylinder(engine, { height: 0.02, diameterTop: 0.065, diameterBottom: 0.065, tessellation: 16 }),
    mats.darkTrim,
    { pos: [side * 0.116, 0, 0], rot: [0, 0, Math.PI / 2], parent: wheelNode }
  );

  // 5 twin-spoke alloy star pattern
  for (let i = 0; i < 5; i++) {
    const baseAngle = (i / 5) * Math.PI * 2;
    for (const spread of [-0.14, 0.14]) {
      const ang = baseAngle + spread;
      const rMid = 0.135;
      place(
        scene,
        createBox(engine, { width: 0.022, height: 0.175, depth: 0.022 }),
        mats.rim,
        {
          pos: [side * 0.098, Math.cos(ang) * rMid, Math.sin(ang) * rMid],
          rot: [ang, 0, side * -0.14],
          parent: wheelNode,
        }
      );
    }
  }

  // Brake rotor & performance red caliper
  place(
    scene,
    createCylinder(engine, { height: 0.024, diameterTop: 0.34, diameterBottom: 0.34, tessellation: 24 }),
    mats.rotor,
    { pos: [side * 0.042, 0, 0], rot: [0, 0, Math.PI / 2], parent: wheelNode }
  );
  const calZ = isFront ? 0.125 : -0.125;
  place(
    scene,
    createBox(engine, { width: 0.055, height: 0.125, depth: 0.07 }),
    mats.caliper,
    { pos: [side * 0.048, 0.04, calZ], rot: [isFront ? -0.3 : 0.3, 0, 0], parent: wheelNode }
  );
  // setParent preserves world transforms. Move the assembly after attaching the parts.
  setVec3(wheelNode.position, [x, 0.34, z]);
}

function addCarDetails(engine, scene, carRoot, mats) {
  // Underbody pan & dark wheel well liners (prevents seeing through from any angle)
  place(scene, createBox(engine, { width: 1.44, height: 0.08, depth: 3.85 }), mats.darkTrim, {
    pos: [0, 0.20, 0.0],
    parent: carRoot,
  });
  for (const [x, z] of [[-0.65, -1.36], [0.65, -1.36], [-0.65, 1.38], [0.65, 1.38]]) {
    place(
      scene,
      createCylinder(engine, { height: 0.36, diameterTop: 0.78, diameterBottom: 0.78, tessellation: 20 }),
      mats.darkTrim,
      { pos: [x, 0.35, z], rot: [0, 0, Math.PI / 2], parent: carRoot }
    );
  }

  // Front grille, horizontal slats & chrome surround
  place(scene, createBox(engine, { width: 1.06, height: 0.21, depth: 0.12 }), mats.darkTrim, {
    pos: [0, 0.36, -2.20],
    parent: carRoot,
  });
  place(scene, createBox(engine, { width: 1.10, height: 0.02, depth: 0.04 }), mats.chrome, {
    pos: [0, 0.465, -2.255],
    parent: carRoot,
  });
  for (const y of [0.31, 0.36, 0.41]) {
    place(scene, createBox(engine, { width: 1.00, height: 0.014, depth: 0.03 }), mats.chrome, {
      pos: [0, y, -2.252],
      parent: carRoot,
    });
  }
  // Front aerodynamic splitter & side air intakes
  place(scene, createBox(engine, { width: 1.66, height: 0.032, depth: 0.34 }), mats.darkTrim, {
    pos: [0, 0.175, -2.10],
    parent: carRoot,
  });
  for (const side of [-1, 1]) {
    place(scene, createBox(engine, { width: 0.32, height: 0.13, depth: 0.10 }), mats.darkTrim, {
      pos: [side * 0.67, 0.31, -2.11],
      rot: [0, side * -0.32, 0],
      parent: carRoot,
    });
  }

  // Swept-back LED headlights
  for (const side of [-1, 1]) {
    place(scene, createBox(engine, { width: 0.38, height: 0.095, depth: 0.24 }), mats.lightHousing, {
      pos: [side * 0.64, 0.60, -1.99],
      rot: [0.16, side * -0.40, side * -0.10],
      parent: carRoot,
    });
    // Crisp DRL light blade
    place(scene, createBox(engine, { width: 0.36, height: 0.022, depth: 0.06 }), mats.headlight, {
      pos: [side * 0.68, 0.59, -2.11],
      rot: [0.14, side * -0.42, side * -0.12],
      parent: carRoot,
    });
    // Dual projector lenses
    for (const off of [-0.065, 0.065]) {
      place(scene, createSphere(engine, { diameter: 0.062, segments: 12 }), mats.headlight, {
        pos: [side * (0.686 + off * 0.85), 0.615, -2.10 + off * 0.45],
        scale: [1, 0.8, 0.7],
        parent: carRoot,
      });
    }
  }

  // Full-width LED taillight bar & outer clusters
  place(scene, createBox(engine, { width: 1.56, height: 0.10, depth: 0.08 }), mats.lightHousing, {
    pos: [0, 0.78, 2.20],
    parent: carRoot,
  });
  place(scene, createBox(engine, { width: 1.50, height: 0.028, depth: 0.04 }), mats.taillight, {
    pos: [0, 0.785, 2.235],
    parent: carRoot,
  });
  for (const side of [-1, 1]) {
    place(scene, createBox(engine, { width: 0.34, height: 0.065, depth: 0.08 }), mats.taillight, {
      pos: [side * 0.62, 0.78, 2.19],
      rot: [0, side * 0.28, 0],
      parent: carRoot,
    });
    place(scene, createBox(engine, { width: 0.18, height: 0.022, depth: 0.04 }), mats.amber, {
      pos: [side * 0.68, 0.745, 2.20],
      rot: [0, side * 0.28, 0],
      parent: carRoot,
    });
  }

  // Rear diffuser, aero fins, license recess & quad exhaust tips
  place(scene, createBox(engine, { width: 1.48, height: 0.17, depth: 0.22 }), mats.darkTrim, {
    pos: [0, 0.26, 2.13],
    parent: carRoot,
  });
  for (const fx of [-0.30, -0.10, 0.10, 0.30]) {
    place(scene, createBox(engine, { width: 0.022, height: 0.15, depth: 0.24 }), mats.darkTrim, {
      pos: [fx, 0.25, 2.15],
      parent: carRoot,
    });
  }
  place(scene, createBox(engine, { width: 0.52, height: 0.13, depth: 0.04 }), mats.darkTrim, {
    pos: [0, 0.50, 2.23],
    parent: carRoot,
  });
  for (const ex of [-0.61, -0.49, 0.49, 0.61]) {
    place(
      scene,
      createCylinder(engine, { height: 0.16, diameterTop: 0.082, diameterBottom: 0.082, tessellation: 16 }),
      mats.chrome,
      { pos: [ex, 0.24, 2.20], rot: [Math.PI / 2, 0, 0], parent: carRoot }
    );
    place(
      scene,
      createCylinder(engine, { height: 0.17, diameterTop: 0.062, diameterBottom: 0.062, tessellation: 14 }),
      mats.darkTrim,
      { pos: [ex, 0.24, 2.205], rot: [Math.PI / 2, 0, 0], parent: carRoot }
    );
  }

  // A/C-pillars, B-pillars, side mirrors, door handles & side skirts
  for (const side of [-1, 1]) {
    // Sleek painted A-pillar -> roof rail -> C-pillar tube
    const railPath = [
      { x: side * 0.72, y: 0.85, z: -0.78 },
      { x: side * 0.56, y: 1.25, z: -0.18 },
      { x: side * 0.55, y: 1.31, z: 0.30 },
      { x: side * 0.56, y: 1.25, z: 0.84 },
      { x: side * 0.71, y: 0.93, z: 1.56 },
    ];
    place(
      scene,
      createTube(engine, { path: railPath, radius: 0.024, tessellation: 12, cap: 3 }),
      mats.body,
      { parent: carRoot }
    );

    // Chrome window beltline trim
    const beltPath = [
      { x: side * 0.77, y: 0.86, z: -0.68 },
      { x: side * 0.77, y: 0.88, z: 0.15 },
      { x: side * 0.75, y: 0.91, z: 1.15 },
    ];
    place(
      scene,
      createTube(engine, { path: beltPath, radius: 0.011, tessellation: 10, cap: 3 }),
      mats.chrome,
      { parent: carRoot }
    );

    // Dark B-pillar divider
    place(scene, createBox(engine, { width: 0.025, height: 0.42, depth: 0.065 }), mats.darkTrim, {
      pos: [side * 0.65, 1.09, 0.30],
      rot: [0.06, 0, side * 0.35],
      parent: carRoot,
    });

    // Side mirror stalk & sculpted mirror cap
    place(scene, createBox(engine, { width: 0.14, height: 0.032, depth: 0.055 }), mats.darkTrim, {
      pos: [side * 0.86, 0.88, -0.45],
      rot: [0, 0, side * 0.25],
      parent: carRoot,
    });
    place(scene, createSphere(engine, { diameter: 0.14, segments: 14 }), mats.body, {
      pos: [side * 0.95, 0.91, -0.45],
      scale: [1.35, 0.62, 0.92],
      parent: carRoot,
    });

    // Flush chrome door handle
    place(scene, createBox(engine, { width: 0.028, height: 0.028, depth: 0.19 }), mats.chrome, {
      pos: [side * 0.91, 0.74, 0.18],
      parent: carRoot,
    });

    // Sculpted lower side skirt between wheel arches
    place(scene, createBox(engine, { width: 0.14, height: 0.065, depth: 1.88 }), mats.darkTrim, {
      pos: [side * 0.83, 0.18, 0.01],
      parent: carRoot,
    });

    // Subtle front fender aero vent
    place(scene, createBox(engine, { width: 0.03, height: 0.18, depth: 0.07 }), mats.darkTrim, {
      pos: [side * 0.92, 0.56, -0.86],
      rot: [-0.22, 0, 0],
      parent: carRoot,
    });
  }
}

function buildStudioEnvironment(engine, scene) {
  // Neutral studio floor
  const floorMat = makeMat([0.79, 0.81, 0.84], [0.16, 0.17, 0.19], 28, [0.06, 0.06, 0.07]);
  place(
    scene,
    createCylinder(engine, { height: 0.02, diameterTop: 36, diameterBottom: 36, tessellation: 48 }),
    floorMat,
    { pos: [0, -0.01, 0] }
  );

  // Layered soft contact shadow under chassis & dark tire contact patches
  const outerShadowMat = makeMat([0.52, 0.54, 0.58], [0, 0, 0], 8);
  const midShadowMat = makeMat([0.30, 0.32, 0.35], [0, 0, 0], 8);
  const coreShadowMat = makeMat([0.13, 0.14, 0.16], [0, 0, 0], 8);
  const tireShadowMat = makeMat([0.07, 0.07, 0.08], [0, 0, 0], 8);

  place(scene, createShadowOval(engine, "shadowOuter", 1.24, 2.48, 0.001), outerShadowMat);
  place(scene, createShadowOval(engine, "shadowMid", 1.04, 2.24, 0.002), midShadowMat);
  place(scene, createShadowOval(engine, "shadowCore", 0.84, 1.92, 0.003), coreShadowMat);

  for (const [x, z] of [[-0.83, -1.36], [0.83, -1.36], [-0.83, 1.38], [0.83, 1.38]]) {
    place(scene, createShadowOval(engine, `tireShadow_${x}_${z}`, 0.21, 0.36, 0.004, 20), tireShadowMat, {
      pos: [x, 0, z],
    });
  }
}

async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.85, g: 0.88, b: 0.92, a: 1 };

  // Front three-quarter hero angle (-Z is front)
  const camera = createArcRotateCamera(-Math.PI / 2 + 0.62, 1.24, 8.2, { x: 0, y: 0.60, z: 0 });
  const baseFov = 0.68;
  const updateCameraFov = () => {
    const w = canvas.clientWidth || window.innerWidth || 1;
    const h = canvas.clientHeight || window.innerHeight || 1;
    const aspect = w / h;
    camera.fov = aspect < 1
      ? Math.min(1.32, 2 * Math.atan(Math.tan(baseFov / 2) / Math.max(aspect, 0.45)))
      : baseFov;
  };
  updateCameraFov();

  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, {
    lowerRadiusLimit: 3.4,
    upperRadiusLimit: 13.5,
    lowerBetaLimit: 0.22,
    upperBetaLimit: 1.50,
  }, scene);

  // Studio 3-point lighting (3 lights total)
  addToScene(scene, createHemisphericLight([0, 1, 0], 0.62));
  addToScene(scene, createDirectionalLight([-0.45, -0.88, 0.42], 0.95));
  addToScene(scene, createDirectionalLight([0.62, -0.38, -0.68], 0.45));

  const mats = {
    body: makeMat([0.05, 0.18, 0.44], [0.88, 0.93, 1.0], 96, [0.01, 0.02, 0.05]),
    glass: makeMat([0.04, 0.06, 0.09], [0.95, 0.98, 1.0], 140, [0.01, 0.015, 0.02]),
    darkTrim: makeMat([0.07, 0.075, 0.085], [0.22, 0.23, 0.25], 32),
    chrome: makeMat([0.78, 0.80, 0.84], [1.0, 1.0, 1.0], 128, [0.06, 0.06, 0.07]),
    tire: makeMat([0.055, 0.055, 0.06], [0.08, 0.08, 0.08], 12),
    rim: makeMat([0.72, 0.75, 0.80], [0.95, 0.97, 1.0], 96, [0.05, 0.05, 0.06]),
    rotor: makeMat([0.44, 0.45, 0.48], [0.60, 0.62, 0.65], 48),
    caliper: makeMat([0.78, 0.07, 0.06], [0.55, 0.25, 0.25], 48),
    lightHousing: makeMat([0.11, 0.12, 0.15], [0.45, 0.48, 0.52], 64),
    headlight: makeMat([0.95, 0.98, 1.0], [1.0, 1.0, 1.0], 128, [0.85, 0.92, 1.0]),
    taillight: makeMat([0.85, 0.04, 0.04], [1.0, 0.35, 0.35], 96, [0.78, 0.03, 0.02]),
    amber: makeMat([0.88, 0.34, 0.02], [0.6, 0.3, 0.1], 48, [0.40, 0.14, 0.0]),
  };

  buildStudioEnvironment(engine, scene);

  const carRoot = createTransformNode("carRoot");

  // Sculpted lower body, smoked glass cabin & painted roof panel
  place(scene, createLoftMesh(engine, "carBody", buildBodyRings(), true), mats.body, {
    parent: carRoot,
  });
  place(scene, createLoftMesh(engine, "carCabin", buildCabinRings(), true), mats.glass, {
    parent: carRoot,
  });
  place(scene, createLoftMesh(engine, "carRoof", buildRoofCapRings(), true), mats.body, {
    parent: carRoot,
  });

  // Exterior trim, lights, mirrors, diffuser & exhausts
  addCarDetails(engine, scene, carRoot, mats);

  // 4 detailed wheels flush with fenders and grounded at y = 0
  buildWheel(engine, scene, carRoot, mats, -0.83, -1.36, true);
  buildWheel(engine, scene, carRoot, mats, 0.83, -1.36, true);
  buildWheel(engine, scene, carRoot, mats, -0.83, 1.38, false);
  buildWheel(engine, scene, carRoot, mats, 0.83, 1.38, false);

  await registerScene(scene);
  await startEngine(engine);

  window.addEventListener("resize", () => {
    resizeEngine(engine);
    updateCameraFov();
  });
}

main().catch(console.error);
