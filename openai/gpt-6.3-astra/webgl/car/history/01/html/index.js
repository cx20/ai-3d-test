(() => {
  "use strict";

  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", {
    antialias: true, alpha: false, powerPreference: "high-performance"
  });
  if (!gl) throw new Error("WebGL 2 is required.");

  Object.assign(document.documentElement.style, {
    width: "100%", height: "100%", overflow: "hidden"
  });
  Object.assign(document.body.style, {
    margin: "0", width: "100%", height: "100%", overflow: "hidden"
  });
  Object.assign(canvas.style, {
    display: "block", width: "100%", height: "100%",
    touchAction: "none", cursor: "grab"
  });

  // ------------------------------------------------------------
  // Shaders
  // ------------------------------------------------------------

  const vertexSource = `#version 300 es
  precision highp float;

  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec4 material;

  uniform vec3 eye, cameraRight, cameraUp, cameraBack;
  uniform vec2 projection, offset;

  out vec3 P, N;
  out vec4 M;

  void main() {
    P = position;
    N = normal;
    M = material;
    vec3 d = position - eye;
    float z = -dot(d, cameraBack);
    gl_Position = vec4(
      vec2(dot(d,cameraRight),dot(d,cameraUp))*projection + offset*z,
      1.0006*z-0.080024, z
    );
  }`;

  const fragmentSource = `#version 300 es
  precision highp float;

  in vec3 P, N;
  in vec4 M;
  uniform vec3 eye;
  out vec4 fragColor;

  const vec3 key = vec3(0.43644,0.87287,0.21822);
  const vec3 fill = vec3(-0.57208,0.66742,-0.47673);

  float sq(float x) { return x*x; }

  float panel(vec3 r, vec3 axis, float width, float height) {
    vec3 h = normalize(cross(vec3(0.,1.,0.),axis));
    vec3 v = cross(axis,h);
    float d = dot(r,axis);
    vec2 uv = vec2(dot(r,h),dot(r,v))/max(d,0.001);
    vec2 a = abs(uv)/vec2(width,height);
    return smoothstep(0.0,0.15,d) *
           (1.0-smoothstep(0.83,1.04,max(a.x,a.y)));
  }

  vec3 studio(vec3 r) {
    float y = r.y;
    vec3 c = mix(vec3(.13,.15,.18),vec3(.58,.68,.79),
                 smoothstep(-.08,.65,y));
    c = mix(c,vec3(.76,.80,.84),smoothstep(.55,1.,y));
    c = mix(c,vec3(.32,.34,.35),1.-smoothstep(-.6,-.08,y));

    c += vec3(2.2,2.32,2.45) *
         panel(r,normalize(vec3(.15,.85,.65)),1.65,.16);
    c += vec3(1.8,1.86,1.96) *
         panel(r,normalize(vec3(-.4,.65,-.7)),1.9,.12);
    c += vec3(1.55,1.66,1.8) *
         panel(r,normalize(vec3(.9,.28,-.35)),.24,1.15);
    c += vec3(.85,.88,.95) *
         panel(r,normalize(vec3(-.95,.2,.3)),.16,.84);

    float band = smoothstep(.015,.065,y)*(1.-smoothstep(.08,.14,y));
    c += band*vec3(.30,.33,.37);
    return c;
  }

  float boxShadow(vec2 p, vec2 b, float radius, float blur) {
    vec2 q = abs(p)-b+radius;
    float d = length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
    return 1.-smoothstep(-blur,blur,d);
  }

  vec3 floorColor() {
    vec2 p = P.xz;
    float d = length(p);
    vec3 c = mix(vec3(.57,.60,.63),vec3(.79,.81,.83),
                 smoothstep(1.,13.,d));

    float shadow = .18*boxShadow(p+vec2(.18,.10),
                                vec2(2.33,1.02),.58,.94);
    shadow += .32*boxShadow(p,vec2(2.10,.82),.38,.55);
    shadow += .19*boxShadow(p,vec2(1.94,.73),.3,.27);

    vec2 q = abs(p)-vec2(1.45,.81);
    shadow += .34*exp(-sq(q.x/.47)-sq(q.y/.24));
    shadow += .49*exp(-sq(q.x/.245)-sq(q.y/.135));
    shadow += .32*exp(-sq(q.x/.145)-sq(q.y/.105));

    c *= 1.-clamp(shadow,0.,.94);
    return c;
  }

  void main() {
    float type = M.a;
    vec3 color;

    if (type > 8.5) {
      color = floorColor();
    } else {
      vec3 v = normalize(eye-P);
      vec3 n = normalize(N);
      if (dot(n,v)<0.) n = -n;
      vec3 r = reflect(-v,n);
      float nv = max(dot(n,v),0.);
      float fresnel = pow(1.-nv,5.);
      float diffuse = max(dot(n,key),0.);
      float secondary = max(dot(n,fill),0.);
      float sky = .5+.5*n.y;
      float light = .25+.34*sky+.59*diffuse+.22*secondary;
      float spec = max(dot(n,normalize(key+v)),0.);
      float spec2 = max(dot(n,normalize(fill+v)),0.);
      vec3 env = studio(r);
      vec3 base = M.rgb;

      if (type < .5) {
        // Metallic paint and clear coat.
        color = base*(light*.77+.18);
        color += base*env*(.24+.35*sky);
        color += env*(.055+.42*fresnel);
        color += vec3(.82,.91,1.)*
                 (pow(spec,170.)*.62+pow(spec2,95.)*.28);
      } else if (type < 1.5) {
        // Smoked glass.
        color = base*(.55+.45*sky);
        color += env*(.17+.58*fresnel);
        color += vec3(.07,.10,.13)*pow(1.-nv,2.);
      } else if (type < 2.5) {
        // Polished metal.
        color = base*(.16+.26*light)+env*base*(.77+.42*fresnel);
        color += vec3(.62)*pow(spec,100.);
      } else if (type < 3.5) {
        // Rubber and matte plastics.
        color = base*light+vec3(.013)*pow(spec,18.);
        color += vec3(.018,.020,.023)*fresnel;
      } else if (type < 4.5) {
        // Satin metal.
        color = base*(.46+.52*light)+env*base*.20;
        color += vec3(.14)*pow(spec,42.);
      } else if (type < 5.5) {
        // Lamp lenses.
        color = base*(.62+.50*light)+env*(.10+.25*fresnel);
        color += vec3(.23)*pow(spec,120.);
      } else {
        // LED elements.
        color = base*(1.1+.30*nv)+env*.025;
      }

      float occlusion = mix(.61,1.,smoothstep(.015,.48,P.y));
      color *= occlusion;
    }

    color = color/(1.+.20*color);
    color = pow(max(color,vec3(0.)),vec3(1./2.2));
    fragColor = vec4(color,1.);
  }`;

  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const uniforms = {};
  for (const name of [
    "eye", "cameraRight", "cameraUp", "cameraBack", "projection", "offset"
  ]) uniforms[name] = gl.getUniformLocation(program, name);

  // ------------------------------------------------------------
  // Vector math and procedural mesh construction
  // ------------------------------------------------------------

  const PI = Math.PI, TAU = 2 * PI;
  const { sin, cos, sqrt, abs, min, max, exp, pow } = Math;
  const clamp = (x, a, b) => max(a, min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
  const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const mul = (a, s) => [a[0]*s, a[1]*s, a[2]*s];
  const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a, b) => [
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
  ];
  const unit = a => mul(a, 1 / (sqrt(dot(a, a)) || 1));
  const lerp = (a, b, t) => add(a, mul(sub(b, a), t));

  const paint  = [.008, .195, .285, 0];
  const glass  = [.008, .022, .036, 1];
  const chrome = [.72, .76, .81, 2];
  const alloy  = [.47, .52, .59, 2];
  const darkMetal = [.095, .115, .135, 4];
  const black  = [.009, .012, .016, 3];
  const rubber = [.015, .018, .022, 3];
  const tread  = [.023, .026, .030, 3];
  const seam   = [.003, .008, .011, 3];
  const brake  = [.205, .22, .235, 4];
  const caliper = [.59, .034, .012, 0];
  const lens   = [.042, .065, .085, 5];
  const red    = [.48, .004, .007, 5];
  const redLED = [1.15, .008, .009, 6];
  const white  = [1.25, 1.45, 1.63, 6];
  const amber  = [1.15, .30, .014, 6];

  const vertices = [], indices = [];
  const bounds = [];

  function vertex(p, n, m) {
    const i = vertices.length / 10;
    vertices.push(...p, ...n, ...m);
    return i;
  }

  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }

  // A parametric surface with smooth finite-difference normals.
  function surface(nu, nv, fn, mat, wrapU = false, wrapV = false) {
    const start = vertices.length / 10;
    const stride = nu + 1;
    const points = [];

    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++)
        points.push(fn(i / nu, j / nv));

    const at = (i, j) => points[j * stride + i];

    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const l = i ? i - 1 : wrapU ? nu - 1 : 0;
        const r = i < nu ? i + 1 : wrapU ? 1 : nu;
        const b = j ? j - 1 : wrapV ? nv - 1 : 0;
        const t = j < nv ? j + 1 : wrapV ? 1 : nv;

        const du = sub(at(r, j), at(l, j));
        const dv = sub(at(i, t), at(i, b));
        let n = cross(du, dv);
        if (dot(n, n) < 1e-18) {
          const k = j === 0 ? 1 : nv - 1;
          n = cross(sub(at(r, k), at(l, k)), dv);
        }
        const p = at(i, j);
        vertex(p, unit(n), mat);

        if (i < nu && j < nv) {
          const a = start + j * stride + i;
          quad(a, a + 1, a + stride + 1, a + stride);
        }
      }
    }
  }

  function path(n, fn) {
    return Array.from({length: n + 1}, (_, i) => fn(i / n));
  }

  function tube(points, radius, mat, sides = 7) {
    const count = points.length;
    const frames = [];
    let ref = [0, 1, 0];

    for (let i = 0; i < count; i++) {
      const dir = unit(sub(
        points[min(count - 1, i + 1)], points[max(0, i - 1)]
      ));
      if (abs(dot(dir, ref)) > .98)
        ref = abs(dir[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
      const a = unit(cross(dir, ref));
      const b = unit(cross(a, dir));
      frames.push([a, b]);
      ref = b;
    }

    surface(sides, count - 1, (u, v) => {
      const i = Math.round(v * (count - 1));
      const [a, b] = frames[i];
      const theta = TAU * u;
      return add(points[i], add(
        mul(a, radius * cos(theta)), mul(b, radius * sin(theta))
      ));
    }, mat, true);
  }

  function ellipsoid(center, scale, mat, nu = 24, nv = 12) {
    surface(nu, nv, (u, v) => {
      const a = TAU * u, b = PI * (v - .5);
      return [
        center[0] + scale[0] * cos(a) * cos(b),
        center[1] + scale[1] * sin(b),
        center[2] + scale[2] * sin(a) * cos(b)
      ];
    }, mat, true);
  }

  function polygon(points, mat) {
    const n = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    const ids = points.map(p => vertex(p, n, mat));
    for (let i = 1; i < ids.length - 1; i++)
      indices.push(ids[0], ids[i], ids[i + 1]);
  }

  function prism(front, back, mat, edge = mat) {
    polygon(front, mat);
    polygon(back.slice().reverse(), edge);
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length;
      polygon([front[i], front[j], back[j], back[i]], edge);
    }
  }

  function profile(keys, x) {
    if (x <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (x > b[0]) continue;
      const p = keys[max(0, i - 1)];
      const q = keys[min(keys.length - 1, i + 2)];
      const h = b[0] - a[0], t = (x - a[0]) / h;
      const m0 = (b[1] - p[1]) / (b[0] - p[0]) * h;
      const m1 = (q[1] - a[1]) / (q[0] - a[0]) * h;
      return mix(a[1], b[1], t*t*(3-2*t))
        + t*(1-t)*((1-t)*m0-t*m1);
    }
    return keys[keys.length - 1][1];
  }

  // ------------------------------------------------------------
  // Body shell: X is longitudinal, Y is up, Z is lateral.
  // ------------------------------------------------------------

  const front = 2.30, rear = -2.25;
  const axle = 1.45, wheelY = .36, wheelZ = .81;
  const archR = .403, sill = .155;
  const ends = [-1, 1];

  const heights = [
    [-2.25,.820], [-2.08,.895], [-1.67,.955],
    [-1.15,.968], [-.30,.970], [.65,.959],
    [1.12,.952], [1.55,.925], [1.95,.879], [2.30,.784]
  ];
  const widths = [
    [-2.25,.865], [-2.02,.930], [-1.48,.962],
    [-.85,.936], [0,.922], [.82,.934],
    [1.46,.960], [1.94,.930], [2.30,.863]
  ];

  const height = x => profile(heights, x);
  const width = x => profile(widths, x);

  function bendX(x, u) {
    const f = max(0, (x - 1.88) / (front - 1.88));
    const r = max(0, (-x - 1.88) / (-rear - 1.88));
    return x - .165 * f*f * pow(abs(u), 5)
             + .145 * r*r * pow(abs(u), 5);
  }

  function deckY(x, u) {
    const a = abs(u);
    const bulge = exp(-pow((abs(x)-axle)/.48, 2));
    return height(x) - .026*a*a - .064*pow(a, 8)
      + .031*bulge*exp(-pow((a-.76)/.20, 2));
  }

  function deck(x, u, lift = 0) {
    return [bendX(x, u), deckY(x, u) + lift, width(x)*u];
  }

  function sideWidth(x, y) {
    const top = deckY(x, 1);
    const t = clamp((y - sill) / (top - sill), 0, 1);
    return width(x) - .058*pow(1-t, 3)
      + .012*sin(PI*t) - .015*exp(-pow((t-.32)/.17, 2));
  }

  function side(x, y, s, out = 0) {
    return [bendX(x, 1), y, s*(sideWidth(x, y) + out)];
  }

  function lower(x) {
    const d = abs(abs(x)-axle);
    return d < archR
      ? wheelY + sqrt(max(0, archR*archR-d*d))
      : sill;
  }

  // Explicit vertical ends keep the wheel openings circular.
  const bodyX = [];
  function span(a, b, n, y = sill) {
    for (let i = 0; i <= n; i++)
      bodyX.push([mix(a,b,i/n), y]);
  }
  function arch(x) {
    for (let i = 0; i <= 56; i++) {
      const a = PI*(1-i/56);
      bodyX.push([x + archR*cos(a), wheelY + archR*sin(a)]);
    }
  }

  span(rear, -axle-archR, 18);
  arch(-axle);
  span(-axle+archR, axle-archR, 52);
  arch(axle);
  span(axle+archR, front, 18);

  surface(132, 48, (u,v) => deck(mix(rear,front,u), 2*v-1), paint);

  for (const s of ends) {
    surface(bodyX.length-1, 22, (u,v) => {
      const [x, bottom] = bodyX[Math.round(u*(bodyX.length-1))];
      return side(x, mix(bottom, deckY(x,1), v), s);
    }, paint);

    for (const cx of [-axle, axle]) {
      const arc = path(56, t => {
        const a = PI*(1-t);
        return [cx+archR*cos(a), wheelY+archR*sin(a)];
      });
      arc.unshift([cx-archR,sill]);
      arc.push([cx+archR,sill]);

      surface(arc.length-1, 3, (u,v) => {
        const [x,y] = arc[Math.round(u*(arc.length-1))];
        const p = side(x,y,s);
        p[2] = s*mix(abs(p[2]),.625,v);
        return p;
      }, black);

      const inner = arc.map(([x,y]) => [x,y,s*.625]);
      const center = [cx,wheelY,s*.625];
      for (let i = 0; i < inner.length-1; i++)
        polygon([center,inner[i],inner[i+1]],black);

      tube(arc.map(([x,y]) => side(x,y,s,.002)), .012, paint, 8);
      tube(arc.map(([x,y]) => {
        const p = side(x,y,s,-.011);
        return [p[0],p[1]-.007,p[2]];
      }), .008, black);
    }

    // Rocker panels.
    surface(48, 6, (u,v) => {
      const x = mix(-1.035,1.035,u);
      const y = mix(.132,.228,v);
      return side(x,y,s,.013+.016*sin(PI*v));
    }, paint);

    tube(path(34,t => side(mix(-1.035,1.035,t),.145,s,.024)),
         .017, darkMetal);

    // Shoulder crease and door cut lines.
    tube(path(90,t => {
      const x = mix(-1.94,1.99,t);
      return side(x, deckY(x,1)-.062, s, .002);
    }), .0045, paint);

    function doorLine(x0, x1) {
      const pts = path(23,t => {
        const x = mix(x0,x1,t);
        const y = mix(deckY(x,1)-.007,.245,t);
        return side(x,y,s,.003);
      });
      tube(pts,.0042,seam,6);
    }
    doorLine(.93,.91);
    doorLine(-.18,-.22);
    doorLine(-1.04,-.96);
    tube(path(48,t => side(mix(-.96,.91,t),.245,s,.003)),
         .0042,seam,6);

    for (const x of [.035,-.825]) {
      const y = deckY(x,1)-.145;
      const z = sideWidth(x,y);
      ellipsoid([x,y,s*(z+.002)],[.117,.026,.009],seam);
      ellipsoid([x,y+.004,s*(z+.012)],[.102,.016,.015],paint);
      tube(path(10,t => [
        x+mix(-.078,.078,t), y+.012, s*(z+.023)
      ]),.0035,alloy,6);
    }

    // Hood shut lines and sculpted longitudinal ribs.
    tube(path(45,t => {
      const x = mix(1.12,2.22,t);
      return deck(x,s*mix(.79,.655,t),.003);
    }),.004,seam);
    tube(path(45,t => {
      const x = mix(1.16,2.18,t);
      return deck(x,s*mix(.66,.47,t),.002);
    }),.006,paint);
    tube(path(18,t => deck(mix(-2.15,-1.78,t),s*.73,.003)),
         .004,seam);
  }

  polygon([
    [-2.10,.149,-.64],[2.15,.149,-.64],
    [2.15,.149,.64],[-2.10,.149,.64]
  ],black);

  // ------------------------------------------------------------
  // Cabin, curved glass, pillars and window surrounds
  // ------------------------------------------------------------

  const cabinKeys = [
    // X, extra height above deck, roof half-width
    [-1.84,.000,.770], [-1.70,.088,.752],
    [-1.36,.310,.704], [-1.09,.447,.673],
    [-.83,.514,.655], [-.40,.548,.649],
    [.03,.542,.650], [.29,.510,.655],
    [.47,.443,.667], [.76,.276,.712],
    [1.05,.091,.768], [1.185,.000,.792]
  ];
  const cabinLift = cabinKeys.map(k => [k[0],k[1]]);
  const cabinWidth = cabinKeys.map(k => [k[0],k[2]]);
  const cabinRear = -1.84, cabinFront = 1.185;

  function cabinTop(x,u,lift=0) {
    const h = max(0,profile(cabinLift,x));
    const w = profile(cabinWidth,x);
    const k = min(1,h/.13);
    const y = deckY(x,w*u/width(x)) + h
      + k*.026*(1-u*u) + lift;
    return [x,y,w*u];
  }

  function cabinSide(x,t,s,out=0) {
    const roof = cabinTop(x,s);
    const h = max(0,profile(cabinLift,x));
    const baseW = mix(abs(roof[2]),.843,min(1,h/.13));
    const base = [x,deckY(x,baseW/width(x))-.003,s*baseW];
    const p = lerp(base,roof,t);
    p[2] += s*(out+.009*sin(PI*t)*min(1,h/.12));
    return p;
  }

  function roofBand(a,b,mat) {
    surface(max(8,Math.ceil((b-a)*38)),36,
      (u,v) => cabinTop(mix(a,b,u),2*v-1),mat);
  }

  roofBand(cabinRear,-1.72,paint);
  roofBand(-1.72,-.988,glass);
  roofBand(-.988,.382,paint);
  roofBand(.382,1.112,glass);
  roofBand(1.112,cabinFront,paint);

  for (const x of [-1.72,-.988,.382,1.112]) {
    tube(path(40,t => cabinTop(x,2*t-1,.003)),.012,black,8);
  }

  for (const s of ends) {
    surface(100,12,(u,v) =>
      cabinSide(mix(cabinRear,cabinFront,u),v,s),paint);

    // Side glass follows the same curved surface as the pillars.
    function windowPane(a,b,leftInset,rightInset) {
      const point = (u,v,out=.008) => {
        const x = mix(a+leftInset*v,b-rightInset*v,u);
        const h = max(.08,profile(cabinLift,x));
        const lo = min(.33,.034/h);
        const hi = max(lo+.04,1-.039/h);
        return cabinSide(x,mix(lo,hi,v),s,out);
      };

      surface(30,12,(u,v) => point(u,v),glass);

      const outline = [
        ...path(30,t => point(t,0,.011)),
        ...path(12,t => point(1,t,.011)).slice(1),
        ...path(30,t => point(1-t,1,.011)).slice(1),
        ...path(12,t => point(0,1-t,.011)).slice(1)
      ];
      tube(outline,.012,black,8);
    }

    windowPane(-1.51,-1.045,.27,.006);
    windowPane(-1.005,-.235,.006,.012);
    windowPane(-.155,1.018,.007,.48);

    // Gloss black B and C pillars.
    for (const [a,b] of [[-.235,-.155],[-1.045,-1.005]]) {
      surface(4,12,(u,v) => {
        const x = mix(a,b,u);
        return cabinSide(x,mix(.065,.918,v),s,.011);
      },black);
    }

    tube(path(70,t => {
      const x = mix(-1.51,1.015,t);
      const h = max(.08,profile(cabinLift,x));
      return cabinSide(x,min(.33,.034/h),s,.016);
    }),.0075,chrome,8);

    tube(path(75,t => cabinTop(mix(-1.70,1.11,t),s,.002)),
         .020,paint,9);

    // Windshield perimeter.
    for (const [a,b] of [[-1.72,-.988],[.382,1.112]]) {
      tube(path(30,t => cabinTop(mix(a,b,t),s*.973,.004)),
           .008,black);
    }

    // Mirrors with mounting arms, painted caps and reflective inserts.
    tube([
      cabinSide(.855,.20,s,.005),
      [.82,1.004,s*.893],
      [.77,1.030,s*1.012]
    ],.031,black,10);

    ellipsoid([.765,1.053,s*1.040],[.145,.073,.116],black);
    ellipsoid([.777,1.076,s*1.042],[.147,.063,.118],paint);
    ellipsoid([.651,1.053,s*1.044],[.024,.050,.090],
              [.30,.39,.46,2]);

    tube(path(15,t => {
      const a = mix(-1.0,1.0,t);
      return [.78+.094*a,1.055,s*(1.148-.038*a*a)];
    }),.0055,white,6);
  }

  // Wipers at the foot of the windshield.
  for (const s of ends) {
    tube(path(20,t => {
      const x = 1.065-.045*sin(PI*t);
      return cabinTop(x,mix(-.12,s*.82,t),.013);
    }),.0065,black,6);
  }

  // ------------------------------------------------------------
  // Front and rear fascias
  // ------------------------------------------------------------

  function face(sign,u,y,out=0) {
    const x = sign > 0 ? front : rear;
    const z = sideWidth(x,y)*u;
    const lowerRound = .042*pow(max(0,(.29-y)/.14),2);
    return [bendX(x,u)+sign*(out-lowerRound),y,z];
  }

  for (const s of ends) {
    const x = s > 0 ? front : rear;
    surface(64,22,(u,v) => {
      const a = 2*u-1;
      return face(s,a,mix(sill,deckY(x,a),v));
    },paint);

    surface(56,4,(u,v) => {
      const a = 2*u-1;
      return face(s,a,mix(.130,.178,v),.008+.016*sin(PI*v));
    },black);
  }

  // Rounded, tapered fascia inserts.
  function insert(sign, center, half, bottom, top, taper, mat, out=.01) {
    surface(32,10,(u,v) => {
      const a = 2*u-1;
      const edge = 1-sqrt(max(0,1-pow(abs(a),12)));
      const y = mix(bottom+.027*edge,top-.027*edge,v);
      return face(sign,center+a*half*(1+taper*(v-.5)),y,out);
    },mat);
  }

  insert(1,0,.519,.205,.543,-.21,black,.014);
  insert(1,0,.481,.227,.519,-.21,seam,.018);

  for (let i=0;i<8;i++) {
    const y = .245+i*.034;
    const w = .487-.073*i/7;
    tube(path(28,t => face(1,mix(-w,w,t),y,.025)),
         .0055,darkMetal,6);
  }

  // Fine vertical grille fins.
  for (let i=-15;i<=15;i++) {
    const u = i*.026;
    tube([face(1,u,.229,.024),face(1,u,.506,.024)],
         .0028,black,5);
  }

  for (const s of ends) {
    insert(1,s*.731,.148,.228,.456,.08,black,.015);
    for (let i=0;i<3;i++) {
      tube(path(12,t => face(1,s*mix(.614,.847,t),.267+i*.066,.026)),
           .009,darkMetal,6);
    }

    // Swept headlight housings.
    function head(u,v,out) {
      const a = mix(.265,.965,u);
      const low = .553+.045*u+.018*sin(PI*u);
      const high = .704+.005*u-.016*pow(u,5);
      const round = .026*pow(abs(2*u-1),7);
      return face(1,s*a,mix(low+round,high-round,v),out);
    }

    surface(36,12,(u,v) => head(u,v,.016),black);
    surface(32,10,(u,v) =>
      head(mix(.025,.975,u),mix(.075,.932,v),.022),lens);

    for (const u of [.27,.53,.76]) {
      const p = head(u,.47,.032);
      ellipsoid(p,[.021,.039,.051],chrome,20,10);
      ellipsoid(add(p,[.012,0,0]),[.016,.031,.041],lens,20,10);
      ellipsoid(add(p,[.024,0,0]),[.008,.021,.030],white,16,8);
    }

    tube(path(38,t => head(mix(.045,.96,t),.875,.042)),
         .0095,white,8);
    tube(path(12,t => head(.96,mix(.20,.875,t),.042)),
         .008,white,7);
    tube(path(14,t => head(mix(.76,.96,t),.17,.039)),
         .0055,amber,6);

    // Rear light panel and twin light signatures.
    function tail(u,v,out) {
      const a = mix(.215,.966,u);
      const low = .566+.019*u;
      const high = .741-.030*u;
      const round = .022*pow(abs(2*u-1),7);
      return face(-1,s*a,mix(low+round,high-round,v),out);
    }

    surface(36,12,(u,v) => tail(u,v,.015),black);
    surface(32,10,(u,v) =>
      tail(mix(.02,.98,u),mix(.055,.95,v),.022),red);

    for (const v of [.30,.76]) {
      tube(path(36,t => tail(mix(.045,.957,t),v,.034)),
           .010,redLED,8);
    }
    tube(path(10,t => tail(.95,mix(.30,.76,t),.034)),
         .010,redLED,8);
    tube(path(12,t => tail(mix(.085,.33,t),.50,.035)),
         .006,white,6);

    // Rear reflectors.
    tube(path(18,t => face(-1,s*mix(.63,.855,t),.356,.028)),
         .012,red,8);
  }

  insert(-1,0,.79,.153,.322,-.24,black,.016);
  insert(-1,0,.318,.405,.545,0,darkMetal,.008);

  for (let i=-3;i<=3;i++) {
    const z = i*.125;
    prism([
      [-2.255,.132,z-.012],[-2.255,.249,z-.012],
      [-2.025,.185,z-.012],[-2.025,.132,z-.012]
    ],[
      [-2.255,.132,z+.012],[-2.255,.249,z+.012],
      [-2.025,.185,z+.012],[-2.025,.132,z+.012]
    ],darkMetal);
  }

  for (const s of ends) {
    const center = face(-1,s*.695,.236,.024);
    function exhaust(r,depth,mat) {
      surface(36,4,(u,v) => {
        const a = TAU*u;
        return [
          center[0]+mix(-.025,depth,v),
          center[1]+r*.73*sin(a),
          center[2]+r*cos(a)
        ];
      },mat,true);
    }
    exhaust(.077,.075,chrome);
    exhaust(.061,.078,black);
    surface(36,2,(u,v) => {
      const a=TAU*u, r=mix(.061,.077,v);
      return [center[0]-.025,center[1]+r*.73*sin(a),center[2]+r*cos(a)];
    },chrome,true);
    ellipsoid(add(center,[.025,0,0]),[.008,.045,.061],seam);
  }

  // ------------------------------------------------------------
  // Four wheels: rounded tires, tread, rotors and split spokes
  // ------------------------------------------------------------

  function wheel(cx,s) {
    const point = (a,r,z) => [
      cx+r*cos(a), wheelY+r*sin(a), s*(wheelZ+z)
    ];

    function revolution(profile,mat,segments=72) {
      surface(segments,profile.length-1,(u,v) => {
        const [r,z] = profile[Math.round(v*(profile.length-1))];
        return point(TAU*u,r,z);
      },mat,true);
    }

    function ring(radius,z,thickness,mat,segments=64) {
      surface(segments,8,(u,v) => {
        const a = TAU*v;
        return point(TAU*u,radius+thickness*cos(a),z+thickness*sin(a));
      },mat,true,true);
    }

    function disc(r,inner,z,mat,n=64) {
      surface(n,1,(u,v) => point(TAU*u,mix(inner,r,v),z),mat,true);
    }

    // Exact tire radius equals the wheel center height.
    revolution([
      [.250,-.108],[.274,-.119],[.309,-.122],
      [.331,-.116],[.348,-.102],[.357,-.083],
      [.360,-.057],[.360,.057],[.357,.083],
      [.348,.102],[.331,.116],[.309,.122],
      [.274,.119],[.250,.108],[.246,.089],
      [.246,-.089],[.250,-.108]
    ],rubber,96);

    for (const z of [-.061,-.021,.021,.061]) {
      revolution([
        [.3590,z-.0045],[.3602,z-.003],
        [.3602,z+.003],[.3590,z+.0045]
      ],black,96);
    }

    // Shallow diagonal tread cuts.
    for (let i=0;i<64;i++) {
      const a = TAU*i/64;
      for (const k of [-1,1]) {
        surface(1,3,(u,v) => {
          const z = k*mix(.008,.091,v);
          const r = .36015-.006*pow(v,5);
          return point(a+.032*v+.008*u,r,z);
        },black);
      }
    }

    ring(.315,.122,.0025,tread);
    ring(.287,.122,.002,black);
    ring(.335,.114,.0018,tread);

    // Rim barrel, machined lips and inner recess.
    revolution([
      [.253,-.100],[.264,-.100],[.264,.098],
      [.259,.116],[.250,.124],[.238,.124],
      [.233,.112],[.233,-.092],[.253,-.100]
    ],darkMetal);

    ring(.254,.118,.008,alloy);
    ring(.242,.123,.004,chrome);
    disc(.236,0,-.062,black);

    // Brake rotor with drilled holes.
    disc(.209,.066,.068,brake);
    ring(.205,.069,.003,alloy);
    ring(.115,.070,.002,darkMetal);
    ring(.176,.069,.0013,darkMetal);

    for (let i=0;i<30;i++) {
      const a = TAU*i/30;
      for (const r of [.165,.190]) {
        const c = point(a+(r===.165?.047:0),r,.0695);
        const pts = path(7,t => [
          c[0]+.004*cos(TAU*t), c[1]+.004*sin(TAU*t), c[2]
        ]);
        polygon(pts.slice(0,-1),darkMetal);
      }
    }

    const bc = point(2.78,.169,.079);
    ellipsoid(bc,[.042,.090,.025],caliper,18,10);

    // Ten tapered spokes, arranged in five split pairs.
    function spoke(a,k) {
      const shape = [
        [.054,-.026], [.110,-.021],
        [.226,k*.040-.013], [.244,k*.043-.011],
        [.244,k*.043+.011], [.221,k*.040+.014],
        [.112,.022], [.054,.026]
      ];
      const pts = (depth,inset) => shape.map(([r,w]) => {
        const lateral = w*(1-inset);
        const z = depth+.013*pow((r-.145)/.105,2);
        return [
          cx+r*cos(a)-lateral*sin(a),
          wheelY+r*sin(a)+lateral*cos(a),
          s*(wheelZ+z)
        ];
      });
      prism(pts(.112,0),pts(.083,0),alloy,darkMetal);
      polygon(pts(.114,.32),chrome);
    }

    for (let i=0;i<5;i++) {
      const a = TAU*i/5+.24;
      spoke(a,-1);
      spoke(a,1);
    }

    disc(.079,0,.122,darkMetal);
    ring(.076,.121,.005,alloy);
    disc(.046,0,.129,alloy);
    ring(.045,.129,.0035,chrome);
    disc(.033,0,.131,darkMetal);

    for (let i=0;i<5;i++) {
      const a=TAU*i/5+.24;
      const c=point(a,.059,.127);
      const hex=path(6,t => [
        c[0]+.009*cos(TAU*t),c[1]+.009*sin(TAU*t),c[2]
      ]).slice(0,-1);
      prism(hex,hex.map(p => add(p,[0,0,-s*.009])),chrome,darkMetal);
      ellipsoid(add(c,[0,0,s*.001]),[.004,.004,.002],black,8,4);
    }
  }

  for (const x of [-axle,axle])
    for (const s of ends) wheel(x,s);

  // Keep a compact set of points for fitting the camera.
  for (let i=0;i<vertices.length;i+=100)
    bounds.push([vertices[i],vertices[i+1],vertices[i+2]]);

  // Ground is rendered in the same pass, with analytic contact shadows.
  surface(1,1,(u,v) => [
    mix(-75,75,u),-.001,mix(-75,75,v)
  ],[0,0,0,9]);

  // ------------------------------------------------------------
  // Single static GPU mesh
  // ------------------------------------------------------------

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);

  for (let i=0;i<3;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
  }

  const indexCount = indices.length;
  vertices.length = 0;
  indices.length = 0;

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(.824,.831,.839,1);

  // ------------------------------------------------------------
  // Orbit camera, adaptive framing and on-demand rendering
  // ------------------------------------------------------------

  let yaw = .835, pitch = .315, zoom = 1;
  let pending = false, interacting = false, qualityTimer = 0;
  const target = [0,.742,0];

  function requestDraw() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(draw);
    }
  }

  function activity() {
    interacting = true;
    clearTimeout(qualityTimer);
    qualityTimer = setTimeout(() => {
      interacting = false;
      requestDraw();
    },150);
    requestDraw();
  }

  function draw() {
    pending = false;

    const w = max(1,canvas.clientWidth);
    const h = max(1,canvas.clientHeight);
    const budget = interacting ? 1350000 : 3600000;
    const dpr = min(
      window.devicePixelRatio || 1,
      interacting ? 1.25 : 2,
      sqrt(budget/(w*h))
    );
    const rw = max(1,Math.round(w*dpr));
    const rh = max(1,Math.round(h*dpr));

    if (canvas.width!==rw || canvas.height!==rh) {
      canvas.width=rw;
      canvas.height=rh;
    }
    gl.viewport(0,0,rw,rh);

    const aspect = rw/rh;
    const back = [
      cos(pitch)*cos(yaw),sin(pitch),cos(pitch)*sin(yaw)
    ];
    const right = unit(cross([0,1,0],back));
    const up = cross(back,right);
    const focal = 1/Math.tan(PI/12);
    const px = focal*max(1,1/aspect);
    const py = focal*max(1,aspect);

    // Fit the actual silhouette instead of a bounding sphere.
    let distance = 0;
    for (const p of bounds) {
      const q = sub(p,target);
      const z = dot(q,back);
      distance = max(distance,
        z+max(abs(dot(q,right))*px,abs(dot(q,up))*py)*1.105
      );
    }

    distance /= zoom;
    distance = max(3.05,distance);
    const eye = add(target,mul(back,distance));

    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for (const p of bounds) {
      const q = sub(p,target);
      const z = distance-dot(q,back);
      const x = dot(q,right)*px/z;
      const y = dot(q,up)*py/z;
      x0=min(x0,x); x1=max(x1,x);
      y0=min(y0,y); y1=max(y1,y);
    }

    gl.uniform3fv(uniforms.eye,eye);
    gl.uniform3fv(uniforms.cameraRight,right);
    gl.uniform3fv(uniforms.cameraUp,up);
    gl.uniform3fv(uniforms.cameraBack,back);
    gl.uniform2f(uniforms.projection,px,py);
    gl.uniform2f(uniforms.offset,-(x0+x1)*.5,-(y0+y1)*.5+.015);

    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);
  }

  const pointers = new Map();
  let pinchDistance = 0;

  function pointerDistance() {
    const [a,b] = pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }

  canvas.addEventListener("pointerdown",e => {
    if (e.pointerType==="mouse" && e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pointers.size===2) pinchDistance=pointerDistance();
    canvas.style.cursor="grabbing";
  });

  canvas.addEventListener("pointermove",e => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const dx=e.clientX-old.x, dy=e.clientY-old.y;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});

    if (pointers.size===1) {
      yaw-=dx*.008;
      pitch=clamp(pitch+dy*.006,.045,1.48);
    } else if (pointers.size===2) {
      const d=pointerDistance();
      if (pinchDistance>0)
        zoom=clamp(zoom*d/pinchDistance,.55,2.4);
      pinchDistance=d;
    }
    activity();
  });

  function release(e) {
    pointers.delete(e.pointerId);
    if (pointers.size<2) pinchDistance=0;
    if (!pointers.size) canvas.style.cursor="grab";
    activity();
  }

  canvas.addEventListener("pointerup",release);
  canvas.addEventListener("pointercancel",release);
  canvas.addEventListener("lostpointercapture",release);

  canvas.addEventListener("wheel",e => {
    e.preventDefault();
    const scale=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
    zoom=clamp(zoom*exp(-e.deltaY*scale*.0011),.55,2.4);
    activity();
  },{passive:false});

  window.addEventListener("resize",requestDraw);
  new ResizeObserver(requestDraw).observe(canvas);
  requestDraw();
})();
