import Rn from "rhodonite";

const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);
const c4 = (r, g, b, a = 1) => Rn.Vector4.fromCopy4(r, g, b, a);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function sampleCurve(keys, z) {
  if (z <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [z0, v0] = keys[i];
    const [z1, v1] = keys[i + 1];
    if (z <= z1) {
      const t = (z - z0) / (z1 - z0);
      const s = t * t * (3 - 2 * t);
      return lerp(v0, v1, s);
    }
  }
  return keys[keys.length - 1][1];
}

function createMeshBuilder() {
  const pos = [];
  const norm = [];
  const idx = [];

  const pushVert = (p, n) => {
    pos.push(p[0], p[1], p[2]);
    norm.push(n[0], n[1], n[2]);
    return pos.length / 3 - 1;
  };

  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

  const normalize = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l > 1e-8 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
  };

  const addQuad = (a, b, c, d) => {
    const n = normalize(cross(sub(b, a), sub(c, a)));
    const i0 = pushVert(a, n);
    const i1 = pushVert(b, n);
    const i2 = pushVert(c, n);
    const i3 = pushVert(d, n);
    idx.push(i0, i1, i2, i0, i2, i3);
  };

  const addBox = (cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const cxr = Math.cos(rx), sxr = Math.sin(rx);
    const cyr = Math.cos(ry), syr = Math.sin(ry);
    const czr = Math.cos(rz), szr = Math.sin(rz);
    const xf = (x, y, z) => {
      const y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr;
      const x2 = x * cyr + z1 * syr, z2 = -x * syr + z1 * cyr;
      const x3 = x2 * czr - y1 * szr, y3 = x2 * szr + y1 * czr;
      return [cx + x3, cy + y3, cz + z2];
    };
    const p = [
      xf(-hx, -hy, hz), xf(hx, -hy, hz), xf(hx, hy, hz), xf(-hx, hy, hz),
      xf(-hx, -hy, -hz), xf(hx, -hy, -hz), xf(hx, hy, -hz), xf(-hx, hy, -hz),
    ];
    addQuad(p[0], p[1], p[2], p[3]);
    addQuad(p[5], p[4], p[7], p[6]);
    addQuad(p[1], p[5], p[6], p[2]);
    addQuad(p[4], p[0], p[3], p[7]);
    addQuad(p[3], p[2], p[6], p[7]);
    addQuad(p[4], p[5], p[1], p[0]);
  };

  const addSmoothGrid = (rings, closedU = false, closedV = false, flip = false) => {
    const rows = rings.length;
    const cols = rings[0].length;
    const base = pos.length / 3;
    const acc = Array.from({ length: rows * cols }, () => [0, 0, 0]);
    const vid = (i, j) => i * cols + j;

    const uCount = closedU ? rows : rows - 1;
    const vCount = closedV ? cols : cols - 1;

    const addTri = (a, b, c) => {
      const pa = rings[Math.floor(a / cols)][a % cols];
      const pb = rings[Math.floor(b / cols)][b % cols];
      const pc = rings[Math.floor(c / cols)][c % cols];
      const n = cross(sub(pb, pa), sub(pc, pa));
      for (const k of [a, b, c]) {
        acc[k][0] += n[0];
        acc[k][1] += n[1];
        acc[k][2] += n[2];
      }
      idx.push(base + a, base + b, base + c);
    };

    for (let i = 0; i < uCount; i++) {
      const i1 = (i + 1) % rows;
      for (let j = 0; j < vCount; j++) {
        const j1 = (j + 1) % cols;
        const a = vid(i, j), b = vid(i1, j), c = vid(i1, j1), d = vid(i, j1);
        if (flip) {
          addTri(a, d, c);
          addTri(a, c, b);
        } else {
          addTri(a, b, c);
          addTri(a, c, d);
        }
      }
    }

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const p = rings[i][j];
        const n = normalize(acc[vid(i, j)]);
        pos.push(p[0], p[1], p[2]);
        norm.push(n[0], n[1], n[2]);
      }
    }
  };

  const addRevolveX = (profile, segs, cx, cy, cz, closedProfile = true) => {
    const rings = [];
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      rings.push(profile.map(([ax, r]) => [cx + ax, cy + r * ca, cz + r * sa]));
    }
    addSmoothGrid(rings, true, closedProfile, false);
  };

  const addDiscY = (cx, cy, cz, rx, rz, segs = 36) => {
    const n = [0, 1, 0];
    const centerIdx = pushVert([cx, cy, cz], n);
    const ringStart = pos.length / 3;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pushVert([cx + rx * Math.cos(a), cy, cz - rz * Math.sin(a)], n);
    }
    for (let i = 0; i < segs; i++) {
      idx.push(centerIdx, ringStart + i, ringStart + ((i + 1) % segs));
    }
  };

  const addRoundedRectY = (cx, cy, cz, hx, hz, r, segs = 8) => {
    const n = [0, 1, 0];
    const centerIdx = pushVert([cx, cy, cz], n);
    const ringStart = pos.length / 3;
    const pts = [];
    const corners = [
      [hx - r, -(hz - r), 0, Math.PI * 0.5],
      [-(hx - r), -(hz - r), Math.PI * 0.5, Math.PI],
      [-(hx - r), hz - r, Math.PI, Math.PI * 1.5],
      [hx - r, hz - r, Math.PI * 1.5, Math.PI * 2],
    ];
    for (const [ox, oz, a0, a1] of corners) {
      for (let i = 0; i <= segs; i++) {
        const a = lerp(a0, a1, i / segs);
        pts.push([cx + ox + r * Math.cos(a), cy, cz + oz - r * Math.sin(a)]);
      }
    }
    for (const p of pts) pushVert(p, n);
    for (let i = 0; i < pts.length; i++) {
      idx.push(centerIdx, ringStart + i, ringStart + ((i + 1) % pts.length));
    }
  };

  const build = (engine, material) => {
    const prim = new Rn.Primitive(engine);
    prim.copyVertexData({
      attributes: [new Float32Array(pos), new Float32Array(norm)],
      attributeSemantics: [
        Rn.VertexAttribute.Position.XYZ,
        Rn.VertexAttribute.Normal.XYZ,
      ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(idx),
      material,
    });
    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(prim);
    const entity = Rn.createMeshEntity(engine);
    entity.getMesh().setMesh(mesh);
    return entity;
  };

  return { addQuad, addBox, addSmoothGrid, addRevolveX, addDiscY, addRoundedRectY, build };
}

