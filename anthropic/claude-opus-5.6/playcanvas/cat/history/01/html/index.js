/*
 * お座りする茶トラの子猫 — PlayCanvas Engine 2.25.0 (WebGL 2)
 * 胴体と頭は符号付き距離関数 (SDF) をポリゴン化し、その表面に毛を植えています。
 * ドラッグ: 回転 / ホイール・ピンチ: ズーム
 */
(() => {
  'use strict';

  // ------------------------------------------------------------ 数学ヘルパー
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const normalize = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

  let seed = 20250;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const jitter = (s) => (random() - 0.5) * 2 * s;

  const hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
    const row = (b, c) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
  };

  // 頂点カラーはリニア空間で渡す
  const hex = (n) => [n >> 16 & 255, n >> 8 & 255, n & 255].map((c) => Math.pow(c / 255, 2.2));
  const PALETTE = {
    orange: hex(0xe5913f),
    light: hex(0xf4bd7b),
    stripe: hex(0xa34c18),
    white: hex(0xf9f0e4),
    earPink: hex(0xf0a79c),
    nose: hex(0xe2817f),
    line: hex(0x5a2f22),
    red: hex(0xcf1826),
    yarn: hex(0x5a7fdb),
    rug: hex(0xefe0c8),
    rugBand: hex(0x6f9f9b)
  };

  // ------------------------------------------------------------ アプリケーション
  const canvas = document.getElementById('app');
  document.documentElement.style.height = '100%';
  Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
  Object.assign(canvas.style, { display: 'block', touchAction: 'none', cursor: 'grab' });

  const app = new pc.Application(canvas, {
    graphicsDeviceOptions: { antialias: true, alpha: false, powerPreference: 'high-performance' }
  });
  const device = app.graphicsDevice;
  device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);

  // ------------------------------------------------------------ ジオメトリ生成
  // 外向きに面を揃え、同じ位置の頂点を共有して滑らかな法線を求める
  function finishGeometry(positions, indices, colors, orient = true) {
    const count = positions.length / 3;
    const at = (i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];

    if (orient) {
      let center = [0, 0, 0];
      for (let i = 0; i < count; i++) center = add(center, at(i));
      center = mul(center, 1 / count);
      let volume = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const a = sub(at(indices[i]), center);
        const b = sub(at(indices[i + 1]), center);
        const c = sub(at(indices[i + 2]), center);
        volume += dot(a, cross(b, c));
      }
      if (volume < 0) {
        for (let i = 0; i < indices.length; i += 3) {
          const t = indices[i + 1];
          indices[i + 1] = indices[i + 2];
          indices[i + 2] = t;
        }
      }
    }

    const weld = new Map();
    const owner = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const key = at(i).map((v) => Math.round(v * 20000)).join(',');
      if (!weld.has(key)) weld.set(key, i);
      owner[i] = weld.get(key);
    }
    const sums = new Float64Array(count * 3);
    for (let i = 0; i < indices.length; i += 3) {
      const a = at(indices[i]);
      const n = cross(sub(at(indices[i + 1]), a), sub(at(indices[i + 2]), a));
      for (let j = 0; j < 3; j++) {
        const o = owner[indices[i + j]] * 3;
        sums[o] += n[0];
        sums[o + 1] += n[1];
        sums[o + 2] += n[2];
      }
    }
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const o = owner[i] * 3;
      normals.set(normalize([sums[o], sums[o + 1], sums[o + 2]]), i * 3);
    }
    return { positions, normals, colors, indices };
  }

  // (u, v) 格子から曲面を作る
  function gridGeometry(nu, nv, pointAt, colorAt, orient = true) {
    const positions = [], colors = [], indices = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = pointAt(i / nu, j / nv);
        const c = colorAt(p, i / nu, j / nv);
        positions.push(p[0], p[1], p[2]);
        colors.push(c[0], c[1], c[2], c.length > 3 ? c[3] : 1);
      }
    }
    const row = nu + 1;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * row + i;
        indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
    return finishGeometry(positions, indices, colors, orient);
  }

  function ellipsoidGeometry(center, radii, color, nu = 32, nv = 20) {
    return gridGeometry(nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI;
      return add(center, [
        radii[0] * Math.sin(b) * Math.cos(a),
        radii[1] * Math.cos(b),
        radii[2] * Math.sin(b) * Math.sin(a)
      ]);
    }, () => color);
  }

  function catmullRom(points, segments) {
    const result = [];
    const last = points.length - 1;
    for (let s = 0; s <= segments; s++) {
      const f = (s / segments) * last;
      const i = Math.min(last - 1, Math.floor(f));
      const t = f - i;
      const p0 = points[Math.max(0, i - 1)], p1 = points[i];
      const p2 = points[i + 1], p3 = points[Math.min(last, i + 2)];
      result.push([0, 1, 2].map((k) => 0.5 * (
        2 * p1[k] + (p2[k] - p0[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t
      )));
    }
    return result;
  }

  // 折れ線に沿ったチューブ（平行移動フレームでねじれを防ぐ）
  function tubeGeometry(path, radiusAt, sides, colorAt) {
    const n = path.length - 1;
    const frames = [];
    let normal = null;
    for (let i = 0; i <= n; i++) {
      const tangent = normalize(sub(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)]));
      if (!normal) normal = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      normal = normalize(sub(normal, mul(tangent, dot(normal, tangent))));
      frames.push([normal, cross(tangent, normal)]);
    }
    return gridGeometry(sides, n, (u, v) => {
      const i = Math.round(v * n);
      const r = radiusAt(v), a = u * TAU;
      return add(path[i], add(
        mul(frames[i][0], Math.cos(a) * r),
        mul(frames[i][1], Math.sin(a) * r)
      ));
    }, (p, u, v) => colorAt(v, u, p));
  }

  function mergeGeometry(list) {
    const vertices = list.reduce((s, g) => s + g.positions.length / 3, 0);
    const total = list.reduce((s, g) => s + g.indices.length, 0);
    const out = {
      positions: new Float32Array(vertices * 3),
      normals: new Float32Array(vertices * 3),
      colors: new Float32Array(vertices * 4),
      indices: new Uint32Array(total)
    };
    let base = 0, offset = 0;
    for (const g of list) {
      out.positions.set(g.positions, base * 3);
      out.normals.set(g.normals, base * 3);
      out.colors.set(g.colors, base * 4);
      for (let i = 0; i < g.indices.length; i++) out.indices[offset + i] = g.indices[i] + base;
      offset += g.indices.length;
      base += g.positions.length / 3;
    }
    return out;
  }

  // Surface Nets 法による SDF のポリゴン化
  function polygonize(sdf, min, max, step, colorAt) {
    const size = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / step) + 1);
    const stride = [1, size[0], size[0] * size[1]];
    const values = new Float32Array(size[0] * size[1] * size[2]);
    let q = 0;
    for (let k = 0; k < size[2]; k++) {
      for (let j = 0; j < size[1]; j++) {
        for (let i = 0; i < size[0]; i++) {
          values[q++] = sdf(min[0] + i * step, min[1] + j * step, min[2] + k * step);
        }
      }
    }

    const cells = new Int32Array(values.length).fill(-1);
    const positions = [], colors = [], indices = [];
    for (let k = 0; k < size[2] - 1; k++) {
      for (let j = 0; j < size[1] - 1; j++) {
        for (let i = 0; i < size[0] - 1; i++) {
          const base = i + j * stride[1] + k * stride[2];
          const corner = [];
          let inside = 0;
          for (let c = 0; c < 8; c++) {
            const value = values[base + (c & 1) + (c >> 1 & 1) * stride[1] + (c >> 2) * stride[2]];
            corner.push(value);
            if (value < 0) inside++;
          }
          if (inside === 0 || inside === 8) continue;

          const sum = [0, 0, 0];
          let hits = 0;
          for (let c = 0; c < 8; c++) {
            for (let axis = 0; axis < 3; axis++) {
              const d = c | (1 << axis);
              if (d === c || (corner[c] < 0) === (corner[d] < 0)) continue;
              const t = corner[c] / (corner[c] - corner[d]);
              for (let m = 0; m < 3; m++) sum[m] += (c >> m & 1) + (m === axis ? t : 0);
              hits++;
            }
          }
          const p = [
            min[0] + (i + sum[0] / hits) * step,
            min[1] + (j + sum[1] / hits) * step,
            min[2] + (k + sum[2] / hits) * step
          ];
          cells[base] = positions.length / 3;
          positions.push(p[0], p[1], p[2]);
        }
      }
    }

    for (let k = 1; k < size[2] - 1; k++) {
      for (let j = 1; j < size[1] - 1; j++) {
        for (let i = 1; i < size[0] - 1; i++) {
          const base = i + j * stride[1] + k * stride[2];
          for (let axis = 0; axis < 3; axis++) {
            const inside = values[base] < 0;
            if (inside === (values[base + stride[axis]] < 0)) continue;
            const su = stride[(axis + 1) % 3], sv = stride[(axis + 2) % 3];
            const a = cells[base - su - sv], b = cells[base - sv];
            const c = cells[base], d = cells[base - su];
            if (inside) indices.push(a, b, c, a, c, d);
            else indices.push(a, c, b, a, d, c);
          }
        }
      }
    }

    const geometry = finishGeometry(positions, indices, colors);
    for (let i = 0; i < positions.length; i += 3) {
      const p = positions.slice(i, i + 3);
      const n = geometry.normals.subarray(i, i + 3);
      const c = mul(colorAt(p[0], p[1], p[2]), occlusion(sdf, p, n));
      colors.push(c[0], c[1], c[2], 1);
    }
    return geometry;
  }

  // 近くの面による簡易的な環境遮蔽
  function occlusion(sdf, p, n) {
    const r = 0.15;
    const d = sdf(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r);
    return mix(0.5, 1, clamp(d / r, 0, 1));
  }

  // ------------------------------------------------------------ 毛並み
  // style(p, n) は { length, width, flow, lift, color } または null を返す
  function growFur(surface, attempts, style) {
    const { positions: sp, normals: sn, indices: si } = surface;
    const triangles = si.length / 3;
    const cumulative = new Float64Array(triangles);
    const vertex = (array, i) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]];
    let area = 0;
    for (let t = 0; t < triangles; t++) {
      const a = vertex(sp, si[t * 3]);
      const n = cross(sub(vertex(sp, si[t * 3 + 1]), a), sub(vertex(sp, si[t * 3 + 2]), a));
      area += Math.hypot(n[0], n[1], n[2]);
      cumulative[t] = area;
    }

    const positions = new Float32Array(attempts * 15);
    const normals = new Float32Array(attempts * 15);
    const colors = new Float32Array(attempts * 20);
    const indices = new Uint32Array(attempts * 9);
    let strands = 0;

    for (let s = 0; s < attempts; s++) {
      const target = random() * area;
      let lo = 0, hi = triangles - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cumulative[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      let u = random(), v = random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v;
      const blend = (array) => add(
        mul(vertex(array, si[lo * 3]), w),
        add(mul(vertex(array, si[lo * 3 + 1]), u), mul(vertex(array, si[lo * 3 + 2]), v))
      );
      const p = blend(sp);
      const n = normalize(blend(sn));
      const hair = style(p, n);
      if (!hair) continue;

      const flow = normalize(sub(hair.flow, mul(n, dot(hair.flow, n))));
      const dir = normalize(add(
        add(flow, mul(n, hair.lift)),
        [jitter(0.28), jitter(0.28), jitter(0.28)]
      ));
      const side = normalize(add(cross(dir, n), mul(n, jitter(0.5))));
      const length = hair.length * mix(0.7, 1.25, random());
      const root = sub(p, mul(n, 0.006));
      const middle = add(root, mul(dir, length * 0.5));
      const tip = add(root, add(mul(dir, length * 0.82), mul(flow, length * 0.2)));
      const points = [
        add(root, mul(side, hair.width)), sub(root, mul(side, hair.width)),
        add(middle, mul(side, hair.width * 0.72)), sub(middle, mul(side, hair.width * 0.72)),
        tip
      ];
      const shadeNormal = normalize(add(
        add(n, mul(dir, 0.18)),
        [jitter(0.16), jitter(0.16), jitter(0.16)]
      ));
      const tone = mix(0.88, 1.1, random());
      const base = strands * 5;
      for (let i = 0; i < 5; i++) {
        const shade = tone * (i < 2 ? 0.8 : i < 4 ? 0.98 : 1.1);
        positions.set(points[i], (base + i) * 3);
        normals.set(shadeNormal, (base + i) * 3);
        colors.set([
          Math.min(1, hair.color[0] * shade),
          Math.min(1, hair.color[1] * shade),
          Math.min(1, hair.color[2] * shade),
          1
        ], (base + i) * 4);
      }
      indices.set([
        base, base + 1, base + 2,
        base + 1, base + 3, base + 2,
        base + 2, base + 3, base + 4
      ], strands * 9);
      strands++;
    }
    return {
      positions: positions.slice(0, strands * 15),
      normals: normals.slice(0, strands * 15),
      colors: colors.slice(0, strands * 20),
      indices: indices.slice(0, strands * 9)
    };
  }

  // ------------------------------------------------------------ SDF 基本形
  const sdEllipsoid = (x, y, z, rx, ry, rz) => {
    const a = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2);
    const b = Math.sqrt((x / (rx * rx)) ** 2 + (y / (ry * ry)) ** 2 + (z / (rz * rz)) ** 2);
    return b < 1e-6 ? -Math.min(rx, ry, rz) : a * (a - 1) / b;
  };
  const sdCapsule = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const px = x - ax, py = y - ay, pz = z - az;
    const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return Math.sqrt((px - dx * h) ** 2 + (py - dy * h) ** 2 + (pz - dz * h) ** 2) - mix(ra, rb, h);
  };
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const smax = (a, b, k) => -smin(-a, -b, k);

  // ------------------------------------------------------------ 胴体
  const TOES = [-0.108, -0.037, 0.037, 0.108];

  function bodySdf(x, y, z) {
    const ax = Math.abs(x);
    let d = sdEllipsoid(ax, y - 0.62, z + 0.28, 0.60, 0.60, 0.66);
    d = smin(d, sdEllipsoid(ax, y - 1.02, z + 0.06, 0.47, 0.62, 0.48), 0.25);
    d = smin(d, sdEllipsoid(ax, y - 1.14, z - 0.20, 0.40, 0.48, 0.36), 0.20);
    d = smin(d, sdCapsule(ax, y, z, 0, 1.3, 0.1, 0, 1.78, 0.24, 0.36, 0.33), 0.20);
    d = smin(d, sdEllipsoid(ax - 0.46, y - 0.45, z + 0.10, 0.30, 0.45, 0.52), 0.12);

    let hind = sdEllipsoid(ax - 0.58, y - 0.12, z - 0.36, 0.155, 0.13, 0.30);
    let leg = sdCapsule(ax, y, z, 0.24, 1.05, 0.30, 0.225, 0.2, 0.50, 0.20, 0.14);
    leg = smin(leg, sdEllipsoid(ax - 0.225, y - 0.125, z - 0.60, 0.18, 0.135, 0.24), 0.10);
    if (y < 0.4 && z > 0.3) {
      for (const o of TOES) {
        const back = Math.abs(o) * 0.7;
        leg = smin(leg, Math.hypot(ax - 0.225 - o, y - 0.085, z - 0.80 + back) - 0.056, 0.025);
        hind = smin(hind, Math.hypot(ax - 0.58 - o * 0.85, y - 0.08, z - 0.62 + back) - 0.05, 0.025);
      }
    }
    d = smin(d, hind, 0.09);
    d = smin(d, leg, 0.10);
    return Math.max(d, 0.005 - y);
  }

  function bodyColor(x, y, z) {
    const ax = Math.abs(x);
    const warp = noise(x * 3.2 + 7, y * 3.2, z * 3.2 + 3) - 0.5;
    const frontLeg = smooth(0.24, 0.36, z) * smooth(0.98, 0.85, y) * smooth(0.46, 0.38, ax);
    const haunch = smooth(0.40, 0.58, ax) * smooth(1.0, 0.82, y) * (1 - frontLeg);

    const ribs = Math.sin((y + z * 0.4 + warp * 0.15) * TAU / 0.25);
    const arcs = Math.sin((Math.hypot(y - 0.40, (z + 0.12) * 0.85) + warp * 0.09) * TAU / 0.19);
    const rings = Math.sin((y + warp * 0.06) * TAU / 0.19);
    let stripe = smooth(0.15, 0.6, mix(mix(ribs, arcs, haunch), rings, frontLeg));
    stripe = Math.max(stripe * 0.88, smooth(0.11, 0.05, ax) * smooth(-0.10, -0.28, z));

    let color = mix3(PALETTE.orange, PALETTE.light, clamp(smooth(0.9, 0.1, y) * 0.35 + warp * 0.35, 0, 1));
    color = mix3(color, PALETTE.stripe, stripe * 0.9);

    const bibWidth = mix(0.09, 0.31, smooth(0.62, 1.12, y)) + warp * 0.08;
    const bib = smooth(bibWidth + 0.05, bibWidth - 0.03, ax) * smooth(0.12, 0.28, z);
    const sock = smooth(0.38, 0.29, y + warp * 0.10) * smooth(0.20, 0.32, z) * smooth(0.46, 0.40, ax);
    const hindSock = smooth(0.25, 0.18, y + warp * 0.05) * smooth(0.08, 0.22, z);
    return mix3(color, PALETTE.white, Math.max(bib, sock, hindSock));
  }

  // 首輪は胴体の断面を測って沿わせる
  const COLLAR = { y: 1.49, z: 0.20, slope: 0.22 };
  const collarHeight = (z) => COLLAR.y - COLLAR.slope * (z - COLLAR.z);
  function neckRadius(angle) {
    let lo = 0.05, hi = 0.75;
    for (let i = 0; i < 24; i++) {
      const r = (lo + hi) / 2;
      const z = COLLAR.z + Math.cos(angle) * r;
      if (bodySdf(Math.sin(angle) * r, collarHeight(z), z) < 0) lo = r;
      else hi = r;
    }
    return lo;
  }

  function bodyFur(p, n) {
    const [x, y, z] = p;
    const ax = Math.abs(x);
    if (y < 0.03 || Math.abs(y - collarHeight(z)) < 0.085) return null;
    const paw = smooth(0.34, 0.2, y) * smooth(0.12, 0.3, z);
    const chest = smooth(0.36, 0.2, ax) * smooth(0.2, 0.4, z) * smooth(0.75, 1.0, y);
    let length = mix(mix(0.115, 0.175, chest), 0.036, paw);
    if (z > 0.3 && y < 0.8 && ax < 0.45) length = Math.min(length, 0.07);
    if (y > collarHeight(z)) length = 0.05;
    return {
      length,
      width: mix(0.0125, 0.008, paw),
      flow: [x * 0.25 + jitter(0.12), -1, -0.18 + chest * 0.3],
      lift: mix(0.34, 0.5, chest),
      color: mul(bodyColor(x, y, z), occlusion(bodySdf, p, n))
    };
  }

  // ------------------------------------------------------------ 頭（頭の中心が原点）
  const HEAD_POSITION = [0, 2.08, 0.36];
  const EYE = { x: 0.285, y: 0.03, rx: 0.160, ry: 0.168, depth: 0.085 };
  const EAR = { x: 0.37, y: 0.36, z: -0.02, tilt: 0.26, yaw: 0.25, length: 0.64 };
  const EAR_TRIG = [Math.cos(EAR.tilt), Math.sin(EAR.tilt), Math.cos(EAR.yaw), Math.sin(EAR.yaw)];

  function earShape(ax, y, z, inner) {
    const [ct, st, cy, sy] = EAR_TRIG;
    const dx = ax - EAR.x, dy = y - EAR.y, dz = z - EAR.z;
    const tx = dx * ct - dy * st;
    const ly = dx * st + dy * ct;
    const lx = tx * cy - dz * sy;
    let lz = tx * sy + dz * cy;
    const length = inner ? 0.54 : EAR.length;
    const h = clamp(ly / length, 0, 1);
    if (inner) lz -= 0.11 * (1 - h) + 0.03;
    const radius = inner ? mix(0.19, 0.005, h) : mix(0.25, 0.035, h);
    return (Math.hypot(lx, lz / 0.6, ly - h * length) - radius) * 0.7;
  }

  function headSdf(x, y, z) {
    const ax = Math.abs(x);
    let d = sdEllipsoid(ax, y, z, 0.70, 0.60, 0.60);
    d = smin(d, sdEllipsoid(ax - 0.32, y + 0.18, z - 0.20, 0.34, 0.28, 0.33), 0.15);
    d = smin(d, sdCapsule(ax, y, z, 0, 0.08, 0.50, 0, -0.10, 0.60, 0.11, 0.07), 0.10);
    d = smin(d, sdEllipsoid(ax, y + 0.34, z - 0.46, 0.13, 0.09, 0.13), 0.06);
    d = smin(d, sdEllipsoid(ax - 0.12, y + 0.225, z - 0.52, 0.165, 0.12, 0.16), 0.06);
    if (y > 0) {
      const ear = smax(earShape(ax, y, z, false), -earShape(ax, y, z, true), 0.025);
      d = smin(d, ear, 0.07);
    }
    return d;
  }

  const eyeDistance = (ax, y) => Math.hypot((ax - EYE.x) / EYE.rx, (y - EYE.y) / EYE.ry);

  function headColor(x, y, z) {
    const ax = Math.abs(x);
    const warp = noise(x * 4 + 11, y * 4 + 5, z * 4) - 0.5;
    if (y > 0.4 && z > -0.1 && earShape(ax, y, z, true) < 0.022) {
      return mix3(PALETTE.earPink, PALETTE.white, smooth(0.62, 0.42, y) * 0.5);
    }
    let color = mix3(PALETTE.orange, PALETTE.light, clamp(smooth(0.15, -0.4, y) * 0.5 + warp * 0.3, 0, 1));

    // 額の M 字、頬の横縞、後頭部の縞
    const forehead = smooth(0.25, 0.7, Math.cos((ax + (y - 0.35) * 0.12 + warp * 0.04) * TAU / 0.165)) *
      smooth(0.19, 0.28, y) * smooth(0.47, 0.38, ax) * smooth(0.74, 0.62, y);
    const cheek = smooth(0.2, 0.65, Math.cos((y - 0.35 * (ax - 0.4) + warp * 0.05) * TAU / 0.19)) *
      smooth(0.43, 0.52, ax) * smooth(0.42, 0.25, y) * smooth(0.46, 0.30, z);
    const nape = smooth(0.2, 0.65, Math.cos((y + warp * 0.08) * TAU / 0.21)) *
      smooth(-0.15, -0.35, z) * smooth(0.2, 0.05, y);
    const earTip = smooth(0.74, 1.0, y) * 0.55;
    color = mix3(color, PALETTE.stripe, Math.max(forehead, cheek, nape, earTip) * 0.9);

    const front = smooth(0.12, 0.32, z);
    const eyeRing = smooth(1.5, 1.15, eyeDistance(ax, y)) * front * 0.7;
    const muzzle = smooth(1.12, 0.86, Math.hypot(ax / 0.37, (y + 0.31) / 0.235) + warp * 0.12) * front;
    const blaze = smooth(0.065, 0.025, ax) * smooth(0.24, 0.05, y) * smooth(-0.3, -0.1, y) * front * 0.7;
    const throat = smooth(-0.34, -0.45, y) * smooth(-0.1, 0.1, z);
    return mix3(color, PALETTE.white, Math.max(eyeRing, muzzle, blaze, throat));
  }

  // 正面側から表面へ投影する
  function projectFront(sdf, x, y, start = 1.3) {
    let z = start;
    for (let i = 0; i < 90; i++) {
      const d = sdf(x, y, z);
      if (d < 0.0005) break;
      z -= d * 0.65;
    }
    return [x, y, z];
  }

  function gradient(sdf, p) {
    const e = 0.006;
    return normalize([
      sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]),
      sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]),
      sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e)
    ]);
  }

  const nosePoint = projectFront(headSdf, 0, -0.115);
  const mouthPaths = [
    catmullRom([[0, -0.165], [0, -0.20], [0, -0.245]], 12),
    ...[-1, 1].map((s) => catmullRom([
      [0, -0.245], [s * 0.04, -0.285], [s * 0.095, -0.292], [s * 0.15, -0.255]
    ], 24))
  ].map((path) => path.map(([x, y]) => add(projectFront(headSdf, x, y), [0, 0, 0.012])));
  const mouthPoints = mouthPaths.flat();

  function headFur(p, n) {
    const [x, y, z] = p;
    const ax = Math.abs(x);
    const eye = z > 0.15 ? eyeDistance(ax, y) : 9;
    if (eye < 1.07) return null;
    if (Math.hypot(...sub(p, nosePoint)) < 0.085) return null;
    if (z > 0.45 && y < -0.14 && mouthPoints.some((m) => Math.hypot(...sub(p, m)) < 0.027)) return null;

    let length = mix(0.075, 0.13, smooth(0.40, 0.62, ax) * smooth(0.15, -0.1, y));
    let lift = 0.32;
    let color = headColor(x, y, z);
    let flow = sub(p, [0, -0.08, 0.62]);
    if (y > 0.4 && z > -0.1 && earShape(ax, y, z, true) < 0.022) {
      if (y > 0.76 || random() > 0.32) return null;
      length = 0.15;
      lift = 0.8;
      color = PALETTE.white;
      flow = [Math.sign(x) * 0.25, 1, 0.3];
    } else if (y > 0.56) {
      length = 0.05;
    }
    length = mix(length, 0.034, smooth(0.40, 0.54, z) * smooth(0.12, -0.02, y));
    if (eye < 1.6) {
      length = Math.min(length, 0.045);
      flow = [Math.sign(x) * (ax - EYE.x), y - EYE.y, -0.05];
    }
    return {
      length,
      width: length < 0.05 ? 0.0075 : 0.0105,
      flow,
      lift,
      color: mul(color, occlusion(headSdf, p, n))
    };
  }

  // ------------------------------------------------------------ しっぽ
  const tailPath = catmullRom([
    [0, 0.36, -0.68], [0.40, 0.21, -1.0], [0.92, 0.18, -0.84], [1.20, 0.18, -0.32],
    [1.23, 0.20, 0.20], [1.12, 0.32, 0.56], [1.09, 0.57, 0.70], [1.18, 0.78, 0.64]
  ], 96);

  const tailRadius = (t) => {
    const tip = clamp((t - 0.92) / 0.08, 0, 1);
    return mix(0.145, 0.105, t) * Math.sqrt(Math.max(0, 1 - tip * tip));
  };

  function tailColor(t, p) {
    const warp = noise(p[0] * 5, p[1] * 5, p[2] * 5) - 0.5;
    const rings = smooth(0.0, 0.5, Math.sin((t * 9 + warp * 0.35) * TAU));
    const color = mix3(PALETTE.orange, PALETTE.light, 0.2 + warp * 0.3);
    return mix3(color, PALETTE.stripe, Math.max(rings, smooth(0.9, 0.95, t)) * 0.88);
  }

  function nearestTail(p) {
    let best = 1e9, index = 0;
    for (let i = 0; i < tailPath.length; i++) {
      const q = tailPath[i];
      const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      if (d < best) { best = d; index = i; }
    }
    return { index, distance: Math.sqrt(best) };
  }

  function tailFur(p) {
    if (p[1] < 0.04) return null;
    const last = tailPath.length - 1;
    const { index } = nearestTail(p);
    return {
      length: 0.115,
      width: 0.0115,
      flow: sub(tailPath[Math.min(last, index + 1)], tailPath[Math.max(0, index - 1)]),
      lift: 0.42,
      color: tailColor(index / last, p)
    };
  }

  // ------------------------------------------------------------ 材質
  function createMaterial(options = {}) {
    const material = new pc.StandardMaterial();
    material.diffuse = new pc.Color(1, 1, 1);
    material.diffuseVertexColor = true;
    material.useMetalness = true;
    material.metalness = 0;
    material.gloss = 0.2;
    Object.assign(material, options);
    material.update();
    return material;
  }

  const materials = {
    skin: createMaterial(),
    fur: createMaterial({ gloss: 0.28, cull: pc.CULLFACE_NONE }),
    eye: createMaterial({
      gloss: 0.94,
      emissive: new pc.Color(0.5, 0.5, 0.5),
      emissiveVertexColor: true
    }),
    nose: createMaterial({ gloss: 0.62 }),
    line: createMaterial({ gloss: 0.3 }),
    whisker: createMaterial({
      gloss: 0.5,
      emissive: new pc.Color(0.45, 0.44, 0.42)
    }),
    collar: createMaterial({ gloss: 0.5 }),
    gold: createMaterial({ gloss: 0.82, metalness: 1 }),
    yarn: createMaterial({ gloss: 0.25 }),
    rug: createMaterial({ gloss: 0.12 }),
    floor: createMaterial({
      gloss: 0.3,
      opacityVertexColor: true,
      opacityVertexColorChannel: 'a',
      blendType: pc.BLEND_NORMAL,
      depthWrite: false
    }),
    glow: createMaterial({
      useLighting: false,
      diffuse: new pc.Color(0, 0, 0),
      emissive: new pc.Color(1, 1, 1),
      emissiveVertexColor: true
    }),
    backdrop: createMaterial({
      useLighting: false,
      diffuse: new pc.Color(0, 0, 0),
      emissive: new pc.Color(1, 1, 1),
      emissiveVertexColor: true,
      cull: pc.CULLFACE_FRONT
    })
  };

  function addMesh(parent, name, geometry, material, castShadows = true, receiveShadows = true) {
    const mesh = new pc.Mesh(device);
    mesh.setPositions(geometry.positions);
    mesh.setNormals(geometry.normals);
    mesh.setColors(geometry.colors);
    mesh.setIndices(geometry.indices);
    mesh.update(pc.PRIMITIVE_TRIANGLES);
    const entity = new pc.Entity(name);
    entity.addComponent('render', {
      meshInstances: [new pc.MeshInstance(mesh, material)],
      castShadows,
      receiveShadows
    });
    parent.addChild(entity);
    return entity;
  }

  // ------------------------------------------------------------ 子猫の組み立て
  const kitten = new pc.Entity('kitten');
  app.root.addChild(kitten);
  const head = new pc.Entity('head');
  head.setLocalPosition(...HEAD_POSITION);
  kitten.addChild(head);

  function buildBody() {
    const body = polygonize(bodySdf, [-1.0, -0.12, -1.12], [1.0, 2.22, 1.02], 0.024, bodyColor);
    addMesh(kitten, 'body', body, materials.skin);
    addMesh(kitten, 'body-fur', growFur(body, 46000, bodyFur), materials.fur, false);

    const tail = tubeGeometry(tailPath, tailRadius, 24, (t, u, p) => tailColor(t, p));
    addMesh(kitten, 'tail', tail, materials.skin);
    addMesh(kitten, 'tail-fur', growFur(tail, 11000, tailFur), materials.fur, false);

    // 指の境目
    const creases = [];
    for (const side of [-1, 1]) {
      for (const [cx, spread] of [[0.225, 1], [0.58, 0.85]]) {
        for (const o of [-0.072, 0, 0.072]) {
          const x = side * (cx + o * spread);
          const path = [];
          for (let i = 0; i <= 10; i++) {
            path.push(add(projectFront(bodySdf, x, mix(0.15, 0.04, i / 10)), [0, 0, 0.007]));
          }
          creases.push(tubeGeometry(path, (t) => 0.0075 * Math.sin(Math.PI * clamp(t, 0.03, 0.97)), 6,
            () => mix3(PALETTE.line, PALETTE.light, 0.3)));
        }
      }
    }
    addMesh(kitten, 'toe-lines', mergeGeometry(creases), materials.line, false);
  }

  function eyeGeometry(side) {
    const surface = projectFront(headSdf, side * EYE.x, EYE.y);
    const forward = normalize(add(gradient(headSdf, surface), [0, 0, 0.7]));
    const flatRight = normalize(cross([0, 1, 0], forward));
    const flatUp = cross(forward, flatRight);
    const roll = side * 0.12;
    const right = add(mul(flatRight, Math.cos(roll)), mul(flatUp, Math.sin(roll)));
    const up = cross(forward, right);
    const center = sub(surface, mul(forward, 0.022));
    const place = (x, y, z) => add(center, add(add(mul(right, x), mul(up, y)), mul(forward, z)));

    const lens = gridGeometry(96, 46, (u, v) => {
      const a = u * TAU;
      const t = Math.min(1, v * 46 / 44);
      const skirt = v > 44.5 / 46 ? (v * 46 - 44) * 0.055 : 0;
      const sine = Math.sin(a);
      return place(
        EYE.rx * t * Math.cos(a),
        EYE.ry * t * Math.sign(sine) * Math.pow(Math.abs(sine), 1.12),
        EYE.depth * Math.sqrt(1 - t * t) - skirt
      );
    }, (p, u, v) => {
      const a = u * TAU;
      const t = Math.min(1, v * 46 / 44);
      const x = EYE.rx * t * Math.cos(a) + side * 0.014;
      const y = EYE.ry * t * Math.sin(a);
      const pupil = Math.hypot(x / 0.068, y / 0.112);
      const fiber = noise(Math.cos(a) * 14 + 20, Math.sin(a) * 14 + 20, t * 2.5);
      let color = mix3(hex(0xcdea62), hex(0x2f9a4c), smooth(0.35, 0.86, t));
      color = mul(color, 0.72 + fiber * 0.5);
      color = mul(color, 1 - 0.4 * smooth(0.25, 1, y / EYE.ry));
      color = mix3(color, hex(0x0c3a22), smooth(0.79, 0.88, t));
      color = mix3(hex(0x050608), color, smooth(0.94, 1.06, pupil));
      return mix3(color, hex(0x1d0f0b), smooth(0.89, 0.93, t));
    });

    const lights = [[-0.05, 0.068, 0.031], [0.045, -0.062, 0.014]].map(([x, y, r]) => {
      const t2 = (x / EYE.rx) ** 2 + (y / EYE.ry) ** 2;
      const c = place(x, y, EYE.depth * Math.sqrt(1 - t2));
      return gridGeometry(20, 12, (u, v) => {
        const a = u * TAU, b = v * Math.PI;
        const lx = r * Math.sin(b) * Math.cos(a);
        const ly = r * Math.sin(b) * Math.sin(a);
        // レンズの曲面に沿わせた薄いハイライト
        const slope = -(lx * x / EYE.rx ** 2 + ly * y / EYE.ry ** 2) * EYE.depth / Math.sqrt(1 - t2);
        const lz = Math.cos(b) * 0.007 + slope;
        return add(c, add(add(mul(right, lx), mul(up, ly)), mul(forward, lz)));
      }, () => [1, 1, 1]);
    });
    return { lens, lights };
  }

  function buildHead() {
    const skull = polygonize(headSdf, [-0.92, -0.76, -0.76], [0.92, 1.14, 0.88], 0.021, headColor);
    addMesh(head, 'skull', skull, materials.skin);
    addMesh(head, 'head-fur', growFur(skull, 44000, headFur), materials.fur, false);

    const eyes = [-1, 1].map(eyeGeometry);
    addMesh(head, 'eyes', mergeGeometry(eyes.map((e) => e.lens)), materials.eye, false);
    addMesh(head, 'eye-lights', mergeGeometry(eyes.flatMap((e) => e.lights)), materials.glow, false, false);

    const nose = gridGeometry(36, 24, (u, v) => {
      const a = u * TAU, b = v * Math.PI;
      const y = Math.cos(b);
      return add(nosePoint, [
        0.074 * Math.sin(b) * Math.cos(a) * (1 + y * 0.45),
        0.050 * y,
        0.043 * Math.sin(b) * Math.sin(a)
      ]);
    }, () => PALETTE.nose);
    addMesh(head, 'nose', nose, materials.nose);

    const mouth = mouthPaths.map((path) => tubeGeometry(path, () => 0.0085, 8, () => PALETTE.line));
    addMesh(head, 'mouth', mergeGeometry(mouth), materials.line, false);

    const whiskers = [], follicles = [];
    for (const side of [-1, 1]) {
      const rows = [
        [0.17, -0.165, 0.10, 0.98], [0.20, -0.195, 0.02, 1.06], [0.17, -0.225, -0.06, 1.05],
        [0.20, -0.250, -0.14, 0.98], [0.16, -0.275, -0.21, 0.88]
      ];
      for (const [x, y, rise, reach] of rows) {
        const root = projectFront(headSdf, side * x, y);
        const path = catmullRom([
          sub(root, [0, 0, 0.01]),
          [side * mix(x, reach, 0.35), y + rise * 0.6, root[2] + 0.05],
          [side * mix(x, reach, 0.70), y + rise * 0.95, root[2] - 0.02],
          [side * reach, y + rise * 0.85 - 0.04, root[2] - 0.17]
        ], 28);
        whiskers.push(tubeGeometry(path, (t) => mix(0.0068, 0.0016, t), 6, () => PALETTE.white));
        follicles.push(ellipsoidGeometry(add(root, [0, 0, 0.008]), [0.010, 0.010, 0.008],
          mix3(PALETTE.line, PALETTE.light, 0.25), 10, 8));
      }
      for (const [x, lean] of [[0.24, 0.10], [0.31, 0.22]]) {
        const root = projectFront(headSdf, side * x, 0.25);
        const path = catmullRom([
          root,
          add(root, [side * lean * 0.5, 0.15, 0.10]),
          add(root, [side * lean * 1.3, 0.31, 0.09])
        ], 18);
        whiskers.push(tubeGeometry(path, (t) => mix(0.005, 0.0014, t), 6, () => PALETTE.white));
      }
    }
    addMesh(head, 'whiskers', mergeGeometry(whiskers), materials.whisker, false);
    addMesh(head, 'follicles', mergeGeometry(follicles), materials.line, false);
  }

  function buildCollar() {
    const steps = 120;
    const radii = Array.from({ length: steps + 1 }, (_, i) => neckRadius(i / steps * TAU) + 0.045);
    const band = gridGeometry(steps, 20, (u, v) => {
      const a = u * TAU, b = v * TAU;
      const soften = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.65);
      const r = radii[Math.round(u * steps)] + 0.034 * soften(Math.cos(b));
      const z = COLLAR.z + Math.cos(a) * r;
      return [Math.sin(a) * r, collarHeight(z) + 0.066 * soften(Math.sin(b)), z];
    }, (p, u, v) => mul(PALETTE.red, mix(1, 0.62, smooth(0.8, 1, Math.abs(Math.sin(v * TAU))))));
    addMesh(kitten, 'collar', band, materials.collar);

    const gold = hex(0xf3bd3c);
    const dark = hex(0x2b1605);
    const frontZ = COLLAR.z + radii[0] + 0.035;
    const ringY = collarHeight(frontZ) - 0.045;
    const radius = 0.125;
    const center = [0, ringY - 0.155, frontZ + 0.065];

    const shell = gridGeometry(48, 48, (u, v) => {
      const a = u * TAU, b = v * Math.PI;
      const y = Math.cos(b);
      const r = radius + 0.011 * Math.exp(-((y / 0.09) ** 2));
      return add(center, [r * Math.sin(b) * Math.cos(a), radius * y, r * Math.sin(b) * Math.sin(a)]);
    }, () => gold);
    const loopPath = Array.from({ length: 33 }, (_, i) => {
      const a = i / 32 * TAU;
      return [0, ringY - 0.012 + Math.cos(a) * 0.045, frontZ + 0.035 + Math.sin(a) * 0.045];
    });
    const loop = tubeGeometry(loopPath, () => 0.012, 10, () => gold);
    addMesh(kitten, 'bell', mergeGeometry([shell, loop]), materials.gold);

    // 鈴の切れ込みと左右の丸い穴
    const onBell = (x, y) => add(center, [x, y, Math.sqrt(radius * radius - x * x - y * y) + 0.001]);
    const slitPath = Array.from({ length: 21 }, (_, i) => onBell(mix(-0.06, 0.06, i / 20), -0.052));
    const slit = [
      tubeGeometry(slitPath, () => 0.0085, 8, () => dark),
      ellipsoidGeometry(onBell(-0.062, -0.052), [0.018, 0.018, 0.010], dark, 16, 12),
      ellipsoidGeometry(onBell(0.062, -0.052), [0.018, 0.018, 0.010], dark, 16, 12)
    ];
    addMesh(kitten, 'bell-slit', mergeGeometry(slit), materials.line, false);
  }

  // ------------------------------------------------------------ 毛糸玉・ラグ・背景
  const YARN = { center: [-1.02, 0.375, 0.88], radius: 0.335 };

  function buildYarn() {
    const twist = (cycles) => (t, u) =>
      mul(PALETTE.yarn, 0.86 + 0.24 * Math.sin((u + t * cycles) * TAU));
    const parts = [ellipsoidGeometry(YARN.center, [0.325, 0.325, 0.325], mul(PALETTE.yarn, 0.4))];
    for (let bundle = 0; bundle < 13; bundle++) {
      const axis = normalize([jitter(1), jitter(1), jitter(1)]);
      const e1 = normalize(cross(axis, Math.abs(axis[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]));
      const e2 = cross(axis, e1);
      const shell = YARN.radius + (bundle % 4) * 0.007;
      const shift = jitter(0.08);
      for (let line = 0; line < 6; line++) {
        const h = shift + (line - 2.5) * 0.041;
        const r = Math.sqrt(shell * shell - h * h);
        const path = [];
        for (let i = 0; i <= 80; i++) {
          const a = i / 80 * TAU;
          path.push(add(YARN.center, add(
            mul(axis, h),
            add(mul(e1, Math.cos(a) * r), mul(e2, Math.sin(a) * r))
          )));
        }
        parts.push(tubeGeometry(path, () => 0.0215, 6, twist(20)));
      }
    }
    const loose = catmullRom([
      [-1.20, 0.10, 1.12], [-0.98, 0.022, 1.24], [-0.62, 0.022, 1.42], [-0.22, 0.022, 1.24],
      [0.12, 0.022, 1.16], [0.36, 0.022, 1.38], [0.68, 0.022, 1.42], [0.84, 0.022, 1.18]
    ], 150);
    parts.push(tubeGeometry(loose, () => 0.0215, 8, twist(38)));
    addMesh(app.root, 'yarn', mergeGeometry(parts), materials.yarn);
  }

  function buildSet() {
    const rug = gridGeometry(150, 220, (u, v) => {
      const a = v * TAU;
      let r, y;
      if (u < 0.95) {
        r = u / 0.95 * 1.9;
        y = -0.016 + 0.016 * Math.abs(Math.sin(r * Math.PI / 0.095));
      } else {
        const b = (u - 0.95) / 0.05 * Math.PI / 2;
        r = 1.9 + 0.06 * Math.sin(b);
        y = -0.11 + 0.094 * Math.cos(b);
      }
      return [r * Math.cos(a), y, r * Math.sin(a)];
    }, (p) => {
      const r = Math.hypot(p[0], p[2]);
      const band = Math.max(
        smooth(1.50, 1.53, r) * smooth(1.72, 1.69, r),
        smooth(1.80, 1.83, r)
      );
      const grain = 0.88 + 0.2 * noise(p[0] * 22, 0, p[2] * 22);
      const groove = r < 1.9 ? mix(0.72, 1, smooth(-0.016, -0.004, p[1])) : 0.85;
      const bodyShade = mix(0.42, 1, smooth(-0.02, 0.34, bodySdf(p[0], 0.06, p[2])));
      const tailShade = mix(0.5, 1, smooth(0.08, 0.34, nearestTail([p[0], 0.15, p[2]]).distance));
      const yarnShade = mix(0.42, 1, smooth(0.03, 0.42, Math.hypot(p[0] - YARN.center[0], p[2] - YARN.center[2])));
      return mul(mix3(PALETTE.rug, PALETTE.rugBand, band),
        grain * groove * Math.min(bodyShade, tailShade) * yarnShade);
    }, false);
    // 格子の向きに依存しないよう、上面の法線を上向きに統一する
    if (rug.normals[(75) * 3 + 1] < 0) {
      for (let i = 0; i < rug.normals.length; i++) rug.normals[i] *= -1;
      for (let i = 0; i < rug.indices.length; i += 3) {
        const t = rug.indices[i + 1];
        rug.indices[i + 1] = rug.indices[i + 2];
        rug.indices[i + 2] = t;
      }
    }
    addMesh(app.root, 'rug', rug, materials.rug);

    const floorColor = hex(0xa5c9c1);
    const floor = gridGeometry(48, 96, (u, v) => {
      const r = u * 13, a = v * TAU;
      return [r * Math.cos(a), -0.112, -r * Math.sin(a)];
    }, (p) => {
      const r = Math.hypot(p[0], p[2]);
      const shade = mix(0.62, 1, smooth(1.85, 2.5, r));
      return [...mul(floorColor, shade), smooth(11.5, 3.0, r)];
    }, false);
    addMesh(app.root, 'floor', floor, materials.floor, false);

    const horizon = hex(0xb9d8cf), zenith = hex(0x4f8b90), glow = hex(0xe9e6cf);
    const backdrop = gridGeometry(64, 48, (u, v) => {
      const a = u * TAU, b = v * Math.PI;
      return [40 * Math.sin(b) * Math.cos(a), 40 * Math.cos(b), 40 * Math.sin(b) * Math.sin(a)];
    }, (p) => {
      const h = p[1] / 40;
      const color = mix3(horizon, zenith, smooth(-0.05, 0.65, h));
      return mix3(color, glow, 0.45 * Math.exp(-(((h - 0.03) / 0.16) ** 2)));
    });
    addMesh(app.root, 'backdrop', backdrop, materials.backdrop, false, false);
  }

  // ------------------------------------------------------------ 照明
  function createEnvironment() {
    app.scene.ambientLight = new pc.Color(0.58, 0.57, 0.60);
    // スタジオ風の映り込みをピクセル計算で作り、環境光として使う
    try {
      const width = 256, height = 128;
      const source = new pc.Texture(device, {
        name: 'studio-environment',
        width,
        height,
        format: pc.PIXELFORMAT_RGBA8,
        mipmaps: false,
        projection: pc.TEXTUREPROJECTION_EQUIRECT,
        addressU: pc.ADDRESS_REPEAT,
        addressV: pc.ADDRESS_CLAMP_TO_EDGE
      });
      const pixels = source.lock();
      const softbox = (u, v, cu, cv, w, h) => {
        const du = Math.abs(((u - cu + 1.5) % 1) - 0.5);
        return smooth(w, w * 0.75, du) * smooth(h, h * 0.75, Math.abs(v - cv));
      };
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const u = (x + 0.5) / width, v = (y + 0.5) / height;
          let c = v < 0.5 ?
            mix3([0.70, 0.74, 0.80], [0.66, 0.64, 0.61], v * 2) :
            mix3([0.56, 0.50, 0.45], [0.42, 0.37, 0.33], v * 2 - 1);
          const light = Math.max(
            softbox(u, v, 0.12, 0.28, 0.07, 0.13),
            softbox(u, v, 0.40, 0.30, 0.05, 0.16),
            softbox(u, v, 0.64, 0.26, 0.07, 0.12),
            softbox(u, v, 0.88, 0.32, 0.04, 0.17)
          );
          c = mix3(c, [1, 0.98, 0.94], light);
          const o = (y * width + x) * 4;
          for (let k = 0; k < 3; k++) pixels[o + k] = Math.round(c[k] * 255);
          pixels[o + 3] = 255;
        }
      }
      source.unlock();
      const lighting = pc.EnvLighting.generateLightingSource(source);
      app.scene.envAtlas = pc.EnvLighting.generateAtlas(lighting);
      app.scene.skyboxIntensity = 0.85;
      lighting.destroy();
      source.destroy();
    } catch (error) {
      console.warn('環境マップを生成できないため、単色の環境光を使用します。', error);
    }
  }

  function addLight(name, position, color, intensity, shadows = false) {
    const light = new pc.Entity(name);
    light.addComponent('light', {
      type: 'directional',
      color: new pc.Color(...color),
      intensity,
      castShadows: shadows,
      ...(shadows && {
        shadowType: pc.SHADOW_PCF5_32F,
        shadowResolution: 2048,
        shadowDistance: 22,
        shadowBias: 0.2,
        normalOffsetBias: 0.05,
        shadowIntensity: 0.85
      })
    });
    app.root.addChild(light);
    light.setPosition(...position);
    light.lookAt(0, 1.2, 0);
    light.rotateLocal(90, 0, 0); // 平行光は -Y 方向を照らす
  }

  createEnvironment();
  addLight('key', [-3.6, 6.0, 5.6], [1.0, 0.94, 0.85], 1.15, true);
  addLight('fill', [5.0, 2.6, 4.0], [0.78, 0.88, 1.0], 0.26);
  addLight('rim', [3.4, 4.2, -5.2], [1.0, 0.90, 0.76], 0.85);

  buildBody();
  buildHead();
  buildCollar();
  buildYarn();
  buildSet();

  // ------------------------------------------------------------ カメラと操作
  const FOV = 30;
  const camera = new pc.Entity('camera');
  camera.addComponent('camera', {
    clearColor: new pc.Color(0.68, 0.82, 0.78),
    fov: FOV,
    nearClip: 0.1,
    farClip: 120,
    layers: [pc.LAYERID_WORLD, pc.LAYERID_IMMEDIATE],
    toneMapping: pc.TONEMAP_NEUTRAL,
    gammaCorrection: pc.GAMMA_SRGB
  });
  app.root.addChild(camera);

  const TARGET = [0, 1.47, 0.05];
  const goal = { yaw: 11, pitch: 9, zoom: 1 };
  const view = { ...goal };

  // 縦長では横幅を基準に、全体が収まる距離へ下がる
  function fitDistance() {
    const aspect = Math.max(0.1, canvas.clientWidth / Math.max(1, canvas.clientHeight));
    const tangent = Math.tan(FOV * Math.PI / 360);
    return Math.max(1.72 / tangent, 1.64 / (tangent * aspect)) + 0.6;
  }

  function updateCamera() {
    const yaw = view.yaw * Math.PI / 180;
    const pitch = view.pitch * Math.PI / 180;
    const distance = Math.min(fitDistance() * view.zoom, 36);
    camera.setPosition(
      TARGET[0] + Math.sin(yaw) * Math.cos(pitch) * distance,
      TARGET[1] + Math.sin(pitch) * distance,
      TARGET[2] + Math.cos(yaw) * Math.cos(pitch) * distance
    );
    camera.lookAt(...TARGET);
  }

  const pointers = new Map();
  const setZoom = (value) => { goal.zoom = clamp(value, 0.42, 1.9); };
  const pinchLength = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const before = pointers.size === 2 ? pinchLength() : 0;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    previous.x = event.clientX;
    previous.y = event.clientY;
    if (pointers.size === 1) {
      goal.yaw -= dx * 0.35;
      goal.pitch = clamp(goal.pitch + dy * 0.28, 0, 84);
    } else if (pointers.size === 2) {
      setZoom(goal.zoom * before / Math.max(1, pinchLength()));
    }
  });
  const releasePointer = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', releasePointer);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    setZoom(goal.zoom * Math.exp(clamp(event.deltaY * unit, -240, 240) * 0.0011));
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('resize', () => {
    device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    app.resizeCanvas();
    updateCamera();
  });

  let time = 0;
  app.on('update', (dt) => {
    time += dt;
    const ease = 1 - Math.exp(-dt * 12);
    for (const key of ['yaw', 'pitch', 'zoom']) view[key] = mix(view[key], goal[key], ease);
    updateCamera();
    // 小首をかしげ、ごくゆっくり揺れる
    head.setLocalEulerAngles(
      0.6 * Math.sin(time * 0.9),
      5 + 1.2 * Math.sin(time * 0.55),
      -3 + 0.9 * Math.sin(time * 0.7)
    );
  });

  updateCamera();
  app.start();
  app.resizeCanvas();
})();
