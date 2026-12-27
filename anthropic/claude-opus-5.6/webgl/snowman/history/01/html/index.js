'use strict';

// 雪だるまの雪原 : 生の WebGL 2 / GLSL ES 3.00 のみで描画（外部素材なし）
// ドラッグ = 回転、ホイール / ピンチ = ズーム
(() => {
  const canvas = document.getElementById('gl');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw new Error('WebGL 2 is not available.');
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';

  // ───────────────────────── 数学 ─────────────────────────
  const TAU = Math.PI * 2;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const norm = (a) => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // 行列は列優先
  function multiply(a, b) {
    const m = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
      }
    }
    return m;
  }

  function perspective(tanHalf, aspect, near, far) {
    return [
      1 / (tanHalf * aspect), 0, 0, 0,
      0, 1 / tanHalf, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0,
    ];
  }

  function orthographic(half, near, far) {
    return [
      1 / half, 0, 0, 0,
      0, 1 / half, 0, 0,
      0, 0, -2 / (far - near), 0,
      0, 0, -(far + near) / (far - near), 1,
    ];
  }

  function lookAt(eye, target) {
    const forward = norm(sub(target, eye));
    const right = norm(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    const matrix = [
      right[0], up[0], -forward[0], 0,
      right[1], up[1], -forward[1], 0,
      right[2], up[2], -forward[2], 0,
      -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
    ];
    return { matrix, right, up, forward };
  }

  // 毎回同じ景色になるシード付き乱数
  let seed = 20261;
  function random() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function hash3(x, y, z) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const f = (t) => t * t * (3 - 2 * t);
    const u = f(x - ix), v = f(y - iy), w = f(z - iz);
    const row = (j, k) => mix(hash3(ix, iy + j, iz + k), hash3(ix + 1, iy + j, iz + k), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
  }

  // ───────────────────────── 配置 ─────────────────────────
  const SUN = norm([-0.72, 0.6, 0.55]);
  const BOTTOM = { c: [0, 0.86, 0], r: 1.02 };
  const MIDDLE = { c: [0, 2.02, 0], r: 0.76 };
  const HEAD = { c: [0, 3.02, 0.02], r: 0.56 };
  const TREE = [-2.45, 0, -1.7];
  const LANTERN = [1.75, 0, 0.85];
  const LANTERN_SCALE = 1.15;

  function groundHeight(x, z) {
    const r = Math.hypot(x, z);
    const hills = noise(x * 0.07 + 9, 2, z * 0.07) * 3 + noise(x * 0.19, 5, z * 0.19);
    const mound = (cx, cz, h, w) =>
      h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / w);
    return (
      0.14 * (noise(x * 0.6, 0, z * 0.6) - 0.5) +
      smooth(7, 32, r) * (hills - 1.1) +
      mound(0, 0, 0.17, 1.1) +
      mound(TREE[0], TREE[2], 0.16, 0.8)
    );
  }
  TREE[1] = groundHeight(TREE[0], TREE[2]) - 0.05;
  LANTERN[1] = groundHeight(LANTERN[0], LANTERN[2]) - 0.025;
  const LIGHT = add(LANTERN, [0, 0.36 * LANTERN_SCALE, 0]);

  // ─────────────────────── メッシュ生成 ───────────────────────
  // 頂点: 位置3 法線3 色3 UV2 材質ID1 積雪量1
  const STRIDE = 13;
  const vertices = [];
  const indices = [];
  const IDENTITY = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  let frame = IDENTITY;

  const MAT = { SNOW: 0, FELT: 1, STONE: 2, WOOD: 3, CARROT: 4, METAL: 5, GLOW: 6, NEEDLE: 7, KNIT: 8 };
  const material = (id, color, dust = 0, uv = [1, 1]) => ({ id, color, dust, uv });
  const M = {
    snow: material(MAT.SNOW, [0.9, 0.93, 0.98]),
    ground: material(MAT.SNOW, [0.85, 0.9, 0.98]),
    hat: material(MAT.FELT, [0.014, 0.015, 0.02], 0.34),
    band: material(MAT.FELT, [0.42, 0.018, 0.025]),
    coal: material(MAT.STONE, [0.022, 0.023, 0.028]),
    button: material(MAT.STONE, [0.045, 0.04, 0.045]),
    hole: material(MAT.STONE, [0.004, 0.004, 0.005]),
    wood: material(MAT.WOOD, [0.13, 0.066, 0.034], 0.5),
    trunk: material(MAT.WOOD, [0.09, 0.05, 0.03], 0.2),
    carrot: material(MAT.CARROT, [0.92, 0.25, 0.028]),
    metal: material(MAT.METAL, [0.1, 0.075, 0.05], 0.45),
    glow: material(MAT.GLOW, [1, 0.6, 0.2]),
    core: material(MAT.NEEDLE, [0.008, 0.026, 0.017]),
    needle: material(MAT.NEEDLE, null, 0.42),
    farTree: material(MAT.NEEDLE, [0.03, 0.08, 0.065], 0.85),
    scarf: material(MAT.KNIT, [0.62, 0.018, 0.028], 0, [10, 44]),
  };

  function withFrame(f, build) {
    const previous = frame;
    frame = f;
    build();
    frame = previous;
  }

  // 法線方向を Y 軸とする局所座標系
  function frameOnNormal(o, n, sx, sy, sz) {
    const ref = Math.abs(n[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
    const x = norm(cross(ref, n));
    return { o, x: scale(x, sx), y: scale(n, sy), z: scale(cross(x, n), sz) };
  }

  const boxFrame = (o, sx, sy, sz) => ({ o, x: [sx, 0, 0], y: [0, sy, 0], z: [0, 0, sz] });

  function emit(p, n, color, u, v, mat) {
    const f = frame;
    const q = add(f.o, add(scale(f.x, p[0]), add(scale(f.y, p[1]), scale(f.z, p[2]))));
    // 非一様スケールでも正しい法線になるよう余因子行列で変換
    const k = norm(add(
      scale(cross(f.y, f.z), n[0]),
      add(scale(cross(f.z, f.x), n[1]), scale(cross(f.x, f.y), n[2]))
    ));
    vertices.push(
      q[0], q[1], q[2], k[0], k[1], k[2],
      color[0], color[1], color[2], u * mat.uv[0], v * mat.uv[1], mat.id, mat.dust
    );
  }

  const vertexCount = () => vertices.length / STRIDE;

  function gridIndices(base, nu, nv) {
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        const c = a + nu + 1;
        indices.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
  }

  // 媒介変数曲面。dU × dV が外側を向く約束
  function surface(nu, nv, fn, mat) {
    const base = vertexCount();
    const e = 0.001;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      const vc = clamp(v, 0.003, 0.997);
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const du = sub(fn(u + e, vc), fn(u - e, vc));
        const dv = sub(fn(u, vc + e), fn(u, vc - e));
        const color = typeof mat.color === 'function' ? mat.color(u, v) : mat.color;
        emit(fn(u, v), norm(cross(du, dv)), color, u, v, mat);
      }
    }
    gridIndices(base, nu, nv);
  }

  // 凹凸つき単位球
  function ball(f, mat, lump = 0, freq = 2, nu = 16, nv = 12) {
    const s = random() * 50;
    withFrame(f, () => surface(nu, nv, (u, v) => {
      const a = u * TAU, r = Math.sin(v * Math.PI);
      const d = [r * Math.cos(a), -Math.cos(v * Math.PI), -r * Math.sin(a)];
      const n = noise(d[0] * freq + s, d[1] * freq + s, d[2] * freq + s) - 0.5;
      return scale(d, 1 + lump * n * 2);
    }, mat));
  }

  // 曲線に沿う管。radius は数値または [横, 縦]
  function tube(curve, radius, mat, { sides = 8, steps = 16, ref = [0, 1, 0] } = {}) {
    surface(sides, steps, (u, v) => {
      const p = curve(v);
      const tangent = norm(sub(curve(Math.min(1, v + 0.002)), curve(Math.max(0, v - 0.002))));
      const side = norm(cross(ref, tangent));
      const up = cross(tangent, side);
      const r = radius(v);
      const rs = Array.isArray(r) ? r[0] : r;
      const ru = Array.isArray(r) ? r[1] : r;
      const a = u * TAU;
      return add(p, add(scale(side, Math.cos(a) * rs), scale(up, Math.sin(a) * ru)));
    }, mat);
  }

  // 回転体。輪郭 [半径, 高さ] は下面中央→外側→上面中央の順
  function lathe(profile, segments, mat) {
    const normals = [];
    for (let k = 0; k < profile.length - 1; k++) {
      const dr = profile[k + 1][0] - profile[k][0];
      const dy = profile[k + 1][1] - profile[k][1];
      normals.push(norm([dy, -dr, 0]));
    }
    const blend = (a, b) => (b && dot(a, b) > 0.6 ? norm(add(a, b)) : a);
    for (let k = 0; k < normals.length; k++) {
      const base = vertexCount();
      const ends = [
        [profile[k], blend(normals[k], normals[k - 1])],
        [profile[k + 1], blend(normals[k], normals[k + 1])],
      ];
      ends.forEach(([p, n], row) => {
        for (let i = 0; i <= segments; i++) {
          const a = (i / segments) * TAU, c = Math.cos(a), s = -Math.sin(a);
          emit([p[0] * c, p[1], p[0] * s], [n[0] * c, n[1], n[0] * s],
            mat.color, i / segments, row, mat);
        }
      });
      gridIndices(base, segments, 1);
    }
  }

  // ───────────────────────── 雪だるま ─────────────────────────
  // 球面上の点。yaw=0 が正面 (+Z)
  function onBall(b, yaw, pitch, lift = 1) {
    const n = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    return { p: add(b.c, scale(n, b.r * lift)), n };
  }

  function buildBody() {
    for (const b of [BOTTOM, MIDDLE, HEAD]) {
      ball(boxFrame(b.c, b.r, b.r, b.r), M.snow, 0.018, 3.2, 96, 64);
    }
  }

  function buildFace() {
    for (const side of [-1, 1]) {
      const eye = onBall(HEAD, side * 0.37, 0.25, 1.0);
      ball(frameOnNormal(eye.p, eye.n, 0.074, 0.05, 0.084), M.coal, 0.12, 1.8, 22, 16);
    }
    for (let i = -3; i <= 3; i++) {
      const k = i / 3;
      const tooth = onBall(HEAD, k * 0.52, -0.37 + 0.23 * k * k, 1.0);
      const s = 0.036 + random() * 0.009;
      ball(frameOnNormal(tooth.p, tooth.n, s * 1.1, s * 0.85, s), M.coal, 0.2, 1.8);
    }
    tube(
      (t) => [0.03 * t * t, 3.05 - 0.05 * t * t, 0.5 + 0.66 * t],
      (t) => 0.098 * Math.pow(Math.max(0, 1 - t), 0.72) *
        (1 + 0.035 * Math.sin(t * 46) + 0.02 * Math.sin(t * 91)),
      M.carrot, { sides: 24, steps: 56 }
    );
  }

  function buildButtons() {
    const profile = [[0, -0.03], [0.09, -0.03], [0.102, -0.01], [0.102, 0.02],
      [0.092, 0.038], [0.078, 0.036], [0.066, 0.02], [0, 0.018]];
    const spots = [[MIDDLE, 0.35], [MIDDLE, -0.06], [BOTTOM, 0.56], [BOTTOM, 0.2]];
    for (const [b, pitch] of spots) {
      const s = onBall(b, 0, pitch, 1.005);
      const f = frameOnNormal(s.p, s.n, 1, 1, 1);
      withFrame(f, () => lathe(profile, 32, M.button));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const p = add(s.p, add(scale(f.x, x * 0.024),
          add(scale(f.z, z * 0.024), scale(f.y, 0.018))));
        ball(frameOnNormal(p, s.n, 0.012, 0.004, 0.012), M.hole, 0, 1, 10, 6);
      }
    }
  }

  function buildHat() {
    const y = norm([0.12, 1, -0.08]);
    const x = norm(cross(y, [0, 0, 1]));
    withFrame({ o: [0, 3.4, 0], x, y, z: cross(x, y) }, () => {
      lathe([[0, 0], [0.45, 0], [0.6, 0.012], [0.66, 0.042], [0.678, 0.064], [0.665, 0.08],
        [0.6, 0.052], [0.46, 0.035], [0.41, 0.05], [0.392, 0.11], [0.386, 0.35], [0.4, 0.6],
        [0.425, 0.76], [0.42, 0.79], [0.395, 0.802], [0.36, 0.785], [0, 0.78]], 72, M.hat);
      lathe([[0.392, 0.06], [0.408, 0.072], [0.404, 0.19], [0.386, 0.204]], 72, M.band);
      // 帽子の上に積もった雪
      surface(40, 16, (u, v) => {
        const a = u * TAU, r = Math.sin(v * Math.PI);
        const c = Math.cos(a), s = -Math.sin(a);
        const wobble = 0.88 + 0.2 * noise(c * 2 + 7, 1, s * 2 + 7);
        const bump = 0.8 + 0.5 * noise(c * r * 3 + 4, 3, s * r * 3 + 4);
        return [0.375 * r * c * wobble, 0.79 - 0.085 * Math.cos(v * Math.PI) * bump,
          0.375 * r * s * wobble];
      }, M.snow);
    });
  }

  function buildScarf() {
    const ring = (y, R, rs, ru, phase) => tube((t) => {
      const a = t * TAU;
      const sag = 0.018 * Math.sin(a + phase) + 0.01 * Math.sin(a * 3 + phase);
      return [R * Math.sin(a), y + sag, -R * Math.cos(a)];
    }, (t) => {
      const fold = 1 + 0.06 * Math.sin(t * TAU * 5 + phase);
      return [rs * fold, ru * fold];
    }, { ...M.scarf, uv: [12, 64] }, { sides: 24, steps: 110 });
    ring(2.55, 0.535, 0.115, 0.115, 0.4);
    ring(2.66, 0.475, 0.1, 0.095, 2.2);

    const knotYaw = 0.56;
    const outward = norm([Math.sin(knotYaw), -0.1, Math.cos(knotYaw)]);
    ball(frameOnNormal([Math.sin(knotYaw) * 0.6, 2.56, Math.cos(knotYaw) * 0.6],
      outward, 0.15, 0.115, 0.145), { ...M.scarf, uv: [12, 9] }, 0.1, 2, 28, 20);

    const cream = [0.82, 0.68, 0.5];
    const tail = (yaw, endPitch, lift) => {
      const out = [Math.sin(yaw), 0, Math.cos(yaw)];
      const lateral = [Math.cos(yaw), 0, -Math.sin(yaw)];
      const curve = (t) => {
        const wave = 0.02 * Math.sin(t * 7 + yaw * 5);
        const s = onBall(MIDDLE, yaw + wave, mix(0.82, endPitch, t), 1).p;
        const n = norm(sub(s, MIDDLE.c));
        return add(s, scale(n, lift + 0.012 * Math.sin(t * 9)));
      };
      const color = (u, v) =>
        ((v > 0.74 && v < 0.8) || (v > 0.86 && v < 0.92) ? cream : M.scarf.color);
      tube(curve, (t) => {
        const end = Math.sqrt(clamp((1 - t) * 30, 0, 1));
        return [mix(0.105, 0.145, smooth(0, 0.5, t)) * end, 0.036 * end];
      }, { ...M.scarf, color, uv: [16, 26] }, { sides: 24, steps: 80, ref: out });

      const tip = curve(1);
      for (let i = 0; i < 9; i++) {
        const o = mix(-0.125, 0.125, i / 8);
        const length = 0.12 + random() * 0.035;
        const drift = (random() - 0.5) * 0.03;
        const start = add(tip, add(scale(lateral, o), [0, 0.025, 0]));
        tube((t) => add(start, add(scale(lateral, drift * t),
          add(scale(out, 0.012 * t), [0, -length * t, 0]))),
        (t) => 0.014 * Math.sqrt(clamp((1 - t) * 8, 0, 1)),
        { ...M.scarf, uv: [2, 5] }, { sides: 6, steps: 6, ref: out });
      }
    };
    tail(0.42, -0.2, 0.042);
    tail(0.83, 0.12, 0.05);
  }

  function buildArm(a, b, c) {
    const s = random() * 40;
    const curve = (t) => {
      const p = mix3(mix3(a, b, t), mix3(b, c, t), t);
      const k = 0.07 * Math.sin(Math.min(1, t) * Math.PI);
      return add(p, [0, k * (noise(t * 6 + s, 1, 1) - 0.5), k * (noise(t * 6 + s, 9, 4) - 0.5)]);
    };
    const taper = (r0, r1) => (t) =>
      mix(r0, r1, t) * (1 + 0.13 * Math.sin(t * 23 + s)) * Math.sqrt(clamp((1 - t) * 14, 0, 1));
    tube(curve, taper(0.052, 0.025), M.wood, { sides: 12, steps: 40, ref: [0, 0, 1] });

    const twig = (t, angle, length, radius) => {
      const start = curve(t);
      const d = norm(sub(curve(t), curve(t - 0.08)));
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const dir = [d[0] * ca - d[1] * sa, d[0] * sa + d[1] * ca, d[2] + 0.12];
      const bend = (random() - 0.5) * 0.12;
      tube((k) => add(start, add(scale(dir, length * k), [bend * k * k, 0.09 * k * k, 0])),
        taper(radius, radius * 0.45), M.wood, { sides: 8, steps: 12, ref: [0, 0, 1] });
    };
    twig(0.97, -0.62, 0.3, 0.024);
    twig(0.97, 0.06, 0.34, 0.024);
    twig(0.95, 0.72, 0.28, 0.023);
    twig(0.6, a[0] < 0 ? -0.75 : 0.75, 0.24, 0.022);
  }

  // ───────────────────────── ランタン ─────────────────────────
  function buildLantern() {
    const s = LANTERN_SCALE;
    withFrame(boxFrame(LANTERN, s, s, s), () => {
      lathe([[0, 0], [0.235, 0], [0.25, 0.02], [0.25, 0.05], [0.235, 0.07], [0.19, 0.095],
        [0.17, 0.125], [0.17, 0.165], [0.15, 0.175], [0, 0.175]], 48, M.metal);
      lathe([[0, 0.53], [0.17, 0.53], [0.205, 0.54], [0.21, 0.565], [0.16, 0.605],
        [0.105, 0.64], [0.09, 0.665], [0.09, 0.715], [0.115, 0.725], [0.115, 0.74],
        [0.06, 0.78], [0, 0.79]], 48, M.metal);
      // ガラスの保護枠
      for (let i = 0; i < 4; i++) {
        const a = (i + 0.35) * TAU / 4;
        tube((t) => {
          const r = 0.165 + 0.052 * Math.sin(t * Math.PI);
          return [r * Math.cos(a), mix(0.12, 0.56, t), r * Math.sin(a)];
        }, () => 0.0105, M.metal, { sides: 8, steps: 18, ref: [-Math.sin(a), 0, Math.cos(a)] });
      }
      tube((t) => [0.212 * Math.cos(t * TAU), 0.35, 0.212 * Math.sin(t * TAU)],
        () => 0.0095, M.metal, { sides: 8, steps: 48 });
      for (const x of [-1, 1]) {
        tube((t) => [x * (0.225 + 0.045 * Math.sin(t * Math.PI)), mix(0.04, 0.57, t), 0],
          () => 0.015, M.metal, { sides: 8, steps: 16, ref: [0, 0, 1] });
      }
      tube((t) => {
        const a = t * Math.PI;
        return [0.215 * Math.cos(a), 0.57 + 0.36 * Math.sin(a), 0.05 * Math.sin(a)];
      }, () => 0.012, M.metal, { sides: 8, steps: 36, ref: [0, 0, 1] });
    });
    const at = (y) => add(LANTERN, [0, y * s, 0]);
    ball(boxFrame(at(0.35), 0.178 * s, 0.2 * s, 0.178 * s), M.glow, 0, 1, 36, 24);
    ball(boxFrame(at(0.775), 0.115 * s, 0.045 * s, 0.115 * s), M.snow, 0.12, 2, 24, 14);
  }

  // ───────────────────────── モミの木 ─────────────────────────
  function addNeedle(p, dir, length, width, normal, base, tip) {
    const side = scale(norm(cross(dir, [0.02, 1, 0.03])), width);
    const start = vertexCount();
    emit(sub(p, side), normal, base, 0, 0, M.needle);
    emit(add(p, side), normal, base, 1, 0, M.needle);
    emit(add(p, scale(dir, length)), normal, tip, 0.5, 1, M.needle);
    indices.push(start, start + 1, start + 2);
  }

  function buildBranch(y, angle, L) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const lift = 0.06 + random() * 0.1;
    const curve = (t) => [c * L * t, y + L * (lift * t - 0.46 * t * t), s * L * t];
    const axes = (t) => {
      const T = norm(sub(curve(t + 0.01), curve(t - 0.01)));
      return [T, norm(cross([0, 1, 0], T))];
    };
    const tint = 0.75 + random() * 0.5;
    const count = Math.round(45 + L * 85);
    for (let i = 0; i < count; i++) {
      const t = 0.1 + 0.9 * Math.sqrt(random());
      const [T, S] = axes(t);
      const sign = random() < 0.5 ? -1 : 1;
      const dir = norm(add(scale(T, 0.75),
        add(scale(S, sign * (0.25 + 0.75 * random())), [0, (random() - 0.5) * 0.55, 0])));
      const length = (0.11 + 0.18 * (1 - t) + 0.05 * random()) * (0.65 + 0.4 * L);
      const normal = norm([c * 0.55 + (random() - 0.5) * 0.7,
        0.6 + random() * 0.3, s * 0.55 + (random() - 0.5) * 0.7]);
      const shade = tint * (0.35 + 0.65 * t); // 幹に近いほど暗い
      addNeedle(curve(t), dir, length, 0.016, normal,
        [0.018 * shade, 0.07 * shade, 0.04 * shade],
        [0.075 * shade, 0.2 * shade, 0.115 * shade]);
    }

    if (random() < 0.1) return;
    const n0 = random() * 60;
    const W = 0.135 * Math.pow(L, 0.6);
    surface(10, 12, (u, v) => {
      const t = 0.24 + 0.72 * v;
      const S = axes(t)[1];
      const w = W * Math.sqrt(Math.max(0, Math.sin(v * Math.PI))) * (0.65 + 0.7 * noise(v * 5 + n0, 2, 2));
      const a = u * TAU;
      return add(curve(t), add(scale(S, Math.cos(a) * w), [0, Math.sin(a) * w * 0.45 + 0.035, 0]));
    }, M.snow);
  }

  function buildTree() {
    withFrame(boxFrame(TREE, 1, 1, 1), () => {
      tube((t) => [0.02 * Math.sin(t * 5), t * 1.5, 0], (t) => 0.16 - 0.06 * t,
        M.trunk, { sides: 14, steps: 12, ref: [0, 0, 1] });
      lathe([[0, 0.6], [0.5, 0.62], [0.3, 2], [0.1, 3.7], [0, 4.35]], 20, M.core);
      const tiers = 12;
      for (let i = 0; i < tiers; i++) {
        const f = i / (tiers - 1);
        const count = Math.round(mix(17, 6, f));
        const offset = random() * TAU;
        for (let k = 0; k < count; k++) {
          const angle = offset + ((k + (random() - 0.5) * 0.45) / count) * TAU;
          const L = (1.38 * Math.pow(1 - f, 0.9) + 0.19) * (0.88 + random() * 0.2);
          buildBranch(0.85 + f * 3.5 + (random() - 0.5) * 0.1, angle, L);
        }
      }
      for (let i = 0; i < 60; i++) {
        const a = random() * TAU;
        const dir = norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]);
        addNeedle([0, 4.2 + random() * 0.28, 0], dir, 0.17, 0.013,
          norm([Math.cos(a), 0.6, Math.sin(a)]), [0.014, 0.055, 0.032], [0.065, 0.17, 0.1]);
      }
    });
    ball(boxFrame(add(TREE, [0, 4.52, 0]), 0.075, 0.12, 0.075), M.snow, 0.15, 2);
  }

  function buildFarTrees() {
    for (let i = 0; i < 38; i++) {
      const a = random() * TAU, r = 22 + random() * 28;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = 0.9 + random() * 0.9;
      withFrame(boxFrame([x, groundHeight(x, z) - 0.15, z], s, s, s), () => {
        for (let k = 0; k < 6; k++) {
          const R = 1.3 - k * 0.2, y = 0.35 + k * 0.65, phase = random() * TAU;
          surface(18, 3, (u, v) => {
            const angle = u * TAU + phase;
            const q = R * (1 - v) * (1 + 0.12 * Math.cos(u * TAU * 9));
            return [q * Math.cos(angle), y + 1.15 * Math.pow(v, 1.25), -q * Math.sin(angle)];
          }, M.farTree);
        }
      });
    }
  }

  function buildGround() {
    surface(180, 130, (u, v) => {
      const a = u * TAU, r = 95 * Math.pow(v, 2.2);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      return [x, groundHeight(x, z), z];
    }, M.ground);
  }

  buildGround();
  buildBody();
  buildFace();
  buildButtons();
  buildHat();
  buildScarf();
  buildArm([-0.62, 2.2, 0.08], [-1.18, 2.26, 0.2], [-1.58, 2.95, 0.3]);
  buildArm([0.62, 2.18, 0.08], [1.15, 2.12, 0.24], [1.6, 2.56, 0.38]);
  buildLantern();
  buildTree();
  buildFarTrees();

  // ───────────────────────── シェーダー ─────────────────────────
  const glslVec = (v) => `vec3(${v.map((x) => x.toFixed(5)).join(', ')})`;

  const COMMON = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DShadow;
  const vec3 SUN = ${glslVec(SUN)};
  uniform vec2 uResolution;

  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(
      mix(mix(hash(i + e.xxx), hash(i + e.yxx), f.x),
          mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
      mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x),
          mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
  }

  vec3 skyColor(vec3 d) {
    float h = clamp(d.y, 0.0, 1.0);
    float toward = dot(normalize(d.xz + vec2(1e-5)), normalize(SUN.xz)) * 0.5 + 0.5;
    vec3 horizon = mix(vec3(0.60, 0.45, 0.60), vec3(1.0, 0.64, 0.42), toward * toward);
    vec3 middle = mix(vec3(0.27, 0.37, 0.65), vec3(0.45, 0.51, 0.72), toward);
    vec3 c = mix(horizon, middle, smoothstep(0.0, 0.24, h));
    c = mix(c, vec3(0.075, 0.16, 0.39), smoothstep(0.12, 0.85, h));
    float s = max(dot(d, SUN), 0.0);
    return c + vec3(1.0, 0.6, 0.3) * (pow(s, 8.0) * 0.16 + pow(s, 900.0) * 3.0);
  }

  vec3 haze(vec3 d) {
    return skyColor(normalize(vec3(d.x, 0.015, d.z)));
  }

  // 周辺減光 → ACES 近似 → ガンマ → ディザ
  vec4 finish(vec3 c) {
    vec2 q = gl_FragCoord.xy / uResolution - 0.5;
    c *= 1.0 - 0.5 * dot(q, q);
    c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
    c = pow(c, vec3(1.0 / 2.2));
    return vec4(c + (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0, 1.0);
  }
  `;

  const SKY_VS = `#version 300 es
  out vec2 vScreen;
  void main() {
    vScreen = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(vScreen, 0.0, 1.0);
  }`;

  const SKY_FS = COMMON + `
  in vec2 vScreen;
  uniform vec3 uRight, uUp, uForward;
  uniform vec2 uTan;
  out vec4 outColor;

  float ridge(vec2 q, float f) {
    return noise(vec3(q * f, 3.0)) * 0.6 + noise(vec3(q * f * 2.3, 7.0)) * 0.27
         + noise(vec3(q * f * 5.7, 11.0)) * 0.13;
  }

  void main() {
    vec3 d = normalize(uForward + uRight * vScreen.x * uTan.x + uUp * vScreen.y * uTan.y);
    vec3 c = skyColor(d);
    float flatLength = max(length(d.xz), 1e-4);
    vec2 q = d.xz / flatLength;
    float elevation = d.y / flatLength;
    vec3 mist = haze(d);

    float cloud = noise(vec3(q * 3.0, elevation * 16.0)) * 0.65
                + noise(vec3(q * 8.0, elevation * 38.0)) * 0.35;
    c = mix(c, mist * 1.12, smoothstep(0.52, 0.85, cloud)
      * smoothstep(0.08, 0.25, elevation) * (1.0 - smoothstep(0.4, 0.9, elevation)) * 0.5);

    // 雪山の稜線を2層
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float top = mix(0.07, 0.025, k) + mix(0.19, 0.12, k) * ridge(q + k * 9.0, mix(2.6, 4.2, k));
      float face = noise(vec3(q * 24.0, elevation * 30.0 + k * 5.0));
      vec3 rock = mix(vec3(0.20, 0.27, 0.48), vec3(0.50, 0.50, 0.68), smoothstep(0.35, 0.7, face));
      rock = mix(mist, rock, mix(0.45, 0.62, k) * smoothstep(-0.02, top, elevation));
      c = mix(c, rock, 1.0 - smoothstep(top - 0.002, top + 0.002, elevation));
    }
    outColor = finish(c);
  }`;

  const SCENE_VS = `#version 300 es
  layout(location = 0) in vec3 aPosition;
  layout(location = 1) in vec3 aNormal;
  layout(location = 2) in vec3 aColor;
  layout(location = 3) in vec2 aUv;
  layout(location = 4) in vec2 aMaterial;
  uniform mat4 uViewProjection;
  out vec3 vPosition, vNormal, vColor;
  out vec2 vUv;
  flat out vec2 vMaterial;
  void main() {
    vPosition = aPosition;
    vNormal = aNormal;
    vColor = aColor;
    vUv = aUv;
    vMaterial = aMaterial;
    gl_Position = uViewProjection * vec4(aPosition, 1.0);
  }`;

  const SCENE_FS = COMMON + `
  in vec3 vPosition, vNormal, vColor;
  in vec2 vUv;
  flat in vec2 vMaterial;
  uniform vec3 uEye, uLight;
  uniform float uFlicker;
  uniform mat4 uShadowMatrix;
  uniform sampler2DShadow uShadow;
  uniform vec4 uBalls[5];
  out vec4 outColor;

  const int SNOW = 0, FELT = 1, STONE = 2, WOOD = 3, CARROT = 4;
  const int METAL = 5, GLOW = 6, NEEDLE = 7, KNIT = 8;

  vec3 bump(vec3 N, vec3 p, float amount) {
    const float e = 0.08;
    float n = noise(p);
    vec3 g = vec3(noise(p + vec3(e, 0, 0)), noise(p + vec3(0, e, 0)), noise(p + vec3(0, 0, e))) - n;
    g /= e;
    return normalize(N - amount * (g - N * dot(g, N)));
  }

  // 回転させた渦状サンプルによる柔らかい影
  float sunShadow(vec3 p, vec3 n) {
    vec3 s = (uShadowMatrix * vec4(p + n * 0.025, 1.0)).xyz * 0.5 + 0.5;
    vec2 border = abs(s.xy - 0.5);
    float edge = smoothstep(0.42, 0.49, max(border.x, border.y));
    if (edge >= 1.0 || s.z >= 1.0) return 1.0;
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    float lit = 0.0;
    for (int i = 0; i < 14; i++) {
      float k = float(i);
      float a = k * 2.399963 + turn;
      vec2 o = vec2(cos(a), sin(a)) * sqrt((k + 0.5) / 14.0) * 0.0019;
      lit += texture(uShadow, vec3(s.xy + o, s.z - 0.0006));
    }
    return mix(lit / 14.0, 1.0, edge);
  }

  float ambientOcclusion(vec3 p, vec3 n) {
    float ao = 1.0;
    for (int i = 0; i < 5; i++) {
      vec3 d = uBalls[i].xyz - p;
      float l = max(length(d), 0.001);
      float r = uBalls[i].w;
      ao *= 1.0 - 0.85 * clamp(dot(n, d) / l * min(r * r / (l * l), 1.0), 0.0, 1.0);
    }
    return ao;
  }

  // ランタン光に対する雪玉の影（解析的）
  float lanternShadow(vec3 p, vec3 dir, float range) {
    float lit = 1.0;
    for (int i = 0; i < 3; i++) {
      vec3 d = uBalls[i].xyz - p;
      float t = dot(d, dir);
      if (t > 0.0 && t < range) {
        float r = uBalls[i].w;
        lit *= smoothstep(r * 0.82, r * 1.04, length(d - dir * t));
      }
    }
    return lit;
  }

  float specular(vec3 N, vec3 V, vec3 L, float rough, float f0) {
    vec3 H = normalize(V + L);
    float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.05);
    float a2 = pow(rough, 4.0);
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float fresnel = f0 + (1.0 - f0) * pow(1.0 - lh, 5.0);
    return min(a2 / (d * d) * fresnel / (4.0 * lh * lh * (rough + 0.5)), 6.0);
  }

  void main() {
    vec2 uvWidth = fwidth(vUv);
    vec3 p = vPosition;
    vec3 G = normalize(vNormal), N = G;
    vec3 toEye = uEye - p;
    float dist = length(toEye);
    vec3 V = toEye / dist;
    float detail = 1.0 - smoothstep(9.0, 26.0, dist);
    int id = int(vMaterial.x + 0.5);
    vec3 albedo = vColor;
    float rough = 0.8, f0 = 0.04, snow = 0.0, sheen = 0.0, mirror = 0.0;

    if (id == GLOW) {
      float facing = max(dot(N, V), 0.0);
      vec3 c = mix(vec3(1.3, 0.30, 0.04), vec3(3.6, 2.1, 0.8), pow(facing, 2.2));
      outColor = finish(c * uFlicker);
      return;
    } else if (id == SNOW) {
      snow = 1.0;
    } else if (id == FELT) {
      N = bump(N, p * 70.0, 0.12 * detail);
      albedo *= 0.8 + 0.4 * noise(p * 90.0);
      rough = 0.62;
      sheen = 0.16;
    } else if (id == STONE) {
      N = bump(N, p * 38.0, 0.16);
      albedo *= 0.7 + 0.7 * noise(p * 45.0);
      rough = 0.33;
      f0 = 0.055;
      mirror = 0.25;
    } else if (id == WOOD) {
      float grain = noise(p * vec3(16.0, 48.0, 48.0));
      N = bump(N, p * vec3(16.0, 42.0, 42.0), 0.3);
      albedo *= 0.5 + grain;
    } else if (id == CARROT) {
      float rings = noise(vec3(p.xy * 9.0, p.z * 48.0));
      albedo *= mix(0.55, 1.08, smoothstep(0.2, 0.48, rings));
      N = bump(N, vec3(p.xy * 9.0, p.z * 48.0), 0.13);
      rough = 0.46;
    } else if (id == METAL) {
      N = bump(N, p * 26.0, 0.07);
      albedo *= 0.7 + 0.6 * noise(p * 19.0);
      rough = 0.36;
      f0 = 0.42;
      mirror = 0.7;
    } else if (id == NEEDLE) {
      rough = 0.62;
      sheen = 0.03;
    } else if (id == KNIT) {
      // V 字の編み目
      float x = abs(fract(vUv.x) - 0.5);
      float y = abs(fract(vUv.y + x * 0.95) - 0.5) * 2.0;
      float stitch = smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.36, 0.5, x))
                   * (1.0 - smoothstep(0.45, 1.0, y));
      stitch = mix(stitch, 0.45, smoothstep(0.35, 0.9, max(uvWidth.x, uvWidth.y)));
      albedo *= 0.52 + 0.85 * stitch;
      N = bump(N, p * 60.0, 0.12 * detail);
      rough = 0.9;
      sheen = 0.12;
    }

    // 上向きの面にまだらに積もる雪
    if (vMaterial.y > 0.0) {
      float limit = mix(1.5, 0.5, vMaterial.y);
      float patches = noise(p * 6.0) * 0.65 + noise(p * 17.0) * 0.35 - 0.5;
      float cover = smoothstep(limit, limit + 0.2, G.y + patches * 0.95);
      albedo = mix(albedo, vec3(0.86, 0.91, 0.98), cover);
      rough = mix(rough, 0.8, cover);
      f0 = mix(f0, 0.04, cover);
      mirror *= 1.0 - cover;
      snow = max(snow, cover);
    }
    if (id == SNOW) {
      N = bump(N, p * 2.6, 0.13);
      N = bump(N, p * 15.0, 0.085 * detail);
      albedo *= 0.95 + 0.07 * noise(p * 34.0);
    }

    vec3 sun = vec3(1.0, 0.79, 0.58) * 1.22;
    float ndl = dot(N, SUN);
    float shadow = sunShadow(p, G);
    float ao = ambientOcclusion(p, N);
    vec3 skyLight = mix(vec3(0.20, 0.20, 0.27), vec3(0.23, 0.34, 0.58), N.y * 0.5 + 0.5);

    vec3 light = sun * max(ndl, 0.0) * shadow + skyLight * ao;
    // 雪の内部散乱
    light += snow * vec3(0.045, 0.065, 0.11) * smoothstep(-0.5, 0.6, ndl) * ao;
    if (id == NEEDLE) light += sun * vec3(0.10, 0.16, 0.06) * shadow;
    vec3 color = albedo * light;
    color += sun * specular(N, V, SUN, rough, f0) * max(ndl, 0.0) * shadow;

    vec3 toLantern = uLight - p;
    float range = length(toLantern);
    vec3 L = toLantern / max(range, 0.001);
    float wrap = 0.18 * snow;
    float warm = max((dot(N, L) + wrap) / (1.0 + wrap), 0.0);
    float reach = 1.0 - smoothstep(3.0, 7.5, range);
    vec3 lantern = vec3(1.0, 0.41, 0.11) * 1.3 * uFlicker * reach / (0.3 + 1.6 * range * range);
    lantern *= lanternShadow(p, L, range);
    color += lantern * warm * (albedo + specular(N, V, L, rough, f0));

    float rim = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 R = reflect(-V, N);
    vec3 environment = skyColor(vec3(R.x, abs(R.y), R.z));
    color += environment * mirror * mix(f0, 1.0, rim) * ao;
    color += skyLight * rim * (sheen + 0.10 * snow) * ao;

    // 雪の結晶のきらめき
    if (snow > 0.5 && dist < 20.0) {
      vec3 g = p * 65.0, cell = floor(g);
      vec3 facet = normalize(vec3(hash(cell + 3.1), hash(cell + 17.7), hash(cell + 41.3)) - 0.5);
      float shine = pow(max(dot(facet, normalize(V + SUN)), 0.0), 90.0);
      float dotShape = 1.0 - smoothstep(0.15, 0.5, length(fract(g) - 0.5));
      color += sun * shine * dotShape * shadow * max(ndl, 0.0) * 1.8 * (1.0 - smoothstep(8.0, 20.0, dist));
    }

    float fog = 1.0 - exp(-pow(dist * 0.022, 1.6));
    outColor = finish(mix(color, haze(-V), fog));
  }`;

  const SHADOW_VS = `#version 300 es
  layout(location = 0) in vec3 aPosition;
  uniform mat4 uViewProjection;
  void main() { gl_Position = uViewProjection * vec4(aPosition, 1.0); }`;

  const SHADOW_FS = `#version 300 es
  precision highp float;
  void main() {}`;

  // 舞う雪とランタンの光芒
  const POINT_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec4 aFlake;
  uniform mat4 uViewProjection;
  uniform float uTime, uPixelScale;
  uniform vec4 uGlow; // w > 0 のとき光芒
  out float vAlpha;
  void main() {
    vec3 p = uGlow.xyz;
    float size = uGlow.w;
    if (size <= 0.0) {
      float phase = aFlake.w * 6.2832;
      vec3 box = vec3(15.0, 8.5, 15.0);
      p = aFlake.xyz * box;
      p.y -= uTime * (0.32 + 0.3 * aFlake.w);
      p.x += uTime * 0.12 + 0.25 * sin(uTime * 0.7 + phase);
      p.z += 0.25 * cos(uTime * 0.55 + phase);
      p = mod(p, box) - vec3(7.5, 0.3, 7.5);
      size = mix(0.022, 0.05, aFlake.w);
    }
    gl_Position = uViewProjection * vec4(p, 1.0);
    float w = max(gl_Position.w, 0.01);
    gl_PointSize = max(size * uPixelScale / w, 1.5);
    vAlpha = smoothstep(1.2, 3.5, w);
  }`;

  const POINT_FS = `#version 300 es
  precision highp float;
  in float vAlpha;
  uniform vec4 uGlow;
  uniform float uFlicker;
  out vec4 outColor;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    if (uGlow.w > 0.0) {
      float g = (exp(-r * r * 5.0) - exp(-5.0)) * 0.42 * uFlicker;
      outColor = vec4(vec3(1.0, 0.50, 0.16) * g, 0.0);
    } else {
      float a = (1.0 - smoothstep(0.2, 1.0, r)) * 0.75 * vAlpha;
      outColor = vec4(vec3(0.95, 0.97, 1.0) * a, a);
    }
  }`;

  function createProgram(vertexSource, fragmentSource) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const { name } = gl.getActiveUniform(program, i);
      uniforms[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
    }
    return { program, u: uniforms };
  }

  const sky = createProgram(SKY_VS, SKY_FS);
  const scene = createProgram(SCENE_VS, SCENE_FS);
  const shadowPass = createProgram(SHADOW_VS, SHADOW_FS);
  const points = createProgram(POINT_VS, POINT_FS);

  // ───────────────────────── GPU バッファー ─────────────────────────
  const sceneVao = gl.createVertexArray();
  gl.bindVertexArray(sceneVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  let offset = 0;
  [3, 3, 3, 2, 2].forEach((size, location) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    offset += size;
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
  const indexCount = indices.length;

  const FLAKES = 650;
  const flakeVao = gl.createVertexArray();
  gl.bindVertexArray(flakeVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: FLAKES * 4 }, random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const emptyVao = gl.createVertexArray();

  // ───────────── シャドウマップ（静的なので一度だけ描画） ─────────────
  const SHADOW_SIZE = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shadowCenter = [-0.3, 1.6, -0.4];
  const shadowMatrix = multiply(
    orthographic(6.5, 1, 40),
    lookAt(add(shadowCenter, scale(SUN, 20)), shadowCenter).matrix
  );
  const shadowTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value);

  const shadowBuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTexture, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.5, 3);
  gl.useProgram(shadowPass.program);
  gl.uniformMatrix4fv(shadowPass.u.uViewProjection, false, shadowMatrix);
  gl.bindVertexArray(sceneVao);
  gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // 変化しない uniform
  gl.useProgram(scene.program);
  gl.uniform1i(scene.u.uShadow, 0);
  gl.uniformMatrix4fv(scene.u.uShadowMatrix, false, shadowMatrix);
  gl.uniform3fv(scene.u.uLight, LIGHT);
  gl.uniform4fv(scene.u.uBalls, [
    ...BOTTOM.c, BOTTOM.r,
    ...MIDDLE.c, MIDDLE.r,
    ...HEAD.c, HEAD.r,
    TREE[0], 1.0, TREE[2], 0.85,
    LANTERN[0], LANTERN[1] + 0.12, LANTERN[2], 0.2,
  ]);

  // ───────────────────────── 視点操作 ─────────────────────────
  const TARGET = [0, 2.0, 0];
  const BASE_TAN = 0.3057;
  const camera = { yaw: 0.3, pitch: 0.12, distance: 9 };
  const goal = { ...camera };
  const pointers = new Map();

  const zoom = (factor) => {
    goal.distance = clamp(goal.distance * factor, 4.2, 16);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const current = [event.clientX, event.clientY];
    if (pointers.size === 1) {
      const speed = 4.2 / Math.max(320, Math.min(canvas.clientWidth, canvas.clientHeight));
      goal.yaw -= (current[0] - previous[0]) * speed;
      goal.pitch = clamp(goal.pitch + (current[1] - previous[1]) * speed, -0.14, 1.42);
    } else if (pointers.size === 2) {
      const other = [...pointers].find(([key]) => key !== event.pointerId)[1];
      const span = (a) => Math.max(10, Math.hypot(a[0] - other[0], a[1] - other[1]));
      zoom(span(previous) / span(current));
    }
    pointers.set(event.pointerId, current);
  });

  const release = (event) => {
    pointers.delete(event.pointerId);
    if (!pointers.size) canvas.style.cursor = 'grab';
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, release);
  }

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    zoom(Math.exp(clamp(event.deltaY * unit, -400, 400) * 0.0011));
  }, { passive: false });

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  // ───────────────────────── 描画ループ ─────────────────────────
  let lastTime = 0;

  function render(now) {
    const time = now * 0.001;
    const follow = 1 - Math.exp(-Math.min(0.1, Math.max(0, time - lastTime)) * 13);
    lastTime = time;
    for (const key of Object.keys(camera)) camera[key] = mix(camera[key], goal[key], follow);

    resize();
    const { width, height } = canvas;
    const aspect = width / height;
    // 縦長では水平画角を保ち、左右が切れないようにする
    const tanHalf = BASE_TAN / Math.min(1, aspect);

    const cp = Math.cos(camera.pitch);
    const eye = add(TARGET, scale(
      [Math.sin(camera.yaw) * cp, Math.sin(camera.pitch), Math.cos(camera.yaw) * cp],
      camera.distance
    ));
    eye[1] = Math.max(eye[1], groundHeight(eye[0], eye[2]) + 0.4);
    const view = lookAt(eye, TARGET);
    const viewProjection = multiply(perspective(tanHalf, aspect, 0.1, 160), view.matrix);
    const flicker = 1 + 0.05 * Math.sin(time * 7.3) + 0.035 * Math.sin(time * 12.7 + 1.3);

    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 空
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky.program);
    gl.uniform2f(sky.u.uResolution, width, height);
    gl.uniform3fv(sky.u.uRight, view.right);
    gl.uniform3fv(sky.u.uUp, view.up);
    gl.uniform3fv(sky.u.uForward, view.forward);
    gl.uniform2f(sky.u.uTan, tanHalf * aspect, tanHalf);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 立体物
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(scene.program);
    gl.uniform2f(scene.u.uResolution, width, height);
    gl.uniformMatrix4fv(scene.u.uViewProjection, false, viewProjection);
    gl.uniform3fv(scene.u.uEye, eye);
    gl.uniform1f(scene.u.uFlicker, flicker);
    gl.bindVertexArray(sceneVao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);

    // 光芒と降雪
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(points.program);
    gl.uniformMatrix4fv(points.u.uViewProjection, false, viewProjection);
    gl.uniform1f(points.u.uTime, time);
    gl.uniform1f(points.u.uFlicker, flicker);
    gl.uniform1f(points.u.uPixelScale, height / (2 * tanHalf));
    gl.bindVertexArray(flakeVao);
    const glow = add(LIGHT, scale(norm(sub(eye, LIGHT)), 0.32));
    gl.uniform4f(points.u.uGlow, glow[0], glow[1], glow[2], 1.7);
    gl.drawArrays(gl.POINTS, 0, 1);
    gl.uniform4f(points.u.uGlow, 0, 0, 0, 0);
    gl.drawArrays(gl.POINTS, 0, FLAKES);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
