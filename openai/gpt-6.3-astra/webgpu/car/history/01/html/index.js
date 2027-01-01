(async () => {
  "use strict";

  const canvas = document.getElementById("gpu");
  Object.assign(document.documentElement.style, {
    width: "100%", height: "100%", overflow: "hidden"
  });
  Object.assign(document.body.style, {
    margin: "0", width: "100%", height: "100%", background: "#d5d9dd"
  });
  Object.assign(canvas.style, {
    display: "block", width: "100%", height: "100%",
    touchAction: "none", cursor: "grab"
  });

  function error(message) {
    canvas.style.display = "none";
    const box = document.createElement("div");
    Object.assign(box.style, {
      padding: "32px", color: "#28313b", font: "16px/1.8 sans-serif",
      whiteSpace: "pre-wrap"
    });
    box.textContent = message;
    document.body.appendChild(box);
  }

  try {
    if (!navigator.gpu) {
      error("WebGPU に対応したブラウザーが必要です。\nHTTPS または localhost で開いてください。");
      return;
    }

    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      error("WebGPU を利用できる GPU が見つかりません。ハードウェアアクセラレーションの設定を確認してください。");
      return;
    }

    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");
    if (!context) {
      error("WebGPU の描画コンテキストを初期化できませんでした。");
      return;
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });

    device.lost.then(info => {
      error("GPU との接続が失われました。ページを再読み込みしてください。\n" + info.message);
    });

    // 座標系: X = 車両前方、Y = 上、Z = 車幅方向。単位はメートル。
    const PI = Math.PI, TAU = PI * 2;
    const { sin, cos, sqrt, abs, min, max, pow, exp } = Math;
    const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    const add = (a, b) => a.map((v, i) => v + b[i]);
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const mul = (a, s) => a.map(v => v * s);
    const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const cross = (a, b) => [
      a[1]*b[2] - a[2]*b[1],
      a[2]*b[0] - a[0]*b[2],
      a[0]*b[1] - a[1]*b[0]
    ];
    const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
    const range = (n, a = 0, b = 1) =>
      Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

    // 不均等な制御点間を滑らかにつなぐ Hermite 補間。
    function curve(points) {
      const slope = points.map((p, i) => {
        const a = points[max(0, i - 1)];
        const b = points[min(points.length - 1, i + 1)];
        return (b[1] - a[1]) / (b[0] - a[0]);
      });
      return x => {
        let i = 0;
        while (i < points.length - 2 && x > points[i + 1][0]) i++;
        const [x0, y0] = points[i], [x1, y1] = points[i + 1];
        const d = x1 - x0, t = clamp((x - x0) / d);
        const q = t * t, r = q * t;
        return (2*r - 3*q + 1)*y0 + (r - 2*q + t)*d*slope[i]
             + (3*q - 2*r)*y1 + (r - q)*d*slope[i + 1];
      };
    }

    // RGB と反射係数。負の反射係数は発光素材。
    const paint   = [0.735, 0.042, 0.028, 0.34];
    const glass   = [0.025, 0.049, 0.067, 0.58];
    const black   = [0.018, 0.022, 0.028, 0.13];
    const trim    = [0.043, 0.051, 0.060, 0.29];
    const rubber  = [0.033, 0.036, 0.041, 0.035];
    const groove  = [0.010, 0.012, 0.014, 0.018];
    const alloy   = [0.48, 0.51, 0.55, 0.66];
    const chrome  = [0.68, 0.71, 0.74, 0.83];
    const gunmetal= [0.105, 0.123, 0.145, 0.42];
    const rotor   = [0.235, 0.245, 0.26, 0.28];
    const lamp    = [0.031, 0.048, 0.065, 0.52];
    const redLens = [0.39, 0.006, 0.009, 0.41];
    const led     = [0.91, 0.975, 1.0, -1];
    const tailLed = [1.0, 0.025, 0.018, -1];
    const caliper = [0.92, 0.36, 0.035, 0.22];

    const vertices = [], indices = [];

    function vertex(p, n, m) {
      vertices.push(...p, ...n, ...m);
      return vertices.length / 10 - 1;
    }

    // パラメトリック曲面。接線から頂点ごとの滑らかな法線を計算。
    function surface(us, vs, fn, material, wrapU = false, wrapV = false) {
      if (typeof us === "number") us = range(us);
      if (typeof vs === "number") vs = range(vs);
      const nu = us.length, nv = vs.length;
      const base = vertices.length / 10;
      const p = us.map(u => vs.map(v => fn(u, v)));

      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          const ia = i ? i - 1 : wrapU ? nu - 2 : 0;
          const ib = i < nu - 1 ? i + 1 : wrapU ? 1 : i;
          const ja = j ? j - 1 : wrapV ? nv - 2 : 0;
          const jb = j < nv - 1 ? j + 1 : wrapV ? 1 : j;
          const du = sub(p[ib][j], p[ia][j]);
          const dv = sub(p[i][jb], p[i][ja]);
          let n = cross(du, dv);

          if (dot(n, n) < 1e-18) {
            const k = j === 0 ? jb : ja;
            n = cross(sub(p[ib][k], p[ia][k]), dv);
            if (dot(n, n) < 1e-18) n = [0, 1, 0];
          }

          vertex(p[i][j], unit(n), material);
          if (i && j) {
            const d = base + i * nv + j;
            const a = d - nv - 1, b = d - 1, c = d - nv;
            indices.push(a, b, d, a, d, c);
          }
        }
      }
    }

    function quad(a, b, c, d, m) {
      const n = unit(cross(sub(b, a), sub(d, a)));
      const k = vertex(a, n, m);
      vertex(b, n, m);
      vertex(c, n, m);
      vertex(d, n, m);
      indices.push(k, k+1, k+2, k, k+2, k+3);
    }

    function ellipsoid(center, radius, material, n = 24, k = 12) {
      surface(n, k, (u, v) => {
        const a = TAU*u, b = PI*(v - 0.5);
        return add(center, [
          radius[0]*cos(a)*cos(b),
          radius[1]*sin(b),
          radius[2]*sin(a)*cos(b)
        ]);
      }, material, true);
    }

    function tube(points, radius, material, segments = 7) {
      let axis;
      const frames = points.map((p, i) => {
        const t = unit(sub(points[min(i+1, points.length-1)],
                           points[max(0, i-1)]));
        if (!axis) axis = abs(t[1]) < 0.9 ? [0,1,0] : [1,0,0];
        const b = unit(cross(t, axis));
        axis = unit(cross(b, t));
        return [axis, b];
      });
      surface(points.map((_, i) => i), segments, (i, v) => {
        const [a, b] = frames[i], angle = TAU*v;
        return add(points[i], add(
          mul(a, radius*cos(angle)), mul(b, radius*sin(angle))
        ));
      }, material, false, true);
    }

    function line(fn, radius, m, steps = 32, sides = 6) {
      tube(range(steps).map(fn), radius, m, sides);
    }

    function cylinder(a, b, radius, m, n = 16) {
      const t = unit(sub(b, a));
      const u = unit(cross(t, abs(t[1]) < 0.9 ? [0,1,0] : [1,0,0]));
      const v = cross(t, u);
      const ring = (p, f) => add(p, add(
        mul(u, radius*cos(TAU*f)), mul(v, radius*sin(TAU*f))
      ));
      surface(n, 1, (f, s) => ring(lerp(a,b,s), f), m, true);
      for (const p of [a,b]) {
        surface(n, 1, (f,s) => lerp(p, ring(p,f), s), m, true);
      }
    }

    // ボディの基準断面
    const L = 2.26, AXLE = 1.39, R = 0.35;
    const height = curve([
      [-2.26,0.845], [-2.02,0.904], [-1.55,0.943],
      [-1.12,0.947], [-0.45,0.928], [0.45,0.913],
      [1.16,0.884], [1.63,0.850], [2.02,0.784], [2.26,0.718]
    ]);
    const width = curve([
      [-2.26,0.893], [-2.02,0.94], [-1.43,0.966],
      [-0.70,0.927], [0.10,0.917], [0.76,0.933],
      [1.39,0.961], [1.93,0.937], [2.26,0.881]
    ]);

    function noseX(x, z) {
      return x - Math.sign(x) * (x > 0 ? 0.206 : 0.146)
        * smooth(1.80, L, abs(x)) * pow(abs(z)/0.95, 2.8);
    }

    function deckY(x, v) {
      v = abs(v);
      const bulge = 0.020
        + 0.064 * exp(-pow((x-1.36)/0.67, 2))
        + 0.040 * exp(-pow((x+1.41)/0.62, 2));
      return height(x) + bulge*sin(PI*pow(v, 3.15))
        - 0.071*pow(v, 18)
        - 0.009*v*v;
    }

    function deck(x, v, lift = 0) {
      const z = width(x)*v;
      return [noseX(x,z), deckY(x,v)+lift, z];
    }

    function lower(x) {
      const dx = abs(abs(x)-AXLE);
      if (dx >= 0.414) return 0.146;
      if (dx > 0.397) return mix(0.35, 0.146, (dx-0.397)/0.017);
      return R + sqrt(max(0, 0.397**2 - dx*dx));
    }

    function sideWidth(t) {
      return 1 + 0.014*(1-exp(-t*12)) - 0.052*t*t;
    }

    function side(x, t, s, offset = 0) {
      const z = s*(width(x)*sideWidth(t)+offset);
      return [noseX(x,z), mix(deckY(x,1),lower(x),t), z];
    }

    const xs = range(112, -L, L);
    for (const x of [-AXLE, AXLE]) {
      for (const a of range(56, 0, PI)) xs.push(x+0.397*cos(a));
      xs.push(x-0.414, x+0.414);
    }
    xs.sort((a,b) => a-b);
    const bodyX = xs.filter((x,i) => !i || x-xs[i-1] > 0.00001);

    surface(bodyX, range(64,-1,1), deck, paint);

    for (const s of [-1,1]) {
      surface(bodyX, 15, (x,t) => side(x,t,s), paint);

      // ホイールアーチの折り返しとインナーフェンダー
      for (const cx of [-AXLE,AXLE]) {
        const arch = [
          cx-0.414,
          ...range(56,PI,0).map(a => cx+0.397*cos(a)),
          cx+0.414
        ];

        surface(arch, 3, (x,t) => {
          const p = side(x,1,s);
          return [p[0], p[1]-0.009*t, mix(p[2],s*0.666,t)];
        }, black);

        surface(arch, 1, (x,t) =>
          [x, mix(0.135, lower(x),t), s*0.665], groove);

        tube(arch.map(x => side(x,1,s,0.001)), 0.010, trim, 7);
        line(t => {
          const a = mix(PI,0,t);
          const x = cx+0.397*cos(a);
          const p = side(x,0.93,s,0.001);
          return p;
        }, 0.005, paint, 48);
      }

      // サイドシル
      surface(range(44,-0.971,0.971), 5, (x,t) => {
        const z = width(x)*sideWidth(1);
        return [x, 0.204-0.085*t,
          s*(z+0.009+0.029*sin(PI*t)-0.012*t)];
      }, trim);

      line(t => {
        const x = mix(-0.97,0.97,t);
        return [x,0.197,s*(width(x)*sideWidth(1)+0.014)];
      }, 0.008, paint);

      // ドアの合わせ目
      const door = (x,t) => side(x,t,s,0.003);
      line(t => door(mix(-0.777,-0.881,t),mix(0.035,0.876,t)),
           0.0036, black);
      line(t => door(mix(0.774,0.864,t),mix(0.035,0.876,t)),
           0.0036, black);
      line(t => door(mix(-0.881,0.864,t),0.876+0.012*sin(PI*t)),
           0.0035, black);
      line(t => door(mix(-0.777,0.774,t),0.035),
           0.0032, black);

      // ボディ同色の埋め込み式ハンドル
      const hp = side(-0.594,0.153,s,0.006);
      ellipsoid(hp,[0.114,0.021,0.009],trim);
      ellipsoid(add(hp,[0,0.004,s*0.006]),
                [0.093,0.012,0.008],paint);

      // ボンネットのキャラクターライン
      line(t => {
        const x = mix(0.96,2.206,t);
        return deck(x,s*mix(0.690,0.467,t),0.002);
      },0.0032,trim,40);

      line(t => {
        const x = mix(1.03,2.12,t);
        return deck(x,s*mix(0.635,0.425,t),0.0015);
      },0.0055,paint,40);
    }

    // フロアと車体下面
    surface(range(44,-L,L), 8, (x,v) => {
      const z = mix(-1,1,v)*width(x)*0.692;
      return [noseX(x,z),0.145,z];
    },black);

    for (const s of [-1,1]) {
      for (const [a,b] of [[-L,-1.804],[-0.976,0.976],[1.804,L]]) {
        surface(range(12,a,b),1,(x,t) => {
          const p = side(x,1,s);
          return [p[0],p[1],mix(s*0.62,p[2],t)];
        },trim);
      }
    }

    // キャビン、湾曲したルーフ、前後のウインドシールド
    const roofHeight = curve([
      [-1.86,0.869],[-1.57,1.015],[-1.24,1.175],
      [-0.91,1.323],[-0.58,1.391],[-0.24,1.411],
      [0.035,1.403],[0.230,1.355],[0.50,1.222],
      [0.79,1.051],[1.095,0.835]
    ]);

    function roof(x,v,lift=0) {
      const a = abs(v);
      const w = 0.649+0.024*pow(abs(x)/1.86,1.5);
      return [
        x-0.142*x*a*a,
        roofHeight(x)-0.053*pow(a,3.1)+lift,
        w*v
      ];
    }

    function cabin(x,t,s,offset=0) {
      const p = roof(x,s);
      const bx = x-0.142*x;
      const bz = 0.810-0.030*pow(abs(x)/1.86,2);
      const by = deckY(bx,bz/width(bx))-0.006;
      return [
        bx,
        mix(p[1],by,t),
        s*(mix(abs(p[2]),bz,t)+0.012*sin(PI*t)+offset)
      ];
    }

    surface(range(90,-1.86,1.095),range(36,-1,1),roof,paint);
    for (const s of [-1,1]) {
      surface(range(90,-1.86,1.095),12,(x,t) => cabin(x,t,s),paint);
    }

    function windshield(front, inset, lift, material) {
      surface(32,36,(u,v) => {
        const z = mix(-1,1,v)*(0.967-inset);
        const a = z*z;
        const x0 = front ? 0.179+0.043*a : -1.715+0.094*a;
        const x1 = front ? 1.004-0.057*a : -0.799-0.030*a;
        return roof(mix(x0+inset,x1-inset,u),z,lift);
      },material);
    }

    for (const front of [false,true]) {
      windshield(front,0,0.004,black);
      windshield(front,0.019,0.008,glass);
    }

    for (const s of [-1,1]) {
      function windowPoint(u,v,inset,offset) {
        const a = -1.377+inset, b = 0.762-inset;
        const x = mix(a,b,u);
        const end = pow(abs(2*u-1),5);
        const top = 0.087+0.165*end+inset;
        const bottom = 0.943-0.138*end-inset;
        return cabin(x,mix(top,bottom,v),s,offset);
      }

      surface(60,12,(u,v) => windowPoint(u,v,0,0.005),black);
      surface(60,12,(u,v) => windowPoint(u,v,0.025,0.010),glass);

      for (const v of [0,1]) {
        line(u => windowPoint(u,v,0,0.009),
             v ? 0.006 : 0.0045,gunmetal,56);
      }

      // B ピラー
      surface(5,14,(u,v) => {
        const x = mix(-0.606,-0.514,u)-0.065*v;
        return cabin(x,mix(0.087,0.943,v),s,0.016);
      },black);

      // サイドミラー
      const anchor = cabin(0.618,0.855,s,0.008);
      const stem = [0.471,1.023,s*0.984];
      cylinder(anchor,stem,0.029,trim,12);
      ellipsoid([0.438,1.047,s*1.018],[0.144,0.071,0.090],black);
      ellipsoid([0.454,1.065,s*1.019],[0.138,0.059,0.092],paint);
      ellipsoid([0.321,1.049,s*1.021],[0.015,0.048,0.069],alloy);
      line(t => [
        mix(0.414,0.535,t),
        1.049+0.005*sin(PI*t),
        s*(1.106-0.023*pow(2*t-1,2))
      ],0.005,led,12);
    }

    // バンパーの曲面に沿って灯火類と開口部を作る。
    function face(d,v,t,offset=0) {
      const x = d*L;
      const z = width(x)*v*sideWidth(t);
      return [
        noseX(x,z)+d*offset,
        mix(deckY(x,v),0.146,t),
        z
      ];
    }

    for (const d of [-1,1]) {
      surface(range(64,-1,1),20,(v,t) => face(d,v,t),paint);
    }

    function panel(d,center,half,top,bottom,offset,m,shape=0.09) {
      surface(32,8,(u,v) => {
        const k = 2*u-1;
        const edge = pow(abs(k),8)*shape;
        const t = mix(top+edge,bottom-edge,v);
        return face(d,center+half*k,t,offset);
      },m);
    }

    // フロントグリル
    function grille(u,v,offset) {
      const k = 2*u-1;
      const e = 0.053*pow(abs(k),8);
      return face(1,k*mix(0.453,0.520,v),
                  mix(0.382+e,0.837-e,v),offset);
    }

    surface(48,14,(u,v) => grille(u,v,0.012),black);
    for (const v of [0,1]) {
      line(u => grille(u,v,0.018),0.009,gunmetal,40);
    }
    for (const u of [0,1]) {
      line(v => grille(u,v,0.018),0.009,gunmetal,12);
    }
    for (let i=1;i<8;i++) {
      const v = i/8;
      line(u => grille(u,v,0.024),0.0065,trim,28);
    }
    for (let i=1;i<16;i++) {
      line(v => grille(i/16,v,0.019),0.0035,gunmetal,8,5);
    }

    for (const s of [-1,1]) {
      // 掃き上がるヘッドライト
      function head(u,v,lift) {
        const k = 2*u-1;
        const a = 0.161-0.092*u;
        const b = 0.334-0.111*u;
        const e = 0.058*pow(abs(k),6);
        return face(1,s*mix(0.411,0.940,u),mix(a+e,b-e,v),lift);
      }

      surface(32,8,(u,v) => head(u,v,0.013),trim);
      surface(32,8,(u,v) => head(mix(0.035,0.972,u),
                                    mix(0.08,0.92,v),0.020),lamp);
      line(u => head(mix(0.038,0.960,u),0.161,0.030),
           0.0105,led,36,8);
      line(v => head(0.953,mix(0.16,0.72,v),0.030),
           0.009,led,8);
      line(u => head(mix(0.15,0.91,u),0.790,0.028),
           0.0045,led,24);

      for (const u of [0.273,0.517,0.734]) {
        const p = head(u,0.492,0.027);
        ellipsoid(p,[0.017,0.027,0.046],gunmetal,16,8);
        ellipsoid(add(p,[0.011,0,0]),[0.012,0.020,0.036],alloy,16,8);
        ellipsoid(add(p,[0.019,0,0]),[0.008,0.014,0.025],led,16,8);
      }

      panel(1,s*0.735,0.155,0.435,0.842,0.014,black,0.056);
      for (let i=0;i<4;i++) {
        const t = 0.515+i*0.078;
        line(u => face(1,s*mix(0.604,0.861,u),
                       t-0.024*u,0.024),0.009,gunmetal,15);
      }

      line(t => face(1,s*(0.578-0.023*t),
                     mix(0.441,0.804,t),0.026),0.008,trim,16);
    }

    // フロントリップ
    surface(range(52,-1,1),4,(v,t) => {
      const p = face(1,v,0.927,0.013);
      return [p[0]+0.032*t,p[1]-0.047*t,p[2]*(1+0.018*t)];
    },trim);

    // リアコンビネーションランプ
    panel(-1,0,0.945,0.105,0.292,0.013,black,0.055);
    panel(-1,0,0.925,0.131,0.259,0.020,redLens,0.045);
    line(t => {
      const v = mix(-0.899,0.899,t);
      return face(-1,v,0.164+0.028*(1-v*v),0.030);
    },0.009,tailLed,64,8);

    for (const s of [-1,1]) {
      line(t => face(-1,s*mix(0.414,0.897,t),
                     0.239-0.035*t,0.031),0.008,tailLed,26);
      line(t => face(-1,s*0.897,mix(0.157,0.235,t),0.031),
           0.008,tailLed,8);
      line(t => face(-1,s*mix(0.602,0.817,t),
                     0.294,0.022),0.006,led,16);
    }

    // トランクリッドの小さなスポイラー
    surface(range(48,-0.930,0.930),5,(v,t) => {
      const p = deck(-2.196,v);
      return [p[0]-0.076*t,p[1]+0.034*sin(PI*t*0.7),p[2]];
    },paint);

    panel(-1,0,0.889,0.650,0.990,0.015,trim,0.058);
    for (let i=-3;i<=3;i++) {
      const z = i*0.129;
      quad([-2.241,0.144,z-0.007],[-2.305,0.144,z-0.007],
           [-2.277,0.278,z-0.007],[-2.232,0.278,z-0.007],black);
      quad([-2.241,0.144,z+0.007],[-2.305,0.144,z+0.007],
           [-2.277,0.278,z+0.007],[-2.232,0.278,z+0.007],black);
    }

    for (const s of [-1,1]) {
      const p = face(-1,s*0.716,0.796,0.025);
      const q = add(p,[-0.063,0,0]);
      cylinder(p,q,0.066,chrome,32);
      cylinder(add(q,[-0.001,0,0]),add(q,[-0.007,0,0]),
               0.052,groove,32);
      line(t => face(-1,s*mix(0.642,0.841,t),0.591,0.018),
           0.010,redLens,16);
    }

    // タイヤ断面、ホイール、ブレーキを回転体と立体スポークで構成。
    function wheel(cx,s) {
      const center = [cx,R,0];
      const polar = (a,r,z) => [
        cx+r*cos(a),R+r*sin(a),s*z
      ];

      function lathe(profile,m,n=72) {
        surface(n,profile.map((_,i)=>i),(u,i) => {
          const [r,z] = profile[i];
          return polar(TAU*u,r,z);
        },m,true);
      }

      function band(r0,r1,z,m,n=64) {
        lathe([[r0,z],[r1,z]],m,n);
      }

      function disk(r,z0,z1,m,n=48) {
        lathe([[0.0001,z0],[r,z0],[r,z1],[0.0001,z1]],m,n);
      }

      lathe([
        [0.226,0.659],[0.267,0.652],[0.306,0.655],
        [0.329,0.669],[0.344,0.690],[0.350,0.713],
        [0.350,0.850],[0.346,0.870],[0.334,0.888],
        [0.314,0.900],[0.282,0.907],[0.250,0.906],
        [0.231,0.898],[0.224,0.889]
      ],rubber,88);

      // トレッドの周方向溝
      for (const z of [0.727,0.765,0.805,0.843]) {
        lathe([[0.3502,z-0.003],[0.3504,z+0.003]],groove,88);
      }

      // ショルダー部の斜め溝
      for (let i=0;i<52;i++) {
        const a = TAU*i/52;
        for (const [za,zb,ra,rb] of [
          [0.850,0.883,0.3503,0.338],
          [0.690,0.718,0.3445,0.3503]
        ]) {
          const p = polar(a,ra,za);
          const q = polar(a+0.026,rb,zb);
          const r = polar(a+0.038,rb,zb);
          const t = polar(a+0.012,ra,za);
          quad(p,q,r,t,groove);
        }
      }

      lathe([[0.294,0.904],[0.296,0.905],[0.298,0.904]],
            trim,80);
      lathe([[0.245,0.905],[0.248,0.907],[0.251,0.906]],
            groove,80);

      // リムと内側のバレル
      lathe([
        [0.204,0.669],[0.229,0.670],[0.238,0.688],
        [0.238,0.884],[0.232,0.903],[0.223,0.911],
        [0.211,0.911],[0.207,0.901],[0.207,0.685]
      ],gunmetal,88);
      lathe([
        [0.213,0.905],[0.217,0.915],[0.226,0.916],
        [0.234,0.911],[0.238,0.899]
      ],alloy,88);
      band(0.224,0.229,0.917,chrome,88);

      disk(0.204,0.703,0.716,black);
      disk(0.183,0.825,0.836,rotor,64);
      band(0.094,0.178,0.838,rotor,72);
      band(0.167,0.170,0.839,gunmetal,72);
      band(0.098,0.101,0.839,gunmetal,72);
      disk(0.088,0.831,0.859,gunmetal);

      // ベンチレーテッドディスクの穴
      for (let i=0;i<24;i++) {
        for (const r of [0.131,0.157]) {
          const a = TAU*i/24+(r>0.14 ? 0.061 : 0);
          const p = polar(a,r,0.840);
          const q = add(p,[0,0,s*0.001]);
          cylinder(p,q,0.0048,groove,7);
        }
      }

      ellipsoid(add(center,[0.143,0.035,s*0.854]),
                [0.042,0.092,0.021],caliper,20,10);

      // 面取りされた Y 字型スポーク
      function spoke(a0,a1,r0,r1,w0,w1,z0,z1) {
        function edge(a,r,w,z,dir) {
          return polar(a+dir*w/r,r,z);
        }
        const outer = [
          edge(a0,r0,w0,z0,-1),edge(a1,r1,w1,z1,-1),
          edge(a1,r1,w1,z1,1),edge(a0,r0,w0,z0,1)
        ];
        const inner = [
          edge(a0,r0,w0*0.67,z0+0.007,-1),
          edge(a1,r1,w1*0.64,z1+0.007,-1),
          edge(a1,r1,w1*0.64,z1+0.007,1),
          edge(a0,r0,w0*0.67,z0+0.007,1)
        ];
        const back = outer.map(p => add(p,[0,0,-s*0.024]));
        quad(...inner,alloy);
        for (let i=0;i<4;i++) {
          const j = (i+1)%4;
          quad(outer[i],outer[j],inner[j],inner[i],chrome);
          quad(back[i],back[j],outer[j],outer[i],gunmetal);
        }
      }

      for (let i=0;i<5;i++) {
        const a = TAU*i/5+0.220;
        spoke(a,a+0.055,0.040,0.126,0.023,0.019,0.918,0.905);
        for (const d of [-1,1]) {
          spoke(a+0.055+d*0.058,a+0.090+d*0.189,
                0.109,0.224,0.0125,0.012,0.906,0.909);
        }
      }

      disk(0.062,0.889,0.924,gunmetal,40);
      disk(0.042,0.922,0.929,alloy,40);
      disk(0.031,0.929,0.933,trim,32);
      for (let i=0;i<5;i++) {
        const a = TAU*i/5+0.220;
        cylinder(polar(a,0.050,0.922),polar(a,0.050,0.932),
                 0.0075,chrome,6);
      }
    }

    for (const x of [-AXLE,AXLE]) {
      for (const s of [-1,1]) wheel(x,s);
    }

    // GPU バッファ。頂点は position, normal, material の計 40 バイト。
    function upload(array, usage) {
      const buffer = device.createBuffer({
        size: array.byteLength, usage, mappedAtCreation: true
      });
      new array.constructor(buffer.getMappedRange()).set(array);
      buffer.unmap();
      return buffer;
    }

    const vertexData = new Float32Array(vertices);
    const vertexBuffer = upload(vertexData,GPUBufferUsage.VERTEX);
    const indexBuffer = upload(new Uint32Array(indices),GPUBufferUsage.INDEX);
    const indexCount = indices.length;
    vertices.length = 0;
    indices.length = 0;

    // 5 個の vec4<f32> = 80 バイト。
    const uniformBuffer = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const shader = device.createShaderModule({
      code: /* wgsl */ `
struct Camera {
  eye: vec4<f32>,
  rightAxis: vec4<f32>,
  upAxis: vec4<f32>,
  forwardAxis: vec4<f32>,
  screen: vec4<f32>,
}

@group(0) @binding(0) var<uniform> cam: Camera;

struct VertexInput {
  @location(0) pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) material: vec4<f32>,
}

struct VertexOutput {
  @builtin(position) clip: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) material: vec4<f32>,
}

@vertex
fn carVertex(v: VertexInput) -> VertexOutput {
  var o: VertexOutput;
  let delta = v.pos - cam.eye.xyz;
  let depth = dot(delta, cam.forwardAxis.xyz);
  let x = dot(delta, cam.rightAxis.xyz) * cam.rightAxis.w;
  let y = dot(delta, cam.upAxis.xyz) * cam.upAxis.w;
  o.clip = vec4<f32>(
    x + cam.screen.x * depth,
    y + cam.screen.y * depth,
    depth - 0.055,
    depth
  );
  o.world = v.pos;
  o.normal = v.normal;
  o.material = v.material;
  return o;
}

fn softBox(
  d: vec3<f32>,
  axis: vec3<f32>,
  tangent: vec3<f32>,
  extent: vec2<f32>,
  softness: f32
) -> f32 {
  let a = normalize(axis);
  let b = normalize(cross(a, tangent));
  let c = cross(b, a);
  let z = dot(d, a);
  let q = abs(vec2<f32>(dot(d,c), dot(d,b))) / max(z, 0.001);
  let edge = max(q.x - extent.x, q.y - extent.y);
  return (1.0 - smoothstep(-softness, softness, edge))
       * smoothstep(0.0, 0.1, z);
}

// 解析的なスタジオ環境。テクスチャやキューブマップは不要。
fn environment(d: vec3<f32>, rough: f32) -> vec3<f32> {
  let sky = smoothstep(-0.12, 0.78, d.y);
  var col = mix(
    vec3<f32>(0.115,0.133,0.161),
    vec3<f32>(0.53,0.61,0.72),
    sky
  );

  let floorLight = 1.0 - smoothstep(-0.85,-0.08,d.y);
  col = mix(col,vec3<f32>(0.57,0.59,0.61),floorLight);

  let horizon = 1.0 - smoothstep(0.018,0.145,abs(d.y+0.025));
  col *= 1.0 - 0.68*horizon;

  let blur = 0.025 + rough*0.18;

  let key = softBox(d,
    vec3<f32>(0.24,0.92,0.56),
    vec3<f32>(1.0,0.0,0.0),
    vec2<f32>(1.75,0.155),blur);

  let rim = softBox(d,
    vec3<f32>(-0.43,0.62,-0.76),
    vec3<f32>(1.0,0.0,0.0),
    vec2<f32>(1.35,0.105),blur);

  let fill = softBox(d,
    vec3<f32>(0.92,0.36,-0.16),
    vec3<f32>(0.0,0.0,1.0),
    vec2<f32>(0.80,0.26),blur);

  let strip = softBox(d,
    vec3<f32>(-0.21,0.19,0.98),
    vec3<f32>(1.0,0.0,0.0),
    vec2<f32>(1.90,0.042),blur*0.65);

  let rear = softBox(d,
    vec3<f32>(-0.98,0.25,0.15),
    vec3<f32>(0.0,1.0,0.0),
    vec2<f32>(0.56,0.15),blur);

  col += vec3<f32>(1.15,1.17,1.18)*key;
  col += vec3<f32>(0.93,1.01,1.16)*rim;
  col += vec3<f32>(0.73,0.75,0.78)*fill;
  col += vec3<f32>(0.96,0.98,1.0)*strip;
  col += vec3<f32>(0.62,0.65,0.71)*rear;
  return col;
}

@fragment
fn carFragment(v: VertexOutput) -> @location(0) vec4<f32> {
  let viewDir = normalize(cam.eye.xyz-v.world);
  var n = normalize(v.normal);
  if (dot(n,viewDir) < 0.0) {
    n = -n;
  }

  let base = v.material.rgb;
  let gloss = v.material.a;

  if (gloss < 0.0) {
    return vec4<f32>(base,1.0);
  }

  let ndv = clamp(dot(n,viewDir),0.0,1.0);
  let fresnel = pow(1.0-ndv,5.0);
  let reflected = reflect(-viewDir,n);
  let env = environment(reflected,1.0-gloss);

  let l1 = normalize(vec3<f32>(0.46,0.88,0.42));
  let l2 = normalize(vec3<f32>(-0.64,0.51,-0.58));
  let key = max(dot(n,l1),0.0);
  let fill = max(dot(n,l2),0.0);
  let sky = 0.5+0.5*n.y;

  let low = smoothstep(0.0,0.48,v.world.y);
  let occlusion = 0.66+0.34*low;

  let illumination = 0.36+0.31*sky+0.43*key+0.22*fill;
  var col = base*illumination*occlusion;

  let isPaint = base.r > 0.65 && base.g < 0.12;
  let isGlass = gloss > 0.54 && base.r < 0.05;
  let isMetal = gloss > 0.60 && base.r > 0.15;

  if (isPaint) {
    let flakes = pow(max(dot(n,normalize(l1+viewDir)),0.0),18.0);
    col += base*(0.17*flakes+0.09*sky);
    col += env*(0.142+0.38*fresnel)*occlusion;
    col += vec3<f32>(0.072,0.013,0.008)*key;
  } else if (isGlass) {
    col = base*(0.65+0.36*sky)
        + env*(0.285+0.48*fresnel);
    col *= vec3<f32>(0.88,0.97,1.0);
  } else if (isMetal) {
    col = base*(0.28+0.30*illumination)
        + env*(0.38+0.29*gloss+0.13*fresnel);
  } else {
    col += env*(gloss*0.38+0.19*fresnel*gloss)*occlusion;
  }

  let halfDir = normalize(l1+viewDir);
  let spec = pow(max(dot(n,halfDir),0.0),125.0);
  col += vec3<f32>(spec*gloss*0.27);

  // ハイライトの圧縮
  let excess = max(col-vec3<f32>(0.84),vec3<f32>(0.0));
  col = min(col,vec3<f32>(0.84))
      + 0.16*(1.0-exp(-excess/0.16));

  return vec4<f32>(col,1.0);
}

struct FloorOutput {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
}

@vertex
fn floorVertex(@builtin(vertex_index) i: u32) -> FloorOutput {
  var p = array<vec2<f32>,3>(
    vec2<f32>(-1.0,-1.0),
    vec2<f32>(3.0,-1.0),
    vec2<f32>(-1.0,3.0)
  );
  var o: FloorOutput;
  o.clip = vec4<f32>(p[i],0.99999,1.0);
  o.ndc = p[i];
  return o;
}

fn ellipse(p: vec2<f32>, radius: vec2<f32>) -> f32 {
  let q = p/radius;
  return exp(-dot(q,q));
}

@fragment
fn floorFragment(v: FloorOutput) -> @location(0) vec4<f32> {
  let uv = v.ndc-cam.screen.xy;
  let ray = cam.forwardAxis.xyz
          + cam.rightAxis.xyz*(uv.x/cam.rightAxis.w)
          + cam.upAxis.xyz*(uv.y/cam.upAxis.w);

  let top = vec3<f32>(0.765,0.798,0.835);
  let bottom = vec3<f32>(0.925,0.930,0.935);
  var col = mix(bottom,top,smoothstep(-1.2,1.3,v.ndc.y));
  col += vec3<f32>(0.041)*exp(-0.67*dot(v.ndc,v.ndc));

  if (ray.y < -0.0001) {
    let distanceToFloor = -cam.eye.y/ray.y;
    let p = (cam.eye.xyz+ray*distanceToFloor).xz;

    // 多重の楕円とスーパー楕円で、柔らかな接地影を合成。
    let q = abs(p-vec2<f32>(-0.07,-0.08))
          / vec2<f32>(2.02,0.836);
    let bodyShadow = exp(-1.08*(
      q.x*q.x*q.x*q.x+q.y*q.y*q.y*q.y
    ));
    let ambient = ellipse(p,vec2<f32>(2.42,1.21));
    let castShadow = ellipse(
      p-vec2<f32>(-0.32,-0.26),vec2<f32>(2.13,0.99)
    );

    var contact = 0.0;
    var tireSoft = 0.0;
    for (var i=0u;i<4u;i=i+1u) {
      let x = select(-1.39,1.39,(i&1u)!=0u);
      let z = select(-0.782,0.782,(i&2u)!=0u);
      let delta = p-vec2<f32>(x,z);
      contact += ellipse(delta,vec2<f32>(0.180,0.157));
      tireSoft += ellipse(delta,vec2<f32>(0.37,0.268));
    }

    let shadow = 0.20*ambient+0.285*bodyShadow
               + 0.115*castShadow+0.53*contact+0.115*tireSoft;

    let ground = col*vec3<f32>(0.982,0.985,0.993)
               * (1.0-clamp(shadow,0.0,0.91));

    let fade = 1.0-smoothstep(12.0,46.0,distanceToFloor);
    col = mix(col,ground,fade);
  }

  let vignette = 1.0-0.042*dot(v.ndc,v.ndc);
  return vec4<f32>(col*vignette,1.0);
}
`
    });

    const compilation = await shader.getCompilationInfo();
    const shaderErrors = compilation.messages.filter(m => m.type === "error");
    if (shaderErrors.length) {
      throw new Error(shaderErrors.map(m =>
        `WGSL ${m.lineNum}:${m.linePos} ${m.message}`
      ).join("\n"));
    }

    const bindLayout = device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
        buffer: { type: "uniform", minBindingSize: 80 }
      }]
    });

    const pipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [bindLayout]
    });

    const bindGroup = device.createBindGroup({
      layout: bindLayout,
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
    });

    const samples = 4;
    const depthFormat = "depth24plus";

    function makePipeline(floor) {
      return device.createRenderPipelineAsync({
        layout: pipelineLayout,
        vertex: {
          module: shader,
          entryPoint: floor ? "floorVertex" : "carVertex",
          buffers: floor ? [] : [{
            arrayStride: 40,
            attributes: [
              { shaderLocation: 0, offset: 0,  format: "float32x3" },
              { shaderLocation: 1, offset: 12, format: "float32x3" },
              { shaderLocation: 2, offset: 24, format: "float32x4" }
            ]
          }]
        },
        fragment: {
          module: shader,
          entryPoint: floor ? "floorFragment" : "carFragment",
          targets: [{ format }]
        },
        primitive: {
          topology: "triangle-list",
          cullMode: "none"
        },
        depthStencil: {
          format: depthFormat,
          depthWriteEnabled: !floor,
          depthCompare: floor ? "always" : "less"
        },
        multisample: { count: samples }
      });
    }

    const [floorPipeline,carPipeline] = await Promise.all([
      makePipeline(true),makePipeline(false)
    ]);

    let colorTexture, depthTexture;
    let widthPx = 0, heightPx = 0;
    let yaw = 0.895, pitch = 0.284, zoom = 1;
    let framePending = false;

    const target = [0,0.69,0];
    const distance = 7.8;
    const uniforms = new Float32Array(20);

    // 初期構図を全頂点の投影範囲から決定する。
    function cameraAxes() {
      const orbit = [
        cos(pitch)*cos(yaw),sin(pitch),cos(pitch)*sin(yaw)
      ];
      const eye = add(target,mul(orbit,distance));
      const forward = mul(orbit,-1);
      const right = unit(cross(forward,[0,1,0]));
      const up = unit(cross(right,forward));
      return { eye,forward,right,up };
    }

    function projectedBounds(axes) {
      const { eye,forward,right,up } = axes;
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;

      for (let i=0;i<vertexData.length;i+=10) {
        const dx = vertexData[i]-eye[0];
        const dy = vertexData[i+1]-eye[1];
        const dz = vertexData[i+2]-eye[2];
        const depth = dx*forward[0]+dy*forward[1]+dz*forward[2];
        const x = (dx*right[0]+dy*right[1]+dz*right[2])/depth;
        const y = (dx*up[0]+dy*up[1]+dz*up[2])/depth;
        x0=min(x0,x); x1=max(x1,x);
        y0=min(y0,y); y1=max(y1,y);
      }
      return { x0,x1,y0,y1 };
    }

    const initialBounds = projectedBounds(cameraAxes());

    function resize() {
      const w = max(1,canvas.clientWidth);
      const h = max(1,canvas.clientHeight);
      const ratio = min(
        window.devicePixelRatio || 1,
        2,
        sqrt(2600000/(w*h)),
        device.limits.maxTextureDimension2D/max(w,h)
      );
      const nextW = max(1,Math.round(w*ratio));
      const nextH = max(1,Math.round(h*ratio));
      if (widthPx === nextW && heightPx === nextH) return;

      widthPx = canvas.width = nextW;
      heightPx = canvas.height = nextH;
      colorTexture?.destroy();
      depthTexture?.destroy();

      const size = [widthPx,heightPx];
      colorTexture = device.createTexture({
        size,format,sampleCount:samples,
        usage:GPUTextureUsage.RENDER_ATTACHMENT
      });
      depthTexture = device.createTexture({
        size,format:depthFormat,sampleCount:samples,
        usage:GPUTextureUsage.RENDER_ATTACHMENT
      });
    }

    function render() {
      framePending = false;
      resize();

      const axes = cameraAxes();
      const { eye,forward,right,up } = axes;
      const aspect = widthPx/heightPx;
      const b = initialBounds;

      const horizontalFit = 1.806/(b.x1-b.x0);
      const verticalFit = 1.76/(b.y1-b.y0);
      const focal = min(horizontalFit*aspect,verticalFit)*zoom;
      const fx = focal/aspect, fy = focal;

      // 回転時は視点の中心を保ち、初期構図の偏りだけを補正。
      const centerX = -(b.x0+b.x1)*0.5*fx;
      const centerY = -(b.y0+b.y1)*0.5*fy+0.012;

      uniforms.set([...eye,1],0);
      uniforms.set([...right,fx],4);
      uniforms.set([...up,fy],8);
      uniforms.set([...forward,0],12);
      uniforms.set([centerX,centerY,1/widthPx,1/heightPx],16);
      device.queue.writeBuffer(uniformBuffer,0,uniforms);

      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: colorTexture.createView(),
          resolveTarget: context.getCurrentTexture().createView(),
          clearValue: { r:0.81,g:0.83,b:0.86,a:1 },
          loadOp:"clear",
          storeOp:"discard"
        }],
        depthStencilAttachment: {
          view:depthTexture.createView(),
          depthClearValue:1,
          depthLoadOp:"clear",
          depthStoreOp:"discard"
        }
      });

      pass.setBindGroup(0,bindGroup);
      pass.setPipeline(floorPipeline);
      pass.draw(3);

      pass.setPipeline(carPipeline);
      pass.setVertexBuffer(0,vertexBuffer);
      pass.setIndexBuffer(indexBuffer,"uint32");
      pass.drawIndexed(indexCount);

      pass.end();
      device.queue.submit([encoder.finish()]);
    }

    // 静止中は描画しない。入力イベントはフレーム単位でまとめる。
    function invalidate() {
      if (!framePending) {
        framePending = true;
        requestAnimationFrame(render);
      }
    }

    const pointers = new Map();

    function pinchDistance() {
      const [a,b] = [...pointers.values()];
      return Math.hypot(a.x-b.x,a.y-b.y);
    }

    canvas.addEventListener("pointerdown",e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove",e => {
      const previous = pointers.get(e.pointerId);
      if (!previous) return;

      const before = pointers.size === 2 ? pinchDistance() : 0;
      const dx = e.clientX-previous.x;
      const dy = e.clientY-previous.y;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});

      if (pointers.size === 1) {
        const speed = 4.1/max(260,min(canvas.clientWidth,canvas.clientHeight));
        yaw = (yaw+dx*speed)%TAU;
        pitch = clamp(pitch+dy*speed,0.036,1.245);
      } else if (pointers.size === 2 && before > 2) {
        zoom = clamp(zoom*pinchDistance()/before,0.55,3.2);
      }

      invalidate();
    });

    function release(e) {
      pointers.delete(e.pointerId);
      if (!pointers.size) canvas.style.cursor = "grab";
    }

    canvas.addEventListener("pointerup",release);
    canvas.addEventListener("pointercancel",release);
    canvas.addEventListener("lostpointercapture",release);

    canvas.addEventListener("wheel",e => {
      e.preventDefault();
      const delta = e.deltaY*(e.deltaMode === 1 ? 16 :
                    e.deltaMode === 2 ? canvas.clientHeight : 1);
      zoom = clamp(zoom*exp(-delta*0.0012),0.55,3.2);
      invalidate();
    },{passive:false});

    canvas.addEventListener("dblclick",() => {
      yaw=0.895;
      pitch=0.284;
      zoom=1;
      invalidate();
    });

    new ResizeObserver(invalidate).observe(canvas);
    window.addEventListener("resize",invalidate);
    invalidate();

  } catch (e) {
    console.error(e);
    error("WebGPU の初期化または描画に失敗しました。\n"+
          (e instanceof Error ? e.message : String(e)));
  }
})();
