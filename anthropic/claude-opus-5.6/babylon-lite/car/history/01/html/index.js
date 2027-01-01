import {
  createEngine, createSceneContext, createArcRotateCamera, attachControl,
  setCameraLimits, createHemisphericLight, createDirectionalLight,
  createStandardMaterial, createSphere, createBox, createCylinder,
  createTube, createMeshFromData, addToScene, registerScene,
  startEngine, resizeEngine
} from "@babylonjs/lite";

// ---------- 数学ヘルパー ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

// 制御点を滑らかにつなぐ曲線
function curve(pts) {
  const last = pts.length - 1;
  const m = pts.map((_, i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, last)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return (x) => {
    x = clamp(x, pts[0][0], pts[last][0]);
    let i = 0;
    while (i < last - 1 && x > pts[i + 1][0]) i++;
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const h = x1 - x0, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i]
      + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m[i + 1];
  };
}

// 超楕円の断面 (s=0 が側面、s=1 が上面中央)
function arc(s, n) {
  const p = smooth(s) * Math.PI / 2;
  return [Math.max(0, Math.cos(p)) ** (2 / n), Math.max(0, Math.sin(p)) ** (2 / n)];
}
function arcInv(ratio, n) {
  const t = Math.asin(clamp(ratio) ** (n / 2)) * 2 / Math.PI;
  return 0.5 - Math.sin(Math.asin(1 - 2 * t) / 3);
}

// ---------- 車体形状 (前方 = +X、単位 m) ----------
const L = 2.2, EDGE = 0.1, YC = 0.55;
const WX = 1.34, WY = 0.34, WZ = 0.745, ARCH = 0.4;

const deckY = curve([[-2.2, 0.98], [-1.9, 1.01], [-1.3, 1.01], [-0.5, 0.985],
  [0.3, 0.965], [0.9, 0.95], [1.5, 0.89], [2.0, 0.81], [2.2, 0.78]]);
const bodyW = curve([[-2.2, 0.85], [-1.8, 0.89], [-1.35, 0.91], [-0.6, 0.89],
  [0, 0.885], [0.6, 0.885], [1.3, 0.9], [1.7, 0.885], [2.2, 0.86]]);
const roofY = curve([[-1.85, 0.9], [-1.5, 1.09], [-1.15, 1.27], [-0.8, 1.39],
  [-0.4, 1.43], [-0.05, 1.4], [0.25, 1.32], [0.6, 1.13], [0.95, 0.92], [1.05, 0.86]]);
const cabinW = curve([[-1.85, 0.73], [-1.2, 0.78], [-0.3, 0.8], [0.5, 0.8], [1.05, 0.78]]);

// |a| <= L は車体側面と上面、それを超える部分は前後のフェイス
function dims(a) {
  const sgn = a < 0 ? -1 : 1, q = Math.min(Math.abs(a), L), x = sgn * q;
  const t = clamp((q - L + EDGE) / EDGE);
  const round = EDGE * (1 - Math.sqrt(1 - t * t));
  const k = clamp((q - 1.3) / (L - 1.3)) ** 2;
  return {
    sgn, x, k, c: Math.max(0, Math.abs(a) - L),
    w: bodyW(x) - round, top: deckY(x) - round,
    bottom: 0.19 + 0.03 * k + 0.3 * round,
    bow: sgn > 0 ? 0.26 : 0.16,
    lean: sgn > 0 ? 0.1 : 0.08,
    mid: sgn > 0 ? 0.5 : 0.65
  };
}

function body(a, s) {
  const d = dims(a);
  let y, z;
  if (s < 0) {
    y = YC + s * (YC - d.bottom);
    z = d.w * (1 - 0.06 * s * s);
  } else {
    const [zr, yr] = arc(s, 4);
    y = YC + (d.top - YC) * yr;
    z = d.w * zr;
  }
  z -= 0.022 * Math.exp(-(((y - 0.46) / 0.1) ** 2)) * clamp(z / 0.5);
  z *= 1 - d.c;
  const shift = d.bow * Math.abs(z / 0.9) ** 2.4 + d.lean * ((y - d.mid) / 0.3) ** 2;
  return [d.x - d.sgn * d.k * shift, y, z];
}

