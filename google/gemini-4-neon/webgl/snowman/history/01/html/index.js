(() => {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';

  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    depth: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return;

  // =========================================================================
  // Math Utilities (Column-Major Mat4 & Vec3)
  // =========================================================================
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function v3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function v3Add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function v3Scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function v3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function v3Cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function v3Norm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }

  function m4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function m4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const c4 = c * 4;
      for (let r = 0; r < 4; r++) {
        o[c4 + r] =
          a[r] * b[c4] +
          a[r + 4] * b[c4 + 1] +
          a[r + 8] * b[c4 + 2] +
          a[r + 12] * b[c4 + 3];
      }
    }
    return o;
  }

  function m4Perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy * 0.5);
    const nf = 1 / (near - far);
    const o = new Float32Array(16);
    o[0] = f / aspect;
    o[5] = f;
    o[10] = (far + near) * nf;
    o[11] = -1;
    o[14] = 2 * far * near * nf;
    return o;
  }

  function m4Ortho(l, r, b, t, n, f) {
    const o = new Float32Array(16);
    o[0] = 2 / (r - l);
    o[5] = 2 / (t - b);
    o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l);
    o[13] = -(t + b) / (t - b);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return o;
  }

  function m4LookAt(eye, target, up) {
    const z = v3Norm(v3Sub(eye, target));
    const x = v3Norm(v3Cross(up, z));
    const y = v3Cross(z, x);
    const o = new Float32Array(16);
    o[0] = x[0]; o[4] = x[1]; o[8] = x[2];  o[12] = -v3Dot(x, eye);
    o[1] = y[0]; o[5] = y[1]; o[9] = y[2];  o[13] = -v3Dot(y, eye);
    o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[14] = -v3Dot(z, eye);
    o[3] = 0;    o[7] = 0;    o[11] = 0;    o[15] = 1;
    return o;
  }

  function m4Translate(x, y, z) {
    const o = m4Identity();
    o[12] = x; o[13] = y; o[14] = z;
    return o;
  }

  function m4RotateX(a) {
    const o = m4Identity();
    const c = Math.cos(a), s = Math.sin(a);
    o[5] = c; o[6] = s; o[9] = -s; o[10] = c;
    return o;
  }

  function m4RotateY(a) {
    const o = m4Identity();
    const c = Math.cos(a), s = Math.sin(a);
    o[0] = c; o[2] = -s; o[8] = s; o[10] = c;
    return o;
  }

  function m4RotateZ(a) {
    const o = m4Identity();
    const c = Math.cos(a), s = Math.sin(a);
    o[0] = c; o[1] = s; o[4] = -s; o[5] = c;
    return o;
  }

  function m4TransformPoint(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
    ];
  }

  function m4TransformDir(m, d) {
    return v3Norm([
      m[0] * d[0] + m[4] * d[1] + m[8] * d[2],
      m[1] * d[0] + m[5] * d[1] + m[9] * d[2],
      m[2] * d[0] + m[6] * d[1] + m[10] * d[2],
    ]);
  }

  // Deterministic PRNG for procedural details
  let rngSeed = 20261227;
  function rand() {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }

  // =========================================================================
  // Terrain Height Function
  // =========================================================================
  const TREE_X = -1.98;
  const TREE_Z = -0.88;
  const LANTERN_X = 1.46;
  const LANTERN_Z = 0.72;

  function groundHeight(x, z) {
    const r = Math.hypot(x, z);
    const drift =
      0.18 * Math.sin(x * 0.36 + 0.5) * Math.cos(z * 0.32 - 0.3) +
      0.10 * Math.sin(x * 0.78 - z * 0.64) +
      0.045 * Math.cos(x * 1.35 + z * 1.15);
    const flatCenter = smoothstep(0.55, 2.7, r);
    const lx = x - LANTERN_X;
    const lz = z - LANTERN_Z;
    const lanternMound = 0.14 * Math.exp(-(lx * lx + lz * lz) * 2.4);
    const tx = x - TREE_X;
    const tz = z - TREE_Z;
    const treeMound = 0.12 * Math.exp(-(tx * tx + tz * tz) * 0.75);
    const bowl = 0.008 * Math.max(0, r - 4.0) * Math.max(0, r - 4.0);
    return drift * flatCenter + lanternMound + treeMound + bowl * 0.4;
  }

  // =========================================================================
  // Procedural Mesh Builder
  // =========================================================================
  const MAT = {
    SNOW: 0,
    FELT: 1,
    SCARF: 2,
    STONE: 3,
    CARROT: 4,
    WOOD: 5,
    PINE: 6,
    METAL: 7,
    EMISSIVE: 8,
  };

  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.norm = [];
      this.col = [];
      this.mat = [];
      this.uv = [];
      this.idx = [];
      this.xform = m4Identity();
    }

    setTransform(m) {
      this.xform = m || m4Identity();
    }

    addVertex(p, n, color, matId, u = 0, v = 0) {
      const wp = m4TransformPoint(this.xform, p);
      const wn = m4TransformDir(this.xform, n);
      const id = this.pos.length / 3;
      this.pos.push(wp[0], wp[1], wp[2]);
      this.norm.push(wn[0], wn[1], wn[2]);
      this.col.push(color[0], color[1], color[2]);
      this.mat.push(matId);
      this.uv.push(u, v);
      return id;
    }

    addTri(a, b, c) {
      this.idx.push(a, b, c);
    }

    // Organic ellipsoid / snowball with seamless finite-difference normals
    addSphere(cx, cy, cz, rx, ry, rz, latSegs, lonSegs, color, matId, deformFn = null) {
      const evalPt = (phi, theta) => {
        const sp = Math.sin(phi), cp = Math.cos(phi);
        const ct = Math.cos(theta), st = Math.sin(theta);
        let x = sp * ct * rx;
        let y = cp * ry;
        let z = sp * st * rz;
        if (deformFn) {
          const d = deformFn(sp * ct, cp, sp * st);
          x += sp * ct * d;
          y += cp * d;
          z += sp * st * d;
        }
        return [cx + x, cy + y, cz + z];
      };

      const start = this.pos.length / 3;
      const eps = 0.015;
      for (let lat = 0; lat <= latSegs; lat++) {
        const v = lat / latSegs;
        const phi = v * Math.PI;
        for (let lon = 0; lon <= lonSegs; lon++) {
          const u = lon / lonSegs;
          const theta = u * Math.PI * 2;
          const p = evalPt(phi, theta);
          let n;
          if (lat === 0) {
            n = [0, 1, 0];
          } else if (lat === latSegs) {
            n = [0, -1, 0];
          } else {
            const pPhi1 = evalPt(Math.min(Math.PI - 1e-4, phi + eps), theta);
            const pPhi0 = evalPt(Math.max(1e-4, phi - eps), theta);
            const pTh1 = evalPt(phi, theta + eps);
            const pTh0 = evalPt(phi, theta - eps);
            const dPhi = v3Sub(pPhi1, pPhi0);
            const dTh = v3Sub(pTh1, pTh0);
            // dTh x dPhi points outward
            n = v3Norm(v3Cross(dTh, dPhi));
          }
          this.addVertex(p, n, color, matId, u, v);
        }
      }

      const stride = lonSegs + 1;
      for (let lat = 0; lat < latSegs; lat++) {
        for (let lon = 0; lon < lonSegs; lon++) {
          const i00 = start + lat * stride + lon;
          const i10 = i00 + stride;
          const i01 = i00 + 1;
          const i11 = i10 + 1;
          this.addTri(i00, i01, i11);
          this.addTri(i00, i11, i10);
        }
      }
    }

    // Surface of revolution: profile is [[r, y], ...] ordered bottom-to-top
    addLathe(profile, segs, color, matId, radiusMod = null) {
      const nP = profile.length;
      const start = this.pos.length / 3;

      for (let i = 0; i < nP; i++) {
        const [r0, y0] = profile[i];
        const prev = profile[Math.max(0, i - 1)];
        const next = profile[Math.min(nP - 1, i + 1)];
        const dr = next[0] - prev[0];
        const dy = next[1] - prev[1];
        const len = Math.hypot(dr, dy) || 1;
        const nr = dy / len;
        const ny = -dr / len;
        const vCoord = i / (nP - 1);

        for (let s = 0; s <= segs; s++) {
          const uCoord = s / segs;
          const th = uCoord * Math.PI * 2;
          const ct = Math.cos(th), st = Math.sin(th);
          let r = r0;
          let y = y0;
          if (radiusMod) {
            const mod = radiusMod(r0, y0, th, vCoord);
            r = mod[0];
            y = mod[1];
          }
          const p = [r * ct, y, r * st];
          const n = [nr * ct, ny, nr * st];
          this.addVertex(p, n, color, matId, uCoord, vCoord);
        }
      }

      const stride = segs + 1;
      for (let i = 0; i < nP - 1; i++) {
        for (let s = 0; s < segs; s++) {
          const i00 = start + i * stride + s;
          const i10 = i00 + stride;
          const i01 = i00 + 1;
          const i11 = i10 + 1;
          this.addTri(i00, i10, i11);
          this.addTri(i00, i11, i01);
        }
      }
    }

    // Smooth tube along 3D curve with elliptical radii and optional closed loop
    addTube(points, radiiX, radiiY, radialSegs, color, matId, closed = false, capEnds = true) {
      const n = points.length;
      if (n < 2) return;

      // Compute tangents & parallel-transport frames
      const tangents = [];
      for (let i = 0; i < n; i++) {
        let t;
        if (closed) {
          t = v3Sub(points[(i + 1) % n], points[(i - 1 + n) % n]);
        } else if (i === 0) {
          t = v3Sub(points[1], points[0]);
        } else if (i === n - 1) {
          t = v3Sub(points[n - 1], points[n - 2]);
        } else {
          t = v3Sub(points[i + 1], points[i - 1]);
        }
        tangents.push(v3Norm(t));
      }

      const normals = [];
      const binormals = [];
      let ref = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let N = v3Norm(v3Cross(ref, tangents[0]));
      let B = v3Norm(v3Cross(tangents[0], N));
      normals.push(N);
      binormals.push(B);

      for (let i = 1; i < n; i++) {
        const T = tangents[i];
        const proj = v3Dot(N, T);
        N = v3Norm(v3Sub(N, v3Scale(T, proj)));
        B = v3Norm(v3Cross(T, N));
        normals.push(N);
        binormals.push(B);
      }

      const ringCount = closed ? n + 1 : n;
      const start = this.pos.length / 3;
      let accumLen = 0;

      for (let r = 0; r < ringCount; r++) {
        const i = r % n;
        if (r > 0) {
          const prev = points[(r - 1) % n];
          const cur = points[i];
          accumLen += Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]);
        }
        const c = points[i];
        const rx = Array.isArray(radiiX) ? radiiX[i] : radiiX;
        const ry = Array.isArray(radiiY) ? radiiY[i] : radiiY;
        const Ni = normals[i];
        const Bi = binormals[i];

        for (let s = 0; s <= radialSegs; s++) {
          const u = s / radialSegs;
          const a = u * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const p = [
            c[0] + (Ni[0] * ca * rx + Bi[0] * sa * ry),
            c[1] + (Ni[1] * ca * rx + Bi[1] * sa * ry),
            c[2] + (Ni[2] * ca * rx + Bi[2] * sa * ry),
          ];
          const nrm = v3Norm([
            Ni[0] * ca / (rx || 1) + Bi[0] * sa / (ry || 1),
            Ni[1] * ca / (rx || 1) + Bi[1] * sa / (ry || 1),
            Ni[2] * ca / (rx || 1) + Bi[2] * sa / (ry || 1),
          ]);
          this.addVertex(p, nrm, color, matId, u, accumLen);
        }
      }

      const stride = radialSegs + 1;
      for (let r = 0; r < ringCount - 1; r++) {
        for (let s = 0; s < radialSegs; s++) {
          const i00 = start + r * stride + s;
          const i10 = i00 + stride;
          const i01 = i00 + 1;
          const i11 = i10 + 1;
          this.addTri(i00, i01, i11);
          this.addTri(i00, i11, i10);
        }
      }

      if (!closed && capEnds) {
        // Start cap (normal -T0)
        const cStart = this.addVertex(points[0], v3Scale(tangents[0], -1), color, matId, 0.5, 0);
        for (let s = 0; s < radialSegs; s++) {
          this.addTri(cStart, start + s + 1, start + s);
        }
        // End cap (normal +Tn-1)
        const lastRing = start + (n - 1) * stride;
        const cEnd = this.addVertex(points[n - 1], tangents[n - 1], color, matId, 0.5, accumLen);
        for (let s = 0; s < radialSegs; s++) {
          this.addTri(cEnd, lastRing + s, lastRing + s + 1);
        }
      }
    }

    // Oriented box
    addBox(cx, cy, cz, sx, sy, sz, color, matId) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const faces = [
        { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
        { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
        { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
        { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
        { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
        { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      ];
      for (const f of faces) {
        const base = this.pos.length / 3;
        for (let i = 0; i < 4; i++) {
          const v = f.v[i];
          this.addVertex([cx + v[0], cy + v[1], cz + v[2]], f.n, color, matId, i & 1, i >> 1);
        }
        this.addTri(base, base + 1, base + 2);
        this.addTri(base, base + 2, base + 3);
      }
    }
  }

  // =========================================================================
  // Scene Construction
  // =========================================================================
  const SNOW_COL = [0.95, 0.97, 1.0];
  const SCARF_RED = [0.80, 0.11, 0.14];
  const HAT_BLACK = [0.09, 0.095, 0.11];
  const STONE_COL = [0.11, 0.115, 0.13];
  const CARROT_COL = [0.95, 0.40, 0.08];
  const WOOD_COL = [0.30, 0.20, 0.13];
  const TRUNK_COL = [0.26, 0.17, 0.11];
  const PINE_COL = [0.09, 0.24, 0.15];
  const IRON_COL = [0.14, 0.14, 0.16];
  const GOLD_COL = [0.86, 0.68, 0.26];

  function buildGround(mb) {
    mb.setTransform(m4Identity());
    const rings = 42;
    const sectors = 64;
    const maxR = 19.0;
    const start = mb.pos.length / 3;
    const eps = 0.06;

    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const rad = maxR * Math.pow(t, 1.35);
      for (let s = 0; s <= sectors; s++) {
        const th = (s / sectors) * Math.PI * 2;
        const x = rad * Math.cos(th);
        const z = rad * Math.sin(th);
        const y = groundHeight(x, z);
        const hx = (groundHeight(x + eps, z) - groundHeight(x - eps, z)) / (2 * eps);
        const hz = (groundHeight(x, z + eps) - groundHeight(x, z - eps)) / (2 * eps);
        const n = v3Norm([-hx, 1, -hz]);
        mb.addVertex([x, y, z], n, SNOW_COL, MAT.SNOW, x * 0.2, z * 0.2);
      }
    }

    const stride = sectors + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sectors; s++) {
        const i00 = start + r * stride + s;
        const i10 = i00 + stride;
        const i01 = i00 + 1;
        const i11 = i10 + 1;
        // Outward (+Y) winding for polar XZ grid
        mb.addTri(i00, i01, i11);
        mb.addTri(i00, i11, i10);
      }
    }
  }

  function buildSnowman(mb) {
    mb.setTransform(m4Identity());

    // Organic hand-rolled snow perturbation
    const snowLump = (scale) => (nx, ny, nz) =>
      scale * (
        0.55 * Math.sin(nx * 4.3 + ny * 3.1) * Math.cos(nz * 4.7) +
        0.30 * Math.sin(nx * 8.1 - nz * 6.9 + ny * 5.2) +
        0.15 * Math.cos(ny * 10.5 + nx * 7.3)
      );

    // 1. Three snowballs
    mb.addSphere(0, 0.74, 0, 0.94, 0.82, 0.94, 30, 44, SNOW_COL, MAT.SNOW, snowLump(0.022));
    mb.addSphere(0, 1.82, 0, 0.67, 0.59, 0.67, 28, 40, SNOW_COL, MAT.SNOW, snowLump(0.017));
    mb.addSphere(0, 2.66, 0, 0.46, 0.43, 0.46, 26, 36, SNOW_COL, MAT.SNOW, snowLump(0.011));

    // Soft snow collar around base where snowman meets the ground
    const baseSnowProfile = [
      [1.14, -0.02],
      [1.06, 0.06],
      [0.92, 0.14],
      [0.80, 0.16],
    ];
    mb.addLathe(baseSnowProfile, 36, SNOW_COL, MAT.SNOW, (r, y, th) => [
      r + 0.04 * Math.sin(th * 5 + 0.7),
      y + 0.02 * Math.cos(th * 3),
    ]);

    // 2. Red Scarf (collar + knot + two draped tails + fringes)
    const collarPts = [];
    const collarSteps = 44;
    for (let i = 0; i < collarSteps; i++) {
      const a = (i / collarSteps) * Math.PI * 2;
      const rad = 0.47 + 0.018 * Math.sin(a * 3.0);
      const y = 2.26 + 0.022 * Math.cos(a * 2.0 - 0.5);
      collarPts.push([rad * Math.cos(a), y, rad * Math.sin(a)]);
    }
    mb.addTube(collarPts, 0.105, 0.095, 16, SCARF_RED, MAT.SCARF, true, false);

    // Scarf knot on front-right of neck
    mb.addSphere(0.24, 2.22, 0.44, 0.135, 0.115, 0.12, 16, 20, SCARF_RED, MAT.SCARF, snowLump(0.008));

    // Longer draped scarf tail (curves along right chest, keeping buttons visible)
    const tail1Pts = [
      [0.24, 2.21, 0.47],
      [0.34, 2.06, 0.58],
      [0.43, 1.88, 0.63],
      [0.48, 1.66, 0.63],
      [0.47, 1.44, 0.61],
      [0.44, 1.24, 0.62],
    ];
    const tail1Rx = [0.09, 0.11, 0.12, 0.125, 0.13, 0.132];
    const tail1Ry = [0.042, 0.036, 0.034, 0.034, 0.034, 0.032];
    mb.addTube(tail1Pts, tail1Rx, tail1Ry, 14, SCARF_RED, MAT.SCARF, false, true);

    // Shorter draped scarf tail
    const tail2Pts = [
      [0.18, 2.18, 0.49],
      [0.22, 2.02, 0.61],
      [0.24, 1.82, 0.69],
      [0.23, 1.62, 0.71],
    ];
    const tail2Rx = [0.08, 0.095, 0.105, 0.11];
    const tail2Ry = [0.038, 0.032, 0.030, 0.028];
    mb.addTube(tail2Pts, tail2Rx, tail2Ry, 14, SCARF_RED, MAT.SCARF, false, true);

    // Fringe tassels at the end of both scarf tails
    const addFringes = (endPt, spreadDir, count) => {
      for (let i = 0; i < count; i++) {
        const t = (i / (count - 1) - 0.5) * 2;
        const p0 = [
          endPt[0] + spreadDir[0] * t * 0.10,
          endPt[1] - 0.01,
          endPt[2] + spreadDir[2] * t * 0.10,
        ];
        const p1 = [p0[0] + t * 0.015, p0[1] - 0.11, p0[2] + 0.015];
        mb.addTube([p0, p1], 0.011, 0.011, 6, [0.88, 0.22, 0.20], MAT.SCARF, false, true);
      }
    };
    addFringes([0.44, 1.23, 0.62], [0.82, 0, -0.57], 6);
    addFringes([0.23, 1.61, 0.71], [0.95, 0, -0.30], 5);

    // 3. Stone Eyes & Smiling Mouth
    const pebbleDeform = (seed) => (nx, ny, nz) =>
      0.008 * Math.sin(nx * 5.2 + seed) * Math.cos(ny * 4.7 - seed) +
      0.005 * Math.cos(nz * 6.1 + seed * 1.7);

    // Eyes
    mb.addSphere(-0.165, 2.77, 0.415, 0.054, 0.058, 0.044, 14, 18, STONE_COL, MAT.STONE, pebbleDeform(1.2));
    mb.addSphere(0.165, 2.77, 0.415, 0.056, 0.055, 0.044, 14, 18, STONE_COL, MAT.STONE, pebbleDeform(3.7));

    // Smiling mouth (7 cheerful pebbles in an arc)
    const mouthCount = 7;
    for (let i = 0; i < mouthCount; i++) {
      const t = (i / (mouthCount - 1)) * 2 - 1; // -1..1
      const ang = t * 0.56;
      const y = 2.485 + 0.078 * t * t;
      const dy = (y - 2.66) / 0.43;
      const ringR = 0.46 * Math.sqrt(Math.max(0.05, 1 - dy * dy)) - 0.005;
      const x = Math.sin(ang) * ringR;
      const z = Math.cos(ang) * ringR;
      const r = 0.031 - 0.004 * Math.abs(t);
      mb.addSphere(x, y, z, r, r * 0.92, r * 0.85, 10, 14, STONE_COL, MAT.STONE, pebbleDeform(i * 2.1 + 5.0));
    }

    // 4. Carrot Nose (tapered, ridged, slightly upturned/organic)
    const carrotXform = m4Mul(
      m4Translate(0.0, 2.66, 0.44),
      m4Mul(m4RotateY(0.04), m4RotateX(Math.PI * 0.5 + 0.06))
    );
    mb.setTransform(carrotXform);
    const carrotProfile = [];
    const cSteps = 18;
    const cLen = 0.43;
    for (let i = 0; i <= cSteps; i++) {
      const t = i / cSteps;
      let r = lerp(0.072, 0.010, Math.pow(t, 0.85));
      if (i === cSteps) r = 0.002;
      // Subtle carrot rings
      r += 0.0032 * Math.sin(t * Math.PI * 11.0) * (1 - t);
      carrotProfile.push([r, t * cLen]);
    }
    mb.addLathe(carrotProfile, 22, CARROT_COL, MAT.CARROT, (r, y, th, v) => [
      r * (1 + 0.04 * Math.sin(th * 3 + v * 4)),
      y,
    ]);
    mb.setTransform(m4Identity());

    // 5. Coal Buttons on the middle (and top of lower) tier
    const buttonYs = [2.04, 1.82, 1.59];
    buttonYs.forEach((by, idx) => {
      const dy = (by - 1.82) / 0.59;
      const bz = 0.67 * Math.sqrt(Math.max(0.05, 1 - dy * dy));
      mb.addSphere(
        (idx - 1) * 0.008,
        by,
        bz - 0.01,
        0.058,
        0.056,
        0.042,
        14,
        18,
        STONE_COL,
        MAT.STONE,
        pebbleDeform(idx * 3.3 + 9.1)
      );
    });

    // 6. Black Top Hat (tilted slightly with red ribbon, gold buckle & snow dusting)
    const hatXform = m4Mul(
      m4Translate(0.01, 3.01, -0.02),
      m4Mul(m4RotateZ(-0.13), m4RotateX(-0.07))
    );
    mb.setTransform(hatXform);

    // Hat brim + bell-crowned stovepipe body
    const hatProfile = [
      [0.32, 0.00],
      [0.54, 0.00],
      [0.64, 0.03],
      [0.65, 0.055],
      [0.62, 0.07],
      [0.42, 0.055],
      [0.375, 0.065],
      [0.382, 0.24],
      [0.405, 0.48],
      [0.435, 0.69],
      [0.425, 0.725],
      [0.36, 0.74],
      [0.001, 0.745],
    ];
    mb.addLathe(hatProfile, 40, HAT_BLACK, MAT.FELT);

    // Red satin ribbon band around base of crown
    const bandProfile = [
      [0.384, 0.06],
      [0.391, 0.07],
      [0.394, 0.165],
      [0.387, 0.175],
    ];
    mb.addLathe(bandProfile, 40, [0.76, 0.10, 0.13], MAT.SCARF);

    // Small gold buckle on the front-right of the hat band
    mb.addBox(0.11, 0.118, 0.385, 0.10, 0.115, 0.024, GOLD_COL, MAT.METAL);
    mb.addBox(0.11, 0.118, 0.394, 0.052, 0.062, 0.016, [0.76, 0.10, 0.13], MAT.SCARF);

    // Light snow dusting on top of the hat
    const hatSnowProfile = [
      [0.415, 0.728],
      [0.39, 0.765],
      [0.26, 0.79],
      [0.001, 0.795],
    ];
    mb.addLathe(hatSnowProfile, 32, SNOW_COL, MAT.SNOW, (r, y, th, v) => [
      r + 0.012 * Math.sin(th * 4 + 1.0) * (1 - v),
      y + 0.010 * Math.cos(th * 3) * (1 - v),
    ]);
    mb.setTransform(m4Identity());

    // 7. Twig Arms with Branching Fingers
    // Left arm
    const leftArm = [
      [-0.56, 1.92, 0.02],
      [-0.82, 2.02, 0.07],
      [-1.10, 2.13, 0.15],
      [-1.36, 2.28, 0.22],
      [-1.54, 2.38, 0.26],
    ];
    mb.addTube(leftArm, [0.048, 0.040, 0.033, 0.025, 0.016], [0.048, 0.040, 0.033, 0.025, 0.016], 10, WOOD_COL, MAT.WOOD);
    // Left twigs/fingers
    mb.addTube([[-1.24, 2.21, 0.19], [-1.36, 2.42, 0.24], [-1.42, 2.54, 0.27]], [0.022, 0.015, 0.008], [0.022, 0.015, 0.008], 8, WOOD_COL, MAT.WOOD);
    mb.addTube([[-1.38, 2.29, 0.22], [-1.58, 2.26, 0.34]], [0.019, 0.009], [0.019, 0.009], 8, WOOD_COL, MAT.WOOD);
    mb.addTube([[-1.44, 2.32, 0.24], [-1.62, 2.47, 0.18]], [0.016, 0.008], [0.016, 0.008], 8, WOOD_COL, MAT.WOOD);

    // Right arm (gently gesturing outward & toward the lantern)
    const rightArm = [
      [0.56, 1.91, 0.03],
      [0.83, 1.98, 0.11],
      [1.11, 2.06, 0.21],
      [1.36, 2.15, 0.30],
      [1.52, 2.20, 0.36],
    ];
    mb.addTube(rightArm, [0.048, 0.040, 0.032, 0.024, 0.016], [0.048, 0.040, 0.032, 0.024, 0.016], 10, WOOD_COL, MAT.WOOD);
    // Right twigs/fingers
    mb.addTube([[1.22, 2.10, 0.25], [1.34, 2.30, 0.30], [1.39, 2.42, 0.33]], [0.021, 0.014, 0.008], [0.021, 0.014, 0.008], 8, WOOD_COL, MAT.WOOD);
    mb.addTube([[1.37, 2.15, 0.30], [1.56, 2.07, 0.43]], [0.018, 0.009], [0.018, 0.009], 8, WOOD_COL, MAT.WOOD);
    mb.addTube([[1.42, 2.17, 0.32], [1.60, 2.29, 0.28]], [0.015, 0.008], [0.015, 0.008], 8, WOOD_COL, MAT.WOOD);
  }

  function buildFirTree(mb, tx, tz) {
    const ty = groundHeight(tx, tz) - 0.06;
    mb.setTransform(m4Translate(tx, ty, tz));

    // Sturdy trunk
    const trunkProfile = [
      [0.24, 0.0],
      [0.20, 0.35],
      [0.16, 0.95],
      [0.10, 1.80],
    ];
    mb.addLathe(trunkProfile, 18, TRUNK_COL, MAT.WOOD, (r, y, th) => [
      r + 0.012 * Math.sin(th * 5 + y * 3),
      y,
    ]);

    // 5 scalloped conical bough tiers + sculpted snow mantles
    const tiers = [
      { y0: 0.52, h: 1.28, r0: 1.32, r1: 0.30, lobes: 9, phase: 0.2 },
      { y0: 1.24, h: 1.18, r0: 1.12, r1: 0.25, lobes: 8, phase: 1.1 },
      { y0: 1.92, h: 1.08, r0: 0.90, r1: 0.20, lobes: 8, phase: 2.0 },
      { y0: 2.55, h: 0.96, r0: 0.67, r1: 0.14, lobes: 7, phase: 0.7 },
      { y0: 3.12, h: 1.02, r0: 0.44, r1: 0.015, lobes: 6, phase: 1.8 },
    ];

    for (const tier of tiers) {
      const rings = 9;
      const segs = 36;
      const profile = [];
      // Underside lip (closes bottom so it looks solid from low angles)
      profile.push([tier.r0 * 0.22, tier.y0 + 0.10]);
      profile.push([tier.r0 * 0.85, tier.y0 + 0.02]);
      for (let i = 0; i <= rings; i++) {
        const t = i / rings;
        const r = lerp(tier.r0, tier.r1, Math.pow(t, 0.92));
        const y = tier.y0 + t * tier.h;
        profile.push([r, y]);
      }

      const pineTint = [
        PINE_COL[0] + (tier.y0 * 0.008),
        PINE_COL[1] + (tier.y0 * 0.014),
        PINE_COL[2] + (tier.y0 * 0.010),
      ];

      mb.addLathe(profile, segs, pineTint, MAT.PINE, (r, y, th) => {
        const t = clamp((y - tier.y0) / tier.h, 0, 1);
        const edgeWeight = Math.pow(1 - t, 1.25);
        const scallop = 0.5 + 0.5 * Math.sin(th * tier.lobes + tier.phase);
        const rOut = r * (1 + 0.14 * edgeWeight * (scallop - 0.35));
        const yDroop = y - 0.11 * edgeWeight * scallop;
        return [rOut, yDroop];
      });

      // Snow cap draped over the upper & mid-outer boughs of each tier
      const snowProfile = [];
      const sRings = 7;
      for (let i = 0; i <= sRings; i++) {
        const t = lerp(0.14, 0.98, i / sRings);
        const r = lerp(tier.r0, tier.r1, Math.pow(t, 0.92)) + 0.042 * (1 - t * 0.5);
        const y = tier.y0 + t * tier.h + 0.055;
        snowProfile.push([r, y]);
      }
      // Lip tucking back into the bough at bottom of snow drape
      snowProfile.unshift([tier.r0 * 0.84, tier.y0 + 0.14 * tier.h - 0.02]);

      mb.addLathe(snowProfile, segs, SNOW_COL, MAT.SNOW, (r, y, th, v) => {
        const t = clamp((y - tier.y0) / tier.h, 0, 1);
        const edgeWeight = Math.pow(1 - t, 1.2);
        const scallop = 0.5 + 0.5 * Math.sin(th * tier.lobes + tier.phase);
        const wavy = 0.03 * Math.sin(th * tier.lobes * 2 + 0.8) * (1 - v);
        const rOut = r * (1 + 0.14 * edgeWeight * (scallop - 0.32));
        const yOut = y - 0.11 * edgeWeight * scallop + wavy;
        return [rOut, yOut];
      });
    }

    // Soft snow puff at the treetop
    mb.addSphere(0, 4.14, 0, 0.095, 0.085, 0.095, 12, 16, SNOW_COL, MAT.SNOW);
    mb.setTransform(m4Identity());
  }

  function buildLantern(mb, lx, lz) {
    const ly = groundHeight(lx, lz) - 0.02;
    const lanternBaseXform = m4Mul(m4Translate(lx, ly, lz), m4RotateY(-0.42));
    mb.setTransform(lanternBaseXform);

    // Stepped dark wrought-iron base
    const baseProfile = [
      [0.21, 0.00],
      [0.22, 0.035],
      [0.19, 0.055],
      [0.19, 0.085],
      [0.15, 0.095],
      [0.001, 0.095],
    ];
    mb.addLathe(baseProfile, 8, IRON_COL, MAT.METAL);

    // Glowing warm glass chamber (emissive core)
    const glassProfile = [
      [0.125, 0.095],
      [0.142, 0.24],
      [0.148, 0.43],
      [0.128, 0.47],
    ];
    mb.addLathe(glassProfile, 16, [1.0, 0.78, 0.38], MAT.EMISSIVE);

    // 4 iron corner pillars around the glass
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const r0 = 0.168;
      const r1 = 0.178;
      mb.addTube(
        [
          [Math.cos(a) * r0, 0.08, Math.sin(a) * r0],
          [Math.cos(a) * r1, 0.48, Math.sin(a) * r1],
        ],
        0.014,
        0.014,
        8,
        IRON_COL,
        MAT.METAL
      );
    }

    // Upper iron collar ring
    const collarProfile = [
      [0.15, 0.46],
      [0.20, 0.465],
      [0.21, 0.495],
      [0.18, 0.505],
    ];
    mb.addLathe(collarProfile, 8, IRON_COL, MAT.METAL);

    // Stepped lantern roof + chimney vent
    const roofProfile = [
      [0.245, 0.495],
      [0.255, 0.515],
      [0.17, 0.59],
      [0.11, 0.635],
      [0.075, 0.645],
      [0.075, 0.69],
      [0.095, 0.705],
      [0.085, 0.72],
      [0.001, 0.725],
    ];
    mb.addLathe(roofProfile, 8, IRON_COL, MAT.METAL);

    // Small snow dusting on the lantern's roof
    const roofSnow = [
      [0.23, 0.535],
      [0.175, 0.605],
      [0.105, 0.65],
      [0.082, 0.655],
    ];
    mb.addLathe(roofSnow, 16, SNOW_COL, MAT.SNOW, (r, y, th) => [
      r + 0.012 * Math.sin(th * 4),
      y + 0.008 * Math.cos(th * 3),
    ]);

    // Curved wire handle arching over the lantern
    const handlePts = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      handlePts.push([Math.cos(a) * 0.21, 0.53 + Math.sin(a) * 0.28, 0]);
    }
    mb.addTube(handlePts, 0.010, 0.010, 8, IRON_COL, MAT.METAL);

    mb.setTransform(m4Identity());
    return [lx, ly + 0.29, lz];
  }

  const builder = new MeshBuilder();
  buildGround(builder);
  buildSnowman(builder);
  buildFirTree(builder, TREE_X, TREE_Z);
  const lanternLightPos = buildLantern(builder, LANTERN_X, LANTERN_Z);

  // =========================================================================
  // Shaders (GLSL ES 3.00)
  // =========================================================================
  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
    }
    return sh;
  }

  function createProgram(vsSrc, fsSrc) {
    const prog = gl.createProgram();
    const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Program link error');
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  // 1. Sky Dome Pass
  const skyVS = `#version 300 es
  out vec2 vNdc;
  void main() {
    vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
    vNdc = p;
    gl_Position = vec4(p, 0.9999, 1.0);
  }`;

  const skyFS = `#version 300 es
  precision highp float;
  in vec2 vNdc;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamForward;
  uniform float uTanHalfFov;
  uniform float uAspect;
  uniform vec3 uMoonDir;
  uniform float uTime;
  out vec4 fragColor;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec3 dir = normalize(
      uCamForward +
      uCamRight * (vNdc.x * uAspect * uTanHalfFov) +
      uCamUp * (vNdc.y * uTanHalfFov)
    );

    float h = clamp(dir.y, 0.0, 1.0);
    vec3 horizonCol = vec3(0.22, 0.31, 0.48);
    vec3 midSkyCol  = vec3(0.08, 0.14, 0.28);
    vec3 zenithCol  = vec3(0.025, 0.045, 0.11);

    vec3 col = mix(horizonCol, midSkyCol, smoothstep(0.0, 0.34, h));
    col = mix(col, zenithCol, smoothstep(0.25, 0.85, h));

    // Subtle twilight glow near horizon
    float hGlow = exp(-abs(dir.y) * 9.0);
    col += vec3(0.10, 0.09, 0.14) * hGlow;

    // Moon disc & atmospheric halo
    float mDot = max(dot(dir, uMoonDir), 0.0);
    col += vec3(0.45, 0.56, 0.78) * pow(mDot, 10.0) * 0.35;
    col += vec3(0.85, 0.90, 1.00) * smoothstep(0.9965, 0.9985, mDot) * 1.4;

    // Crisp winter stars above horizon
    if (dir.y > 0.04) {
      vec2 sp = dir.xz / (dir.y + 0.35) * 90.0;
      vec2 id = floor(sp);
      vec2 gv = fract(sp) - 0.5;
      float rnd = hash21(id);
      if (rnd > 0.965) {
        float d = length(gv);
        float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + fract(rnd * 37.0) * 3.0) + rnd * 80.0);
        float star = smoothstep(0.18, 0.02, d) * smoothstep(0.04, 0.28, dir.y) * twinkle;
        col += vec3(0.82, 0.89, 1.0) * star * 0.85;
      }
    }

    // Tone map + gamma to match main scene
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
    fragColor = vec4(col, 1.0);
  }`;

  // 2. Shadow Depth Pass
  const shadowVS = `#version 300 es
  layout(location = 0) in vec3 aPos;
  uniform mat4 uLightVP;
  void main() {
    gl_Position = uLightVP * vec4(aPos, 1.0);
  }`;

  const shadowFS = `#version 300 es
  precision highp float;
  void main() {}`;

  // 3. Main Scene Pass
  const mainVS = `#version 300 es
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec3 aNorm;
  layout(location = 2) in vec3 aCol;
  layout(location = 3) in float aMat;
  layout(location = 4) in vec2 aUv;

  uniform mat4 uVP;
  uniform mat4 uLightVP;

  out vec3 vWorldPos;
  out vec3 vNorm;
  out vec3 vCol;
  out float vMat;
  out vec2 vUv;
  out vec4 vLightPos;

  void main() {
    vWorldPos = aPos;
    vNorm = aNorm;
    vCol = aCol;
    vMat = aMat;
    vUv = aUv;
    vLightPos = uLightVP * vec4(aPos, 1.0);
    gl_Position = uVP * vec4(aPos, 1.0);
  }`;

  const mainFS = `#version 300 es
  precision highp float;

  in vec3 vWorldPos;
  in vec3 vNorm;
  in vec3 vCol;
  in float vMat;
  in vec2 vUv;
  in vec4 vLightPos;

  uniform vec3 uCamPos;
  uniform vec3 uMoonDir;
  uniform vec3 uLanternPos;
  uniform float uLanternFlicker;
  uniform float uTime;
  uniform sampler2D uShadowMap;

  out vec4 fragColor;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i + vec3(0, 0, 0));
    float n100 = hash31(i + vec3(1, 0, 0));
    float n010 = hash31(i + vec3(0, 1, 0));
    float n110 = hash31(i + vec3(1, 1, 0));
    float n001 = hash31(i + vec3(0, 0, 1));
    float n101 = hash31(i + vec3(1, 0, 1));
    float n011 = hash31(i + vec3(0, 1, 1));
    float n111 = hash31(i + vec3(1, 1, 1));
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
  }

  float sampleShadow(vec4 lightPos, float ndl) {
    vec3 proj = lightPos.xyz / lightPos.w * 0.5 + 0.5;
    if (proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z > 1.0) {
      return 1.0;
    }
    float bias = max(0.0018 * (1.0 - ndl), 0.0007);
    vec2 texel = 1.0 / vec2(textureSize(uShadowMap, 0));
    float sum = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        float d = texture(uShadowMap, proj.xy + vec2(x, y) * texel * 1.35).r;
        sum += (proj.z - bias <= d) ? 1.0 : 0.0;
      }
    }
    return sum / 9.0;
  }

  void main() {
    int mat = int(floor(vMat + 0.5));
    vec3 N = normalize(vNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 albedo = vCol;

    // Emissive lantern glass core
    if (mat == 8) {
      float coreY = smoothstep(0.0, 0.45, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
      float fres = pow(1.0 - max(dot(N, V), 0.0), 1.6);
      vec3 innerCol = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.94, 0.68), coreY * 0.85 + 0.15);
      vec3 col = innerCol * (2.6 + 0.5 * uLanternFlicker) * (1.0 - 0.35 * fres);
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
      fragColor = vec4(col, 1.0);
      return;
    }

    float rough = 0.65;
    float specStr = 0.18;
    float wrap = 0.0;
    float sparkle = 0.0;

    // Procedural surface micro-detail per material
    if (mat == 0) {
      // Snow: subtle granular bump + crisp sparkling glints
      float n1 = noise3(vWorldPos * 9.5);
      float n2 = noise3(vWorldPos * 24.0);
      vec3 bump = vec3(
        noise3(vWorldPos * 14.0 + vec3(0.3, 0.0, 0.0)) - n1,
        noise3(vWorldPos * 14.0 + vec3(0.0, 0.3, 0.0)) - n1,
        noise3(vWorldPos * 14.0 + vec3(0.0, 0.0, 0.3)) - n1
      );
      N = normalize(N + bump * 0.16);
      albedo *= mix(0.95, 1.03, n2);
      rough = 0.72;
      specStr = 0.16;
      wrap = 0.32;

      // View-dependent snow crystal sparkles
      vec3 cell = floor(vWorldPos * 42.0);
      float rnd = hash31(cell);
      if (rnd > 0.94) {
        vec3 randDir = normalize(vec3(
          hash31(cell + 1.1) - 0.5,
          hash31(cell + 2.3) * 0.7 + 0.2,
          hash31(cell + 3.7) - 0.5
        ));
        vec3 Hspark = normalize(uMoonDir + V);
        sparkle = pow(max(dot(randDir, Hspark), 0.0), 48.0) * 1.8;
      }
    } else if (mat == 1) {
      // Black felt top hat
      float grain = noise3(vWorldPos * 48.0);
      albedo *= 0.88 + 0.24 * grain;
      rough = 0.88;
      specStr = 0.08;
      wrap = 0.15;
    } else if (mat == 2) {
      // Red knitted scarf with woven ribbing & subtle cream/dark stripes
      float ribU = sin(vUv.x * 62.83) * 0.5 + 0.5;
      float ribV = sin(vUv.y * 55.0) * 0.5 + 0.5;
      float weave = mix(ribU, ribV, 0.5);
      float stripe = smoothstep(0.76, 0.86, abs(sin(vUv.y * 12.0)));
      albedo = mix(albedo * (0.84 + 0.24 * weave), vec3(0.55, 0.06, 0.09), stripe * 0.55);
      rough = 0.85;
      specStr = 0.08;
      wrap = 0.22;
    } else if (mat == 3) {
      // Stone / coal
      float n = noise3(vWorldPos * 35.0);
      albedo *= 0.75 + 0.45 * n;
      rough = 0.34;
      specStr = 0.45;
    } else if (mat == 4) {
      // Carrot with subtle ring striations
      float rings = sin(vUv.y * 42.0) * 0.5 + 0.5;
      albedo *= 0.88 + 0.18 * rings;
      rough = 0.52;
      specStr = 0.22;
      wrap = 0.18;
    } else if (mat == 5) {
      // Wood bark
      float bark = noise3(vec3(vWorldPos.x * 16.0, vWorldPos.y * 6.0, vWorldPos.z * 16.0));
      albedo *= 0.75 + 0.45 * bark;
      rough = 0.86;
      specStr = 0.07;
    } else if (mat == 6) {
      // Fir pine needles
      float needles = noise3(vWorldPos * 28.0);
      albedo *= 0.72 + 0.52 * needles;
      rough = 0.78;
      specStr = 0.10;
      wrap = 0.16;
    } else if (mat == 7) {
      // Wrought iron & antique gold buckle
      float n = noise3(vWorldPos * 30.0);
      albedo *= 0.90 + 0.20 * n;
      rough = 0.32;
      specStr = 0.65;
    }

    // Key light: crisp cool winter moonlight
    vec3 L = uMoonDir;
    float ndlRaw = dot(N, L);
    float ndl = max((ndlRaw + wrap) / (1.0 + wrap), 0.0);
    float shadow = sampleShadow(vLightPos, max(ndlRaw, 0.0));
    vec3 moonColor = vec3(0.86, 0.92, 1.05) * 1.18;

    vec3 H = normalize(L + V);
    float shininess = mix(96.0, 8.0, rough);
    float spec = pow(max(dot(N, H), 0.0), shininess) * specStr * shadow * step(0.0, ndlRaw);

    vec3 direct = albedo * moonColor * ndl * shadow + moonColor * spec;
    if (mat == 0) {
      direct += vec3(0.95, 0.98, 1.0) * sparkle * shadow;
    }

    // Point light: warm flickering lantern
    vec3 toLantern = uLanternPos - vWorldPos;
    float lDist = length(toLantern);
    vec3 L2 = toLantern / max(lDist, 0.001);
    float atten = 1.0 / (1.0 + 0.28 * lDist + 0.22 * lDist * lDist);
    float ndl2 = max((dot(N, L2) + wrap * 0.8) / (1.0 + wrap * 0.8), 0.0);
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(dot(N, H2), 0.0), shininess) * specStr * 1.3;
    vec3 lanternColor = vec3(1.0, 0.57, 0.20) * (3.1 * uLanternFlicker);
    vec3 warmLight = (albedo * ndl2 + spec2) * lanternColor * atten;

    // Hemisphere ambient (cool twilight sky + soft icy snow bounce)
    float upFactor = N.y * 0.5 + 0.5;
    vec3 skyAmb = vec3(0.20, 0.30, 0.48);
    vec3 groundAmb = vec3(0.14, 0.19, 0.28);
    vec3 ambient = albedo * mix(groundAmb, skyAmb, upFactor) * 0.95;

    // Soft cloth/felt rim light for silhouette readability
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    if (mat == 1 || mat == 2) {
      ambient += vec3(0.24, 0.32, 0.46) * fresnel * 0.35;
    } else if (mat == 0) {
      ambient += vec3(0.28, 0.38, 0.55) * fresnel * 0.22;
    }

    vec3 col = ambient + direct + warmLight;

    // Subtle distance fog blending snowfield smoothly into twilight horizon
    float camDist = length(uCamPos - vWorldPos);
    float fog = 1.0 - exp(-pow(camDist * 0.052, 2.0));
    vec3 fogColor = vec3(0.17, 0.24, 0.38);
    col = mix(col, fogColor, clamp(fog, 0.0, 1.0));

    // ACES filmic tone mapping + gamma correction
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
    fragColor = vec4(col, 1.0);
  }`;

  // 4. Lantern Soft Atmospheric Halo Billboard
  const glowVS = `#version 300 es
  layout(location = 0) in vec2 aCorner;
  uniform mat4 uVP;
  uniform vec3 uCenter;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform float uSize;
  out vec2 vUv;
  void main() {
    vUv = aCorner;
    vec3 worldPos = uCenter + (uCamRight * aCorner.x + uCamUp * aCorner.y) * uSize;
    gl_Position = uVP * vec4(worldPos, 1.0);
  }`;

  const glowFS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform float uFlicker;
  out vec4 fragColor;
  void main() {
    float d = length(vUv);
    float halo = exp(-d * d * 4.8) * 0.52 + exp(-d * d * 18.0) * 0.45;
    halo *= smoothstep(1.0, 0.35, d);
    vec3 col = mix(vec3(1.0, 0.45, 0.10), vec3(1.0, 0.85, 0.50), exp(-d * d * 10.0));
    fragColor = vec4(col * halo * uFlicker, 1.0);
  }`;

  // 5. Falling Snowflakes (3D Point Sprites)
  const snowVS = `#version 300 es
  layout(location = 0) in vec3 aSeedPos;
  layout(location = 1) in vec3 aParams; // speed, size, phase
  uniform mat4 uView;
  uniform mat4 uProj;
  uniform float uTime;
  uniform float uViewportH;
  out vec3 vWorldPos;
  void main() {
    float y = mod(aSeedPos.y - uTime * aParams.x, 7.2);
    float x = aSeedPos.x + sin(uTime * 0.75 + aParams.z) * 0.28;
    float z = aSeedPos.z + cos(uTime * 0.60 + aParams.z * 1.3) * 0.28;
    vWorldPos = vec3(x, y, z);
    vec4 viewPos = uView * vec4(vWorldPos, 1.0);
    gl_Position = uProj * viewPos;
    gl_PointSize = clamp(aParams.y * uViewportH / max(-viewPos.z, 0.5), 1.5, 11.0);
  }`;

  const snowFS = `#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  uniform vec3 uLanternPos;
  out vec4 fragColor;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) discard;
    float alpha = (1.0 - r2) * (1.0 - r2) * 0.75;
    float lDist = length(vWorldPos - uLanternPos);
    float warm = 1.0 / (1.0 + 0.6 * lDist * lDist);
    vec3 col = mix(vec3(0.84, 0.90, 1.0), vec3(1.0, 0.80, 0.52), clamp(warm * 1.5, 0.0, 0.85));
    fragColor = vec4(col, alpha);
  }`;

  const skyProg = createProgram(skyVS, skyFS);
  const shadowProg = createProgram(shadowVS, shadowFS);
  const mainProg = createProgram(mainVS, mainFS);
  const glowProg = createProgram(glowVS, glowFS);
  const snowProg = createProgram(snowVS, snowFS);

  // =========================================================================
  // GPU Buffers & VAOs
  // =========================================================================
  function createBuffer(target, data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(target, buf);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return buf;
  }

  // Main scene VAO
  const sceneVAO = gl.createVertexArray();
  gl.bindVertexArray(sceneVAO);

  createBuffer(gl.ARRAY_BUFFER, new Float32Array(builder.pos));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  createBuffer(gl.ARRAY_BUFFER, new Float32Array(builder.norm));
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  createBuffer(gl.ARRAY_BUFFER, new Float32Array(builder.col));
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

  createBuffer(gl.ARRAY_BUFFER, new Float32Array(builder.mat));
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);

  createBuffer(gl.ARRAY_BUFFER, new Float32Array(builder.uv));
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 0, 0);

  createBuffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(builder.idx));
  const sceneIndexCount = builder.idx.length;
  gl.bindVertexArray(null);

  // Sky VAO (empty, uses gl_VertexID)
  const skyVAO = gl.createVertexArray();

  // Lantern glow quad VAO
  const glowVAO = gl.createVertexArray();
  gl.bindVertexArray(glowVAO);
  createBuffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // Falling snowflakes VAO
  const SNOW_COUNT = 340;
  const snowSeeds = new Float32Array(SNOW_COUNT * 3);
  const snowParams = new Float32Array(SNOW_COUNT * 3);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowSeeds[i * 3 + 0] = (rand() - 0.5) * 14.0;
    snowSeeds[i * 3 + 1] = rand() * 7.2;
    snowSeeds[i * 3 + 2] = (rand() - 0.5) * 14.0;
    snowParams[i * 3 + 0] = 0.35 + rand() * 0.45;
    snowParams[i * 3 + 1] = 0.032 + rand() * 0.042;
    snowParams[i * 3 + 2] = rand() * Math.PI * 2;
  }
  const snowVAO = gl.createVertexArray();
  gl.bindVertexArray(snowVAO);
  createBuffer(gl.ARRAY_BUFFER, snowSeeds);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  createBuffer(gl.ARRAY_BUFFER, snowParams);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // =========================================================================
  // Shadow Map FBO (2048x2048 Depth Texture)
  // =========================================================================
  const SHADOW_SIZE = 2048;
  const shadowTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(
    gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24,
    SHADOW_SIZE, SHADOW_SIZE, 0,
    gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const shadowFBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Light matrices (directional winter moonlight from upper-front-left)
  const moonDir = v3Norm([-0.46, 0.76, 0.52]);
  const lightEye = v3Scale(moonDir, 13.0);
  const lightView = m4LookAt(lightEye, [-0.4, 1.4, -0.2], [0, 1, 0]);
  const lightProj = m4Ortho(-6.2, 6.2, -5.8, 5.8, 2.0, 26.0);
  const lightVP = m4Mul(lightProj, lightView);

  // Render static shadow map once
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);

  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(2.0, 4.0);
  gl.useProgram(shadowProg);
  gl.uniformMatrix4fv(gl.getUniformLocation(shadowProg, 'uLightVP'), false, lightVP);
  gl.bindVertexArray(sceneVAO);
  gl.drawElements(gl.TRIANGLES, sceneIndexCount, gl.UNSIGNED_INT, 0);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // =========================================================================
  // Orbit Camera & Pointer/Wheel Controls
  // =========================================================================
  const target = [-0.28, 1.76, -0.14];
  const cam = {
    yaw: 0.22,
    pitch: 0.16,
    dist: 8.35,
    targetYaw: 0.22,
    targetPitch: 0.16,
    targetDist: 8.35,
  };

  let dragging = false;
  let activePointerId = null;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (dragging) return;
    dragging = true;
    activePointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    cam.targetYaw -= dx * 0.0075;
    cam.targetPitch = clamp(cam.targetPitch + dy * 0.0065, 0.04, 1.38);
  });

  function endDrag(e) {
    if (e.pointerId === activePointerId) {
      dragging = false;
      activePointerId = null;
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(e.deltaY * 0.0011);
    cam.targetDist = clamp(cam.targetDist * factor, 3.6, 17.5);
  }, { passive: false });

  // =========================================================================
  // Resize Handling (Supports Portrait & High-DPI)
  // =========================================================================
  let viewW = 1;
  let viewH = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    viewW = w;
    viewH = h;
  }
  window.addEventListener('resize', resize);
  resize();

  // Cache uniform locations
  const uSky = {
    camRight: gl.getUniformLocation(skyProg, 'uCamRight'),
    camUp: gl.getUniformLocation(skyProg, 'uCamUp'),
    camForward: gl.getUniformLocation(skyProg, 'uCamForward'),
    tanHalfFov: gl.getUniformLocation(skyProg, 'uTanHalfFov'),
    aspect: gl.getUniformLocation(skyProg, 'uAspect'),
    moonDir: gl.getUniformLocation(skyProg, 'uMoonDir'),
    time: gl.getUniformLocation(skyProg, 'uTime'),
  };

  const uMain = {
    vp: gl.getUniformLocation(mainProg, 'uVP'),
    lightVP: gl.getUniformLocation(mainProg, 'uLightVP'),
    camPos: gl.getUniformLocation(mainProg, 'uCamPos'),
    moonDir: gl.getUniformLocation(mainProg, 'uMoonDir'),
    lanternPos: gl.getUniformLocation(mainProg, 'uLanternPos'),
    lanternFlicker: gl.getUniformLocation(mainProg, 'uLanternFlicker'),
    time: gl.getUniformLocation(mainProg, 'uTime'),
    shadowMap: gl.getUniformLocation(mainProg, 'uShadowMap'),
  };

  const uGlow = {
    vp: gl.getUniformLocation(glowProg, 'uVP'),
    center: gl.getUniformLocation(glowProg, 'uCenter'),
    camRight: gl.getUniformLocation(glowProg, 'uCamRight'),
    camUp: gl.getUniformLocation(glowProg, 'uCamUp'),
    size: gl.getUniformLocation(glowProg, 'uSize'),
    flicker: gl.getUniformLocation(glowProg, 'uFlicker'),
  };

  const uSnow = {
    view: gl.getUniformLocation(snowProg, 'uView'),
    proj: gl.getUniformLocation(snowProg, 'uProj'),
    time: gl.getUniformLocation(snowProg, 'uTime'),
    viewportH: gl.getUniformLocation(snowProg, 'uViewportH'),
    lanternPos: gl.getUniformLocation(snowProg, 'uLanternPos'),
  };

  // =========================================================================
  // Render Loop
  // =========================================================================
  const BASE_FOV = (38 * Math.PI) / 180;
  let startTime = performance.now();

  function render(now) {
    resize();
    const t = (now - startTime) * 0.001;

    // Smooth camera damping
    cam.yaw += (cam.targetYaw - cam.yaw) * 0.16;
    cam.pitch += (cam.targetPitch - cam.pitch) * 0.16;
    cam.dist += (cam.targetDist - cam.dist) * 0.16;

    const cp = Math.cos(cam.pitch);
    const sp = Math.sin(cam.pitch);
    const camPos = [
      target[0] + cam.dist * cp * Math.sin(cam.yaw),
      target[1] + cam.dist * sp,
      target[2] + cam.dist * cp * Math.cos(cam.yaw),
    ];

    const aspect = viewW / viewH;
    // Widen vertical FOV on portrait screens so the full scene fits horizontally
    const fovy = aspect < 1.0
      ? 2.0 * Math.atan(Math.tan(BASE_FOV * 0.5) / aspect)
      : BASE_FOV;

    const view = m4LookAt(camPos, target, [0, 1, 0]);
    const proj = m4Perspective(fovy, aspect, 0.1, 80.0);
    const vp = m4Mul(proj, view);

    const camForward = v3Norm(v3Sub(target, camPos));
    const camRight = v3Norm(v3Cross(camForward, [0, 1, 0]));
    const camUp = v3Cross(camRight, camForward);

    const flicker = 1.0 + 0.055 * Math.sin(t * 7.4) + 0.03 * Math.sin(t * 14.3 + 1.1);

    gl.viewport(0, 0, viewW, viewH);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    // 1. Sky Pass
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(skyProg);
    gl.uniform3fv(uSky.camRight, camRight);
    gl.uniform3fv(uSky.camUp, camUp);
    gl.uniform3fv(uSky.camForward, camForward);
    gl.uniform1f(uSky.tanHalfFov, Math.tan(fovy * 0.5));
    gl.uniform1f(uSky.aspect, aspect);
    gl.uniform3fv(uSky.moonDir, moonDir);
    gl.uniform1f(uSky.time, t);
    gl.bindVertexArray(skyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2. Main 3D Scene Pass
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(mainProg);
    gl.uniformMatrix4fv(uMain.vp, false, vp);
    gl.uniformMatrix4fv(uMain.lightVP, false, lightVP);
    gl.uniform3fv(uMain.camPos, camPos);
    gl.uniform3fv(uMain.moonDir, moonDir);
    gl.uniform3fv(uMain.lanternPos, lanternLightPos);
    gl.uniform1f(uMain.lanternFlicker, flicker);
    gl.uniform1f(uMain.time, t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(uMain.shadowMap, 0);
    gl.bindVertexArray(sceneVAO);
    gl.drawElements(gl.TRIANGLES, sceneIndexCount, gl.UNSIGNED_INT, 0);

    // 3. Warm Lantern Halo (Additive Billboard)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(glowProg);
    gl.uniformMatrix4fv(uGlow.vp, false, vp);
    gl.uniform3fv(uGlow.center, lanternLightPos);
    gl.uniform3fv(uGlow.camRight, camRight);
    gl.uniform3fv(uGlow.camUp, camUp);
    gl.uniform1f(uGlow.size, 0.72);
    gl.uniform1f(uGlow.flicker, flicker);
    gl.bindVertexArray(glowVAO);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 4. Falling 3D Snowflakes
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(snowProg);
    gl.uniformMatrix4fv(uSnow.view, false, view);
    gl.uniformMatrix4fv(uSnow.proj, false, proj);
    gl.uniform1f(uSnow.time, t);
    gl.uniform1f(uSnow.viewportH, viewH);
    gl.uniform3fv(uSnow.lanternPos, lanternLightPos);
    gl.bindVertexArray(snowVAO);
    gl.drawArrays(gl.POINTS, 0, SNOW_COUNT);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
