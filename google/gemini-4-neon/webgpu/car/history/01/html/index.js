(() => {
  'use strict';

  const canvas = document.getElementById('gpu');
  if (!canvas) return;

  function showError(title, detail) {
    canvas.style.display = 'none';
    const box = document.createElement('div');
    box.style.cssText =
      'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;' +
      'justify-content:center;padding:24px;background:#12161f;color:#e6edf7;' +
      'font-family:system-ui,-apple-system,sans-serif;text-align:center;line-height:1.6;';
    const h = document.createElement('h1');
    h.textContent = title;
    h.style.cssText = 'margin:0 0 12px;font-size:1.35rem;font-weight:600;';
    const p = document.createElement('p');
    p.textContent = detail;
    p.style.cssText = 'margin:0;max-width:520px;color:#a9b6c9;font-size:0.95rem;';
    box.append(h, p);
    document.body.appendChild(box);
  }

  // --- Math utilities ---
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function vNorm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }

  function mat4Perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY * 0.5);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, far * nf, -1,
      0, 0, far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, center, up) {
    const z = vNorm(vSub(eye, center));
    const x = vNorm(vCross(up, z));
    const y = vCross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
      -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
      -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]),
      1,
    ]);
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  // --- Mesh builder (interleaved: pos3, nrm3, col3, matId1 = 10 floats) ---
  function createMeshBuilder() {
    const verts = [];
    const idx = [];

    function pushVert(p, n, c, m) {
      const id = verts.length / 10;
      verts.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m);
      return id;
    }

    function addTri(a, b, c, col, matId) {
      const n = vNorm(vCross(vSub(b, a), vSub(c, a)));
      const i0 = pushVert(a, n, col, matId);
      const i1 = pushVert(b, n, col, matId);
      const i2 = pushVert(c, n, col, matId);
      idx.push(i0, i1, i2);
    }

    function addQuad(a, b, c, d, col, matId) {
      const n = vNorm(vCross(vSub(b, a), vSub(c, a)));
      const i0 = pushVert(a, n, col, matId);
      const i1 = pushVert(b, n, col, matId);
      const i2 = pushVert(c, n, col, matId);
      const i3 = pushVert(d, n, col, matId);
      idx.push(i0, i1, i2, i0, i2, i3);
    }

    function addLoft(rings, closedU, col, matId, capStart = false, capEnd = false) {
      const rows = rings.length;
      const cols = rings[0].length;
      const norms = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => [0, 0, 0])
      );

      const uCount = closedU ? cols : cols - 1;
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < uCount; c++) {
          const c1 = (c + 1) % cols;
          const p00 = rings[r][c];
          const p10 = rings[r + 1][c];
          const p11 = rings[r + 1][c1];
          const p01 = rings[r][c1];
          const n1 = vCross(vSub(p10, p00), vSub(p11, p00));
          const n2 = vCross(vSub(p11, p00), vSub(p01, p00));
          for (let k = 0; k < 3; k++) {
            norms[r][c][k] += n1[k] + n2[k];
            norms[r + 1][c][k] += n1[k];
            norms[r + 1][c1][k] += n1[k] + n2[k];
            norms[r][c1][k] += n2[k];
          }
        }
      }

      const base = verts.length / 10;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          pushVert(rings[r][c], vNorm(norms[r][c]), col, matId);
        }
      }
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < uCount; c++) {
          const c1 = (c + 1) % cols;
          const i00 = base + r * cols + c;
          const i10 = base + (r + 1) * cols + c;
          const i11 = base + (r + 1) * cols + c1;
          const i01 = base + r * cols + c1;
          idx.push(i00, i10, i11, i00, i11, i01);
        }
      }

      const addCap = (ring, flip) => {
        const center = [0, 0, 0];
        for (const p of ring) {
          center[0] += p[0];
          center[1] += p[1];
          center[2] += p[2];
        }
        center[0] /= ring.length;
        center[1] /= ring.length;
        center[2] /= ring.length;
        for (let c = 0; c < ring.length; c++) {
          const a = ring[c];
          const b = ring[(c + 1) % ring.length];
          if (flip) addTri(center, b, a, col, matId);
          else addTri(center, a, b, col, matId);
        }
      };
      if (capStart) addCap(rings[0], true);
      if (capEnd) addCap(rings[rows - 1], false);
    }

    function addLathe(profile, segs, xform, col, matId) {
      const rings = [];
      for (let i = 0; i < profile.length; i++) {
        const [r, ax] = profile[i];
        const ring = [];
        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          ring.push(xform(ax, Math.cos(a) * r, Math.sin(a) * r));
        }
        rings.push(ring);
      }
      addLoft(rings, true, col, matId);
    }

    function addBox(cx, cy, cz, sx, sy, sz, col, matId, rx = 0, ry = 0, rz = 0) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const crx = Math.cos(rx), srx = Math.sin(rx);
      const cry = Math.cos(ry), sry = Math.sin(ry);
      const crz = Math.cos(rz), srz = Math.sin(rz);
      const xf = (x, y, z) => {
        let y1 = y * crx - z * srx, z1 = y * srx + z * crx;
        let x2 = x * cry + z1 * sry, z2 = -x * sry + z1 * cry;
        let x3 = x2 * crz - y1 * srz, y3 = x2 * srz + y1 * crz;
        return [cx + x3, cy + y3, cz + z2];
      };
      const p = [
        xf(-hx, -hy, -hz), xf(hx, -hy, -hz), xf(hx, hy, -hz), xf(-hx, hy, -hz),
        xf(-hx, -hy, hz), xf(hx, -hy, hz), xf(hx, hy, hz), xf(-hx, hy, hz),
      ];
      addQuad(p[4], p[5], p[6], p[7], col, matId);
      addQuad(p[1], p[0], p[3], p[2], col, matId);
      addQuad(p[5], p[1], p[2], p[6], col, matId);
      addQuad(p[0], p[4], p[7], p[3], col, matId);
      addQuad(p[7], p[6], p[2], p[3], col, matId);
      addQuad(p[0], p[1], p[5], p[4], col, matId);
    }

    function addDisc(cx, cy, cz, r, segs, col, matId) {
      const c = [cx, cy, cz];
      const n = [0, 1, 0];
      const cId = pushVert(c, n, col, matId);
      const start = verts.length / 10;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pushVert([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r], n, col, matId);
      }
      for (let i = 0; i < segs; i++) {
        idx.push(cId, start + ((i + 1) % segs), start + i);
      }
    }

    return {
      addQuad,
      addLoft,
      addLathe,
      addBox,
      addDisc,
      build() {
        return {
          vertexData: new Float32Array(verts),
          indexData: new Uint32Array(idx),
        };
      },
    };
  }

  // --- Car geometry constants ---
  const MAT_PAINT = 0;
  const MAT_GLASS = 1;
  const MAT_RUBBER = 2;
  const MAT_CHROME = 3;
  const MAT_ALLOY = 4;
  const MAT_TRIM = 5;
  const MAT_EMISSIVE = 6;
  const MAT_FLOOR = 7;

  const COL_BODY = [0.055, 0.21, 0.50];     // Deep metallic sapphire blue
  const COL_GLASS = [0.03, 0.045, 0.065];
  const COL_TIRE = [0.05, 0.052, 0.056];
  const COL_CHROME = [0.88, 0.91, 0.95];
  const COL_ALLOY = [0.76, 0.79, 0.84];
  const COL_TRIM = [0.045, 0.05, 0.058];
  const COL_DARK = [0.025, 0.028, 0.032];
  const COL_CALIPER = [0.78, 0.08, 0.07];
  const COL_HEADLIGHT = [1.8, 1.95, 2.2];
  const COL_TAILLIGHT = [2.1, 0.14, 0.10];

  const Z_FRONT = 1.36;
  const Z_REAR = -1.36;
  const WHEEL_X = 0.78;
  const WHEEL_R = 0.34;
  const ARCH_R = 0.395;

  function archLiftAt(z) {
    let lift = 0;
    for (const zw of [Z_FRONT, Z_REAR]) {
      const dz = Math.abs(z - zw);
      if (dz < ARCH_R) {
        const y = WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - dz * dz);
        if (y > lift) lift = y;
      }
    }
    return lift;
  }

  function bodyHalfWidth(z) {
    let w = 0.93;
    // Front taper
    if (z > 1.35) {
      const t = clamp((z - 1.35) / 0.89, 0, 1);
      w -= 0.48 * Math.pow(t, 2.15);
    }
    // Rear taper
    if (z < -1.45) {
      const t = clamp((-1.45 - z) / 0.79, 0, 1);
      w -= 0.28 * Math.pow(t, 2.1);
    }
    // Subtle fender flares over front & rear wheels
    const fFlare = Math.exp(-Math.pow((z - Z_FRONT) / 0.38, 2)) * 0.032;
    const rFlare = Math.exp(-Math.pow((z - Z_REAR) / 0.42, 2)) * 0.042;
    // Slight waist pinch around doors
    const waist = -Math.exp(-Math.pow((z - 0.05) / 0.65, 2)) * 0.022;
    return w + fFlare + rFlare + waist;
  }

  function bodyBeltY(z) {
    // Wedge profile rising from front to rear
    const base = lerp(0.89, 0.78, smoothstep(-1.8, 1.5, z));
    // Front hood drop toward nose
    const noseDrop = smoothstep(1.25, 2.24, z);
    const frontAdj = -0.25 * Math.pow(noseDrop, 1.85);
    // Slight ducktail lift at rear
    const rearKick = 0.035 * smoothstep(-1.7, -2.18, z);
    return base + frontAdj + rearKick;
  }

  function bodyBottomY(z) {
    let y = 0.165;
    if (z > 1.72) y += 0.11 * Math.pow((z - 1.72) / 0.52, 1.7);
    if (z < -1.72) y += 0.14 * Math.pow((-1.72 - z) / 0.52, 1.6);
    return y;
  }

  function buildBody(mb) {
    // Dense z sampling around wheel arches and nose/tail curves
    const zSet = new Set();
    const pushRange = (a, b, n) => {
      for (let i = 0; i <= n; i++) zSet.add(Number(lerp(a, b, i / n).toFixed(4)));
    };
    pushRange(-2.24, -1.76, 12);
    pushRange(-1.76, -0.96, 18);
    pushRange(-0.96, 0.96, 14);
    pushRange(0.96, 1.76, 18);
    pushRange(1.76, 2.24, 14);
    const zs = Array.from(zSet).sort((a, b) => a - b);

    const rings = [];
    for (const z of zs) {
      const hw = bodyHalfWidth(z);
      const yBelt = bodyBeltY(z);
      const yBotRaw = bodyBottomY(z);
      const yArch = archLiftAt(z);
      const ySideBot = Math.max(yBotRaw, yArch);
      const endShrink =
        z > 2.16 ? smoothstep(2.24, 2.16, z) :
        z < -2.16 ? smoothstep(-2.24, -2.16, z) : 1.0;

      const crown = (0.055 - 0.03 * smoothstep(1.6, 2.22, z)) * endShrink;
      const yTop = yBelt + crown;
      const wScale = 0.25 + 0.75 * Math.sqrt(Math.max(0.02, endShrink));
      const w = hw * wScale;
      const midY = lerp(ySideBot, yBelt, 0.52);

      // Right half profile (from bottom-center -> right side -> top-center)
      const right = [
        [0, yBotRaw],
        [w * 0.62, yBotRaw + 0.01],
        [w * 0.90, ySideBot],
        [w * 0.985, lerp(ySideBot, midY, 0.45)],
        [w * 1.01, midY],
        [w * 0.985, lerp(midY, yBelt, 0.62)],
        [w * 0.92, yBelt - 0.015],
        [w * 0.78, yBelt + crown * 0.52],
        [w * 0.44, yTop - crown * 0.12],
        [0, yTop],
      ];

      // Mirror to full closed ring (CCW looking from +Z)
      const ring = [];
      for (let i = 0; i < right.length; i++) ring.push([right[i][0], right[i][1], z]);
      for (let i = right.length - 2; i >= 1; i--) ring.push([-right[i][0], right[i][1], z]);
      rings.push(ring);
    }

    mb.addLoft(rings, true, COL_BODY, MAT_PAINT, true, true);

    // Underbody dark floor pan
    mb.addBox(0, 0.175, 0, 1.34, 0.04, 3.86, COL_DARK, MAT_TRIM);

    // Inner wheel wells (4 arches) so wheels sit in recessed dark housings
    for (const side of [-1, 1]) {
      for (const zw of [Z_FRONT, Z_REAR]) {
        const segs = 18;
        const xOuter = side * (bodyHalfWidth(zw) - 0.03);
        const xInner = side * 0.56;
        const archRings = [[], []];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI;
          const pz = zw + Math.cos(a) * (ARCH_R + 0.015);
          const py = WHEEL_R + Math.sin(a) * (ARCH_R + 0.015);
          archRings[0].push([xOuter, py, pz]);
          archRings[1].push([xInner, py, pz]);
        }
        mb.addLoft(archRings, false, COL_DARK, MAT_TRIM);
        // Back wall of wheel well
        mb.addBox(xInner, WHEEL_R + 0.16, zw, 0.03, 0.52, ARCH_R * 1.9, COL_DARK, MAT_TRIM);
      }
    }
  }

  function cabinProfile(z) {
    // Cabin extends from z = -1.72 (rear glass base) to z = 0.94 (windshield base)
    const tFront = smoothstep(0.94, 0.18, z);
    const tRear = smoothstep(-1.72, -0.78, z);
    const roofEnvelope = Math.min(tFront, tRear);
    const baseY = bodyBeltY(z) - 0.015;
    const roofPeak = 1.325 - 0.03 * Math.pow((z + 0.25) / 0.85, 2);
    const yTop = lerp(baseY + 0.04, roofPeak, Math.pow(roofEnvelope, 0.78));

    const wBase = bodyHalfWidth(z) * 0.84;
    const wTop = lerp(wBase * 0.86, 0.59, Math.pow(roofEnvelope, 0.7));
    return { baseY, yTop, wBase, wTop, roofEnvelope };
  }

  function buildCabin(mb) {
    const zs = [];
    const N = 30;
    for (let i = 0; i <= N; i++) zs.push(lerp(-1.72, 0.94, i / N));

    // 1. Tinted glass greenhouse shell
    const glassRings = [];
    for (const z of zs) {
      const { baseY, yTop, wBase, wTop } = cabinProfile(z);
      const h = yTop - baseY;
      const right = [
        [wBase, baseY],
        [lerp(wBase, wTop, 0.36), baseY + h * 0.42],
        [lerp(wBase, wTop, 0.78), baseY + h * 0.84],
        [wTop, yTop - 0.012],
        [wTop * 0.5, yTop + 0.018],
        [0, yTop + 0.026],
      ];
      const ring = [];
      for (let i = 0; i < right.length; i++) ring.push([right[i][0], right[i][1], z]);
      for (let i = right.length - 2; i >= 0; i--) ring.push([-right[i][0], right[i][1], z]);
      glassRings.push(ring);
    }
    mb.addLoft(glassRings, false, COL_GLASS, MAT_GLASS);

    // 2. Painted roof panel slightly proud of glass shell
    const roofRings = [];
    for (let i = 0; i <= 14; i++) {
      const z = lerp(-0.88, 0.28, i / 14);
      const { yTop, wTop } = cabinProfile(z);
      const w = wTop + 0.015;
      const ring = [];
      for (let j = 0; j <= 8; j++) {
        const u = lerp(-1, 1, j / 8);
        const crown = (1 - u * u) * 0.032;
        ring.push([u * w, yTop + crown + 0.008, z]);
      }
      roofRings.push(ring);
    }
    mb.addLoft(roofRings, false, COL_BODY, MAT_PAINT);

    // 3. Left & right roof rails / A-pillar & C-pillar arches
    for (const side of [-1, 1]) {
      const railRings = [];
      for (const z of zs) {
        const { baseY, yTop, wBase, wTop } = cabinProfile(z);
        const isC = z < -0.78;
        const thick = isC ? 0.055 : 0.038;
        const cx = side * (wTop + 0.006);
        const cy = yTop - 0.006;
        const bx = side * lerp(wBase, wTop, 0.92);
        const by = lerp(baseY, yTop, 0.92);
        railRings.push([
          [cx + side * 0.015, cy + 0.018, z],
          [cx - side * thick, cy + 0.018, z],
          [bx - side * thick * 0.7, by - 0.015, z],
          [bx + side * 0.015, by - 0.015, z],
        ]);
      }
      mb.addLoft(railRings, true, COL_BODY, MAT_PAINT);

      // Gloss black B-pillar divider
      const zB = -0.18;
      const pB = cabinProfile(zB);
      const bRings = [];
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        const x = side * (lerp(pB.wBase, pB.wTop, t) + 0.008);
        const y = lerp(pB.baseY, pB.yTop, t);
        bRings.push([
          [x, y, zB - 0.045],
          [x, y, zB + 0.045],
        ]);
      }
      mb.addLoft(bRings, false, COL_TRIM, MAT_TRIM);

      // Chrome beltline window trim
      const trimRings = [];
      for (const z of zs) {
        const { baseY, wBase } = cabinProfile(z);
        const x = side * (wBase + 0.012);
        trimRings.push([
          [x, baseY + 0.022, z],
          [x + side * 0.012, baseY + 0.012, z],
          [x, baseY - 0.004, z],
        ]);
      }
      mb.addLoft(trimRings, false, COL_CHROME, MAT_CHROME);
    }
  }

  function buildWheel(mb, cx, cy, cz, side, isFront) {
    const xform = (ax, u, v) => [cx + ax * side, cy + u, cz + v];

    // Tire profile: (radius, axial offset from wheel center, +axial = outer face)
    const tireProfile = [
      [0.215, -0.105],
      [0.245, -0.118],
      [0.295, -0.120],
      [0.328, -0.110],
      [0.339, -0.088],
      [0.340, -0.032],
      [0.335, -0.024],
      [0.340, -0.016],
      [0.340,  0.016],
      [0.335,  0.024],
      [0.340,  0.032],
      [0.339,  0.088],
      [0.328,  0.110],
      [0.295,  0.120],
      [0.245,  0.118],
      [0.215,  0.105],
    ];
    mb.addLathe(tireProfile, 36, xform, COL_TIRE, MAT_RUBBER);

    // Alloy outer rim barrel & lip
    const rimProfile = [
      [0.218, -0.100],
      [0.205, -0.095],
      [0.205,  0.075],
      [0.222,  0.095],
      [0.230,  0.102],
      [0.230,  0.110],
      [0.215,  0.110],
      [0.200,  0.088],
    ];
    mb.addLathe(rimProfile, 32, xform, COL_ALLOY, MAT_ALLOY);

    // Center hub cap
    const hubProfile = [
      [0.056, 0.035],
      [0.056, 0.075],
      [0.044, 0.088],
      [0.002, 0.090],
    ];
    mb.addLathe(hubProfile, 20, xform, COL_TRIM, MAT_TRIM);

    // 5 twin-spokes (10 total) with sporty concave angle
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i / 5) * Math.PI * 2;
      for (const offset of [-0.14, 0.14]) {
        const a = baseAngle + offset;
        const rMid = 0.132;
        const sy = Math.cos(a) * rMid;
        const sz = Math.sin(a) * rMid;
        // Concave spoke bar
        mb.addBox(
          cx + side * 0.072,
          cy + sy,
          cz + sz,
          0.022,
          0.165,
          0.020,
          COL_ALLOY,
          MAT_ALLOY,
          a,
          0,
          side * 0.16
        );
      }
    }

    // Brake disc rotor
    const discProfile = [
      [0.06, -0.012],
      [0.182, -0.012],
      [0.182, 0.008],
      [0.06, 0.008],
    ];
    mb.addLathe(discProfile, 28, xform, [0.58, 0.60, 0.63], MAT_ALLOY);

    // Red brake caliper
    const calZ = cz + (isFront ? -0.145 : 0.145);
    mb.addBox(cx + side * 0.008, cy + 0.02, calZ, 0.055, 0.135, 0.075, COL_CALIPER, MAT_PAINT);
  }

  function buildDetails(mb) {
    // --- Front grille & lower splitter ---
    mb.addBox(0, 0.40, 2.205, 1.06, 0.24, 0.06, COL_DARK, MAT_TRIM);
    // Chrome grille surround bars
    mb.addBox(0, 0.525, 2.225, 1.08, 0.018, 0.03, COL_CHROME, MAT_CHROME);
    mb.addBox(0, 0.275, 2.225, 1.00, 0.018, 0.03, COL_CHROME, MAT_CHROME);
    for (let i = 0; i < 3; i++) {
      mb.addBox(0, 0.34 + i * 0.06, 2.225, 1.00, 0.010, 0.025, COL_TRIM, MAT_TRIM);
    }
    // Front lower splitter lip
    mb.addBox(0, 0.21, 2.15, 1.56, 0.032, 0.22, COL_TRIM, MAT_TRIM);

    // --- Headlights & side intakes (L/R) ---
    for (const side of [-1, 1]) {
      // Dark headlight housing
      mb.addBox(side * 0.62, 0.60, 2.02, 0.36, 0.095, 0.24, COL_DARK, MAT_TRIM, 0.16, side * -0.44, side * -0.10);
      // Glowing LED DRL bar
      mb.addBox(side * 0.63, 0.615, 2.07, 0.34, 0.024, 0.05, COL_HEADLIGHT, MAT_EMISSIVE, 0.12, side * -0.44, side * -0.10);
      // Inner projector lenses
      mb.addBox(side * 0.58, 0.59, 2.06, 0.06, 0.048, 0.05, COL_HEADLIGHT, MAT_EMISSIVE, 0.1, side * -0.42, 0);
      // Lower bumper side intake
      mb.addBox(side * 0.66, 0.35, 2.05, 0.26, 0.14, 0.08, COL_DARK, MAT_TRIM, 0, side * -0.42, 0);
    }

    // --- Rear taillights (full-width LED bar + side signatures) ---
    mb.addBox(0, 0.77, -2.215, 1.48, 0.085, 0.055, COL_DARK, MAT_TRIM);
    // Continuous red LED light bar
    mb.addBox(0, 0.775, -2.238, 1.44, 0.022, 0.028, COL_TAILLIGHT, MAT_EMISSIVE);
    for (const side of [-1, 1]) {
      mb.addBox(side * 0.64, 0.77, -2.18, 0.26, 0.062, 0.14, COL_DARK, MAT_TRIM, 0, side * 0.34, 0);
      mb.addBox(side * 0.65, 0.775, -2.20, 0.24, 0.024, 0.08, COL_TAILLIGHT, MAT_EMISSIVE, 0, side * 0.34, 0);
    }

    // --- Rear diffuser & dual exhaust pipes ---
    mb.addBox(0, 0.27, -2.19, 1.38, 0.17, 0.11, COL_TRIM, MAT_TRIM, -0.18, 0, 0);
    for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
      mb.addBox(fx, 0.25, -2.22, 0.022, 0.14, 0.12, COL_DARK, MAT_TRIM);
    }
    for (const side of [-1, 1]) {
      const exXform = (ax, u, v) => [side * 0.56 + u, 0.24 + v, -2.20 + ax];
      mb.addLathe([[0.048, -0.05], [0.048, 0.06], [0.040, 0.06], [0.040, -0.02]], 20, exXform, COL_CHROME, MAT_CHROME);
      mb.addBox(side * 0.56, 0.24, -2.21, 0.065, 0.065, 0.02, COL_DARK, MAT_TRIM);
    }

    // --- Side skirts, door handles, side mirrors ---
    for (const side of [-1, 1]) {
      // Side skirt
      mb.addBox(side * 0.89, 0.17, 0.0, 0.09, 0.055, 1.88, COL_TRIM, MAT_TRIM);
      // Flush door handle
      mb.addBox(side * 0.935, 0.78, -0.08, 0.022, 0.026, 0.16, COL_CHROME, MAT_CHROME);
      // Side mirror stalk & aerodynamic housing
      mb.addBox(side * 0.86, 0.85, 0.52, 0.10, 0.032, 0.065, COL_TRIM, MAT_TRIM, 0, 0, side * 0.35);
      mb.addBox(side * 0.96, 0.89, 0.49, 0.16, 0.078, 0.105, COL_BODY, MAT_PAINT, 0, side * -0.18, side * 0.08);
      mb.addBox(side * 0.96, 0.89, 0.436, 0.13, 0.058, 0.012, COL_CHROME, MAT_CHROME, 0, side * -0.18, side * 0.08);
    }
  }

  function buildSceneMesh() {
    const mb = createMeshBuilder();
    buildBody(mb);
    buildCabin(mb);
    buildDetails(mb);
    // 4 wheels resting cleanly on y = 0
    buildWheel(mb,  WHEEL_X, WHEEL_R, Z_FRONT,  1, true);
    buildWheel(mb, -WHEEL_X, WHEEL_R, Z_FRONT, -1, true);
    buildWheel(mb,  WHEEL_X, WHEEL_R, Z_REAR,   1, false);
    buildWheel(mb, -WHEEL_X, WHEEL_R, Z_REAR,  -1, false);
    // Studio floor at y = 0
    mb.addDisc(0, 0, 0, 18.0, 64, [0.24, 0.27, 0.32], MAT_FLOOR);
    return mb.build();
  }

  // --- WGSL Shader ---
  const SHADER_CODE = /* wgsl */ `
struct Uniforms {
  viewProj : mat4x4<f32>,
  camPos   : vec4<f32>,
  lightDir : vec4<f32>,
};

@group(0) @binding(0) var<uniform> u : Uniforms;

struct VSIn {
  @location(0) pos   : vec3<f32>,
  @location(1) nrm   : vec3<f32>,
  @location(2) col   : vec3<f32>,
  @location(3) matId : f32,
};

struct VSOut {
  @builtin(position) clipPos : vec4<f32>,
  @location(0) worldPos : vec3<f32>,
  @location(1) worldNrm : vec3<f32>,
  @location(2) baseCol  : vec3<f32>,
  @location(3) matId    : f32,
};

@vertex
fn vsMain(in : VSIn) -> VSOut {
  var out : VSOut;
  out.clipPos = u.viewProj * vec4<f32>(in.pos, 1.0);
  out.worldPos = in.pos;
  out.worldNrm = in.nrm;
  out.baseCol = in.col;
  out.matId = in.matId;
  return out;
}

fn fresnelSchlick(cosTheta : f32, f0 : vec3<f32>) -> vec3<f32> {
  return f0 + (vec3<f32>(1.0) - f0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

// Procedural studio softbox environment for crisp automotive reflections
fn sampleStudioEnv(r : vec3<f32>, rough : f32) -> vec3<f32> {
  let d = normalize(r);
  let y = d.y;
  let horizon = exp(-abs(y) * mix(10.0, 3.0, rough));
  let sky = mix(vec3<f32>(0.09, 0.11, 0.15), vec3<f32>(0.24, 0.29, 0.38), clamp(y * 0.5 + 0.5, 0.0, 1.0));
  var env = sky + vec3<f32>(0.26, 0.30, 0.36) * horizon;

  // Overhead studio light strip
  let topStrip = smoothstep(0.62 - rough * 0.25, 0.94, y) *
                 smoothstep(0.65, 0.15, abs(d.x));
  env += vec3<f32>(1.35, 1.40, 1.48) * topStrip * (1.0 - rough * 0.65);

  // Side softboxes for sculpted body highlights
  let sideBand = exp(-pow((y - 0.22) * mix(7.0, 2.5, rough), 2.0)) *
                 smoothstep(0.25, 0.85, abs(d.x));
  env += vec3<f32>(0.95, 1.00, 1.10) * sideBand * (1.0 - rough * 0.55);

  // Warm key rim from front-right
  let keyDot = max(dot(d, normalize(vec3<f32>(0.6, 0.45, 0.65))), 0.0);
  env += vec3<f32>(1.15, 1.10, 1.02) * pow(keyDot, mix(42.0, 6.0, rough)) * (1.0 - rough * 0.5);

  // Darken ground reflection below horizon
  if (y < 0.0) {
    env *= mix(1.0, 0.22, clamp(-y * 3.0, 0.0, 1.0));
  }
  return env;
}

fn sdRoundBox2D(p : vec2<f32>, b : vec2<f32>, rad : f32) -> f32 {
  let q = abs(p) - b + vec2<f32>(rad);
  return length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - rad;
}

fn floorColor(wp : vec3<f32>, v : vec3<f32>) -> vec3<f32> {
  let p = wp.xz;
  let distC = length(p);
  let bg = vec3<f32>(0.075, 0.092, 0.125);
  var col = mix(vec3<f32>(0.29, 0.32, 0.37), bg, smoothstep(1.8, 12.5, distC));

  // Soft studio spotlight pool under the car
  col *= 0.85 + 0.35 * exp(-distC * distC * 0.09);

  // Main underbody contact AO
  let dBody = sdRoundBox2D(p, vec2<f32>(0.88, 2.16), 0.38);
  let bodyShadow = smoothstep(-0.18, 0.52, dBody);

  // Subtle directional cast shadow offset away from key light
  let dCast = sdRoundBox2D(p - vec2<f32>(-0.28, -0.22), vec2<f32>(0.90, 2.18), 0.42);
  let castShadow = mix(0.55, 1.0, smoothstep(-0.1, 0.85, dCast));

  // Crisp contact shadows beneath the 4 tires
  var tireAO = 1.0;
  let wx = 0.78;
  let wz = 1.36;
  let t0 = length((p - vec2<f32>( wx,  wz)) / vec2<f32>(0.18, 0.28));
  let t1 = length((p - vec2<f32>(-wx,  wz)) / vec2<f32>(0.18, 0.28));
  let t2 = length((p - vec2<f32>( wx, -wz)) / vec2<f32>(0.18, 0.28));
  let t3 = length((p - vec2<f32>(-wx, -wz)) / vec2<f32>(0.18, 0.28));
  tireAO *= mix(0.12, 1.0, smoothstep(0.45, 1.35, t0));
  tireAO *= mix(0.12, 1.0, smoothstep(0.45, 1.35, t1));
  tireAO *= mix(0.12, 1.0, smoothstep(0.45, 1.35, t2));
  tireAO *= mix(0.12, 1.0, smoothstep(0.45, 1.35, t3));

  let shadow = mix(0.16, 1.0, bodyShadow) * castShadow * tireAO;
  col *= shadow;

  // Subtle floor sheen
  let n = vec3<f32>(0.0, 1.0, 0.0);
  let refl = sampleStudioEnv(reflect(-v, n), 0.65);
  let fres = pow(1.0 - max(v.y, 0.0), 4.0);
  col += refl * fres * 0.16 * shadow * (1.0 - smoothstep(4.0, 13.0, distC));
  return col;
}

@fragment
fn fsMain(in : VSOut, @builtin(front_facing) isFront : bool) -> @location(0) vec4<f32> {
  let v = normalize(u.camPos.xyz - in.worldPos);
  let mId = i32(in.matId + 0.5);

  if (mId == 7) {
    let fc = floorColor(in.worldPos, v);
    let mapped = fc / (fc + vec3<f32>(1.0));
    return vec4<f32>(pow(max(mapped, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2)), 1.0);
  }

  if (mId == 6) {
    let glow = in.baseCol * (0.85 + 0.35 * max(dot(normalize(in.worldNrm), v), 0.0));
    let mapped = glow / (glow + vec3<f32>(1.0));
    return vec4<f32>(pow(max(mapped, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2)), 1.0);
  }

  var n = normalize(in.worldNrm);
  if (!isFront) { n = -n; }

  let l1 = normalize(u.lightDir.xyz);
  let l2 = normalize(vec3<f32>(-0.75, 0.55, -0.45));
  let ndv = max(dot(n, v), 0.001);
  let ndl1 = max(dot(n, l1), 0.0);
  let ndl2 = max(dot(n, l2), 0.0);
  let r = reflect(-v, n);

  // Subtle height-based ambient occlusion near ground
  let groundAO = mix(0.55, 1.0, smoothstep(0.0, 0.35, in.worldPos.y));
  var color = vec3<f32>(0.0);

  if (mId == 0) {
    // Automotive metallic paint + glossy clearcoat
    let base = in.baseCol;
    let diffuse = base * (0.16 + 0.58 * ndl1 + 0.18 * ndl2);
    let envBase = sampleStudioEnv(r, 0.28) * base * 1.15;
    let envClear = sampleStudioEnv(r, 0.06);
    let fres = fresnelSchlick(ndv, vec3<f32>(0.04));
    let h1 = normalize(l1 + v);
    let spec1 = pow(max(dot(n, h1), 0.0), 180.0) * 1.35;
    let specBroad = pow(max(dot(n, h1), 0.0), 22.0) * base * 0.65;
    color = (diffuse + envBase * 0.55 + specBroad) * groundAO + envClear * fres * 1.15 + vec3<f32>(spec1);
  } else if (mId == 1) {
    // Dark tinted automotive glass
    let env = sampleStudioEnv(r, 0.04);
    let fres = fresnelSchlick(ndv, vec3<f32>(0.06));
    let h1 = normalize(l1 + v);
    let spec = pow(max(dot(n, h1), 0.0), 260.0) * 1.6;
    color = in.baseCol * (0.45 + 0.3 * ndl1) + env * fres * 1.25 + vec3<f32>(spec);
  } else if (mId == 2) {
    // Matte tire rubber
    let h1 = normalize(l1 + v);
    let spec = pow(max(dot(n, h1), 0.0), 14.0) * 0.07;
    color = in.baseCol * (0.28 + 0.72 * ndl1 + 0.22 * ndl2) * groundAO + vec3<f32>(spec);
  } else if (mId == 3) {
    // Polished chrome
    let env = sampleStudioEnv(r, 0.05);
    let fres = fresnelSchlick(ndv, in.baseCol);
    let h1 = normalize(l1 + v);
    let spec = pow(max(dot(n, h1), 0.0), 220.0) * 1.5;
    color = env * fres * 1.15 * groundAO + vec3<f32>(spec);
  } else if (mId == 4) {
    // Brushed / satin alloy wheels & brake rotors
    let env = sampleStudioEnv(r, 0.22);
    let fres = fresnelSchlick(ndv, in.baseCol * 0.85);
    let h1 = normalize(l1 + v);
    let spec = pow(max(dot(n, h1), 0.0), 75.0) * 0.85;
    color = (in.baseCol * (0.22 + 0.45 * ndl1) + env * fres * 0.95) * groundAO + vec3<f32>(spec);
  } else {
    // Gloss black trim (grille, diffuser, B-pillar, skirts)
    let env = sampleStudioEnv(r, 0.16);
    let fres = fresnelSchlick(ndv, vec3<f32>(0.04));
    let h1 = normalize(l1 + v);
    let spec = pow(max(dot(n, h1), 0.0), 90.0) * 0.65;
    color = (in.baseCol * (0.25 + 0.65 * ndl1 + 0.2 * ndl2) + env * fres * 0.85) * groundAO + vec3<f32>(spec);
  }

  // ACES-like tone mapping & gamma
  let mapped = (color * (2.51 * color + vec3<f32>(0.03))) /
               (color * (2.43 * color + vec3<f32>(0.59)) + vec3<f32>(0.14));
  return vec4<f32>(pow(clamp(mapped, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2)), 1.0);
}
`;

  async function init() {
    if (!navigator.gpu) {
      showError(
        'WebGPU に対応していません',
        'このブラウザまたは環境では WebGPU API が利用できません。最新の Chrome / Edge / Safari などの WebGPU 対応ブラウザでお試しください。'
      );
      return;
    }

    let adapter, device;
    try {
      adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) {
        showError('GPU アダプタを取得できませんでした', 'ハードウェアアクセラレーションが有効になっているか確認してください。');
        return;
      }
      device = await adapter.requestDevice();
    } catch (err) {
      showError('WebGPU の初期化に失敗しました', String(err && err.message ? err.message : err));
      return;
    }

    device.lost.then((info) => {
      if (info.reason !== 'destroyed') {
        showError('GPU デバイスが失われました', info.message || 'ページを再読み込みしてください。');
      }
    });

    const context = canvas.getContext('webgpu');
    if (!context) {
      showError('WebGPU コンテキストを作成できませんでした', 'ブラウザの WebGPU 設定を確認してください。');
      return;
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    const sampleCount = 4;

    const mesh = buildSceneMesh();
    const vertexBuffer = device.createBuffer({
      size: mesh.vertexData.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(vertexBuffer, 0, mesh.vertexData);

    const indexBuffer = device.createBuffer({
      size: mesh.indexData.byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(indexBuffer, 0, mesh.indexData);

    // Uniform buffer: mat4(64) + vec4(16) + vec4(16) = 96 bytes
    const uniformData = new Float32Array(24);
    const uniformBuffer = device.createBuffer({
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const shaderModule = device.createShaderModule({ code: SHADER_CODE });
    const pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: {
        module: shaderModule,
        entryPoint: 'vsMain',
        buffers: [{
          arrayStride: 40,
          attributes: [
            { shaderLocation: 0, offset: 0, format: 'float32x3' },
            { shaderLocation: 1, offset: 12, format: 'float32x3' },
            { shaderLocation: 2, offset: 24, format: 'float32x3' },
            { shaderLocation: 3, offset: 36, format: 'float32' },
          ],
        }],
      },
      fragment: {
        module: shaderModule,
        entryPoint: 'fsMain',
        targets: [{ format }],
      },
      primitive: {
        topology: 'triangle-list',
        cullMode: 'none',
      },
      depthStencil: {
        format: 'depth24plus',
        depthWriteEnabled: true,
        depthCompare: 'less',
      },
      multisample: { count: sampleCount },
    });

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
    });

    // Resize & offscreen MSAA/depth attachments
    let msaaTex = null;
    let depthTex = null;
    let viewWidth = 1;
    let viewHeight = 1;

    function configureSize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor((rect.width || window.innerWidth) * dpr));
      const h = Math.max(1, Math.floor((rect.height || window.innerHeight) * dpr));
      if (w === viewWidth && h === viewHeight && msaaTex && depthTex) return;
      viewWidth = w;
      viewHeight = h;
      canvas.width = w;
      canvas.height = h;
      context.configure({ device, format, alphaMode: 'opaque' });
      if (msaaTex) msaaTex.destroy();
      if (depthTex) depthTex.destroy();
      msaaTex = device.createTexture({
        size: [w, h],
        sampleCount,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      depthTex = device.createTexture({
        size: [w, h],
        sampleCount,
        format: 'depth24plus',
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    }

    // Camera orbit state (initial front-three-quarter view)
    const cam = {
      yaw: 0.62,
      pitch: 0.24,
      zoom: 1.0,
      tYaw: 0.62,
      tPitch: 0.24,
      tZoom: 1.0,
    };
    const lookCenter = [0, 0.56, 0.0];
    const lightDir = vNorm([0.55, 0.78, 0.52]);

    // On-demand render scheduling for low idle GPU load
    let rafId = 0;
    function requestDraw() {
      if (!rafId) rafId = requestAnimationFrame(renderFrame);
    }

    function renderFrame() {
      rafId = 0;
      configureSize();

      // Smooth damping
      const ease = 0.18;
      cam.yaw += (cam.tYaw - cam.yaw) * ease;
      cam.pitch += (cam.tPitch - cam.pitch) * ease;
      cam.zoom += (cam.tZoom - cam.zoom) * ease;

      const aspect = viewWidth / viewHeight;
      const fovY = 38 * (Math.PI / 180);
      const halfFovY = fovY * 0.5;
      const halfFovX = Math.atan(Math.tan(halfFovY) * aspect);
      // Fit bounding radius on both square and portrait viewports
      const boundRadius = 2.42;
      const minHalfFov = Math.min(halfFovY, halfFovX);
      const baseDist = (boundRadius / Math.sin(minHalfFov)) * 1.06;
      const dist = baseDist * cam.zoom;

      const cp = Math.cos(cam.pitch);
      const eye = [
        lookCenter[0] + Math.sin(cam.yaw) * cp * dist,
        lookCenter[1] + Math.sin(cam.pitch) * dist,
        lookCenter[2] + Math.cos(cam.yaw) * cp * dist,
      ];

      const proj = mat4Perspective(fovY, aspect, 0.1, 80.0);
      const view = mat4LookAt(eye, lookCenter, [0, 1, 0]);
      const vp = mat4Mul(proj, view);

      uniformData.set(vp, 0);
      uniformData[16] = eye[0];
      uniformData[17] = eye[1];
      uniformData[18] = eye[2];
      uniformData[19] = 1.0;
      uniformData[20] = lightDir[0];
      uniformData[21] = lightDir[1];
      uniformData[22] = lightDir[2];
      uniformData[23] = 0.0;
      device.queue.writeBuffer(uniformBuffer, 0, uniformData);

      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: msaaTex.createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: { r: 0.075, g: 0.092, b: 0.125, a: 1.0 },
          loadOp: 'clear',
          storeOp: 'discard',
        }],
        depthStencilAttachment: {
          view: depthTex.createView(),
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'discard',
        },
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.setIndexBuffer(indexBuffer, 'uint32');
      pass.drawIndexed(mesh.indexData.length);
      pass.end();
      device.queue.submit([encoder.finish()]);

      const moving =
        Math.abs(cam.tYaw - cam.yaw) > 0.0004 ||
        Math.abs(cam.tPitch - cam.pitch) > 0.0004 ||
        Math.abs(cam.tZoom - cam.zoom) > 0.0004;
      if (moving) requestDraw();
    }

    // Pointer drag & pinch / wheel zoom
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    const pointers = new Map();
    let prevPinchDist = 0;

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) canvas.style.cursor = 'grabbing';
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;

      if (pointers.size === 1) {
        cam.tYaw -= dx * 0.0075;
        cam.tPitch = clamp(cam.tPitch + dy * 0.006, 0.04, 1.38);
        requestDraw();
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDist > 0 && d > 0) {
          cam.tZoom = clamp(cam.tZoom * (prevPinchDist / d), 0.55, 2.2);
          requestDraw();
        }
        prevPinchDist = d;
      }
    });

    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) prevPinchDist = 0;
      if (pointers.size === 0) canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = Math.exp(clamp(e.deltaY, -240, 240) * 0.0012);
      cam.tZoom = clamp(cam.tZoom * factor, 0.55, 2.2);
      requestDraw();
    }, { passive: false });

    window.addEventListener('resize', requestDraw);
    requestDraw();
  }

  init();
})();
