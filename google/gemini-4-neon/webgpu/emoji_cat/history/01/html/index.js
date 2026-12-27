(() => {
  "use strict";

  const canvas = document.getElementById("gpu");

  function showUnsupported(title, detail) {
    if (canvas) {
      canvas.style.display = "none";
    }
    const existing = document.getElementById("webgpu-notice");
    if (existing) existing.remove();

    const box = document.createElement("div");
    box.id = "webgpu-notice";
    Object.assign(box.style, {
      position: "fixed",
      inset: "0",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      background: "linear-gradient(160deg, #eef2f7 0%, #dde4ee 100%)",
      color: "#1e293b",
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      boxSizing: "border-box",
    });

    const card = document.createElement("div");
    Object.assign(card.style, {
      maxWidth: "480px",
      width: "100%",
      padding: "28px 30px",
      borderRadius: "16px",
      background: "#ffffff",
      boxShadow: "0 16px 40px rgba(15, 23, 42, 0.12)",
      lineHeight: "1.65",
    });

    const h = document.createElement("h1");
    h.textContent = title;
    Object.assign(h.style, {
      margin: "0 0 12px 0",
      fontSize: "20px",
      fontWeight: "700",
    });

    const p = document.createElement("p");
    p.textContent = detail;
    Object.assign(p.style, {
      margin: "0",
      fontSize: "14px",
      color: "#475569",
    });

    card.appendChild(h);
    card.appendChild(p);
    box.appendChild(card);
    document.body.appendChild(box);
  }

  if (!canvas) {
    showUnsupported("Canvas が見つかりません", 'id="gpu" の canvas 要素が必要です。');
    return;
  }

  if (!navigator.gpu) {
    showUnsupported(
      "WebGPU に対応していません",
      "このブラウザまたは環境では WebGPU API が利用できません。最新の Chrome / Edge / Safari などの WebGPU 対応ブラウザで、HTTPS または localhost から開いてください。"
    );
    return;
  }

  // --- Linear math utilities ---
  function v3Sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function v3Add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }
  function v3Scale(a, s) {
    return [a[0] * s, a[1] * s, a[2] * s];
  }
  function v3Dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function v3Cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function v3Len(a) {
    return Math.hypot(a[0], a[1], a[2]);
  }
  function v3Norm(a) {
    const l = v3Len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      const b0 = b[col * 4];
      const b1 = b[col * 4 + 1];
      const b2 = b[col * 4 + 2];
      const b3 = b[col * 4 + 3];
      out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4PerspectiveZO(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = far * nf;
    m[11] = -1.0;
    m[14] = far * near * nf;
    return m;
  }

  function mat4OrthoZO(left, right, bottom, top, near, far) {
    const lr = 1.0 / (left - right);
    const bt = 1.0 / (bottom - top);
    const nf = 1.0 / (near - far);
    const m = new Float32Array(16);
    m[0] = -2.0 * lr;
    m[5] = -2.0 * bt;
    m[10] = nf;
    m[12] = (left + right) * lr;
    m[13] = (top + bottom) * bt;
    m[14] = near * nf;
    m[15] = 1.0;
    return m;
  }

  function mat4LookAt(eye, center, up) {
    const z = v3Norm(v3Sub(eye, center));
    const x = v3Norm(v3Cross(up, z));
    const y = v3Cross(z, x);
    const m = new Float32Array(16);
    m[0] = x[0];
    m[1] = y[0];
    m[2] = z[0];
    m[3] = 0;
    m[4] = x[1];
    m[5] = y[1];
    m[6] = z[1];
    m[7] = 0;
    m[8] = x[2];
    m[9] = y[2];
    m[10] = z[2];
    m[11] = 0;
    m[12] = -v3Dot(x, eye);
    m[13] = -v3Dot(y, eye);
    m[14] = -v3Dot(z, eye);
    m[15] = 1;
    return m;
  }

  function rotateXYZ(p, rx, ry, rz) {
    let [x, y, z] = p;
    if (rx !== 0) {
      const c = Math.cos(rx);
      const s = Math.sin(rx);
      const ny = y * c - z * s;
      const nz = y * s + z * c;
      y = ny;
      z = nz;
    }
    if (ry !== 0) {
      const c = Math.cos(ry);
      const s = Math.sin(ry);
      const nx = x * c + z * s;
      const nz = -x * s + z * c;
      x = nx;
      z = nz;
    }
    if (rz !== 0) {
      const c = Math.cos(rz);
      const s = Math.sin(rz);
      const nx = x * c - y * s;
      const ny = x * s + y * c;
      x = nx;
      y = ny;
    }
    return [x, y, z];
  }

  function srgbToLinear(hexR, hexG, hexB) {
    const conv = (c) => Math.pow(c / 255, 2.2);
    return [conv(hexR), conv(hexG), conv(hexB)];
  }

  // --- Cat head surface function ---
  function evalHeadSurface(nx, ny, nz) {
    const rx = 1.14;
    const ry = 0.96;
    const rz = 0.90;

    let x = nx * rx;
    let y = ny * ry;
    let z = nz * rz;

    // Soft chubby cheeks on the lower half
    const cheekZone = Math.exp(-Math.pow((ny + 0.26) / 0.44, 2));
    x *= 1.0 + 0.085 * cheekZone;
    z *= 1.0 + 0.035 * cheekZone;

    // Gentle rounding at the chin
    if (ny < -0.45) {
      const t = (-ny - 0.45) / 0.55;
      y += 0.055 * t * t;
    }

    // Subtle muzzle / whisker pads and nose bridge puffiness
    if (nz > 0) {
      const dL = (nx + 0.17) ** 2 + (ny + 0.24) ** 2 + (nz - 0.94) ** 2;
      const dR = (nx - 0.17) ** 2 + (ny + 0.24) ** 2 + (nz - 0.94) ** 2;
      const padBump = 0.078 * (Math.exp(-dL / 0.055) + Math.exp(-dR / 0.055));
      const noseBridge = 0.032 * Math.exp(-((nx ** 2 + (ny + 0.10) ** 2 + (nz - 0.99) ** 2) / 0.045));
      z += (padBump + noseBridge) * nz;
    }

    return [x, y, z];
  }

  function projectOntoFrontHead(targetX, targetY, zOffset) {
    // Iteratively solve unit direction whose evalHeadSurface matches (targetX, targetY)
    let nx = targetX / 1.16;
    let ny = targetY / 0.96;
    let nz = Math.sqrt(Math.max(0.05, 1.0 - nx * nx - ny * ny));
    for (let k = 0; k < 6; k++) {
      const p = evalHeadSurface(nx, ny, nz);
      nx += (targetX - p[0]) * 0.65;
      ny += (targetY - p[1]) * 0.65;
      const lenSq = nx * nx + ny * ny;
      nz = Math.sqrt(Math.max(0.05, 1.0 - Math.min(0.95, lenSq)));
      const d = v3Norm([nx, ny, nz]);
      nx = d[0];
      ny = d[1];
      nz = d[2];
    }
    const p = evalHeadSurface(nx, ny, nz);
    return [p[0], p[1], p[2] + zOffset];
  }

  // --- Procedural geometry builder ---
  function createMeshBuilder() {
    const verts = [];
    const indices = [];

    function pushSubmesh(positions, subIndices, color, roughness, partId, aoList) {
      const count = positions.length;
      const normals = new Array(count);
      for (let i = 0; i < count; i++) {
        normals[i] = [0, 0, 0];
      }

      for (let i = 0; i < subIndices.length; i += 3) {
        const i0 = subIndices[i];
        const i1 = subIndices[i + 1];
        const i2 = subIndices[i + 2];
        const p0 = positions[i0];
        const p1 = positions[i1];
        const p2 = positions[i2];
        const fn = v3Cross(v3Sub(p1, p0), v3Sub(p2, p0));
        normals[i0][0] += fn[0];
        normals[i0][1] += fn[1];
        normals[i0][2] += fn[2];
        normals[i1][0] += fn[0];
        normals[i1][1] += fn[1];
        normals[i1][2] += fn[2];
        normals[i2][0] += fn[0];
        normals[i2][1] += fn[1];
        normals[i2][2] += fn[2];
      }

      const baseVertex = verts.length / 12;
      for (let i = 0; i < count; i++) {
        const p = positions[i];
        const n = v3Norm(normals[i]);
        const ao = aoList ? aoList[i] : 1.0;
        verts.push(
          p[0], p[1], p[2],
          n[0], n[1], n[2],
          color[0], color[1], color[2],
          roughness, ao, partId
        );
      }

      for (let i = 0; i < subIndices.length; i++) {
        indices.push(baseVertex + subIndices[i]);
      }
    }

    function addDeformedSphere(latSegs, lonSegs, posFn, aoFn, color, roughness, partId) {
      const positions = [];
      const aoList = [];
      const subIndices = [];
      const stride = lonSegs + 1;

      for (let i = 0; i <= latSegs; i++) {
        const v = i / latSegs;
        // Clamp poles slightly to avoid degenerate zero-area normal artifacts
        const theta = 0.0005 + v * (Math.PI - 0.001);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);

        for (let j = 0; j <= lonSegs; j++) {
          const u = j / lonSegs;
          const phi = u * Math.PI * 2;
          const nx = sinT * Math.sin(phi);
          const ny = cosT;
          const nz = sinT * Math.cos(phi);
          const p = posFn(nx, ny, nz, u, v);
          positions.push(p);
          aoList.push(aoFn ? aoFn(nx, ny, nz, p) : 1.0);
        }
      }

      for (let i = 0; i < latSegs; i++) {
        for (let j = 0; j < lonSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          subIndices.push(a, b, c, a, c, d);
        }
      }

      pushSubmesh(positions, subIndices, color, roughness, partId, aoList);
    }

    function addTube(points, radiusFn, radialSegs, color, roughness, partId, aoFn) {
      const nPts = points.length;
      const tangents = new Array(nPts);
      for (let i = 0; i < nPts; i++) {
        if (i === 0) {
          tangents[i] = v3Norm(v3Sub(points[1], points[0]));
        } else if (i === nPts - 1) {
          tangents[i] = v3Norm(v3Sub(points[nPts - 1], points[nPts - 2]));
        } else {
          tangents[i] = v3Norm(v3Sub(points[i + 1], points[i - 1]));
        }
      }

      // Parallel transport frames to avoid twisting
      const framesN = new Array(nPts);
      const framesB = new Array(nPts);
      const initUp = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      framesN[0] = v3Norm(v3Cross(initUp, tangents[0]));
      framesB[0] = v3Cross(tangents[0], framesN[0]);

      for (let i = 1; i < nPts; i++) {
        const prevN = framesN[i - 1];
        const t = tangents[i];
        const proj = v3Sub(prevN, v3Scale(t, v3Dot(prevN, t)));
        const nLen = v3Len(proj);
        framesN[i] = nLen > 1e-5 ? v3Scale(proj, 1 / nLen) : framesN[i - 1];
        framesB[i] = v3Cross(t, framesN[i]);
      }

      // Build rings including rounded hemispherical end caps
      const rings = [];
      const capSteps = 4;

      // Start cap
      const rStart = radiusFn(0);
      for (let k = capSteps; k >= 1; k--) {
        const ang = (k / capSteps) * (Math.PI * 0.5);
        const center = v3Sub(points[0], v3Scale(tangents[0], Math.sin(ang) * rStart));
        const r = Math.cos(ang) * rStart;
        rings.push({ center, r, N: framesN[0], B: framesB[0], t: 0 });
      }

      // Body
      for (let i = 0; i < nPts; i++) {
        const t = i / (nPts - 1);
        rings.push({ center: points[i], r: radiusFn(t), N: framesN[i], B: framesB[i], t });
      }

      // End cap
      const rEnd = radiusFn(1);
      for (let k = 1; k <= capSteps; k++) {
        const ang = (k / capSteps) * (Math.PI * 0.5);
        const center = v3Add(points[nPts - 1], v3Scale(tangents[nPts - 1], Math.sin(ang) * rEnd));
        const r = Math.cos(ang) * rEnd;
        rings.push({ center, r, N: framesN[nPts - 1], B: framesB[nPts - 1], t: 1 });
      }

      const positions = [];
      const aoList = [];
      const subIndices = [];
      const stride = radialSegs + 1;

      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const rSafe = Math.max(ring.r, 0.0003);
        for (let j = 0; j <= radialSegs; j++) {
          const ang = (j / radialSegs) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const offset = v3Add(v3Scale(ring.N, ca * rSafe), v3Scale(ring.B, sa * rSafe));
          const p = v3Add(ring.center, offset);
          positions.push(p);
          aoList.push(aoFn ? aoFn(ring.t, p) : 1.0);
        }
      }

      for (let i = 0; i < rings.length - 1; i++) {
        for (let j = 0; j < radialSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          subIndices.push(a, c, b, a, d, c);
        }
      }

      pushSubmesh(positions, subIndices, color, roughness, partId, aoList);
    }

    function build() {
      return {
        vertices: new Float32Array(verts),
        indices: new Uint32Array(indices),
        indexCount: indices.length,
      };
    }

    return { addDeformedSphere, addTube, build };
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return [
      mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
      mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
      mt2 * mt * p0[2] + 3 * mt2 * t * p1[2] + 3 * mt * t2 * p2[2] + t2 * t * p3[2],
    ];
  }

  function buildCatSceneGeometry() {
    const mesh = createMeshBuilder();

    const colYellow = srgbToLinear(255, 202, 54);
    const colEarOuter = srgbToLinear(252, 194, 46);
    const colInnerEar = srgbToLinear(255, 148, 168);
    const colNose = srgbToLinear(255, 128, 152);
    const colEye = srgbToLinear(18, 15, 20);
    const colMouth = srgbToLinear(58, 34, 24);
    const colWhisker = srgbToLinear(52, 32, 24);

    // 1. Head (yellow round face; forehead stripes shaded in WGSL)
    mesh.addDeformedSphere(
      56,
      72,
      (nx, ny, nz) => evalHeadSurface(nx, ny, nz),
      (nx, ny, nz) => {
        let ao = 1.0;
        // Soft ambient occlusion near ear bases
        const dEar = (Math.abs(nx) - 0.58) ** 2 + (ny - 0.68) ** 2 + (nz + 0.05) ** 2;
        ao -= 0.14 * Math.exp(-dEar / 0.06);
        // Subtle socket shading around eyes
        const dEye = (Math.abs(nx) - 0.36) ** 2 + (ny - 0.07) ** 2 + (nz - 0.93) ** 2;
        ao -= 0.10 * Math.exp(-dEye / 0.025);
        // Soft darkening underneath the chin
        if (ny < -0.5) {
          ao -= 0.08 * Math.pow((-ny - 0.5) / 0.5, 1.5);
        }
        return Math.max(0.72, ao);
      },
      colYellow,
      0.56,
      0.0
    );

    // 2. Triangular ears + pink inner ears (left & right)
    for (const side of [-1, 1]) {
      const earPos = [side * 0.65, 0.53, -0.05];
      const earRot = [0.09, side * -0.17, side * -0.45];

      const transformEar = (localP) => {
        const r = rotateXYZ(localP, earRot[0], earRot[1], earRot[2]);
        return v3Add(r, earPos);
      };

      // Outer ear
      const H = 0.88;
      const W = 0.43;
      const D = 0.27;
      mesh.addDeformedSphere(
        34,
        42,
        (nx, ny, nz) => {
          // Map ny from [-1, 1] to ear height t in [0, 1]
          const t = (ny + 1.0) * 0.5;
          const yLocal = -0.10 + H * t;
          const radial = Math.sqrt(Math.max(0, 1.0 - ny * ny));
          const ux = radial > 1e-5 ? nx / radial : 0;
          const uz = radial > 1e-5 ? nz / radial : 1;

          // Rounded triangular taper with soft outer cheek curve
          const taper = Math.pow(Math.max(0, 1.0 - t), 0.72) * (1.0 + 0.18 * Math.sin(t * Math.PI));
          const tipCap = Math.pow(Math.max(0, 1.0 - Math.pow(t, 7.0)), 0.42);
          const baseClose = Math.pow(Math.min(1.0, t * 5.0), 0.35);
          const env = taper * tipCap * baseClose;

          const xLocal = ux * W * env;

          // Flatter slightly concave front, plump rounded back
          const frontDepth = D * 0.46 * env;
          const backDepth = D * 1.05 * env;
          let zLocal = uz >= 0 ? uz * frontDepth : uz * backDepth;

          const frontWeight = Math.max(0, uz);
          const hollow =
            frontWeight *
            frontWeight *
            Math.sin(Math.min(1, Math.max(0, (t - 0.08) / 0.82)) * Math.PI) *
            0.085;
          zLocal -= hollow;

          // Gentle forward curl near the ear tip
          zLocal += 0.055 * t * t;

          return transformEar([xLocal, yLocal, zLocal]);
        },
        (nx, ny, nz) => {
          const t = (ny + 1.0) * 0.5;
          let ao = 0.84 + 0.16 * Math.min(1, t * 2.2);
          if (nz > 0.25 && t > 0.15 && t < 0.82) {
            ao -= 0.08 * nz;
          }
          return Math.max(0.74, ao);
        },
        colEarOuter,
        0.58,
        1.0
      );

      // Pink inner ear cushion nestled inside the front hollow
      mesh.addDeformedSphere(
        26,
        32,
        (nx, ny, nz) => {
          const t = (ny + 1.0) * 0.5;
          const yLocal = 0.04 + H * 0.69 * t;
          const radial = Math.sqrt(Math.max(0, 1.0 - ny * ny));
          const ux = radial > 1e-5 ? nx / radial : 0;
          const uz = radial > 1e-5 ? nz / radial : 1;

          const taper = Math.pow(Math.max(0, 1.0 - t), 0.78) * (1.0 + 0.14 * Math.sin(t * Math.PI));
          const cap = Math.pow(Math.max(0, 1.0 - Math.pow(t, 6.0)), 0.45);
          const base = Math.pow(Math.min(1.0, t * 4.5), 0.4);
          const env = taper * cap * base;

          const xLocal = ux * (W * 0.60) * env;
          const zThick = uz >= 0 ? uz * 0.042 * env : uz * 0.032 * env;
          const zCenter = 0.042 * (1.0 - 0.35 * t) + 0.04 * t * t;

          return transformEar([xLocal, yLocal, zCenter + zThick]);
        },
        (nx, ny) => {
          const t = (ny + 1.0) * 0.5;
          const r2 = nx * nx + (t - 0.38) ** 2;
          return Math.max(0.76, 0.96 - 0.16 * Math.exp(-r2 / 0.14));
        },
        colInnerEar,
        0.50,
        2.0
      );
    }

    // 3. Glossy black eyes (left & right)
    for (const side of [-1, 1]) {
      const eyeDir = v3Norm([side * 0.365, 0.075, 0.928]);
      const surf = evalHeadSurface(eyeDir[0], eyeDir[1], eyeDir[2]);
      const eyeCenter = [
        surf[0] - eyeDir[0] * 0.055,
        surf[1] - eyeDir[1] * 0.055,
        surf[2] - eyeDir[2] * 0.055,
      ];
      const eyeRotY = side * 0.35;
      const eyeRotX = -0.06;

      mesh.addDeformedSphere(
        28,
        36,
        (nx, ny, nz) => {
          const local = [nx * 0.142, ny * 0.172, nz * 0.132];
          const rot = rotateXYZ(local, eyeRotX, eyeRotY, 0);
          return v3Add(eyeCenter, rot);
        },
        () => 1.0,
        colEye,
        0.04,
        3.0
      );
    }

    // 4. Pink rounded inverted-triangle nose
    const noseSurf = evalHeadSurface(0, -0.145, 0.989);
    const noseCenter = [noseSurf[0], noseSurf[1], noseSurf[2] + 0.015];
    mesh.addDeformedSphere(
      26,
      34,
      (nx, ny, nz) => {
        const wScale = 1.0 + 0.34 * ny - 0.12 * ny * ny;
        let x = nx * 0.135 * wScale;
        let y = ny * 0.102;
        if (ny > 0.25) {
          const f = (ny - 0.25) / 0.75;
          y -= 0.016 * f * f;
        }
        const z = nz * 0.088;
        return v3Add(noseCenter, [x, y, z]);
      },
      (nx, ny) => (ny < -0.3 ? 0.88 : 1.0),
      colNose,
      0.26,
      2.0
    );

    // 5. Smiling cat mouth (omega shape hugging the muzzle)
    const stemPts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = -0.165 - t * 0.115;
      stemPts.push(projectOntoFrontHead(0, y, 0.012));
    }
    mesh.addTube(stemPts, () => 0.022, 12, colMouth, 0.35, 4.0);

    for (const side of [-1, 1]) {
      const p0 = [0.0, -0.28, 0];
      const p1 = [side * 0.085, -0.40, 0];
      const p2 = [side * 0.23, -0.39, 0];
      const p3 = [side * 0.32, -0.235, 0];
      const mouthPts = [];
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const b = cubicBezier(p0, p1, p2, p3, t);
        mouthPts.push(projectOntoFrontHead(b[0], b[1], 0.013));
      }
      mesh.addTube(
        mouthPts,
        (t) => 0.0235 * (1.0 - 0.16 * t * t),
        12,
        colMouth,
        0.35,
        4.0
      );
    }

    // 6. Whiskers: 3 on each side, gently curved & tapered
    const whiskerSpecs = [
      { dir: [0.71, -0.05, 0.70], dx: 0.60, dy: 0.13, dz: 0.10, sag: 0.03 },
      { dir: [0.75, -0.18, 0.63], dx: 0.66, dy: -0.01, dz: 0.11, sag: 0.035 },
      { dir: [0.71, -0.31, 0.63], dx: 0.59, dy: -0.16, dz: 0.09, sag: 0.03 },
    ];

    for (const side of [-1, 1]) {
      for (const spec of whiskerSpecs) {
        const d = v3Norm([side * spec.dir[0], spec.dir[1], spec.dir[2]]);
        const surf = evalHeadSurface(d[0], d[1], d[2]);
        const start = [
          surf[0] - d[0] * 0.07,
          surf[1] - d[1] * 0.07,
          surf[2] - d[2] * 0.07,
        ];
        const end = [
          surf[0] + side * spec.dx,
          surf[1] + spec.dy,
          surf[2] + spec.dz,
        ];
        const c1 = [
          surf[0] + side * spec.dx * 0.36,
          surf[1] + spec.dy * 0.30 + spec.sag,
          surf[2] + spec.dz * 0.48,
        ];
        const c2 = [
          surf[0] + side * spec.dx * 0.72,
          surf[1] + spec.dy * 0.68 + spec.sag * 0.4,
          surf[2] + spec.dz * 0.82,
        ];

        const pts = [];
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          pts.push(cubicBezier(start, c1, c2, end, i / steps));
        }
        mesh.addTube(
          pts,
          (t) => 0.022 * (1.0 - 0.58 * t),
          10,
          colWhisker,
          0.32,
          4.0,
          (t) => 0.82 + 0.18 * Math.min(1, t * 3.0)
        );
      }
    }

    return mesh.build();
  }

  // --- WGSL Shaders ---
  const shaderCode = /* wgsl */ `
    struct SceneUniforms {
      viewProj: mat4x4f,
      lightViewProj: mat4x4f,
      cameraPos: vec4f,
      keyLightDir: vec4f,
      screenInfo: vec4f,
    };

    @group(0) @binding(0) var<uniform> u: SceneUniforms;
    @group(0) @binding(1) var shadowTex: texture_depth_2d;
    @group(0) @binding(2) var shadowCmpSampler: sampler_comparison;

    struct VertexInput {
      @location(0) pos: vec3f,
      @location(1) normal: vec3f,
      @location(2) color: vec3f,
      @location(3) matParams: vec3f,
    };

    struct VertexOutput {
      @builtin(position) clipPos: vec4f,
      @location(0) worldPos: vec3f,
      @location(1) worldNormal: vec3f,
      @location(2) baseColor: vec3f,
      @location(3) matParams: vec3f,
    };

    // --- Shadow map pass ---
    @vertex
    fn vsShadow(@location(0) pos: vec3f) -> @builtin(position) vec4f {
      return u.lightViewProj * vec4f(pos, 1.0);
    }

    // --- Studio background pass ---
    struct BgOutput {
      @builtin(position) clipPos: vec4f,
      @location(0) uv: vec2f,
    };

    @vertex
    fn vsBg(@builtin(vertex_index) vid: u32) -> BgOutput {
      var positions = array<vec2f, 3>(
        vec2f(-1.0, -1.0),
        vec2f(3.0, -1.0),
        vec2f(-1.0, 3.0)
      );
      let p = positions[vid];
      var o: BgOutput;
      o.clipPos = vec4f(p, 0.9999, 1.0);
      o.uv = p * 0.5 + 0.5;
      return o;
    }

    @fragment
    fn fsBg(v: BgOutput) -> @location(0) vec4f {
      let aspect = u.cameraPos.w;
      var centered = v.uv - vec2f(0.5, 0.48);
      if (aspect > 1.0) {
        centered.x *= aspect;
      } else {
        centered.y /= max(aspect, 0.001);
      }
      let dist = length(centered);
      let centerCol = vec3f(0.95, 0.96, 0.99);
      let edgeCol = vec3f(0.75, 0.80, 0.89);
      let topTint = vec3f(0.92, 0.94, 0.99);
      let botTint = vec3f(0.84, 0.84, 0.90);
      let vertMix = mix(botTint, topTint, clamp(v.uv.y, 0.0, 1.0));
      let col = mix(centerCol, edgeCol * vertMix / 0.88, smoothstep(0.08, 1.05, dist));
      return vec4f(col, 1.0);
    }

    // --- Main cat pass ---
    @vertex
    fn vsMain(v: VertexInput) -> VertexOutput {
      var o: VertexOutput;
      o.clipPos = u.viewProj * vec4f(v.pos, 1.0);
      o.worldPos = v.pos;
      o.worldNormal = v.normal;
      o.baseColor = v.color;
      o.matParams = v.matParams;
      return o;
    }

    fn distToTaperedCapsule(p: vec3f, a: vec3f, b: vec3f, rA: f32, rB: f32) -> f32 {
      let pa = p - a;
      let ba = b - a;
      let h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      let r = mix(rA, rB, h);
      return length(pa - ba * h) - r;
    }

    fn evalForeheadStripes(worldPos: vec3f) -> f32 {
      let dir = normalize(worldPos);
      // Center stripe
      let d0 = distToTaperedCapsule(
        dir,
        normalize(vec3f(0.0, 0.42, 0.91)),
        normalize(vec3f(0.0, 0.93, 0.36)),
        0.056,
        0.072
      );
      // Right stripe
      let d1 = distToTaperedCapsule(
        dir,
        normalize(vec3f(0.225, 0.48, 0.845)),
        normalize(vec3f(0.195, 0.89, 0.41)),
        0.048,
        0.062
      );
      // Left stripe
      let d2 = distToTaperedCapsule(
        dir,
        normalize(vec3f(-0.225, 0.48, 0.845)),
        normalize(vec3f(-0.195, 0.89, 0.41)),
        0.048,
        0.062
      );
      let d = min(d0, min(d1, d2));
      let aa = max(fwidth(d), 0.0025);
      return 1.0 - smoothstep(-aa, aa, d);
    }

    fn evalEnv(reflDir: vec3f, rough: f32, isEye: bool) -> vec3f {
      let sky = mix(vec3f(0.22, 0.24, 0.30), vec3f(0.76, 0.84, 0.96), clamp(reflDir.y * 0.5 + 0.5, 0.0, 1.0));
      let warmBounce = vec3f(0.45, 0.36, 0.26) * max(-reflDir.y, 0.0);
      var env = sky + warmBounce * 0.4;

      // Primary studio softbox reflection (upper-right front)
      let box1Dir = normalize(vec3f(0.36, 0.48, 0.80));
      let b1 = max(dot(reflDir, box1Dir), 0.0);
      let exp1 = mix(220.0, 8.0, rough * rough);
      let softbox1 = pow(b1, exp1);

      // Secondary studio catchlight (lower-left front)
      let box2Dir = normalize(vec3f(-0.46, -0.22, 0.86));
      let b2 = max(dot(reflDir, box2Dir), 0.0);
      let exp2 = mix(340.0, 12.0, rough * rough);
      let softbox2 = pow(b2, exp2);

      if (isEye) {
        let crisp1 = smoothstep(0.955, 0.978, b1) * 3.8 + softbox1 * 1.2;
        let crisp2 = smoothstep(0.982, 0.992, b2) * 2.2 + softbox2 * 0.5;
        env += vec3f(1.0, 0.99, 0.97) * crisp1 + vec3f(0.86, 0.93, 1.0) * crisp2;
      } else {
        env += vec3f(1.0, 0.97, 0.92) * softbox1 * 0.65 + vec3f(0.85, 0.92, 1.0) * softbox2 * 0.25;
      }
      return env;
    }

    fn evalGGXLight(N: vec3f, V: vec3f, L: vec3f, albedo: vec3f, rough: f32, f0: vec3f, lightCol: vec3f) -> vec3f {
      let ndl = max(dot(N, L), 0.0);
      let ndv = max(dot(N, V), 0.001);
      let H = normalize(V + L);
      let ndh = max(dot(N, H), 0.0);
      let vdh = max(dot(V, H), 0.0);

      let a = max(rough * rough, 0.002);
      let a2 = a * a;
      let denom = ndh * ndh * (a2 - 1.0) + 1.0;
      let D = a2 / (3.14159265 * denom * denom);

      let F = f0 + (vec3f(1.0) - f0) * pow(1.0 - vdh, 5.0);

      let k = (rough + 1.0) * (rough + 1.0) * 0.125;
      let gV = ndv / (ndv * (1.0 - k) + k);
      let gL = ndl / (ndl * (1.0 - k) + k);
      let spec = (D * F * gV * gL) / max(4.0 * ndv * ndl, 0.001);

      let kd = (vec3f(1.0) - F);
      let diff = kd * albedo / 3.14159265;
      return (diff + spec) * lightCol * ndl;
    }

    fn evalShadowPCF(worldPos: vec3f, N: vec3f) -> f32 {
      let biasedPos = worldPos + N * 0.016;
      let lClip = u.lightViewProj * vec4f(biasedPos, 1.0);
      let lNdc = lClip.xyz / lClip.w;
      let baseUv = vec2f(lNdc.x * 0.5 + 0.5, 0.5 - lNdc.y * 0.5);
      let cmpDepth = clamp(lNdc.z - 0.0015, 0.0, 1.0);
      let texel = 1.0 / 1024.0;

      // Uniform control flow: always sample, mask bounds afterward
      var sum = 0.0;
      for (var y: i32 = -1; y <= 1; y = y + 1) {
        for (var x: i32 = -1; x <= 1; x = x + 1) {
          let ofs = vec2f(f32(x), f32(y)) * texel * 1.4;
          let uvClamped = clamp(baseUv + ofs, vec2f(0.001), vec2f(0.999));
          sum += textureSampleCompare(shadowTex, shadowCmpSampler, uvClamped, cmpDepth);
        }
      }
      let pcf = sum / 9.0;
      let inBounds =
        step(0.0, baseUv.x) * step(baseUv.x, 1.0) *
        step(0.0, baseUv.y) * step(baseUv.y, 1.0) *
        step(0.0, lNdc.z) * step(lNdc.z, 1.0);
      return mix(1.0, pcf, inBounds);
    }

    fn acesToneMap(x: vec3f) -> vec3f {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
    }

    @fragment
    fn fsMain(v: VertexOutput) -> @location(0) vec4f {
      let N = normalize(v.worldNormal);
      let V = normalize(u.cameraPos.xyz - v.worldPos);
      let partId = v.matParams.z;
      let stripe = evalForeheadStripes(v.worldPos);
      let ao = v.matParams.y;
      var rough = v.matParams.x;
      var albedo = v.baseColor;

      // Head shading: soft muzzle tint + 3 crisp orange forehead stripes
      if (partId < 0.5) {
        let dir = normalize(v.worldPos);
        let muzzleMask = smoothstep(0.55, 0.96, dir.z) * smoothstep(0.10, -0.35, dir.y);
        albedo = mix(albedo, vec3f(1.0, 0.84, 0.44), muzzleMask * 0.24);

        let stripeCol = vec3f(0.84, 0.22, 0.015);
        albedo = mix(albedo, stripeCol, stripe);
        rough = mix(rough, 0.48, stripe);
      }

      let isEye = (partId > 2.5 && partId < 3.5);
      let f0 = select(vec3f(0.035), vec3f(0.09), isEye);

      let litFactor = evalShadowPCF(v.worldPos, N);

      // 3-point studio lighting
      let keyDir = normalize(u.keyLightDir.xyz);
      let fillDir = normalize(vec3f(-0.78, 0.28, 0.56));
      let rimDir = normalize(vec3f(-0.28, 0.68, -0.68));

      var col = vec3f(0.0);
      col += evalGGXLight(N, V, keyDir, albedo, rough, f0, vec3f(2.45, 2.34, 2.18)) * mix(0.28, 1.0, litFactor);
      col += evalGGXLight(N, V, fillDir, albedo, rough, f0, vec3f(0.75, 0.86, 1.05));
      col += evalGGXLight(N, V, rimDir, albedo, rough, f0, vec3f(1.15, 1.10, 1.00));

      // Hemisphere ambient + environment reflection
      let hemi = mix(vec3f(0.32, 0.28, 0.24), vec3f(0.52, 0.58, 0.68), N.y * 0.5 + 0.5);
      col += albedo * hemi * ao * 0.68;

      let reflDir = reflect(-V, N);
      let ndv = max(dot(N, V), 0.0);
      let fresnel = f0 + (vec3f(1.0) - f0) * pow(1.0 - ndv, 5.0);
      let envCol = evalEnv(reflDir, rough, isEye);
      let envStrength = select(0.35 * (1.0 - rough * 0.7), 1.0, isEye);
      col += envCol * mix(fresnel, vec3f(1.0), select(0.0, 0.16, isEye)) * envStrength * ao;

      // Subtle velvet sheen on furred head and outer ears
      if (partId < 1.5) {
        let sheen = pow(1.0 - ndv, 3.2) * (0.45 + 0.55 * max(N.y, 0.0));
        col += vec3f(1.0, 0.82, 0.42) * sheen * 0.20 * ao;
      }

      let mapped = acesToneMap(col * 0.96);
      let srgb = pow(mapped, vec3f(1.0 / 2.2));
      return vec4f(srgb, 1.0);
    }
  `;

  async function init() {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) {
      showUnsupported(
        "WebGPU アダプタを取得できませんでした",
        "GPU ドライバまたはブラウザの設定により WebGPU を初期化できませんでした。"
      );
      return;
    }

    const device = await adapter.requestDevice();
    device.lost.then((info) => {
      if (info.reason !== "destroyed") {
        showUnsupported("WebGPU デバイスが失われました", info.message || "ページを再読み込みしてください。");
      }
    });

    const context = canvas.getContext("webgpu");
    if (!context) {
      showUnsupported("WebGPU コンテキストを作成できませんでした", "canvas の WebGPU コンテキスト初期化に失敗しました。");
      return;
    }

    const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
    context.configure({
      device,
      format: presentationFormat,
      alphaMode: "opaque",
    });

    // Build geometry & GPU buffers
    const geo = buildCatSceneGeometry();

    const vertexBuffer = device.createBuffer({
      size: geo.vertices.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(vertexBuffer, 0, geo.vertices);

    const indexBuffer = device.createBuffer({
      size: geo.indices.byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(indexBuffer, 0, geo.indices);

    // Uniform buffer: 2 mat4x4f (128B) + 3 vec4f (48B) = 176 bytes
    const uniformData = new Float32Array(44);
    const uniformBuffer = device.createBuffer({
      size: uniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    // Shadow map texture & comparison sampler
    const shadowSize = 1024;
    const shadowTex = device.createTexture({
      size: [shadowSize, shadowSize],
      format: "depth32float",
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    const shadowView = shadowTex.createView();
    const shadowCmpSampler = device.createSampler({
      compare: "less",
      magFilter: "linear",
      minFilter: "linear",
    });

    const shaderModule = device.createShaderModule({ code: shaderCode });

    const bindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "depth" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "comparison" } },
      ],
    });

    const bindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: uniformBuffer } },
        { binding: 1, resource: shadowView },
        { binding: 2, resource: shadowCmpSampler },
      ],
    });

    const pipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [bindGroupLayout],
    });

    const sampleCount = 4;

    const shadowPipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: shaderModule,
        entryPoint: "vsShadow",
        buffers: [
          {
            arrayStride: 48,
            attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }],
          },
        ],
      },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: {
        format: "depth32float",
        depthWriteEnabled: true,
        depthCompare: "less",
      },
    });
    const shadowBindGroup = device.createBindGroup({
      layout: shadowPipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
    });

    const bgPipeline = device.createRenderPipeline({
      layout: pipelineLayout,
      vertex: {
        module: shaderModule,
        entryPoint: "vsBg",
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fsBg",
        targets: [{ format: presentationFormat }],
      },
      primitive: { topology: "triangle-list", cullMode: "none" },
      depthStencil: {
        format: "depth24plus",
        depthWriteEnabled: false,
        depthCompare: "always",
      },
      multisample: { count: sampleCount },
    });

    const mainPipeline = device.createRenderPipeline({
      layout: pipelineLayout,
      vertex: {
        module: shaderModule,
        entryPoint: "vsMain",
        buffers: [
          {
            arrayStride: 48,
            attributes: [
              { shaderLocation: 0, offset: 0, format: "float32x3" },
              { shaderLocation: 1, offset: 12, format: "float32x3" },
              { shaderLocation: 2, offset: 24, format: "float32x3" },
              { shaderLocation: 3, offset: 36, format: "float32x3" },
            ],
          },
        ],
      },
      fragment: {
        module: shaderModule,
        entryPoint: "fsMain",
        targets: [{ format: presentationFormat }],
      },
      primitive: { topology: "triangle-list", cullMode: "back", frontFace: "ccw" },
      depthStencil: {
        format: "depth24plus",
        depthWriteEnabled: true,
        depthCompare: "less",
      },
      multisample: { count: sampleCount },
    });

    // Light projection matrix (static key light)
    const keyLightDir = v3Norm([0.52, 0.72, 0.84]);
    const lightEye = v3Scale(keyLightDir, 6.0);
    const lightTarget = [0, 0.12, 0];
    const lightView = mat4LookAt(lightEye, lightTarget, [0, 1, 0]);
    const lightProj = mat4OrthoZO(-2.2, 2.2, -2.2, 2.2, 1.5, 11.0);
    const lightViewProj = mat4Multiply(lightProj, lightView);

    // Offscreen MSAA color & depth attachments
    let msaaColorTex = null;
    let msaaColorView = null;
    let depthTex = null;
    let depthView = null;
    let curWidth = 0;
    let curHeight = 0;

    function ensureAttachments() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (w === curWidth && h === curHeight && msaaColorTex && depthTex) {
        return;
      }
      curWidth = w;
      curHeight = h;
      canvas.width = w;
      canvas.height = h;

      if (msaaColorTex) msaaColorTex.destroy();
      if (depthTex) depthTex.destroy();

      msaaColorTex = device.createTexture({
        size: [w, h],
        sampleCount,
        format: presentationFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      msaaColorView = msaaColorTex.createView();

      depthTex = device.createTexture({
        size: [w, h],
        sampleCount,
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      depthView = depthTex.createView();
    }

    // Orbit camera state
    let yaw = 0.08;
    let pitch = 0.04;
    let targetYaw = yaw;
    let targetPitch = pitch;
    let zoom = 1.0;
    let targetZoom = 1.0;

    let dragging = false;
    let activePointerId = -1;
    let lastX = 0;
    let lastY = 0;

    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const sens = 0.0068;
      targetYaw -= dx * sens;
      targetPitch = Math.max(-1.32, Math.min(1.32, targetPitch + dy * sens));
    });

    function endDrag(e) {
      if (e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = -1;
      canvas.style.cursor = "grab";
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = Math.exp(e.deltaY * 0.0012);
        targetZoom = Math.max(0.55, Math.min(2.4, targetZoom * factor));
      },
      { passive: false }
    );

    window.addEventListener("resize", ensureAttachments);
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(ensureAttachments).observe(canvas);
    }

    ensureAttachments();

    let lastTime = performance.now();

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      ensureAttachments();

      const damp = 1.0 - Math.exp(-14.0 * dt);
      yaw += (targetYaw - yaw) * damp;
      pitch += (targetPitch - pitch) * damp;
      zoom += (targetZoom - zoom) * damp;

      const aspect = curWidth / Math.max(1, curHeight);
      const fovY = (36 * Math.PI) / 180;
      const halfFovY = fovY * 0.5;
      const halfFovX = Math.atan(Math.tan(halfFovY) * aspect);

      // Fit bounding radius (ears & whiskers included) cleanly for square, landscape, and portrait viewports
      const fitRadius = 1.48;
      const distV = fitRadius / Math.sin(halfFovY);
      const distH = fitRadius / Math.sin(halfFovX);
      const distance = Math.max(distV, distH) * 1.12 * zoom;

      const lookTarget = [0, 0.14, 0];
      const cosP = Math.cos(pitch);
      const camPos = [
        lookTarget[0] + distance * cosP * Math.sin(yaw),
        lookTarget[1] + distance * Math.sin(pitch),
        lookTarget[2] + distance * cosP * Math.cos(yaw),
      ];

      const view = mat4LookAt(camPos, lookTarget, [0, 1, 0]);
      const proj = mat4PerspectiveZO(fovY, aspect, 0.2, 40.0);
      const viewProj = mat4Multiply(proj, view);

      uniformData.set(viewProj, 0);
      uniformData.set(lightViewProj, 16);
      uniformData[32] = camPos[0];
      uniformData[33] = camPos[1];
      uniformData[34] = camPos[2];
      uniformData[35] = aspect;
      uniformData[36] = keyLightDir[0];
      uniformData[37] = keyLightDir[1];
      uniformData[38] = keyLightDir[2];
      uniformData[39] = 0;
      uniformData[40] = now * 0.001;
      uniformData[41] = 1.0 / curWidth;
      uniformData[42] = 1.0 / curHeight;
      uniformData[43] = 0;

      device.queue.writeBuffer(uniformBuffer, 0, uniformData);

      const encoder = device.createCommandEncoder();

      // Pass 1: Shadow map
      const shadowPass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView,
          depthClearValue: 1.0,
          depthLoadOp: "clear",
          depthStoreOp: "store",
        },
      });
      shadowPass.setPipeline(shadowPipeline);
      shadowPass.setBindGroup(0, shadowBindGroup);
      shadowPass.setVertexBuffer(0, vertexBuffer);
      shadowPass.setIndexBuffer(indexBuffer, "uint32");
      shadowPass.drawIndexed(geo.indexCount);
      shadowPass.end();

      // Pass 2: Background + Cat mesh with 4x MSAA
      const swapView = context.getCurrentTexture().createView();
      const mainPass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: msaaColorView,
            resolveTarget: swapView,
            clearValue: { r: 0.9, g: 0.92, b: 0.96, a: 1.0 },
            loadOp: "clear",
            storeOp: "discard",
          },
        ],
        depthStencilAttachment: {
          view: depthView,
          depthClearValue: 1.0,
          depthLoadOp: "clear",
          depthStoreOp: "discard",
        },
      });

      mainPass.setPipeline(bgPipeline);
      mainPass.setBindGroup(0, bindGroup);
      mainPass.draw(3);

      mainPass.setPipeline(mainPipeline);
      mainPass.setBindGroup(0, bindGroup);
      mainPass.setVertexBuffer(0, vertexBuffer);
      mainPass.setIndexBuffer(indexBuffer, "uint32");
      mainPass.drawIndexed(geo.indexCount);
      mainPass.end();

      device.queue.submit([encoder.finish()]);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  init().catch((err) => {
    showUnsupported(
      "WebGPU の初期化に失敗しました",
      err && err.message ? err.message : String(err)
    );
  });
})();
