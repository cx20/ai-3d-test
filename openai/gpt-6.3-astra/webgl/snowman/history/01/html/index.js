(() => {
  "use strict";

  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    depth: true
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

  // ---------------------------------------------------------------------------
  // Mathematics
  // ---------------------------------------------------------------------------

  const PI = Math.PI;
  const TAU = PI * 2;
  const { sin, cos, sqrt, abs, max, min, pow } = Math;
  const clamp = (x, a, b) => max(a, min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a, b) => [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
  ];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const lerp = (a, b, t) => add(mul(a, 1-t), mul(b, t));
  const up = [0, 1, 0];

  let seed = 73921;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function matrixMultiply(a, b) {
    const m = new Float32Array(16);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++)
          m[j*4+i] += a[k*4+i] * b[j*4+k];
    return m;
  }

  function lookAt(eye, target) {
    const z = unit(sub(eye, target));
    const x = unit(cross(up, z));
    const y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
    ]);
  }

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    return new Float32Array([
      f/aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far+near)/(near-far), -1,
      0, 0, 2*far*near/(near-far), 0
    ]);
  }

  function ortho(r, near, far) {
    return new Float32Array([
      1/r, 0, 0, 0,
      0, 1/r, 0, 0,
      0, 0, -2/(far-near), 0,
      0, 0, -(far+near)/(far-near), 1
    ]);
  }

  function color(hex) {
    return [
      ((hex >> 16) & 255) / 255,
      ((hex >> 8) & 255) / 255,
      (hex & 255) / 255
    ];
  }

  // ---------------------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------------------

  function program(vertex, fragment) {
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      return shader;
    }

    const p = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  const uniform = (p, name) => gl.getUniformLocation(p, name);

  const noiseGLSL = `
    float hash31(vec3 p) {
      p = fract(p * vec3(.1031, .1030, .0973));
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float noise3(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(
        mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x),
            mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),
        mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x),
            mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y),
        f.z);
    }

    vec3 skyColor(vec3 d) {
      float h = max(d.y, 0.0);
      vec3 horizon = vec3(.68, .77, .91);
      vec3 sky = mix(horizon, vec3(.19, .39, .65),
                     1.0-exp(-3.8*h));
      sky = mix(sky, vec3(.035, .105, .245),
                smoothstep(.18, 1.0, h));
      vec3 sun = normalize(vec3(-.82, .13, -.57));
      float glow = pow(max(dot(d, sun), 0.0), 6.0);
      sky += vec3(.32, .14, .055)*glow*exp(-2.8*h);
      return sky;
    }
  `;

  const skyProgram = program(
    `#version 300 es
    precision highp float;
    out vec2 vScreen;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      vScreen = p*2.0-1.0;
      gl_Position = vec4(vScreen, 1.0, 1.0);
    }`,
    `#version 300 es
    precision highp float;
    in vec2 vScreen;
    uniform vec3 uForward, uRight, uUp;
    uniform vec2 uLens;
    out vec4 fragColor;

    ${noiseGLSL}

    void main() {
      vec3 d = normalize(uForward +
        uRight*vScreen.x*uLens.x + uUp*vScreen.y*uLens.y);

      vec3 c = skyColor(d);
      vec3 cloudP = d*5.0 + vec3(7.0, 0.0, 13.0);
      float cloud = noise3(cloudP)*.65 +
                    noise3(cloudP*2.7)*.25 +
                    noise3(cloudP*6.0)*.10;
      c += vec3(.095, .075, .095) *
           smoothstep(.43, .78, cloud) *
           (1.0-smoothstep(.0, .65, abs(d.y-.13)));

      vec3 q = d*145.0;
      vec3 cell = floor(q);
      float star = hash31(cell);
      float radius = length(fract(q)-.5);
      c += vec3(.85, .92, 1.0) *
           step(.982, star) * (1.0-smoothstep(.015, .17, radius)) *
           smoothstep(.06, .38, d.y);

      fragColor = vec4(pow(max(c, 0.0), vec3(1.0/2.2)), 1.0);
    }`
  );

  const shadowProgram = program(
    `#version 300 es
    layout(location=0) in vec3 aPosition;
    uniform mat4 uLightVP;
    void main() {
      gl_Position = uLightVP * vec4(aPosition, 1.0);
    }`,
    `#version 300 es
    precision highp float;
    void main() {}`
  );

  const sceneProgram = program(
    `#version 300 es
    precision highp float;

    layout(location=0) in vec3 aPosition;
    layout(location=1) in vec3 aNormal;
    layout(location=2) in vec3 aColor;
    layout(location=3) in float aMaterial;
    layout(location=4) in float aAO;

    uniform mat4 uVP, uLightVP;
    out vec3 vPosition, vNormal, vColor;
    out vec4 vShadow;
    out float vAO;
    flat out int vMaterial;

    void main() {
      vPosition = aPosition;
      vNormal = aNormal;
      vColor = aColor;
      vMaterial = int(aMaterial+.5);
      vAO = aAO;
      vShadow = uLightVP * vec4(aPosition, 1.0);
      gl_Position = uVP * vec4(aPosition, 1.0);
    }`,
    `#version 300 es
    precision highp float;
    precision highp sampler2DShadow;

    in vec3 vPosition, vNormal, vColor;
    in vec4 vShadow;
    in float vAO;
    flat in int vMaterial;

    uniform vec3 uEye, uSun, uLantern;
    uniform sampler2DShadow uShadow;
    uniform float uTime;
    out vec4 fragColor;

    ${noiseGLSL}

    float visibility(vec3 n) {
      vec3 q = vShadow.xyz/vShadow.w*.5+.5;
      if (any(lessThan(q, vec3(.002))) ||
          any(greaterThan(q, vec3(.998)))) return 1.0;

      float bias = .00015 + .00055*(1.0-max(dot(n,uSun),0.0));
      float s = 0.0;
      vec2 texel = 1.0/vec2(textureSize(uShadow, 0));

      for (int x=-1; x<=1; ++x)
        for (int y=-1; y<=1; ++y)
          s += texture(uShadow,
            vec3(q.xy+vec2(float(x),float(y))*texel*1.35, q.z-bias));

      return s/9.0;
    }

    float contact(vec2 p, vec2 center, vec2 scale) {
      vec2 d = (p-center)/scale;
      return exp(-dot(d,d));
    }

    void main() {
      vec3 p = vPosition;
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uEye-p);
      float distanceToEye = length(uEye-p);
      vec3 base = pow(vColor, vec3(2.2));
      float ao = vAO;
      float gloss = 24.0;
      float spec = .035;
      float grain = noise3(p*48.0);
      bool snow = vMaterial == 0 || vMaterial == 1;

      if (snow) {
        float detail = noise3(p*16.0);
        base *= .955 + .055*detail + .035*grain;
        vec3 b = vec3(
          noise3(p*63.0),
          noise3(p*63.0+17.0),
          noise3(p*63.0+39.0))-.5;
        N = normalize(N + b*.105);
        gloss = 76.0;
        spec = .085;
      }

      if (vMaterial == 1) {
        ao *= 1.0-.53*contact(p.xz, vec2(0), vec2(1.05,.99));
        ao *= 1.0-.33*contact(p.xz, vec2(-2.27,-1.18), vec2(.95,.83));
        ao *= 1.0-.56*contact(p.xz, vec2(1.63,.87), vec2(.36,.33));
        base *= .95+.065*noise3(p*.74);
      }

      if (vMaterial == 2) {
        float knit = sin(p.y*310.0+sin(p.x*150.0)*1.7);
        float weave = sin((p.x+p.z)*220.0+p.y*36.0);
        base *= .94+.055*knit+.045*weave;
        spec = .026;
        gloss = 16.0;
      }

      if (vMaterial == 3) {
        base *= .88+.18*grain;
        gloss = 48.0;
        spec = .105;
      }

      if (vMaterial == 4) {
        float bark = noise3(vec3(p.x*31.0,p.y*6.0,p.z*31.0));
        base *= .65+.58*bark;
        spec = .018;
      }

      if (vMaterial == 5) {
        base *= .83+.22*noise3(p*65.0);
        spec = .12;
        gloss = 54.0;
      }

      if (vMaterial == 6) {
        gloss = 95.0;
        spec = .38;
      }

      if (vMaterial == 7) {
        base *= .72+.4*grain;
        spec = .018;
      }

      if (vMaterial == 8) {
        float rings = sin(p.z*103.0+noise3(p*19.0)*3.0);
        base *= .96+.055*rings;
        spec = .045;
      }

      float shadow = visibility(N);
      float diffuse = max(dot(N,uSun),0.0);
      float hemi = N.y*.5+.5;
      vec3 ambient = mix(vec3(.21,.285,.40),
                         vec3(.49,.61,.78),hemi);
      vec3 direct = vec3(.98,.845,.70)*diffuse*shadow;
      vec3 H = normalize(V+uSun);
      float highlight = pow(max(dot(N,H),0.0),gloss)*spec*shadow;
      float fresnel = pow(1.0-max(dot(N,V),0.0),3.0);

      vec3 c = base*(ambient*ao+direct);
      c += highlight*vec3(1.0,.94,.84);
      c += vec3(.20,.32,.49)*fresnel*(snow ? .31 : .14)*ao;

      if (snow) {
        float sparkle = smoothstep(.955,.992,hash31(floor(p*185.0)));
        float facing = pow(max(dot(N,H),0.0),22.0);
        c += sparkle*facing*shadow*.39;
        c += base*vec3(.025,.045,.075)*(1.0-diffuse);
      }

      vec3 lightDelta = uLantern-p;
      float lightDistance = length(lightDelta);
      vec3 L = lightDelta/max(lightDistance,.001);
      float flicker = 1.0+.027*sin(uTime*5.3)+.018*sin(uTime*8.7);
      float strength = .42*flicker/(.14+lightDistance*lightDistance);
      strength *= 1.0-smoothstep(1.0,3.2,lightDistance);
      vec3 fire = vec3(1.0,.39,.075);
      c += base*fire*strength*(.14+.86*max(dot(N,L),0.0));
      c += fire*strength*spec*
           pow(max(dot(N,normalize(L+V)),0.0),gloss);

      if (vMaterial == 9) {
        float edge = pow(1.0-abs(dot(N,V)),2.0);
        c = mix(vec3(1.65,.585,.088),vec3(1.0,.265,.025),edge);
        c *= flicker*(.9+.16*noise3(p*8.0));
      }

      if (vMaterial == 10) {
        c = vec3(2.4,1.42,.43)*flicker;
      }

      if (vMaterial == 11) {
        c = vec3(1.05,1.12,1.22);
      }

      float fog = 1.0-exp(-.0038*pow(max(distanceToEye-7.5,0.0),2.0));
      vec3 fogColor = skyColor(normalize(p-uEye));
      c = mix(c,fogColor,clamp(fog,0.0,1.0));

      c = max(c,vec3(0.0));
      c = c*(1.0+.16*c)/(1.0+.32*c);
      fragColor = vec4(pow(c,vec3(1.0/2.2)),1.0);
    }`
  );

  // ---------------------------------------------------------------------------
  // Procedural mesh builder
  // ---------------------------------------------------------------------------

  const SNOW = 0, GROUND = 1, WOOL = 2, STONE = 3;
  const WOOD = 4, FELT = 5, METAL = 6, PINE = 7;
  const CARROT = 8, GLASS = 9, FLAME = 10, WHITE = 11;

  const vertices = [];
  const indices = [];

  function vertex(p, n, c, material, ao = 1) {
    vertices.push(...p, ...n, ...c, material, ao);
    return vertices.length / 11 - 1;
  }

  function surface(nu, nv, fn, hex, material, ao = 1, closed = true) {
    const start = vertices.length / 11;
    const c = color(hex);
    const positions = [];

    for (let j = 0; j <= nv; j++) {
      const row = [];
      for (let i = 0; i <= nu; i++) {
        row.push(fn(i / nu, j / nv));
      }
      positions.push(row);
    }

    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const left = i === 0 ? (closed ? nu-1 : 0) : i-1;
        const right = i === nu ? (closed ? 1 : nu) : i+1;
        const du = sub(positions[j][right], positions[j][left]);
        const dv = sub(
          positions[min(nv,j+1)][i],
          positions[max(0,j-1)][i]
        );

        let n = cross(du, dv);
        if (Math.hypot(...n) < 1e-9) {
          const k = j === 0 ? 1 : nv-1;
          n = cross(sub(positions[k][right], positions[k][left]), dv);
        }

        const a = typeof ao === "function" ? ao(i/nu,j/nv) : ao;
        vertex(positions[j][i], unit(n), c, material, a);

        if (i < nu && j < nv) {
          const a = start + j*(nu+1)+i;
          const b = a+1, d = a+nu+1;
          indices.push(a,b,d, b,d+1,d);
        }
      }
    }
  }

  function sphere(center, radii, hex, material, options = {}) {
    const {
      nu = 32, nv = 20, roughness = 0,
      transform = p => p, ao = 1
    } = options;

    surface(nu, nv, (u,v) => {
      const a = TAU*u;
      const b = PI*(v-.5);
      const x = sin(a)*cos(b);
      const y = sin(b);
      const z = cos(a)*cos(b);
      const wobble = 1 + roughness*(
        .46*sin(7*x+3*y)*cos(8*z-2*y) +
        .32*sin(13*y+4*z)*cos(9*x) +
        .22*cos(19*z+5*x)*sin(16*y)
      );
      return transform(add(center, [
        x*radii[0]*wobble,
        y*radii[1]*wobble,
        z*radii[2]*wobble
      ]));
    }, hex, material, ao);
  }

  function ball(center, radius, hex, material, options) {
    sphere(center, [radius,radius,radius], hex, material, options);
  }

  function tube(a, b, r0, r1, hex, material, sides = 16, ao = 1) {
    const axis = unit(sub(b,a));
    const x = unit(cross(axis, abs(axis[1]) < .9 ? up : [0,0,1]));
    const z = cross(x,axis);

    function radial(u) {
      return add(mul(x,sin(TAU*u)),mul(z,cos(TAU*u)));
    }

    surface(sides, 1, (u,v) =>
      add(lerp(a,b,v),mul(radial(u),mix(r0,r1,v))),
      hex, material, ao);

    if (r0 > 0) {
      surface(sides,1,(u,v) =>
        add(a,mul(radial(u),r0*v)),hex,material,ao);
    }
    if (r1 > 0) {
      surface(sides,1,(u,v) =>
        add(b,mul(radial(u),r1*(1-v))),hex,material,ao);
    }
  }

  function lathe(center, profile, hex, material, transform = p => p, sides = 64) {
    for (let k = 0; k < profile.length-1; k++) {
      const [r0,h0] = profile[k];
      const [r1,h1] = profile[k+1];

      surface(sides,1,(u,v) => {
        const r = mix(r0,r1,v);
        return transform(add(center,[
          r*sin(TAU*u), mix(h0,h1,v), r*cos(TAU*u)
        ]));
      },hex,material);
    }
  }

  function torus(center, radius, thickness, hex, material,
                 transform = p => p, sides = 48) {
    surface(sides,12,(u,v) => {
      const a = TAU*u, b = TAU*v;
      const r = radius+thickness*cos(b);
      return transform(add(center,[
        r*sin(a), thickness*sin(b), r*cos(a)
      ]));
    },hex,material);
  }

  function curvedTube(points, radius, hex, material, sides = 10) {
    for (let i = 0; i < points.length-1; i++) {
      tube(points[i],points[i+1],radius,radius,hex,material,sides);
    }
    for (let i = 1; i < points.length-1; i++) {
      ball(points[i],radius,hex,material,{nu:sides,nv:6});
    }
  }

  // ---------------------------------------------------------------------------
  // Snow-covered landscape
  // ---------------------------------------------------------------------------

  function terrain(x,z) {
    const r = Math.hypot(x,z);
    const edge = clamp((r-2.7)/5,0,1);
    return -.025 +
      .018*sin(x*2.1+.8)*cos(z*1.9) +
      .012*sin(x*3.3+z*2.8) +
      edge*(.17*sin(x*.63+z*.34)+.19*cos(z*.75-x*.21)) +
      max(0,r-8)*.022;
  }

  surface(160,160,(u,v) => {
    const x = (u-.5)*56;
    const z = (.5-v)*56;
    return [x,terrain(x,z),z];
  },0xe6f2ff,GROUND,1,false);

  // ---------------------------------------------------------------------------
  // Snowman
  // ---------------------------------------------------------------------------

  const snowWhite = 0xf2f8ff;
  const coal = 0x24232c;
  const scarfRed = 0xc52238;
  const scarfDark = 0x971629;
  const scarfLight = 0xf0b8a0;

  sphere([0,.88,0],[1.075,1.005,1.025],snowWhite,SNOW,{
    nu:76,nv:48,roughness:.018,
    ao:(u,v) => .73+.27*clamp(v*3,0,1)
                   -.20*clamp((v-.72)*4,0,1)
  });

  sphere([0,2.095,0],[.825,.845,.795],snowWhite,SNOW,{
    nu:68,nv:42,roughness:.014,
    ao:(u,v) => .77+.23*clamp(v*3,0,1)
                   -.20*clamp((v-.74)*4,0,1)
  });

  const head = [0,3.205,.035];
  const headR = [.675,.675,.66];

  sphere(head,headR,snowWhite,SNOW,{
    nu:72,nv:44,roughness:.009,
    ao:(u,v) => .75+.25*clamp(v*4,0,1)
                   -.18*clamp((v-.76)*4,0,1)
  });

  function facePoint(x,y,offset = 0) {
    const dy = y-head[1];
    const z = head[2]+headR[2]*sqrt(max(0,
      1-x*x/(headR[0]*headR[0])-dy*dy/(headR[1]*headR[1])
    ));
    return [x,y,z+offset];
  }

  // Irregular coal eyes with small reflected highlights.
  for (const side of [-1,1]) {
    const eye = facePoint(side*.235,3.335,.014);

    sphere(eye,[.075,.084,.051],coal,STONE,{
      nu:24,nv:16,roughness:.085
    });

    ball(add(eye,[-.017,.025,.045]),.0135,0xf2f8ff,WHITE,{
      nu:12,nv:8
    });
  }

  for (let i = -3; i <= 3; i++) {
    const t = i/3;
    const p = facePoint(.305*t,2.978+.113*t*t,.014);
    const r = .036+.006*cos(i*2.1);
    sphere(p,[r,r*.94,r*.73],0x302d35,STONE,{
      nu:16,nv:10,roughness:.12
    });
  }

  // A gently curved carrot, with a ridged surface.
  surface(40,32,(u,v) => {
    const a = TAU*u;
    const r = .108*pow(1-v,.78)*
      (1+.045*sin(v*47)+.025*cos(a*5+v*8));
    return [
      -.065*v*v+r*sin(a),
      3.185-.048*v+.011*sin(v*PI)-r*cos(a),
      .646+.465*v
    ];
  },0xf68119,CARROT);

  ball([-.065,3.137,1.111],.009,0xe96b0e,CARROT,{
    nu:12,nv:8
  });

  // Coal buttons.
  for (const [y,rx,ry,cy,rz] of [
    [2.335,.825,.845,2.095,.795],
    [2.015,.825,.845,2.095,.795],
    [1.69,.825,.845,2.095,.795],
    [1.275,1.075,1.005,.88,1.025]
  ]) {
    const x = .015*sin(y*8);
    const z = rz*sqrt(max(0,1-(y-cy)**2/(ry*ry)-x*x/(rx*rx)));
    sphere([x,y,z+.018],[.076,.075,.049],0x292831,STONE,{
      nu:22,nv:14,roughness:.09
    });
  }

  // Branch arms and forked twigs.
  function branch(a,b,r0,r1) {
    const mid = lerp(a,b,.52);
    mid[1] += .025;
    mid[2] += .023;
    tube(a,mid,r0,mix(r0,r1,.5),0x65412e,WOOD,12);
    tube(mid,b,mix(r0,r1,.5),r1,0x754b31,WOOD,12);
    ball(mid,mix(r0,r1,.5),0x65412e,WOOD,{nu:12,nv:8});
    ball(b,r1,0x825337,WOOD,{nu:12,nv:8});
  }

  for (const s of [-1,1]) {
    const a = [s*.61,2.27,-.025];
    const b = [s*1.065,2.42,.01];
    const c = [s*1.425,2.65+(s>0?.06:0),-.01];
    const d = [s*1.805,2.76+(s>0?.12:0),.045];

    branch(a,b,.078,.058);
    branch(b,c,.06,.046);
    branch(c,d,.046,.025);
    branch(c,[s*1.52,3.005+(s>0?.065:0),-.035],.036,.018);
    branch(lerp(c,d,.52),[s*1.79,2.58+(s>0?.12:0),.105],.028,.014);
    branch(b,[s*1.19,2.76,-.09],.034,.017);

    sphere([s*1.235,2.565+(s>0?.03:0),.005],
      [.135,.032,.05],0xe8f3ff,SNOW,{nu:18,nv:10});
  }

  // ---------------------------------------------------------------------------
  // Knitted scarf
  // ---------------------------------------------------------------------------

  function scarfRing(u,v,rExtra = 0) {
    const a = TAU*u;
    const b = TAU*v;
    const r = .606+.112*cos(b)+rExtra+.014*sin(3*a+.5);
    return [
      r*sin(a),
      2.713+.162*sin(b)-.036*cos(a)+.024*sin(a*2+.3),
      r*cos(a)+.025
    ];
  }

  surface(100,28,(u,v) => scarfRing(u,v),scarfRed,WOOL,
    (u,v) => .88+.12*cos(TAU*v));

  for (const v0 of [.075,.425]) {
    surface(100,3,(u,v) =>
      scarfRing(u,v0+.014*v,.003),scarfDark,WOOL);
  }

  function scarfTail(x0, length, width, bend, zOffset) {
    function shape(u,v,extra = 0) {
      const a = TAU*u;
      const y = 2.69-length*(1-v);
      const t = 1-v;
      const x = x0+bend*t+.053*sin(t*3.7);
      const chestZ = .795*sqrt(max(.025,
        1-(y-2.095)**2/(.845**2)-x*x/(.825**2)));
      const baseZ = 1.025*sqrt(max(.025,
        1-(y-.88)**2/(1.005**2)-x*x/(1.075**2)));
      const z = max(chestZ,baseZ,.61)+.073+zOffset;
      const sx = Math.sign(sin(a))*pow(abs(sin(a)),.48);
      const sz = Math.sign(cos(a))*pow(abs(cos(a)),.48);

      return [
        x+width*sx,
        y+.026*sx*t,
        z+(.042+extra)*sz+.017*sin(t*8+sx*1.4)
      ];
    }

    surface(32,42,(u,v) => shape(u,v),scarfRed,WOOL);

    for (const [v0,w,c] of [
      [.065,.034,scarfLight],
      [.115,.018,scarfLight],
      [.158,.037,scarfDark],
      [.21,.018,scarfLight]
    ]) {
      surface(32,3,(u,v) => shape(u,v0+w*v,.0025),c,WOOL);
    }

    const left = shape(.75,0);
    const right = shape(.25,0);

    for (let i = 0; i <= 8; i++) {
      const p = lerp(left,right,i/8);
      const q = add(p,[
        .017*sin(i*2.4),-.085-.037*random(),.025+.015*random()
      ]);
      tube(p,q,.014,.009,i%3 ? scarfRed : scarfDark,WOOL,8);
    }
  }

  scarfTail(.435,.79,.117,.105,-.015);
  scarfTail(.275,1.035,.137,.052,.045);

  sphere([.345,2.615,.613],[.225,.185,.15],0xd12a3d,WOOL,{
    nu:30,nv:18,roughness:.035
  });

  // ---------------------------------------------------------------------------
  // Tilted silk top hat
  // ---------------------------------------------------------------------------

  function hatTransform(p) {
    const a = .105;
    const b = -.045;
    const x = p[0], y = p[1], z = p[2];
    const yy = y*cos(b)-z*sin(b);
    const zz = y*sin(b)+z*cos(b);
    return [
      -.035+x*cos(a)-yy*sin(a),
      3.715+x*sin(a)+yy*cos(a),
      .015+zz
    ];
  }

  const hatBlack = 0x202331;

  lathe([0,0,0],[
    [0,-.055],[.735,-.055],[.792,-.041],
    [.81,-.015],[.807,.022],[.785,.043],
    [.72,.052],[0,.052]
  ],hatBlack,FELT,hatTransform,80);

  lathe([0,0,0],[
    [.51,.025],[.535,.065],[.526,.15],
    [.496,.52],[.505,.735],[.524,.805],
    [.518,.84],[.49,.858],[0,.858]
  ],0x1c2030,FELT,hatTransform,72);

  lathe([0,0,0],[
    [.54,.074],[.545,.087],[.533,.226],
    [.523,.243],[.514,.244]
  ],0x8d192e,WOOL,hatTransform,72);

  torus([0,.092,0],.54,.008,0xd54549,WOOL,hatTransform);
  torus([0,.232,0],.523,.008,0xd54549,WOOL,hatTransform);

  // Soft snow on the crown and brim.
  sphere([-.045,.859,-.02],[.462,.036,.453],0xe8f2fc,SNOW,{
    nu:48,nv:16,roughness:.045,transform:hatTransform
  });

  for (let i = 0; i < 12; i++) {
    const a = 1.1+i*.14;
    sphere([.68*sin(a),.052,.68*cos(a)],
      [.074+random()*.055,.019+random()*.018,.073],
      0xe9f3ff,SNOW,{
        nu:16,nv:8,roughness:.08,transform:hatTransform
      });
  }

  // Holly decoration.
  function hollyLeaf(origin, direction, width) {
    const perpendicular = unit(cross(direction,[0,0,1]));

    surface(8,18,(u,v) => {
      const t = u*2-1;
      const w = width*pow(max(0,sin(PI*v)),.68)*
                (.85+.15*cos(v*TAU*4));
      let p = add(origin,mul(direction,v));
      p = add(p,mul(perpendicular,t*w));
      p[2] += .032*(1-t*t)*sin(PI*v);
      return hatTransform(p);
    },0x246246,PINE,1,false);
  }

  hollyLeaf([.30,.155,.45],[.24,.18,-.035],.078);
  hollyLeaf([.30,.155,.45],[.065,.265,-.01],.073);
  hollyLeaf([.30,.155,.45],[.265,-.035,-.07],.068);

  for (const p of [
    [.28,.16,.481],[.35,.175,.47],[.315,.223,.463]
  ]) {
    ball(hatTransform(p),.046,0xd42532,STONE,{nu:20,nv:12});
  }

  // ---------------------------------------------------------------------------
  // Snow-laden fir trees
  // ---------------------------------------------------------------------------

  function firTree(x,z,height,radius,detail = true) {
    const ground = terrain(x,z);
    const phase = random()*TAU;
    const layers = detail ? 8 : 5;
    const sides = detail ? 64 : 18;

    tube([x,ground-.05,z],[x,ground+height*.88,z],
      radius*.115,radius*.043,0x654533,WOOD,detail?16:8);

    for (let k = 0; k < layers; k++) {
      const t = k/(layers-1);
      const y = ground+height*(.125+.755*t);
      const r = radius*pow(1-.865*t,.83);
      const h = height*(.315-.155*t);
      const angle = phase+k*1.913;
      const lobes = detail ? 10-k%3 : 6;

      function layer(u,v,snow) {
        const a = TAU*u;
        const wave = cos(lobes*a+angle);
        const small = sin(a*17+angle*3)*.028+sin(a*7-angle)*.035;
        const edge = 1+.105*wave+small;
        const drop = (.5+.5*wave)*.065*height/(1+t*2);
        const q = snow ? .095+.905*v : v;
        const rr = r*pow(max(.0001,1-q),1.18)*
          (1+(edge-1)*pow(1-q,.6));
        const snowLip = snow ? r*.035*sin(PI*min(1,v*5)) : 0;
        const radial = rr*(snow ? 1.015 : 1)+snowLip;

        return [
          x+radial*sin(a)+.025*t*sin(phase),
          y+h*q-drop*pow(1-q,2)+(snow ? height*.018 : 0),
          z+radial*cos(a)+.025*t*cos(phase)
        ];
      }

      surface(sides,detail?12:5,(u,v) => layer(u,v,false),
        k%2 ? 0x17483f : 0x205346,PINE,
        (u,v) => .56+.44*v);

      surface(sides,detail?12:5,(u,v) => layer(u,v,true),
        detail ? 0xe1edf9 : 0xc8dceb,SNOW,
        (u,v) => .78+.22*v);

      if (detail) {
        for (let j = 0; j < lobes; j++) {
          const a = (TAU*j-angle)/lobes;
          const p = layer(a/TAU,.038,true);
          const size = r*(.085+random()*.045);

          sphere(p,[size*1.05,size*.42,size],
            0xe8f3ff,SNOW,{
              nu:14,nv:8,roughness:.08,
              ao:.9
            });
        }

        // Dark, overlapping boughs underneath the snow.
        for (let j = 0; j < lobes; j++) {
          const a = (TAU*j-angle)/lobes+.025;
          const start = [
            x+r*.23*sin(a),y+h*.29,z+r*.23*cos(a)
          ];
          const end = layer(a/TAU,.012,false);
          const side = [cos(a),0,-sin(a)];

          for (let m = -1; m <= 1; m++) {
            const tip = add(end,mul(side,m*r*.065));
            tip[1] -= .026*abs(m);
            tube(start,tip,r*.083,.006,0x1b493e,PINE,7,.74);
          }
        }
      }
    }

    if (detail) {
      sphere([x,ground+.055,z],
        [radius*.72,.155,radius*.63],0xe3effb,SNOW,{
          nu:36,nv:14,roughness:.11
        });
    }
  }

  firTree(-2.27,-1.18,3.96,1.035,true);

  // A distant forest encircles the entire scene.
  for (let i = 0; i < 68; i++) {
    const a = TAU*(i+random()*.7)/68;
    const r = 10.7+random()*9.5;
    const h = 1.45+random()*3.35;
    firTree(r*sin(a),r*cos(a),h,h*(.185+random()*.075),false);
  }

  // Small drifts around the snowman's base.
  for (let i = 0; i < 18; i++) {
    const a = random()*TAU;
    const r = 1.0+random()*.48;
    const x = sin(a)*r, z = cos(a)*r;
    const s = .075+random()*.17;
    sphere([x,terrain(x,z)+.012,z],
      [s*1.5,s*.33,s],0xeaf4ff,SNOW,{
        nu:18,nv:10,roughness:.105
      });
  }

  // ---------------------------------------------------------------------------
  // Brass and iron lantern
  // ---------------------------------------------------------------------------

  const lanternX = 1.63;
  const lanternZ = .87;
  const lanternY = terrain(lanternX,lanternZ)+.015;
  const lanternLight = [lanternX,lanternY+.43,lanternZ];
  const iron = 0x343039;
  const brass = 0xb07837;

  function lamp(x,y,z) {
    return [lanternX+x,lanternY+y,lanternZ+z];
  }

  const lampOrigin = lamp(0,0,0);

  lathe(lampOrigin,[
    [0,0],[.245,0],[.265,.025],[.267,.069],
    [.244,.093],[.225,.111],[.222,.147],[0,.147]
  ],iron,METAL,p=>p,8);

  lathe(lampOrigin,[
    [.225,.097],[.231,.105],[.231,.126],[.221,.135]
  ],brass,METAL,p=>p,8);

  lathe(lampOrigin,[
    [.173,.145],[.19,.19],[.189,.56],[.164,.612]
  ],0xffac42,GLASS,p=>p,8);

  for (let i = 0; i < 8; i++) {
    const a = TAU*i/8;
    const x = sin(a)*.201, z = cos(a)*.201;
    tube(lamp(x,.132,z),lamp(x,.616,z),
      .018,.015,iron,METAL,10);
  }

  for (let i = 0; i < 4; i++) {
    const a = TAU*i/4;
    const b = a+PI/4;
    const c = a-PI/4;
    tube(
      lamp(.2*sin(b),.162,.2*cos(b)),
      lamp(.2*sin(c),.586,.2*cos(c)),
      .008,.008,brass,METAL,8
    );
  }

  lathe(lampOrigin,[
    [0,.588],[.236,.588],[.259,.608],[.26,.637],
    [.232,.654],[.132,.764],[.105,.778],
    [.106,.817],[.088,.835],[0,.835]
  ],iron,METAL,p=>p,8);

  torus(lamp(0,.646,0),.238,.009,brass,METAL,p=>p,32);
  torus(lamp(0,.805,0),.105,.01,brass,METAL,p=>p,24);

  lathe(lampOrigin,[
    [.238,.65],[.225,.672],[.133,.778],
    [.104,.787]
  ],0xe6f1fa,SNOW,p=>p,8);

  const handle = [];
  for (let i = 0; i <= 22; i++) {
    const a = PI*i/22;
    handle.push(lamp(.242*cos(a),.68+.39*sin(a),-.01));
  }
  curvedTube(handle,.014,iron,METAL,9);

  for (const s of [-1,1]) {
    ball(lamp(s*.239,.68,-.01),.033,brass,METAL,{
      nu:14,nv:10
    });
  }

  sphere(lamp(0,.377,0),[.058,.145,.058],0xffdc80,FLAME,{
    nu:20,nv:14
  });

  for (let i = 0; i < 7; i++) {
    const a = random()*TAU;
    const r = .23+random()*.15;
    sphere(lamp(r*sin(a),.013,r*cos(a)),
      [.1+random()*.09,.045+random()*.034,.11],
      0xe8f1fb,SNOW,{nu:18,nv:10,roughness:.08});
  }

  // ---------------------------------------------------------------------------
  // Upload static geometry
  // ---------------------------------------------------------------------------

  const sceneVAO = gl.createVertexArray();
  gl.bindVertexArray(sceneVAO);

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);

  const stride = 11*4;
  for (const [location,size,offset] of [
    [0,3,0],[1,3,3],[2,3,6],[3,1,9],[4,1,10]
  ]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,stride,offset*4);
  }

  const indexCount = indices.length;
  vertices.length = 0;
  indices.length = 0;
  gl.bindVertexArray(null);

  // ---------------------------------------------------------------------------
  // Directional shadow map
  // ---------------------------------------------------------------------------

  const sun = unit([-.72,1.15,.76]);
  const lightTarget = [0,1.75,0];
  const lightEye = add(lightTarget,mul(sun,12));
  const lightVP = matrixMultiply(
    ortho(5.8,.1,25),
    lookAt(lightEye,lightTarget)
  );

  const shadowSize = min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shadowTexture = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
  gl.texImage2D(
    gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,
    shadowSize,shadowSize,0,
    gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null
  );
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);

  const shadowFBO = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFBO);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTexture,0
  );
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);

  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error("Shadow framebuffer is incomplete.");
  }

  gl.viewport(0,0,shadowSize,shadowSize);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.1,2.0);
  gl.useProgram(shadowProgram);
  gl.uniformMatrix4fv(uniform(shadowProgram,"uLightVP"),false,lightVP);
  gl.bindVertexArray(sceneVAO);
  gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);
  gl.bindVertexArray(null);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);

  // ---------------------------------------------------------------------------
  // Falling snow
  // ---------------------------------------------------------------------------

  const snowProgram = program(
    `#version 300 es
    precision highp float;

    layout(location=0) in vec4 aSeed;
    uniform mat4 uVP;
    uniform float uTime, uScale;
    out float vAlpha;

    void main() {
      float phase = aSeed.w*61.0;
      vec3 p = aSeed.xyz;
      p.y = mod(p.y-uTime*(.13+.19*aSeed.w),8.5)-.18;
      p.x += .28*sin(uTime*.42+phase+p.y*.55);
      p.z += .17*cos(uTime*.31+phase);

      vec4 clip = uVP*vec4(p,1.0);
      gl_Position = clip;
      float size = (.008+.018*aSeed.w)*uScale/max(clip.w,.1);
      gl_PointSize = clamp(size,1.1,8.0);
      vAlpha = (.32+.53*aSeed.w)*
               smoothstep(.02,.42,p.y)*
               smoothstep(.8,2.5,clip.w);
    }`,
    `#version 300 es
    precision highp float;
    in float vAlpha;
    out vec4 fragColor;

    void main() {
      float r = length(gl_PointCoord-.5)*2.0;
      float alpha = (1.0-smoothstep(.17,1.0,r))*vAlpha;
      fragColor = vec4(.94,.975,1.0,alpha);
    }`
  );

  const flakeCount = 1200;
  const flakes = new Float32Array(flakeCount*4);

  for (let i = 0; i < flakeCount; i++) {
    flakes[i*4] = (random()-.5)*19;
    flakes[i*4+1] = random()*8.5;
    flakes[i*4+2] = (random()-.5)*19;
    flakes[i*4+3] = random();
  }

  const snowVAO = gl.createVertexArray();
  gl.bindVertexArray(snowVAO);
  const snowBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,snowBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,flakes,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);

  // ---------------------------------------------------------------------------
  // Soft lantern glow, rendered as a depth-tested billboard
  // ---------------------------------------------------------------------------

  const glowProgram = program(
    `#version 300 es
    precision highp float;

    uniform mat4 uVP;
    uniform vec3 uCenter, uRight, uUp;
    out vec2 vUV;

    void main() {
      vec2 corners[6] = vec2[6](
        vec2(-1,-1),vec2(1,-1),vec2(-1,1),
        vec2(-1,1),vec2(1,-1),vec2(1,1)
      );
      vec2 q = corners[gl_VertexID];
      vUV = q;
      vec3 p = uCenter+.68*(q.x*uRight+q.y*uUp);
      gl_Position = uVP*vec4(p,1.0);
    }`,
    `#version 300 es
    precision highp float;

    in vec2 vUV;
    uniform float uTime;
    out vec4 fragColor;

    void main() {
      float r = length(vUV);
      float glow = exp(-5.5*r*r)*.21+exp(-21.0*r*r)*.17;
      glow *= 1.0-smoothstep(.65,1.0,r);
      glow *= 1.0+.035*sin(uTime*5.3);
      fragColor = vec4(vec3(1.0,.45,.105)*glow,1.0);
    }`
  );

  // ---------------------------------------------------------------------------
  // Orbit camera and input
  // ---------------------------------------------------------------------------

  let yaw = .255;
  let pitch = .135;
  let zoom = 1;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetZoom = zoom;
  let dragging = false;
  let pointerId = null;
  let lastX = 0, lastY = 0;

  canvas.addEventListener("pointerdown",e => {
    if (dragging || (e.pointerType === "mouse" && e.button !== 0)) return;
    dragging = true;
    pointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove",e => {
    if (!dragging || e.pointerId !== pointerId) return;

    const sensitivity = 4.5/min(canvas.clientWidth,canvas.clientHeight);
    targetYaw -= (e.clientX-lastX)*sensitivity;
    targetPitch = clamp(
      targetPitch+(e.clientY-lastY)*sensitivity,
      .015,1.32
    );
    lastX = e.clientX;
    lastY = e.clientY;
  });

  function endDrag(e) {
    if (e.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("pointerup",endDrag);
  canvas.addEventListener("pointercancel",endDrag);
  canvas.addEventListener("lostpointercapture",endDrag);

  canvas.addEventListener("wheel",e => {
    e.preventDefault();
    const delta = e.deltaY*(e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 300 : 1);
    targetZoom = clamp(targetZoom*Math.exp(delta*.001),.54,2.15);
  },{passive:false});

  canvas.addEventListener("dblclick",() => {
    targetYaw = .255;
    targetPitch = .135;
    targetZoom = 1;
  });

  function resize() {
    const dpr = min(window.devicePixelRatio || 1,2);
    const width = max(1,Math.round(canvas.clientWidth*dpr));
    const height = max(1,Math.round(canvas.clientHeight*dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  window.addEventListener("resize",resize);
  resize();

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  const emptyVAO = gl.createVertexArray();
  const cameraTarget = [-.12,2.205,0];

  function locations(p,names) {
    return Object.fromEntries(names.map(name => [name,uniform(p,name)]));
  }

  const skyU = locations(skyProgram,[
    "uForward","uRight","uUp","uLens"
  ]);

  const sceneU = locations(sceneProgram,[
    "uVP","uLightVP","uEye","uSun","uLantern","uShadow","uTime"
  ]);

  const snowU = locations(snowProgram,[
    "uVP","uScale","uTime"
  ]);

  const glowU = locations(glowProgram,[
    "uVP","uCenter","uRight","uUp","uTime"
  ]);

  gl.useProgram(sceneProgram);
  gl.uniformMatrix4fv(sceneU.uLightVP,false,lightVP);
  gl.uniform3fv(sceneU.uSun,sun);
  gl.uniform3fv(sceneU.uLantern,lanternLight);
  gl.uniform1i(sceneU.uShadow,0);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,shadowTexture);

  let previousTime = performance.now();

  function render(now) {
    resize();

    const time = now*.001;
    const dt = min(.1,(now-previousTime)*.001);
    previousTime = now;

    const smoothing = 1-Math.exp(-15*dt);
    yaw = mix(yaw,targetYaw,smoothing);
    pitch = mix(pitch,targetPitch,smoothing);
    zoom = mix(zoom,targetZoom,smoothing);

    const aspect = canvas.width/canvas.height;
    const fov = 35*PI/180;
    const halfTan = Math.tan(fov*.5);
    const framing = max(1,.96/aspect);
    const distance = 8.83*framing*zoom;

    const direction = [
      sin(yaw)*cos(pitch),
      sin(pitch),
      cos(yaw)*cos(pitch)
    ];

    const eye = add(cameraTarget,mul(direction,distance));
    const forward = unit(sub(cameraTarget,eye));
    const right = unit(cross(forward,up));
    const cameraUp = cross(right,forward);
    const view = lookAt(eye,cameraTarget);
    const projection = perspective(fov,aspect,.055,100);
    const vp = matrixMultiply(projection,view);

    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(.7,.81,.95,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

    // Sky.
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(false);
    gl.bindVertexArray(emptyVAO);
    gl.useProgram(skyProgram);
    gl.uniform3fv(skyU.uForward,forward);
    gl.uniform3fv(skyU.uRight,right);
    gl.uniform3fv(skyU.uUp,cameraUp);
    gl.uniform2f(skyU.uLens,halfTan*aspect,halfTan);
    gl.drawArrays(gl.TRIANGLES,0,3);

    // Opaque geometry.
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.useProgram(sceneProgram);
    gl.uniformMatrix4fv(sceneU.uVP,false,vp);
    gl.uniform3fv(sceneU.uEye,eye);
    gl.uniform1f(sceneU.uTime,time);
    gl.bindVertexArray(sceneVAO);
    gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);

    // Warm atmospheric glow.
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(glowProgram);
    gl.bindVertexArray(emptyVAO);
    gl.uniformMatrix4fv(glowU.uVP,false,vp);
    gl.uniform3fv(glowU.uCenter,
      add(lanternLight,mul(unit(sub(eye,lanternLight)),.235)));
    gl.uniform3fv(glowU.uRight,right);
    gl.uniform3fv(glowU.uUp,cameraUp);
    gl.uniform1f(glowU.uTime,time);
    gl.drawArrays(gl.TRIANGLES,0,6);

    // Snowflakes.
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(snowProgram);
    gl.uniformMatrix4fv(snowU.uVP,false,vp);
    gl.uniform1f(snowU.uTime,time);
    gl.uniform1f(snowU.uScale,canvas.height/(2*halfTan));
    gl.bindVertexArray(snowVAO);
    gl.drawArrays(gl.POINTS,0,flakeCount);

    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
