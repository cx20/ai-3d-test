(() => {
  'use strict';

  const canvas = document.getElementById('gpu');
  if (!canvas) return;

  function showFallback(message) {
    canvas.style.display = 'none';
    const box = document.createElement('div');
    box.style.cssText = [
      'position:fixed',
      'inset:0',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:24px',
      'background:#201c19',
      'color:#f4ede6',
      'font-family:system-ui,-apple-system,sans-serif',
      'line-height:1.7',
      'text-align:center',
      'box-sizing:border-box',
    ].join(';');
    const inner = document.createElement('div');
    inner.style.maxWidth = '520px';
    const title = document.createElement('h1');
    title.textContent = 'WebGPU が利用できません';
    title.style.cssText = 'margin:0 0 12px;font-size:1.35rem;font-weight:600;';
    const desc = document.createElement('p');
    desc.textContent = message;
    desc.style.cssText = 'margin:0;font-size:0.95rem;color:#d8cfc7;';
    inner.appendChild(title);
    inner.appendChild(desc);
    box.appendChild(inner);
    document.body.appendChild(box);
  }

  // =========================================================================
  // Math Utilities (Right-Handed, WebGPU Depth [0, 1])
  // =========================================================================
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ],
  };

  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function mat4LookAt(eye, center, up) {
    const z = v3.norm(v3.sub(eye, center));
    const x = v3.norm(v3.cross(up, z));
    const y = v3.cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -v3.dot(x, eye), -v3.dot(y, eye), -v3.dot(z, eye), 1,
    ]);
  }

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy * 0.5);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, far * nf, -1,
      0, 0, near * far * nf, 0,
    ]);
  }

  function mat4Ortho(left, right, bottom, top, near, far) {
    const rl = 1 / (right - left);
    const tb = 1 / (top - bottom);
    const nf = 1 / (near - far);
    return new Float32Array([
      2 * rl, 0, 0, 0,
      0, 2 * tb, 0, 0,
      0, 0, nf, 0,
      -(right + left) * rl, -(top + bottom) * tb, near * nf, 1,
    ]);
  }

  function rotPoint(p, rx, ry, rz) {
    let [x, y, z] = p;
    if (rx) {
      const c = Math.cos(rx), s = Math.sin(rx);
      [y, z] = [y * c - z * s, y * s + z * c];
    }
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      [x, z] = [x * c + z * s, -x * s + z * c];
    }
    if (rz) {
      const c = Math.cos(rz), s = Math.sin(rz);
      [x, y] = [x * c - y * s, x * s + y * c];
    }
    return [x, y, z];
  }

  function evalCatmullRom(pts, t) {
    const n = pts.length - 1;
    const f = Math.max(0, Math.min(n - 1e-6, t * n));
    const i = Math.floor(f);
    const u = f - i;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[Math.min(n, i + 1)];
    const p3 = pts[Math.min(n, i + 2)];
    const u2 = u * u, u3 = u2 * u;
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      out[k] = 0.5 * (
        (2 * p1[k]) +
        (-p0[k] + p2[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3
      );
    }
    return out;
  }

  // =========================================================================
  // Geometry Builder (Vertex stride = 12 floats = 48 bytes)
  // Layout: pos(3), normal(3), uv(2), localPos(3), matId(1)
  // =========================================================================
  class MeshBuilder {
    constructor() {
      this.verts = [];
      this.indices = [];
    }

    addVertex(pos, nrm, uv, localPos, matId) {
      const idx = this.verts.length / 12;
      this.verts.push(
        pos[0], pos[1], pos[2],
        nrm[0], nrm[1], nrm[2],
        uv[0], uv[1],
        localPos[0], localPos[1], localPos[2],
        matId
      );
      return idx;
    }

    addTri(a, b, c) {
      const va = a * 12, vb = b * 12, vc = c * 12;
      const p0 = [this.verts[va], this.verts[va + 1], this.verts[va + 2]];
      const p1 = [this.verts[vb], this.verts[vb + 1], this.verts[vb + 2]];
      const p2 = [this.verts[vc], this.verts[vc + 1], this.verts[vc + 2]];
      const faceN = v3.cross(v3.sub(p1, p0), v3.sub(p2, p0));
      const avgN = [
        this.verts[va + 3] + this.verts[vb + 3] + this.verts[vc + 3],
        this.verts[va + 4] + this.verts[vb + 4] + this.verts[vc + 4],
        this.verts[va + 5] + this.verts[vb + 5] + this.verts[vc + 5],
      ];
      if (v3.dot(faceN, avgN) < 0) {
        this.indices.push(a, c, b);
      } else {
        this.indices.push(a, b, c);
      }
    }

    addQuad(a, b, c, d) {
      this.addTri(a, b, c);
      this.addTri(a, c, d);
    }

    // Parametric surface with automatic finite-difference normals
    addSurface(uSegs, vSegs, evalFn, wrapU = false, wrapV = false) {
      const grid = [];
      const eps = 1e-3;
      for (let iv = 0; iv <= vSegs; iv++) {
        const row = [];
        const v = iv / vSegs;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const info = evalFn(u, v);
          let nrm = info.nrm;
          if (!nrm) {
            const u1 = wrapU ? (u + eps) % 1 : Math.min(1, u + eps);
            const u0 = wrapU ? (u - eps + 1) % 1 : Math.max(0, u - eps);
            const v1 = wrapV ? (v + eps) % 1 : Math.min(1, v + eps);
            const v0 = wrapV ? (v - eps + 1) % 1 : Math.max(0, v - eps);
            const du = v3.sub(evalFn(u1, v).pos, evalFn(u0, v).pos);
            const dv = v3.sub(evalFn(u, v1).pos, evalFn(u, v0).pos);
            let n = v3.cross(du, dv);
            if (v3.len(n) < 1e-7) {
              n = info.fallbackNrm || [0, 1, 0];
            } else {
              n = v3.norm(n);
            }
            if (info.flipNrm) n = v3.scale(n, -1);
            nrm = n;
          }
          row.push(this.addVertex(info.pos, nrm, info.uv || [u, v], info.local || info.pos, info.mat));
        }
        grid.push(row);
      }
      for (let iv = 0; iv < vSegs; iv++) {
        for (let iu = 0; iu < uSegs; iu++) {
          const a = grid[iv][iu];
          const b = grid[iv][iu + 1];
          const c = grid[iv + 1][iu + 1];
          const d = grid[iv + 1][iu];
          this.addQuad(a, b, c, d);
        }
      }
    }

    addEllipsoid(center, radii, rot, matId, opts = {}) {
      const segU = opts.segU || 28;
      const segV = opts.segV || 20;
      const deform = opts.deform || null;
      const localMode = opts.localMode || 'world';
      const [rx, ry, rz] = rot || [0, 0, 0];
      const [sx, sy, sz] = radii;

      this.addSurface(segU, segV, (u, v) => {
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        const ct = Math.cos(theta), st = Math.sin(theta);
        const unit = [sp * st, cp, sp * ct];
        let p = [unit[0] * sx, unit[1] * sy, unit[2] * sz];
        if (deform) p = deform(p, unit, u, v);
        const rp = rotPoint(p, rx, ry, rz);
        const worldPos = v3.add(center, rp);
        const fallback = rotPoint(unit, rx, ry, rz);
        let local = worldPos;
        if (localMode === 'unit') local = unit;
        else if (localMode === 'local') local = p;
        return {
          pos: worldPos,
          uv: [u, v],
          local,
          mat: matId,
          fallbackNrm: v3.norm(fallback),
        };
      }, true, false);
    }

    addTube(curveFn, radiusFn, segLen, segRad, matId, opts = {}) {
      const capStart = opts.capStart !== false;
      const capEnd = opts.capEnd !== false;
      const localAsWorld = opts.localAsWorld !== false;
      const frames = [];
      let prevN = null;

      for (let i = 0; i <= segLen; i++) {
        const t = i / segLen;
        const p = curveFn(t);
        const pNext = curveFn(Math.min(1, t + 0.002));
        const pPrev = curveFn(Math.max(0, t - 0.002));
        const tangent = v3.norm(v3.sub(pNext, pPrev));
        let nrm;
        if (!prevN) {
          const ref = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          nrm = v3.norm(v3.cross(ref, tangent));
        } else {
          const proj = v3.sub(prevN, v3.scale(tangent, v3.dot(prevN, tangent)));
          nrm = v3.len(proj) > 1e-5 ? v3.norm(proj) : prevN;
        }
        const binrm = v3.norm(v3.cross(tangent, nrm));
        prevN = nrm;
        frames.push({ t, p, tangent, nrm, binrm, r: radiusFn(t) });
      }

      const rings = [];
      for (let i = 0; i <= segLen; i++) {
        const f = frames[i];
        const ring = [];
        for (let j = 0; j <= segRad; j++) {
          const u = j / segRad;
          const a = u * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const radial = v3.add(v3.scale(f.nrm, ca), v3.scale(f.binrm, sa));
          const pos = v3.add(f.p, v3.scale(radial, f.r));
          const local = localAsWorld ? pos : [ca, sa, f.t];
          ring.push(this.addVertex(pos, radial, [u, f.t], local, matId));
        }
        rings.push(ring);
      }

      for (let i = 0; i < segLen; i++) {
        for (let j = 0; j < segRad; j++) {
          this.addQuad(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]);
        }
      }

      const addCap = (f, dir) => {
        const capRings = 4;
        const capGrid = [];
        for (let k = 0; k <= capRings; k++) {
          const ang = (k / capRings) * (Math.PI * 0.5);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const row = [];
          for (let j = 0; j <= segRad; j++) {
            const u = j / segRad;
            const a = u * Math.PI * 2;
            const radial = v3.add(v3.scale(f.nrm, Math.cos(a)), v3.scale(f.binrm, Math.sin(a)));
            const n = v3.norm(v3.add(v3.scale(radial, ca), v3.scale(f.tangent, dir * sa)));
            const pos = v3.add(f.p, v3.scale(n, f.r));
            const local = localAsWorld ? pos : [Math.cos(a) * ca, Math.sin(a) * ca, f.t];
            row.push(this.addVertex(pos, n, [u, f.t], local, matId));
          }
          capGrid.push(row);
        }
        for (let k = 0; k < capRings; k++) {
          for (let j = 0; j < segRad; j++) {
            this.addQuad(capGrid[k][j], capGrid[k][j + 1], capGrid[k + 1][j + 1], capGrid[k + 1][j]);
          }
        }
      };

      if (capStart) addCap(frames[0], -1);
      if (capEnd) addCap(frames[segLen], 1);
    }

    build() {
      return {
        vertices: new Float32Array(this.verts),
        indices: new Uint32Array(this.indices),
      };
    }
  }

  // =========================================================================
  // Scene Construction: Sitting Orange Tabby Kitten + Yarn Ball + Floor
  // Material IDs:
  //   0: Kitten fur (body, head, legs, outer ear)
  //   1: Tail fur (ringed tabby stripes via uv.y)
  //   2: Inner ear (soft pink)
  //   3: Nose (warm pink)
  //   4: Green eyes (localPos = unit eye-space direction)
  //   5: Dark accents (eyeliner, mouth line, bell slit)
  //   6: Whiskers (off-white)
  //   7: Red collar
  //   8: Gold bell & clasp ring
  //   9: Yarn ball & loose strand (soft teal-blue)
  //  10: Floor & circular woven rug
  // =========================================================================
  function buildSceneGeometry() {
    const mb = new MeshBuilder();

    // 1. Torso (pear-shaped sitting kitten body, grounded at y = 0)
    mb.addSurface(36, 28, (u, v) => {
      const theta = u * Math.PI * 2;
      const s = Math.sin(theta), c = Math.cos(theta);
      // v: 0 (bottom) -> 1 (top of neck)
      const y = 0.005 + v * 0.80;
      const profile = Math.sin(Math.pow(v, 0.72) * Math.PI);
      const lowerFullness = Math.exp(-Math.pow((v - 0.28) / 0.26, 2)) * 0.14;
      const chestPuff = Math.exp(-Math.pow((v - 0.66) / 0.22, 2)) * 0.055 * Math.max(0, c);
      const neckTaper = 1.0 - 0.34 * Math.pow(Math.max(0, (v - 0.65) / 0.35), 1.4);

      const rx = (0.265 * profile + lowerFullness * 0.78) * neckTaper;
      const rz = (0.285 * profile + lowerFullness * 0.92 + chestPuff) * neckTaper;

      // Slight graceful S-curve spine: hips back, chest/neck slightly forward
      const spineZ = -0.08 + 0.20 * Math.pow(v, 1.35) - 0.04 * Math.sin(v * Math.PI);
      // Flatten bottom slightly so kitten sits firmly on floor
      const yAdj = v < 0.08 ? y * (0.35 + 0.65 * (v / 0.08)) : y;

      const pos = [s * rx, yAdj, spineZ + c * rz];
      const fallback = v < 0.5 ? [0, -1, 0] : [0, 1, 0];
      return { pos, uv: [u, v], local: pos, mat: 0, fallbackNrm: fallback };
    }, true, false);

    // Subtle fluffy chest ruff
    mb.addEllipsoid([0, 0.56, 0.19], [0.16, 0.17, 0.13], [-0.18, 0, 0], 0, { segU: 24, segV: 18 });

    // 2. Folded Back Legs (Haunches) & Back Paws
    for (const side of [-1, 1]) {
      mb.addEllipsoid(
        [side * 0.225, 0.215, -0.04],
        [0.145, 0.205, 0.21],
        [0.32, side * 0.22, side * -0.18],
        0,
        {
          segU: 24,
          segV: 18,
          deform: (p) => [p[0], Math.max(p[1], -0.205), p[2]],
        }
      );
      // Back paw peeking forward beside front paws
      mb.addEllipsoid([side * 0.215, 0.048, 0.175], [0.068, 0.048, 0.095], [0, side * 0.25, 0], 0, { segU: 18, segV: 14 });
      for (let t = -1; t <= 1; t++) {
        const ang = side * 0.25 + t * 0.22;
        mb.addEllipsoid(
          [side * 0.215 + Math.sin(ang) * 0.075 + t * 0.018, 0.036, 0.175 + Math.cos(ang) * 0.078],
          [0.025, 0.034, 0.034],
          [0, ang, 0],
          0,
          { segU: 12, segV: 10 }
        );
      }
    }

    // 3. Front Legs & White Paws
    for (const side of [-1, 1]) {
      const legPts = [
        [side * 0.145, 0.61, 0.135],
        [side * 0.132, 0.41, 0.225],
        [side * 0.106, 0.21, 0.262],
        [side * 0.098, 0.055, 0.295],
      ];
      mb.addTube(
        (t) => evalCatmullRom(legPts, t),
        (t) => 0.078 * (1 - 0.28 * t) + 0.008 * Math.sin(t * Math.PI),
        22,
        18,
        0,
        { capStart: true, capEnd: true }
      );
      // Front paw + 3 cute toes
      mb.addEllipsoid([side * 0.098, 0.048, 0.342], [0.066, 0.048, 0.082], [0, side * -0.06, 0], 0, { segU: 18, segV: 14 });
      for (let t = -1; t <= 1; t++) {
        mb.addEllipsoid(
          [side * 0.098 + t * 0.031, 0.036, 0.405 - Math.abs(t) * 0.012],
          [0.025, 0.034, 0.034],
          [0, 0, 0],
          0,
          { segU: 12, segV: 10 }
        );
      }
    }

    // 4. Head (Cute slightly wide kitten skull with soft cheeks)
    const headCenter = [0, 1.03, 0.15];
    mb.addEllipsoid(headCenter, [0.345, 0.305, 0.315], [0.05, 0, 0], 0, {
      segU: 40,
      segV: 30,
      deform: (p, u) => {
        // Soft round cheeks below eyes
        const cheek = Math.exp(-Math.pow((u[1] + 0.22) / 0.38, 2)) * (0.032 * Math.abs(u[0]));
        // Gentle forehead roundness and slight muzzle taper
        const snout = Math.exp(-Math.pow((u[1] + 0.18) / 0.42, 2)) * Math.max(0, u[2]) * 0.038;
        const chinTaper = u[1] < -0.35 ? 1.0 + (u[1] + 0.35) * 0.28 : 1.0;
        return [
          (p[0] + Math.sign(p[0]) * cheek) * chinTaper,
          p[1],
          p[2] + snout,
        ];
      },
    });

    // Muzzle (Whisker pads + Chin + Pink Nose + Smile line)
    for (const side of [-1, 1]) {
      mb.addEllipsoid([side * 0.068, 0.948, 0.448], [0.078, 0.062, 0.068], [0.08, side * 0.16, 0], 0, { segU: 18, segV: 14 });
    }
    mb.addEllipsoid([0, 0.896, 0.425], [0.072, 0.046, 0.058], [0.15, 0, 0], 0, { segU: 16, segV: 12 });

    // Triangular cute pink nose
    mb.addEllipsoid([0, 0.996, 0.494], [0.042, 0.031, 0.030], [0.12, 0, 0], 3, {
      segU: 18,
      segV: 14,
      deform: (p, u) => {
        const taper = u[1] < 0 ? 1.0 + u[1] * 0.48 : 1.0 + u[1] * 0.18;
        const topFlat = u[1] > 0.2 ? 1.0 - (u[1] - 0.2) * 0.25 : 1.0;
        return [p[0] * taper, p[1] * topFlat, p[2]];
      },
    });

    // Mouth line ("w" shape)
    for (const side of [-1, 1]) {
      const mPts = [
        [0, 0.968, 0.506],
        [0, 0.935, 0.505],
        [side * 0.032, 0.918, 0.502],
        [side * 0.066, 0.928, 0.488],
      ];
      mb.addTube((t) => evalCatmullRom(mPts, t), () => 0.0055, 12, 8, 5);
    }

    // 5. Big Expressive Green Eyes + Subtle Eyeliner
    for (const side of [-1, 1]) {
      const eyePos = [side * 0.134, 1.055, 0.398];
      const eyeRot = [0.06, side * 0.26, 0];
      mb.addEllipsoid(eyePos, [0.088, 0.090, 0.085], eyeRot, 4, {
        segU: 28,
        segV: 22,
        localMode: 'unit',
      });
      // Eyeliner rim around upper/outer eye
      const rimPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = -0.35 + (i / 16) * (Math.PI + 0.70);
        const lp = [Math.cos(a) * 0.089 * side, Math.sin(a) * 0.091, 0.022 + Math.sin(a) * 0.012];
        rimPts.push(v3.add(eyePos, rotPoint(lp, eyeRot[0], eyeRot[1], eyeRot[2])));
      }
      mb.addTube(
        (t) => evalCatmullRom(rimPts, t),
        (t) => 0.009 * (0.55 + 0.65 * Math.sin(t * Math.PI)),
        18,
        8,
        5
      );
    }

    // 6. Sculpted 3D Ears (Thick outer fur shell + concave pink inner ear)
    for (const side of [-1, 1]) {
      const basePos = [side * 0.195, 1.245, 0.12];
      const earRot = [0.16, side * 0.28, side * -0.36];
      const uSegs = 28;
      const vSegs = 18;
      mb.addSurface(uSegs, vSegs, (u, v) => {
        // u wraps around the ear cross-section: 0..0.5 is front (inner), 0.5..1 is back (outer)
        const a = u * Math.PI * 2;
        const sa = Math.sin(a); // > 0 front/inner, < 0 back/outer
        const ca = Math.cos(a); // -1..1 width
        const height = 0.275;
        const y = v * height;
        const widthProfile = Math.pow(1 - v, 0.68) * (0.145 + 0.025 * Math.sin(v * Math.PI));
        const x = ca * widthProfile;

        // Front is gently cupped inward, back is smoothly rounded outward
        let z;
        const centerFactor = Math.max(0, 1 - ca * ca);
        if (sa >= 0) {
          // Front face: outer rim slightly forward, center concave
          z = sa * (0.022 - 0.048 * centerFactor * (1 - 0.35 * v)) * (1 - 0.65 * v);
        } else {
          // Back face: thick rounded shell
          z = sa * (0.068 * (0.45 + 0.55 * centerFactor)) * (1 - 0.62 * v);
        }

        // Slight inward curl at tip
        const tipCurveZ = -0.022 * v * v;
        const p = [x, y, z + tipCurveZ];
        const worldPos = v3.add(basePos, rotPoint(p, earRot[0], earRot[1], earRot[2]));

        // Inner ear pink only on the front concave center
        const isInner = sa > 0.28 && Math.abs(ca) < 0.76 && v > 0.08 && v < 0.84;
        const mat = isInner ? 2 : 0;
        const local = isInner ? [ca, v, sa] : worldPos;
        const fallback = rotPoint([0, 1, 0], earRot[0], earRot[1], earRot[2]);
        return { pos: worldPos, uv: [u, v], local, mat, fallbackNrm: v3.norm(fallback) };
      }, true, false);
    }

    // 7. Whiskers (3 per cheek + 2 eyebrow whiskers per side)
    for (const side of [-1, 1]) {
      const cheekConfigs = [
        { yOff: 0.018, zOff: 0.008, spreadY: 0.035, len: 0.34, backZ: -0.07 },
        { yOff: 0.000, zOff: 0.012, spreadY: -0.010, len: 0.38, backZ: -0.09 },
        { yOff: -0.018, zOff: 0.006, spreadY: -0.055, len: 0.33, backZ: -0.07 },
      ];
      for (const cfg of cheekConfigs) {
        const p0 = [side * 0.095, 0.948 + cfg.yOff, 0.482 + cfg.zOff];
        const p1 = [side * (0.095 + cfg.len * 0.42), 0.948 + cfg.yOff + cfg.spreadY * 0.35 + 0.008, 0.482 + cfg.backZ * 0.35];
        const p2 = [side * (0.095 + cfg.len), 0.948 + cfg.yOff + cfg.spreadY - 0.025, 0.482 + cfg.backZ];
        mb.addTube(
          (t) => evalCatmullRom([p0, p1, p2], t),
          (t) => 0.0042 * (1 - 0.72 * t),
          12,
          6,
          6
        );
      }
      // Eyebrow whiskers
      for (let k = 0; k < 2; k++) {
        const p0 = [side * (0.115 + k * 0.028), 1.155 + k * 0.010, 0.405 - k * 0.012];
        const p1 = [side * (0.18 + k * 0.04), 1.245 + k * 0.018, 0.425];
        const p2 = [side * (0.24 + k * 0.05), 1.285 + k * 0.022, 0.395];
        mb.addTube(
          (t) => evalCatmullRom([p0, p1, p2], t),
          (t) => 0.0036 * (1 - 0.75 * t),
          10,
          6,
          6
        );
      }
    }

    // 8. Red Collar & Gold Bell
    const collarCenter = [0, 0.755, 0.112];
    const collarTilt = 0.20;
    const collarRx = 0.214;
    const collarRz = 0.204;
    const collarThick = 0.022;
    const collarHalfH = 0.032;

    mb.addSurface(44, 16, (u, v) => {
      const a = u * Math.PI * 2;
      const b = v * Math.PI * 2;
      // Rounded rectangular belt cross-section
      const cb = Math.cos(b), sb = Math.sin(b);
      const rOff = Math.sign(cb) * Math.pow(Math.abs(cb), 0.75) * collarThick;
      const yOff = Math.sign(sb) * Math.pow(Math.abs(sb), 0.75) * collarHalfH;
      const lp = [(collarRx + rOff) * Math.sin(a), yOff, (collarRz + rOff) * Math.cos(a)];
      const pos = v3.add(collarCenter, rotPoint(lp, collarTilt, 0, 0));
      return { pos, uv: [u, v], local: lp, mat: 7, fallbackNrm: [Math.sin(a), 0, Math.cos(a)] };
    }, true, true);

    // Small gold loop connecting collar to bell
    const loopCenter = [0, 0.708, 0.332];
    mb.addSurface(16, 10, (u, v) => {
      const a = u * Math.PI * 2, b = v * Math.PI * 2;
      const R = 0.017, r = 0.0055;
      const lp = [Math.cos(b) * r, (R + Math.sin(b) * r) * Math.cos(a), (R + Math.sin(b) * r) * Math.sin(a)];
      const pos = v3.add(loopCenter, lp);
      return { pos, uv: [u, v], local: lp, mat: 8, fallbackNrm: [1, 0, 0] };
    }, true, true);

    // Gold Bell with equatorial ridge (lower slit painted sharply in shader via localPos)
    const bellCenter = [0, 0.654, 0.346];
    mb.addEllipsoid(bellCenter, [0.052, 0.052, 0.052], [0.18, 0, 0], 8, {
      segU: 28,
      segV: 22,
      localMode: 'unit',
      deform: (p, u) => {
        const ridge = Math.exp(-Math.pow(u[1] / 0.11, 2)) * 0.0065;
        return [p[0] + u[0] * ridge, p[1], p[2] + u[2] * ridge];
      },
    });

    // 9. Tail Curving Gracefully Around the Right Side of the Body
    const tailPts = [
      [0.00, 0.145, -0.28],
      [0.14, 0.105, -0.35],
      [0.32, 0.072, -0.26],
      [0.42, 0.064, -0.05],
      [0.41, 0.066, 0.16],
      [0.33, 0.088, 0.31],
      [0.24, 0.145, 0.36],
    ];
    mb.addTube(
      (t) => evalCatmullRom(tailPts, t),
      (t) => 0.062 * (1 - 0.18 * t) + 0.006 * Math.sin(t * Math.PI),
      44,
      18,
      1,
      { capStart: true, capEnd: true }
    );

    // 10. Yarn Ball at the Kitten's Feet (Left-Front) + Unwound Trailing Strand
    const yarnCenter = [-0.36, 0.162, 0.42];
    const yarnR = 0.145;
    mb.addEllipsoid(yarnCenter, [yarnR, yarnR * 0.96, yarnR], [0, 0, 0], 9, { segU: 24, segV: 18 });

    // Layered thick yarn wraps around the sphere for genuine silhouette & volume
    const wrapCount = 15;
    for (let i = 0; i < wrapCount; i++) {
      const rx = (i * 1.17) % Math.PI;
      const ry = (i * 0.79) % Math.PI;
      const rz = (i * 0.53) % Math.PI;
      const orbitR = yarnR * (0.96 + 0.075 * ((i % 3) / 2));
      const tubeR = 0.023 + 0.004 * (i % 2);
      const phase = i * 0.9;
      mb.addTube(
        (t) => {
          const a = t * Math.PI * 2;
          const wobble = Math.sin(a * 2 + phase) * 0.016;
          const p = [Math.cos(a) * orbitR, wobble, Math.sin(a) * orbitR];
          const rp = rotPoint(p, rx, ry, rz);
          return [yarnCenter[0] + rp[0], Math.max(tubeR + 0.002, yarnCenter[1] + rp[1]), yarnCenter[2] + rp[2]];
        },
        () => tubeR,
        36,
        10,
        9,
        { capStart: false, capEnd: false, localAsWorld: false }
      );
    }

    // Loose yarn strand trailing onto the floor toward the kitten's front paw
    const strandPts = [
      [-0.27, 0.045, 0.46],
      [-0.19, 0.014, 0.52],
      [-0.08, 0.014, 0.56],
      [0.04, 0.014, 0.51],
      [0.14, 0.014, 0.55],
      [0.21, 0.014, 0.51],
    ];
    mb.addTube(
      (t) => evalCatmullRom(strandPts, t),
      () => 0.0135,
      36,
      10,
      9,
      { capStart: true, capEnd: true, localAsWorld: false }
    );

    // 11. Floor Disk (Warm circular woven rug + subtle wood floor fading smoothly)
    const floorRings = 24;
    const floorSegs = 64;
    const floorRadius = 3.8;
    mb.addSurface(floorSegs, floorRings, (u, v) => {
      const a = u * Math.PI * 2;
      const r = v * v * floorRadius;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // Subtle raised rim for the soft circular rug at r ~ 0.88
      const rugLift = r < 0.90 ? 0.005 * (1 - Math.pow(r / 0.90, 8)) : 0.0;
      const pos = [x, rugLift - 0.002, z];
      return { pos, nrm: [0, 1, 0], uv: [u, r], local: pos, mat: 10 };
    }, true, false);

    return mb.build();
  }

  // =========================================================================
  // WGSL Shaders (Shadow Pass, Background Gradient Pass, Main Shading Pass)
  // =========================================================================
  const SHADER_WGSL = /* wgsl */ `
struct Uniforms {
  viewProj: mat4x4f,
  lightViewProj: mat4x4f,
  camPos: vec4f,      // xyz: camera position, w: time
  lightDir: vec4f,    // xyz: normalized direction to key light, w: shadow bias
  screenInfo: vec4f,  // x: width, y: height, z: aspect, w: unused
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var shadowMap: texture_depth_2d;
@group(0) @binding(2) var shadowSampler: sampler_comparison;

struct VertexIn {
  @location(0) pos: vec3f,
  @location(1) nrm: vec3f,
  @location(2) uv: vec2f,
  @location(3) localPos: vec3f,
  @location(4) matId: f32,
};

struct VertexOut {
  @builtin(position) clipPos: vec4f,
  @location(0) worldPos: vec3f,
  @location(1) worldNrm: vec3f,
  @location(2) uv: vec2f,
  @location(3) localPos: vec3f,
  @location(4) matId: f32,
};

// Gentle living breathing motion (shared by shadow & main passes)
fn animatePos(p: vec3f, matId: f32, t: f32) -> vec3f {
  if (matId >= 8.5) {
    return p;
  }
  let breath = sin(t * 1.9);
  let upper = smoothstep(0.18, 0.95, p.y);
  let chestExpand = smoothstep(0.20, 0.65, p.y) * (1.0 - smoothstep(0.75, 1.05, p.y));
  var outPos = p;
  outPos.y = outPos.y + breath * 0.0055 * upper;
  outPos.z = outPos.z + breath * 0.0035 * chestExpand;
  if (matId > 0.5 && matId < 1.5) {
    // Subtle tail tip sway
    let tip = smoothstep(0.15, 0.36, p.z) * smoothstep(0.15, 0.42, p.x);
    outPos.y = outPos.y + sin(t * 1.45) * 0.008 * tip;
  }
  return outPos;
}

// --- Shadow Pass Vertex Shader ---
@vertex
fn vsShadow(v: VertexIn) -> @builtin(position) vec4f {
  let wp = animatePos(v.pos, v.matId, u.camPos.w);
  return u.lightViewProj * vec4f(wp, 1.0);
}

// --- Background Gradient Pass ---
struct BgOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vsBg(@builtin(vertex_index) idx: u32) -> BgOut {
  var pts = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  var o: BgOut;
  o.pos = vec4f(pts[idx], 0.9999, 1.0);
  o.uv = pts[idx] * 0.5 + 0.5;
  return o;
}

@fragment
fn fsBg(inBg: BgOut) -> @location(0) vec4f {
  let p = inBg.uv - vec2f(0.5, 0.48);
  let r = length(vec2f(p.x * max(u.screenInfo.z, 0.75), p.y));
  let topCol = vec3f(0.24, 0.21, 0.19);
  let botCol = vec3f(0.14, 0.12, 0.11);
  let glowCol = vec3f(0.42, 0.35, 0.29);
  var col = mix(botCol, topCol, clamp(inBg.uv.y, 0.0, 1.0));
  col = mix(col, glowCol, exp(-r * r * 2.4) * 0.55);
  col = pow(col, vec3f(1.0 / 2.2));
  return vec4f(col, 1.0);
}

// --- Main Pass Vertex Shader ---
@vertex
fn vsMain(v: VertexIn) -> VertexOut {
  let wp = animatePos(v.pos, v.matId, u.camPos.w);
  var o: VertexOut;
  o.clipPos = u.viewProj * vec4f(wp, 1.0);
  o.worldPos = wp;
  o.worldNrm = normalize(v.nrm);
  o.uv = v.uv;
  o.localPos = v.localPos;
  o.matId = v.matId;
  return o;
}

// --- Procedural Noise Utilities ---
fn hash31(p: vec3f) -> f32 {
  var q = fract(p * 0.1031);
  q = q + dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

fn noise3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let s = f * f * (3.0 - 2.0 * f);
  let n000 = hash31(i + vec3f(0.0, 0.0, 0.0));
  let n100 = hash31(i + vec3f(1.0, 0.0, 0.0));
  let n010 = hash31(i + vec3f(0.0, 1.0, 0.0));
  let n110 = hash31(i + vec3f(1.0, 1.0, 0.0));
  let n001 = hash31(i + vec3f(0.0, 0.0, 1.0));
  let n101 = hash31(i + vec3f(1.0, 0.0, 1.0));
  let n011 = hash31(i + vec3f(0.0, 1.0, 1.0));
  let n111 = hash31(i + vec3f(1.0, 1.0, 1.0));
  let nx00 = mix(n000, n100, s.x);
  let nx10 = mix(n010, n110, s.x);
  let nx01 = mix(n001, n101, s.x);
  let nx11 = mix(n011, n111, s.x);
  let nxy0 = mix(nx00, nx10, s.y);
  let nxy1 = mix(nx01, nx11, s.y);
  return mix(nxy0, nxy1, s.z);
}

fn fbm3(p: vec3f) -> f32 {
  var v = 0.0;
  var a = 0.5;
  var q = p;
  for (var i = 0; i < 3; i = i + 1) {
    v = v + a * noise3(q);
    q = q * 2.05 + vec3f(13.1, 7.7, 5.3);
    a = a * 0.5;
  }
  return v;
}

// 3x3 PCF Soft Shadow (all textureSampleCompare calls in uniform control flow)
fn sampleShadow(worldPos: vec3f, nrm: vec3f) -> f32 {
  let biasPos = worldPos + nrm * 0.008;
  let lc = u.lightViewProj * vec4f(biasPos, 1.0);
  let ndc = lc.xyz / lc.w;
  let suv = vec2f(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  let depth = ndc.z - u.lightDir.w;
  let inBounds = suv.x > 0.01 && suv.x < 0.99 && suv.y > 0.01 && suv.y < 0.99 && depth > 0.0 && depth < 1.0;

  let texel = 1.0 / 2048.0;
  var sum = 0.0;
  for (var y = -1; y <= 1; y = y + 1) {
    for (var x = -1; x <= 1; x = x + 1) {
      let off = vec2f(f32(x), f32(y)) * texel * 1.4;
      let sampleUv = clamp(suv + off, vec2f(0.001), vec2f(0.999));
      sum = sum + textureSampleCompare(shadowMap, shadowSampler, sampleUv, clamp(depth, 0.0, 1.0));
    }
  }
  return select(1.0, sum / 9.0, inBounds);
}

fn acesToneMap(c: vec3f) -> vec3f {
  let a = 2.51;
  let b = 0.03;
  let cc = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((c * (a * c + b)) / (c * (cc * c + d) + e), vec3f(0.0), vec3f(1.0));
}

@fragment
fn fsMain(v: VertexOut) -> @location(0) vec4f {
  let N = normalize(v.worldNrm);
  let V = normalize(u.camPos.xyz - v.worldPos);
  let L = normalize(u.lightDir.xyz);
  let lp = v.localPos;
  let mid = i32(round(v.matId));

  var baseCol = vec3f(0.8, 0.5, 0.25);
  var rough = 0.72;
  var metal = 0.0;
  var sheen = 0.0;
  var clearCoat = 0.0;
  var emissive = vec3f(0.0);
  var alphaFade = 1.0;

  let microFur = fbm3(v.worldPos * 26.0);
  let fineGrain = noise3(v.worldPos * 62.0);

  if (mid == 0) {
    // --- Orange Tabby Kitten Fur ---
    let lightGinger = vec3f(0.88, 0.55, 0.24);
    let midGinger = vec3f(0.76, 0.39, 0.13);
    let darkStripe = vec3f(0.36, 0.14, 0.04);
    let warmWhite = vec3f(0.95, 0.91, 0.85);

    let warp = (fbm3(lp * 5.2) - 0.5) * 0.18;
    var stripeMask = 0.0;

    if (lp.y < 0.83) {
      // Body & leg mackerel tabby stripes + dorsal line
      let wave = sin((lp.y * 23.0 - lp.z * 11.0 + abs(lp.x) * 6.0) + warp * 14.0);
      let s1 = smoothstep(0.35, 0.86, wave);
      let dorsal = smoothstep(0.11, 0.02, abs(lp.x)) * smoothstep(0.05, -0.18, lp.z);
      stripeMask = max(s1 * 0.85, dorsal * 0.80);
    } else {
      // Head tabby markings: forehead "M" mark + cheek lines + crown stripes
      let ax = abs(lp.x);
      // Forehead M-mark
      let fZone = smoothstep(1.10, 1.15, lp.y) * (1.0 - smoothstep(1.27, 1.34, lp.y)) * smoothstep(0.18, 0.28, lp.z);
      let mCenter = exp(-pow((ax - 0.012 - (lp.y - 1.13) * 0.16) / 0.017, 2.0));
      let mOuter = exp(-pow((ax - 0.078 + (lp.y - 1.18) * 0.06) / 0.019, 2.0));
      let mBridge = exp(-pow((ax - 0.045) / 0.022, 2.0)) * exp(-pow((lp.y - 1.175) / 0.024, 2.0));
      let mMark = clamp(mCenter + mOuter + mBridge * 0.8, 0.0, 1.0) * fZone;

      // Cheek stripes sweeping back from outer eye
      let cheekZone = smoothstep(0.96, 1.02, lp.y) * (1.0 - smoothstep(1.11, 1.15, lp.y)) * smoothstep(0.16, 0.24, ax);
      let cLine1 = exp(-pow(((lp.y - 1.055) + (ax - 0.22) * 0.28) / 0.014, 2.0));
      let cLine2 = exp(-pow(((lp.y - 1.010) + (ax - 0.22) * 0.24) / 0.014, 2.0));
      let cheekMark = clamp(cLine1 + cLine2, 0.0, 1.0) * cheekZone;

      // Crown & back-of-head stripes
      let crownWave = sin(ax * 38.0 + warp * 10.0);
      let crownZone = smoothstep(1.22, 1.30, lp.y) + smoothstep(0.14, -0.05, lp.z) * smoothstep(0.88, 1.02, lp.y);
      let crownMark = smoothstep(0.32, 0.85, crownWave) * clamp(crownZone, 0.0, 1.0) * 0.72;

      stripeMask = clamp(max(max(mMark, cheekMark * 0.85), crownMark), 0.0, 1.0);
    }

    // Blend ginger tones and stripes
    var furCol = mix(midGinger, lightGinger, smoothstep(0.25, 0.85, microFur));
    furCol = mix(furCol, darkStripe, stripeMask * 0.82);

    // White chest & belly bib
    let chestX = 1.0 - smoothstep(0.08, 0.19, abs(lp.x) + (microFur - 0.5) * 0.04);
    let chestY = smoothstep(0.06, 0.18, lp.y) * (1.0 - smoothstep(0.68, 0.79, lp.y));
    let chestZ = smoothstep(0.06, 0.18, lp.z);
    let chestMask = chestX * chestY * chestZ;

    // White muzzle & chin
    let muzX = 1.0 - smoothstep(0.09, 0.16, abs(lp.x) + (microFur - 0.5) * 0.03);
    let muzY = smoothstep(0.84, 0.89, lp.y) * (1.0 - smoothstep(0.985, 1.03, lp.y));
    let muzZ = smoothstep(0.35, 0.42, lp.z);
    let muzzleMask = muzX * muzY * muzZ;

    // White paws (socks) on both front and back feet
    let pawMask = (1.0 - smoothstep(0.095, 0.155, lp.y + (microFur - 0.5) * 0.035)) * smoothstep(0.08, 0.19, lp.z);

    let whiteMask = clamp(max(max(chestMask, muzzleMask), pawMask), 0.0, 1.0);
    baseCol = mix(furCol, warmWhite, whiteMask);
    baseCol = baseCol * (0.91 + 0.17 * fineGrain);
    rough = 0.84 - 0.06 * fineGrain;
    sheen = 0.52;
  } else if (mid == 1) {
    // --- Ringed Tabby Tail ---
    let lightGinger = vec3f(0.86, 0.53, 0.22);
    let darkStripe = vec3f(0.35, 0.13, 0.035);
    let ring = smoothstep(0.25, 0.80, sin(v.uv.y * 38.0 + (microFur - 0.5) * 2.2));
    let tipDark = smoothstep(0.86, 0.98, v.uv.y);
    baseCol = mix(lightGinger, darkStripe, max(ring * 0.85, tipDark * 0.78));
    baseCol = baseCol * (0.90 + 0.18 * fineGrain);
    rough = 0.85;
    sheen = 0.55;
  } else if (mid == 2) {
    // --- Inner Ear (Soft Pink with delicate pale fuzz near edges) ---
    let pinkCore = vec3f(0.88, 0.58, 0.58);
    let fuzzEdge = vec3f(0.94, 0.84, 0.77);
    let edge = smoothstep(0.45, 0.76, abs(lp.x)) + smoothstep(0.68, 0.86, lp.y);
    baseCol = mix(pinkCore, fuzzEdge, clamp(edge, 0.0, 1.0) * 0.75);
    rough = 0.78;
    sheen = 0.30;
  } else if (mid == 3) {
    // --- Kitten Nose (Warm moist salmon pink) ---
    let noseTop = vec3f(0.89, 0.50, 0.50);
    let noseBot = vec3f(0.75, 0.36, 0.38);
    baseCol = mix(noseBot, noseTop, clamp(v.uv.y * 1.4, 0.0, 1.0));
    rough = 0.34;
    clearCoat = 0.35;
  } else if (mid == 4) {
    // --- Expressive Green Kitten Eyes ---
    let d = normalize(lp);
    let r = length(d.xy);
    let ang = atan2(d.y, d.x);
    let fibers = 0.5 + 0.5 * sin(ang * 26.0 + noise3(d * 10.0) * 4.5);

    let rimDark = vec3f(0.03, 0.14, 0.07);
    let deepGreen = vec3f(0.11, 0.42, 0.16);
    let brightGreen = vec3f(0.32, 0.68, 0.22);
    let goldRing = vec3f(0.62, 0.76, 0.19);

    var iris = mix(goldRing, brightGreen, smoothstep(0.24, 0.46, r));
    iris = mix(iris, deepGreen, smoothstep(0.46, 0.66, r));
    iris = iris * (0.84 + 0.28 * fibers);
    iris = mix(iris, rimDark, smoothstep(0.62, 0.74, r));

    // Internal iris glow on lower hemisphere opposite top light (caustic look)
    let caustic = smoothstep(0.25, -0.45, d.y) * (1.0 - smoothstep(0.55, 0.74, r));
    iris = iris + vec3f(0.18, 0.34, 0.10) * caustic;

    // Kitten pupil (rounded vertical oval)
    let pupilDist = length(vec2f(d.x * 1.42, d.y * 0.94));
    let pupilMask = 1.0 - smoothstep(0.24, 0.29, pupilDist);
    let scleraMask = smoothstep(0.70, 0.78, r);
    let frontMask = smoothstep(-0.05, 0.15, d.z);

    var eyeCol = mix(iris, vec3f(0.008, 0.010, 0.012), pupilMask);
    eyeCol = mix(eyeCol, vec3f(0.18, 0.14, 0.12), scleraMask);
    baseCol = mix(vec3f(0.15, 0.11, 0.09), eyeCol, frontMask);

    // Dual crisp catchlights for lively expression
    let c1 = smoothstep(0.09, 0.03, length(d.xy - vec2f(0.20, 0.24)));
    let c2 = smoothstep(0.05, 0.015, length(d.xy - vec2f(-0.18, -0.22)));
    emissive = vec3f(0.95, 0.96, 1.0) * (c1 * 1.25 + c2 * 0.35) * frontMask;

    rough = 0.06;
    clearCoat = 1.0;
  } else if (mid == 5) {
    // --- Eyeliner & Mouth ---
    baseCol = vec3f(0.07, 0.04, 0.03);
    rough = 0.65;
  } else if (mid == 6) {
    // --- Whiskers ---
    baseCol = vec3f(0.94, 0.92, 0.88);
    rough = 0.40;
    sheen = 0.25;
  } else if (mid == 7) {
    // --- Red Collar ---
    let pebble = noise3(v.worldPos * 75.0);
    baseCol = vec3f(0.68, 0.07, 0.07) * (0.90 + 0.16 * pebble);
    rough = 0.46 + 0.08 * pebble;
    clearCoat = 0.18;
  } else if (mid == 8) {
    // --- Gold Bell & Ring ---
    let d = normalize(lp);
    // Classic bell slit & keyhole on the lower front
    let slit = smoothstep(0.09, 0.04, abs(d.y + 0.56)) * smoothstep(0.58, 0.45, abs(d.x)) * smoothstep(0.0, 0.25, d.z);
    let hole = smoothstep(0.19, 0.13, length(vec2f(d.x, d.y + 0.56))) * smoothstep(0.0, 0.25, d.z);
    let cutMask = clamp(max(slit, hole), 0.0, 1.0);
    baseCol = mix(vec3f(0.95, 0.75, 0.26), vec3f(0.03, 0.02, 0.01), cutMask);
    metal = mix(0.94, 0.0, cutMask);
    rough = mix(0.19, 0.90, cutMask);
  } else if (mid == 9) {
    // --- Yarn Ball & Trailing Strand (Soft Teal-Blue complementing Orange Tabby) ---
    let twist = 0.5 + 0.5 * sin(v.uv.y * 130.0 + v.uv.x * 18.8495);
    let woolNoise = fbm3(v.worldPos * 40.0);
    let yarnMain = vec3f(0.24, 0.49, 0.62);
    let yarnHi = vec3f(0.38, 0.64, 0.76);
    baseCol = mix(yarnMain, yarnHi, twist * 0.55 + woolNoise * 0.35);
    rough = 0.90;
    sheen = 0.62;
  } else {
    // --- Floor: Soft Circular Woven Rug + Warm Wood Plank Floor ---
    let r = length(v.worldPos.xz);
    let rugMask = 1.0 - smoothstep(0.84, 0.91, r);

    // Woven rug pattern
    let weave = 0.5 + 0.5 * sin(v.worldPos.x * 75.0) * sin(v.worldPos.z * 75.0);
    let borderRing = smoothstep(0.75, 0.78, r) * (1.0 - smoothstep(0.81, 0.84, r));
    var rugCol = mix(vec3f(0.78, 0.73, 0.65), vec3f(0.84, 0.79, 0.71), weave * 0.5 + microFur * 0.5);
    rugCol = mix(rugCol, vec3f(0.62, 0.54, 0.46), borderRing * 0.65);

    // Warm wood floor outside rug
    let plank = floor(v.worldPos.z * 3.2);
    let plankSeed = hash31(vec3f(plank, 1.7, 3.3));
    let grain = fbm3(vec3f(v.worldPos.x * 2.2, v.worldPos.z * 18.0, plankSeed * 10.0));
    let seamZ = smoothstep(0.015, 0.035, abs(fract(v.worldPos.z * 3.2) - 0.5) * 2.0);
    let woodCol = mix(vec3f(0.30, 0.21, 0.14), vec3f(0.42, 0.30, 0.20), grain * 0.7 + plankSeed * 0.3) * (0.72 + 0.28 * seamZ);

    baseCol = mix(woodCol, rugCol, rugMask);
    rough = mix(0.62, 0.92, rugMask);
    sheen = mix(0.0, 0.22, rugMask);
    alphaFade = 1.0 - smoothstep(1.85, 3.65, r);
  }

  // --- Lighting & Shadows ---
  let shadow = sampleShadow(v.worldPos, N);

  // Soft contact AO near floor and under chin/collar
  var ao = 1.0;
  if (mid == 10) {
    let dCat = length(v.worldPos.xz - vec2f(0.02, 0.04));
    let dYarn = length(v.worldPos.xz - vec2f(-0.36, 0.42));
    ao = mix(0.55, 1.0, smoothstep(0.18, 0.65, dCat)) * mix(0.52, 1.0, smoothstep(0.08, 0.30, dYarn));
  } else {
    ao = mix(0.68, 1.0, smoothstep(0.0, 0.16, v.worldPos.y));
  }

  // Key Light (warm sunlit indoor lamp)
  let keyCol = vec3f(1.38, 1.26, 1.12);
  let ndl = max(dot(N, L), 0.0);
  // Subtle wrap lighting for soft fur feel
  let wrap = select(0.0, 0.18, mid <= 2 || mid == 9);
  let diffKey = clamp((dot(N, L) + wrap) / (1.0 + wrap), 0.0, 1.0);

  let H = normalize(L + V);
  let ndh = max(dot(N, H), 0.0);
  let ndv = max(dot(N, V), 0.0);
  let specPow = mix(96.0, 8.0, rough * rough);
  let f0 = mix(vec3f(0.04), baseCol, metal);
  let fresnel = f0 + (vec3f(1.0) - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  let specNorm = (specPow + 2.0) / 8.0;
  let specKey = fresnel * pow(ndh, specPow) * specNorm * ndl * mix(0.35, 1.0, metal + (1.0 - rough));

  // Clear coat specular (eyes, nose, collar)
  let coatSpec = vec3f(1.0) * pow(ndh, 140.0) * 1.4 * clearCoat * ndl;

  // Fill Light (soft cool sky bounce from left)
  let fillDir = normalize(vec3f(-0.78, 0.42, 0.45));
  let fillCol = vec3f(0.36, 0.42, 0.52);
  let diffFill = max(dot(N, fillDir), 0.0);

  // Rim / Back Light (warm halo accentuating fluffy fur & silhouette)
  let rimDir = normalize(vec3f(-0.35, 0.65, -0.78));
  let rimCol = vec3f(0.92, 0.80, 0.66);
  let rimFresnel = pow(1.0 - ndv, 3.0);
  let rimLight = rimCol * rimFresnel * (0.28 + 0.72 * max(dot(N, rimDir), 0.0)) * (0.35 + sheen * 0.9);

  // Hemisphere Ambient + Metallic Environment Reflection
  let hemiUp = vec3f(0.38, 0.35, 0.32);
  let hemiDown = vec3f(0.22, 0.17, 0.13);
  let amb = mix(hemiDown, hemiUp, N.y * 0.5 + 0.5);

  let R = reflect(-V, N);
  let envCol = mix(vec3f(0.22, 0.18, 0.14), vec3f(0.92, 0.86, 0.78), clamp(R.y * 0.5 + 0.5, 0.0, 1.0));
  let metalEnv = envCol * baseCol * metal * (1.0 - rough * 0.6) * 0.85;

  // Fuzzy velvet sheen on fur & yarn
  let velvet = baseCol * pow(1.0 - ndv, 2.6) * sheen * 0.32 * (0.4 + 0.6 * shadow);

  let diffAlbedo = baseCol * (1.0 - metal);
  var col = diffAlbedo * (amb * ao * 0.88 + fillCol * diffFill * 0.52 * ao);
  col = col + (diffAlbedo * diffKey + specKey + coatSpec) * keyCol * shadow;
  col = col + rimLight * (0.5 + 0.5 * ao) + metalEnv * ao + velvet + emissive;

  // Blend outer floor edge seamlessly into background
  if (mid == 10 && alphaFade < 0.999) {
    let bgEst = vec3f(0.18, 0.155, 0.14);
    col = mix(bgEst, col, alphaFade);
  }

  col = acesToneMap(col);
  col = pow(col, vec3f(1.0 / 2.2));
  return vec4f(col, 1.0);
}
`;

  // =========================================================================
  // Main WebGPU Setup & Render Loop
  // =========================================================================
  async function main() {
    if (!navigator.gpu) {
      showFallback('このブラウザは WebGPU に対応していません。Chrome / Edge などの WebGPU 対応ブラウザでご覧ください。');
      return;
    }

    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) {
      showFallback('利用可能な WebGPU アダプターが見つかりませんでした。GPU ドライバやブラウザ設定をご確認ください。');
      return;
    }

    const device = await adapter.requestDevice();
    device.lost.then((info) => {
      if (info.reason !== 'destroyed') {
        showFallback('WebGPU デバイスとの接続が失われました。ページを再読み込みしてください。');
      }
    });

    const context = canvas.getContext('webgpu');
    if (!context) {
      showFallback('WebGPU コンテキストの初期化に失敗しました。');
      return;
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: 'opaque' });

    // Build geometry & upload buffers
    const mesh = buildSceneGeometry();
    const vertexBuffer = device.createBuffer({
      size: mesh.vertices.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(vertexBuffer, 0, mesh.vertices);

    const indexBuffer = device.createBuffer({
      size: mesh.indices.byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(indexBuffer, 0, mesh.indices);

    // Uniform buffer (176 bytes = 44 floats)
    const uniformData = new Float32Array(44);
    const uniformBuffer = device.createBuffer({
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // Shadow map texture & comparison sampler
    const shadowSize = 2048;
    const shadowTexture = device.createTexture({
      size: [shadowSize, shadowSize],
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    const shadowView = shadowTexture.createView();
    const shadowSampler = device.createSampler({
      compare: 'less',
      magFilter: 'linear',
      minFilter: 'linear',
    });

    const shaderModule = device.createShaderModule({ code: SHADER_WGSL });

    const bindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } },
      ],
    });

    const bindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: uniformBuffer } },
        { binding: 1, resource: shadowView },
        { binding: 2, resource: shadowSampler },
      ],
    });

    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] });

    const vertexLayout = {
      arrayStride: 48,
      attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x3' },
        { shaderLocation: 1, offset: 12, format: 'float32x3' },
        { shaderLocation: 2, offset: 24, format: 'float32x2' },
        { shaderLocation: 3, offset: 32, format: 'float32x3' },
        { shaderLocation: 4, offset: 44, format: 'float32' },
      ],
    };

    const sampleCount = 4;

    const shadowPipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module: shaderModule, entryPoint: 'vsShadow', buffers: [vertexLayout] },
      primitive: { topology: 'triangle-list', cullMode: 'back' },
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: true,
        depthCompare: 'less',
        depthBias: 1,
        depthBiasSlopeScale: 1.5,
      },
    });
    const shadowBindGroup = device.createBindGroup({
      layout: shadowPipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
    });

    const bgPipeline = device.createRenderPipeline({
      layout: pipelineLayout,
      vertex: { module: shaderModule, entryPoint: 'vsBg' },
      fragment: { module: shaderModule, entryPoint: 'fsBg', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' },
      multisample: { count: sampleCount },
    });

    const mainPipeline = device.createRenderPipeline({
      layout: pipelineLayout,
      vertex: { module: shaderModule, entryPoint: 'vsMain', buffers: [vertexLayout] },
      fragment: { module: shaderModule, entryPoint: 'fsMain', targets: [{ format }] },
      primitive: { topology: 'triangle-list', cullMode: 'back' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: sampleCount },
    });

    // MSAA & Depth attachments resized dynamically with canvas
    let msaaTexture = null;
    let depthTexture = null;
    let canvasW = 1;
    let canvasH = 1;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (w === canvasW && h === canvasH && msaaTexture) return;
      canvasW = w;
      canvasH = h;
      canvas.width = w;
      canvas.height = h;
      if (msaaTexture) msaaTexture.destroy();
      if (depthTexture) depthTexture.destroy();
      msaaTexture = device.createTexture({
        size: [w, h],
        sampleCount,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      depthTexture = device.createTexture({
        size: [w, h],
        sampleCount,
        format: 'depth24plus',
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    }

    resize();
    window.addEventListener('resize', resize);

    // =========================================================================
    // Orbit Camera Controls (Drag to Rotate, Wheel to Zoom, Portrait-Safe)
    // =========================================================================
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';

    const camTarget = [-0.03, 0.70, 0.10];
    let targetYaw = 0.24;
    let targetPitch = 0.19;
    let targetDist = 2.68;

    let yaw = targetYaw;
    let pitch = targetPitch;
    let dist = targetDist;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw -= dx * 0.0075;
      targetPitch = Math.max(-0.12, Math.min(1.32, targetPitch + dy * 0.0065));
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = Math.exp(e.deltaY * 0.0011);
      targetDist = Math.max(1.35, Math.min(5.4, targetDist * factor));
    }, { passive: false });

    // Static key light transform for shadow map
    const lightDir = v3.norm([0.62, 0.92, 0.58]);
    const lightPos = v3.scale(lightDir, 4.0);
    const lightView = mat4LookAt(lightPos, [0, 0.55, 0.1], [0, 1, 0]);
    const lightProj = mat4Ortho(-1.35, 1.35, -1.35, 1.35, 0.5, 8.5);
    const lightViewProj = mat4Mul(lightProj, lightView);

    const startTime = performance.now();

    function frame(now) {
      resize();

      // Smooth damping for camera motion
      const ease = 0.14;
      yaw += (targetYaw - yaw) * ease;
      pitch += (targetPitch - pitch) * ease;
      dist += (targetDist - dist) * ease;

      const cp = Math.cos(pitch);
      const eye = [
        camTarget[0] + dist * cp * Math.sin(yaw),
        camTarget[1] + dist * Math.sin(pitch),
        camTarget[2] + dist * cp * Math.cos(yaw),
      ];

      const aspect = canvasW / canvasH;
      const baseFov = (36 * Math.PI) / 180;
      // Preserve horizontal framing on portrait viewports so nothing clips
      const fovy = aspect < 1.0
        ? Math.min(1.32, 2 * Math.atan(Math.tan(baseFov * 0.5) / aspect))
        : baseFov;

      const view = mat4LookAt(eye, camTarget, [0, 1, 0]);
      const proj = mat4Perspective(fovy, aspect, 0.08, 30.0);
      const viewProj = mat4Mul(proj, view);

      const elapsed = (now - startTime) * 0.001;

      uniformData.set(viewProj, 0);
      uniformData.set(lightViewProj, 16);
      uniformData[32] = eye[0];
      uniformData[33] = eye[1];
      uniformData[34] = eye[2];
      uniformData[35] = elapsed;
      uniformData[36] = lightDir[0];
      uniformData[37] = lightDir[1];
      uniformData[38] = lightDir[2];
      uniformData[39] = 0.0012;
      uniformData[40] = canvasW;
      uniformData[41] = canvasH;
      uniformData[42] = aspect;
      uniformData[43] = 0;

      device.queue.writeBuffer(uniformBuffer, 0, uniformData);

      const encoder = device.createCommandEncoder();

      // 1. Shadow Pass
      const shadowPass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView,
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
        },
      });
      shadowPass.setPipeline(shadowPipeline);
      shadowPass.setBindGroup(0, shadowBindGroup);
      shadowPass.setVertexBuffer(0, vertexBuffer);
      shadowPass.setIndexBuffer(indexBuffer, 'uint32');
      shadowPass.drawIndexed(mesh.indices.length);
      shadowPass.end();

      // 2. Main Pass (Background Gradient + 3D Scene with 4x MSAA)
      const mainPass = encoder.beginRenderPass({
        colorAttachments: [{
          view: msaaTexture.createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: { r: 0.14, g: 0.12, b: 0.11, a: 1.0 },
          loadOp: 'clear',
          storeOp: 'discard',
        }],
        depthStencilAttachment: {
          view: depthTexture.createView(),
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'discard',
        },
      });

      mainPass.setBindGroup(0, bindGroup);
      mainPass.setPipeline(bgPipeline);
      mainPass.draw(3);

      mainPass.setPipeline(mainPipeline);
      mainPass.setVertexBuffer(0, vertexBuffer);
      mainPass.setIndexBuffer(indexBuffer, 'uint32');
      mainPass.drawIndexed(mesh.indices.length);
      mainPass.end();

      device.queue.submit([encoder.finish()]);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  main().catch((err) => {
    showFallback(`WebGPU の初期化中にエラーが発生しました: ${err && err.message ? err.message : String(err)}`);
  });
})();
