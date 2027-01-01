import Rn from "rhodonite";

async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas
  });

  const V = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);
  const PI = Math.PI, TAU = 2 * PI;
  const { sin, cos, sqrt, abs, max, min, pow } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => max(a, min(b, x));
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const mul = (a, k) => a.map(x => x * k);
  const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
  ];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

  // 同じ材質の三角形をまとめ、描画オブジェクト数を抑える。
  const batches = [];
  function material(r, g, b, constant = false) {
    const m = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false
    });
    m.params.shadingModel = constant
      ? Rn.ShadingModel.Constant.index
      : Rn.ShadingModel.Lambert.index;
    m.params.diffuseColorFactor = Rn.Vector4.fromCopy4(r, g, b, 1);
    const batch = { material: m, p: [], n: [], i: [] };
    batches.push(batch);
    return batch;
  }

  const paint     = material(0.018, 0.325, 0.365);
  const paintTop  = material(0.026, 0.395, 0.435);
  const paintEdge = material(0.043, 0.455, 0.490);
  const paintLow  = material(0.012, 0.220, 0.255);
  const paintDark = material(0.009, 0.145, 0.168);
  const glass     = material(0.023, 0.056, 0.085);
  const glassSky  = material(0.055, 0.112, 0.157);
  const glassDeep = material(0.013, 0.031, 0.048);
  const reflection = material(0.130, 0.235, 0.280);
  const black     = material(0.009, 0.013, 0.017);
  const rubber    = material(0.025, 0.029, 0.034);
  const tireEdge  = material(0.037, 0.043, 0.048);
  const tread     = material(0.018, 0.021, 0.025);
  const graphite  = material(0.065, 0.081, 0.096);
  const alloy     = material(0.455, 0.515, 0.565);
  const polished  = material(0.775, 0.835, 0.865);
  const steel     = material(0.245, 0.275, 0.300);
  const chrome    = material(0.610, 0.710, 0.755);
  const caliper   = material(0.780, 0.105, 0.035);
  const lamp      = material(0.735, 0.900, 1.000, true);
  const lampCore  = material(0.970, 0.990, 1.000, true);
  const red       = material(0.570, 0.012, 0.018);
  const redGlow   = material(1.000, 0.043, 0.025, true);
  const amber     = material(1.000, 0.390, 0.038, true);

  function vertex(m, p, n) {
    const i = m.p.length / 3;
    m.p.push(...p);
    m.n.push(...n);
    return i;
  }

  function face(m, a, b, c, hint) {
    let n = cross(sub(b, a), sub(c, a));
    if (dot(n, n) < 1e-18) return;
    if (dot(n, hint) < 0) {
      [b, c] = [c, b];
      n = mul(n, -1);
    }
    n = unit(n);
    m.i.push(vertex(m, a, n), vertex(m, b, n), vertex(m, c, n));
  }

  function quad(m, a, b, c, d, hint) {
    face(m, a, b, c, hint);
    face(m, a, c, d, hint);
  }

  // パラメトリック曲面。隣接頂点の差分で滑らかな法線を生成する。
  function surface(m, nu, nv, point, orientation, wrap = false) {
    const w = nu + 1;
    const points = [];
    const ids = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        points.push(point(i / nu, j / nv));
      }
    }
    const at = (i, j) => points[j*w + i];
    let sign = orientation;
    if (Array.isArray(orientation)) {
      const i = Math.floor(nu / 2), j = Math.floor(nv / 2);
      const du = sub(at(min(nu, i+1), j), at(max(0, i-1), j));
      const dv = sub(at(i, min(nv, j+1)), at(i, max(0, j-1)));
      sign = dot(cross(du, dv), orientation) >= 0 ? 1 : -1;
    }
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const l = wrap && i === 0 ? nu-1 : max(0, i-1);
        const r = wrap && i === nu ? 1 : min(nu, i+1);
        const du = sub(at(r, j), at(l, j));
        const dv = sub(at(i, min(nv, j+1)), at(i, max(0, j-1)));
        let n = cross(du, dv);
        if (dot(n, n) < 1e-20) {
          const k = j === 0 ? 1 : nv-1;
          n = cross(sub(at(r, k), at(l, k)), dv);
        }
        ids.push(vertex(m, at(i, j), mul(unit(n), sign)));
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const k = j*w + i;
        const a = ids[k], b = ids[k+1], c = ids[k+w+1], d = ids[k+w];
        if (sign > 0) m.i.push(a,b,c, a,c,d);
        else m.i.push(a,c,b, a,d,c);
      }
    }
  }

  function ellipsoid(m, center, radius, segments = 20, rings = 10) {
    surface(m, segments, rings, (u, v) => {
      const a = TAU*u, b = PI*(v-0.5);
      return [
        center[0] + radius[0]*cos(a)*cos(b),
        center[1] + radius[1]*sin(b),
        center[2] + radius[2]*sin(a)*cos(b)
      ];
    }, -1, true);
  }

  function tube(m, path, radius, steps = 16, sides = 6, axis = [0,1,0]) {
    const frames = [];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const tangent = unit(sub(path(min(1,t+0.001)), path(max(0,t-0.001))));
      let n = cross(axis, tangent);
      if (dot(n,n) < 0.0001) n = cross([0,0,1], tangent);
      if (dot(n,n) < 0.0001) n = cross([1,0,0], tangent);
      n = unit(n);
      const b = unit(cross(tangent,n));
      frames.push([path(t), n, b]);
    }
    surface(m, sides, steps, (u,v) => {
      const [p,n,b] = frames[Math.round(v*steps)];
      const r = typeof radius === "function" ? radius(v) : radius;
      return add(p, add(mul(n,r*cos(TAU*u)), mul(b,r*sin(TAU*u))));
    }, 1, true);
  }

  function line(m, a, b, r, sides = 6) {
    tube(m, t => lerp(a,b,t), r, 1, sides);
  }

  function strip(m, a, b, steps, normal) {
    surface(m, steps, 1, (u,v) => lerp(a(u),b(u),v), normal);
  }

  // 車体断面：Z、半幅、ボンネット／デッキ高、フェンダー高。
  const stations = [
    [-2.280, .866, .795, .790],
    [-2.210, .911, .833, .842],
    [-1.980, .950, .861, .900],
    [-1.670, .965, .873, .945],
    [-1.390, .977, .880, .963],
    [-1.060, .955, .886, .938],
    [-0.670, .928, .879, .914],
    [-0.120, .920, .871, .900],
    [ 0.480, .927, .865, .902],
    [ 0.940, .950, .859, .923],
    [ 1.390, .978, .846, .956],
    [ 1.680, .964, .824, .923],
    [ 1.980, .940, .785, .844],
    [ 2.170, .913, .741, .755],
    [ 2.280, .873, .689, .676]
  ];

  function profile(z) {
    let k = 0;
    while (k < stations.length-2 && stations[k+1][0] < z) k++;
    const a = stations[max(0,k-1)], b = stations[k];
    const c = stations[k+1], d = stations[min(stations.length-1,k+2)];
    const h = c[0]-b[0], t = clamp((z-b[0])/h,0,1);
    const t2 = t*t, t3 = t2*t;
    return [1,2,3].map(i => {
      const m0 = (c[i]-a[i])/(c[0]-a[0])*h;
      const m1 = (d[i]-b[i])/(d[0]-b[0])*h;
      return (2*t3-3*t2+1)*b[i] + (t3-2*t2+t)*m0
        + (-2*t3+3*t2)*c[i] + (t3-t2)*m1;
    });
  }

  const R = .351, axle = 1.390, archR = .393;
  const sill = .157;
  const endZ = 2.280;
  const endCurve = x => .182*pow(abs(x)/.92,4);

  function roadZ(x,z) {
    const t = clamp((abs(z)-1.80)/.48,0,1);
    return z - Math.sign(z)*endCurve(x)*t*t*(3-2*t);
  }

  function archHeight(z) {
    const d = abs(abs(z)-axle);
    return d < archR ? R + sqrt(max(0,archR*archR-d*d)) : sill;
  }

  function section(s,z,bottom = archHeight(z)) {
    const [w,c,f] = profile(z);
    const h = f-.112;
    const pts = [
      [0,       c],
      [w*.380,  c-.004],
      [w*.570,  c*.70+f*.30-.012],
      [w*.705,  c*.28+f*.72-.010],
      [w*.802,  f+.006],
      [w*.871,  f+.002],
      [w*.932,  f-.014],
      [w*.975,  f-.052],
      [w,       h],
      [w*.999,  mix(h,bottom,.20)],
      [w*.987,  mix(h,bottom,.54)],
      [w*.973,  mix(h,bottom,.83)],
      [w*.957,  bottom]
    ];
    return pts.map(([x,y]) => [s*x,y,roadZ(x,z)]);
  }

  const sections = [];
  function longitudinal(a,b,n) {
    for (let i=0; i<n; i++) {
      const z = mix(a,b,i/n);
      sections.push([z,sill]);
    }
  }
  longitudinal(-endZ,-axle-archR,18);
  for (const z0 of [-axle,axle]) {
    sections.push([z0-archR,sill]);
    for (let i=0;i<=42;i++) {
      const a = PI*(1-i/42);
      sections.push([z0+archR*cos(a),R+archR*sin(a)]);
    }
    sections.push([z0+archR,sill]);
    if (z0 < 0) longitudinal(-axle+archR,axle-archR,36);
  }
  longitudinal(axle+archR,endZ,18);
  sections.push([endZ,sill]);

  const panelMaterials = [
    paintTop,paintTop,paintTop,paintTop,paintEdge,paintTop,
    paint,paint,paint,paint,paintLow,paintLow
  ];

  for (const s of [-1,1]) {
    const rows = sections.map(([z,b]) => section(s,z,b));
    const last = rows.length-1;
    const normals = rows.map((row,j) => row.map((p,i) => {
      const across = sub(row[min(12,i+1)],row[max(0,i-1)]);
      const along = sub(rows[min(last,j+1)][i],rows[max(0,j-1)][i]);
      let n = mul(cross(along,across),s);
      if (dot(n,n)<1e-14) n = [s,0,0];
      if (i === 0) n[0] = 0;
      return unit(n);
    }));

    for (let i=0;i<12;i++) {
      const m = panelMaterials[i];
      const edges = rows.map((row,j) => [
        vertex(m,row[i],normals[j][i]),
        vertex(m,row[i+1],normals[j][i+1])
      ]);
      for (let j=0;j<last;j++) {
        const [a,b] = edges[j], [d,c] = edges[j+1];
        if (s>0) m.i.push(a,d,c,a,c,b);
        else m.i.push(a,c,d,a,b,c);
      }
    }

    // ホイールハウス内壁とボディ同色のアーチリップ。
    for (const z0 of [-axle,axle]) {
      function arch(t) {
        const a = PI*(1-t);
        const z = z0+archR*cos(a);
        const y = R+archR*sin(a);
        return section(s,z,y)[12];
      }
      const lip = t => {
        const p = arch(t);
        return [p[0]+s*.004,p[1],p[2]];
      };
      tube(paint,lip,.016,48,8,[1,0,0]);
      surface(black,48,1,(u,v) => {
        const p = arch(u);
        return [mix(p[0],s*.670,v),p[1]-.004,p[2]];
      },[0,-1,0]);

      const hub = [s*.685,R,z0];
      for (let i=0;i<48;i++) {
        const p = arch(i/48), q = arch((i+1)/48);
        face(black,hub,[s*.685,p[1],p[2]],[s*.685,q[1],q[2]],[s,0,0]);
      }
      for (const d of [-1,1]) {
        const z = z0+d*archR;
        const p = section(s,z,R)[12];
        const q = section(s,z,sill)[12];
        line(paint,p,q,.015);
        quad(black,p,q,[s*.675,sill,z],[s*.675,R,z],[0,0,-d]);
      }
    }

    // ロッカーパネルと下部の折り返し。
    const skirt = (t,k) => {
      const z = mix(-.993,.993,t);
      const w = profile(z)[0];
      const shape = [
        [w*.959,.215],
        [w*.980,.167],
        [w*.976,.126],
        [w*.895,.123]
      ][k];
      return [s*shape[0],shape[1]+.012*pow(2*t-1,4),z];
    };
    strip(paintLow,t=>skirt(t,0),t=>skirt(t,1),28,[s,0,0]);
    strip(graphite,t=>skirt(t,1),t=>skirt(t,2),28,[s,0,0]);
    strip(black,t=>skirt(t,2),t=>skirt(t,3),28,[0,-1,0]);

    // サイドのプレスライン。
    const character = (t,offset) => {
      const z = mix(-.970,.970,t);
      const [w,,f] = profile(z);
      return [s*(w*.9995+.002),f-.135-.042*sin(PI*t)+offset,z];
    };
    strip(paintEdge,t=>character(t,0),t=>character(t,-.009),36,[s,0,0]);

    // ドアの輪郭、フラッシュハンドル。
    function sideAt(z,y) {
      const row = section(s,z,sill);
      for (let i=8;i<12;i++) {
        if (y >= row[i+1][1]) {
          const t = clamp((row[i][1]-y)/(row[i][1]-row[i+1][1]),0,1);
          const p = lerp(row[i],row[i+1],t);
          p[0] += s*.003;
          return p;
        }
      }
      return row[12];
    }
    const door = [
      [-.815,.770],[-.825,.610],[-.800,.360],[-.735,.235],
      [-.620,.212],[.590,.212],[.700,.245],[.765,.410],[.790,.775]
    ];
    for (let i=0;i<door.length-1;i++) {
      const [za,ya] = door[i], [zb,yb] = door[i+1];
      tube(black,t=>sideAt(mix(za,zb,t),mix(ya,yb,t)),.0038,6,5,[1,0,0]);
    }
    const handle = sideAt(-.585,.705);
    ellipsoid(black,handle,[.009,.021,.116],18,8);
    ellipsoid(chrome,add(handle,[s*.008,.003,0]),[.010,.012,.096],18,8);
  }

  // 底面。
  quad(black,[-.68,.133,-2.12],[.68,.133,-2.12],
       [.68,.133,2.12],[-.68,.133,2.12],[0,-1,0]);

  // ノーズとテールの曲面を車体断面に接続する。
  for (const d of [-1,1]) {
    const z = d*endZ;
    const [, ,f] = profile(z);
    const h = f-.112;
    for (const s of [-1,1]) {
      const row = section(s,z,sill);
      const onEnd = (x,y,offset=0) => [x,y,d*(endZ-endCurve(x)+offset)];
      for (let i=0;i<8;i++) {
        const a = row[i], b = row[i+1];
        surface(i<5?paintTop:paint,5,3,(u,v) => {
          const x = mix(a[0],b[0],u);
          return onEnd(x,mix(h,mix(a[1],b[1],u),v));
        },[0,0,d]);
      }
      for (let i=8;i<12;i++) {
        const a = row[i], b = row[i+1];
        surface(i===11?paintLow:paint,24,2,(u,v) => {
          const x = mix(a[0],b[0],v)*u;
          return onEnd(x,mix(a[1],b[1],v));
        },[0,0,d]);
      }
    }
  }

  // キャビン。窓枠、ガラス、ルーフは同じ境界曲線を共有する。
  function cabinSide(s,u,t) {
    const zRear = mix(-1.565,-.826,t) + .050*sin(PI*t);
    const zFront = mix(1.018,.292,t) + .026*sin(PI*t);
    const z = mix(zRear,zFront,u);
    const taper = .045*pow(2*u-1,2);
    const w = mix(.845,.663,t)-taper+.022*sin(PI*t);
    const y0 = .907+.037*pow(1-u,3)+.011*sin(PI*u);
    const y1 = 1.318+.046*sin(PI*u);
    return [s*w,mix(y0,y1,t)+.017*sin(PI*t),z];
  }

  function wind(d,u,t) {
    const s = u<.5 ? -1 : 1;
    const k = abs(2*u-1);
    const edge = cabinSide(s,d>0?1:0,t);
    const crown = 1-k*k;
    return [
      edge[0]*k,
      edge[1]+crown*mix(d>0?-.050:-.066,.052,t),
      edge[2]+d*crown*mix(d>0?.209:.223,.086,t)
    ];
  }

  function roof(u,v) {
    const k = 2*u-1;
    const edge = cabinSide(k<0?-1:1,v,1);
    const crown = 1-k*k;
    return [
      abs(k)*edge[0],
      edge[1]+.052*crown+.011*sin(PI*v)*crown,
      edge[2]+mix(-.086,.086,v)*crown
    ];
  }

  surface(paintTop,32,32,roof,[0,1,0]);

  for (const s of [-1,1]) {
    const side = (u,t) => cabinSide(s,u,t);
    surface(paint,48,3,(u,t) => {
      const p = side(u,0);
      return [p[0]+s*.043*(1-t),mix(.784,p[1],t),p[2]];
    },[s,0,0]);

    // ガラスの反射帯。
    const bands = [
      [0,.048,paint],
      [.048,.092,black],
      [.092,.510,glassDeep],
      [.510,.710,glass],
      [.710,.752,glassSky],
      [.752,.912,glass],
      [.912,.952,black],
      [.952,1,paint]
    ];
    function boundary(t) {
      return [.072+.100*pow(1-t,2),.965-.022*t];
    }
    for (const [a,b,m] of bands) {
      surface(m,40,4,(u,v) => {
        const t = mix(a,b,v);
        const [lo,hi] = boundary(t);
        return side(mix(lo,hi,u),t);
      },[s,0,0]);
    }
    for (const rear of [true,false]) {
      surface(paint,8,20,(u,t) => {
        const [lo,hi] = boundary(t);
        return side(rear?lo*u:mix(hi,1,u),t);
      },[s,0,0]);
      const border = t => {
        const [lo,hi] = boundary(t);
        return side(rear?lo:hi,t);
      };
      tube(black,border,.012,22,7,[1,0,0]);
    }

    surface(black,3,18,(u,v) => {
      const t = mix(.065,.943,v);
      const p = side(.376+.033*u+.024*t,t);
      p[0] += s*.004;
      return p;
    },[s,0,0]);

    for (const t of [.055,.951]) {
      const [a,b] = boundary(t);
      tube(t<.5?chrome:graphite,u=>side(mix(a,b,u),t),
           t<.5?.008:.006,40,6,[1,0,0]);
    }
    tube(paintEdge,u=>side(u,1),.012,40,7,[1,0,0]);

    // ミラーのステー、塗装シェル、鏡面、ウインカー。
    const root = side(.905,.111);
    const joint = [s*.945,.946,.745];
    line(black,root,joint,.026,8);
    line(graphite,joint,[s*1.012,.980,.723],.027,8);
    ellipsoid(black,[s*1.035,.986,.707],[.124,.061,.102],24,12);
    ellipsoid(paintTop,[s*1.035,1.007,.721],[.125,.051,.099],24,12);
    ellipsoid(reflection,[s*1.035,.987,.626],[.097,.038,.013],20,10);
    tube(lamp,t=>[
      s*(.983+.131*t),.993+.005*sin(PI*t),.807-.042*t*t
    ],.0045,12,5);
  }

  for (const d of [-1,1]) {
    const front = d>0;
    const normal = [0,.7,d];
    const bands = [
      [0,.047,black],
      [.047,.103,glassDeep],
      [.103,.430,glass],
      [.430,.680,glassSky],
      [.680,.715,reflection],
      [.715,.925,glassSky],
      [.925,.966,black],
      [.966,1,paint]
    ];
    for (const [a,b,m] of bands) {
      surface(m,40,5,(u,v)=>wind(d,u,mix(a,b,v)),normal);
    }
    for (const u of [0,1]) {
      tube(paint,t=>wind(d,u,t),front?.027:.042,28,9,[1,0,0]);
    }
    tube(black,u=>wind(d,u,.035),.013,36,7,[0,1,0]);
    surface(paint,36,3,(u,v) => {
      const p = wind(d,u,0);
      return [p[0],mix(.787,p[1],v),p[2]+d*.040*(1-v)];
    },normal);
    if (!front) {
      for (let j=0;j<7;j++) {
        const t = .175+j*.090;
        tube(graphite,u=>add(wind(d,.07+.86*u,t),[0,.0015,-.002]),
             .0016,30,4,[0,1,0]);
      }
    }
  }

  // ワイパー。
  for (const [a,b] of [[.125,.485],[.475,.866]]) {
    tube(black,t=>add(wind(1,mix(a,b,t),.067+.035*sin(PI*t)),
      [0,.008,.005]),.006,18,5);
  }

  // フードのプレスラインとパネルの継ぎ目。
  function deckPoint(s,z,k) {
    const row = section(s,z);
    const i = Math.floor(k);
    return lerp(row[i],row[i+1],k-i);
  }
  for (const s of [-1,1]) {
    const hood = (t,k) => {
      const z = mix(1.125,2.210,t);
      return add(deckPoint(s,z,k-.62*t),[0,.003,0]);
    };
    tube(paintEdge,t=>hood(t,3.33),.007,36,6);
    tube(paintDark,t=>hood(t,3.49),.0038,36,5);
    tube(paintDark,t=>add(deckPoint(s,mix(-2.19,-1.605,t),3.42),
      [0,.003,0]),.0035,24,5);
  }

  // 端面に沿う角丸のランプ、グリル、インテーク。
  const signedPow = (x,e) => Math.sign(x)*pow(abs(x),e);
  function fascia(d,cx,cy,rx,ry,options={}) {
    const {
      slope=0, taper=0, exponent=.50, depth=.009
    } = options;
    return (t,k=1,extra=0) => {
      const a = TAU*t;
      const u = signedPow(cos(a),exponent)*k;
      const v = signedPow(sin(a),exponent)*k;
      const x = cx+rx*u*(1+taper*v);
      const y = cy+ry*v+slope*u;
      return [x,y,d*(endZ-endCurve(x)+depth+extra)];
    };
  }

  function plate(m,shape,d,n=48,k=1,extra=0) {
    const center = shape(0,0,extra);
    for (let i=0;i<n;i++) {
      face(m,center,shape(i/n,k,extra),shape((i+1)/n,k,extra),[0,0,d]);
    }
  }

  function rim(m,shape,d,outer,inner,extra=0,n=48) {
    surface(m,n,1,(u,v)=>shape(u,mix(inner,outer,v),extra),[0,0,d],true);
  }

  function fasciaLine(m,d,x0,x1,y,r,offset=.024,bend=0) {
    tube(m,t=>{
      const x = mix(x0,x1,t);
      return [x,y+bend*sin(PI*t),d*(endZ-endCurve(x)+offset)];
    },r,24,6,[0,0,1]);
  }

  const intake = fascia(1,0,.348,.493,.143,{
    taper:-.125, exponent:.43, depth:.012
  });
  plate(black,intake,1,64);
  rim(graphite,intake,1,1.035,.966,.004,64);
  rim(steel,intake,1,1.045,1.015,.006,64);
  for (let j=0;j<6;j++) {
    const y = .247+.038*j;
    const w = .441-.034*(j/5);
    fasciaLine(graphite,1,-w,w,y,.0065,.025);
  }
  for (let i=-8;i<=8;i++) {
    const x = i*.049;
    const z = endZ-endCurve(x)+.022;
    line(black,[x,.239,z],[x,.451,z],.0045,5);
  }

  for (const s of [-1,1]) {
    const vent = fascia(1,s*.671,.340,.119,.114,{
      slope:s*.012,taper:.10,exponent:.48
    });
    plate(black,vent,1);
    rim(paintDark,vent,1,1.085,.980,.003);
    for (let j=0;j<3;j++) {
      fasciaLine(steel,1,s*.584,s*.750,.286+j*.044,.007,.024,.004);
    }

    // 分割式プロジェクターとデイライト。
    const head = fascia(1,s*.570,.577,.239,.068,{
      slope:s*.041, taper:.075, exponent:.58, depth:.016
    });
    plate(black,head,1,56);
    rim(chrome,head,1,1.020,.956,.003,56);
    rim(glassSky,head,1,.950,.820,.005,56);
    for (let j=0;j<2;j++) {
      const x = s*(.478+.131*j);
      const y = .559+.024*j;
      const projector = fascia(1,x,y,.052,.034,{
        exponent:.85,depth:.030
      });
      plate(steel,projector,1,28);
      rim(polished,projector,1,.96,.77,.003,28);
      plate(lamp,projector,1,28,.65,.005);
      plate(lampCore,projector,1,24,.30,.007);
    }
    tube(lampCore,t=>{
      const x = s*mix(.366,.771,t);
      return [x,.581+.074*t+.009*sin(PI*t),endZ-endCurve(x)+.037];
    },.0095,28,7,[0,0,1]);
    tube(lamp,t=>{
      const x = s*mix(.732,.771,t);
      return [x,mix(.588,.655,t),endZ-endCurve(x)+.036];
    },.008,8,6,[0,0,1]);
    fasciaLine(amber,1,s*.735,s*.778,.581,.006,.033);

    // 側面に回り込むランプ。
    const sideLamp = (t,k) => {
      const z = mix(2.245,1.950,t);
      const [w,,f] = profile(z);
      return [s*(w*(.978+.014*k)+.003),
              f-.066-.033*k+.005*sin(PI*t),
              roadZ(w*.984,z)];
    };
    strip(glassDeep,t=>sideLamp(t,0),t=>sideLamp(t,1),18,[s,0,0]);
    tube(lamp,t=>sideLamp(t,.12),t=>.006*(1-.78*t),18,5,[1,0,0]);
  }

  // フロントスプリッター。
  for (const d of [-1,1]) {
    surface(graphite,48,3,(u,v)=>{
      const x = (2*u-1)*.842;
      const y = .126+.026*pow(abs(2*u-1),3);
      return [x,y+.018*v,d*(endZ-endCurve(x)+mix(.034,-.13,v))];
    },[0,1,0]);
    surface(black,48,1,(u,v)=>{
      const x = (2*u-1)*.842;
      const y = .126+.026*pow(abs(2*u-1),3);
      return [x,y+.038*v,d*(endZ-endCurve(x)+.034-.012*v)];
    },[0,0,d]);
  }

  // リアのライトバンド、ディフューザー、排気口。
  const tailBand = fascia(-1,0,.637,.821,.086,{
    exponent:.40,depth:.014
  });
  plate(black,tailBand,-1,72);
  rim(graphite,tailBand,-1,1.025,.985,.003,72);
  fasciaLine(red,-1,-.782,.782,.652,.014,.025,.004);
  fasciaLine(redGlow,-1,-.775,.775,.659,.005,.031,.004);
  for (const s of [-1,1]) {
    const tail = fascia(-1,s*.604,.641,.193,.057,{
      slope:s*.011,exponent:.48,depth:.027
    });
    plate(red,tail,-1,48);
    rim(redGlow,tail,-1,.935,.715,.006,48);
    rim(black,tail,-1,.670,.500,.006,48);
    fasciaLine(redGlow,-1,s*.457,s*.756,.637,.006,.039,.003);

    const reflector = fascia(-1,s*.693,.361,.094,.019,{
      exponent:.45,depth:.018
    });
    plate(red,reflector,-1,28);

    const exhaust = fascia(-1,s*.623,.217,.116,.051,{
      exponent:.58,depth:.036
    });
    plate(black,exhaust,-1,36);
    rim(polished,exhaust,-1,1,.825,.004,36);
    rim(steel,exhaust,-1,.825,.760,.003,36);
  }

  const diffuser = fascia(-1,0,.247,.491,.108,{
    exponent:.48,taper:.08,depth:.017
  });
  plate(graphite,diffuser,-1,56);
  for (let i=-3;i<=3;i++) {
    const x = i*.125;
    const z = -endZ+endCurve(x)-.032;
    quad(black,[x-.010,.145,z],[x+.010,.145,z],
         [x+.006,.312,z+.009],[x-.006,.312,z+.009],[0,0,-1]);
  }

  // トランクリッド一体型の小さなスポイラー。
  surface(paintTop,40,5,(u,v)=>{
    const x = (2*u-1)*.808;
    return [x,.835+.023*sin(PI*u)+.014*v,
            -2.145+endCurve(x)-.127*v];
  },[0,1,0]);
  surface(paint,40,2,(u,v)=>{
    const x = (2*u-1)*.808;
    return [x,mix(.793,.849+.023*sin(PI*u),v),
            -2.272+endCurve(x)];
  },[0,0,-1]);

  // ホイールの回転体。X軸方向が車軸、Y-Z平面がタイヤ断面。
  function wheel(s,z0) {
    const xc = .817;
    const point = (x,r,a) => [
      s*(xc+x),R+r*cos(a),z0+r*sin(a)
    ];

    function revolve(m,profile,n=64) {
      for (let j=0;j<profile.length-1;j++) {
        const [x0,r0] = profile[j], [x1,r1] = profile[j+1];
        surface(m,n,1,(u,v)=>point(mix(x0,x1,v),mix(r0,r1,v),TAU*u),
                s,true);
      }
    }
    function ring(m,x,r,thickness,segments=56) {
      surface(m,segments,8,(u,v)=>{
        const b = TAU*v;
        return point(x+thickness*cos(b),r+thickness*sin(b),TAU*u);
      },-s,true);
    }
    function disc(m,x,r,n=48) {
      for (let i=0;i<n;i++) {
        face(m,point(x,0,0),point(x,r,TAU*i/n),
             point(x,r,TAU*(i+1)/n),[s,0,0]);
      }
    }

    // タイヤのショルダーと縦溝。
    revolve(rubber,[
      [-.110,.245],[-.121,.266],[-.125,.294],
      [-.119,.317],[-.108,.337],[-.090,.348],
      [-.072,.351]
    ]);
    const grooves = [-.064,-.023,.023,.064];
    let previous = -.072;
    for (const g of grooves) {
      revolve(rubber,[[previous,.351],[g-.004,.351]]);
      revolve(tread,[[g-.004,.351],[g-.002,.345],
                     [g+.002,.345],[g+.004,.351]]);
      previous = g+.004;
    }
    revolve(rubber,[
      [previous,.351],[.078,.351],[.096,.346],[.111,.335],
      [.122,.314],[.126,.289],[.123,.267],[.113,.245]
    ]);
    ring(tireEdge,.124,.285,.0025);
    ring(tireEdge,.120,.315,.0020);
    ring(tread,.122,.266,.0030);

    for (let i=0;i<48;i++) {
      const a = TAU*i/48;
      for (const d of [-1,1]) {
        const p = (x,r,da)=>point(d*x,r,a+d*da);
        const n = [0,cos(a),sin(a)];
        quad(tread,p(.037,.3514,0),p(.040,.3514,.008),
             p(.101,.344,.047),p(.099,.344,.037),n);
      }
    }

    // ホイールリムとブレーキローター。
    revolve(graphite,[[-.106,.243],[.112,.243],[.116,.227]]);
    disc(black,.018,.242);
    disc(steel,.055,.201,64);
    ring(alloy,.056,.196,.004);
    ring(graphite,.057,.144,.003);
    disc(graphite,.059,.105,40);

    for (let i=0;i<24;i++) {
      const a = TAU*i/24;
      for (const r of [.164,.183]) {
        const p = point(.0565,r,a+(r<.18?.065:0));
        const q = (b) => [p[0],p[1]+.0042*cos(b),p[2]+.0042*sin(b)];
        for (let k=0;k<6;k++) {
          face(black,p,q(TAU*k/6),q(TAU*(k+1)/6),[s,0,0]);
        }
      }
    }

    ellipsoid(caliper,[s*(xc+.072),R+.030,z0-.168],
              [.032,.091,.037],16,10);
    ring(polished,.118,.243,.009);
    ring(alloy,.112,.226,.006);
    ring(graphite,.115,.234,.003);

    // 立体的なY字スポーク。
    function spoke(a0,a1,r0,r1,w0,w1,x0,x1) {
      const corners = [
        [a0-w0/r0,r0,x0],[a0+w0/r0,r0,x0],
        [a1+w1/r1,r1,x1],[a1-w1/r1,r1,x1]
      ];
      const front = corners.map(([a,r,x])=>point(x,r,a));
      const back = corners.map(([a,r,x])=>point(x-.022,r,a));
      const center = mul(front.reduce(add,[0,0,0]),.25);
      quad(alloy,...front,[s,0,0]);
      quad(graphite,...back,[-s,0,0]);
      for (let j=0;j<4;j++) {
        const k = (j+1)%4;
        const hint = sub(lerp(front[j],front[k],.5),center);
        quad(j===1?polished:graphite,front[j],back[j],back[k],front[k],hint);
      }
      const a = lerp(front[0],front[1],.13);
      const b = lerp(front[3],front[2],.13);
      line(polished,add(a,[s*.001,0,0]),add(b,[s*.001,0,0]),.0018,4);
    }

    for (let i=0;i<5;i++) {
      const a = TAU*i/5+.15;
      spoke(a,a+.055,.045,.128,.022,.023,.128,.113);
      spoke(a+.055,a+.223,.118,.232,.013,.011,.114,.118);
      spoke(a+.055,a-.102,.118,.232,.013,.011,.114,.118);
    }

    disc(steel,.130,.065,32);
    ring(polished,.130,.062,.004);
    disc(graphite,.134,.034,28);
    ring(alloy,.135,.033,.003);
    for (let i=0;i<5;i++) {
      const a = TAU*i/5+.15;
      const p = point(.135,.047,a);
      ellipsoid(polished,p,[.007,.008,.008],8,5);
    }
  }

  for (const s of [-1,1]) {
    for (const z of [-axle,axle]) wheel(s,z);
  }

  // 床と接地影。半透明テクスチャを使わず、等濃度の輪郭を重ねる。
  const background = [.765,.804,.824];
  const bg = Rn.Vector4.fromCopy4(...background,1);
  const shadowColors = new Map();
  function shadowMaterial(amount) {
    const key = Math.round(amount*1000);
    if (!shadowColors.has(key)) {
      const k = 1-key/1000;
      shadowColors.set(key,material(
        background[0]*k,
        background[1]*k,
        background[2]*k,
        true
      ));
    }
    return shadowColors.get(key);
  }

  function shadow(cx,cz,rx,rz,strength,layers,base,exponent=.80) {
    for (let j=0;j<layers;j++) {
      const t = (j+1)/layers;
      const k = 1-.81*t;
      const m = shadowMaterial(strength*(t*t*(3-2*t)));
      const y = base+j*.000025;
      const p = u => [
        cx+rx*k*signedPow(cos(TAU*u),exponent),
        y,
        cz+rz*k*signedPow(sin(TAU*u),exponent)
      ];
      for (let i=0;i<64;i++) {
        face(m,[cx,y,cz],p(i/64),p((i+1)/64),[0,1,0]);
      }
    }
  }

  shadow(.055,-.065,1.395,2.735,.335,24,-.005,.71);
  shadow(0,0,1.010,2.195,.485,18,-.003,.57);
  for (const s of [-1,1]) {
    for (const z of [-axle,axle]) {
      shadow(s*.817,z,.267,.443,.610,16,-.0017,.78);
      shadow(s*.817,z,.159,.199,.740,12,-.0008,.65);
    }
  }

  // 材質単位でメッシュを構築。
  for (const m of batches) {
    if (!m.i.length) continue;
    const prim = new Rn.Primitive(engine);
    prim.copyVertexData({
      attributes: [
        new Float32Array(m.p),
        new Float32Array(m.n)
      ],
      attributeSemantics: [
        Rn.VertexAttribute.Position.XYZ,
        Rn.VertexAttribute.Normal.XYZ
      ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(m.i),
      material: m.material
    });
    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(prim);
    const entity = Rn.createMeshEntity(engine);
    entity.getMesh().setMesh(mesh);
    m.p = m.n = m.i = null;
  }

  // 大きなスタジオ光源を複数の平行光で近似する。
  function directional(x,y,z,intensity) {
    const entity = Rn.createLightEntity(engine);
    const light = entity.getLight();
    light.type = Rn.LightType.Directional;
    light.intensity = intensity;
    entity.localEulerAngles = V(x,y,z);
  }
  directional(-.84,-.62,-.12,1.03);
  directional(-.55,1.82,.08,.48);
  directional(-.37,3.03,0,.37);
  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = .43;

  const camera = Rn.createCameraEntity(engine,true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  const fov = 35;
  cam.setFovyAndChangeFocalLength(fov);
  cam.zNear = .05;
  cam.zFar = 160;

  let yaw = .785;
  let pitch = .315;
  let zoom = 1;
  let aspect = 1;
  let dirty = true;

  // 車体外形の代表点を透視投影し、余白を含む必要距離を計算する。
  const bounds = [];
  for (let i=0;i<=36;i++) {
    const z = mix(-endZ,endZ,i/36);
    for (const s of [-1,1]) {
      const row = section(s,z);
      for (const k of [0,4,7,8,12]) bounds.push(row[k]);
    }
  }
  for (const s of [-1,1]) {
    for (let i=0;i<=12;i++) {
      const t = i/12;
      bounds.push(cabinSide(s,t,1),roof(.5,t));
    }
    bounds.push([s*1.165,1.030,.725]);
    for (const z of [-axle,axle]) {
      for (let i=0;i<16;i++) {
        const a = TAU*i/16;
        bounds.push([s*.943,R+R*cos(a),z+R*sin(a)]);
      }
    }
    bounds.push([s*.82,.12,2.19],[s*.82,.12,-2.19]);
  }

  function updateCamera() {
    const forward = [sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const right = [cos(yaw),0,-sin(yaw)];
    const up = unit(cross(forward,right));
    const center = [0,.680,0];

    const tanY = Math.tan(fov*PI/360)*.905;
    const tanX = tanY*aspect;
    let left = -Infinity, rightEdge = -Infinity;
    let top = -Infinity, bottom = -Infinity;

    for (const p of bounds) {
      const q = sub(p,center);
      const x = dot(q,right), y = dot(q,up), z = dot(q,forward);
      rightEdge = max(rightEdge,z+x/tanX);
      left = max(left,z-x/tanX);
      top = max(top,z+y/tanY);
      bottom = max(bottom,z-y/tanY);
    }

    const fit = max((rightEdge+left)/2,(top+bottom)/2,3.15);
    const shiftX = (rightEdge-left)*tanX*.5;
    const shiftY = (top-bottom)*tanY*.5;
    const target = add(center,add(mul(right,shiftX),mul(up,shiftY)));
    const position = add(target,mul(forward,fit*zoom));
    camera.localPosition = V(...position);
    cam.direction = V(...mul(forward,-1));
    cam.up = V(...up);
    dirty = false;
  }

  function resize() {
    const w = max(1,canvas.clientWidth);
    const h = max(1,canvas.clientHeight);
    const pixelRatio = min(window.devicePixelRatio||1,1.75,
                           sqrt(2300000/(w*h)));
    engine.resizeCanvas(
      max(1,Math.round(w*pixelRatio)),
      max(1,Math.round(h*pixelRatio))
    );
    aspect = canvas.width/canvas.height;
    cam.aspect = aspect;
    dirty = true;
  }

  canvas.style.touchAction = "none";
  canvas.style.display = "block";
  canvas.style.cursor = "grab";

  const pointers = new Map();
  let pinchDistance = 0;

  function pointerDistance() {
    const [a,b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x-b.x,a.y-b.y) : 0;
  }

  canvas.addEventListener("pointerdown",e=>{
    if (e.pointerType === "mouse" && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    pinchDistance = pointerDistance();
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove",e=>{
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const dx = e.clientX-old.x, dy = e.clientY-old.y;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pointers.size === 1) {
      const scale = PI/max(280,min(canvas.clientWidth,canvas.clientHeight));
      yaw -= dx*scale;
      pitch = clamp(pitch+dy*scale,.035,1.385);
    } else {
      const distance = pointerDistance();
      if (distance>1 && pinchDistance>1) {
        zoom = clamp(zoom*pinchDistance/distance,.58,2.65);
      }
      pinchDistance = distance;
    }
    dirty = true;
  });

  function release(e) {
    pointers.delete(e.pointerId);
    pinchDistance = pointerDistance();
    if (!pointers.size) canvas.style.cursor = "grab";
  }
  canvas.addEventListener("pointerup",release);
  canvas.addEventListener("pointercancel",release);
  canvas.addEventListener("lostpointercapture",release);

  canvas.addEventListener("wheel",e=>{
    e.preventDefault();
    const delta = e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);
    zoom = clamp(zoom*Math.exp(clamp(delta,-240,240)*.00115),.58,2.65);
    dirty = true;
  },{passive:false});

  window.addEventListener("resize",resize);
  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
  }

  resize();
  updateCamera();

  let initialFrames = 30;
  let redrawFrames = 0;
  engine.startRenderLoop(()=>{
    if (dirty) {
      updateCamera();
      redrawFrames = 3;
    }
    if (initialFrames>0 || redrawFrames>0) {
      engine.processAuto(bg);
      if (initialFrames>0) initialFrames--;
      if (redrawFrames>0) redrawFrames--;
    }
  });
}

main().catch(console.error);
