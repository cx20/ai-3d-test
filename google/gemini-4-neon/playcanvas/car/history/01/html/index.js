(() => {
  'use strict';

  const canvas = document.getElementById('app');
  if (!canvas) return;
  canvas.style.touchAction = 'none';
  canvas.style.display = 'block';
  canvas.style.cursor = 'grab';

  const app = new pc.Application(canvas, {
    graphicsDeviceOptions: {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    }
  });

  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  const device = app.graphicsDevice;
  const BG_COLOR = new pc.Color(0.84, 0.87, 0.91);

  // ---------- Math & Interpolation Helpers ----------
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function sampleCurve(keys, z) {
    if (z <= keys[0][0]) return keys[0][1];
    const last = keys.length - 1;
    if (z >= keys[last][0]) return keys[last][1];
    for (let i = 0; i < last; i++) {
      const k0 = keys[i];
      const k1 = keys[i + 1];
      if (z <= k1[0]) {
        const t = (z - k0[0]) / (k1[0] - k0[0]);
        const s = t * t * (3 - 2 * t);
        return lerp(k0[1], k1[1], s);
      }
    }
    return keys[last][1];
  }

  // ---------- Procedural Textures & Studio IBL ----------
  function createStudioCubemap(size) {
    const tex = new pc.Texture(device, {
      width: size,
      height: size,
      format: pc.PIXELFORMAT_RGBA8,
      cubemap: true,
      mipmaps: true,
      minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
      magFilter: pc.FILTER_LINEAR,
      addressU: pc.ADDRESS_CLAMP_TO_EDGE,
      addressV: pc.ADDRESS_CLAMP_TO_EDGE
    });

    for (let face = 0; face < 6; face++) {
      const data = tex.lock({ face });
      for (let y = 0; y < size; y++) {
        const v = ((y + 0.5) / size) * 2 - 1;
        for (let x = 0; x < size; x++) {
          const u = ((x + 0.5) / size) * 2 - 1;
          let dx = 0, dy = 0, dz = 0;
          if (face === 0) { dx = 1; dy = -v; dz = -u; }
          else if (face === 1) { dx = -1; dy = -v; dz = u; }
          else if (face === 2) { dx = u; dy = 1; dz = v; }
          else if (face === 3) { dx = u; dy = -1; dz = -v; }
          else if (face === 4) { dx = u; dy = -v; dz = 1; }
          else { dx = -u; dy = -v; dz = -1; }

          const invLen = 1 / Math.hypot(dx, dy, dz);
          dx *= invLen;
          dy *= invLen;
          dz *= invLen;

          // Studio dome gradient with dark horizon band for automotive reflections
          let r, g, b;
          if (dy >= 0) {
            const h = Math.pow(dy, 0.55);
            r = lerp(0.55, 0.92, h);
            g = lerp(0.60, 0.95, h);
            b = lerp(0.68, 1.00, h);
          } else {
            const f = Math.pow(-dy, 0.5);
            r = lerp(0.32, 0.58, f);
            g = lerp(0.35, 0.61, f);
            b = lerp(0.40, 0.66, f);
          }

          // Horizon contrast strip
          const horizon = Math.exp(-Math.pow((dy - 0.04) * 10, 2));
          r *= 1 - 0.45 * horizon;
          g *= 1 - 0.42 * horizon;
          b *= 1 - 0.36 * horizon;

          // Overhead & side studio softboxes
          const topStrip = smoothstep(0.58, 0.78, dy) * smoothstep(0.55, 0.12, Math.abs(dx));
          const leftBox = smoothstep(0.45, 0.85, dx) * smoothstep(0.08, 0.25, dy) * smoothstep(0.65, 0.35, dy);
          const rightBox = smoothstep(0.45, 0.85, -dx) * smoothstep(0.12, 0.30, dy) * smoothstep(0.62, 0.38, dy);
          const frontKey = smoothstep(0.55, 0.90, dz) * smoothstep(0.15, 0.45, dy);
          const boost = topStrip * 1.15 + leftBox * 0.95 + rightBox * 0.7 + frontKey * 0.65;

          const idx = (y * size + x) * 4;
          data[idx] = clamp(Math.round((r + boost * 1.00) * 255), 0, 255);
          data[idx + 1] = clamp(Math.round((g + boost * 0.99) * 255), 0, 255);
          data[idx + 2] = clamp(Math.round((b + boost * 0.97) * 255), 0, 255);
          data[idx + 3] = 255;
        }
      }
      tex.unlock();
    }
    return tex;
  }

  function createRadialShadowTexture(size, inner, power) {
    const tex = new pc.Texture(device, {
      width: size,
      height: size,
      format: pc.PIXELFORMAT_RGBA8,
      mipmaps: true,
      minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
      magFilter: pc.FILTER_LINEAR,
      addressU: pc.ADDRESS_CLAMP_TO_EDGE,
      addressV: pc.ADDRESS_CLAMP_TO_EDGE
    });
    const data = tex.lock();
    for (let y = 0; y < size; y++) {
      const ny = ((y + 0.5) / size) * 2 - 1;
      for (let x = 0; x < size; x++) {
        const nx = ((x + 0.5) / size) * 2 - 1;
        const dist = Math.hypot(nx, ny);
        const t = clamp((dist - inner) / (1 - inner), 0, 1);
        const alpha = Math.pow(1 - t * t * (3 - 2 * t), power);
        const idx = (y * size + x) * 4;
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    tex.unlock();
    return tex;
  }

  // ---------- Procedural Mesh Builders ----------
  function buildMesh(positions, indices, normals, uvs) {
    const mesh = new pc.Mesh(device);
    mesh.setPositions(positions);
    mesh.setNormals(normals || pc.calculateNormals(positions, indices));
    if (uvs) mesh.setUvs(0, uvs);
    mesh.setIndices(indices);
    mesh.update(pc.PRIMITIVE_TRIANGLES);
    return mesh;
  }

  function createLoftMesh(rings, closedLoop, capStart, capEnd) {
    const positions = [];
    const indices = [];
    const ringCount = rings.length;
    const ptsPerRing = rings[0].length;

    for (let i = 0; i < ringCount; i++) {
      for (let j = 0; j < ptsPerRing; j++) {
        const p = rings[i][j];
        positions.push(p[0], p[1], p[2]);
      }
    }

    const segs = closedLoop ? ptsPerRing : ptsPerRing - 1;
    for (let i = 0; i < ringCount - 1; i++) {
      const rowA = i * ptsPerRing;
      const rowB = (i + 1) * ptsPerRing;
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % ptsPerRing;
        const a = rowA + j;
        const d = rowA + jn;
        const b = rowB + j;
        const c = rowB + jn;
        indices.push(a, d, b, d, c, b);
      }
    }

    const addCap = (ringIdx, reverse) => {
      let cx = 0, cy = 0, cz = 0;
      const ring = rings[ringIdx];
      for (let j = 0; j < ptsPerRing; j++) {
        cx += ring[j][0];
        cy += ring[j][1];
        cz += ring[j][2];
      }
      const centerIdx = positions.length / 3;
      positions.push(cx / ptsPerRing, cy / ptsPerRing, cz / ptsPerRing);
      const base = ringIdx * ptsPerRing;
      for (let j = 0; j < ptsPerRing; j++) {
        const jn = (j + 1) % ptsPerRing;
        if (reverse) indices.push(centerIdx, base + jn, base + j);
        else indices.push(centerIdx, base + j, base + jn);
      }
    };

    if (capStart) addCap(0, true);
    if (capEnd) addCap(ringCount - 1, false);
    return buildMesh(positions, indices);
  }

  function createLatheX(profile, segments, closedProfile) {
    const positions = [];
    const indices = [];
    const pLen = profile.length;

    for (let i = 0; i < pLen; i++) {
      const [px, pr] = profile[i];
      for (let s = 0; s < segments; s++) {
        const a = (s / segments) * Math.PI * 2;
        positions.push(px, pr * Math.cos(a), pr * Math.sin(a));
      }
    }

    const ringSegs = closedProfile ? pLen : pLen - 1;
    for (let i = 0; i < ringSegs; i++) {
      const rA = i * segments;
      const rB = ((i + 1) % pLen) * segments;
      for (let s = 0; s < segments; s++) {
        const sn = (s + 1) % segments;
        const a = rA + s;
        const d = rA + sn;
        const b = rB + s;
        const c = rB + sn;
        indices.push(a, d, b, d, c, b);
      }
    }
    return buildMesh(positions, indices);
  }

  function createBoxMesh(sx, sy, sz) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const faces = [
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] }
    ];
    const pos = [], nor = [], idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      for (const v of f.v) {
        pos.push(v[0], v[1], v[2]);
        nor.push(f.n[0], f.n[1], f.n[2]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return buildMesh(pos, idx, nor);
  }

  function createPlaneMesh(sx, sz) {
    const hx = sx * 0.5, hz = sz * 0.5;
    const pos = [-hx, 0, hz, hx, 0, hz, hx, 0, -hz, -hx, 0, -hz];
    const nor = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    const idx = [0, 1, 2, 0, 2, 3];
    return buildMesh(pos, idx, nor, uvs);
  }

  function createDiscMesh(radius, segments) {
    const pos = [0, 0, 0];
    const nor = [0, 1, 0];
    const uvs = [0.5, 0.5];
    const idx = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      pos.push(cx * radius, 0, cz * radius);
      nor.push(0, 1, 0);
      uvs.push(0.5 + cx * 0.5, 0.5 + cz * 0.5);
    }
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      idx.push(0, 1 + next, 1 + i);
    }
    return buildMesh(pos, idx, nor, uvs);
  }

  function createTubeAlongCurve(points, rx, ry, segs) {
    const rings = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;

      let ux = 0, uy = 1, uz = 0;
      if (Math.abs(ty) > 0.92) { ux = 0; uy = 0; uz = 1; }
      let nx = uy * tz - uz * ty;
      let ny = uz * tx - ux * tz;
      let nz = ux * ty - uy * tx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;

      const ring = [];
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const ca = Math.cos(a) * rx;
        const sa = Math.sin(a) * ry;
        ring.push([
          p[0] + nx * ca + bx * sa,
          p[1] + ny * ca + by * sa,
          p[2] + nz * ca + bz * sa
        ]);
      }
      rings.push(ring);
    }
    return createLoftMesh(rings, true, true, true);
  }

  function createWheelArchLiner(radius, width, segs) {
    const rings = [];
    const x0 = -width * 0.5;
    const x1 = width * 0.5;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI; // 0 (+Z) to PI (-Z) over top
      const cy = Math.sin(a) * radius;
      const cz = Math.cos(a) * radius;
      rings.push([[x0, cy, cz], [x1, cy, cz]]);
    }
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      pos.push(rings[i][0][0], rings[i][0][1], rings[i][0][2]);
      pos.push(rings[i][1][0], rings[i][1][1], rings[i][1][2]);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    return buildMesh(pos, idx);
  }

  // ---------- Material & Entity Helpers ----------
  function makeMaterial(opts) {
    const m = new pc.StandardMaterial();
    m.useMetalness = true;
    if (opts.color) m.diffuse = new pc.Color(opts.color[0], opts.color[1], opts.color[2]);
    if (opts.metalness !== undefined) m.metalness = opts.metalness;
    if (opts.gloss !== undefined) m.gloss = opts.gloss;
    if (opts.clearCoat !== undefined) m.clearCoat = opts.clearCoat;
    if (opts.clearCoatGloss !== undefined) m.clearCoatGloss = opts.clearCoatGloss;
    if (opts.emissive) m.emissive = new pc.Color(opts.emissive[0], opts.emissive[1], opts.emissive[2]);
    if (opts.emissiveIntensity !== undefined) m.emissiveIntensity = opts.emissiveIntensity;
    if (opts.opacity !== undefined) {
      m.opacity = opts.opacity;
      m.blendType = pc.BLEND_NORMAL;
      m.depthWrite = opts.depthWrite !== undefined ? opts.depthWrite : false;
    }
    if (opts.cull !== undefined) m.cull = opts.cull;
    if (opts.useLighting !== undefined) m.useLighting = opts.useLighting;
    if (opts.opacityMap) {
      m.opacityMap = opts.opacityMap;
      m.opacityMapChannel = 'a';
    }
    m.update();
    return m;
  }

  function addPart(parent, mesh, material, pos, rot, scale, shadowOpts) {
    const e = new pc.Entity();
    if (pos) e.setLocalPosition(pos[0], pos[1], pos[2]);
    if (rot) e.setLocalEulerAngles(rot[0], rot[1], rot[2]);
    if (scale) e.setLocalScale(scale[0], scale[1], scale[2]);
    e.addComponent('render', {
      meshInstances: [new pc.MeshInstance(mesh, material)],
      castShadows: shadowOpts ? shadowOpts.cast !== false : true,
      receiveShadows: shadowOpts ? shadowOpts.receive !== false : true
    });
    parent.addChild(e);
    return e;
  }

  // ---------- Scene Setup (Environment, Lights, Floor) ----------
  const cubemap = createStudioCubemap(128);
  if (pc.EnvLighting && pc.EnvLighting.generateAtlas) {
    app.scene.envAtlas = pc.EnvLighting.generateAtlas(cubemap);
  }
  app.scene.skyboxIntensity = 1.15;
  app.scene.exposure = 1.12;
  if (app.scene.fog && typeof app.scene.fog === 'object') {
    app.scene.fog.type = pc.FOG_LINEAR;
    app.scene.fog.color = BG_COLOR.clone();
    app.scene.fog.start = 15;
    app.scene.fog.end = 38;
  }

  const keyLight = new pc.Entity('KeyLight');
  keyLight.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1.0, 0.98, 0.95),
    intensity: 1.55,
    castShadows: true,
    shadowResolution: 2048,
    shadowDistance: 12,
    shadowBias: 0.18,
    normalOffsetBias: 0.04,
    shadowType: pc.SHADOW_PCF3_32F !== undefined ? pc.SHADOW_PCF3_32F : pc.SHADOW_PCF3
  });
  keyLight.setEulerAngles(48, 36, 0);
  app.root.addChild(keyLight);

  const fillLight = new pc.Entity('FillLight');
  fillLight.addComponent('light', {
    type: 'directional',
    color: new pc.Color(0.84, 0.90, 1.0),
    intensity: 0.55,
    castShadows: false
  });
  fillLight.setEulerAngles(32, -130, 0);
  app.root.addChild(fillLight);

  const rimLight = new pc.Entity('RimLight');
  rimLight.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1.0, 0.95, 0.88),
    intensity: 0.65,
    castShadows: false
  });
  rimLight.setEulerAngles(28, 165, 0);
  app.root.addChild(rimLight);

  // Studio floor
  const floorMat = makeMaterial({
    color: [0.80, 0.83, 0.87],
    metalness: 0.04,
    gloss: 0.42
  });
  addPart(app.root, createDiscMesh(42, 64), floorMat, [0, 0, 0], null, null, { cast: false, receive: true });

  // ---------- Car Materials ----------
  const mats = {
    body: makeMaterial({
      color: [0.03, 0.13, 0.34],
      metalness: 0.78,
      gloss: 0.86,
      clearCoat: 1.0,
      clearCoatGloss: 0.96
    }),
    glossBlack: makeMaterial({
      color: [0.03, 0.035, 0.045],
      metalness: 0.18,
      gloss: 0.92,
      clearCoat: 0.8,
      clearCoatGloss: 0.94
    }),
    matteBlack: makeMaterial({
      color: [0.05, 0.055, 0.06],
      metalness: 0.05,
      gloss: 0.28,
      cull: pc.CULLFACE_NONE
    }),
    interior: makeMaterial({
      color: [0.08, 0.085, 0.095],
      metalness: 0.05,
      gloss: 0.30
    }),
    chrome: makeMaterial({
      color: [0.92, 0.94, 0.96],
      metalness: 0.98,
      gloss: 0.96
    }),
    alloy: makeMaterial({
      color: [0.80, 0.82, 0.86],
      metalness: 0.92,
      gloss: 0.90
    }),
    alloyDark: makeMaterial({
      color: [0.18, 0.20, 0.24],
      metalness: 0.85,
      gloss: 0.78
    }),
    tire: makeMaterial({
      color: [0.045, 0.048, 0.052],
      metalness: 0.02,
      gloss: 0.24
    }),
    brakeDisc: makeMaterial({
      color: [0.62, 0.64, 0.68],
      metalness: 0.90,
      gloss: 0.72
    }),
    caliper: makeMaterial({
      color: [0.78, 0.07, 0.08],
      metalness: 0.35,
      gloss: 0.84,
      clearCoat: 0.6,
      clearCoatGloss: 0.9
    }),
    glass: makeMaterial({
      color: [0.04, 0.06, 0.09],
      metalness: 0.15,
      gloss: 0.97,
      clearCoat: 1.0,
      clearCoatGloss: 0.99,
      opacity: 0.72,
      depthWrite: true
    }),
    lensClear: makeMaterial({
      color: [0.88, 0.94, 1.0],
      metalness: 0.1,
      gloss: 0.98,
      clearCoat: 1.0,
      clearCoatGloss: 0.99,
      opacity: 0.34,
      depthWrite: false
    }),
    headlightLED: makeMaterial({
      color: [0.95, 0.98, 1.0],
      emissive: [0.95, 0.98, 1.0],
      emissiveIntensity: 3.2,
      metalness: 0.1,
      gloss: 0.9
    }),
    taillightLED: makeMaterial({
      color: [0.7, 0.02, 0.03],
      emissive: [1.0, 0.06, 0.04],
      emissiveIntensity: 2.8,
      metalness: 0.1,
      gloss: 0.9
    }),
    amberLED: makeMaterial({
      color: [0.9, 0.45, 0.04],
      emissive: [1.0, 0.55, 0.05],
      emissiveIntensity: 1.6,
      metalness: 0.1,
      gloss: 0.9
    }),
    plate: makeMaterial({
      color: [0.88, 0.90, 0.92],
      metalness: 0.1,
      gloss: 0.6
    })
  };

  // ---------- Car Geometry & Assembly ----------
  const carRoot = new pc.Entity('Car');
  app.root.addChild(carRoot);

  const WHEEL_R = 0.34;
  const WHEEL_X = 0.80;
  const FRONT_Z = 1.42;
  const REAR_Z = -1.40;
  const ARCH_R = 0.405;

  // 1. Lower Body Shell (Lofted with sculpted wheel arches)
  function createLowerBodyMesh() {
    const widthCurve = [
      [-2.32, 0.56], [-2.22, 0.78], [-2.05, 0.89], [-1.72, 0.94],
      [-1.40, 0.96], [-0.92, 0.93], [0.00, 0.91], [0.92, 0.92],
      [1.42, 0.94], [1.85, 0.90], [2.14, 0.82], [2.27, 0.68], [2.34, 0.48]
    ];
    const beltCurve = [
      [-2.32, 0.82], [-2.18, 0.93], [-1.92, 0.97], [-1.40, 0.97],
      [-0.60, 0.93], [0.30, 0.91], [0.92, 0.89], [1.42, 0.85],
      [1.92, 0.76], [2.18, 0.66], [2.30, 0.56], [2.34, 0.46]
    ];
    const botCurve = [
      [-2.32, 0.28], [-2.12, 0.21], [-1.85, 0.18], [-1.00, 0.17],
      [1.00, 0.17], [1.85, 0.18], [2.16, 0.20], [2.34, 0.25]
    ];
    const crownCurve = [
      [-2.32, 0.015], [-1.90, 0.035], [-1.10, 0.035], [0.85, 0.04],
      [1.55, 0.065], [2.10, 0.045], [2.34, 0.012]
    ];

    // Dense Z sampling around wheel arches and ends
    const zSet = new Set();
    const addRange = (a, b, n) => {
      for (let i = 0; i <= n; i++) zSet.add(Number(lerp(a, b, i / n).toFixed(4)));
    };
    addRange(-2.32, -1.86, 8);
    addRange(-1.86, -0.94, 18);
    addRange(-0.94, 0.96, 10);
    addRange(0.96, 1.88, 18);
    addRange(1.88, 2.34, 9);
    const zList = Array.from(zSet).sort((a, b) => a - b);

    const rings = [];
    for (const z of zList) {
      const w = sampleCurve(widthCurve, z);
      const yBelt = sampleCurve(beltCurve, z);
      const yBot = sampleCurve(botCurve, z);
      const crown = sampleCurve(crownCurve, z);

      let archY = yBot;
      let archFlare = 0;
      for (const wz of [REAR_Z, FRONT_Z]) {
        const dz = z - wz;
        if (Math.abs(dz) < ARCH_R) {
          const lift = WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - dz * dz);
          if (lift > archY) archY = lift;
          archFlare = Math.max(archFlare, Math.cos((dz / ARCH_R) * Math.PI * 0.5) * 0.028);
        }
      }

      const wSide = w + archFlare;
      const ySideBot = Math.min(archY, yBelt - 0.14);
      const yMid = lerp(ySideBot, yBelt, 0.48);
      const yUpper = lerp(ySideBot, yBelt, 0.78);
      const yTop = yBelt + crown;
      const underX = Math.min(0.54, w * 0.75);

      // Half profile from bottom-right -> top-center
      const rightPts = [
        [underX, yBot],
        [Math.max(underX + 0.04, wSide * 0.90), ySideBot],
        [wSide * 0.985, lerp(ySideBot, yMid, 0.45)],
        [wSide, yMid],
        [wSide * 0.975, yUpper],
        [w * 0.90, yBelt],
        [w * 0.68, yBelt + crown * 0.68],
        [w * 0.34, yTop - 0.004]
      ];

      // Full closed ring (CCW when viewed from +Z)
      const ring = [];
      for (const p of rightPts) ring.push([p[0], p[1], z]);
      ring.push([0, yTop, z]);
      for (let i = rightPts.length - 1; i >= 0; i--) {
        ring.push([-rightPts[i][0], rightPts[i][1], z]);
      }
      ring.push([0, yBot, z]);
      rings.push(ring);
    }

    return createLoftMesh(rings, true, true, true);
  }

  addPart(carRoot, createLowerBodyMesh(), mats.body);

  // Wheel arch inner liners (prevents any see-through behind tires)
  const linerMesh = createWheelArchLiner(ARCH_R - 0.006, 0.30, 18);
  for (const sx of [1, -1]) {
    for (const wz of [FRONT_Z, REAR_Z]) {
      addPart(carRoot, linerMesh, mats.matteBlack, [sx * 0.71, WHEEL_R, wz], null, null, { cast: false, receive: true });
    }
  }

  // 2. Greenhouse (Glass Cabin + Painted Roof & Pillars + Chrome Trim)
  const cabinZ = [-1.82, -1.48, -1.06, -0.58, -0.10, 0.32, 0.64, 0.96];
  const cabinHalfWBot = [0.68, 0.74, 0.77, 0.78, 0.78, 0.77, 0.76, 0.74];
  const cabinHalfWTop = [0.56, 0.58, 0.60, 0.61, 0.61, 0.60, 0.64, 0.71];
  const cabinYBot = [0.92, 0.93, 0.92, 0.90, 0.89, 0.88, 0.87, 0.86];
  const cabinYTop = [0.96, 1.13, 1.29, 1.37, 1.38, 1.34, 1.14, 0.90];

  function createCabinGlassMesh() {
    const rings = [];
    for (let i = 0; i < cabinZ.length; i++) {
      const z = cabinZ[i];
      const wb = cabinHalfWBot[i];
      const wt = cabinHalfWTop[i];
      const yb = cabinYBot[i];
      const yt = cabinYTop[i];
      const ym = lerp(yb, yt, 0.55);
      const wm = lerp(wb, wt, 0.45) + 0.015;
      const yPeak = yt + (i >= 2 && i <= 5 ? 0.025 : 0.008);

      const ring = [
        [wb, yb, z],
        [wm, ym, z],
        [wt, yt, z],
        [0, yPeak, z],
        [-wt, yt, z],
        [-wm, ym, z],
        [-wb, yb, z],
        [0, yb, z]
      ];
      rings.push(ring);
    }
    return createLoftMesh(rings, true, true, true);
  }

  addPart(carRoot, createCabinGlassMesh(), mats.glass, null, null, null, { cast: false, receive: true });

  // Painted Roof Panel (from windshield top to rear glass top)
  function createRoofPanelMesh() {
    const zSamples = [-1.06, -0.78, -0.45, -0.10, 0.24];
    const wCurve = [[-1.06, 0.59], [-0.55, 0.615], [-0.10, 0.615], [0.24, 0.60]];
    const yCurve = [[-1.06, 1.305], [-0.62, 1.378], [-0.12, 1.388], [0.24, 1.352]];
    const rings = [];
    for (const z of zSamples) {
      const w = sampleCurve(wCurve, z);
      const y = sampleCurve(yCurve, z);
      const ring = [
        [w, y - 0.018, z],
        [w * 0.96, y + 0.006, z],
        [w * 0.52, y + 0.026, z],
        [0, y + 0.032, z],
        [-w * 0.52, y + 0.026, z],
        [-w * 0.96, y + 0.006, z],
        [-w, y - 0.018, z],
        [0, y - 0.022, z]
      ];
      rings.push(ring);
    }
    return createLoftMesh(rings, true, true, true);
  }
  addPart(carRoot, createRoofPanelMesh(), mats.body);

  // A-pillar -> Roof rail -> C-pillar painted arches + Chrome window trim
  for (const sx of [1, -1]) {
    const archPts = [
      [sx * 0.74, 0.88, 0.94],
      [sx * 0.69, 1.07, 0.64],
      [sx * 0.61, 1.33, 0.28],
      [sx * 0.615, 1.385, -0.10],
      [sx * 0.615, 1.375, -0.58],
      [sx * 0.595, 1.295, -1.06],
      [sx * 0.65, 1.13, -1.48],
      [sx * 0.71, 0.94, -1.80]
    ];
    addPart(carRoot, createTubeAlongCurve(archPts, 0.034, 0.028, 10), mats.body);

    const chromeUpper = [
      [sx * 0.745, 0.91, 0.72],
      [sx * 0.645, 1.30, 0.24],
      [sx * 0.64, 1.355, -0.12],
      [sx * 0.64, 1.345, -0.58],
      [sx * 0.635, 1.26, -1.02],
      [sx * 0.74, 0.96, -1.36]
    ];
    addPart(carRoot, createTubeAlongCurve(chromeUpper, 0.008, 0.008, 6), mats.chrome, null, null, null, { cast: false, receive: true });

    const chromeLower = [
      [sx * 0.79, 0.895, 0.80],
      [sx * 0.805, 0.905, 0.15],
      [sx * 0.805, 0.922, -0.55],
      [sx * 0.785, 0.945, -1.34]
    ];
    addPart(carRoot, createTubeAlongCurve(chromeLower, 0.008, 0.008, 6), mats.chrome, null, null, null, { cast: false, receive: true });

    // B-Pillar (gloss black)
    const bPillarPts = [
      [sx * 0.77, 0.91, -0.22],
      [sx * 0.71, 1.14, -0.25],
      [sx * 0.63, 1.35, -0.28]
    ];
    addPart(carRoot, createTubeAlongCurve(bPillarPts, 0.026, 0.012, 8), mats.glossBlack, null, null, null, { cast: false, receive: true });
  }

  // Shark-fin antenna
  addPart(carRoot, createBoxMesh(0.032, 0.068, 0.16), mats.body, [0, 1.335, -0.88], [-18, 0, 0]);

  // 3. Interior Silhouette (visible subtly through tinted glass)
  addPart(carRoot, createBoxMesh(1.36, 0.22, 0.50), mats.interior, [0, 0.78, 0.58], null, null, { cast: false, receive: false });
  addPart(carRoot, createBoxMesh(0.26, 0.28, 1.60), mats.interior, [0, 0.54, -0.10], null, null, { cast: false, receive: false });
  // Steering wheel (left-hand drive)
  const steeringWheel = createLatheX(
    [[-0.018, 0.15], [0.018, 0.15], [0.018, 0.178], [-0.018, 0.178]],
    20,
    true
  );
  addPart(carRoot, steeringWheel, mats.interior, [0.36, 0.87, 0.34], [0, 90, 22], null, { cast: false, receive: false });

  // Front seats + headrests + rear bench
  const seatBackMesh = createBoxMesh(0.46, 0.56, 0.12);
  const headrestMesh = createBoxMesh(0.24, 0.17, 0.10);
  for (const sx of [0.36, -0.36]) {
    addPart(carRoot, seatBackMesh, mats.interior, [sx, 0.76, -0.18], [-16, 0, 0], null, { cast: false, receive: false });
    addPart(carRoot, headrestMesh, mats.interior, [sx, 1.10, -0.26], [-12, 0, 0], null, { cast: false, receive: false });
  }
  addPart(carRoot, createBoxMesh(1.24, 0.48, 0.14), mats.interior, [0, 0.82, -1.00], [-20, 0, 0], null, { cast: false, receive: false });
  for (const sx of [0.38, -0.38]) {
    addPart(carRoot, headrestMesh, mats.interior, [sx, 1.09, -1.10], [-14, 0, 0], null, { cast: false, receive: false });
  }

  // 4. Front Fascia (Grille, Headlights, Splitter, Side Intakes)
  addPart(carRoot, createBoxMesh(0.96, 0.24, 0.08), mats.glossBlack, [0, 0.40, 2.30], [10, 0, 0]);
  // Grille chrome surround & horizontal slats
  addPart(carRoot, createBoxMesh(1.00, 0.022, 0.09), mats.chrome, [0, 0.525, 2.30], [10, 0, 0]);
  addPart(carRoot, createBoxMesh(0.92, 0.020, 0.09), mats.chrome, [0, 0.285, 2.31], [10, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const sy = 0.33 + i * 0.048;
    addPart(carRoot, createBoxMesh(0.90, 0.012, 0.06), mats.alloyDark, [0, sy, 2.32], [10, 0, 0]);
  }
  // Front splitter & lower lip
  addPart(carRoot, createBoxMesh(1.56, 0.035, 0.22), mats.glossBlack, [0, 0.205, 2.23]);
  // Front blank license plate mount
  addPart(carRoot, createBoxMesh(0.42, 0.10, 0.02), mats.plate, [0, 0.34, 2.355], [6, 0, 0]);

  // Headlights & front side air intakes
  const projectorMesh = createLatheX(
    [[-0.02, 0.0], [-0.02, 0.034], [0.02, 0.034], [0.032, 0.022], [0.035, 0.0]],
    16,
    false
  );
  for (const sx of [1, -1]) {
    const hl = new pc.Entity();
    hl.setLocalPosition(sx * 0.65, 0.635, 2.13);
    hl.setLocalEulerAngles(8, sx * 24, sx * -5);
    carRoot.addChild(hl);

    addPart(hl, createBoxMesh(0.40, 0.11, 0.12), mats.glossBlack, [0, 0, -0.02]);
    // Dual LED projectors
    addPart(hl, projectorMesh, mats.headlightLED, [-sx * 0.06, 0.006, 0.03], [0, 90, 0], null, { cast: false, receive: false });
    addPart(hl, projectorMesh, mats.headlightLED, [sx * 0.07, 0.006, 0.025], [0, 90, 0], null, { cast: false, receive: false });
    // Signature DRL LED bar
    addPart(hl, createBoxMesh(0.38, 0.016, 0.025), mats.headlightLED, [0, -0.036, 0.045], null, null, { cast: false, receive: false });
    addPart(hl, createBoxMesh(0.018, 0.065, 0.025), mats.headlightLED, [sx * 0.185, -0.005, 0.042], [0, 0, sx * -16], null, { cast: false, receive: false });
    // Clear outer lens
    addPart(hl, createBoxMesh(0.42, 0.125, 0.03), mats.lensClear, [0, 0, 0.055], null, null, { cast: false, receive: false });

    // Lower bumper side intake
    addPart(carRoot, createBoxMesh(0.30, 0.14, 0.08), mats.glossBlack, [sx * 0.66, 0.34, 2.17], [6, sx * 20, 0]);
    addPart(carRoot, createBoxMesh(0.28, 0.014, 0.06), mats.chrome, [sx * 0.66, 0.34, 2.19], [6, sx * 20, 0]);
  }

  // 5. Rear Fascia (Full-Width LED Taillight, Diffuser, Dual Exhaust, Lip Spoiler)
  addPart(carRoot, createBoxMesh(1.42, 0.085, 0.06), mats.glossBlack, [0, 0.77, -2.29]);
  // Full-width LED light bar + outer sculpted red clusters
  addPart(carRoot, createBoxMesh(1.38, 0.022, 0.03), mats.taillightLED, [0, 0.77, -2.32], null, null, { cast: false, receive: false });
  for (const sx of [1, -1]) {
    const tl = new pc.Entity();
    tl.setLocalPosition(sx * 0.66, 0.77, -2.24);
    tl.setLocalEulerAngles(0, sx * -22, 0);
    carRoot.addChild(tl);
    addPart(tl, createBoxMesh(0.36, 0.095, 0.08), mats.glossBlack, [0, 0, 0.01]);
    addPart(tl, createBoxMesh(0.32, 0.048, 0.03), mats.taillightLED, [0, 0.008, -0.028], null, null, { cast: false, receive: false });
    addPart(tl, createBoxMesh(0.26, 0.014, 0.02), mats.amberLED, [0, -0.028, -0.028], null, null, { cast: false, receive: false });
    addPart(tl, createBoxMesh(0.38, 0.105, 0.025), mats.lensClear, [0, 0, -0.04], null, null, { cast: false, receive: false });
  }

  // Subtle trunk lip spoiler
  addPart(carRoot, createBoxMesh(1.32, 0.026, 0.10), mats.glossBlack, [0, 0.945, -2.16], [14, 0, 0]);
  // Rear blank plate
  addPart(carRoot, createBoxMesh(0.42, 0.10, 0.02), mats.plate, [0, 0.56, -2.325], [-8, 0, 0]);

  // Rear diffuser & fins
  addPart(carRoot, createBoxMesh(1.34, 0.16, 0.14), mats.matteBlack, [0, 0.27, -2.24], [-10, 0, 0]);
  for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
    addPart(carRoot, createBoxMesh(0.022, 0.13, 0.16), mats.glossBlack, [fx, 0.24, -2.27], [-8, 0, 0]);
  }

  // Dual chrome exhaust tips (left & right)
  const exhaustMesh = createLatheX(
    [[-0.08, 0.046], [0.06, 0.048], [0.06, 0.040], [-0.05, 0.038]],
    20,
    true
  );
  const exhaustCore = createLatheX([[0.0, 0.0], [0.0, 0.038], [-0.04, 0.038]], 16, false);
  for (const sx of [1, -1]) {
    for (const offset of [0, 0.11]) {
      const ex = sx * (0.50 + offset);
      addPart(carRoot, exhaustMesh, mats.chrome, [ex, 0.25, -2.30], [0, 90, 0]);
      addPart(carRoot, exhaustCore, mats.matteBlack, [ex, 0.25, -2.29], [0, 90, 0], null, { cast: false, receive: false });
    }
  }

  // 6. Side Details (Side Skirts, Side Mirrors, Door Handles)
  const skirtMesh = createBoxMesh(0.08, 0.055, 1.92);
  const handleMesh = createBoxMesh(0.032, 0.028, 0.17);
  const mirrorHousing = createBoxMesh(0.19, 0.095, 0.13);
  const mirrorGlass = createBoxMesh(0.16, 0.075, 0.012);
  const mirrorStem = createBoxMesh(0.10, 0.038, 0.07);

  for (const sx of [1, -1]) {
    addPart(carRoot, skirtMesh, mats.glossBlack, [sx * 0.89, 0.185, 0.01]);
    // Front & rear door handles
    addPart(carRoot, handleMesh, mats.body, [sx * 0.905, 0.81, 0.06]);
    addPart(carRoot, handleMesh, mats.body, [sx * 0.915, 0.83, -0.82]);

    // Aerodynamic side mirror
    const mirror = new pc.Entity();
    mirror.setLocalPosition(sx * 0.84, 0.91, 0.56);
    carRoot.addChild(mirror);
    addPart(mirror, mirrorStem, mats.glossBlack, [sx * 0.05, 0.01, 0], [0, 0, sx * 16]);
    addPart(mirror, mirrorHousing, mats.body, [sx * 0.14, 0.045, -0.02], [0, sx * -10, sx * 4]);
    addPart(mirror, mirrorGlass, mats.chrome, [sx * 0.14, 0.045, -0.082], [0, sx * -10, sx * 4], null, { cast: false, receive: false });
    addPart(mirror, createBoxMesh(0.14, 0.012, 0.015), mats.amberLED, [sx * 0.15, 0.038, 0.045], [0, sx * -10, sx * 4], null, { cast: false, receive: false });
  }

  // 7. Wheels & Tires (Shared detailed meshes, 4 corners grounded at y = 0)
  function createTireMesh() {
    const profile = [
      [-0.125, 0.230],
      [-0.130, 0.275],
      [-0.124, 0.318],
      [-0.105, 0.336],
      [-0.060, 0.340],
      [0.060, 0.340],
      [0.105, 0.336],
      [0.124, 0.318],
      [0.130, 0.275],
      [0.125, 0.230],
      [0.105, 0.222],
      [-0.105, 0.222]
    ];
    return createLatheX(profile, 36, true);
  }

  function createRimBarrelMesh() {
    const profile = [
      [-0.112, 0.226],
      [0.108, 0.226],
      [0.116, 0.232],
      [0.116, 0.214],
      [0.095, 0.205],
      [-0.095, 0.205],
      [-0.112, 0.214]
    ];
    return createLatheX(profile, 36, true);
  }

  function createHubMesh() {
    const profile = [
      [-0.04, 0.0],
      [-0.04, 0.068],
      [0.055, 0.066],
      [0.072, 0.050],
      [0.078, 0.032],
      [0.078, 0.0]
    ];
    return createLatheX(profile, 24, false);
  }

  const tireMesh = createTireMesh();
  const rimBarrelMesh = createRimBarrelMesh();
  const hubMesh = createHubMesh();
  const spokeMesh = createBoxMesh(0.026, 0.165, 0.020);
  const lugMesh = createLatheX([[0.0, 0.0], [0.0, 0.009], [0.022, 0.009], [0.022, 0.0]], 10, false);
  const discMesh = createLatheX([[-0.015, 0.07], [0.015, 0.07], [0.015, 0.175], [-0.015, 0.175]], 28, true);
  const caliperMesh = createBoxMesh(0.058, 0.11, 0.065);

  const wheelPositions = [
    { x: WHEEL_X, z: FRONT_Z, side: 1, front: true },
    { x: -WHEEL_X, z: FRONT_Z, side: -1, front: true },
    { x: WHEEL_X, z: REAR_Z, side: 1, front: false },
    { x: -WHEEL_X, z: REAR_Z, side: -1, front: false }
  ];

  for (const wp of wheelPositions) {
    const wheelRoot = new pc.Entity();
    wheelRoot.setLocalPosition(wp.x, WHEEL_R, wp.z);
    // Rotate right-side wheels 180 deg around Y so outer face (+X locally) always faces outward
    wheelRoot.setLocalEulerAngles(0, wp.side === 1 ? 0 : 180, 0);
    carRoot.addChild(wheelRoot);

    addPart(wheelRoot, tireMesh, mats.tire);
    addPart(wheelRoot, rimBarrelMesh, mats.alloy);
    addPart(wheelRoot, hubMesh, mats.alloyDark);
    addPart(wheelRoot, discMesh, mats.brakeDisc, [-0.03, 0, 0], null, null, { cast: false, receive: true });

    // Red brake caliper positioned toward the center of the car
    const calZ = (wp.front ? -1 : 1) * wp.side * 0.145;
    addPart(wheelRoot, caliperMesh, mats.caliper, [-0.018, 0.02, calZ], [0, 0, 0], null, { cast: false, receive: true });

    // 5 pairs of Y-shaped twin spokes (10 spokes total) + 5 chrome lug nuts
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i / 5) * Math.PI * 2;
      for (const sgn of [-1, 1]) {
        const a = baseAngle + sgn * 0.17;
        const midR = 0.132;
        const sy = Math.cos(a) * midR;
        const sz = Math.sin(a) * midR;
        const deg = (a * 180) / Math.PI;
        addPart(
          wheelRoot,
          spokeMesh,
          mats.alloy,
          [0.068, sy, sz],
          [deg - sgn * 10, 0, -10],
          null,
          { cast: true, receive: true }
        );
      }

      const la = baseAngle + Math.PI / 5;
      addPart(
        wheelRoot,
        lugMesh,
        mats.chrome,
        [0.062, Math.cos(la) * 0.044, Math.sin(la) * 0.044],
        null,
        null,
        { cast: false, receive: false }
      );
    }

    // Center cap metallic ring
    const capRing = createLatheX(
      [[0.074, 0.024], [0.082, 0.024], [0.082, 0.030], [0.074, 0.030]],
      20,
      true
    );
    addPart(wheelRoot, capRing, mats.chrome, null, null, null, { cast: false, receive: false });
  }

  // 8. Ground Contact Shadows (Soft AO under chassis & each tire)
  const bodyShadowTex = createRadialShadowTexture(64, 0.32, 1.8);
  const tireShadowTex = createRadialShadowTexture(64, 0.18, 2.0);
  const bodyShadowMat = makeMaterial({
    color: [0, 0, 0],
    opacity: 0.62,
    opacityMap: bodyShadowTex,
    useLighting: false,
    depthWrite: false
  });
  const tireShadowMat = makeMaterial({
    color: [0, 0, 0],
    opacity: 0.72,
    opacityMap: tireShadowTex,
    useLighting: false,
    depthWrite: false
  });

  addPart(app.root, createPlaneMesh(2.35, 5.15), bodyShadowMat, [0, 0.003, 0.01], null, null, { cast: false, receive: false });
  const tireShadowPlane = createPlaneMesh(0.46, 0.76);
  for (const wp of wheelPositions) {
    addPart(app.root, tireShadowPlane, tireShadowMat, [wp.x, 0.004, wp.z], null, null, { cast: false, receive: false });
  }

  // ---------- Camera, Responsive Framing & Pointer Orbit Controls ----------
  const BASE_FOV = 36;
  const camera = new pc.Entity('Camera');
  camera.addComponent('camera', {
    clearColor: BG_COLOR,
    fov: BASE_FOV,
    nearClip: 0.1,
    farClip: 120,
    toneMapping: pc.TONEMAP_ACES,
    gammaCorrection: pc.GAMMA_SRGB
  });
  app.root.addChild(camera);

  const orbit = {
    yaw: 36,         // Front-left 3/4 initial view
    pitch: 16,
    targetYaw: 36,
    targetPitch: 16,
    zoom: 1.0,
    targetZoom: 1.0,
    minZoom: 0.55,
    maxZoom: 2.1,
    baseDist: 7.4,
    target: new pc.Vec3(0, 0.62, 0.02),
    camPos: new pc.Vec3()
  };

  function updateFraming() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    const aspect = w / h;
    const vRad = (BASE_FOV * Math.PI) / 180;
    const tanHalfV = Math.tan(vRad * 0.5);
    const tanHalfH = tanHalfV * aspect;
    const minTanHalf = Math.min(tanHalfV, tanHalfH);

    // Fits entire car comfortably in square viewport and avoids clipping on tall/portrait screens
    const fitRadius = 2.78;
    orbit.baseDist = fitRadius / minTanHalf;
  }

  function applyCameraTransform() {
    const dist = orbit.baseDist * orbit.zoom;
    const yawRad = (orbit.yaw * Math.PI) / 180;
    const pitchRad = (orbit.pitch * Math.PI) / 180;
    const cosP = Math.cos(pitchRad);

    orbit.camPos.set(
      orbit.target.x + Math.sin(yawRad) * cosP * dist,
      orbit.target.y + Math.sin(pitchRad) * dist,
      orbit.target.z + Math.cos(yawRad) * cosP * dist
    );
    camera.setPosition(orbit.camPos);
    camera.lookAt(orbit.target);
  }

  const pointers = new Map();
  let lastPinchDist = 0;

  function getPinchDistance() {
    const pts = Array.from(pointers.values());
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = 'grabbing';
    if (pointers.size === 2) lastPinchDist = getPinchDistance();
  });

  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (pointers.size === 1) {
      orbit.targetYaw -= dx * 0.34;
      orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.26, 4, 82);
    } else if (pointers.size === 2) {
      const dist = getPinchDistance();
      if (lastPinchDist > 0 && dist > 0) {
        orbit.targetZoom = clamp(orbit.targetZoom * (lastPinchDist / dist), orbit.minZoom, orbit.maxZoom);
      }
      lastPinchDist = dist;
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
    orbit.targetZoom = clamp(orbit.targetZoom * factor, orbit.minZoom, orbit.maxZoom);
  }, { passive: false });

  function handleResize() {
    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    app.resizeCanvas();
    updateFraming();
    applyCameraTransform();
  }
  window.addEventListener('resize', handleResize);

  // Cache static shadow map after initial frames to reduce GPU load during interaction
  let frameCount = 0;
  app.on('update', (dt) => {
    const t = 1 - Math.exp(-11 * Math.min(dt, 0.05));
    orbit.yaw = lerp(orbit.yaw, orbit.targetYaw, t);
    orbit.pitch = lerp(orbit.pitch, orbit.targetPitch, t);
    orbit.zoom = lerp(orbit.zoom, orbit.targetZoom, t);
    applyCameraTransform();

    if (frameCount === 2 && pc.SHADOWUPDATE_NONE !== undefined) {
      keyLight.light.shadowUpdateMode = pc.SHADOWUPDATE_NONE;
    }
    if (frameCount < 3) frameCount++;
  });

  updateFraming();
  applyCameraTransform();
  app.start();
})();