function cabin(a, s) {
  const [zr, yr] = arc(s, 6);
  const y = 0.85 + (roofY(a) - 0.85) * yr * (1 - 0.07 * zr * zr);
  const z = cabinW(a) * zr * (1 - 0.42 * (y - 0.85));
  const front = clamp((a + 0.1) / 1.1) ** 2, rear = clamp((-0.6 - a) / 1.2) ** 2;
  return [a + (0.12 * rear - 0.16 * front) * (z / 0.8) ** 2, y, z];
}

const bodyS = (a, y) => {
  const d = dims(a);
  return y < YC ? (y - YC) / (YC - d.bottom) : arcInv((y - YC) / (d.top - YC), 4);
};
const cabinS = (a, y) => arcInv((y - 0.85) / (roofY(a) - 0.85), 6);

function normalAt(S, a, s) {
  if (S === body && Math.abs(a) > L) {
    const d = dims(a), [, y, z] = body(a, s);
    return unit([d.sgn, 2 * d.lean * (y - d.mid) / 0.09,
      d.bow * 2.667 * Math.abs(z / 0.9) ** 1.4]);
  }
  s = Math.min(s, 0.995);
  const e = 0.002, p = S(a, s);
  const a0 = S(a - e, s), a1 = S(a + e, s), s0 = S(a, s - e), s1 = S(a, s + e);
  const u = a1.map((v, i) => v - a0[i]), w = s1.map((v, i) => v - s0[i]);
  const n = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2],
    u[0] * w[1] - u[1] * w[0]]);
  const outward = n[0] * p[0] * 0.4 + n[1] * (p[1] - 0.5) + n[2] * p[2];
  return outward < 0 ? n.map((v) => -v) : n;
}

// ホイールアーチの切り欠き
const edgeShift = (a) => { const d = dims(a); return d.sgn * d.k * d.bow * 0.95; };
const edgeParam = (x) => {
  let a = x;
  for (let i = 0; i < 10; i++) a = x + edgeShift(a);
  return a;
};
function startS(a) {
  const x = a - edgeShift(a);
  for (const w of [WX, -WX]) {
    const d = Math.abs(x - w);
    if (d < ARCH) return bodyS(a, WY + Math.sqrt(ARCH * ARCH - d * d));
  }
  return -1;
}

const stations = (() => {
  const list = range(-L, L, 180);
  for (const sign of [1, -1]) {
    for (const t of range(0, Math.PI / 2, 10)) list.push(sign * (L - EDGE + EDGE * Math.sin(t)));
    for (const c of range(0, 1, 16)) list.push(sign * (L + c));
    for (const t of range(0, Math.PI, 28)) {
      list.push(edgeParam(sign * WX + ARCH * 0.9999 * Math.cos(t)));
    }
    list.push(edgeParam(sign * WX + ARCH * 1.0001), edgeParam(sign * WX - ARCH * 1.0001));
  }
  return [...new Set(list)].sort((a, b) => a - b);
})();
const span = (a, b) => {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return [lo, ...stations.filter((v) => v > lo && v < hi), hi];
};

