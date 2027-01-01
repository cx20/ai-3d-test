import {
  createEngine, createSceneContext, createArcRotateCamera, attachControl,
  setCameraLimits, createHemisphericLight, createDirectionalLight,
  createStandardMaterial, createMeshFromData, addToScene,
  registerScene, startEngine, resizeEngine
} from "@babylonjs/lite";

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";

  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = { r: 0.78, g: 0.83, b: 0.88, a: 1 };

  const PI = Math.PI, TAU = 2 * PI;
  const { sin, cos, sqrt, abs, min, max, hypot } = Math;
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, k) => a.map(v => v * k);
  const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
  ];
  const unit = a => mul(a, 1 / (hypot(...a) || 1));
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

  // 材質ごとに頂点をまとめ、描画呼び出しを削減する。
  const batches = new Map();

  function material(color, gloss = 0, power = 48, emission = [0, 0, 0]) {
    const m = createStandardMaterial();
    m.diffuseColor = color;
    m.specularColor = Array.isArray(gloss) ? gloss : [gloss, gloss, gloss];
    m.specularPower = power;
    m.emissiveColor = emission;
    batches.set(m, { p: [], n: [], i: [] });
    return m;
  }

  const paint = material([0.018, 0.315, 0.405], [0.78, 0.93, 1], 105);
  const paintDark = material([0.012, 0.183, 0.248], 0.57, 84);
  const paintEdge = material([0.035, 0.385, 0.472], 0.76, 100);
  const glass = material([0.028, 0.065, 0.095], [0.63, 0.79, 0.93], 72,
                         [0.012, 0.027, 0.041]);
  const sideGlass = material([0.023, 0.048, 0.066], 0.66, 85,
                             [0.009, 0.017, 0.023]);
  const black = material([0.009, 0.013, 0.018], 0.17, 42);
  const rubber = material([0.024, 0.027, 0.031], 0.09, 24);
  const tread = material([0.015, 0.018, 0.021], 0.045, 16);
  const liner = material([0.008, 0.010, 0.012], 0.015, 12);
  const seam = material([0.005, 0.029, 0.035], 0.12, 36);
  const metal = material([0.48, 0.54, 0.59], 0.95, 118);
  const bright = material([0.74, 0.79, 0.83], 0.95, 140);
  const graphite = material([0.082, 0.102, 0.123], 0.56, 65);
  const rotor = material([0.235, 0.25, 0.265], 0.37, 52);
  const red = material([0.52, 0.018, 0.012], 0.42, 64);
  const tail = material([0.36, 0.004, 0.008], 0.62, 85, [0.16, 0.003, 0.004]);
  const tailLED = material([0.82, 0.018, 0.012], 0.44, 78, [0.63, 0.012, 0.007]);
  const lens = material([0.11, 0.19, 0.245], 0.95, 96, [0.025, 0.046, 0.06]);
  const led = material([0.79, 0.92, 1], 0.74, 115, [0.60, 0.75, 0.89]);
  const amber = material([0.86, 0.29, 0.028], 0.34, 64, [0.35, 0.085, 0.008]);

  // 左手系の表面メッシュ。隣接する頂点から滑らかな法線を生成。
  function surface(mat, nu, nv, point, outward) {
    const b = batches.get(mat);
    const base = b.p.length / 3;
    const stride = nu + 1;
    const pts = [];

    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = point(i / nu, j / nv);
        pts.push(p);
        b.p.push(...p);
      }
    }

    const at = (i, j) => pts[j * stride + i];
    const normal = (i, j) => cross(
      sub(at(min(nu, i + 1), j), at(max(0, i - 1), j)),
      sub(at(i, min(nv, j + 1)), at(i, max(0, j - 1)))
    );

    const mid = normal(Math.floor(nu / 2), Math.floor(nv / 2));
    const sign = typeof outward === "number"
      ? outward : dot(mid, outward) >= 0 ? 1 : -1;

    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        let n = normal(i, j);
        if (dot(n, n) < 1e-20) {
          n = normal(clamp(i, 1, max(1, nu - 1)), clamp(j, 1, max(1, nv - 1)));
        }
        b.n.push(...mul(unit(n), sign));

        if (i < nu && j < nv) {
          const a = base + j * stride + i;
          const c = a + stride;
          if (sign > 0) b.i.push(a, c, a + 1, a + 1, c, c + 1);
          else b.i.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
    }
  }

  function quad(mat, a, b, c, d, normal) {
    surface(mat, 1, 1, (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v), normal);
  }

  function box(mat, center, size) {
    const p = (x, y, z) => center.map((v, i) => v + [x, y, z][i] * size[i] / 2);
    for (const s of [-1, 1]) {
      quad(mat, p(s,-1,-1), p(s,1,-1), p(s,1,1), p(s,-1,1), [s,0,0]);
      quad(mat, p(-1,s,-1), p(1,s,-1), p(1,s,1), p(-1,s,1), [0,s,0]);
      quad(mat, p(-1,-1,s), p(1,-1,s), p(1,1,s), p(-1,1,s), [0,0,s]);
    }
  }

  function ellipsoid(mat, center, radii, segments = 24, rings = 12) {
    surface(mat, segments, rings, (u, v) => {
      const a = TAU * u, b = PI * (v - 0.5);
      return [
        center[0] + radii[0] * cos(a) * cos(b),
        center[1] + radii[1] * sin(b),
        center[2] + radii[2] * sin(a) * cos(b)
      ];
    }, -1);
  }

  function tube(mat, fn, radius, steps = 24, sides = 7, ref = Y) {
    const frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const tangent = unit(sub(fn(min(1, t + 0.0001)), fn(max(0, t - 0.0001))));
      const axis = abs(dot(tangent, ref)) > 0.995 ? X : ref;
      const a = unit(cross(tangent, axis));
      frames.push([fn(t), a, cross(tangent, a)]);
    }
    surface(mat, steps, sides, (u, v) => {
      const [p, a, b] = frames[Math.round(u * steps)];
      const r = typeof radius === "function" ? radius(u) : radius;
      return add(p, add(mul(a, r * cos(TAU*v)), mul(b, r * sin(TAU*v))));
    }, -1);
  }

  const line = (mat, a, b, r, sides = 7) =>
    tube(mat, t => lerp(a, b, t), r, 1, sides);

  function curve(keys, z) {
    if (z <= keys[0][0]) return keys[0][1];
    const last = keys.length - 1;
    if (z >= keys[last][0]) return keys[last][1];
    let i = 0;
    while (keys[i + 1][0] < z) i++;
    const a = keys[max(0, i - 1)], b = keys[i];
    const c = keys[i + 1], d = keys[min(last, i + 2)];
    const w = c[0] - b[0], t = (z - b[0]) / w;
    const m0 = (c[1] - a[1]) * w / (c[0] - a[0]);
    const m1 = (d[1] - b[1]) * w / (d[0] - b[0]);
    return mix(b[1], c[1], smooth(t))
      + t * (1-t) * ((1-t)*m0 - t*m1);
  }

  // 車体の基準寸法。前方は -Z、左右は ±X。
  const front = -2.23, rear = 2.20;
  const wheelZ = [-1.395, 1.355];
  const wheelY = 0.352;
  const archR = 0.397;

  const widths = [
    [front,0.858],[-2.02,0.926],[-1.43,0.965],[-0.83,0.922],
    [0,0.906],[0.76,0.927],[1.39,0.976],[1.94,0.946],[rear,0.888]
  ];
  const heights = [
    [front,0.842],[-2.02,0.903],[-1.48,0.971],[-0.95,1.005],
    [-0.3,1.015],[0.5,1.025],[1.35,1.047],[1.85,1.026],[rear,0.987]
  ];
  const width = z => curve(widths, z);
  const deck = z => curve(heights, z);

  function endOffset(z, x) {
    return 0.165 * (x / 0.94) ** 2 *
      (smooth((front + 0.49 - z) / 0.49) - smooth((z - rear + 0.43) / 0.43));
  }

  function arch(z) {
    const d = min(...wheelZ.map(c => abs(z - c)));
    if (d <= archR) return wheelY + sqrt(max(0, archR*archR - d*d));
    return mix(wheelY, 0.172, smooth((d - archR) / 0.038));
  }

  function topY(z, u) {
    const f = Math.exp(-((abs(z) - 1.39) ** 2) / 0.32);
    return deck(z) - 0.026*u*u - 0.046*u**8
      + 0.021*f*Math.exp(-((u - 0.79) ** 2) / 0.018);
  }

  function topPoint(s, z, u) {
    const x = s * width(z) * 0.94 * u;
    return [x, topY(z, u), z + endOffset(z, x)];
  }

  function sidePoint(s, z, t) {
    const w = width(z), y0 = topY(z, 1), y1 = arch(z);
    const rim = smooth((y1 - 0.19) / 0.17);
    const x = s * w * (
      0.94 + 0.062 * (1 - (1-t)**4)
      - 0.047*t*t*(1-rim)
      - 0.013*sin(PI*t)**2*(1-rim)
    );
    const y = mix(y0, y1, t);
    return [x, y, z + endOffset(z, x)];
  }

  function sideAtY(s, z, y, offset = 0) {
    const a = topY(z, 1);
    const p = sidePoint(s, z, clamp((a-y) / max(0.001, a-arch(z))));
    p[0] += s * offset;
    return p;
  }

  const stations = [front, rear];
  for (let i = 1; i < 100; i++) stations.push(mix(front, rear, i/100));
  for (const z of wheelZ) {
    for (let i = 0; i <= 48; i++) stations.push(z + archR*cos(PI*i/48));
    for (const s of [-1, 1]) {
      for (let i = 1; i <= 5; i++) stations.push(z + s*(archR + 0.038*i/5));
    }
  }
  stations.sort((a, b) => a-b);
  const zs = stations.filter((z, i) => !i || z-stations[i-1] > 0.00001);
  const station = t => zs[Math.round(t*(zs.length-1))];

  for (const s of [-1, 1]) {
    surface(paint, 24, zs.length-1,
      (u, v) => topPoint(s, station(v), u), Y);

    surface(paint, 15, zs.length-1,
      (u, v) => sidePoint(s, station(v), u), [s,0,0]);

    // 下面の折り返しとタイヤハウス。
    surface(liner, 1, zs.length-1, (u, v) => {
      const p = sidePoint(s, station(v), 1);
      return [mix(p[0], s*0.625, u), p[1] + 0.012*u, p[2]];
    }, [0,-1,0]);

    for (const cz of wheelZ) {
      const edge = t => {
        const a = PI * t;
        const z = cz - archR*cos(a);
        const p = sidePoint(s, z, 1);
        return [p[0] + s*0.002, wheelY + archR*sin(a), p[2]];
      };
      tube(paintDark, edge, 0.013, 54, 8, X);
      tube(paint, t => {
        const p = edge(t);
        return [p[0]+s*0.003, p[1]+0.009*sin(PI*t), p[2]-0.009*cos(PI*t)];
      }, 0.009, 54, 7, X);

      surface(liner, 48, 1, (u, v) => {
        const p = edge(u);
        return [mix(p[0], s*0.635, v), p[1]-0.007, p[2]];
      }, -s);
    }

    // サイドシル。
    surface(paintDark, 36, 4, (u, v) => {
      const z = mix(-0.95, 0.91, u);
      return [
        s*(width(z)*0.953 + 0.027*sin(PI*v)),
        mix(0.155, 0.258, v) + 0.014*(u-0.5)**2,
        z
      ];
    }, [s,0,0]);
    tube(black, t => {
      const z = mix(-0.956, 0.917, t);
      return [s*width(z)*0.964, 0.16, z];
    }, 0.017, 32, 8);

    // フェンダーから後方へ続くキャラクターライン。
    tube(paintEdge, t => {
      const z = mix(-1.87, 1.93, t);
      return sideAtY(s, z, topY(z,1)-0.045, 0.002);
    }, t => 0.0035 + 0.003*sin(PI*t), 76, 6);

    // ボンネットのプレスライン。
    tube(paintEdge, t => {
      const z = mix(-2.135, -0.96, t);
      const p = topPoint(s, z, mix(0.64,0.76,t));
      p[1] += 0.003;
      return p;
    }, t => 0.002 + 0.006*sin(PI*t), 30, 7);

    tube(seam, t => {
      const z = mix(-2.155, -1.015, t);
      const p = topPoint(s, z, mix(0.848,0.836,t));
      p[1] += 0.002;
      return p;
    }, 0.0042, 32, 6);
  }

  box(liner, [0,0.173,0], [1.30,0.045,3.98]);

  // 前後面を車体断面と同じ輪郭で閉じる。
  function facePoint(dir, x, y, lift = 0) {
    const z = dir < 0 ? front : rear;
    return [x, y, z + endOffset(z,x) + dir*lift];
  }

  for (const dir of [-1,1]) {
    const z = dir < 0 ? front : rear;
    for (const s of [-1,1]) {
      const outline = [];
      for (let i = 0; i <= 28; i++) outline.push(topPoint(s,z,i/28));
      for (let i = 1; i <= 16; i++) outline.push(sidePoint(s,z,i/16));
      const last = outline[outline.length-1];
      for (let i = 1; i <= 18; i++) outline.push([last[0]*(1-i/18),last[1],z]);

      surface(paint, outline.length-1, 10, (u,v) => {
        const q = outline[Math.round(u*(outline.length-1))];
        return facePoint(dir, q[0]*v, mix(0.486,q[1],v));
      }, [0,0,dir]);
    }
  }

  // 曲面に沿う前後の開口部、ランプ、トリム。
  function panel(mat, dir, corners, lift = 0.006, nx = 18, ny = 3) {
    const [a,b,c,d] = corners;
    surface(mat,nx,ny,(u,v) => {
      const p = lerp(lerp(a,b,u),lerp(d,c,u),v);
      return facePoint(dir,p[0],p[1],lift);
    }, [0,0,dir]);
  }

  function faceLine(mat, dir, a, b, r, lift = 0.016) {
    tube(mat, t => {
      const p = lerp(a,b,t);
      return facePoint(dir,p[0],p[1],lift);
    },r,20,7);
  }

  function surround(mat, dir, corners, radius, lift) {
    corners.forEach((p,i) =>
      faceLine(mat,dir,p,corners[(i+1)%corners.length],radius,lift));
  }

  const grille = [[-0.511,0.246],[0.511,0.246],[0.424,0.511],[-0.424,0.511]];
  panel(black,-1,grille,0.011);
  surround(graphite,-1,grille,0.012,0.019);

  for (let i = 0; i < 6; i++) {
    const y = 0.276 + i*0.038;
    const w = 0.482 - i*0.012;
    faceLine(graphite,-1,[-w,y],[w,y],0.0065,0.023);
  }

  for (let i = -7; i <= 7; i++) {
    faceLine(black,-1,[i*0.060,0.256],[i*0.055,0.5],0.004,0.026);
  }

  panel(black,-1,[[-0.826,0.169],[0.826,0.169],[0.80,0.223],[-0.80,0.223]],0.010);
  faceLine(graphite,-1,[-0.813,0.178],[0.813,0.178],0.014,0.036);

  for (const s of [-1,1]) {
    const mirror = pts => pts.map(([x,y]) => [s*x,y]);

    const intake = mirror([[0.586,0.264],[0.776,0.282],[0.792,0.474],[0.558,0.489]]);
    panel(black,-1,intake,0.014);
    surround(paintDark,-1,intake,0.009,0.021);

    for (let i = 0; i < 3; i++) {
      const y = 0.308 + i*0.052;
      faceLine(graphite,-1,[s*0.593,y],[s*0.759,y+0.006],0.009,0.026);
    }

    const light = mirror([[0.328,0.588],[0.788,0.585],[0.811,0.739],[0.412,0.704]]);
    panel(black,-1,light,0.015);
    surround(graphite,-1,light,0.009,0.025);
    panel(lens,-1,mirror([[0.361,0.604],[0.771,0.603],[0.791,0.716],[0.421,0.687]]),0.024);

    for (const x of [0.485,0.641]) {
      const p = facePoint(-1,s*x,0.649,0.031);
      ellipsoid(graphite,p,[0.060,0.042,0.013],20,10);
      ellipsoid(bright,add(p,[0,0,-0.009]),[0.044,0.032,0.009],20,10);
      ellipsoid(led,add(p,[0,0,-0.016]),[0.031,0.022,0.007],16,8);
    }

    faceLine(led,-1,[s*0.397,0.694],[s*0.789,0.728],0.011,0.046);
    faceLine(led,-1,[s*0.789,0.728],[s*0.773,0.613],0.010,0.046);
    faceLine(amber,-1,[s*0.746,0.607],[s*0.769,0.609],0.009,0.045);

    // ヘッドライト外端からフェンダーへの回り込み。
    tube(lens,t => {
      const z = front + 0.035 + 0.255*t;
      const p = sideAtY(s,z,0.685+0.052*t,0.003);
      return p;
    }, t => 0.022*(1-t)+0.003,18,8);

    const rt = mirror([[0.30,0.677],[0.817,0.678],[0.832,0.849],[0.346,0.814]]);
    panel(black,1,rt,0.014);
    surround(graphite,1,rt,0.009,0.019);
    panel(tail,1,mirror([[0.326,0.695],[0.802,0.693],[0.814,0.828],[0.35,0.801]]),0.025);
    faceLine(tailLED,1,[s*0.342,0.789],[s*0.805,0.815],0.013,0.041);
    faceLine(tailLED,1,[s*0.805,0.815],[s*0.795,0.709],0.012,0.041);
    faceLine(tailLED,1,[s*0.795,0.709],[s*0.448,0.709],0.009,0.041);
    faceLine(bright,1,[s*0.355,0.727],[s*0.515,0.727],0.009,0.038);

    tube(tail,t => {
      const z = rear - 0.04 - 0.255*t;
      return sideAtY(s,z,0.759+0.026*t,0.003);
    },t => 0.035*(1-t)+0.005,20,8);

    faceLine(tailLED,1,[s*0.59,0.40],[s*0.773,0.417],0.013,0.025);
  }

  faceLine(black,1,[-0.335,0.764],[0.335,0.764],0.024,0.019);
  faceLine(tailLED,1,[-0.346,0.777],[0.346,0.777],0.006,0.046);
  panel(graphite,1,[[-0.806,0.168],[0.806,0.168],[0.746,0.347],[-0.746,0.347]],0.018);
  for (let i = -3; i <= 3; i++) {
    faceLine(black,1,[i*0.131,0.174],[i*0.131,0.315],0.012,0.036);
  }

  for (const s of [-1,1]) {
    for (const [r,mat,z] of [[0.071,metal,0.044],[0.054,black,0.054]]) {
      const p = facePoint(1,s*0.616,0.253,z);
      ellipsoid(mat,p,[r,0.67*r,0.017],24,10);
    }
  }

  tube(paintDark,t => {
    const x = mix(-0.81,0.81,t);
    return facePoint(1,x,0.987-0.057*(x/0.84)**4,0.012);
  },0.018,40,9);

  // 一体成形のキャビン。前後ガラスとルーフの曲率を連続させる。
  const cabinProfile = [
    [-1.115,-0.012],[-1.034,0.034],[-0.78,0.227],[-0.48,0.431],
    [-0.288,0.492],[0.04,0.516],[0.43,0.508],[0.697,0.471],
    [0.93,0.382],[1.225,0.221],[1.50,0.061],[1.645,-0.014]
  ];
  const lift = z => curve(cabinProfile,z);
  const roofW = z => width(z)*(0.818 - 0.135*clamp(lift(z)/0.49));

  function roofPoint(z, u, dy = 0) {
    const k = clamp(lift(z)/0.46);
    return [
      roofW(z)*u,
      deck(z)+lift(z)-(0.029+0.023*k)*u*u-0.012*k*u**8+dy,
      z
    ];
  }

  function cabinSide(s,z,t,offset = 0) {
    const a = roofPoint(z,s);
    const b = [s*width(z)*0.861,deck(z)-0.061,z];
    const p = lerp(a,b,t);
    p[0] += s*(0.012*sin(PI*t)*clamp(lift(z)/0.32)+offset);
    return p;
  }

  const roofSections = [
    [-1.115,-1.037,paint,6],
    [-1.037,-0.993,black,4],
    [-0.993,-0.335,glass,30],
    [-0.335,-0.302,black,3],
    [-0.302,0.693,paint,36],
    [0.693,0.731,black,3],
    [0.731,1.474,glass,30],
    [1.474,1.514,black,3],
    [1.514,1.645,paint,8]
  ];

  for (const [a,b,mat,n] of roofSections) {
    surface(mat,36,n,(u,v) => roofPoint(mix(a,b,v),2*u-1),Y);
  }

  for (const s of [-1,1]) {
    surface(paint,16,94,(u,v) =>
      cabinSide(s,mix(-1.115,1.645,v),u),[s,0,0]);

    const windowTop = z => 0.067+0.018*cos((z+0.38)*2);
    const windowBottom = z => 0.865-0.023*cos(z*2);

    function windowPoint(z,t,offset = 0.007) {
      const f = smooth((z+0.94)/0.27)*smooth((1.388-z)/0.31);
      const a = mix(0.68,windowTop(z),f);
      const b = mix(0.68,windowBottom(z),f);
      return cabinSide(s,z,mix(a,b,t),offset);
    }

    const panes = [
      [-0.940,-0.852,black,8],
      [-0.852,0.096,sideGlass,42],
      [0.096,0.195,black,6],
      [0.195,0.971,sideGlass,32],
      [0.971,1.019,black,4],
      [1.019,1.326,sideGlass,16],
      [1.326,1.388,black,5]
    ];
    for (const [a,b,mat,n] of panes) {
      surface(mat,10,n,(u,v) => windowPoint(mix(a,b,v),u),[s,0,0]);
    }

    for (const t of [0,1]) {
      tube(black,u => windowPoint(mix(-0.937,1.385,u),t,0.012),0.013,82,8,X);
      tube(t === 1 ? metal : graphite,
        u => windowPoint(mix(-0.924,1.374,u),t,0.021),
        t === 1 ? 0.0065 : 0.004,82,7,X);
    }

    // Aピラー、ルーフサイド、Cピラー。
    tube(paint,t => {
      const z = mix(-1.065,1.56,t);
      const p = roofPoint(z,s);
      return [p[0],p[1]-0.003,p[2]];
    },t => 0.013+0.012*(1-sin(PI*t)),80,9,X);

    // ドアの見切り線と埋め込み式ハンドル。
    for (const [z0,z1] of [[-0.867,-0.744],[0.142,0.147],[1.057,0.857]]) {
      const y0 = topY(z0,1)-0.017;
      const y1 = z0 > 1 ? 0.515 : 0.246;
      tube(seam,t => {
        const z = mix(z0,z1,t)+0.022*sin(PI*t);
        return sideAtY(s,z,mix(y0,y1,t),0.003);
      },0.0045,24,6,X);

      tube(seam,t => {
        const a = windowPoint(z0,1,0.009);
        const b = sideAtY(s,z0,y0,0.004);
        return lerp(a,b,t);
      },0.004,5,6,X);
    }

    tube(seam,t => {
      const z = mix(-0.744,0.857,t);
      return sideAtY(s,z,0.245+0.27*smooth((t-0.88)/0.12),0.003);
    },0.004,44,6,X);

    for (const z of [-0.048,0.815]) {
      const p = sideAtY(s,z,0.813,0.004);
      ellipsoid(seam,p,[0.012,0.023,0.106],22,10);
      ellipsoid(paintEdge,add(p,[s*0.012,0.005,0]),[0.014,0.014,0.087],22,10);
    }

    // ドアミラー。
    const base = cabinSide(s,-0.697,0.78,0.01);
    const stem = [s*0.977,1.094,-0.737];
    const pod = [s*1.047,1.118,-0.745];
    line(black,base,stem,0.027,10);
    ellipsoid(black,add(pod,[0,-0.014,0]),[0.135,0.061,0.119],28,14);
    ellipsoid(paint,pod,[0.139,0.059,0.116],28,14);
    ellipsoid(graphite,add(pod,[0,0,0.084]),[0.112,0.048,0.031],24,12);
    ellipsoid(metal,add(pod,[0,0.002,0.093]),[0.099,0.040,0.024],24,12);
    tube(led,t => [
      s*(1.073+0.084*t),1.108+0.006*t,-0.846+0.056*t
    ],0.005,10,6);
  }

  // ガラス上下のシール、ワイパー、リア熱線。
  for (const z of [-1.024,-0.321,0.713,1.494]) {
    tube(black,t => roofPoint(z,2*t-1,0.003),0.009,40,7,Z);
  }

  for (const s of [-1,1]) {
    tube(black,t => {
      const z = -0.962+0.060*t;
      return roofPoint(z,s*(0.78-0.71*t),0.009);
    },0.007,18,6,Z);
  }

  for (let i = 0; i < 8; i++) {
    const z = 0.843+i*0.073;
    tube(graphite,t => roofPoint(z,mix(-0.90,0.90,t),0.0018),0.0015,24,5,Z);
  }

  // ホイール用回転体。軸方向の位置は車体中心からの絶対距離。
  function wheelBand(mat,s,cz,profile,segments = 64) {
    surface(mat,segments,profile.length-1,(u,v) => {
      const [x,r] = profile[Math.round(v*(profile.length-1))];
      return [s*x,wheelY+r*cos(TAU*u),cz+r*sin(TAU*u)];
    },s);
  }

  function wheelDisc(mat,s,cz,x,r0,r1,segments = 48) {
    surface(mat,segments,1,(u,v) => {
      const r = mix(r0,r1,v);
      return [s*x,wheelY+r*cos(TAU*u),cz+r*sin(TAU*u)];
    },-s);
  }

  function wheelRing(mat,s,cz,x,r,thickness,segments = 56) {
    surface(mat,segments,8,(u,v) => {
      const a = TAU*u, b = TAU*v;
      const rr = r+thickness*cos(b);
      return [s*(x+thickness*sin(b)),wheelY+rr*cos(a),cz+rr*sin(a)];
    },s);
  }

  function spoke(s,cz,angle,branch) {
    const polar = (r,a,x) => [
      s*x,wheelY+r*cos(angle+a),cz+r*sin(angle+a)
    ];
    const shape = [
      [0.056,-0.142,0.936],
      [0.116,-0.088+branch*0.044,0.928],
      [0.236,0.022+branch*0.103,0.942],
      [0.236,0.106+branch*0.103,0.942],
      [0.115,0.085+branch*0.044,0.932],
      [0.056,0.140,0.936]
    ];

    const face = shape.map(p => polar(...p));
    const back = shape.map(([r,a,x]) => polar(r,a,x-0.036));
    const center = face.reduce((p,q) => add(p,mul(q,1/face.length)),[0,0,0]);
    const inner = face.map(p => {
      const q = lerp(p,center,0.105);
      q[0] += s*0.005;
      return q;
    });

    for (let i = 0; i < face.length; i++) {
      const j = (i+1)%face.length;
      const n = sub(lerp(face[i],face[j],0.5),center);
      quad(graphite,back[i],back[j],face[j],face[i],n);
      quad(bright,face[i],face[j],inner[j],inner[i],[s,0,0]);
    }
    quad(metal,inner[0],inner[1],inner[4],inner[5],[s,0,0]);
    quad(metal,inner[1],inner[2],inner[3],inner[4],[s,0,0]);
  }

  function makeWheel(s,cz) {
    // 断面の丸み、トレッド面、周方向の排水溝。
    const profile = [
      [0.674,0.241],[0.660,0.256],[0.654,0.287],
      [0.664,0.314],[0.681,0.335],[0.702,0.347],
      [0.720,0.352],[0.741,0.352],[0.744,0.344],
      [0.751,0.344],[0.754,0.352],[0.783,0.352],
      [0.786,0.343],[0.793,0.343],[0.796,0.352],
      [0.824,0.352],[0.827,0.343],[0.834,0.343],
      [0.837,0.352],[0.865,0.352],[0.868,0.344],
      [0.875,0.344],[0.878,0.352],[0.893,0.350],
      [0.911,0.341],[0.927,0.326],[0.938,0.303],
      [0.942,0.280],[0.939,0.261],[0.932,0.245],[0.922,0.239]
    ];
    wheelBand(rubber,s,cz,profile,80);

    for (const x of [0.7475,0.7895,0.8305,0.8715]) {
      wheelBand(tread,s,cz,[[x-0.003,0.344],[x+0.003,0.344]],64);
    }

    for (let i = 0; i < 48; i++) {
      const a = TAU*i/48;
      for (const side of [-1,1]) {
        surface(tread,2,1,(u,v) => {
          const x = side < 0 ? mix(0.698,0.742,u) : mix(0.877,0.907,u);
          const r = 0.3523-0.006*(side < 0 ? (1-u)**2 : u*u);
          const angle = a+side*0.045*u+0.011*v;
          return [s*x,wheelY+r*cos(angle),cz+r*sin(angle)];
        },[0,cos(a),sin(a)]);
      }
    }

    wheelRing(tread,s,cz,0.940,0.278,0.0027);
    wheelRing(rubber,s,cz,0.936,0.302,0.0024);
    wheelBand(graphite,s,cz,[
      [0.678,0.242],[0.702,0.250],[0.911,0.250],
      [0.933,0.245],[0.936,0.228],[0.908,0.219],[0.704,0.219]
    ]);
    wheelDisc(black,s,cz,0.711,0.001,0.235);
    wheelDisc(rotor,s,cz,0.879,0.043,0.201);
    wheelRing(graphite,s,cz,0.878,0.201,0.005);
    wheelRing(metal,s,cz,0.884,0.158,0.002);

    for (let i = 0; i < 24; i++) {
      const a = TAU*i/24;
      const r = i%2 ? 0.174 : 0.187;
      ellipsoid(black,[s*0.881,wheelY+r*cos(a),cz+r*sin(a)],
        [0.0025,0.0055,0.0055],8,4);
    }

    ellipsoid(red,[s*0.893,wheelY+0.024,cz+0.162],[0.027,0.09,0.045],18,10);
    wheelRing(bright,s,cz,0.938,0.239,0.010);
    wheelRing(graphite,s,cz,0.939,0.226,0.004);

    for (let i = 0; i < 5; i++) {
      const a = TAU*i/5+0.12;
      spoke(s,cz,a,-1);
      spoke(s,cz,a,1);
    }

    wheelBand(metal,s,cz,[[0.904,0.067],[0.943,0.067],[0.951,0.060]]);
    wheelDisc(graphite,s,cz,0.951,0.001,0.061);
    wheelRing(bright,s,cz,0.952,0.059,0.003);
    wheelDisc(metal,s,cz,0.955,0.001,0.032);
    wheelRing(graphite,s,cz,0.956,0.031,0.002);

    for (let i = 0; i < 5; i++) {
      const a = TAU*i/5+0.43;
      const p = [s*0.958,wheelY+0.046*cos(a),cz+0.046*sin(a)];
      ellipsoid(black,p,[0.005,0.009,0.009],10,5);
      ellipsoid(bright,add(p,[s*0.005,0,0]),[0.006,0.006,0.006],10,5);
    }
  }

  for (const z of wheelZ) {
    for (const s of [-1,1]) makeWheel(s,z);
  }

  // 不透明な同心形状で柔らかな接地影を作り、透明描画を不要にする。
  const floorColor = [0.70,0.755,0.806];
  const flat = color => material([0,0,0],0,1,color);
  const floor = flat(floorColor);

  quad(floor,[-100,-0.004,-100],[100,-0.004,-100],
    [100,-0.004,100],[-100,-0.004,100],Y);

  function shadowShape(mat,cx,cz,rx,rz,y,exponent = 1) {
    const shape = a => Math.sign(a)*abs(a)**exponent;
    surface(mat,64,1,(u,v) => [
      cx+rx*shape(cos(TAU*u))*v,
      y,
      cz+rz*shape(sin(TAU*u))*v
    ],Y);
  }

  for (let i = 0; i < 22; i++) {
    const t = i/21;
    const darkness = 0.012+0.56*smooth(t);
    const m = flat(mul(floorColor,1-darkness));
    shadowShape(m,0.045,0.046,mix(1.395,0.746,t),mix(2.53,1.75,t),
      -0.0036+i*0.000105,0.72);
  }

  for (let i = 0; i < 12; i++) {
    const t = i/11;
    const m = flat(mul(floorColor,0.58-0.48*smooth(t)));
    for (const z of wheelZ) {
      for (const s of [-1,1]) {
        shadowShape(m,s*0.803,z,mix(0.232,0.132,t),mix(0.35,0.115,t),
          -0.00115+i*0.00008,0.85);
      }
    }
  }

  // スタジオ照明。
  addToScene(scene,createHemisphericLight([0.12,1,-0.14],0.78));
  addToScene(scene,createDirectionalLight([-0.56,-1,0.48],0.92));
  addToScene(scene,createDirectionalLight([0.69,-0.53,-0.82],0.53));

  let meshIndex = 0;
  for (const [mat,b] of batches) {
    if (!b.i.length) continue;
    const mesh = createMeshFromData(
      engine,`part${meshIndex++}`,
      new Float32Array(b.p),
      new Float32Array(b.n),
      new Uint32Array(b.i)
    );
    mesh.material = mat;
    addToScene(scene,mesh);
  }
  batches.clear();

  // 縦長画面では水平画角に合わせてカメラを後退させる。
  const alpha = -0.69;
  const beta = 1.245;
  const fov = 0.69;

  function fitRadius() {
    const aspect = max(0.1,canvas.clientWidth/max(1,canvas.clientHeight));
    const tanV = Math.tan(fov/2);
    const tanH = tanV*aspect;
    const horizontal = 2.39/(tanH*0.90);
    const vertical = 1.56/(tanV*0.88);
    return max(horizontal+0.38,vertical+0.66);
  }

  let fitted = fitRadius();
  const camera = createArcRotateCamera(alpha,beta,fitted,{x:0,y:0.727,z:-0.09});
  camera.fov = fov;
  addToScene(scene,camera);

  function updateLimits() {
    setCameraLimits(camera,{
      lowerRadiusLimit:2.85,
      upperRadiusLimit:max(16,fitted*2.2),
      lowerBetaLimit:0.12,
      upperBetaLimit:PI/2-0.025
    },scene);
  }

  updateLimits();
  attachControl(camera,canvas,scene);

  await registerScene(scene);
  await startEngine(engine);

  let pending = false;
  window.addEventListener("resize",() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      resizeEngine(engine);
      const zoom = camera.radius/fitted;
      fitted = fitRadius();
      updateLimits();
      camera.radius = clamp(fitted*zoom,2.85,max(16,fitted*2.2));
    });
  });
}

main().catch(console.error);
