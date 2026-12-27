(async () => {
  'use strict';

  const canvas = document.getElementById('gpu');

  function showUnsupportedMessage(title, detail) {
    const box = document.createElement('div');
    box.style.cssText = [
      'position:fixed',
      'inset:0',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:24px',
      'background:linear-gradient(180deg,#0f172a,#1e293b)',
      'color:#f1f5f9',
      'font-family:system-ui,-apple-system,sans-serif',
      'z-index:9999',
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'max-width:520px',
      'padding:24px 28px',
      'border-radius:14px',
      'background:rgba(15,23,42,0.88)',
      'border:1px solid rgba(148,163,184,0.3)',
      'box-shadow:0 20px 50px rgba(0,0,0,0.45)',
      'line-height:1.7',
    ].join(';');

    const h = document.createElement('h1');
    h.textContent = title;
    h.style.cssText = 'margin:0 0 10px;font-size:20px;font-weight:700;color:#fff;';

    const p = document.createElement('p');
    p.textContent = detail;
    p.style.cssText = 'margin:0;font-size:14px;color:#cbd5e1;';

    card.appendChild(h);
    card.appendChild(p);
    box.appendChild(card);
    document.body.appendChild(box);
  }

  if (!canvas) {
    showUnsupportedMessage(
      'キャンバスが見つかりません',
      'id="gpu" の <canvas> 要素が見つからなかったため、WebGPU シーンを初期化できませんでした。'
    );
    return;
  }

  if (!('gpu' in navigator)) {
    showUnsupportedMessage(
      'WebGPU に対応していない環境です',
      'この作品は生の WebGPU API と WGSL で動作します（WebGL フォールバックはありません）。WebGPU が有効な最新版の Chrome / Edge / Safari などのブラウザでお試しください。'
    );
    return;
  }

  let adapter;
  let device;
  try {
    adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) {
      showUnsupportedMessage(
        'WebGPU アダプターを取得できませんでした',
        'お使いの端末またはブラウザ設定で WebGPU が無効になっている可能性があります。ハードウェアアクセラレーションと WebGPU 設定をご確認ください。'
      );
      return;
    }
    device = await adapter.requestDevice();
  } catch (err) {
    showUnsupportedMessage(
      'WebGPU デバイスの初期化に失敗しました',
      'WebGPU を起動できませんでした。ブラウザを最新版に更新するか、GPU ドライバをご確認ください。'
    );
    return;
  }

  const context = canvas.getContext('webgpu');
  if (!context) {
    showUnsupportedMessage(
      'WebGPU コンテキストを作成できませんでした',
      'このブラウザ環境では canvas の WebGPU コンテキスト取得に対応していません。'
    );
    return;
  }

  const canvasFormat = navigator.gpu.getPreferredCanvasFormat();
  context.configure({
    device,
    format: canvasFormat,
    alphaMode: 'opaque',
  });

  // =========================================================================
  // Math Utilities (Column-Major Mat4, WebGPU Depth [0, 1])
  // =========================================================================

  function vec3Normalize(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function vec3Sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function vec3Add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function vec3Scale(v, s) {
    return [v[0] * s, v[1] * s, v[2] * s];
  }

  function vec3Cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function vec3Dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4 + 0];
      const b1 = b[c * 4 + 1];
      const b2 = b[c * 4 + 2];
      const b3 = b[c * 4 + 3];
      out[c * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = far * nf;
    out[11] = -1;
    out[14] = far * near * nf;
    return out;
  }

  function mat4Ortho(left, right, bottom, top, near, far) {
    const lr = 1.0 / (left - right);
    const bt = 1.0 / (bottom - top);
    const nf = 1.0 / (near - far);
    const out = new Float32Array(16);
    out[0] = -2 * lr;
    out[5] = -2 * bt;
    out[10] = nf;
    out[12] = (left + right) * lr;
    out[13] = (top + bottom) * bt;
    out[14] = near * nf;
    out[15] = 1;
    return out;
  }

  function mat4LookAt(eye, center, up) {
    const z = vec3Normalize(vec3Sub(eye, center));
    const x = vec3Normalize(vec3Cross(up, z));
    const y = vec3Cross(z, x);
    const out = new Float32Array(16);
    out[0] = x[0]; out[4] = x[1]; out[8] = x[2]; out[12] = -vec3Dot(x, eye);
    out[1] = y[0]; out[5] = y[1]; out[9] = y[2]; out[13] = -vec3Dot(y, eye);
    out[2] = z[0]; out[6] = z[1]; out[10] = z[2]; out[14] = -vec3Dot(z, eye);
    out[3] = 0;    out[7] = 0;    out[11] = 0;    out[15] = 1;
    return out;
  }

  function mat4Invert(m) {
    const out = new Float32Array(16);
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return out;
    det = 1.0 / det;

    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }

  function rotateEulerXYZ(v, rx, ry, rz) {
    let [x, y, z] = v;
    if (rx) {
      const c = Math.cos(rx), s = Math.sin(rx);
      const ny = y * c - z * s;
      const nz = y * s + z * c;
      y = ny; z = nz;
    }
    if (ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      const nx = x * c + z * s;
      const nz = -x * s + z * c;
      x = nx; z = nz;
    }
    if (rz) {
      const c = Math.cos(rz), s = Math.sin(rz);
      const nx = x * c - y * s;
      const ny = x * s + y * c;
      x = nx; y = ny;
    }
    return [x, y, z];
  }

  function hash3(x, y, z) {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function smoothNoise3(x, y, z) {
    return (
      Math.sin(x * 2.1 + y * 1.7) * Math.cos(z * 2.3 - x * 1.3) * 0.5 +
      Math.sin(y * 3.7 - z * 2.9 + x * 1.9) * 0.3 +
      Math.cos(x * 5.3 + z * 4.7 - y * 3.1) * 0.2
    );
  }

  // =========================================================================
  // Terrain Height Function
  // =========================================================================

  function groundHeight(x, z) {
    const r = Math.hypot(x, z);
    const flatBlend = Math.min(1, Math.max(0, (r - 1.8) / 5.5));
    const hills =
      (Math.sin(x * 0.22 + 0.4) * Math.cos(z * 0.21 - 0.3) * 0.72 +
        Math.sin((x + z) * 0.14) * 0.55 +
        Math.cos(x * 0.45 - z * 0.38) * 0.16) *
      flatBlend;
    const centerMound = 0.08 * Math.exp(-(r * r) / 6.5);
    const driftTree = 0.14 * Math.exp(-(((x + 2.35) ** 2 + (z + 1.25) ** 2) / 1.8));
    const driftLantern = 0.07 * Math.exp(-(((x - 1.28) ** 2 + (z - 0.72) ** 2) / 0.35));
    const ripples = (Math.sin(x * 1.4 + z * 0.9) * 0.018 + Math.cos(z * 1.8 - x * 0.7) * 0.014) * flatBlend;
    return hills + centerMound + driftTree + driftLantern + ripples;
  }

  function groundNormal(x, z) {
    const e = 0.05;
    const hL = groundHeight(x - e, z);
    const hR = groundHeight(x + e, z);
    const hD = groundHeight(x, z - e);
    const hU = groundHeight(x, z + e);
    return vec3Normalize([hL - hR, 2 * e, hD - hU]);
  }

  // =========================================================================
  // Procedural Mesh Builder
  // Vertex layout: pos(3), norm(3), col(3), mat(4) = 13 floats (52 bytes)
  // mat = [roughness, metallic, matType, emissive]
  // matType:
  //   0 = snow, 1 = scarf fabric, 2 = wood/bark, 3 = stone/coal,
  //   4 = carrot, 5 = pine needles, 6 = lantern metal, 7 = lantern glow,
  //   8 = hat felt
  // =========================================================================

  class MeshBuilder {
    constructor() {
      this.verts = [];
      this.indices = [];
      this.vertCount = 0;
    }

    addVertex(p, n, c, m) {
      const nn = vec3Normalize(n);
      this.verts.push(
        p[0], p[1], p[2],
        nn[0], nn[1], nn[2],
        c[0], c[1], c[2],
        m[0], m[1], m[2], m[3]
      );
      return this.vertCount++;
    }

    addTri(a, b, c) {
      this.indices.push(a, b, c);
    }

    addQuad(a, b, c, d) {
      this.indices.push(a, b, c, a, c, d);
    }

    addDeformedSphere(opts) {
      const {
        center = [0, 0, 0],
        radius = [1, 1, 1],
        rot = [0, 0, 0],
        segU = 32,
        segV = 20,
        color = [1, 1, 1],
        mat = [0.7, 0.0, 0, 0.0],
        deform = null,
      } = opts;

      const rVec = Array.isArray(radius) ? radius : [radius, radius, radius];
      const base = this.vertCount;
      const grid = [];

      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const phi = v * Math.PI;
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        const row = [];
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const theta = u * Math.PI * 2;
          const nx = sinP * Math.cos(theta);
          const ny = cosP;
          const nz = sinP * Math.sin(theta);

          let lx = nx * rVec[0];
          let ly = ny * rVec[1];
          let lz = nz * rVec[2];

          if (deform) {
            const d = deform(lx, ly, lz, nx, ny, nz, u, v);
            lx += nx * d;
            ly += ny * d;
            lz += nz * d;
          }

          const rp = rotateEulerXYZ([lx, ly, lz], rot[0], rot[1], rot[2]);
          const rn = rotateEulerXYZ([nx / rVec[0], ny / rVec[1], nz / rVec[2]], rot[0], rot[1], rot[2]);
          const wp = [center[0] + rp[0], center[1] + rp[1], center[2] + rp[2]];
          row.push(this.addVertex(wp, rn, color, mat));
        }
        grid.push(row);
      }

      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = grid[iv][iu];
          const b = grid[iv + 1][iu];
          const c = grid[iv + 1][iu + 1];
          const d = grid[iv][iu + 1];
          this.addQuad(a, d, c, b);
        }
      }
      return base;
    }

    addLathe(opts) {
      // profile: array of [radius, y] from bottom to top
      const {
        center = [0, 0, 0],
        rot = [0, 0, 0],
        profile,
        segU = 32,
        color = [1, 1, 1],
        mat = [0.7, 0.0, 0, 0.0],
        radiusMod = null,
      } = opts;

      const rows = [];
      const nProf = profile.length;

      for (let ip = 0; ip < nProf; ip++) {
        const [rBase, yBase] = profile[ip];
        const prev = profile[Math.max(0, ip - 1)];
        const next = profile[Math.min(nProf - 1, ip + 1)];
        const dr = next[0] - prev[0];
        const dy = next[1] - prev[1];
        const nLen = Math.hypot(dr, dy) || 1;
        const nRad = dy / nLen;
        const nY = -dr / nLen;

        const row = [];
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const theta = u * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          let r = rBase;
          let y = yBase;
          if (radiusMod) {
            const mod = radiusMod(r, y, theta, ip / (nProf - 1));
            r = mod[0];
            y = mod[1];
          }

          const lp = [r * cosT, y, r * sinT];
          const ln = [nRad * cosT, nY, nRad * sinT];
          const rp = rotateEulerXYZ(lp, rot[0], rot[1], rot[2]);
          const rn = rotateEulerXYZ(ln, rot[0], rot[1], rot[2]);
          row.push(
            this.addVertex(
              [center[0] + rp[0], center[1] + rp[1], center[2] + rp[2]],
              rn,
              color,
              mat
            )
          );
        }
        rows.push(row);
      }

      for (let ip = 0; ip < nProf - 1; ip++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = rows[ip][iu];
          const b = rows[ip + 1][iu];
          const c = rows[ip + 1][iu + 1];
          const d = rows[ip][iu + 1];
          this.addQuad(a, b, c, d);
        }
      }
    }

    addTube(opts) {
      // points: array of { pos: [x,y,z], radius: r, scaleY?: sy }
      const {
        points,
        segR = 12,
        closedLoop = false,
        capStart = true,
        capEnd = true,
        color = [1, 1, 1],
        mat = [0.7, 0.0, 2, 0.0],
        scaleZ = 1.0,
      } = opts;

      const count = points.length;
      if (count < 2) return;

      const rings = [];
      let prevN = [0, 1, 0];

      for (let i = 0; i < count; i++) {
        const prevIdx = closedLoop ? (i - 1 + count) % count : Math.max(0, i - 1);
        const nextIdx = closedLoop ? (i + 1) % count : Math.min(count - 1, i + 1);
        const tangent = vec3Normalize(vec3Sub(points[nextIdx].pos, points[prevIdx].pos));

        if (Math.abs(vec3Dot(tangent, prevN)) > 0.95) {
          prevN = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        }
        const binorm = vec3Normalize(vec3Cross(tangent, prevN));
        const norm = vec3Normalize(vec3Cross(binorm, tangent));
        prevN = norm;

        const r = points[i].radius;
        const sy = points[i].scaleY !== undefined ? points[i].scaleY : 1.0;
        const ring = [];

        for (let ir = 0; ir <= segR; ir++) {
          const a = (ir / segR) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a) * sy;
          const dir = vec3Add(vec3Scale(norm, ca), vec3Scale(binorm, sa * scaleZ));
          const p = vec3Add(points[i].pos, vec3Scale(dir, r));
          ring.push(this.addVertex(p, dir, color, mat));
        }
        rings.push(ring);
      }

      const segCount = closedLoop ? count : count - 1;
      for (let i = 0; i < segCount; i++) {
        const r0 = rings[i];
        const r1 = rings[(i + 1) % count];
        for (let ir = 0; ir < segR; ir++) {
          this.addQuad(r0[ir], r1[ir], r1[ir + 1], r0[ir + 1]);
        }
      }

      if (!closedLoop && capStart) {
        const t = vec3Normalize(vec3Sub(points[0].pos, points[1].pos));
        const centerIdx = this.addVertex(points[0].pos, t, color, mat);
        for (let ir = 0; ir < segR; ir++) {
          this.addTri(centerIdx, rings[0][ir + 1], rings[0][ir]);
        }
      }

      if (!closedLoop && capEnd) {
        const last = count - 1;
        const t = vec3Normalize(vec3Sub(points[last].pos, points[last - 1].pos));
        const centerIdx = this.addVertex(points[last].pos, t, color, mat);
        for (let ir = 0; ir < segR; ir++) {
          this.addTri(centerIdx, rings[last][ir], rings[last][ir + 1]);
        }
      }
    }

    addRibbon(opts) {
      // points: array of { pos, width, thick, normal }
      const { points, color, mat } = opts;
      const n = points.length;
      if (n < 2) return;

      const rings = [];
      for (let i = 0; i < n; i++) {
        const pPrev = points[Math.max(0, i - 1)].pos;
        const pNext = points[Math.min(n - 1, i + 1)].pos;
        const tan = vec3Normalize(vec3Sub(pNext, pPrev));
        const nrm = vec3Normalize(points[i].normal);
        const side = vec3Normalize(vec3Cross(tan, nrm));
        const up = vec3Normalize(vec3Cross(side, tan));

        const hw = points[i].width * 0.5;
        const ht = points[i].thick * 0.5;
        const c = points[i].pos;

        // 4 corners around cross-section (top-left, top-right, bottom-right, bottom-left)
        const v0 = vec3Add(vec3Add(c, vec3Scale(side, -hw)), vec3Scale(up, ht));
        const v1 = vec3Add(vec3Add(c, vec3Scale(side, hw)), vec3Scale(up, ht));
        const v2 = vec3Add(vec3Add(c, vec3Scale(side, hw)), vec3Scale(up, -ht));
        const v3 = vec3Add(vec3Add(c, vec3Scale(side, -hw)), vec3Scale(up, -ht));

        rings.push([
          this.addVertex(v0, vec3Add(up, vec3Scale(side, -0.35)), color, mat),
          this.addVertex(v1, vec3Add(up, vec3Scale(side, 0.35)), color, mat),
          this.addVertex(v2, vec3Add(vec3Scale(up, -1), vec3Scale(side, 0.35)), color, mat),
          this.addVertex(v3, vec3Add(vec3Scale(up, -1), vec3Scale(side, -0.35)), color, mat),
        ]);
      }

      for (let i = 0; i < n - 1; i++) {
        const a = rings[i];
        const b = rings[i + 1];
        for (let k = 0; k < 4; k++) {
          const kn = (k + 1) % 4;
          this.addQuad(a[k], b[k], b[kn], a[kn]);
        }
      }
      // End cap
      const last = rings[n - 1];
      this.addQuad(last[0], last[1], last[2], last[3]);
    }

    build() {
      return {
        vertexData: new Float32Array(this.verts),
        indexData: new Uint32Array(this.indices),
        indexCount: this.indices.length,
      };
    }
  }

  // =========================================================================
  // Scene Construction
  // =========================================================================

  function buildGround(mb) {
    const rings = 44;
    const segs = 72;
    const maxR = 34.0;
    const snowColor = [0.95, 0.97, 1.0];
    const snowMat = [0.85, 0.0, 0, 0.0];

    const centerIdx = mb.addVertex(
      [0, groundHeight(0, 0), 0],
      groundNormal(0, 0),
      snowColor,
      snowMat
    );

    const ringIndices = [];
    for (let ir = 1; ir <= rings; ir++) {
      const t = ir / rings;
      const r = maxR * (t * t * 0.78 + t * 0.22);
      const row = [];
      for (let is = 0; is <= segs; is++) {
        const a = (is / segs) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = groundHeight(x, z);
        row.push(mb.addVertex([x, y, z], groundNormal(x, z), snowColor, snowMat));
      }
      ringIndices.push(row);
    }

    for (let is = 0; is < segs; is++) {
      mb.addTri(centerIdx, ringIndices[0][is + 1], ringIndices[0][is]);
    }

    for (let ir = 0; ir < rings - 1; ir++) {
      for (let is = 0; is < segs; is++) {
        const a = ringIndices[ir][is];
        const b = ringIndices[ir + 1][is];
        const c = ringIndices[ir + 1][is + 1];
        const d = ringIndices[ir][is + 1];
        mb.addQuad(a, d, c, b);
      }
    }
  }

  function buildSnowman(mb) {
    const baseY = groundHeight(0, 0);
    const snowColor = [0.96, 0.98, 1.0];
    const snowMat = [0.82, 0.0, 0, 0.0];

    // 1. Three Snowballs (Bottom, Middle, Head)
    const botCenter = [0, baseY + 0.66, 0];
    const midCenter = [0, baseY + 1.66, 0.02];
    const headCenter = [0, baseY + 2.48, 0.03];

    mb.addDeformedSphere({
      center: botCenter,
      radius: [0.86, 0.74, 0.86],
      segU: 36,
      segV: 24,
      color: snowColor,
      mat: snowMat,
      deform: (x, y, z) => smoothNoise3(x * 1.4, y * 1.4, z * 1.4) * 0.022,
    });

    mb.addDeformedSphere({
      center: midCenter,
      radius: [0.62, 0.56, 0.61],
      segU: 36,
      segV: 24,
      color: snowColor,
      mat: snowMat,
      deform: (x, y, z) => smoothNoise3(x * 1.8 + 3.1, y * 1.8, z * 1.8) * 0.017,
    });

    mb.addDeformedSphere({
      center: headCenter,
      radius: [0.44, 0.42, 0.43],
      segU: 36,
      segV: 24,
      color: snowColor,
      mat: snowMat,
      deform: (x, y, z) => smoothNoise3(x * 2.2 - 1.7, y * 2.2, z * 2.2) * 0.011,
    });

    // Subtle snow collar tucked around the base
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const rr = 0.64 + hash3(i, 1, 2) * 0.12;
      mb.addDeformedSphere({
        center: [Math.cos(a) * rr, baseY + 0.08, Math.sin(a) * rr],
        radius: [0.28, 0.14, 0.24],
        rot: [0, -a, 0],
        segU: 14,
        segV: 10,
        color: snowColor,
        mat: snowMat,
      });
    }

    // 2. Stone Eyes, Smile Pebbles, and Coal Buttons
    const stoneColor = [0.11, 0.12, 0.14];
    const stoneMat = [0.55, 0.04, 3, 0.0];

    function addPebble(pos, rad, seed) {
      mb.addDeformedSphere({
        center: pos,
        radius: rad,
        rot: [seed * 1.3, seed * 2.1, seed * 0.7],
        segU: 14,
        segV: 10,
        color: stoneColor,
        mat: stoneMat,
        deform: (x, y, z) => smoothNoise3(x * 16 + seed, y * 16, z * 16) * (rad[0] * 0.16),
      });
    }

    // Eyes
    const eyeAngles = [-0.36, 0.36];
    for (let i = 0; i < 2; i++) {
      const yaw = eyeAngles[i];
      const pitch = 0.22;
      const ex = headCenter[0] + Math.sin(yaw) * Math.cos(pitch) * 0.415;
      const ey = headCenter[1] + Math.sin(pitch) * 0.405;
      const ez = headCenter[2] + Math.cos(yaw) * Math.cos(pitch) * 0.415;
      addPebble([ex, ey, ez], [0.052, 0.056, 0.042], i * 4.2 + 1.1);
    }

    // Smiling mouth (7 small stones in a cheerful upward arc)
    const mouthCount = 7;
    for (let i = 0; i < mouthCount; i++) {
      const t = (i / (mouthCount - 1)) * 2 - 1; // -1 to 1
      const yaw = t * 0.44;
      const pitch = -0.34 + t * t * 0.16;
      const mx = headCenter[0] + Math.sin(yaw) * Math.cos(pitch) * 0.418;
      const my = headCenter[1] + Math.sin(pitch) * 0.405;
      const mz = headCenter[2] + Math.cos(yaw) * Math.cos(pitch) * 0.418;
      const s = 0.031 - Math.abs(t) * 0.005;
      addPebble([mx, my, mz], [s * 1.1, s, s * 0.85], i * 2.7 + 10.0);
    }

    // Three coal buttons on the middle snowball
    const buttonPitches = [0.28, -0.05, -0.38];
    for (let i = 0; i < buttonPitches.length; i++) {
      const pitch = buttonPitches[i];
      const bx = midCenter[0];
      const by = midCenter[1] + Math.sin(pitch) * 0.545;
      const bz = midCenter[2] + Math.cos(pitch) * 0.595;
      addPebble([bx, by, bz], [0.068, 0.064, 0.046], i * 5.3 + 22.0);
    }

    // 3. Carrot Nose (slightly curved, organic taper)
    const carrotColor = [0.95, 0.36, 0.06];
    const carrotMat = [0.62, 0.0, 4, 0.0];
    const nosePoints = [];
    const noseSteps = 12;
    for (let i = 0; i <= noseSteps; i++) {
      const t = i / noseSteps;
      const len = 0.43;
      const r = 0.068 * Math.pow(1 - t * 0.86, 0.92) + Math.sin(t * 24) * 0.0022;
      nosePoints.push({
        pos: [
          headCenter[0] + t * t * 0.018,
          headCenter[1] - 0.01 + t * 0.025 - t * t * 0.015,
          headCenter[2] + 0.37 + t * len,
        ],
        radius: Math.max(0.008, r),
      });
    }
    mb.addTube({
      points: nosePoints,
      segR: 16,
      capStart: true,
      capEnd: true,
      color: carrotColor,
      mat: carrotMat,
    });

    // 4. Red Scarf (neck wrap + knot + 2 flowing tails + fringes)
    const scarfColor = [0.78, 0.09, 0.11];
    const scarfMat = [0.88, 0.0, 1, 0.0];
    const fringeColor = [0.86, 0.78, 0.65];
    const neckY = baseY + 2.11;

    // Neck wrap ring (thick cozy loop)
    const neckPts = [];
    const neckSegs = 32;
    for (let i = 0; i < neckSegs; i++) {
      const a = (i / neckSegs) * Math.PI * 2;
      const r = 0.43 + Math.sin(a * 3.0) * 0.012;
      const y = neckY + Math.cos(a * 2.0) * 0.018;
      neckPts.push({
        pos: [Math.cos(a) * r, y, 0.02 + Math.sin(a) * r],
        radius: 0.098 + Math.sin(a * 5.0) * 0.006,
        scaleY: 1.18,
      });
    }
    mb.addTube({
      points: neckPts,
      segR: 14,
      closedLoop: true,
      color: scarfColor,
      mat: scarfMat,
    });

    // Knot on front-left side of snowman (viewer's right-front)
    const knotPos = [0.23, neckY - 0.03, 0.44];
    mb.addDeformedSphere({
      center: knotPos,
      radius: [0.13, 0.11, 0.11],
      rot: [0.2, 0.5, -0.3],
      segU: 16,
      segV: 12,
      color: scarfColor,
      mat: scarfMat,
      deform: (x, y, z) => smoothNoise3(x * 10, y * 10, z * 10) * 0.008,
    });

    // Tail 1 (longer, draping gracefully over front-right of torso)
    const tail1 = [
      { pos: [0.22, neckY - 0.04, 0.46], width: 0.17, thick: 0.042, normal: [0.35, 0.15, 0.92] },
      { pos: [0.29, neckY - 0.22, 0.59], width: 0.19, thick: 0.038, normal: [0.45, 0.18, 0.87] },
      { pos: [0.35, neckY - 0.44, 0.65], width: 0.21, thick: 0.034, normal: [0.5, 0.05, 0.86] },
      { pos: [0.39, neckY - 0.66, 0.64], width: 0.22, thick: 0.032, normal: [0.52, -0.08, 0.85] },
      { pos: [0.44, neckY - 0.85, 0.60], width: 0.23, thick: 0.030, normal: [0.55, -0.1, 0.82] },
    ];
    mb.addRibbon({ points: tail1, color: scarfColor, mat: scarfMat });

    // Tail 2 (shorter, fluttering outward slightly)
    const tail2 = [
      { pos: [0.25, neckY - 0.05, 0.44], width: 0.16, thick: 0.040, normal: [0.55, 0.1, 0.82] },
      { pos: [0.38, neckY - 0.19, 0.50], width: 0.18, thick: 0.036, normal: [0.68, 0.12, 0.72] },
      { pos: [0.51, neckY - 0.35, 0.52], width: 0.19, thick: 0.032, normal: [0.74, 0.05, 0.67] },
      { pos: [0.60, neckY - 0.50, 0.50], width: 0.20, thick: 0.030, normal: [0.78, -0.05, 0.62] },
    ];
    mb.addRibbon({ points: tail2, color: scarfColor, mat: scarfMat });

    // Fringes at the end of both scarf tails
    function addFringes(endPos, prevPos, sideVec, count) {
      const dir = vec3Normalize(vec3Sub(endPos, prevPos));
      for (let i = 0; i < count; i++) {
        const u = (i / (count - 1)) - 0.5;
        const p0 = vec3Add(endPos, vec3Scale(sideVec, u * 0.19));
        const p1 = vec3Add(p0, vec3Scale(dir, 0.095));
        mb.addTube({
          points: [
            { pos: p0, radius: 0.011 },
            { pos: p1, radius: 0.008 },
          ],
          segR: 6,
          color: fringeColor,
          mat: scarfMat,
        });
      }
    }
    addFringes(tail1[4].pos, tail1[3].pos, vec3Normalize([0.82, 0.05, -0.55]), 6);
    addFringes(tail2[3].pos, tail2[2].pos, vec3Normalize([0.62, 0.08, -0.78]), 5);

    // 5. Black Top Hat (jauntily tilted, red band, snow dusting on top)
    const hatCenter = [headCenter[0] - 0.03, headCenter[1] + 0.35, headCenter[2] - 0.01];
    const hatRot = [-0.07, 0.1, 0.13];
    const hatColor = [0.07, 0.075, 0.09];
    const hatMat = [0.78, 0.02, 8, 0.0];

    // Hat body (brim + slightly flared crown)
    mb.addLathe({
      center: hatCenter,
      rot: hatRot,
      segU: 40,
      color: hatColor,
      mat: hatMat,
      profile: [
        [0.0, 0.0],
        [0.33, 0.0],
        [0.54, 0.02],
        [0.58, 0.045],
        [0.57, 0.075],
        [0.52, 0.072],
        [0.345, 0.055],
        [0.335, 0.07],
        [0.345, 0.22],
        [0.365, 0.42],
        [0.382, 0.56],
        [0.365, 0.585],
        [0.0, 0.59],
      ],
    });

    // Red hat ribbon band
    mb.addLathe({
      center: hatCenter,
      rot: hatRot,
      segU: 40,
      color: [0.78, 0.1, 0.12],
      mat: scarfMat,
      profile: [
        [0.348, 0.058],
        [0.355, 0.165],
        [0.342, 0.168],
      ],
    });

    // Soft snow pillow resting on top of the hat
    const snowTopOffset = rotateEulerXYZ([0.02, 0.595, -0.01], hatRot[0], hatRot[1], hatRot[2]);
    mb.addDeformedSphere({
      center: vec3Add(hatCenter, snowTopOffset),
      radius: [0.33, 0.075, 0.32],
      rot: hatRot,
      segU: 24,
      segV: 12,
      color: snowColor,
      mat: snowMat,
      deform: (x, y, z) => smoothNoise3(x * 5, y * 5, z * 5) * 0.018,
    });

    // 6. Branch Arms (left raised warmly, right reaching outward/slightly down)
    const woodColor = [0.29, 0.19, 0.12];
    const woodMat = [0.88, 0.0, 2, 0.0];

    function addBranch(pts, baseR, tipR) {
      const tubePts = pts.map((p, i) => {
        const t = i / (pts.length - 1);
        return { pos: p, radius: baseR * (1 - t) + tipR * t };
      });
      mb.addTube({
        points: tubePts,
        segR: 10,
        capStart: true,
        capEnd: true,
        color: woodColor,
        mat: woodMat,
      });
    }

    // Left arm (viewer's left: -X, raised cheerfully)
    const l0 = [-0.52, midCenter[1] + 0.16, 0.06];
    const l1 = [-0.95, midCenter[1] + 0.34, 0.15];
    const l2 = [-1.34, midCenter[1] + 0.58, 0.24];
    const l3 = [-1.62, midCenter[1] + 0.78, 0.28];
    addBranch([l0, l1, l2, l3], 0.044, 0.016);
    // Twigs on left arm
    addBranch([l2, [-1.48, midCenter[1] + 0.84, 0.20], [-1.55, midCenter[1] + 0.98, 0.18]], 0.022, 0.008);
    addBranch([l2, [-1.56, midCenter[1] + 0.54, 0.36], [-1.72, midCenter[1] + 0.56, 0.42]], 0.020, 0.008);
    addBranch([l1, [-1.05, midCenter[1] + 0.52, 0.06]], 0.018, 0.008);

    // Right arm (viewer's right: +X, gesturing gently toward the lantern)
    const r0 = [0.52, midCenter[1] + 0.14, 0.08];
    const r1 = [0.96, midCenter[1] + 0.18, 0.22];
    const r2 = [1.35, midCenter[1] + 0.12, 0.38];
    const r3 = [1.62, midCenter[1] + 0.16, 0.48];
    addBranch([r0, r1, r2, r3], 0.044, 0.016);
    // Twigs on right arm
    addBranch([r2, [1.54, midCenter[1] + 0.30, 0.34], [1.66, midCenter[1] + 0.41, 0.32]], 0.022, 0.008);
    addBranch([r2, [1.50, midCenter[1] - 0.03, 0.49], [1.62, midCenter[1] - 0.10, 0.56]], 0.020, 0.008);
    addBranch([r1, [1.08, midCenter[1] + 0.33, 0.18]], 0.018, 0.008);
  }

  function buildFirTree(mb, tx, tz, scale, seed) {
    const baseY = groundHeight(tx, tz) - 0.06;
    const trunkColor = [0.27, 0.18, 0.12];
    const trunkMat = [0.9, 0.0, 2, 0.0];
    const pineColor = [0.09, 0.25, 0.15];
    const pineMat = [0.85, 0.0, 5, 0.0];
    const snowColor = [0.95, 0.97, 1.0];
    const snowMat = [0.82, 0.0, 0, 0.0];

    // Trunk
    mb.addLathe({
      center: [tx, baseY, tz],
      segU: 16,
      color: trunkColor,
      mat: trunkMat,
      profile: [
        [0.24 * scale, 0.0],
        [0.19 * scale, 0.65 * scale],
        [0.14 * scale, 1.8 * scale],
        [0.06 * scale, 3.6 * scale],
        [0.0, 4.1 * scale],
      ],
    });

    // 7 layered bough tiers + matching snow caps
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const yBottom = baseY + (0.58 + t * 2.95) * scale;
      const tierH = (1.18 - t * 0.42) * scale;
      const maxR = (1.35 * (1 - t * 0.72) + 0.12) * scale;
      const lobes = 9 - Math.floor(t * 3);
      const phase = seed + i * 1.15;

      // Green pine tier (scalloped skirt with drooping branch tips)
      mb.addLathe({
        center: [tx, yBottom, tz],
        segU: 40,
        color: [
          pineColor[0] * (0.88 + t * 0.22),
          pineColor[1] * (0.88 + t * 0.22),
          pineColor[2] * (0.9 + t * 0.18),
        ],
        mat: pineMat,
        profile: [
          [maxR * 0.18, 0.08 * scale],
          [maxR * 0.94, -0.08 * scale],
          [maxR * 1.0, 0.02 * scale],
          [maxR * 0.62, tierH * 0.45],
          [maxR * 0.24, tierH * 0.85],
          [0.0, tierH],
        ],
        radiusMod: (r, y, theta, p) => {
          const wave = Math.sin(theta * lobes + phase) * 0.15 + Math.cos(theta * (lobes * 2) - phase) * 0.04;
          const droop = (1 - p) * Math.sin(theta * lobes + phase) * 0.055 * scale;
          return [r * (1 + wave * (1 - p * 0.6)), y - droop];
        },
      });

      // Snow blanket resting atop each pine tier
      const snowLift = 0.045 * scale;
      mb.addLathe({
        center: [tx, yBottom + snowLift, tz],
        segU: 40,
        color: snowColor,
        mat: snowMat,
        profile: [
          [maxR * 0.86, 0.02 * scale],
          [maxR * 0.93, 0.07 * scale],
          [maxR * 0.60, tierH * 0.48],
          [maxR * 0.24, tierH * 0.86],
          [0.0, tierH + 0.03 * scale],
        ],
        radiusMod: (r, y, theta, p) => {
          const wave = Math.sin(theta * lobes + phase) * 0.14 + Math.cos(theta * (lobes * 2) - phase) * 0.03;
          const droop = (1 - p) * Math.sin(theta * lobes + phase) * 0.048 * scale;
          return [r * (1 + wave * (1 - p * 0.55)), y - droop];
        },
      });
    }
  }

  function buildLantern(mb, lx, lz) {
    const baseY = groundHeight(lx, lz) - 0.01;
    const metalColor = [0.16, 0.14, 0.13];
    const metalMat = [0.42, 0.78, 6, 0.0];
    const glassColor = [1.0, 0.74, 0.34];
    const glassMat = [0.22, 0.0, 7, 1.85];
    const flameColor = [1.0, 0.92, 0.68];
    const flameMat = [0.1, 0.0, 7, 3.8];
    const snowColor = [0.95, 0.97, 1.0];
    const snowMat = [0.82, 0.0, 0, 0.0];

    // Base plinth
    mb.addLathe({
      center: [lx, baseY, lz],
      segU: 8,
      color: metalColor,
      mat: metalMat,
      profile: [
        [0.0, 0.0],
        [0.21, 0.0],
        [0.21, 0.045],
        [0.175, 0.075],
        [0.16, 0.115],
        [0.0, 0.115],
      ],
    });

    // Inner glowing glass core
    mb.addLathe({
      center: [lx, baseY + 0.115, lz],
      segU: 16,
      color: glassColor,
      mat: glassMat,
      profile: [
        [0.115, 0.0],
        [0.135, 0.16],
        [0.13, 0.28],
        [0.0, 0.28],
      ],
    });

    // Bright flame kernel inside
    mb.addDeformedSphere({
      center: [lx, baseY + 0.23, lz],
      radius: [0.042, 0.072, 0.042],
      segU: 12,
      segV: 10,
      color: flameColor,
      mat: flameMat,
    });

    // 4 Corner metal frame pillars
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const p0 = [lx + Math.cos(a) * 0.145, baseY + 0.10, lz + Math.sin(a) * 0.145];
      const p1 = [lx + Math.cos(a) * 0.168, baseY + 0.40, lz + Math.sin(a) * 0.168];
      mb.addTube({
        points: [
          { pos: p0, radius: 0.015 },
          { pos: p1, radius: 0.015 },
        ],
        segR: 8,
        color: metalColor,
        mat: metalMat,
      });
    }

    // Roof cap & chimney
    mb.addLathe({
      center: [lx, baseY + 0.385, lz],
      segU: 8,
      color: metalColor,
      mat: metalMat,
      profile: [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.24, 0.025],
        [0.17, 0.095],
        [0.09, 0.145],
        [0.095, 0.185],
        [0.055, 0.21],
        [0.0, 0.215],
      ],
    });

    // Carry handle ring on top
    const handlePts = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      handlePts.push({
        pos: [
          lx + Math.cos(a) * 0.075,
          baseY + 0.59 + Math.sin(a) * 0.085,
          lz,
        ],
        radius: 0.011,
      });
    }
    mb.addTube({
      points: handlePts,
      segR: 8,
      color: metalColor,
      mat: metalMat,
    });

    // Light snow dusting on the lantern roof
    mb.addLathe({
      center: [lx, baseY + 0.415, lz],
      segU: 16,
      color: snowColor,
      mat: snowMat,
      profile: [
        [0.22, 0.0],
        [0.18, 0.045],
        [0.10, 0.10],
        [0.085, 0.105],
      ],
    });

    return [lx, baseY + 0.25, lz];
  }

  function buildSnowflakes(count) {
    // Small 3D octahedra for crisp falling snow crystals
    const verts = [];
    const indices = [];
    const octaVerts = [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, 0, -1],
      [0, -1, 0],
    ];
    const octaTris = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
    ];

    for (let i = 0; i < count; i++) {
      const angle = hash3(i, 1.3, 2.7) * Math.PI * 2;
      const dist = Math.sqrt(hash3(i, 4.1, 8.9)) * 11.5;
      const cx = Math.cos(angle) * dist;
      const cz = Math.sin(angle) * dist;
      const cy = hash3(i, 7.2, 3.4) * 9.5;
      const size = 0.016 + hash3(i, 9.1, 5.6) * 0.022;
      const speed = 0.55 + hash3(i, 2.2, 6.8) * 0.65;
      const phase = hash3(i, 5.5, 1.9) * Math.PI * 2;
      const sway = 0.25 + hash3(i, 8.3, 4.4) * 0.45;

      const base = i * 6;
      for (let v = 0; v < 6; v++) {
        verts.push(
          octaVerts[v][0] * size,
          octaVerts[v][1] * size,
          octaVerts[v][2] * size,
          cx, cy, cz,
          speed, phase, sway, size
        );
      }
      for (let t = 0; t < 8; t++) {
        indices.push(base + octaTris[t][0], base + octaTris[t][1], base + octaTris[t][2]);
      }
    }

    return {
      vertexData: new Float32Array(verts),
      indexData: new Uint32Array(indices),
      indexCount: indices.length,
    };
  }

  // Assemble the full scene
  const mb = new MeshBuilder();
  buildGround(mb);
  buildSnowman(mb);
  buildFirTree(mb, -2.15, -1.15, 1.02, 0.7);
  buildFirTree(mb, 3.15, -3.65, 0.76, 2.4);
  buildFirTree(mb, -4.85, -4.40, 0.88, 4.1);
  const lanternLightPos = buildLantern(mb, 1.24, 0.72);
  const sceneMesh = mb.build();
  const snowMesh = buildSnowflakes(360);

  // =========================================================================
  // GPU Buffers
  // =========================================================================

  function createBuffer(data, usage) {
    const buf = device.createBuffer({
      size: (data.byteLength + 3) & ~3,
      usage,
      mappedAtCreation: true,
    });
    if (data instanceof Float32Array) {
      new Float32Array(buf.getMappedRange()).set(data);
    } else {
      new Uint32Array(buf.getMappedRange()).set(data);
    }
    buf.unmap();
    return buf;
  }

  const sceneVB = createBuffer(sceneMesh.vertexData, GPUBufferUsage.VERTEX);
  const sceneIB = createBuffer(sceneMesh.indexData, GPUBufferUsage.INDEX);
  const snowVB = createBuffer(snowMesh.vertexData, GPUBufferUsage.VERTEX);
  const snowIB = createBuffer(snowMesh.indexData, GPUBufferUsage.INDEX);

  // Uniform buffer: 3 mat4 (192B) + 6 vec4 (96B) = 288 bytes
  const UNIFORM_SIZE = 288;
  const uniformData = new Float32Array(UNIFORM_SIZE / 4);
  const uniformBuffer = device.createBuffer({
    size: UNIFORM_SIZE,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });

  // Shadow map resources
  const SHADOW_SIZE = 2048;
  const shadowTexture = device.createTexture({
    size: [SHADOW_SIZE, SHADOW_SIZE],
    format: 'depth32float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  });
  const shadowView = shadowTexture.createView();
  const shadowSampler = device.createSampler({
    compare: 'less',
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge',
  });

  // =========================================================================
  // WGSL Shaders
  // =========================================================================

  const commonUniformWGSL = /* wgsl */ `
    struct Uniforms {
      viewProj : mat4x4<f32>,
      invViewProj : mat4x4<f32>,
      lightViewProj : mat4x4<f32>,
      cameraPos : vec4<f32>,
      sunDir : vec4<f32>,
      sunColor : vec4<f32>,
      lanternPos : vec4<f32>,
      lanternColor : vec4<f32>,
      fogColor : vec4<f32>,
    };
  `;

  const shadowWGSL = /* wgsl */ `
    ${commonUniformWGSL}
    @group(0) @binding(0) var<uniform> u : Uniforms;

    @vertex
    fn vsMain(@location(0) pos : vec3<f32>) -> @builtin(position) vec4<f32> {
      return u.lightViewProj * vec4<f32>(pos, 1.0);
    }
  `;

  const skyWGSL = /* wgsl */ `
    ${commonUniformWGSL}
    @group(0) @binding(0) var<uniform> u : Uniforms;

    struct SkyVSOut {
      @builtin(position) pos : vec4<f32>,
      @location(0) ndc : vec2<f32>,
    };

    @vertex
    fn vsMain(@builtin(vertex_index) vid : u32) -> SkyVSOut {
      var pts = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>( 3.0, -1.0),
        vec2<f32>(-1.0,  3.0)
      );
      var res : SkyVSOut;
      res.pos = vec4<f32>(pts[vid], 0.9999, 1.0);
      res.ndc = pts[vid];
      return res;
    }

    fn hash31(p : vec3<f32>) -> f32 {
      var q = fract(p * 0.1031);
      q = q + vec3<f32>(dot(q, q.yzx + vec3<f32>(33.33)));
      return fract((q.x + q.y) * q.z);
    }

    fn acesToneMap(c : vec3<f32>) -> vec3<f32> {
      let a = 2.51;
      let b = 0.03;
      let cc = 2.43;
      let d = 0.59;
      let e = 0.14;
      return clamp((c * (a * c + b)) / (c * (cc * c + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
    }

    @fragment
    fn fsMain(v : SkyVSOut) -> @location(0) vec4<f32> {
      let pNear = u.invViewProj * vec4<f32>(v.ndc, 0.0, 1.0);
      let pFar = u.invViewProj * vec4<f32>(v.ndc, 1.0, 1.0);
      let dir = normalize(pFar.xyz / pFar.w - pNear.xyz / pNear.w);

      let elev = clamp(dir.y, -0.2, 1.0);
      let horizon = u.fogColor.rgb;
      let midSky = vec3<f32>(0.12, 0.20, 0.39);
      let zenith = vec3<f32>(0.035, 0.065, 0.165);

      var sky = mix(horizon, midSky, smoothstep(0.0, 0.28, elev));
      sky = mix(sky, zenith, smoothstep(0.22, 0.85, elev));

      // Warm twilight band near horizon
      let sunDir = normalize(u.sunDir.xyz);
      let sunDot = max(dot(dir, sunDir), 0.0);
      let twilight = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 4.0) * (0.35 + 0.65 * pow(sunDot, 2.0));
      sky = sky + vec3<f32>(0.36, 0.22, 0.20) * twilight * 0.55;

      // Soft winter moon / low sun halo
      let halo = pow(sunDot, 16.0) * 0.35 + pow(sunDot, 180.0) * 0.9;
      let disc = smoothstep(0.9991, 0.99965, sunDot) * 1.4;
      sky = sky + vec3<f32>(1.0, 0.95, 0.88) * (halo + disc);

      // Subtle twinkling stars in upper sky
      if (dir.y > 0.06) {
        let grid = floor(dir * 190.0);
        let rnd = hash31(grid);
        if (rnd > 0.9945) {
          let twinkle = 0.55 + 0.45 * sin(u.cameraPos.w * (2.0 + fract(rnd * 73.1) * 3.5) + rnd * 120.0);
          let starMask = smoothstep(0.06, 0.35, dir.y);
          sky = sky + vec3<f32>(0.85, 0.92, 1.0) * starMask * twinkle * 0.95;
        }
      }

      let mapped = acesToneMap(sky);
      return vec4<f32>(pow(mapped, vec3<f32>(1.0 / 2.2)), 1.0);
    }
  `;

  const mainWGSL = /* wgsl */ `
    ${commonUniformWGSL}
    @group(0) @binding(0) var<uniform> u : Uniforms;
    @group(0) @binding(1) var shadowMap : texture_depth_2d;
    @group(0) @binding(2) var shadowSampler : sampler_comparison;

    struct VSIn {
      @location(0) pos : vec3<f32>,
      @location(1) norm : vec3<f32>,
      @location(2) col : vec3<f32>,
      @location(3) mat : vec4<f32>,
    };

    struct VSOut {
      @builtin(position) clipPos : vec4<f32>,
      @location(0) worldPos : vec3<f32>,
      @location(1) worldNorm : vec3<f32>,
      @location(2) col : vec3<f32>,
      @location(3) mat : vec4<f32>,
    };

    @vertex
    fn vsMain(v : VSIn) -> VSOut {
      var res : VSOut;
      res.clipPos = u.viewProj * vec4<f32>(v.pos, 1.0);
      res.worldPos = v.pos;
      res.worldNorm = normalize(v.norm);
      res.col = v.col;
      res.mat = v.mat;
      return res;
    }

    fn hash31(p : vec3<f32>) -> f32 {
      var q = fract(p * 0.1031);
      q = q + vec3<f32>(dot(q, q.yzx + vec3<f32>(33.33)));
      return fract((q.x + q.y) * q.z);
    }

    fn noise3(p : vec3<f32>) -> f32 {
      let i = floor(p);
      let f = fract(p);
      let u3 = f * f * (vec3<f32>(3.0) - 2.0 * f);

      let n000 = hash31(i + vec3<f32>(0.0, 0.0, 0.0));
      let n100 = hash31(i + vec3<f32>(1.0, 0.0, 0.0));
      let n010 = hash31(i + vec3<f32>(0.0, 1.0, 0.0));
      let n110 = hash31(i + vec3<f32>(1.0, 1.0, 0.0));
      let n001 = hash31(i + vec3<f32>(0.0, 0.0, 1.0));
      let n101 = hash31(i + vec3<f32>(1.0, 0.0, 1.0));
      let n011 = hash31(i + vec3<f32>(0.0, 1.0, 1.0));
      let n111 = hash31(i + vec3<f32>(1.0, 1.0, 1.0));

      let nx00 = mix(n000, n100, u3.x);
      let nx10 = mix(n010, n110, u3.x);
      let nx01 = mix(n001, n101, u3.x);
      let nx11 = mix(n011, n111, u3.x);
      let nxy0 = mix(nx00, nx10, u3.y);
      let nxy1 = mix(nx01, nx11, u3.y);
      return mix(nxy0, nxy1, u3.z);
    }

    fn fbm3(p : vec3<f32>) -> f32 {
      var val = 0.0;
      var amp = 0.5;
      var freq = p;
      for (var i = 0; i < 3; i = i + 1) {
        val = val + amp * noise3(freq);
        freq = freq * 2.07 + vec3<f32>(13.1, 7.7, 5.3);
        amp = amp * 0.5;
      }
      return val;
    }

    fn sampleShadowPCF(worldPos : vec3<f32>, N : vec3<f32>, L : vec3<f32>) -> f32 {
      let sc = u.lightViewProj * vec4<f32>(worldPos + N * 0.015, 1.0);
      let ndc = sc.xyz / sc.w;
      let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
      let inBounds =
        uv.x >= 0.002 && uv.x <= 0.998 &&
        uv.y >= 0.002 && uv.y <= 0.998 &&
        ndc.z >= 0.0 && ndc.z <= 1.0;

      let bias = max(0.0010, 0.0032 * (1.0 - max(dot(N, L), 0.0)));
      let cmpDepth = clamp(ndc.z - bias, 0.0, 1.0);
      let texel = 1.0 / 2048.0;

      var acc = 0.0;
      for (var oy = -1; oy <= 1; oy = oy + 1) {
        for (var ox = -1; ox <= 1; ox = ox + 1) {
          let suv = clamp(uv + vec2<f32>(f32(ox), f32(oy)) * texel * 1.35, vec2<f32>(0.0), vec2<f32>(1.0));
          acc = acc + textureSampleCompare(shadowMap, shadowSampler, suv, cmpDepth);
        }
      }
      let pcf = acc / 9.0;
      return select(1.0, pcf, inBounds);
    }

    fn acesToneMap(c : vec3<f32>) -> vec3<f32> {
      let a = 2.51;
      let b = 0.03;
      let cc = 2.43;
      let d = 0.59;
      let e = 0.14;
      return clamp((c * (a * c + b)) / (c * (cc * c + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
    }

    @fragment
    fn fsMain(v : VSOut, @builtin(front_facing) isFront : bool) -> @location(0) vec4<f32> {
      let baseN = normalize(v.worldNorm);
      var N = select(-baseN, baseN, isFront);
      let V = normalize(u.cameraPos.xyz - v.worldPos);
      let P = v.worldPos;

      var albedo = v.col;
      var rough = v.mat.x;
      let metal = v.mat.y;
      let mType = i32(round(v.mat.z));
      var emissive = v.mat.w;

      let nFine = fbm3(P * 5.5);
      let nMicro = noise3(P * 26.0);
      var sparkle = 0.0;
      var sheen = 0.0;

      if (mType == 0) {
        // Snow: subtle blue variation + soft micro-grain + ice crystal glints
        albedo = mix(vec3<f32>(0.90, 0.95, 1.0), vec3<f32>(1.0, 0.99, 0.98), nFine);
        rough = clamp(0.76 + (nMicro - 0.5) * 0.18, 0.45, 0.95);
        let glintCell = floor(P * 42.0);
        let rnd = hash31(glintCell + floor(V * 7.0));
        sparkle = smoothstep(0.986, 0.999, rnd) * max(dot(N, normalize(u.sunDir.xyz)), 0.15);
      } else if (mType == 1) {
        // Scarf fabric: cozy knit texture + subtle festive cream stripe accent
        let knit = sin(P.x * 95.0) * sin(P.y * 95.0 + P.z * 70.0) * 0.5 + 0.5;
        let stripe = smoothstep(0.84, 0.92, abs(sin((P.y + P.x * 0.45) * 28.0)));
        albedo = mix(albedo, vec3<f32>(0.95, 0.87, 0.72), stripe * 0.35);
        albedo = albedo * (0.88 + knit * 0.22);
        rough = 0.92;
        sheen = 0.28;
      } else if (mType == 2) {
        // Wood / Bark
        let bark = fbm3(vec3<f32>(P.x * 16.0, P.y * 4.5, P.z * 16.0));
        albedo = albedo * (0.68 + bark * 0.62);
        rough = 0.90;
      } else if (mType == 3) {
        // Stone / Coal
        let grain = fbm3(P * 24.0);
        albedo = albedo * (0.72 + grain * 0.55);
        rough = 0.52 + grain * 0.28;
      } else if (mType == 4) {
        // Carrot with subtle horizontal rings
        let rings = sin(P.z * 90.0 + nFine * 4.0) * 0.5 + 0.5;
        albedo = mix(albedo * 0.76, albedo * 1.08, rings);
        rough = 0.58;
      } else if (mType == 5) {
        // Pine needles with light frost on upward edges
        let needles = fbm3(P * 18.0);
        albedo = albedo * (0.75 + needles * 0.5);
        let frost = smoothstep(0.45, 0.88, N.y) * smoothstep(0.35, 0.75, nFine);
        albedo = mix(albedo, vec3<f32>(0.88, 0.94, 1.0), frost * 0.42);
        rough = 0.86;
      } else if (mType == 6) {
        // Lantern dark bronze metal
        albedo = albedo * (0.85 + nMicro * 0.25);
        rough = 0.38;
      } else if (mType == 7) {
        // Lantern glowing glass / flame with warm vertical gradient and flicker
        let flicker = u.lanternPos.w;
        emissive = emissive * flicker;
      } else if (mType == 8) {
        // Black felt top hat
        albedo = albedo * (0.88 + nMicro * 0.24);
        rough = 0.82;
        sheen = 0.22;
      }

      // Directional sunlight / winter twilight key light
      let L = normalize(u.sunDir.xyz);
      let H = normalize(L + V);
      let NdotL = dot(N, L);
      let shadow = sampleShadowPCF(P, N, L);

      // Soft wrap diffuse for snow subsurface feel
      let wrap = select(0.08, 0.28, mType == 0);
      let diff = clamp((NdotL + wrap) / (1.0 + wrap), 0.0, 1.0);
      let specPow = mix(96.0, 10.0, rough * rough);
      let specNorm = (specPow + 2.0) / 8.0;
      let F0 = mix(vec3<f32>(0.04), albedo, metal);
      let fresnel = F0 + (vec3<f32>(1.0) - F0) * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      let spec = pow(max(dot(N, H), 0.0), specPow) * specNorm * max(NdotL, 0.0);

      let sunCol = u.sunColor.rgb * u.sunColor.w;
      let kd = (vec3<f32>(1.0) - fresnel) * (1.0 - metal);
      var color = (kd * albedo * diff + fresnel * spec * (1.0 - rough * 0.55)) * sunCol * shadow;

      // Snow sparkle glints
      color = color + vec3<f32>(1.0, 0.98, 0.95) * sparkle * shadow * 1.35;

      // Warm lantern point light
      let toLantern = u.lanternPos.xyz - P;
      let lDist = length(toLantern);
      let lDir = toLantern / max(lDist, 0.0001);
      let lAtten = 1.0 / (1.0 + 0.55 * lDist + 0.42 * lDist * lDist);
      let lDiff = clamp((dot(N, lDir) + wrap) / (1.0 + wrap), 0.0, 1.0);
      let lH = normalize(lDir + V);
      let lSpec = pow(max(dot(N, lH), 0.0), specPow) * specNorm * max(dot(N, lDir), 0.0);
      let lCol = u.lanternColor.rgb * u.lanternPos.w * 2.45;
      color = color + (kd * albedo * lDiff + fresnel * lSpec * 0.65) * lCol * lAtten;

      // Hemisphere ambient lighting (cool winter sky + soft snow bounce)
      let skyAmb = vec3<f32>(0.24, 0.36, 0.62);
      let groundAmb = vec3<f32>(0.18, 0.22, 0.30);
      let hemi = mix(groundAmb, skyAmb, N.y * 0.5 + 0.5);

      // Gentle grounding AO near snowman & tree bases
      let ao = 0.72 + 0.28 * smoothstep(-0.1, 0.85, P.y);
      color = color + albedo * hemi * ao * (1.0 - metal * 0.55);

      // Fabric sheen rim light (scarf & hat)
      if (sheen > 0.0) {
        let rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        color = color + (albedo + vec3<f32>(0.25)) * rim * sheen * (0.45 + 0.55 * shadow);
      }

      // Cool icy rim on snowballs to separate silhouette cleanly
      if (mType == 0) {
        let snowRim = pow(1.0 - max(dot(N, V), 0.0), 3.5);
        color = color + vec3<f32>(0.35, 0.52, 0.82) * snowRim * 0.22;
      }

      // Emissive contribution (lantern glass & flame)
      color = color + albedo * emissive;

      // Distance atmospheric fog blending into horizon
      let camDist = length(u.cameraPos.xyz - P);
      let fogFactor = 1.0 - exp(-pow(camDist * u.fogColor.w, 2.0));
      color = mix(color, u.fogColor.rgb, clamp(fogFactor, 0.0, 0.96));

      let mapped = acesToneMap(color);
      return vec4<f32>(pow(mapped, vec3<f32>(1.0 / 2.2)), 1.0);
    }
  `;

  const snowWGSL = /* wgsl */ `
    ${commonUniformWGSL}
    @group(0) @binding(0) var<uniform> u : Uniforms;

    struct SnowVSIn {
      @location(0) localPos : vec3<f32>,
      @location(1) origin : vec3<f32>,
      @location(2) params : vec4<f32>, // x: speed, y: phase, z: sway, w: size
    };

    struct SnowVSOut {
      @builtin(position) clipPos : vec4<f32>,
      @location(0) worldPos : vec3<f32>,
    };

    @vertex
    fn vsMain(v : SnowVSIn) -> SnowVSOut {
      let t = u.cameraPos.w;
      let speed = v.params.x;
      let phase = v.params.y;
      let sway = v.params.z;

      let heightSpan = 9.5;
      let y = heightSpan - ((v.origin.y + t * speed) - floor((v.origin.y + t * speed) / heightSpan) * heightSpan) - 0.5;
      let x = v.origin.x + sin(t * 0.85 + phase) * sway;
      let z = v.origin.z + cos(t * 0.72 + phase * 1.3) * sway;

      let wp = vec3<f32>(x, y, z) + v.localPos;
      var res : SnowVSOut;
      res.clipPos = u.viewProj * vec4<f32>(wp, 1.0);
      res.worldPos = wp;
      return res;
    }

    @fragment
    fn fsMain(v : SnowVSOut) -> @location(0) vec4<f32> {
      let dLantern = length(u.lanternPos.xyz - v.worldPos);
      let warm = 1.0 / (1.0 + 0.6 * dLantern * dLantern);
      let col = vec3<f32>(0.88, 0.94, 1.0) + u.lanternColor.rgb * warm * 0.85;
      return vec4<f32>(min(col, vec3<f32>(1.0)), 1.0);
    }
  `;

  // =========================================================================
  // Render Pipelines & Bind Groups
  // =========================================================================

  const MSAA_SAMPLES = 4;

  const shadowModule = device.createShaderModule({ code: shadowWGSL });
  const skyModule = device.createShaderModule({ code: skyWGSL });
  const mainModule = device.createShaderModule({ code: mainWGSL });
  const snowModule = device.createShaderModule({ code: snowWGSL });

  const sceneVertexLayout = {
    arrayStride: 52,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x3' },
      { shaderLocation: 3, offset: 36, format: 'float32x4' },
    ],
  };

  const shadowPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: shadowModule,
      entryPoint: 'vsMain',
      buffers: [{
        arrayStride: 52,
        attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }],
      }],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: {
      format: 'depth32float',
      depthWriteEnabled: true,
      depthCompare: 'less',
      depthBias: 2,
      depthBiasSlopeScale: 2.0,
    },
  });

  const skyPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: skyModule, entryPoint: 'vsMain' },
    fragment: {
      module: skyModule,
      entryPoint: 'fsMain',
      targets: [{ format: canvasFormat }],
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: false,
      depthCompare: 'always',
    },
    multisample: { count: MSAA_SAMPLES },
  });

  const mainPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: mainModule,
      entryPoint: 'vsMain',
      buffers: [sceneVertexLayout],
    },
    fragment: {
      module: mainModule,
      entryPoint: 'fsMain',
      targets: [{ format: canvasFormat }],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: true,
      depthCompare: 'less',
    },
    multisample: { count: MSAA_SAMPLES },
  });

  const snowPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: snowModule,
      entryPoint: 'vsMain',
      buffers: [{
        arrayStride: 40,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
          { shaderLocation: 2, offset: 24, format: 'float32x4' },
        ],
      }],
    },
    fragment: {
      module: snowModule,
      entryPoint: 'fsMain',
      targets: [{ format: canvasFormat }],
    },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: true,
      depthCompare: 'less',
    },
    multisample: { count: MSAA_SAMPLES },
  });

  const shadowBindGroup = device.createBindGroup({
    layout: shadowPipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });

  const skyBindGroup = device.createBindGroup({
    layout: skyPipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });

  const mainBindGroup = device.createBindGroup({
    layout: mainPipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniformBuffer } },
      { binding: 1, resource: shadowView },
      { binding: 2, resource: shadowSampler },
    ],
  });

  const snowBindGroup = device.createBindGroup({
    layout: snowPipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
  });

  // =========================================================================
  // Resize & Attachment Management
  // =========================================================================

  let msaaTexture = null;
  let msaaView = null;
  let depthTexture = null;
  let depthView = null;
  let curWidth = 0;
  let curHeight = 0;

  function ensureAttachments() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));

    if (w === curWidth && h === curHeight && msaaTexture && depthTexture) {
      return;
    }

    curWidth = w;
    curHeight = h;
    canvas.width = w;
    canvas.height = h;

    if (msaaTexture) msaaTexture.destroy();
    if (depthTexture) depthTexture.destroy();

    msaaTexture = device.createTexture({
      size: [w, h],
      sampleCount: MSAA_SAMPLES,
      format: canvasFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    msaaView = msaaTexture.createView();

    depthTexture = device.createTexture({
      size: [w, h],
      sampleCount: MSAA_SAMPLES,
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    depthView = depthTexture.createView();
  }

  window.addEventListener('resize', ensureAttachments);
  ensureAttachments();

  // =========================================================================
  // Camera & Pointer / Wheel Interaction
  // =========================================================================

  // Framed so the snowman's face is clearly visible and the whole trio
  // (snowman, snow-covered fir tree, lantern) fills a square viewport well.
  const camTarget = [-0.28, 1.72, -0.15];
  const camState = {
    yaw: 0.22,
    pitch: 0.14,
    dist: 6.55,
    targetYaw: 0.22,
    targetPitch: 0.14,
    targetDist: 6.55,
  };

  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';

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
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    camState.targetYaw -= dx * 0.0075;
    camState.targetPitch = Math.max(0.03, Math.min(1.32, camState.targetPitch + dy * 0.0065));
  });

  function endDrag(e) {
    if (e.pointerId !== activePointerId) return;
    dragging = false;
    activePointerId = null;
    canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = Math.exp(e.deltaY * 0.0012);
      camState.targetDist = Math.max(2.7, Math.min(15.5, camState.targetDist * factor));
    },
    { passive: false }
  );

  // Static light-space matrix for crisp shadow map
  const sunDir = vec3Normalize([0.56, 0.72, 0.41]);
  const lightEye = [sunDir[0] * 16 - 0.5, sunDir[1] * 16 + 1.5, sunDir[2] * 16 - 0.8];
  const lightCenter = [-0.5, 1.3, -0.8];
  const lightView = mat4LookAt(lightEye, lightCenter, [0, 1, 0]);
  const lightProj = mat4Ortho(-7.5, 7.5, -7.5, 7.5, 2.0, 34.0);
  const lightViewProj = mat4Multiply(lightProj, lightView);

  // =========================================================================
  // Render Loop
  // =========================================================================

  const startTime = performance.now();

  function frame(now) {
    ensureAttachments();

    const elapsed = (now - startTime) * 0.001;

    // Smooth camera damping
    camState.yaw += (camState.targetYaw - camState.yaw) * 0.14;
    camState.pitch += (camState.targetPitch - camState.pitch) * 0.14;
    camState.dist += (camState.targetDist - camState.dist) * 0.14;

    const aspect = curWidth / curHeight;
    // Expand vertical FOV automatically on portrait screens so horizontal composition stays intact
    const baseFovY = (43 * Math.PI) / 180;
    const effectiveFovY = Math.min(
      Math.PI * 0.62,
      2.0 * Math.atan(Math.tan(baseFovY * 0.5) / Math.min(1.0, aspect))
    );

    const cosP = Math.cos(camState.pitch);
    const eye = [
      camTarget[0] + Math.sin(camState.yaw) * cosP * camState.dist,
      camTarget[1] + Math.sin(camState.pitch) * camState.dist,
      camTarget[2] + Math.cos(camState.yaw) * cosP * camState.dist,
    ];
    // Prevent camera from dipping below the snow surface
    const minEyeY = groundHeight(eye[0], eye[2]) + 0.35;
    if (eye[1] < minEyeY) eye[1] = minEyeY;

    const view = mat4LookAt(eye, camTarget, [0, 1, 0]);
    const proj = mat4Perspective(effectiveFovY, aspect, 0.1, 90.0);
    const viewProj = mat4Multiply(proj, view);
    const invViewProj = mat4Invert(viewProj);

    // Gentle candle-like lantern flicker
    const flicker =
      1.0 +
      Math.sin(elapsed * 7.3) * 0.045 +
      Math.sin(elapsed * 13.7 + 1.4) * 0.03 +
      Math.cos(elapsed * 4.1) * 0.025;

    // Pack uniforms
    uniformData.set(viewProj, 0);
    uniformData.set(invViewProj, 16);
    uniformData.set(lightViewProj, 32);

    // cameraPos + time
    uniformData[48] = eye[0];
    uniformData[49] = eye[1];
    uniformData[50] = eye[2];
    uniformData[51] = elapsed;

    // sunDir
    uniformData[52] = sunDir[0];
    uniformData[53] = sunDir[1];
    uniformData[54] = sunDir[2];
    uniformData[55] = 0.0;

    // sunColor (crisp winter twilight key light)
    uniformData[56] = 1.0;
    uniformData[57] = 0.93;
    uniformData[58] = 0.86;
    uniformData[59] = 1.38;

    // lanternPos + flicker
    uniformData[60] = lanternLightPos[0];
    uniformData[61] = lanternLightPos[1];
    uniformData[62] = lanternLightPos[2];
    uniformData[63] = flicker;

    // lanternColor
    uniformData[64] = 1.0;
    uniformData[65] = 0.58;
    uniformData[66] = 0.20;
    uniformData[67] = 1.0;

    // fogColor (soft winter dusk horizon) + density
    uniformData[68] = 0.42;
    uniformData[69] = 0.50;
    uniformData[70] = 0.66;
    uniformData[71] = 0.036;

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
    shadowPass.setVertexBuffer(0, sceneVB);
    shadowPass.setIndexBuffer(sceneIB, 'uint32');
    shadowPass.drawIndexed(sceneMesh.indexCount);
    shadowPass.end();

    // 2. Main Scene Pass (Sky + Snowman Scene + Falling Snow)
    const swapView = context.getCurrentTexture().createView();
    const renderPass = encoder.beginRenderPass({
      colorAttachments: [{
        view: msaaView,
        resolveTarget: swapView,
        clearValue: { r: 0.08, g: 0.12, b: 0.22, a: 1.0 },
        loadOp: 'clear',
        storeOp: 'discard',
      }],
      depthStencilAttachment: {
        view: depthView,
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'discard',
      },
    });

    // Sky backdrop
    renderPass.setPipeline(skyPipeline);
    renderPass.setBindGroup(0, skyBindGroup);
    renderPass.draw(3);

    // Main 3D scene
    renderPass.setPipeline(mainPipeline);
    renderPass.setBindGroup(0, mainBindGroup);
    renderPass.setVertexBuffer(0, sceneVB);
    renderPass.setIndexBuffer(sceneIB, 'uint32');
    renderPass.drawIndexed(sceneMesh.indexCount);

    // Falling snow particles
    renderPass.setPipeline(snowPipeline);
    renderPass.setBindGroup(0, snowBindGroup);
    renderPass.setVertexBuffer(0, snowVB);
    renderPass.setIndexBuffer(snowIB, 'uint32');
    renderPass.drawIndexed(snowMesh.indexCount);

    renderPass.end();

    device.queue.submit([encoder.finish()]);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