function makeMaterial(engine, color, constant = false) {
  const m = Rn.MaterialHelper.createClassicUberMaterial(engine, {
    isLighting: !constant,
    isSkinning: false,
  });
  m.params.shadingModel = constant
    ? Rn.ShadingModel.Constant.index
    : Rn.ShadingModel.Lambert.index;
  m.params.diffuseColorFactor = color;
  return m;
}

function buildCar(engine) {
  const mat = {
    body: makeMaterial(engine, c4(0.76, 0.09, 0.12)),
    glass: makeMaterial(engine, c4(0.11, 0.16, 0.22)),
    sheen: makeMaterial(engine, c4(0.46, 0.56, 0.66)),
    glossBlack: makeMaterial(engine, c4(0.06, 0.07, 0.09)),
    darkTrim: makeMaterial(engine, c4(0.11, 0.12, 0.14)),
    chrome: makeMaterial(engine, c4(0.84, 0.86, 0.90)),
    tire: makeMaterial(engine, c4(0.09, 0.095, 0.105)),
    alloy: makeMaterial(engine, c4(0.80, 0.82, 0.86)),
    rotor: makeMaterial(engine, c4(0.56, 0.58, 0.61)),
    caliper: makeMaterial(engine, c4(0.86, 0.12, 0.10)),
    headGlow: makeMaterial(engine, c4(0.98, 0.99, 1.0), true),
    tailGlow: makeMaterial(engine, c4(0.98, 0.08, 0.07), true),
    amberGlow: makeMaterial(engine, c4(1.0, 0.58, 0.08), true),
    floor: makeMaterial(engine, c4(0.78, 0.81, 0.85)),
    shadowOuter: makeMaterial(engine, c4(0.64, 0.67, 0.72)),
    shadowMid: makeMaterial(engine, c4(0.44, 0.47, 0.52)),
    shadowCore: makeMaterial(engine, c4(0.22, 0.24, 0.28)),
  };

  // Studio floor & multi-layered soft contact shadow
  const floorB = createMeshBuilder();
  floorB.addDiscY(0, 0, 0, 24, 24, 64);
  floorB.build(engine, mat.floor);

  const shOuter = createMeshBuilder();
  shOuter.addRoundedRectY(0, 0.002, 0.02, 1.38, 2.52, 0.62, 10);
  shOuter.build(engine, mat.shadowOuter);

  const shMid = createMeshBuilder();
  shMid.addRoundedRectY(0, 0.004, 0.02, 1.12, 2.24, 0.45, 10);
  shMid.build(engine, mat.shadowMid);

  const shCore = createMeshBuilder();
  shCore.addRoundedRectY(0, 0.006, 0.0, 0.88, 1.92, 0.34, 8);
  const zF = 1.37, zR = -1.37, xW = 0.82, rTire = 0.34;
  for (const sx of [-1, 1]) {
    for (const wz of [zF, zR]) {
      shCore.addDiscY(sx * xW, 0.007, wz, 0.19, 0.36, 20);
    }
  }
  shCore.build(engine, mat.shadowCore);

  // Main sculpted GT body loft
  const widthKeys = [
    [-2.20, 0.52], [-2.14, 0.74], [-2.00, 0.89], [-1.70, 0.96],
    [-1.32, 0.98], [-0.85, 0.94], [0.05, 0.915], [0.85, 0.945],
    [1.37, 0.965], [1.78, 0.93], [2.04, 0.84], [2.18, 0.68], [2.25, 0.44],
  ];
  const beltKeys = [
    [-2.20, 0.74], [-2.12, 0.84], [-1.98, 0.91], [-1.65, 0.91],
    [-1.25, 0.91], [-0.60, 0.875], [0.15, 0.855], [0.80, 0.84],
    [1.37, 0.79], [1.80, 0.71], [2.06, 0.61], [2.20, 0.50], [2.25, 0.42],
  ];
  const centerKeys = [
    [-2.20, 0.75], [-2.00, 0.93], [-1.55, 0.94], [-0.70, 0.90],
    [0.80, 0.87], [1.37, 0.83], [1.85, 0.72], [2.10, 0.60], [2.25, 0.44],
  ];
  const sillKeys = [
    [-2.20, 0.34], [-2.08, 0.22], [-1.85, 0.16], [1.88, 0.15],
    [2.10, 0.18], [2.25, 0.28],
  ];

  const archLift = (z, zW) => {
    const d = Math.abs(z - zW);
    if (d >= 0.405) return 0;
    const t = d / 0.405;
    return (0.735 - 0.15) * Math.sqrt(Math.max(0, 1 - t * t));
  };

  const zList = [
    -2.20, -2.17, -2.11, -2.02, -1.90, -1.78,
    -1.74, -1.67, -1.58, -1.48, -1.37, -1.26, -1.16, -1.07, -1.00, -0.96,
    -0.80, -0.55, -0.25, 0.05, 0.35, 0.65, 0.85, 0.96,
    1.00, 1.07, 1.16, 1.26, 1.37, 1.48, 1.58, 1.67, 1.74, 1.78,
    1.90, 2.02, 2.12, 2.19, 2.24, 2.26,
  ];

  const bodyRings = [];
  for (let zi = 0; zi < zList.length; zi++) {
    const z = zList[zi];
    const isEnd = zi === 0 || zi === zList.length - 1;
    const w = isEnd ? 0.04 : sampleCurve(widthKeys, z);
    const yBelt = sampleCurve(beltKeys, z);
    const yCent = sampleCurve(centerKeys, z);
    const lift = Math.max(archLift(z, zF), archLift(z, zR));
    const yBot = isEnd ? lerp(sampleCurve(sillKeys, z), yCent, 0.5) : sampleCurve(sillKeys, z) + lift;
    const hSide = Math.max(0.03, yBelt - yBot);
    const flare = lift > 0.01 ? 0.022 * Math.sin(clamp(lift / 0.585, 0, 1) * Math.PI * 0.5) : 0;
    const xIn = isEnd ? 0.01 : Math.min(w * 0.82, lift > 0.01 ? 0.68 : 0.60);
    const wLip = w + flare;

    const half = [
      [0, yBot + 0.01],
      [xIn, yBot + 0.015],
      [wLip * 0.93, yBot],
      [wLip * 0.99, yBot + hSide * 0.28],
      [wLip * 1.01, yBot + hSide * 0.58],
      [w * 0.97, yBot + hSide * 0.85],
      [w * 0.90, yBelt],
      [w * 0.70, lerp(yBelt, yCent, 0.65) + 0.015],
      [w * 0.36, yCent - 0.004],
      [0, yCent],
    ];
    const ring = [];
    for (let j = 0; j < half.length; j++) ring.push([half[j][0], half[j][1], z]);
    for (let j = half.length - 2; j >= 1; j--) ring.push([-half[j][0], half[j][1], z]);
    bodyRings.push(ring);
  }

  const bodyB = createMeshBuilder();
  bodyB.addSmoothGrid(bodyRings, false, true, true);

  // Greenhouse glass canopy
  const cabinStations = [
    [-1.68, 0.89, 0.915, 0.73, 0.63],
    [-1.38, 0.89, 1.05, 0.76, 0.61],
    [-1.08, 0.88, 1.20, 0.77, 0.59],
    [-0.80, 0.87, 1.295, 0.78, 0.57],
    [-0.45, 0.86, 1.335, 0.785, 0.575],
    [-0.12, 0.85, 1.34, 0.785, 0.585],
    [0.20, 0.84, 1.305, 0.78, 0.595],
    [0.44, 0.84, 1.15, 0.77, 0.65],
    [0.66, 0.835, 0.99, 0.76, 0.70],
    [0.85, 0.825, 0.855, 0.74, 0.71],
  ];

  const buildCanopyRings = (inset = 0) =>
    cabinStations.map(([z, yb, yt, wb, wt]) => {
      const h = Math.max(0.02, yt - yb);
      const half = [
        [0, yb],
        [wb - inset, yb],
        [lerp(wb, wt, 0.35) - inset + 0.015, yb + h * 0.35],
        [lerp(wb, wt, 0.72) - inset + 0.01, yb + h * 0.72],
        [wt - inset, yt - 0.01],
        [(wt - inset) * 0.55, yt + 0.018],
        [0, yt + 0.028],
      ];
      const ring = [];
      for (let j = 0; j < half.length; j++) ring.push([half[j][0], half[j][1], z]);
      for (let j = half.length - 2; j >= 1; j--) ring.push([-half[j][0], half[j][1], z]);
      return ring;
    });

  const glassB = createMeshBuilder();
  glassB.addSmoothGrid(buildCanopyRings(0.006), false, true, true);
  glassB.build(engine, mat.glass);

  // Glossy reflection sheen accents on windshield & side windows
  const sheenB = createMeshBuilder();
  sheenB.addQuad(
    [-0.44, 1.24, 0.32], [0.06, 1.24, 0.32],
    [-0.24, 0.96, 0.72], [-0.56, 0.96, 0.72]
  );
  sheenB.addQuad(
    [0.24, 1.22, 0.35], [0.42, 1.22, 0.35],
    [0.30, 0.98, 0.69], [0.16, 0.98, 0.69]
  );
  sheenB.addQuad(
    [0.32, 1.18, -1.10], [-0.18, 1.18, -1.10],
    [-0.36, 0.99, -1.50], [0.06, 0.99, -1.50]
  );
  sheenB.build(engine, mat.sheen);

  // Body-colored roof cant rails (A-pillar to C-pillar arches) & side mirror caps
  for (const sx of [-1, 1]) {
    const railRings = cabinStations.map(([z, yb, yt, wb, wt]) => {
      const xOut = wt + 0.015;
      const xIn = wt - 0.055;
      const yTop = yt + 0.006;
      const yLow = yt - 0.042;
      const r = [
        [sx * xIn, yLow, z],
        [sx * xOut, yLow, z],
        [sx * (xOut + 0.006), yTop - 0.008, z],
        [sx * xIn, yTop + 0.008, z],
      ];
      return sx > 0 ? r : r.reverse();
    });
    bodyB.addSmoothGrid(railRings, false, true, true);

    // Side mirror cap
    bodyB.addBox(sx * 0.97, 0.92, 0.56, 0.16, 0.085, 0.13, 0, sx * -0.18, sx * 0.08);
  }
  bodyB.build(engine, mat.body);

  // Gloss black panoramic roof, B-pillars, mirror stalks, window frames
  const gBlackB = createMeshBuilder();
  const roofSlice = cabinStations.slice(3, 7);
  const roofRings = roofSlice.map(([z, , yt, , wt]) => {
    const w = wt - 0.048;
    return [
      [-w, yt - 0.01, z],
      [w, yt - 0.01, z],
      [w, yt + 0.012, z],
      [w * 0.5, yt + 0.032, z],
      [0, yt + 0.04, z],
      [-w * 0.5, yt + 0.032, z],
      [-w, yt + 0.012, z],
    ];
  });
  gBlackB.addSmoothGrid(roofRings, false, true, true);
  for (const sx of [-1, 1]) {
    gBlackB.addBox(sx * 0.69, 1.09, -0.32, 0.04, 0.44, 0.07, 0.18, 0, sx * -0.42);
    gBlackB.addBox(sx * 0.87, 0.87, 0.58, 0.14, 0.04, 0.06, 0, sx * -0.2, sx * 0.35);
    gBlackB.addBox(sx * 0.97, 0.92, 0.495, 0.14, 0.07, 0.012, 0, sx * -0.18, sx * 0.08);
  }
  gBlackB.build(engine, mat.glossBlack);

  // Dark matte underbody, wheelhouse liners, grille, splitter, skirts, diffuser, light housings
  const trimB = createMeshBuilder();
  trimB.addBox(0, 0.155, 0.0, 1.24, 0.04, 3.85);
  for (const sx of [-1, 1]) {
    for (const wz of [zF, zR]) {
      trimB.addBox(sx * 0.62, 0.44, wz, 0.06, 0.56, 0.82);
    }
    // Side skirts & fender vents
    trimB.addBox(sx * 0.89, 0.155, 0.0, 0.10, 0.05, 1.92);
    trimB.addBox(sx * 0.935, 0.56, 0.88, 0.03, 0.17, 0.14, 0, sx * 0.12, 0);
    // Front side air intakes & headlight housings
    trimB.addBox(sx * 0.60, 0.31, 2.13, 0.30, 0.15, 0.12, 0, sx * 0.34, 0);
    trimB.addBox(sx * 0.66, 0.58, 2.02, 0.30, 0.11, 0.24, 0.26, sx * 0.42, sx * -0.14);
    // Exhaust inner bores
    trimB.addRevolveX([[-0.06, 0.032], [0.06, 0.032], [0.06, 0.002], [-0.06, 0.002]], 16, sx * 0.52, 0.23, -2.18, true);
    trimB.addRevolveX([[-0.06, 0.032], [0.06, 0.032], [0.06, 0.002], [-0.06, 0.002]], 16, sx * 0.63, 0.23, -2.16, true);
  }
  // Front main grille & lower splitter
  trimB.addBox(0, 0.33, 2.21, 0.90, 0.20, 0.10);
  trimB.addBox(0, 0.175, 2.14, 1.48, 0.035, 0.26);
  for (let i = -1; i <= 1; i++) {
    trimB.addBox(0, 0.33 + i * 0.055, 2.255, 0.84, 0.016, 0.03);
  }
  // Rear taillight dark panel, diffuser & aero fins
  trimB.addBox(0, 0.77, -2.155, 1.46, 0.13, 0.09);
  trimB.addBox(0, 0.24, -2.12, 1.46, 0.18, 0.18);
  for (const fx of [-0.30, -0.10, 0.10, 0.30]) {
    trimB.addBox(fx, 0.21, -2.19, 0.024, 0.13, 0.14, 0.18, 0, 0);
  }
  // Rear plate recess
  trimB.addBox(0, 0.51, -2.18, 0.52, 0.15, 0.03);
  trimB.build(engine, mat.darkTrim);

  // Satin chrome trim: window line, door handles, fender fins, grille bar, quad exhaust tips
  const chromeB = createMeshBuilder();
  chromeB.addBox(0, 0.33, 2.265, 0.86, 0.022, 0.02);
  for (const sx of [-1, 1]) {
    chromeB.addBox(sx * 0.79, 0.86, -0.18, 0.018, 0.02, 1.46, -0.025, 0, 0);
    chromeB.addBox(sx * 0.925, 0.75, -0.22, 0.025, 0.028, 0.16);
    chromeB.addBox(sx * 0.948, 0.56, 0.88, 0.018, 0.024, 0.15, 0, sx * 0.12, 0);
    // Exhaust tips (oriented along Z using boxes/rings)
    for (const [ex, ez] of [[0.52, -2.18], [0.63, -2.16]]) {
      const exRings = [];
      const segs = 18;
      for (let k = 0; k < segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        exRings.push([
          [sx * ex + 0.044 * ca, 0.23 + 0.044 * sa, ez + 0.05],
          [sx * ex + 0.044 * ca, 0.23 + 0.044 * sa, ez - 0.06],
          [sx * ex + 0.034 * ca, 0.23 + 0.034 * sa, ez - 0.06],
          [sx * ex + 0.034 * ca, 0.23 + 0.034 * sa, ez + 0.05],
        ]);
      }
      chromeB.addSmoothGrid(exRings, true, true, true);
    }
  }
  chromeB.build(engine, mat.chrome);

  // Glowing LED Headlights & DRLs + Reverse Lights
  const headB = createMeshBuilder();
  for (const sx of [-1, 1]) {
    headB.addBox(sx * 0.67, 0.565, 2.10, 0.27, 0.026, 0.06, 0.12, sx * 0.44, sx * -0.14);
    headB.addBox(sx * 0.72, 0.60, 2.04, 0.08, 0.055, 0.06, 0.15, sx * 0.42, 0);
    headB.addBox(sx * 0.61, 0.59, 2.11, 0.07, 0.05, 0.06, 0.15, sx * 0.42, 0);
    // Reverse light accents
    headB.addBox(sx * 0.46, 0.74, -2.20, 0.16, 0.022, 0.02);
  }
  headB.build(engine, mat.headGlow);

  // Glowing LED Taillight Bar & Signature
  const tailB = createMeshBuilder();
  tailB.addBox(0, 0.785, -2.195, 1.40, 0.034, 0.03);
  for (const sx of [-1, 1]) {
    tailB.addBox(sx * 0.66, 0.76, -2.175, 0.22, 0.08, 0.06, 0, sx * -0.24, 0);
    tailB.addBox(sx * 0.74, 0.77, -2.12, 0.08, 0.065, 0.12, 0, sx * -0.45, 0);
  }
  tailB.build(engine, mat.tailGlow);

  // Subtle side indicator accents
  const amberB = createMeshBuilder();
  for (const sx of [-1, 1]) {
    amberB.addBox(sx * 0.99, 0.915, 0.625, 0.10, 0.016, 0.018, 0, sx * -0.18, sx * 0.08);
  }
  amberB.build(engine, mat.amberGlow);

  // 4 Detailed Wheels: Revolved Tires, Deep-Dish 10-Spoke Alloy Rims, Brake Discs & Calipers
  const tireB = createMeshBuilder();
  const alloyB = createMeshBuilder();
  const rotorB = createMeshBuilder();
  const caliperB = createMeshBuilder();

  const tireProfile = [
    [-0.125, 0.235], [-0.128, 0.285], [-0.118, 0.328], [-0.095, 0.340],
    [0.095, 0.340], [0.118, 0.328], [0.128, 0.285], [0.125, 0.235],
    [0.105, 0.228], [-0.105, 0.228],
  ];
  const rimProfile = [
    [-0.105, 0.232], [0.108, 0.232], [0.116, 0.240], [0.116, 0.215],
    [0.085, 0.205], [-0.095, 0.205], [-0.105, 0.215],
  ];
  const hubProfile = [
    [-0.02, 0.055], [0.068, 0.055], [0.076, 0.042], [0.076, 0.002], [-0.02, 0.002],
  ];
  const rotorProfile = [
    [-0.022, 0.175], [0.008, 0.175], [0.008, 0.055], [-0.022, 0.055],
  ];

  for (const sx of [-1, 1]) {
    const mir = (p) => p.map(([ax, r]) => [sx * ax, r]);
    const profOrder = (p) => (sx > 0 ? p : mir(p).reverse());
    for (const wz of [zF, zR]) {
      const wx = sx * xW;
      const wy = rTire;
      tireB.addRevolveX(profOrder(tireProfile), 36, wx, wy, wz, true);
      alloyB.addRevolveX(profOrder(rimProfile), 32, wx, wy, wz, true);
      alloyB.addRevolveX(profOrder(hubProfile), 20, wx, wy, wz, true);
      rotorB.addRevolveX(profOrder(rotorProfile), 24, wx, wy, wz, true);

      // 5 twin-spokes (10 sculpted alloy spokes) + 5 lug nuts
      for (let s = 0; s < 5; s++) {
        const baseA = (s / 5) * Math.PI * 2;
        for (const offset of [-0.18, 0.18]) {
          const a = baseA + offset;
          const rMid = 0.132;
          const cy = wy + Math.cos(a) * rMid;
          const cz = wz + Math.sin(a) * rMid;
          alloyB.addBox(wx + sx * 0.062, cy, cz, 0.026, 0.165, 0.022, a, 0, 0);
        }
        const lugY = wy + Math.cos(baseA) * 0.036;
        const lugZ = wz + Math.sin(baseA) * 0.036;
        alloyB.addBox(wx + sx * 0.075, lugY, lugZ, 0.014, 0.013, 0.013, baseA, 0, 0);
      }

      // Brake caliper positioned toward center of wheelbase
      const calZ = wz + (wz > 0 ? -0.145 : 0.145);
      caliperB.addBox(wx - sx * 0.004, wy + 0.035, calZ, 0.056, 0.115, 0.065, wz > 0 ? -0.22 : 0.22, 0, 0);
    }
  }
  tireB.build(engine, mat.tire);
  alloyB.build(engine, mat.alloy);
  rotorB.build(engine, mat.rotor);
  caliperB.build(engine, mat.caliper);
}

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";

  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas,
  });

  // Camera
  const camera = Rn.createCameraEntity(engine, true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.zNear = 0.05;
  cam.zFar = 100;

  // 3-point studio lighting for sculpted highlights from all 360 degrees
  const keyLight = Rn.createLightEntity(engine);
  keyLight.getLight().type = Rn.LightType.Directional;
  keyLight.getLight().intensity = 1.05;
  keyLight.localEulerAngles = v(-0.72, -0.55, 0);

  const rimLight = Rn.createLightEntity(engine);
  rimLight.getLight().type = Rn.LightType.Directional;
  rimLight.getLight().intensity = 0.45;
  rimLight.localEulerAngles = v(-0.55, 2.45, 0);

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.36;

  buildCar(engine);

  // Orbit camera state (front 3/4 initial view)
  const target = [0, 0.56, 0.02];
  let yaw = 0.62, pitch = 0.23, dist = 8.35;
  let tYaw = yaw, tPitch = pitch, tDist = dist;
  let camDirty = true;

  function updateCamera() {
    const cp = Math.cos(pitch);
    const cx = target[0] + dist * cp * Math.sin(yaw);
    const cy = target[1] + dist * Math.sin(pitch);
    const cz = target[2] + dist * cp * Math.cos(yaw);
    camera.localPosition = v(cx, cy, cz);
    const dx = target[0] - cx, dy = target[1] - cy, dz = target[2] - cz;
    const len = Math.hypot(dx, dy, dz) || 1;
    cam.direction = v(dx / len, dy / len, dz / len);
    // Recompute the camera's up vector on every orbit to prevent roll.
    const sp = Math.sin(pitch);
    cam.up = v(-sp * Math.sin(yaw), cp, -sp * Math.cos(yaw));
  }

  // Responsive resize: maintains comfortable horizontal framing on portrait screens too
  const baseFovy = 36;
  const baseHalfTan = Math.tan((baseFovy * Math.PI) / 360);
  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    engine.resizeCanvas(w, h);
    const aspect = canvas.width / canvas.height;
    cam.aspect = aspect;
    const fovy = aspect < 1
      ? Math.min(85, (2 * Math.atan(baseHalfTan / aspect) * 180) / Math.PI)
      : baseFovy;
    cam.setFovyAndChangeFocalLength(fovy);
  }
  resize();
  window.addEventListener("resize", resize);

  // Pointer drag (mouse & touch) + pinch zoom + wheel zoom
  const pointers = new Map();
  let lastPinch = 0;

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = "grabbing";
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (pointers.size === 1) {
      tYaw -= dx * 0.0075;
      tPitch = clamp(tPitch + dy * 0.006, 0.06, 1.42);
      camDirty = true;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinch > 0) {
        tDist = clamp(tDist * (lastPinch / Math.max(1, d)), 3.6, 13.0);
        camDirty = true;
      }
      lastPinch = d;
    }
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = 0;
    if (pointers.size === 0) canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const scale = Math.exp(clamp(e.deltaY, -180, 180) * 0.0014);
    tDist = clamp(tDist * scale, 3.6, 13.0);
    camDirty = true;
  }, { passive: false });

  updateCamera();
  const bg = c4(0.84, 0.88, 0.92, 1);

  engine.startRenderLoop(() => {
    if (camDirty) {
      yaw += (tYaw - yaw) * 0.18;
      pitch += (tPitch - pitch) * 0.18;
      dist += (tDist - dist) * 0.18;
      if (
        Math.abs(tYaw - yaw) < 1e-4 &&
        Math.abs(tPitch - pitch) < 1e-4 &&
        Math.abs(tDist - dist) < 1e-4
      ) {
        yaw = tYaw;
        pitch = tPitch;
        dist = tDist;
        camDirty = false;
      }
      updateCamera();
    }
    engine.processAuto(bg);
  });
}

main().catch(console.error);