// ---------- メイン ----------
async function main() {
  const canvas = document.getElementById("app");
  canvas.style.touchAction = "none";
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  const BG = [0.13, 0.155, 0.19];
  scene.clearColor = { r: BG[0], g: BG[1], b: BG[2], a: 1 };

  const mk = (diffuse, specular = 0, power = 32, emissive = [0, 0, 0]) => {
    const m = createStandardMaterial();
    m.diffuseColor = diffuse;
    m.specularColor = [specular, specular, specular];
    m.specularPower = power;
    m.emissiveColor = emissive;
    return m;
  };
  const M = {
    paint: mk([0.58, 0.035, 0.045], 0.75, 90, [0.03, 0, 0.002]),
    glass: mk([0.055, 0.085, 0.115], 0.9, 110, [0.012, 0.02, 0.028]),
    streak: mk([0.12, 0.17, 0.21], 0.9, 110, [0.02, 0.03, 0.04]),
    black: mk([0.022, 0.024, 0.028], 0.4, 60),
    matte: mk([0.018, 0.019, 0.021], 0.04, 12),
    seam: mk([0.03, 0.006, 0.008], 0.05, 16),
    tire: mk([0.04, 0.042, 0.046], 0.12, 14),
    alloy: mk([0.48, 0.5, 0.53], 0.8, 60),
    steel: mk([0.2, 0.21, 0.22], 0.5, 40),
    chrome: mk([0.5, 0.52, 0.55], 1, 100),
    caliper: mk([0.6, 0.3, 0.02], 0.4, 40),
    lamp: mk([0.5, 0.5, 0.5], 1, 100, [0.68, 0.76, 0.85]),
    tail: mk([0.22, 0.005, 0.01], 0.7, 80, [0.12, 0, 0.005]),
    tailLit: mk([0.4, 0.02, 0.02], 0.5, 60, [0.8, 0.03, 0.03]),
    plate: mk([0.5, 0.5, 0.48], 0.2, 30),
    contact: mk([0, 0, 0], 0, 1, [0.045, 0.052, 0.065]),
    floor: mk([0.26, 0.28, 0.31], 0, 1, BG)
  };

  const add = (mesh, mat, pos = [0, 0, 0], scale = [1, 1, 1]) => {
    mesh.material = mat;
    ["x", "y", "z"].forEach((k, i) => {
      mesh.position[k] = pos[i];
      mesh.scaling[k] = scale[i];
    });
    addToScene(scene, mesh);
    return mesh;
  };

  // 複数の格子面を1メッシュにまとめ、描画回数を抑える
  const newGeo = () => ({ p: [], n: [], i: [] });
  const grid = (geo, us, vs, f) => {
    const base = geo.p.length / 3, row = vs.length;
    us.forEach((u) => vs.forEach((v) => {
      const { p, n } = f(u, v);
      geo.p.push(...p);
      geo.n.push(...n);
    }));
    for (let i = 0; i < us.length - 1; i++) {
      for (let j = 0; j < row - 1; j++) {
        const a = base + i * row + j, b = a + 1, c = a + row, d = c + 1;
        // 両方の巻き順を持たせ、左右反転した面も確実に表示する
        geo.i.push(a, b, c, a, c, b, b, d, c, b, c, d);
      }
    }
  };
  let meshId = 0;
  const emit = (geo, mat) => add(createMeshFromData(engine, `part${meshId++}`,
    new Float32Array(geo.p), new Float32Array(geo.n), new Uint32Array(geo.i)), mat);

  // 曲面に沿うパネルを左右対称に作る
  const sheet = (S, mat, us, vs, map, offset = 0) => {
    const geo = newGeo();
    for (const side of [1, -1]) {
      grid(geo, us, vs, (u, v) => {
        const [a, s] = map(u, v), p = S(a, s), n = normalAt(S, a, s);
        const q = p.map((c, i) => c + n[i] * offset);
        return { p: [q[0], q[1], q[2] * side], n: [n[0], n[1], n[2] * side] };
      });
    }
    return emit(geo, mat);
  };

  const trace = (S, list, offset = 0) => list.map(([a, s]) => {
    const p = S(a, s), n = normalAt(S, a, s);
    return { x: p[0] + n[0] * offset, y: p[1] + n[1] * offset, z: p[2] + n[2] * offset };
  });
  const mirror = (pts) => pts.map((p) => ({ x: p.x, y: p.y, z: -p.z }));
  const tube = (path, radius, mat) =>
    add(createTube(engine, { path, radius, tessellation: 8, cap: 3 }), mat);
  const pair = (path, radius, mat) => {
    tube(path, radius, mat);
    tube(mirror(path), radius, mat);
  };
  const across = (path, radius, mat) =>
    tube([...path, ...mirror(path.slice(0, -1)).reverse()], radius, mat);

  // ---------- ボディとキャビン ----------
  sheet(body, M.paint, stations, range(0, 1, 22), (a, v) => [a, lerp(startS(a), 1, v)]);
  sheet(cabin, M.paint, range(1.05, -1.85, 90), range(0, 1, 24), (a, s) => [a, s]);

  const sideWindow = (mat, a0, a1, low, gap, offset) =>
    sheet(cabin, mat, range(a0, a1, 40), range(0, 1, 10), (a, v) =>
      [a, cabinS(a, lerp(low, Math.max(low, roofY(a) - gap), v))], offset);
  sideWindow(M.black, 0.79, -1.6, 0.95, 0.05, 0.005);
  sideWindow(M.glass, 0.74, -0.36, 0.965, 0.068, 0.01);
  sideWindow(M.glass, -0.44, -1.5, 0.965, 0.068, 0.01);

  // 側面ガラスの斜めの映り込み
  for (const [a0, a1] of [[0.14, 0.32], [0.36, 0.4], [-0.72, -0.58]]) {
    sheet(cabin, M.streak, range(a0, a1, 4), range(0, 1, 10), (u, v) => {
      const a = u - 0.2 * v;
      return [a, cabinS(a, lerp(0.967, roofY(a) - 0.07, v))];
    }, 0.013);
  }

  const topGlass = (mat, a0, a1, s0, offset) =>
    sheet(cabin, mat, range(a0, a1, 28), range(s0, 1, 16), (a, s) => [a, s], offset);
  topGlass(M.black, 0.2, 0.98, 0.51, 0.005);
  topGlass(M.glass, 0.235, 0.92, 0.535, 0.01);
  topGlass(M.black, -0.98, -1.7, 0.51, 0.005);
  topGlass(M.glass, -1.02, -1.66, 0.535, 0.01);

  pair(trace(cabin, range(0.79, -1.6, 50).map((a) => [a, cabinS(a, 0.95)]), 0.006), 0.007, M.chrome);
  pair(trace(cabin, range(0, 1, 10).map((t) => [lerp(0.84, 0.76, t), lerp(0.62, 0.96, t)]), 0.017),
    0.006, M.matte);

  // ---------- パネルの継ぎ目 ----------
  const seam = (pts) => {
    const list = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (const t of range(0, 1, 10).slice(i ? 1 : 0)) {
        const a = lerp(pts[i][0], pts[i + 1][0], t);
        list.push([a, bodyS(a, lerp(pts[i][1], pts[i + 1][1], t))]);
      }
    }
    pair(trace(body, list), 0.0045, M.seam);
  };
  seam([[0.76, 0.91], [0.8, 0.7], [0.78, 0.28], [-0.79, 0.28], [-0.85, 0.6], [-1.03, 0.9]]);
  seam([[-0.4, 0.91], [-0.4, 0.28]]);
  pair(trace(body, range(0.95, 2.11, 36).map((a) => [a, 0.62])), 0.0045, M.seam);
  across(trace(body, range(0.62, 1, 14).map((s) => [2.11, s])), 0.0045, M.seam);
  pair(trace(body, range(-1.72, -2.18, 16).map((a) => [a, 0.62])), 0.0045, M.seam);

  // ---------- 前後のフェイス ----------
  const band = (mat, a0, a1, low, high, offset) =>
    sheet(body, mat, span(a0, a1), range(0, 1, 8), (a, v) =>
      [a, bodyS(a, lerp(low(a), high(a), v))], offset);
  const k = (v) => () => v;
  const sweep = (a) => clamp((L - Math.abs(a)) / 0.28);

  const headLow = (a) => 0.565 + 0.085 * sweep(a);
  const headTop = (a) => 0.655 + 0.05 * sweep(a);
  band(M.black, 1.93, L + 0.5, headLow, headTop, 0.006);
  band(M.lamp, 1.98, L + 0.48, (a) => headLow(a) + 0.008, (a) => headLow(a) + 0.02, 0.011);
  band(M.matte, L + 0.56, L + 1, k(0.56), k(0.65), 0.005);
  band(M.matte, L + 0.25, L + 1, k(0.3), k(0.43), 0.005);

  const bar = (sign, c, y, radius, mat) =>
    across(trace(body, range(c, 1, 16).map((v) => {
      const a = sign * (L + v);
      return [a, bodyS(a, y)];
    }), 0.008), radius, mat);
  bar(1, 0.57, 0.587, 0.005, M.steel);
  bar(1, 0.57, 0.62, 0.005, M.steel);
  bar(1, 0.56, 0.652, 0.007, M.chrome);
  bar(1, 0.27, 0.34, 0.006, M.steel);
  bar(1, 0.27, 0.385, 0.006, M.steel);

  const tailLow = (a) => 0.74 + 0.06 * sweep(a);
  const tailTop = (a) => 0.835 + 0.03 * sweep(a);
  band(M.tail, -1.95, -(L + 0.45), tailLow, tailTop, 0.006);
  band(M.black, -(L + 0.45), -(L + 1), k(0.765), k(0.815), 0.006);
  band(M.tailLit, -2.03, -(L + 1), (a) => 0.783 + 0.03 * sweep(a), (a) => 0.799 + 0.03 * sweep(a), 0.011);
  band(M.tailLit, -(L + 0.04), -(L + 0.4), k(0.752), k(0.764), 0.011);
  band(M.matte, -(L + 0.12), -(L + 1), k(0.255), k(0.4), 0.005);

  // 前後のリップとサイドスカート
  for (const sign of [1, -1]) {
    across(trace(body, span(sign * 1.84, sign * (L + 1))
      .sort((a, b) => Math.abs(a) - Math.abs(b)).map((a) => [a, -1])), 0.02, M.matte);
  }
  pair(trace(body, range(-0.92, 0.92, 24).map((a) => [a, -1])), 0.022, M.matte);

  // 文字のないプレート
  const plate = (x, y) =>
    add(createBox(engine, { width: 0.016, height: 0.1, depth: 0.32 }), M.plate, [x, y, 0]);
  plate(2.206, 0.492);
  plate(-2.206, 0.62);

  // ---------- 左右の小物 ----------
  const ball = (mat, pos, scale) =>
    add(createSphere(engine, { diameter: 1, segments: 16 }), mat, pos, scale);
  for (const side of [1, -1]) {
    for (const c of [0.16, 0.34]) {
      const [p] = trace(body, [[L + c, bodyS(L + c, 0.622)]], -0.008);
      ball(M.lamp, [p.x, p.y, p.z * side], [0.055, 0.055, 0.055]);
    }
    for (const a of [-0.24, -0.84]) {
      const [p] = trace(body, [[a, bodyS(a, 0.8)]], 0.01);
      ball(M.chrome, [p.x, p.y, p.z * side], [0.17, 0.026, 0.034]);
    }
    tube([{ x: 0.6, y: 0.93, z: 0.72 * side }, { x: 0.61, y: 0.965, z: 0.84 * side },
      { x: 0.62, y: 1.0, z: 0.9 * side }], 0.018, M.black);
    ball(M.paint, [0.62, 1.015, 0.935 * side], [0.15, 0.13, 0.21]);
    ball(M.chrome, [0.572, 1.015, 0.935 * side], [0.08, 0.105, 0.175]);

    const pipe = (d, h, mat) => {
      const m = createCylinder(engine, { height: h, diameterTop: d, diameterBottom: d, tessellation: 24 });
      add(m, mat, [-2.04, 0.3, 0.5 * side]).rotation.z = Math.PI / 2;
    };
    pipe(0.085, 0.12, M.chrome);
    pipe(0.066, 0.124, M.matte);
  }
  ball(M.paint, [-0.93, roofY(-0.93) + 0.005, 0], [0.18, 0.085, 0.035]);

  // ---------- 下回りとホイールハウス ----------
  add(createBox(engine, { width: 3.7, height: 0.54, depth: 1.12 }), M.matte, [0, 0.47, 0]);
  add(createBox(engine, { width: 1.84, height: 0.4, depth: 1.64 }), M.matte, [0, 0.4, 0]);

  const wheels = [[WX, 1], [WX, -1], [-WX, 1], [-WX, -1]];
  const liner = newGeo();
  const archPath = [[ARCH, -0.14, 0],
    ...range(0, Math.PI, 28).map((t) => [ARCH * Math.cos(t), ARCH * Math.sin(t), t]),
    [-ARCH, -0.14, Math.PI]];
  for (const [cx, side] of wheels) {
    grid(liner, archPath, [0.55, 0.86], ([x, y, t], z) => ({
      p: [cx + x, WY + y, z * side], n: [-Math.cos(t), -Math.sin(t), 0]
    }));
  }
  emit(liner, M.matte);
  for (const cx of [WX, -WX]) {
    pair(trace(body, range(0, Math.PI, 32).map((t) => {
      const a = edgeParam(cx + ARCH * 0.9999 * Math.cos(t));
      return [a, startS(a)];
    })), 0.013, M.black);
  }

  // ---------- タイヤとホイール (4輪分を部品ごとに統合) ----------
  const lathe = (profile, mat, segments = 56) => {
    const geo = newGeo(), last = profile.length - 1;
    for (const [cx, side] of wheels) {
      grid(geo, range(0, Math.PI * 2, segments), profile.map((_, i) => i), (t, i) => {
        const [r, z] = profile[i];
        const a = profile[Math.max(0, i - 1)], b = profile[Math.min(last, i + 1)];
        const [nr, nz] = unit([b[1] - a[1], a[0] - b[0]]);
        const c = Math.cos(t), s = Math.sin(t);
        return { p: [cx + r * c, WY + r * s, side * (WZ + z)], n: [nr * c, nr * s, nz * side] };
      });
    }
    emit(geo, mat);
  };
  lathe([[0.235, -0.1], [0.29, -0.11], [0.322, -0.106], [0.336, -0.094], [0.34, -0.078],
    [0.34, -0.045], [0.332, -0.041], [0.332, -0.033], [0.34, -0.029],
    [0.34, 0.029], [0.332, 0.033], [0.332, 0.041], [0.34, 0.045],
    [0.34, 0.078], [0.336, 0.094], [0.322, 0.106], [0.29, 0.11], [0.24, 0.1]], M.tire, 72);
  lathe([[0.25, 0.1], [0.244, 0.109], [0.234, 0.111], [0.226, 0.1], [0.217, 0.06],
    [0.21, 0], [0.208, -0.09]], M.alloy);
  lathe([[0.215, -0.035], [0.1, -0.035], [0, -0.035]], M.matte, 32);
  lathe([[0.168, 0], [0.168, 0.01], [0.162, 0.014], [0.08, 0.014], [0, 0.014]], M.steel);
  lathe([[0.062, 0.02], [0.062, 0.082], [0.054, 0.092], [0.03, 0.094], [0, 0.094]], M.alloy, 32);
  lathe([[0.031, 0.09], [0.031, 0.097], [0.027, 0.101], [0, 0.102]], M.black, 24);

  // 5組のツインスポーク
  const spokes = newGeo();
  const section = [[-1, -0.036], [-1, -0.006], [-0.65, 0], [0.65, 0], [1, -0.006], [1, -0.036]];
  for (const [cx, side] of wheels) {
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + Math.floor(i / 2) * Math.PI * 0.4 + (i % 2 ? 0.17 : -0.17);
      const c = Math.cos(angle), s = Math.sin(angle);
      grid(spokes, [0, 0.5, 1], section.map((_, j) => j), (u, j) => {
        const r = lerp(0.045, 0.224, u), w = lerp(0.014, 0.017, u);
        const a = section[Math.max(0, j - 1)], b = section[Math.min(5, j + 1)];
        const [nt, nz] = unit([a[1] - b[1], (b[0] - a[0]) * w]);
        const t = section[j][0] * w, z = lerp(0.082, 0.096, u) + section[j][1];
        return {
          p: [cx + r * c - t * s, WY + r * s + t * c, side * (WZ + z)],
          n: [-nt * s, nt * c, nz * side]
        };
      });
    }
  }
  emit(spokes, M.alloy);

  for (const [cx, side] of wheels) {
    add(createBox(engine, { width: 0.06, height: 0.15, depth: 0.05 }), M.caliper,
      [cx - Math.sign(cx) * 0.135, WY + 0.02, side * (WZ + 0.02)]);
    add(createCylinder(engine, { height: 0.004, diameterTop: 1, diameterBottom: 1, tessellation: 32 }),
      M.contact, [cx, 0, side * WZ], [0.36, 1, 0.28]);
  }

  // ---------- 床と接地影 ----------
  // 法線の向きで受光量を変え、1メッシュで柔らかな影と背景へのぼかしを作る
  const floor = newGeo();
  grid(floor, range(0, Math.PI * 2, 128), range(0, 1, 84), (t, v) => {
    const r = 9 * v ** 1.8, x = r * Math.cos(t), z = r * Math.sin(t);
    const dx = Math.max(Math.abs(x + 0.06) - 1.9, 0);
    const dz = Math.max(Math.abs(z - 0.07) - 0.7, 0);
    const light = smooth(Math.hypot(dx, dz) / 0.8) * (1 - smooth((r - 1.8) / 6.8));
    const ny = 2 * light ** 0.6 - 1, h = Math.sqrt(Math.max(0, 1 - ny * ny)) * Math.SQRT1_2;
    return { p: [x, -0.002, z], n: [h, ny, h] };
  });
  emit(floor, M.floor);

  // ---------- ライト ----------
  addToScene(scene, createHemisphericLight([0, 1, 0], 0.6));
  addToScene(scene, createDirectionalLight([-0.5, -1, 0.6], 0.8));
  addToScene(scene, createDirectionalLight([0.6, -0.5, -0.5], 0.5));

  // ---------- カメラ ----------
  const FOV = 0.8, BETA = 1.25, TARGET_Y = 0.64;
  // どの方位に回しても車の外接箱が収まる距離を求める
  const fitRadius = () => {
    const aspect = Math.max(0.1, canvas.clientWidth / Math.max(1, canvas.clientHeight));
    const tanV = Math.tan(FOV / 2) * 0.94, tanH = tanV * aspect;
    const sb = Math.sin(BETA), cb = Math.cos(BETA);
    let radius = 0;
    for (const t of range(0, Math.PI * 2, 48)) {
      const c = Math.cos(t), s = Math.sin(t);
      for (const x of [-2.2, 2.2]) for (const y of [-TARGET_Y, 1.44 - TARGET_Y]) for (const z of [-1, 1]) {
        const flat = x * c + z * s;
        const toward = flat * sb + y * cb;
        const right = Math.abs(z * c - x * s), up = Math.abs(y * sb - flat * cb);
        radius = Math.max(radius, toward + right / tanH, toward + up / tanV);
      }
    }
    return radius;
  };

  let fitted = fitRadius();
  const camera = createArcRotateCamera(-0.72, BETA, fitted, { x: 0, y: TARGET_Y, z: 0 });
  camera.fov = FOV;
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, {
    lowerRadiusLimit: 3.4, upperRadiusLimit: 40,
    lowerBetaLimit: 0.15, upperBetaLimit: 1.53
  }, scene);

  // ---------- 操作とリサイズ ----------
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", () => { canvas.style.cursor = "grabbing"; });
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, () => { canvas.style.cursor = "grab"; });
  }
  canvas.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });

  await registerScene(scene);
  await startEngine(engine);

  let pending = false;
  const onResize = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      resizeEngine(engine);
      // ユーザーのズーム倍率を保ったまま画面比に合わせる
      const next = fitRadius();
      camera.radius = clamp(camera.radius * next / fitted, 3.4, 40);
      fitted = next;
    });
  };
  window.addEventListener("resize", onResize);
  onResize();
}

main().catch(console.error);
