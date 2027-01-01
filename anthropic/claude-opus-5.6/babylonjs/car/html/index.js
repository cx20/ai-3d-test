function createScene() {
  const B = BABYLON;
  const scene = new B.Scene(engine);
  const V = (x, y, z) => new B.Vector3(x, y, z);
  const C = (r, g, b) => new B.Color3(r, g, b);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const gauss = (x) => Math.exp(-x * x);

  // 単調3次補間: 制御点から滑らかなボディラインを作る
  const curve = (p) => {
    const n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    for (let i = 0; i < n; i++) {
      if (i === 0) m.push(d[0]);
      else if (i === n - 1) m.push(d[n - 2]);
      else m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    }
    return (x) => {
      x = clamp(x, p[0][0], p[n - 1][0]);
      let i = 0;
      while (i < n - 2 && x > p[i + 1][0]) i++;
      const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i]
        + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  };

  // ---------- スタジオ環境(コード生成の反射キューブ) ----------
  const envSize = 256;
  const band = (x, a, b, e) => smooth(a - e, a + e, x) * (1 - smooth(b - e, b + e, x));
  const envLight = (x, y, z) => {
    let v = y > 0 ? lerp(0.42, 0.13, Math.pow(y, 0.6)) : lerp(0.36, 0.2, -y);
    const az = Math.abs(z) + 1e-5, ax = Math.abs(x) + 1e-5;
    v *= 1 - 0.55 * band(y, -0.03, 0.16, 0.05);
    if (y > 0.05) v = lerp(v, 1, band(x / y, -1.7, 1.7, 0.08) * band(z / y, -0.42, 0.42, 0.05));
    v = lerp(v, 0.92, band(y / az, 0.34, 0.68, 0.04) * band(x / az, -1.5, 1.5, 0.08));
    v = lerp(v, 0.85, band(y / ax, 0.34, 0.75, 0.05) * band(z / ax, -0.55, 0.55, 0.05));
    return v;
  };
  const faceDir = [
    (s, t) => [1, -t, -s], (s, t) => [-1, -t, s],
    (s, t) => [s, 1, t], (s, t) => [s, -1, -t],
    (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1]
  ];
  const faces = faceDir.map((fn) => {
    const a = new Uint8Array(envSize * envSize * 4);
    for (let j = 0; j < envSize; j++) for (let i = 0; i < envSize; i++) {
      const d = fn((i + 0.5) / envSize * 2 - 1, (j + 0.5) / envSize * 2 - 1);
      const l = Math.hypot(d[0], d[1], d[2]);
      const v = envLight(d[0] / l, d[1] / l, d[2] / l);
      const o = (j * envSize + i) * 4;
      a[o] = 255 * Math.pow(v * 0.98, 1 / 2.2);
      a[o + 1] = 255 * Math.pow(v * 0.99, 1 / 2.2);
      a[o + 2] = 255 * Math.pow(v, 1 / 2.2);
      a[o + 3] = 255;
    }
    return a;
  });
  const env = new B.RawCubeTexture(scene, faces, envSize,
    B.Constants.TEXTUREFORMAT_RGBA, B.Constants.TEXTURETYPE_UNSIGNED_BYTE,
    true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
  env.coordinatesMode = B.Texture.CUBIC_MODE;
  env.gammaSpace = true;
  env.level = 1.7;
  const sp = new B.SphericalPolynomial();
  sp.xx = V(0.36, 0.365, 0.37);
  sp.yy = V(0.38, 0.385, 0.39);
  sp.zz = V(0.36, 0.365, 0.37);
  sp.y = V(0.1, 0.1, 0.1);
  env.sphericalPolynomial = sp;
  scene.environmentTexture = env;

  const ip = scene.imageProcessingConfiguration;
  ip.toneMappingEnabled = true;
  ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = 1.15;
  ip.contrast = 1.1;

  // ---------- マテリアル ----------
  const pbr = (name, col, metallic, roughness, coat = 0) => {
    const m = new B.PBRMaterial(name, scene);
    m.albedoColor = col;
    m.metallic = metallic;
    m.roughness = roughness;
    m.backFaceCulling = false;
    m.twoSidedLighting = true;
    if (coat) {
      m.clearCoat.isEnabled = true;
      m.clearCoat.intensity = coat;
      m.clearCoat.roughness = 0.03;
    }
    return m;
  };
  const paint = pbr("paint", C(0.012, 0.11, 0.29), 0.5, 0.33, 1);
  const gloss = pbr("glossBlack", C(0.008, 0.009, 0.011), 0, 0.2, 1);
  const matte = pbr("matteBlack", C(0.012, 0.012, 0.013), 0, 0.85);
  const seam = pbr("seam", C(0.003, 0.003, 0.004), 0, 0.9);
  const cabin = pbr("interior", C(0.03, 0.03, 0.034), 0, 0.8);
  const seatMat = pbr("seat", C(0.2, 0.16, 0.12), 0, 0.7);
  const rubber = pbr("rubber", C(0.014, 0.014, 0.015), 0, 0.82);
  const alloy = pbr("alloy", C(0.72, 0.74, 0.77), 1, 0.25);
  const darkAlloy = pbr("darkAlloy", C(0.16, 0.17, 0.18), 1, 0.38);
  const chrome = pbr("chrome", C(0.85, 0.86, 0.88), 1, 0.1);
  const steel = pbr("steel", C(0.45, 0.45, 0.46), 1, 0.35);
  const caliperMat = pbr("caliper", C(0.7, 0.12, 0.015), 0, 0.35, 1);
  const plateMat = pbr("plate", C(0.75, 0.75, 0.72), 0, 0.45);
  const white = pbr("led", C(1, 1, 1), 0, 0.3);
  white.emissiveColor = C(1, 1, 1);
  white.emissiveIntensity = 1.7;
  const redLens = pbr("redLens", C(0.22, 0.004, 0.008), 0, 0.15, 1);
  redLens.emissiveColor = C(0.06, 0.001, 0.002);
  const redLed = pbr("redLed", C(0.8, 0.01, 0.015), 0, 0.3);
  redLed.emissiveColor = C(1, 0.015, 0.02);
  redLed.emissiveIntensity = 1.2;
  const glass = pbr("glass", C(0.008, 0.012, 0.015), 0, 0.03);
  glass.alpha = 0.78;
  glass.backFaceCulling = true;
  glass.twoSidedLighting = false;

  const car = new B.TransformNode("car", scene);

  // ---------- メッシュ生成ヘルパー ----------
  const gridIndices = (rows, cols) => {
    const I = [];
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = a + cols;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return I;
  };
  const normalsOf = (P, I) => { const n = []; B.VertexData.ComputeNormals(P, I, n); return n; };
  const flip = (I) => {
    for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
  };
  const makeMesh = (name, P, I, N, mat, parent = car) => {
    const m = new B.Mesh(name, scene);
    const d = new B.VertexData();
    d.positions = P;
    d.indices = I;
    d.normals = N;
    d.applyToMesh(m);
    m.material = mat;
    m.parent = parent;
    return m;
  };
  const gridMesh = (name, rows, mat, parent = car) => {
    const P = rows.flat(2), I = gridIndices(rows.length, rows[0].length);
    return makeMesh(name, P, I, normalsOf(P, I), mat, parent);
  };
  const tube = (name, path, radius, mat, parent = car) => {
    const m = B.MeshBuilder.CreateTube(name, { path, radius, tessellation: 8, cap: B.Mesh.CAP_ALL }, scene);
    m.material = mat;
    m.parent = parent;
    return m;
  };
  // 角丸の箱として使える超楕円体
  const blob = (name, sx, sy, sz, e, mat, pos, parent = car) => {
    const P = [], N = [], nu = 28, nv = 18;
    const pw = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
      const a = -Math.PI / 2 + Math.PI * i / nv, b = Math.PI * 2 * j / nu;
      const ca = Math.max(0, Math.cos(a)), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      P.push(sx / 2 * pw(ca, e) * pw(cb, e), sy / 2 * pw(sa, e), sz / 2 * pw(ca, e) * pw(sb, e));
      const n = V(pw(ca, 2 - e) * pw(cb, 2 - e) / sx, pw(sa, 2 - e) / sy, pw(ca, 2 - e) * pw(sb, 2 - e) / sz).normalize();
      N.push(n.x, n.y, n.z);
    }
    const I = gridIndices(nv + 1, nu + 1), G = normalsOf(P, I);
    let dot = 0;
    for (let i = 0; i < N.length; i++) dot += N[i] * G[i];
    if (dot < 0) flip(I);
    const m = makeMesh(name, P, I, N, mat, parent);
    m.position = pos;
    return m;
  };

  // ---------- ボディ形状の定義 (+X が前, 単位 m) ----------
  const NOSE = 2.28, TAIL = -2.3, XF = 1.84, XR = -1.84;
  const AXLE = 1.4, ARCH = 0.4, WHEEL_R = 0.345, WHEEL_Z = 0.78;
  const topC = curve([[-2.3, 0.97], [-2.0, 1.03], [-1.2, 1.02], [0, 0.99], [0.95, 0.96], [1.5, 0.9], [2.0, 0.82], [2.28, 0.75]]);
  const midC = curve([[-2.3, 0.72], [-1.4, 0.71], [0, 0.67], [1.4, 0.68], [2.28, 0.58]]);
  const widC = curve([[-2.3, 0.84], [-1.9, 0.905], [-1.4, 0.93], [0, 0.908], [1.4, 0.926], [1.9, 0.885], [2.28, 0.8]]);
  const sillC = curve([[-2.3, 0.25], [-1.8, 0.2], [0, 0.19], [1.8, 0.19], [2.28, 0.2]]);
  const bottom = (x) => {
    const dx = Math.abs(Math.abs(x) - AXLE);
    return dx <= ARCH + 1e-6 ? WHEEL_R + Math.sqrt(Math.max(0, ARCH * ARCH - dx * dx)) : sillC(x);
  };
  const noseX = (y, z) => NOSE - 0.24 * Math.pow(Math.abs(z) / 0.85, 2.5)
    - 0.08 * Math.pow(Math.max(0, y - 0.5) / 0.2, 2) - 0.05 * Math.pow(Math.max(0, 0.35 - y) / 0.15, 2);
  const tailX = (y, z) => TAIL + 0.16 * Math.pow(Math.abs(z) / 0.85, 2.6)
    + 0.05 * Math.pow(Math.max(0, y - 0.78) / 0.2, 2) + 0.12 * Math.pow(Math.max(0, 0.6 - y) / 0.35, 2);
  const section = (X) => {
    const front = X > 0;
    const t = clamp(front ? (X - XF) / (NOSE - XF) : (X - XR) / (TAIL - XR));
    const q = clamp((t - 0.7) / 0.3), d = 0.05 * (1 - Math.sqrt(Math.max(0, 1 - q * q)));
    return { X, t, front, W: widC(X) - d, yM: midC(X), yT: topC(X) - d, yb: bottom(X) + d };
  };
  const sideAt = (c, y) => {
    if (y > c.yM) {
      const h = clamp((y - c.yM) / (c.yT - c.yM));
      return c.W * Math.pow(Math.max(0, 1 - Math.pow(h, 2.5)), 1 / 3.5);
    }
    const scoop = smooth(-1.0, -0.65, c.X) * (1 - smooth(0.65, 1.0, c.X));
    return c.W * (1 - 0.07 * Math.pow((c.yM - y) / 0.5, 2)) - 0.022 * gauss((y - 0.42) / 0.1) * scoop;
  };
  const topAt = (c, z) => {
    const a = Math.abs(z);
    const bulge = 0.013 * gauss((a - 0.45) / 0.1) * smooth(0.8, 1.3, c.X) * (1 - smooth(1.65, 2.1, c.X));
    return c.yM + (c.yT - c.yM) * Math.pow(Math.max(0, 1 - Math.pow(a / c.W, 3.5)), 0.4) + bulge;
  };
  const placeX = (c, y, z) => c.t > 0
    ? (c.front ? lerp(XF, noseX(y, z), c.t) : lerp(XR, tailX(y, z), c.t)) : c.X;
  const deck = (X, z, off = 0) => {
    const c = section(X), y = topAt(c, z);
    return V(placeX(c, y, z), y + off, z);
  };

  // ---------- キャビン形状の定義 ----------
  const roofC = curve([[-1.85, 0.98], [-1.5, 1.11], [-1.0, 1.29], [-0.4, 1.405], [0, 1.425], [0.35, 1.385], [0.7, 1.19], [1.1, 0.91]]);
  const beltC = curve([[-1.85, 0.6], [-1.0, 0.72], [0, 0.765], [0.6, 0.755], [1.1, 0.7]]);
  const CROWN = 0.045;
  const cabZ = (x, y) => { const h = y - 0.9; return beltC(x) - 0.3 * h - 0.25 * h * Math.abs(h); };
  const bow = (X, z) => Math.pow(z / 0.7, 2) * (0.14 * smooth(0.1, 0.9, X) - 0.12 * (1 - smooth(-1.7, -0.6, X)));
  const cabTop = (X, z) => { const zE = cabZ(X, roofC(X) - CROWN); return roofC(X) - CROWN * (z / zE) * (z / zE); };
  const insideCabin = (x, y, z) => {
    const X = x + bow(x, z);
    return X > -1.8 && X < 1.08 && Math.abs(z) < cabZ(X, y) && y < cabTop(X, z);
  };

  // ---------- 下部ボディ ----------
  const ends = [0, 0.15, 0.3, 0.45, 0.58, 0.7, 0.78, 0.85, 0.9, 0.94, 0.97, 0.99, 1];
  const xs = ends.slice().reverse().map((t) => lerp(XR, TAIL, t));
  const addArch = (xc) => {
    xs.push(xc - ARCH - 0.002);
    for (let i = 0; i <= 30; i++) xs.push(xc - ARCH * Math.cos(Math.PI * i / 30));
    xs.push(xc + ARCH + 0.002);
  };
  addArch(-AXLE);
  for (let i = 1; i < 36; i++) xs.push(lerp(-0.998, 0.998, i / 36));
  addArch(AXLE);
  ends.forEach((t) => xs.push(lerp(XF, NOSE, t)));

  const J = 18, K = 20, M = J + K, ROW = 2 * M + 1;
  const secs = xs.map(section);
  const bodyRows = secs.map((c) => {
    const half = [], zK = 0.93 * c.W, yK = topAt(c, zK);
    for (let j = 0; j <= J; j++) { const y = lerp(c.yb, yK, j / J); half.push([y, sideAt(c, y)]); }
    for (let k = 1; k <= K; k++) { const z = k === K ? 0 : zK * Math.cos(k / K * Math.PI / 2); half.push([topAt(c, z), z]); }
    const row = half.map(([y, z]) => [placeX(c, y, z), y, -z]);
    for (let j = M - 1; j >= 0; j--) row.push([placeX(c, half[j][0], half[j][1]), half[j][0], half[j][1]]);
    return row;
  });
  const BP = bodyRows.flat(2), BI = gridIndices(bodyRows.length, ROW);
  let BN = normalsOf(BP, BI);
  const midRow = Math.floor(secs.length / 2);
  if (BN[(midRow * ROW + M) * 3 + 1] < 0) { flip(BI); BN = normalsOf(BP, BI); }
  // アーチ周辺の細い三角形で陰影が乱れないよう、法線は曲面の式から求める
  secs.forEach((c, i) => {
    if (c.t > 0) return;
    const e = 0.004, c0 = section(c.X - e), c1 = section(c.X + e);
    for (let j = 0; j < ROW; j++) {
      const o = (i * ROW + j) * 3, y = BP[o + 1], z = BP[o + 2], s = j < M ? -1 : 1;
      let n;
      if (Math.min(j, ROW - 1 - j) <= J) {
        n = V(-(sideAt(c1, y) - sideAt(c0, y)) / (2 * e), -(sideAt(c, y + e) - sideAt(c, y - e)) / (2 * e), s);
      } else {
        n = V(-(topAt(c1, z) - topAt(c0, z)) / (2 * e), 1, -(topAt(c, z + e) - topAt(c, z - e)) / (2 * e));
      }
      n.normalize();
      BN[o] = n.x; BN[o + 1] = n.y; BN[o + 2] = n.z;
    }
  });
  const paintI = [], floorI = [];
  for (let q = 0; q < BI.length; q += 6) {
    const quad = BI.slice(q, q + 6);
    const inside = quad.every((v) => insideCabin(BP[v * 3], BP[v * 3 + 1], BP[v * 3 + 2]));
    (inside ? floorI : paintI).push(...quad);
  }
  makeMesh("body", BP, paintI, BN, paint);
  makeMesh("cabinFloor", BP.slice(), floorI, BN.slice(), cabin);

  // 前後のフェイス面
  const makeCap = (front) => {
    const edge = bodyRows[front ? bodyRows.length - 1 : 0], E = front ? noseX : tailX;
    const P = [], N = [], cols = 24, e = 0.003, s = front ? 1 : -1;
    for (let j = 0; j <= M; j++) for (let k = 0; k <= cols; k++) {
      const y = edge[j][1], z = lerp(edge[j][2], -edge[j][2], k / cols);
      P.push(E(y, z), y, z);
      const n = V(s, -s * (E(y + e, z) - E(y - e, z)) / (2 * e), -s * (E(y, z + e) - E(y, z - e)) / (2 * e)).normalize();
      N.push(n.x, n.y, n.z);
    }
    const I = gridIndices(M + 1, cols + 1), G = normalsOf(P, I);
    if (G[(5 * (cols + 1) + cols / 2) * 3] * s < 0) flip(I);
    makeMesh(front ? "nose" : "tail", P, I, N, paint);
  };
  makeCap(true);
  makeCap(false);

  // 床下とホイールハウス
  gridMesh("underside", secs.map((c, i) => {
    const z = bodyRows[i][ROW - 1][2], row = [];
    for (let k = 0; k <= 10; k++) { const zz = lerp(-z, z, k / 10); row.push([placeX(c, c.yb, zz), c.yb, zz]); }
    return row;
  }), matte);
  for (const x of [-AXLE, AXLE]) {
    const b = B.MeshBuilder.CreateBox("wheelHouse", { width: 0.82, height: 0.56, depth: 1.14 }, scene);
    b.position = V(x, 0.455, 0);
    b.material = matte;
    b.parent = car;
  }

  // ---------- キャビン(ガラス・ピラー・ルーフ) ----------
  const WS = 0.4, RG = -0.88, CP = -1.38, BP0 = -0.21, BP1 = -0.13;
  const breaks = [WS, RG, CP, BP0, BP1];
  const cx = breaks.slice();
  for (let i = 0; i <= 64; i++) {
    const x = lerp(-1.85, 1.1, i / 64);
    if (breaks.every((b) => Math.abs(b - x) > 0.015)) cx.push(x);
  }
  cx.sort((a, b) => a - b);
  const SA = 9, SB = 7, SC = 14, SM = SA + SB + SC, CROW = SM * 2 + 1;
  const cabRows = cx.map((X) => {
    const R = roofC(X), E = R - CROWN, r = 0.07, y0 = E - r, z0 = cabZ(X, y0), zE = cabZ(X, E);
    const z2 = zE - r * 1.1, y2 = cabTop(X, z2), y1 = y2 - 2 * CROWN * z2 / (zE * zE) * (zE - z2);
    const half = [];
    for (let a = 0; a <= SA; a++) { const y = lerp(0.74, y0, a / SA); half.push([y, cabZ(X, y)]); }
    for (let b = 1; b <= SB; b++) {
      const t = b / SB, u = 1 - t;
      half.push([u * u * y0 + 2 * u * t * y1 + t * t * y2, u * u * z0 + 2 * u * t * zE + t * t * z2]);
    }
    for (let c = 1; c <= SC; c++) { const z = z2 * (1 - c / SC); half.push([cabTop(X, z), z]); }
    const row = half.map(([y, z]) => [X - bow(X, z), y, -z]);
    for (let j = SM - 1; j >= 0; j--) row.push([X - bow(X, half[j][1]), half[j][0], half[j][1]]);
    return row;
  });
  const CPos = cabRows.flat(2), CI = gridIndices(cabRows.length, CROW);
  let CN = normalsOf(CPos, CI);
  if (CN[(Math.floor(cx.length / 2) * CROW + SM) * 3 + 1] < 0) { flip(CI); CN = normalsOf(CPos, CI); }
  const groups = { paint: [], glass: [], black: [] };
  for (let i = 0; i < cx.length - 1; i++) for (let j = 0; j < CROW - 1; j++) {
    const X = (cx[i] + cx[i + 1]) / 2, h = Math.min(j, CROW - 2 - j), q = (i * (CROW - 1) + j) * 6;
    let g = "paint";
    if (h < SA) g = X < CP ? "paint" : X > BP0 && X < BP1 ? "black" : "glass";
    else if (h >= SA + SB) g = X > WS || X < RG ? "glass" : "paint";
    groups[g].push(...CI.slice(q, q + 6));
  }
  makeMesh("roofAndPillars", CPos, groups.paint, CN, paint);
  makeMesh("windows", CPos.slice(), groups.glass, CN.slice(), glass);
  makeMesh("bPillars", CPos.slice(), groups.black, CN.slice(), gloss);

  // ---------- 内装 ----------
  blob("dashboard", 0.46, 0.17, 1.12, 0.6, cabin, V(0.66, 0.96, 0));
  for (const z of [-0.35, 0.35]) {
    const back = blob("seatBack", 0.15, 0.6, 0.46, 0.55, seatMat, V(-0.12, 0.9, z));
    back.rotation.z = 0.18;
    blob("headrest", 0.09, 0.15, 0.25, 0.6, seatMat, V(-0.2, 1.25, z));
    blob("rearHeadrest", 0.09, 0.13, 0.25, 0.6, seatMat, V(-0.92, 1.1, z));
  }
  blob("rearSeat", 0.16, 0.36, 1.14, 0.5, seatMat, V(-0.9, 0.9, 0));
  const steering = B.MeshBuilder.CreateTorus("steering", { diameter: 0.34, thickness: 0.028, tessellation: 36 }, scene);
  steering.position = V(0.37, 1.02, -0.35);
  steering.rotation.z = 1.05;
  steering.material = gloss;
  steering.parent = car;

  // ---------- 側面のディテール ----------
  const sidePoint = (x, y, s, off = 0) => V(x, y, s * (sideAt(section(x), y) + off));
  const sideLine = (ctrl, s) => {
    const pts = ctrl.map(([x, y]) => V(x, y, 0));
    return B.Curve3.CreateCatmullRomSpline(pts, 8, false).getPoints().map((p) => sidePoint(p.x, p.y, s));
  };
  for (const s of [-1, 1]) {
    tube("doorFront", sideLine([[0.76, 0.27], [0.79, 0.5], [0.78, 0.72], [0.73, 0.89]], s), 0.0032, seam);
    tube("doorCenter", sideLine([[-0.17, 0.27], [-0.17, 0.5], [-0.17, 0.72], [-0.17, 0.91]], s), 0.0032, seam);
    tube("doorRear", sideLine([[-0.84, 0.27], [-0.86, 0.5], [-0.98, 0.74], [-1.1, 0.9]], s), 0.0032, seam);
    tube("doorBottom", sideLine([[-0.84, 0.27], [-0.3, 0.27], [0.3, 0.27], [0.76, 0.27]], s), 0.0032, seam);

    const sill = [];
    for (let i = 0; i <= 30; i++) sill.push(sidePoint(lerp(-0.985, 0.985, i / 30), 0.2, s, -0.004));
    tube("sideSill", sill, 0.02, gloss);

    for (const xc of [-AXLE, AXLE]) {
      const p = [sidePoint(xc + ARCH, 0.21, s)];
      for (let i = 0; i <= 40; i++) {
        const a = Math.PI * i / 40;
        p.push(sidePoint(xc + ARCH * Math.cos(a), WHEEL_R + ARCH * Math.sin(a), s));
      }
      p.push(sidePoint(xc - ARCH, 0.21, s));
      tube("archTrim", p, 0.009, gloss);
    }

    const belt = [];
    for (let i = 0; i <= 50; i++) {
      const X = lerp(0.93, -1.45, i / 50);
      let y = 0.93, z = 0.75, x = X;
      for (let k = 0; k < 8; k++) { z = cabZ(X, y); x = X - bow(X, z); y = topAt(section(x), z); }
      belt.push(V(x, y + 0.004, s * (z + 0.003)));
    }
    tube("beltTrim", belt, 0.008, chrome);

    for (const x of [-0.03, -0.77]) {
      const p = sidePoint(x, 0.775, s, 0.007);
      blob("doorHandle", 0.17, 0.026, 0.034, 0.6, chrome, p);
    }

    blob("mirrorArm", 0.07, 0.035, 0.2, 0.7, gloss, V(0.66, 0.945, s * 0.81));
    blob("mirrorBody", 0.13, 0.125, 0.21, 0.68, paint, V(0.67, 1.0, s * 0.93));
    blob("mirrorGlass", 0.02, 0.095, 0.17, 0.6, chrome, V(0.609, 1.0, s * 0.93));
  }

  // ボンネット・トランクの分割線とワイパー
  const hood = [];
  for (let i = 0; i <= 24; i++) hood.push(deck(lerp(1.0, 2.1, i / 24), lerp(-0.72, -0.62, i / 24)));
  for (let i = 1; i < 24; i++) hood.push(deck(2.1, lerp(-0.62, 0.62, i / 24)));
  for (let i = 24; i >= 0; i--) hood.push(deck(lerp(1.0, 2.1, i / 24), lerp(0.72, 0.62, i / 24)));
  tube("hoodSeam", hood, 0.0032, seam);
  for (const s of [-1, 1]) {
    const p = [];
    for (let i = 0; i <= 12; i++) p.push(deck(lerp(-1.7, -2.14, i / 12), s * 0.64));
    tube("trunkSeam", p, 0.0032, seam);
  }
  for (const z0 of [-0.56, 0.03]) {
    const p = [];
    for (let i = 0; i <= 10; i++) {
      const z = z0 + 0.5 * i / 10, X = lerp(0.97, 0.91, i / 10);
      p.push(V(X - bow(X, z) + 0.008, cabTop(X, z) + 0.01, z));
    }
    tube("wiper", p, 0.006, matte);
  }

  // ---------- 前後フェイスのディテール ----------
  const facePatch = (name, front, z0, z1, lo, hi, off, mat) => {
    const rows = [], nz = 30, ny = 8;
    for (let i = 0; i <= nz; i++) {
      const z = lerp(z0, z1, i / nz), row = [];
      for (let j = 0; j <= ny; j++) {
        const y = lerp(lo(Math.abs(z)), hi(Math.abs(z)), j / ny);
        const o = i === 0 || j === 0 || i === nz || j === ny ? -0.004 : off;
        row.push([front ? noseX(y, z) + o : tailX(y, z) - o, y, z]);
      }
      rows.push(row);
    }
    return gridMesh(name, rows, mat);
  };
  const faceTube = (name, front, z0, z1, yFn, off, r, mat) => {
    const p = [];
    for (let i = 0; i <= 32; i++) {
      const z = lerp(z0, z1, i / 32), y = yFn(Math.abs(z));
      p.push(V(front ? noseX(y, z) + off : tailX(y, z) - off, y, z));
    }
    return tube(name, p, r, mat);
  };

  const grilleHi = (z) => 0.47 - 0.05 * Math.pow(z / 0.46, 4);
  facePatch("grille", true, -0.46, 0.46, () => 0.3, grilleHi, 0.004, matte);
  for (const y of [0.328, 0.357, 0.386, 0.415]) faceTube("grilleSlat", true, -0.43, 0.43, () => y, 0.006, 0.0055, darkAlloy);
  faceTube("grilleTop", true, -0.46, 0.46, grilleHi, 0.004, 0.007, chrome);
  faceTube("frontLip", true, -0.7, 0.7, () => 0.25, 0.006, 0.016, gloss);

  const headLo = (z) => lerp(0.59, 0.545, clamp((z - 0.38) / 0.34));
  const headHi = (z) => lerp(0.642, 0.617, clamp((z - 0.38) / 0.34));
  const tailLo = (z) => lerp(0.775, 0.725, smooth(0.35, 0.65, z));
  const tailHi = (z) => lerp(0.825, 0.805, smooth(0.35, 0.75, z));
  for (const s of [-1, 1]) {
    facePatch("headlight", true, s * 0.38, s * 0.725, headLo, headHi, 0.006, gloss);
    faceTube("daylight", true, s * 0.395, s * 0.71, (z) => headHi(z) - 0.009, 0.009, 0.005, white);
    for (const z of [0.47, 0.55, 0.63]) {
      const y = (headLo(z) + headHi(z)) / 2 - 0.007;
      const x = noseX(y, z);
      blob("lampRing", 0.018, 0.04, 0.046, 1, chrome, V(x + 0.004, y, s * z));
      blob("lampCore", 0.018, 0.025, 0.03, 1, white, V(x + 0.009, y, s * z));
    }
    facePatch("sideIntake", true, s * 0.53, s * 0.69, () => 0.31, (z) => lerp(0.4, 0.44, (z - 0.53) / 0.16), 0.004, matte);
    faceTube("intakeBlade", true, s * 0.54, s * 0.68, () => 0.36, 0.006, 0.006, gloss);
    faceTube("tailGlowLow", false, s * 0.45, s * 0.745, (z) => tailLo(z) + 0.014, 0.008, 0.005, redLed);
  }
  facePatch("tailLamp", false, -0.765, 0.765, tailLo, tailHi, 0.006, redLens);
  faceTube("tailGlow", false, -0.745, 0.745, (z) => tailHi(z) - 0.014, 0.008, 0.006, redLed);

  facePatch("plateRecess", false, -0.25, 0.25, () => 0.485, () => 0.645, 0.003, gloss);
  const plate = B.MeshBuilder.CreateBox("blankPlate", { width: 0.014, height: 0.13, depth: 0.33 }, scene);
  plate.position = V(tailX(0.565, 0) - 0.009, 0.565, 0);
  plate.material = plateMat;
  plate.parent = car;
  facePatch("diffuser", false, -0.6, 0.6, () => 0.305, (z) => 0.43 - 0.04 * Math.pow(z / 0.6, 4), 0.005, matte);
  for (const z of [-0.18, -0.06, 0.06, 0.18]) {
    blob("diffuserFin", 0.09, 0.09, 0.012, 0.5, gloss, V(tailX(0.35, z) + 0.005, 0.35, z));
  }
  for (const z of [-0.43, 0.43]) {
    const x = tailX(0.365, z);
    for (const [dia, len, mat] of [[0.088, 0.1, chrome], [0.07, 0.104, seam]]) {
      const t = B.MeshBuilder.CreateCylinder("exhaust", { diameter: dia, height: len, tessellation: 36 }, scene);
      t.rotation.z = Math.PI / 2;
      t.position = V(x + 0.015, 0.365, z);
      t.material = mat;
      t.parent = car;
    }
  }

  // ---------- ホイール(ローカル +Y が車体外側) ----------
  const lathe = (name, profile, mat, parent) => {
    const m = B.MeshBuilder.CreateLathe(name, {
      shape: profile.map(([r, h]) => V(r, h, 0)), tessellation: 72, closed: true
    }, scene);
    m.material = mat;
    m.parent = parent;
    return m;
  };
  const disc = (name, diameter, height, h, mat, parent) => {
    const m = B.MeshBuilder.CreateCylinder(name, { diameter, height, tessellation: 48 }, scene);
    m.position.y = h;
    m.material = mat;
    m.parent = parent;
    return m;
  };
  const makeWheel = (x, s) => {
    const w = new B.TransformNode("wheel", scene);
    w.parent = car;
    w.position = V(x, WHEEL_R - 0.001, s * WHEEL_Z);
    w.rotation.x = s * Math.PI / 2;

    lathe("tire", [
      [0.232, -0.1], [0.26, -0.112], [0.295, -0.117], [0.325, -0.111], [0.34, -0.096], [0.345, -0.078],
      [0.345, -0.048], [0.338, -0.044], [0.338, -0.038], [0.345, -0.034],
      [0.345, -0.005], [0.338, -0.003], [0.338, 0.003], [0.345, 0.005],
      [0.345, 0.034], [0.338, 0.038], [0.338, 0.044], [0.345, 0.048],
      [0.345, 0.078], [0.34, 0.096], [0.325, 0.111], [0.295, 0.117], [0.26, 0.112], [0.236, 0.1]
    ], rubber, w);
    lathe("rim", [
      [0.243, 0.098], [0.243, 0.106], [0.236, 0.109], [0.229, 0.104], [0.224, 0.085], [0.214, 0.05], [0.21, -0.09], [0.234, -0.1]
    ], alloy, w);
    disc("wheelBack", 0.43, 0.01, -0.075, matte, w);
    disc("brakeDisc", 0.34, 0.016, 0, steel, w);
    disc("brakeHat", 0.17, 0.03, 0.005, darkAlloy, w);
    blob("caliper", 0.07, 0.05, 0.17, 0.5, caliperMat, V(x > 0 ? -0.15 : 0.15, 0.008, 0), w);

    const P = [], I = [];
    for (let k = 0; k < 5; k++) for (const side of [-1, 1]) {
      const base = P.length / 3, n = 8;
      for (let i = 0; i <= n; i++) {
        const t = i / n, r = lerp(0.035, 0.229, t);
        const a = Math.PI * 2 * k / 5 + side * lerp(0.12, 0.25, t);
        const hw = lerp(0.016, 0.0125, t), h = 0.072 + 0.027 * t * t;
        for (const [o, d] of [[-hw, -0.03], [-hw, -0.005], [-hw * 0.65, 0], [hw * 0.65, 0], [hw, -0.005], [hw, -0.03], [-hw, -0.03]]) {
          P.push(r * Math.cos(a) - o * Math.sin(a), h + d, r * Math.sin(a) + o * Math.cos(a));
        }
      }
      gridIndices(n + 1, 7).forEach((v) => I.push(v + base));
    }
    makeMesh("spokes", P, I, normalsOf(P, I), alloy, w).convertToFlatShadedMesh();

    lathe("hub", [[0.066, 0.035], [0.066, 0.068], [0.06, 0.076], [0.034, 0.079], [0.0001, 0.079]], alloy, w);
    lathe("hubCap", [[0.03, 0.078], [0.029, 0.084], [0.022, 0.087], [0.0001, 0.088]], gloss, w);
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * 2 * (k + 0.5) / 5;
      const nut = B.MeshBuilder.CreateCylinder("lugNut", { diameter: 0.014, height: 0.012, tessellation: 6 }, scene);
      nut.position = V(0.047 * Math.cos(a), 0.081, 0.047 * Math.sin(a));
      nut.material = darkAlloy;
      nut.parent = w;
    }
  };
  for (const x of [-AXLE, AXLE]) for (const s of [-1, 1]) makeWheel(x, s);

  // ---------- ライト・床・影 ----------
  const dir = V(-0.45, -1, -0.38).normalize();
  const sun = new B.DirectionalLight("key", dir, scene);
  sun.position = dir.scale(-10);
  sun.intensity = 1.6;
  sun.autoCalcShadowZBounds = true;

  const bg = C(0.77, 0.79, 0.82);
  scene.clearColor = new B.Color4(bg.r, bg.g, bg.b, 1);
  const lit = 0.3;
  const floorMat = new B.StandardMaterial("floor", scene);
  floorMat.imageProcessingConfiguration = new B.ImageProcessingConfiguration();
  floorMat.specularColor = B.Color3.Black();
  const fd = lit / (-dir.y * sun.intensity);
  floorMat.diffuseColor = C(fd, fd, fd);
  floorMat.emissiveColor = C(bg.r - lit, bg.g - lit, bg.b - lit);
  const floor = B.MeshBuilder.CreateGround("floor", { width: 120, height: 120 }, scene);
  floor.material = floorMat;
  floor.receiveShadows = true;
  floor.isPickable = false;

  const shadow = new B.ShadowGenerator(2048, sun);
  for (const mesh of car.getChildMeshes()) {
    shadow.addShadowCaster(mesh, false);
  }
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = B.ShadowGenerator.QUALITY_HIGH;
  shadow.bias = 0.002;
  shadow.setDarkness(0.3);

  // 車体下とタイヤ接地部の柔らかい影
  const contact = B.MeshBuilder.CreateGround("contactShadow", {
    width: 6.4, height: 4.2, subdivisionsX: 160, subdivisionsY: 105
  }, scene);
  const cp = contact.getVerticesData(B.VertexBuffer.PositionKind), colors = [];
  for (let i = 0; i < cp.length; i += 3) {
    const x = Math.abs(cp[i]), z = Math.abs(cp[i + 2]);
    const d = Math.hypot(Math.max(0, x - 1.95), Math.max(0, z - 0.7));
    const under = 0.62 * gauss(d / 0.27);
    const tire = 0.85 * Math.exp(-Math.pow((x - AXLE) / 0.17, 2) - Math.pow((z - WHEEL_Z) / 0.16, 4));
    colors.push(0, 0, 0, 1 - (1 - under) * (1 - tire));
  }
  contact.setVerticesData(B.VertexBuffer.ColorKind, colors);
  contact.hasVertexAlpha = true;
  contact.position.y = 0.004;
  contact.isPickable = false;
  const contactMat = new B.StandardMaterial("contact", scene);
  contactMat.disableLighting = true;
  contactMat.diffuseColor = B.Color3.Black();
  contactMat.specularColor = B.Color3.Black();
  contactMat.emissiveColor = B.Color3.Black();
  contact.material = contactMat;

  // ---------- カメラ ----------
  const target = V(0, 0.66, 0);
  const camera = new B.ArcRotateCamera("camera", 0.72, 1.27, 9, target, scene);
  camera.fov = 0.6;
  camera.minZ = 0.1;
  camera.maxZ = 250;
  camera.lowerBetaLimit = 0.15;
  camera.upperBetaLimit = 1.53;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.01;
  camera.panningSensibility = 0;
  camera.attachControl(canvas, true);

  // 車を囲む箱が全方位で画角に収まる距離を、縦横比から計算する
  const fitRadius = (aspect) => {
    const tv = Math.tan(camera.fov / 2) * 0.94, th = tv * aspect, beta = 1.27;
    let need = 0;
    for (let k = 0; k < 48; k++) {
      const a = Math.PI * 2 * k / 48;
      const f = V(-Math.cos(a) * Math.sin(beta), -Math.cos(beta), -Math.sin(a) * Math.sin(beta));
      const r = V(-Math.sin(a), 0, Math.cos(a)), u = B.Vector3.Cross(f, r);
      for (const x of [-2.3, 2.28]) for (const y of [0, 1.43]) for (const z of [-0.95, 0.95]) {
        const p = V(x, y, z).subtract(target), depth = B.Vector3.Dot(p, f);
        need = Math.max(need,
          Math.abs(B.Vector3.Dot(p, r)) / th - depth,
          Math.abs(B.Vector3.Dot(p, u)) / tv - depth);
      }
    }
    return need;
  };
  let lastAspect = 0, lastFit = 0;
  const refit = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    if (!(aspect > 0) || Math.abs(aspect - lastAspect) < 1e-4) return;
    const fit = fitRadius(aspect), zoom = lastFit ? camera.radius / lastFit : 1;
    camera.lowerRadiusLimit = fit * 0.42;
    camera.upperRadiusLimit = fit * 1.8;
    camera.radius = fit * zoom;
    lastAspect = aspect;
    lastFit = fit;
  };
  refit();
  scene.onBeforeRenderObservable.add(refit);

  return scene;
}
