(() => {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.style.display = 'block';

  // ============================================================
  // Math Utilities (Vec3 & Mat4, Column-Major)
  // ============================================================
  const v3 = (x, y, z) => [x, y, z];
  const v3Add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const v3Sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const v3Scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const v3Dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const v3Cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const v3Len = (a) => Math.hypot(a[0], a[1], a[2]);
  const v3Norm = (a) => {
    const l = v3Len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function m4Identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  }

  function m4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function m4Translate(x, y, z) {
    const m = m4Identity();
    m[12] = x; m[13] = y; m[14] = z;
    return m;
  }

  function m4RotX(a) {
    const c = Math.cos(a), s = Math.sin(a), m = m4Identity();
    m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
    return m;
  }

  function m4RotY(a) {
    const c = Math.cos(a), s = Math.sin(a), m = m4Identity();
    m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
    return m;
  }

  function m4RotZ(a) {
    const c = Math.cos(a), s = Math.sin(a), m = m4Identity();
    m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
    return m;
  }

  function m4TRS(pos, rot = [0, 0, 0], scale = [1, 1, 1]) {
    const s = m4Identity();
    s[0] = scale[0]; s[5] = scale[1]; s[10] = scale[2];
    const r = m4Mul(m4Mul(m4RotY(rot[1]), m4RotX(rot[0])), m4RotZ(rot[2]));
    return m4Mul(m4Translate(pos[0], pos[1], pos[2]), m4Mul(r, s));
  }

  function m4TransformPoint(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8]  * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9]  * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
    ];
  }

  function m4Perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY * 0.5);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function m4Ortho(l, r, b, t, n, f) {
    const rl = 1 / (r - l), tb = 1 / (t - b), fn = 1 / (f - n);
    return new Float32Array([
      2 * rl, 0, 0, 0,
      0, 2 * tb, 0, 0,
      0, 0, -2 * fn, 0,
      -(r + l) * rl, -(t + b) * tb, -(f + n) * fn, 1,
    ]);
  }

  function m4LookAt(eye, target, up) {
    const z = v3Norm(v3Sub(eye, target));
    const x = v3Norm(v3Cross(up, z));
    const y = v3Cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -v3Dot(x, eye), -v3Dot(y, eye), -v3Dot(z, eye), 1,
    ]);
  }

  function catmullRom(pts, t) {
    const n = pts.length - 1;
    const f = clamp(t, 0, 1) * n;
    const i = Math.min(Math.floor(f), n - 1);
    const u = f - i;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[Math.min(n, i + 1)];
    const p3 = pts[Math.min(n, i + 2)];
    const u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map((k) =>
      0.5 * (
        2 * p1[k] +
        (-p0[k] + p2[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3
      )
    );
  }

  // ============================================================
  // Geometry Builder (Interleaved: pos3, norm3, local3, uv2, matId1)
  // ============================================================
  const MAT_FUR        = 0;
  const MAT_INNER_EAR  = 1;
  const MAT_EYE        = 2;
  const MAT_NOSE       = 3;
  const MAT_WHISKER    = 4;
  const MAT_COLLAR     = 5;
  const MAT_BELL       = 6;
  const MAT_YARN       = 7;
  const MAT_DARK       = 8;
  const MAT_TAIL_FUR   = 9;
  const MAT_FLOOR      = 10;

  class MeshBuilder {
    constructor() {
      this.verts = [];
      this.indices = [];
      this.vertexCount = 0;
    }

    addMesh(positions, locals, uvs, indices, matIds, transform = null) {
      const n = positions.length;
      const worldPos = new Array(n);
      const norms = new Array(n);
      for (let i = 0; i < n; i++) {
        worldPos[i] = transform ? m4TransformPoint(transform, positions[i]) : positions[i];
        norms[i] = [0, 0, 0];
      }

      // Accumulate area-weighted face normals for smooth organic shading
      for (let i = 0; i < indices.length; i += 3) {
        const ia = indices[i], ib = indices[i + 1], ic = indices[i + 2];
        const e1 = v3Sub(worldPos[ib], worldPos[ia]);
        const e2 = v3Sub(worldPos[ic], worldPos[ia]);
        const fn = v3Cross(e1, e2);
        norms[ia][0] += fn[0]; norms[ia][1] += fn[1]; norms[ia][2] += fn[2];
        norms[ib][0] += fn[0]; norms[ib][1] += fn[1]; norms[ib][2] += fn[2];
        norms[ic][0] += fn[0]; norms[ic][1] += fn[1]; norms[ic][2] += fn[2];
      }

      const base = this.vertexCount;
      for (let i = 0; i < n; i++) {
        const p = worldPos[i];
        const nm = v3Norm(norms[i]);
        const lp = locals[i];
        const uv = uvs[i];
        const mid = Array.isArray(matIds) ? matIds[i] : matIds;
        this.verts.push(
          p[0], p[1], p[2],
          nm[0], nm[1], nm[2],
          lp[0], lp[1], lp[2],
          uv[0], uv[1],
          mid
        );
      }
      for (let i = 0; i < indices.length; i++) {
        this.indices.push(base + indices[i]);
      }
      this.vertexCount += n;
    }

    upload(glCtx) {
      const vao = glCtx.createVertexArray();
      glCtx.bindVertexArray(vao);

      const vbo = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ARRAY_BUFFER, vbo);
      glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array(this.verts), glCtx.STATIC_DRAW);

      const ebo = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ELEMENT_ARRAY_BUFFER, ebo);
      glCtx.bufferData(glCtx.ELEMENT_ARRAY_BUFFER, new Uint32Array(this.indices), glCtx.STATIC_DRAW);

      const stride = 12 * 4;
      glCtx.enableVertexAttribArray(0);
      glCtx.vertexAttribPointer(0, 3, glCtx.FLOAT, false, stride, 0);
      glCtx.enableVertexAttribArray(1);
      glCtx.vertexAttribPointer(1, 3, glCtx.FLOAT, false, stride, 12);
      glCtx.enableVertexAttribArray(2);
      glCtx.vertexAttribPointer(2, 3, glCtx.FLOAT, false, stride, 24);
      glCtx.enableVertexAttribArray(3);
      glCtx.vertexAttribPointer(3, 2, glCtx.FLOAT, false, stride, 36);
      glCtx.enableVertexAttribArray(4);
      glCtx.vertexAttribPointer(4, 1, glCtx.FLOAT, false, stride, 44);

      glCtx.bindVertexArray(null);
      return { vao, count: this.indices.length };
    }
  }

  // Sculptable UV sphere/ellipsoid with optional non-linear vertex deformation
  function buildEllipsoid(rx, ry, rz, segU, segV, deformFn = null) {
    const pos = [], loc = [], uv = [], idx = [];
    for (let i = 0; i <= segV; i++) {
      const v = i / segV;
      const theta = v * Math.PI;
      const st = Math.sin(theta), ct = Math.cos(theta);
      for (let j = 0; j <= segU; j++) {
        const u = j / segU;
        const phi = u * Math.PI * 2;
        const nx = st * Math.cos(phi);
        const ny = ct;
        const nz = st * Math.sin(phi);
        let p = [nx * rx, ny * ry, nz * rz];
        if (deformFn) p = deformFn(p, [nx, ny, nz], u, v);
        pos.push(p);
        loc.push([nx, ny, nz]);
        uv.push([u, v]);
      }
    }
    const stride = segU + 1;
    for (let i = 0; i < segV; i++) {
      for (let j = 0; j < segU; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, d, c, b);
      }
    }
    return { pos, loc, uv, idx };
  }

  // Smooth 3D tube along a Catmull-Rom spline with variable radius & rounded end caps
  function buildSplineTube(controlPts, radiusFn, segLen, segRad, capStart = true, capEnd = true) {
    const rings = [];
    const centers = [];
    const tangents = [];
    for (let i = 0; i <= segLen; i++) {
      const t = i / segLen;
      centers.push(catmullRom(controlPts, t));
    }
    for (let i = 0; i <= segLen; i++) {
      const pPrev = centers[Math.max(0, i - 1)];
      const pNext = centers[Math.min(segLen, i + 1)];
      tangents.push(v3Norm(v3Sub(pNext, pPrev)));
    }

    // Parallel transport frame to prevent twisting
    let ref = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let N = v3Norm(v3Cross(ref, tangents[0]));
    let B = v3Cross(tangents[0], N);

    const pos = [], loc = [], uv = [], idx = [];
    const addRing = (center, r, nVec, bVec, uCoord) => {
      for (let j = 0; j <= segRad; j++) {
        const v = j / segRad;
        const ang = v * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const dir = v3Add(v3Scale(nVec, ca), v3Scale(bVec, sa));
        pos.push(v3Add(center, v3Scale(dir, r)));
        loc.push([ca, sa, uCoord]);
        uv.push([uCoord, v]);
      }
    };

    const frames = [];
    for (let i = 0; i <= segLen; i++) {
      const T = tangents[i];
      if (i > 0) {
        const d = v3Dot(N, T);
        N = v3Norm(v3Sub(N, v3Scale(T, d)));
        B = v3Cross(T, N);
      }
      frames.push({ c: centers[i], T, N, B, r: radiusFn(i / segLen), t: i / segLen });
    }

    const capSteps = 4;
    if (capStart) {
      const f = frames[0];
      for (let k = capSteps; k >= 1; k--) {
        const a = (k / capSteps) * (Math.PI * 0.5);
        const c = v3Sub(f.c, v3Scale(f.T, Math.sin(a) * f.r));
        addRing(c, Math.cos(a) * f.r, f.N, f.B, 0);
        rings.push(0);
      }
    }

    for (let i = 0; i <= segLen; i++) {
      const f = frames[i];
      addRing(f.c, f.r, f.N, f.B, f.t);
      rings.push(f.t);
    }

    if (capEnd) {
      const f = frames[segLen];
      for (let k = 1; k <= capSteps; k++) {
        const a = (k / capSteps) * (Math.PI * 0.5);
        const c = v3Add(f.c, v3Scale(f.T, Math.sin(a) * f.r));
        addRing(c, Math.cos(a) * f.r, f.N, f.B, 1);
        rings.push(1);
      }
    }

    const stride = segRad + 1;
    const totalRings = rings.length;
    for (let i = 0; i < totalRings - 1; i++) {
      for (let j = 0; j < segRad; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, d, c, b);
      }
    }
    return { pos, loc, uv, idx };
  }

  // Closed torus / strap band (for the red collar and bell jump ring)
  function buildTorus(rx, rz, tubeW, tubeH, segU, segV) {
    const pos = [], loc = [], uv = [], idx = [];
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const cx = ca * rx, cz = sa * rz;
      const outDir = v3Norm([ca / rx, 0, sa / rz]);
      for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const b = v * Math.PI * 2;
        const cb = Math.cos(b), sb = Math.sin(b);
        pos.push([
          cx + outDir[0] * cb * tubeW,
          sb * tubeH,
          cz + outDir[2] * cb * tubeW,
        ]);
        loc.push([cb, sb, u]);
        uv.push([u, v]);
      }
    }
    const stride = segV + 1;
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, d, b, c);
      }
    }
    return { pos, loc, uv, idx };
  }

  // Anatomical 3D cat ear: thick furred outer shell, rounded rim, concave pink inner bowl
  function buildCatEar(segU = 22, segV = 28) {
    const pos = [], loc = [], uv = [], idx = [], mats = [];
    const height = 0.30;
    for (let i = 0; i <= segU; i++) {
      const u = i / segU; // 0 = base, 1 = rounded tip
      const widthScale = Math.pow(1 - u, 0.72) * (1 - 0.08 * Math.sin(u * Math.PI));
      const halfW = 0.132 * widthScale + 0.004 * (1 - u);
      const y = u * height;
      const tipCurveZ = -0.028 * u * u; // slight graceful backward curve at tip

      for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const phi = v * Math.PI * 2; // 0..PI = convex back, PI..2PI = concave front
        const x = Math.cos(phi) * halfW;
        const sp = Math.sin(phi);

        let z;
        const depthScale = Math.pow(1 - u, 0.65);
        if (sp >= 0) {
          // Convex furred back (-Z)
          const backBulge = 0.088 * depthScale;
          const rimPush = 0.022 * depthScale * (1 - sp);
          z = -backBulge * sp + rimPush + tipCurveZ;
        } else {
          // Concave front hollow (-Z scoop behind the forward-protruding rim)
          const s = -sp; // 0 at rims, 1 at center of inner ear
          const rimZ = 0.022 * depthScale;
          const scoop = 0.068 * depthScale * Math.pow(s, 0.85) * smoothstep(0.95, 0.15, u);
          z = rimZ - scoop + tipCurveZ;
        }

        // Smoothly close the very tip to a rounded point
        const pinch = smoothstep(0.88, 1.0, u);
        const px = x * (1 - pinch * 0.92);
        const pz = lerp(z, tipCurveZ - 0.012, pinch * 0.92);

        pos.push([px, y, pz]);
        loc.push([px / 0.14, u, pz / 0.1]);
        uv.push([u, v]);

        // Tag concave interior as pink inner ear, keeping a thick furred outer rim
        const inFrontHollow = sp < -0.34 && u > 0.04 && u < 0.84;
        mats.push(inFrontHollow ? MAT_INNER_EAR : MAT_FUR);
      }
    }

    const stride = segV + 1;
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, d, c, b);
      }
    }
    return { pos, loc, uv, idx, mats };
  }

  // Revolved metallic gold bell with equatorial ridge and top loop
  function buildBell(radius = 0.068, segU = 32, segV = 24) {
    const pos = [], loc = [], uv = [], idx = [];
    for (let i = 0; i <= segV; i++) {
      const v = i / segV;
      const theta = v * Math.PI;
      const st = Math.sin(theta), ct = Math.cos(theta);
      // Equatorial raised lip around theta = PI/2
      const ridge = 0.095 * Math.exp(-Math.pow((theta - Math.PI * 0.5) / 0.13, 2));
      // Slight pinch at very top for the attachment crown
      const r = radius * (1.0 + ridge);
      for (let j = 0; j <= segU; j++) {
        const u = j / segU;
        const phi = u * Math.PI * 2;
        const nx = st * Math.cos(phi);
        const ny = ct;
        const nz = st * Math.sin(phi);
        pos.push([nx * r, ny * radius * 0.98, nz * r]);
        loc.push([nx, ny, nz]);
        uv.push([u, v]);
      }
    }
    const stride = segU + 1;
    for (let i = 0; i < segV; i++) {
      for (let j = 0; j < segU; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, d, c, b);
      }
    }
    return { pos, loc, uv, idx };
  }

  // Circular studio floor disc
  function buildFloorDisc(radius = 3.2, segs = 64) {
    const pos = [[0, 0, 0]], loc = [[0, 0, 0]], uv = [[0.5, 0.5]], idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      pos.push([x, 0, z]);
      loc.push([x, 0, z]);
      uv.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]);
    }
    for (let i = 1; i <= segs; i++) {
      idx.push(0, i + 1, i);
    }
    return { pos, loc, uv, idx };
  }

  // ============================================================
  // Scene Construction: Sitting Orange Tabby Kitten + Yarn Ball
  // ============================================================
  function buildScene() {
    const scene = new MeshBuilder();

    // 1. Sitting Body (pear-shaped plump kitten torso, resting cleanly on y = 0)
    const body = buildEllipsoid(0.32, 0.47, 0.36, 36, 28, (p, n) => {
      const yNorm = n[1]; // -1 bottom to +1 top
      const taperTop = lerp(1.12, 0.72, smoothstep(-0.35, 0.85, yNorm));
      let x = p[0] * taperTop;
      let y = p[1];
      let z = p[2] * taperTop;
      // Plump lower rump toward -Z, upright chest toward +Z
      z -= 0.08 * smoothstep(0.3, -0.7, yNorm);
      // Soft chest puff in front
      if (n[2] > 0) {
        z += 0.055 * n[2] * Math.exp(-Math.pow((yNorm - 0.35) / 0.5, 2));
      }
      // Subtle arch on the spine
      if (n[2] < 0) {
        z -= 0.03 * (-n[2]) * Math.exp(-Math.pow((yNorm + 0.1) / 0.55, 2));
      }
      // Flatten bottom gently onto the floor
      const worldY = y + 0.45;
      if (worldY < 0.03) {
        y = 0.03 - 0.45 - (0.03 - worldY) * 0.18;
      }
      return [x, y, z];
    });
    scene.addMesh(body.pos, body.loc, body.uv, body.idx, MAT_FUR, m4Translate(0, 0.45, -0.10));

    // 2. Smooth Neck Bridge
    const neck = buildSplineTube(
      [[0, 0.76, 0.02], [0, 0.89, 0.07], [0, 1.03, 0.11]],
      (t) => lerp(0.225, 0.195, t),
      10, 22, true, true
    );
    scene.addMesh(neck.pos, neck.loc, neck.uv, neck.idx, MAT_FUR);

    // 3. Sculpted Kitten Head
    const head = buildEllipsoid(0.365, 0.325, 0.335, 40, 30, (p, n) => {
      let [x, y, z] = p;
      // Fuller adorable cheeks on lower sides
      const cheek = Math.exp(-Math.pow((n[1] + 0.22) / 0.48, 2)) * Math.abs(n[0]);
      x *= 1.0 + 0.12 * cheek;
      // Slightly narrower rounded forehead crown
      const crown = smoothstep(0.3, 1.0, n[1]);
      x *= 1.0 - 0.11 * crown;
      z *= 1.0 - 0.06 * crown;
      // Gentle forward snout bridge
      if (n[2] > 0.2) {
        const snout = smoothstep(0.2, 0.95, n[2]) * Math.exp(-Math.pow((n[1] + 0.18) / 0.42, 2));
        z += 0.055 * snout;
      }
      // Subtle recessed eye sockets so the green eyes nest naturally
      for (const side of [-1, 1]) {
        const dx = n[0] - side * 0.41;
        const dy = n[1] - 0.10;
        const dz = n[2] - 0.84;
        const d2 = dx * dx + dy * dy + dz * dz;
        const indent = Math.exp(-d2 / 0.075);
        z -= 0.042 * indent;
      }
      return [x, y, z];
    });
    scene.addMesh(head.pos, head.loc, head.uv, head.idx, MAT_FUR, m4Translate(0, 1.16, 0.14));

    // 4. Muzzle Cheek Puffs (ω pads) & Chin
    for (const side of [-1, 1]) {
      const puff = buildEllipsoid(0.088, 0.066, 0.076, 20, 16);
      scene.addMesh(
        puff.pos, puff.loc, puff.uv, puff.idx, MAT_FUR,
        m4TRS([side * 0.068, 1.072, 0.432], [0.12, side * 0.22, -side * 0.12])
      );
    }
    const chin = buildEllipsoid(0.074, 0.052, 0.064, 18, 14);
    scene.addMesh(chin.pos, chin.loc, chin.uv, chin.idx, MAT_FUR, m4Translate(0, 1.012, 0.414));

    // Cute tiny dark philtrum & ω-smile line
    const philtrum = buildSplineTube(
      [[0, 1.098, 0.502], [0, 1.062, 0.500]],
      () => 0.0065, 5, 8, true, true
    );
    scene.addMesh(philtrum.pos, philtrum.loc, philtrum.uv, philtrum.idx, MAT_DARK);

    for (const side of [-1, 1]) {
      const smile = buildSplineTube(
        [
          [0, 1.062, 0.499],
          [side * 0.036, 1.044, 0.495],
          [side * 0.078, 1.052, 0.478],
        ],
        (t) => lerp(0.006, 0.004, t), 8, 8, true, true
      );
      scene.addMesh(smile.pos, smile.loc, smile.uv, smile.idx, MAT_DARK);
    }

    // 5. Cute Triangular Pink Nose
    const nose = buildEllipsoid(0.038, 0.027, 0.025, 20, 16, (p, n) => {
      // Taper bottom into classic kitten triangle nose
      const botTaper = lerp(0.42, 1.15, smoothstep(-0.85, 0.55, n[1]));
      const topFlat = n[1] > 0.35 ? 1.0 - 0.18 * (n[1] - 0.35) : 1.0;
      return [p[0] * botTaper, p[1] * topFlat, p[2]];
    });
    scene.addMesh(nose.pos, nose.loc, nose.uv, nose.idx, MAT_NOSE, m4TRS([0, 1.114, 0.498], [0.18, 0, 0]));

    // 6. Expressive Green Eyes + Eyelid Rims
    for (const side of [-1, 1]) {
      const eyeX = side * 0.145;
      const eyeY = 1.198;
      const eyeZ = 0.398;
      const eyeRot = [0.06, side * 0.34, 0];

      // Eyeball oriented so local +Z points directly out the pupil
      const eye = buildEllipsoid(0.088, 0.094, 0.072, 28, 22);
      scene.addMesh(eye.pos, eye.loc, eye.uv, eye.idx, MAT_EYE, m4TRS([eyeX, eyeY, eyeZ], eyeRot));

      // Upper dark lash-line / eyelid hood framing the eye naturally
      const lidPts = [
        [-0.086 * side, 0.015, 0.036],
        [-0.042 * side, 0.076, 0.056],
        [ 0.022 * side, 0.082, 0.052],
        [ 0.084 * side, 0.028, 0.030],
      ];
      const lid = buildSplineTube(
        lidPts,
        (t) => 0.012 + 0.008 * Math.sin(t * Math.PI),
        12, 10, true, true
      );
      scene.addMesh(lid.pos, lid.loc, lid.uv, lid.idx, MAT_DARK, m4TRS([eyeX, eyeY, eyeZ], eyeRot));
    }

    // 7. 3D Sculpted Ears (with thick furred rims & concave pink inner pinnae)
    for (const side of [-1, 1]) {
      const ear = buildCatEar(22, 28);
      scene.addMesh(
        ear.pos, ear.loc, ear.uv, ear.idx, ear.mats,
        m4TRS([side * 0.205, 1.385, 0.105], [0.16, side * 0.28, -side * 0.42])
      );
    }

    // 8. 3D Curving Whiskers (4 per cheek + 2 brow whiskers per side)
    for (const side of [-1, 1]) {
      const cheekConfigs = [
        { y0: 1.096, z0: 0.468, len: 0.43, dy:  0.04, dz: -0.05 },
        { y0: 1.080, z0: 0.474, len: 0.47, dy: -0.01, dz: -0.08 },
        { y0: 1.064, z0: 0.468, len: 0.44, dy: -0.06, dz: -0.07 },
        { y0: 1.050, z0: 0.456, len: 0.36, dy: -0.10, dz: -0.05 },
      ];
      for (const w of cheekConfigs) {
        const pts = [
          [side * 0.095, w.y0, w.z0],
          [side * (0.095 + w.len * 0.38), w.y0 + w.dy * 0.25 + 0.012, w.z0 + w.dz * 0.35 + 0.015],
          [side * (0.095 + w.len * 0.74), w.y0 + w.dy * 0.65, w.z0 + w.dz * 0.75],
          [side * (0.095 + w.len), w.y0 + w.dy, w.z0 + w.dz],
        ];
        const whisker = buildSplineTube(pts, (t) => lerp(0.0044, 0.0014, t), 10, 6, false, true);
        scene.addMesh(whisker.pos, whisker.loc, whisker.uv, whisker.idx, MAT_WHISKER);
      }

      // Brow whiskers
      for (let b = 0; b < 2; b++) {
        const bx = side * (0.115 + b * 0.032);
        const by = 1.315 - b * 0.01;
        const bz = 0.375 - b * 0.015;
        const bPts = [
          [bx, by, bz],
          [bx + side * 0.06, by + 0.075, bz + 0.03],
          [bx + side * 0.13, by + 0.115, bz + 0.02],
        ];
        const bw = buildSplineTube(bPts, (t) => lerp(0.0036, 0.0012, t), 8, 6, false, true);
        scene.addMesh(bw.pos, bw.loc, bw.uv, bw.idx, MAT_WHISKER);
      }
    }

    // 9. Front Legs & White Mitten Paws
    for (const side of [-1, 1]) {
      const legPts = [
        [side * 0.165, 0.74, 0.11],
        [side * 0.145, 0.44, 0.21],
        [side * 0.118, 0.17, 0.27],
        [side * 0.110, 0.055, 0.29],
      ];
      const leg = buildSplineTube(
        legPts,
        (t) => lerp(0.112, 0.076, smoothstep(0.0, 0.85, t)),
        16, 18, true, true
      );
      scene.addMesh(leg.pos, leg.loc, leg.uv, leg.idx, MAT_FUR);

      // Front Paw with soft toe grooves and flat bottom
      const paw = buildEllipsoid(0.088, 0.062, 0.118, 22, 16, (p, n) => {
        let [x, y, z] = p;
        // Subtle 3-toe indentation on front of paw
        if (n[2] > 0.35 && n[1] > -0.3) {
          const toeWave = Math.cos(n[0] * Math.PI * 3.1);
          const amt = smoothstep(0.35, 0.9, n[2]) * 0.009;
          z += toeWave * amt;
        }
        // Flat base on floor
        if (y < -0.052) y = -0.052 - (-0.052 - y) * 0.15;
        return [x, y, z];
      });
      scene.addMesh(
        paw.pos, paw.loc, paw.uv, paw.idx, MAT_FUR,
        m4TRS([side * 0.110, 0.056, 0.335], [0, side * 0.08, 0])
      );
    }

    // 10. Folded Haunches (Hind Legs) & Hind Paws
    for (const side of [-1, 1]) {
      const haunch = buildEllipsoid(0.175, 0.255, 0.275, 24, 20, (p, n) => {
        let [x, y, z] = p;
        // Flatten bottom to rest solidly on floor
        const wy = y + 0.245;
        if (wy < 0.025) y = 0.025 - 0.245 - (0.025 - wy) * 0.15;
        return [x, y, z];
      });
      scene.addMesh(
        haunch.pos, haunch.loc, haunch.uv, haunch.idx, MAT_FUR,
        m4TRS([side * 0.265, 0.245, -0.14], [0.22, side * 0.18, -side * 0.10])
      );

      const hindPaw = buildEllipsoid(0.084, 0.056, 0.128, 20, 14, (p, n) => {
        let [x, y, z] = p;
        if (n[2] > 0.35 && n[1] > -0.3) {
          z += Math.cos(n[0] * Math.PI * 3.0) * smoothstep(0.35, 0.9, n[2]) * 0.008;
        }
        if (y < -0.048) y = -0.048 - (-0.048 - y) * 0.15;
        return [x, y, z];
      });
      scene.addMesh(
        hindPaw.pos, hindPaw.loc, hindPaw.uv, hindPaw.idx, MAT_FUR,
        m4TRS([side * 0.268, 0.052, 0.135], [0, side * 0.32, 0])
      );
    }

    // 11. Tail Curving Gracefully Along the Right Side of the Body (+X)
    const tailPts = [
      [0.00, 0.15, -0.43],
      [0.24, 0.11, -0.46],
      [0.46, 0.082, -0.30],
      [0.54, 0.078, -0.02],
      [0.49, 0.082,  0.22],
      [0.37, 0.105,  0.35],
      [0.31, 0.165,  0.38],
    ];
    const tail = buildSplineTube(
      tailPts,
      (t) => 0.068 * (1 - 0.18 * t) + 0.014 * Math.sin(t * Math.PI),
      34, 18, true, true
    );
    scene.addMesh(tail.pos, tail.loc, tail.uv, tail.idx, MAT_TAIL_FUR);

    // 12. Red Collar + Gold Jump Ring + Gold Bell
    const collar = buildTorus(0.224, 0.234, 0.024, 0.036, 40, 16);
    scene.addMesh(
      collar.pos, collar.loc, collar.uv, collar.idx, MAT_COLLAR,
      m4TRS([0, 0.895, 0.085], [0.24, 0, 0])
    );

    // Small gold jump ring connecting collar to bell
    const ring = buildTorus(0.018, 0.018, 0.0055, 0.0055, 18, 10);
    scene.addMesh(
      ring.pos, ring.loc, ring.uv, ring.idx, MAT_BELL,
      m4TRS([0, 0.838, 0.332], [0.15, Math.PI * 0.5, 0])
    );

    // Gold bell hanging at front of collar
    const bell = buildBell(0.064, 32, 24);
    scene.addMesh(
      bell.pos, bell.loc, bell.uv, bell.idx, MAT_BELL,
      m4TRS([0, 0.768, 0.352], [0.12, 0, 0])
    );

    // 13. Ball of Yarn at the Kitten's Feet (-X front-left) + Wrapped 3D Strands & Loose Tail
    const yarnCenter = [-0.38, 0.152, 0.44];
    const yarnR = 0.152;
    const yarnBall = buildEllipsoid(yarnR * 1.03, yarnR * 0.96, yarnR * 1.02, 32, 24, (p, n) => {
      // Gentle organic lumpiness of hand-wound wool
      const lump = 1.0 + 0.022 * Math.sin(n[0] * 7.0 + n[1] * 5.0) * Math.cos(n[2] * 6.0);
      let [x, y, z] = [p[0] * lump, p[1] * lump, p[2] * lump];
      const wy = y + yarnCenter[1];
      if (wy < 0.005) y = 0.005 - yarnCenter[1];
      return [x, y, z];
    });
    scene.addMesh(yarnBall.pos, yarnBall.loc, yarnBall.uv, yarnBall.idx, MAT_YARN, m4Translate(...yarnCenter));

    // Raised 3D wrapped yarn loops hugging the ball for rich silhouette texture
    const loopAngles = [
      [0.35, 0.2, 0.5],
      [-0.6, 0.8, 0.2],
      [1.1, -0.4, 0.7],
      [0.15, 1.3, -0.8],
      [-0.95, -0.7, 0.4],
    ];
    for (const rot of loopAngles) {
      const loop = buildTorus(yarnR * 1.01, yarnR * 0.98, 0.014, 0.013, 36, 10);
      scene.addMesh(
        loop.pos, loop.loc, loop.uv, loop.idx, MAT_YARN,
        m4TRS(yarnCenter, rot)
      );
    }

    // Playful loose trailing yarn strand along the floor toward the kitten's paws
    const strandPts = [
      [-0.26, 0.068, 0.48],
      [-0.21, 0.016, 0.52],
      [-0.10, 0.013, 0.56],
      [ 0.03, 0.013, 0.51],
      [ 0.13, 0.013, 0.55],
      [ 0.20, 0.013, 0.51],
    ];
    const strand = buildSplineTube(strandPts, () => 0.0125, 24, 10, true, true);
    scene.addMesh(strand.pos, strand.loc, strand.uv, strand.idx, MAT_YARN);

    // Separate floor disc mesh (drawn with alpha-faded studio vignette)
    const floorBuilder = new MeshBuilder();
    const floorDisc = buildFloorDisc(3.2, 64);
    floorBuilder.addMesh(floorDisc.pos, floorDisc.loc, floorDisc.uv, floorDisc.idx, MAT_FLOOR);

    return {
      mainMesh: scene.upload(gl),
      floorMesh: floorBuilder.upload(gl),
    };
  }

  // ============================================================
  // GLSL ES 3.00 Shaders
  // ============================================================
  const BG_VS = `#version 300 es
  out vec2 vUv;
  void main() {
    vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vUv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.9999, 1.0);
  }`;

  const BG_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  void main() {
    vec2 d = vUv - vec2(0.5, 0.54);
    float rad = length(d * vec2(1.0, 1.15));
    vec3 center = vec3(0.985, 0.955, 0.915);
    vec3 edge   = vec3(0.875, 0.815, 0.745);
    vec3 col = mix(center, edge, smoothstep(0.08, 0.95, rad));
    // Subtle vertical warm studio gradient
    col *= mix(0.96, 1.02, smoothstep(0.0, 0.85, vUv.y));
    fragColor = vec4(col, 1.0);
  }`;

  const SHADOW_VS = `#version 300 es
  layout(location = 0) in vec3 aPos;
  uniform mat4 uLightVP;
  void main() {
    gl_Position = uLightVP * vec4(aPos, 1.0);
  }`;

  const SHADOW_FS = `#version 300 es
  precision highp float;
  void main() {}`;

  const MAIN_VS = `#version 300 es
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec3 aNorm;
  layout(location = 2) in vec3 aLocal;
  layout(location = 3) in vec2 aUv;
  layout(location = 4) in float aMatId;

  uniform mat4 uViewProj;
  uniform mat4 uLightVP;

  out vec3 vWorldPos;
  out vec3 vNormal;
  out vec3 vLocal;
  out vec2 vUv;
  out vec4 vShadowCoord;
  flat out float vMatId;

  void main() {
    vWorldPos = aPos;
    vNormal = aNorm;
    vLocal = aLocal;
    vUv = aUv;
    vMatId = aMatId;
    vShadowCoord = uLightVP * vec4(aPos + aNorm * 0.006, 1.0);
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }`;

  const MAIN_FS = `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;

  in vec3 vWorldPos;
  in vec3 vNormal;
  in vec3 vLocal;
  in vec2 vUv;
  in vec4 vShadowCoord;
  flat in float vMatId;

  uniform vec3 uCamPos;
  uniform vec3 uLightDir;
  uniform sampler2DShadow uShadowMap;
  uniform float uShadowTexel;

  out vec4 fragColor;

  // --- Procedural 3D Value Noise & FBM ---
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i + vec3(0,0,0));
    float n100 = hash31(i + vec3(1,0,0));
    float n010 = hash31(i + vec3(0,1,0));
    float n110 = hash31(i + vec3(1,1,0));
    float n001 = hash31(i + vec3(0,0,1));
    float n101 = hash31(i + vec3(1,0,1));
    float n011 = hash31(i + vec3(0,1,1));
    float n111 = hash31(i + vec3(1,1,1));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  float fbm3(vec3 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * noise3(p);
      p = p * 2.03 + vec3(17.1, 31.7, 11.3);
      a *= 0.5;
    }
    return s;
  }

  // --- Soft 3x3 PCF Shadow Lookup ---
  float sampleShadow(vec4 sc, float ndl) {
    vec3 proj = sc.xyz / sc.w * 0.5 + 0.5;
    if (proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z > 1.0) {
      return 1.0;
    }
    float bias = max(0.0008, 0.0022 * (1.0 - max(ndl, 0.0)));
    float z = proj.z - bias;
    float sum = 0.0;
    for (int dx = -1; dx <= 1; dx++) {
      for (int dy = -1; dy <= 1; dy++) {
        vec2 off = vec2(float(dx), float(dy)) * uShadowTexel * 1.45;
        sum += texture(uShadowMap, vec3(proj.xy + off, z));
      }
    }
    return sum / 9.0;
  }

  // --- Procedural Studio Environment Reflection (for Gold Bell & Glossy Eyes) ---
  vec3 evalStudioEnv(vec3 R, float rough) {
    vec3 sky = mix(vec3(0.95, 0.87, 0.78), vec3(0.76, 0.86, 0.98), clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
    vec3 floorBounce = vec3(0.84, 0.74, 0.62);
    vec3 env = mix(floorBounce, sky, smoothstep(-0.25, 0.35, R.y));

    // Key softbox highlight
    float keySpec = pow(max(dot(R, normalize(uLightDir)), 0.0), mix(42.0, 6.0, rough));
    env += vec3(1.5, 1.38, 1.18) * keySpec;

    // Warm rim strip light
    vec3 rimDir = normalize(vec3(-0.75, 0.55, -0.65));
    float rimSpec = pow(max(dot(R, rimDir), 0.0), mix(24.0, 4.0, rough));
    env += vec3(1.1, 0.95, 0.82) * rimSpec * 0.7;

    // Cool fill softbox
    vec3 fillDir = normalize(vec3(-0.8, 0.45, 0.55));
    float fillSpec = pow(max(dot(R, fillDir), 0.0), mix(14.0, 3.0, rough));
    env += vec3(0.75, 0.85, 0.98) * fillSpec * 0.45;
    return env;
  }

  // --- Tabby Kitten Fur Albedo & Micro-Grain ---
  void evalTabbyFur(vec3 wp, vec2 uv, bool isTail, out vec3 albedo, out float furBump) {
    float nFine = fbm3(wp * vec3(28.0, 36.0, 28.0));
    float nMed  = fbm3(wp * 8.5);
    float edgeNoise = (nMed - 0.5) * 0.085;
    furBump = nFine;

    // Warm ginger-orange base palette
    vec3 orangeBase   = vec3(0.86, 0.44, 0.14);
    vec3 orangeLight  = vec3(0.95, 0.62, 0.28);
    vec3 stripeDark   = vec3(0.46, 0.17, 0.04);
    vec3 creamWhite   = vec3(0.97, 0.94, 0.89);

    vec3 baseCol = mix(orangeBase, orangeLight, smoothstep(0.25, 0.8, nFine) * 0.55);

    float stripe = 0.0;
    float whiteMask = 0.0;

    if (isTail) {
      // Distinct tabby rings along the tail + slightly darker tip
      float ringWave = sin(uv.x * 46.0 + nMed * 2.2);
      stripe = smoothstep(0.22, 0.78, ringWave) * 0.88;
      stripe = max(stripe, smoothstep(0.82, 0.98, uv.x) * 0.75);
    } else {
      vec3 hp = wp - vec3(0.0, 1.16, 0.14);
      float inHead = smoothstep(0.94, 1.04, wp.y);

      // 1. Forehead iconic "M" tabby marking + crown stripes
      if (wp.y > 1.14) {
        float ax = abs(hp.x);
        float browMask = smoothstep(0.06, 0.16, hp.y) * smoothstep(0.30, 0.18, hp.y) * smoothstep(0.05, 0.22, hp.z);
        // Center prong + angled side prongs forming an "M"
        float mCenter = exp(-pow((ax - 0.025) / 0.020, 2.0));
        float mOuter  = exp(-pow((ax - (0.095 + (hp.y - 0.14) * 0.25)) / 0.022, 2.0));
        float mMark = max(mCenter, mOuter) * browMask;

        // Crown stripes running back over top of head
        float crownMask = smoothstep(0.16, 0.28, hp.y) * smoothstep(0.30, -0.05, hp.z);
        float crownBands = smoothstep(0.25, 0.75, cos(ax * 48.0 + nMed * 2.5)) * crownMask * 0.75;

        // Cheek stripes radiating from outer eye corners
        float cheekMask = smoothstep(0.13, 0.22, ax) * smoothstep(0.34, 0.24, ax)
                        * smoothstep(-0.10, 0.02, hp.y) * smoothstep(0.12, 0.03, hp.y)
                        * smoothstep(-0.05, 0.15, hp.z);
        float cheekWave = smoothstep(0.3, 0.8, sin((hp.y - ax * 0.22) * 78.0 + nMed * 1.5));
        stripe = max(stripe, max(mMark * 0.95, max(crownBands, cheekWave * cheekMask * 0.78)));

        // Slightly darker ear tips
        if (wp.y > 1.46) {
          stripe = max(stripe, smoothstep(1.48, 1.66, wp.y) * 0.55);
        }
      }

      // 2. Body, haunches, and back mackerel tabby stripes
      float bodyMask = 1.0 - inHead;
      if (bodyMask > 0.01) {
        // Dorsal spine stripe
        float spine = exp(-pow(abs(wp.x) / 0.085, 2.0)) * smoothstep(0.05, -0.18, wp.z) * smoothstep(0.12, 0.35, wp.y);
        // Curved mackerel flank stripes
        float coord = wp.z * 16.5 - wp.y * 8.0 + abs(wp.x) * 4.5 + nMed * 2.6;
        float mackerel = smoothstep(0.22, 0.78, sin(coord)) * smoothstep(0.08, 0.24, wp.y);
        // Front leg tabby bracelets
        float legMask = smoothstep(0.16, 0.24, wp.z) * smoothstep(0.16, 0.24, wp.y) * smoothstep(0.68, 0.54, wp.y);
        float legBands = smoothstep(0.25, 0.8, sin(wp.y * 42.0 + nMed * 2.0)) * legMask * 0.82;

        float bodyStripe = max(max(spine * 0.85, mackerel * 0.80), legBands);
        stripe = max(stripe, bodyStripe * bodyMask);
      }

      // 3. White Fur Markings (muzzle/chin, chest bib, all 4 paws)
      // White muzzle & chin
      float muzzleW = smoothstep(1.135 + edgeNoise * 0.4, 1.085, wp.y)
                    * smoothstep(0.32 + edgeNoise * 0.5, 0.39, wp.z)
                    * smoothstep(0.185 + edgeNoise * 0.4, 0.105, abs(wp.x));
      // Soft cream under-eye & nose bridge highlight
      whiteMask = max(whiteMask, muzzleW);

      // White chest & belly bib (front of throat down to lower belly)
      float chestWidth = lerp(0.13, 0.21, smoothstep(0.88, 0.48, wp.y));
      float chestW = smoothstep(0.11 + edgeNoise, 0.22, wp.z)
                   * smoothstep(0.96, 0.82, wp.y)
                   * smoothstep(0.12, 0.26, wp.y)
                   * smoothstep(chestWidth + edgeNoise, chestWidth - 0.07, abs(wp.x));
      whiteMask = max(whiteMask, chestW);

      // White front paws (mittens)
      float frontPawW = smoothstep(0.175 + edgeNoise * 0.65, 0.115, wp.y)
                      * smoothstep(0.18, 0.25, wp.z);
      whiteMask = max(whiteMask, frontPawW);

      // White hind paws (socks)
      float hindPawW = smoothstep(0.135 + edgeNoise * 0.6, 0.085, wp.y)
                     * smoothstep(-0.02, 0.06, wp.z)
                     * smoothstep(0.14, 0.21, abs(wp.x));
      whiteMask = max(whiteMask, hindPawW);
    }

    vec3 tabbyCol = mix(baseCol, stripeDark, clamp(stripe, 0.0, 0.92));
    // Subtle creamy softening toward lower belly/sides
    tabbyCol = mix(tabbyCol, orangeLight * 1.06, smoothstep(0.45, 0.08, wp.y) * 0.18);
    albedo = mix(tabbyCol, creamWhite, clamp(whiteMask, 0.0, 1.0));
  }

  // --- Expressive Layered Green Kitten Eye ---
  vec3 evalEye(vec3 localDir, vec3 N, vec3 V, vec3 L, float shadow) {
    vec3 p = normalize(localDir);
    float r = length(p.xy);

    // Back/side of eyeball inside socket
    if (p.z < 0.0 || r > 0.72) {
      return vec3(0.12, 0.10, 0.09) * (0.4 + 0.6 * max(dot(N, L), 0.0));
    }

    float ang = atan(p.y, p.x);
    float fibers = fbm3(vec3(cos(ang) * 7.0, sin(ang) * 7.0, r * 10.0));
    float fineStrands = 0.5 + 0.5 * sin(ang * 38.0 + fibers * 5.0);

    // Rich emerald-to-chartreuse radial gradient
    vec3 limbalDark   = vec3(0.06, 0.20, 0.10);
    vec3 emeraldMid   = vec3(0.16, 0.54, 0.22);
    vec3 chartreuseIn = vec3(0.62, 0.78, 0.22);

    float irisT = smoothstep(0.20, 0.62, r);
    vec3 irisCol = mix(chartreuseIn, emeraldMid, smoothstep(0.0, 0.68, irisT));
    irisCol = mix(irisCol, limbalDark, smoothstep(0.76, 1.0, irisT));
    irisCol *= 0.82 + 0.34 * mix(fibers, fineStrands, 0.45);

    // Subtle upper eyelid shadow across top of iris for depth
    float lidShadow = 1.0 - 0.48 * smoothstep(0.10, 0.56, p.y);
    // Warm lower iris bounce (classic translucent lens effect)
    float lowerGlow = smoothstep(0.05, -0.45, p.y) * smoothstep(0.65, 0.25, r);
    irisCol = irisCol * lidShadow + vec3(0.16, 0.30, 0.08) * lowerGlow * 0.65;

    // Vertical oval kitten pupil
    float pupilDist = length(vec2(p.x * 1.55, p.y * 0.92));
    float pupilMask = 1.0 - smoothstep(0.255, 0.295, pupilDist);
    vec3 col = mix(irisCol, vec3(0.015, 0.02, 0.018), pupilMask);

    // Soft dark outer scleral transition
    float edgeDark = smoothstep(0.63, 0.71, r);
    col = mix(col, vec3(0.10, 0.09, 0.08), edgeDark);

    // Diffuse illumination on iris
    float ndl = max(dot(N, L), 0.0);
    col *= 0.52 + 0.55 * ndl * mix(0.5, 1.0, shadow);

    // Glossy wet cornea specular + dual studio catchlights
    vec3 H = normalize(L + V);
    float specMain = pow(max(dot(N, H), 0.0), 180.0) * 2.2;
    vec3 L2 = normalize(vec3(-0.65, 0.45, 0.85));
    float specFill = pow(max(dot(N, normalize(L2 + V)), 0.0), 72.0) * 0.55;

    // Crisp artistic window catchlight in local eye space
    float catch1 = 1.0 - smoothstep(0.055, 0.095, length(p.xy - vec2(0.19, 0.22)));
    float catch2 = 1.0 - smoothstep(0.025, 0.055, length(p.xy - vec2(-0.16, -0.18)));

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 envRefl = evalStudioEnv(reflect(-V, N), 0.05) * (0.06 + 0.22 * fresnel);

    col += vec3(1.0, 0.98, 0.95) * (specMain + specFill + catch1 * 0.85 + catch2 * 0.35) + envRefl;
    return col;
  }

  // --- Procedural Twisted Wool Yarn Ball ---
  void evalYarn(vec3 wp, vec3 lp, out vec3 albedo, out vec3 bumpOffset) {
    vec3 p = normalize(lp + vec3(1e-5));
    // Layer several wrapped great-circle yarn bands
    vec3 axes[4];
    axes[0] = normalize(vec3( 0.82,  0.48,  0.31));
    axes[1] = normalize(vec3(-0.55,  0.72,  0.42));
    axes[2] = normalize(vec3( 0.28, -0.58,  0.76));
    axes[3] = normalize(vec3(-0.74, -0.35, -0.57));

    float bestStrand = -1.0;
    float bestAcross = 0.0;
    float bestAlong = 0.0;
    for (int i = 0; i < 4; i++) {
      float d = dot(p, axes[i]);
      float band = 1.0 - abs(d);
      if (band > bestStrand) {
        bestStrand = band;
        bestAcross = d;
        vec3 tAxis = normalize(cross(axes[i], abs(axes[i].y) < 0.8 ? vec3(0,1,0) : vec3(1,0,0)));
        vec3 bAxis = cross(axes[i], tAxis);
        bestAlong = atan(dot(p, bAxis), dot(p, tAxis));
      }
    }

    float strandGroove = sin(bestAcross * 42.0);
    float twistPly = sin(bestAlong * 36.0 + bestAcross * 30.0);
    float woolFuzz = fbm3(wp * 42.0);

    vec3 tealDeep  = vec3(0.14, 0.36, 0.48);
    vec3 tealMid   = vec3(0.24, 0.56, 0.70);
    vec3 tealLight = vec3(0.46, 0.74, 0.84);

    float h = 0.5 + 0.30 * strandGroove + 0.20 * twistPly;
    albedo = mix(tealDeep, tealMid, smoothstep(0.15, 0.65, h));
    albedo = mix(albedo, tealLight, smoothstep(0.65, 1.0, h) * 0.55 + woolFuzz * 0.16);
    bumpOffset = vec3(strandGroove, twistPly, woolFuzz - 0.5) * 0.22;
  }

  // --- ACES Filmic Tone Mapping ---
  vec3 acesToneMap(vec3 x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    int mat = int(vMatId + 0.5);
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 L = normalize(uLightDir);
    float ndl = dot(N, L);
    float shadow = sampleShadow(vShadowCoord, ndl);

    // 1. Floor Disc with Soft Shadows, Contact AO & Seamless Edge Fade
    if (mat == 10) {
      float r = length(vWorldPos.xz);
      float alpha = 1.0 - smoothstep(1.35, 3.05, r);
      if (alpha < 0.002) discard;

      // Subtle warm pale-oak / sunlit linen floor texture
      float grain = fbm3(vec3(vWorldPos.x * 3.5, 0.0, vWorldPos.z * 14.0));
      vec3 floorCol = mix(vec3(0.92, 0.86, 0.78), vec3(0.96, 0.91, 0.84), grain);

      // Soft analytical contact ambient occlusion under kitten & yarn ball
      float aoBody  = 1.0 - 0.42 * exp(-dot(vWorldPos.xz - vec2(0.0, -0.10), vWorldPos.xz - vec2(0.0, -0.10)) / 0.16);
      float aoPawL  = 1.0 - 0.35 * exp(-dot(vWorldPos.xz - vec2(-0.11, 0.33), vWorldPos.xz - vec2(-0.11, 0.33)) / 0.016);
      float aoPawR  = 1.0 - 0.35 * exp(-dot(vWorldPos.xz - vec2( 0.11, 0.33), vWorldPos.xz - vec2( 0.11, 0.33)) / 0.016);
      float aoYarn  = 1.0 - 0.46 * exp(-dot(vWorldPos.xz - vec2(-0.38, 0.44), vWorldPos.xz - vec2(-0.38, 0.44)) / 0.026);
      float aoTail  = 1.0 - 0.25 * exp(-dot(vWorldPos.xz - vec2( 0.48, -0.02), vWorldPos.xz - vec2( 0.48, -0.02)) / 0.045);
      float contactAO = aoBody * aoPawL * aoPawR * aoYarn * aoTail;

      vec3 direct = vec3(1.08, 1.01, 0.92) * max(ndl, 0.0) * mix(0.42, 1.0, shadow);
      vec3 amb = vec3(0.48, 0.45, 0.42) * contactAO;
      vec3 color = floorCol * (amb + direct * 0.65);

      color = pow(acesToneMap(color), vec3(1.0 / 2.2));
      fragColor = vec4(color, alpha);
      return;
    }

    // 2. Expressive Green Eyes
    if (mat == 2) {
      vec3 color = evalEye(vLocal, N, V, L, shadow);
      color = pow(acesToneMap(color), vec3(1.0 / 2.2));
      fragColor = vec4(color, 1.0);
      return;
    }

    // 3. Metallic Gold Bell
    if (mat == 6) {
      vec3 lp = normalize(vLocal);
      // Classic keyhole slot on the bottom-front of the bell
      float slotLine = smoothstep(0.065, 0.025, abs(lp.x)) * smoothstep(-0.30, -0.52, lp.y) * smoothstep(0.0, 0.25, lp.z);
      float slotHole = 1.0 - smoothstep(0.09, 0.14, length(lp.xz - vec2(0.0, 0.22))) * smoothstep(-0.62, -0.80, lp.y);
      float keyhole = clamp(max(slotLine, (lp.y < -0.68 ? slotHole : 0.0)), 0.0, 1.0);

      vec3 goldF0 = vec3(1.0, 0.78, 0.28);
      float rough = 0.16;
      vec3 R = reflect(-V, N);
      vec3 env = evalStudioEnv(R, rough);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 F = mix(goldF0, vec3(1.0, 0.96, 0.85), fresnel);

      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 96.0) * 2.4 * mix(0.35, 1.0, shadow);
      vec3 color = env * F * mix(0.55, 1.0, shadow) + goldF0 * spec;
      // Dark interior inside the bell's bottom slot
      color = mix(color, vec3(0.04, 0.025, 0.01), keyhole * 0.94);

      color = pow(acesToneMap(color), vec3(1.0 / 2.2));
      fragColor = vec4(color, 1.0);
      return;
    }

    // 4. Unified Soft-Surface / Fur / Fabric Shading
    vec3 albedo = vec3(0.8);
    float wrap = 0.22;
    float specStrength = 0.08;
    float specPower = 24.0;
    float sheenAmt = 0.35;
    vec3 sheenTint = vec3(1.0, 0.92, 0.82);

    if (mat == 0 || mat == 9) {
      // Tabby fur (body/head/legs or ringed tail)
      float bump;
      evalTabbyFur(vWorldPos, vUv, mat == 9, albedo, bump);
      // Soft fur micro-normal perturbation
      vec3 grad = vec3(
        noise3(vWorldPos * 38.0 + vec3(0.1, 0.0, 0.0)) - noise3(vWorldPos * 38.0 - vec3(0.1, 0.0, 0.0)),
        noise3(vWorldPos * 38.0 + vec3(0.0, 0.1, 0.0)) - noise3(vWorldPos * 38.0 - vec3(0.0, 0.1, 0.0)),
        noise3(vWorldPos * 38.0 + vec3(0.0, 0.0, 0.1)) - noise3(vWorldPos * 38.0 - vec3(0.0, 0.0, 0.1))
      );
      N = normalize(N + grad * 0.24);
      wrap = 0.30;
      specStrength = 0.05;
      specPower = 18.0;
      sheenAmt = 0.48;
      sheenTint = mix(albedo * 1.25 + vec3(0.15), vec3(1.0, 0.93, 0.84), 0.45);
    } else if (mat == 1) {
      // Concave pink inner ear
      float depthShade = smoothstep(0.05, 0.72, vUv.x);
      float fuzz = fbm3(vWorldPos * 32.0);
      albedo = mix(vec3(0.78, 0.44, 0.42), vec3(0.96, 0.68, 0.64), depthShade * 0.75 + fuzz * 0.25);
      wrap = 0.34;
      specStrength = 0.04;
      sheenAmt = 0.35;
    } else if (mat == 3) {
      // Soft moist pink nose
      float nFine = fbm3(vWorldPos * 75.0);
      albedo = mix(vec3(0.84, 0.44, 0.44), vec3(0.94, 0.58, 0.56), nFine);
      // Tiny darker nostril shading on lower sides
      float nostril = exp(-pow((abs(vLocal.x) - 0.38) / 0.20, 2.0)) * smoothstep(0.1, -0.45, vLocal.y);
      albedo *= 1.0 - 0.45 * nostril;
      wrap = 0.18;
      specStrength = 0.38;
      specPower = 48.0;
      sheenAmt = 0.12;
    } else if (mat == 4) {
      // Ivory-white 3D whiskers
      albedo = vec3(0.98, 0.96, 0.92);
      wrap = 0.45;
      specStrength = 0.28;
      specPower = 40.0;
      sheenAmt = 0.55;
    } else if (mat == 5) {
      // Red woven fabric collar
      float weave = sin(vUv.x * 260.0) * sin(vUv.y * 50.0);
      albedo = vec3(0.74, 0.075, 0.095) * (0.93 + 0.07 * weave);
      wrap = 0.14;
      specStrength = 0.16;
      specPower = 32.0;
      sheenAmt = 0.24;
      sheenTint = vec3(1.0, 0.45, 0.42);
    } else if (mat == 7) {
      // Cerulean / teal wool yarn ball
      vec3 bump;
      evalYarn(vWorldPos, vLocal, albedo, bump);
      N = normalize(N + bump * 0.45);
      wrap = 0.28;
      specStrength = 0.04;
      sheenAmt = 0.45;
      sheenTint = vec3(0.72, 0.90, 0.98);
    } else if (mat == 8) {
      // Dark brown eyelid rims & tiny mouth line
      albedo = vec3(0.14, 0.08, 0.05);
      wrap = 0.12;
      specStrength = 0.10;
      sheenAmt = 0.08;
    }

    // Wrapped key diffuse + warm terminator scatter
    float ndlWrapped = max(0.0, (dot(N, L) + wrap) / (1.0 + wrap));
    vec3 keyCol = vec3(1.22, 1.12, 0.98) * ndlWrapped * mix(0.28, 1.0, shadow);

    // Hemisphere ambient (cool sky + warm sunlit floor bounce)
    vec3 skyAmb = vec3(0.46, 0.52, 0.62);
    vec3 gndAmb = vec3(0.56, 0.44, 0.34);
    float hemiT = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
    // Gentle self-occlusion near floor and under chin
    float floorAO = smoothstep(-0.02, 0.14, vWorldPos.y) * 0.25 + 0.75;
    vec3 ambient = mix(gndAmb, skyAmb, hemiT) * 0.72 * floorAO;

    // Warm rim back-light for silky fur & silhouette separation
    vec3 rimDir = normalize(vec3(-0.75, 0.55, -0.70));
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    float rimMask = max(dot(N, rimDir) * 0.5 + 0.5, 0.0);
    vec3 rimLight = sheenTint * fresnel * (0.28 + 0.65 * rimMask) * sheenAmt;

    // Soft Blinn-Phong specular
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), specPower) * specStrength * mix(0.25, 1.0, shadow);

    vec3 color = albedo * (ambient + keyCol) + rimLight + vec3(1.0, 0.96, 0.90) * spec;
    color = pow(acesToneMap(color), vec3(1.0 / 2.2));
    fragColor = vec4(color, 1.0);
  }`;

  // ============================================================
  // Shader Compilation & Shadow Map FBO Setup
  // ============================================================
  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function createProgram(vsSrc, fsSrc) {
    const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(p));
      return null;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return p;
  }

  const bgProg = createProgram(BG_VS, BG_FS);
  const shadowProg = createProgram(SHADOW_VS, SHADOW_FS);
  const mainProg = createProgram(MAIN_VS, MAIN_FS);
  const emptyVao = gl.createVertexArray();

  const uShadowLightVP = gl.getUniformLocation(shadowProg, 'uLightVP');
  const uMain = {
    viewProj:    gl.getUniformLocation(mainProg, 'uViewProj'),
    lightVP:     gl.getUniformLocation(mainProg, 'uLightVP'),
    camPos:      gl.getUniformLocation(mainProg, 'uCamPos'),
    lightDir:    gl.getUniformLocation(mainProg, 'uLightDir'),
    shadowMap:   gl.getUniformLocation(mainProg, 'uShadowMap'),
    shadowTexel: gl.getUniformLocation(mainProg, 'uShadowTexel'),
  };

  // Shadow map framebuffer (2048x2048 DEPTH_COMPONENT24 with hardware PCF compare)
  const SHADOW_SIZE = 2048;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

  const shadowFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Light matrix (warm sunlit studio key light from upper front-left)
  const lightPos = [2.1, 3.6, 2.3];
  const lightTarget = [0.0, 0.55, 0.05];
  const lightDir = v3Norm(v3Sub(lightPos, lightTarget));
  const lightVP = m4Mul(
    m4Ortho(-1.35, 1.35, -1.35, 1.35, 0.8, 7.2),
    m4LookAt(lightPos, lightTarget, [0, 1, 0])
  );

  // Build scene geometry & bake shadow map once (static scene, instant 60fps orbit)
  const { mainMesh, floorMesh } = buildScene();

  function renderShadowMap() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(shadowProg);
    gl.uniformMatrix4fv(uShadowLightVP, false, lightVP);
    gl.bindVertexArray(mainMesh.vao);
    gl.drawElements(gl.TRIANGLES, mainMesh.count, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  renderShadowMap();

  // ============================================================
  // Interactive Orbit & Zoom Camera + Responsive Resize
  // ============================================================
  const target = [0.02, 0.78, 0.06];
  const cam = {
    yaw: 0.24,
    pitch: 0.16,
    dist: 3.15,
    tYaw: 0.24,
    tPitch: 0.16,
    tDist: 3.15,
  };

  const pointers = new Map();
  let lastPinchDist = 0;

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = 'grabbing';
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      cam.tYaw -= dx * 0.0075;
      cam.tPitch = clamp(cam.tPitch + dy * 0.0065, -0.14, 1.32);
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        cam.tDist = clamp(cam.tDist * (lastPinchDist / Math.max(d, 1)), 1.55, 6.2);
      }
      lastPinchDist = d;
    }
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
    if (pointers.size === 0) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(e.deltaY * 0.0011);
    cam.tDist = clamp(cam.tDist * factor, 1.55, 6.2);
  }, { passive: false });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor((canvas.clientWidth || window.innerWidth) * dpr));
    const h = Math.max(1, Math.floor((canvas.clientHeight || window.innerHeight) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  window.addEventListener('resize', resize);
  resize();

  // ============================================================
  // Render Loop
  // ============================================================
  function frame() {
    resize();

    // Smooth camera damping
    const damp = 0.14;
    cam.yaw += (cam.tYaw - cam.yaw) * damp;
    cam.pitch += (cam.tPitch - cam.pitch) * damp;
    cam.dist += (cam.tDist - cam.dist) * damp;

    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    const eye = [
      target[0] + cam.dist * cp * sy,
      Math.max(0.08, target[1] + cam.dist * sp),
      target[2] + cam.dist * cp * cy,
    ];

    const aspect = canvas.width / canvas.height;
    // Preserve full horizontal framing on portrait (tall) screens
    const baseFov = 35 * Math.PI / 180;
    const vFov = aspect < 1.0
      ? 2 * Math.atan(Math.tan(baseFov * 0.5) / aspect)
      : baseFov;

    const proj = m4Perspective(vFov, aspect, 0.1, 30.0);
    const view = m4LookAt(eye, target, [0, 1, 0]);
    const viewProj = m4Mul(proj, view);

    gl.viewport(0, 0, canvas.width, canvas.height);

    // 1. Warm studio background gradient pass
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(false);
    gl.useProgram(bgProg);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Main 3D scene pass (kitten, collar, bell, whiskers, yarn ball)
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    gl.useProgram(mainProg);
    gl.uniformMatrix4fv(uMain.viewProj, false, viewProj);
    gl.uniformMatrix4fv(uMain.lightVP, false, lightVP);
    gl.uniform3fv(uMain.camPos, eye);
    gl.uniform3fv(uMain.lightDir, lightDir);
    gl.uniform1f(uMain.shadowTexel, 1.0 / SHADOW_SIZE);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(uMain.shadowMap, 0);

    gl.bindVertexArray(mainMesh.vao);
    gl.drawElements(gl.TRIANGLES, mainMesh.count, gl.UNSIGNED_INT, 0);

    // 3. Soft alpha-faded studio floor disc receiving shadows
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(floorMesh.vao);
    gl.drawElements(gl.TRIANGLES, floorMesh.count, gl.UNSIGNED_INT, 0);

    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
