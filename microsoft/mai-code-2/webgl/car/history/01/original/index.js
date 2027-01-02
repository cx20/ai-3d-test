(() => {
  "use strict";

  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  if (!gl) return;

  const vs = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPosition;
  layout(location=1) in vec3 aNormal;
  uniform mat4 uViewProjection;
  uniform mat4 uModel;
  uniform mat3 uNormalMatrix;
  out vec3 vWorld;
  out vec3 vNormal;
  void main() {
    vec4 p = uModel * vec4(aPosition, 1.0);
    vWorld = p.xyz;
    vNormal = normalize(uNormalMatrix * aNormal);
    gl_Position = uViewProjection * p;
  }`;

  const fs = `#version 300 es
  precision highp float;
  in vec3 vWorld;
  in vec3 vNormal;
  uniform vec3 uColor;
  uniform vec3 uCamera;
  uniform float uRoughness;
  uniform float uMetallic;
  uniform float uEmission;
  uniform float uAlpha;
  uniform float uUnlit;
  out vec4 outColor;

  vec3 environment(vec3 r) {
    vec3 horizon = vec3(0.62, 0.69, 0.75);
    vec3 sky = vec3(0.34, 0.46, 0.58);
    vec3 ground = vec3(0.24, 0.25, 0.26);
    vec3 c = mix(ground, horizon, smoothstep(-0.15, 0.22, r.y));
    return mix(c, sky, smoothstep(0.25, 0.9, r.y));
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCamera - vWorld);
    if (dot(N, V) < 0.0) N = -N;

    if (uUnlit > 0.5) {
      outColor = vec4(uColor, uAlpha);
      return;
    }

    vec3 L = normalize(vec3(-0.45, 0.85, 0.55));
    vec3 H = normalize(L + V);
    float ndl = max(dot(N, L), 0.0);
    float ndv = max(dot(N, V), 0.0);
    float ndh = max(dot(N, H), 0.0);

    float gloss = mix(230.0, 12.0, uRoughness);
    float spec = pow(ndh, gloss) * mix(0.7, 1.35, uMetallic);
    float fresnel = pow(1.0 - ndv, 5.0);
    vec3 reflected = environment(reflect(-V, N));

    vec3 diffuse = uColor * (0.24 + ndl * 0.72);
    vec3 sheen = mix(vec3(1.0), uColor, uMetallic);
    vec3 color = diffuse + sheen * spec;
    color += reflected * (0.08 + 0.52 * fresnel + 0.18 * uMetallic);
    color += uColor * uEmission;
    color = color / (color + vec3(0.72));
    color = pow(color, vec3(1.0 / 2.2));

    outColor = vec4(color, uAlpha);
  }`;

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(result));
    }
    return result;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  const uniform = {};
  for (const name of [
    "uViewProjection", "uModel", "uNormalMatrix", "uColor",
    "uCamera", "uRoughness", "uMetallic", "uEmission",
    "uAlpha", "uUnlit"
  ]) {
    uniform[name] = gl.getUniformLocation(program, name);
  }

  function meshData(positions, normals, indices) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    function buffer(location, values) {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
    }

    buffer(0, positions);
    buffer(1, normals);

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    return { vao, count: indices.length };
  }

  function smoothMesh(positions, indices) {
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i] * 3;
      const ib = indices[i + 1] * 3;
      const ic = indices[i + 2] * 3;
      const ux = positions[ib] - positions[ia];
      const uy = positions[ib + 1] - positions[ia + 1];
      const uz = positions[ib + 2] - positions[ia + 2];
      const vx = positions[ic] - positions[ia];
      const vy = positions[ic + 1] - positions[ia + 1];
      const vz = positions[ic + 2] - positions[ia + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      for (const p of [ia, ib, ic]) {
        normals[p] += nx;
        normals[p + 1] += ny;
        normals[p + 2] += nz;
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }
    return meshData(positions, normals, indices);
  }

  function loft(sections, sides = 40) {
    const p = [];
    const n = [];
    const idx = [];

    sections.forEach((s, j) => {
      for (let i = 0; i <= sides; i++) {
        const a = Math.PI * 2 * i / sides;
        const co = Math.cos(a);
        const si = Math.sin(a);
        const exponent = 1 / (s.shape || 2.4);
        p.push(
          s.x,
          s.cy + s.h * Math.sign(si) * Math.pow(Math.abs(si), exponent),
          s.w * Math.sign(co) * Math.pow(Math.abs(co), exponent)
        );
      }
    });

    for (let j = 0; j < sections.length - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = j * (sides + 1) + i;
        const b = a + sides + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }

    const temporary = smoothMesh(p, idx);
    gl.deleteVertexArray(temporary.vao);
    return smoothMesh(p, idx);
  }

  function sphere(lat = 20, lon = 32) {
    const p = [], n = [], idx = [];
    for (let y = 0; y <= lat; y++) {
      const v = Math.PI * y / lat;
      for (let x = 0; x <= lon; x++) {
        const u = Math.PI * 2 * x / lon;
        const nx = Math.sin(v) * Math.cos(u);
        const ny = Math.cos(v);
        const nz = Math.sin(v) * Math.sin(u);
        p.push(nx, ny, nz);
        n.push(nx, ny, nz);
      }
    }
    for (let y = 0; y < lat; y++) {
      for (let x = 0; x < lon; x++) {
        const a = y * (lon + 1) + x;
        idx.push(a, a + 1, a + lon + 1, a + 1, a + lon + 2, a + lon + 1);
      }
    }
    return meshData(p, n, idx);
  }

  function cylinder(sides = 40) {
    const p = [], n = [], idx = [];
    for (let i = 0; i <= sides; i++) {
      const a = Math.PI * 2 * i / sides;
      const x = Math.cos(a), y = Math.sin(a);
      p.push(x, y, -0.5, x, y, 0.5);
      n.push(x, y, 0, x, y, 0);
    }
    for (let i = 0; i < sides; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    for (const z of [-0.5, 0.5]) {
      const center = p.length / 3;
      p.push(0, 0, z);
      n.push(0, 0, Math.sign(z));
      for (let i = 0; i <= sides; i++) {
        const a = Math.PI * 2 * i / sides;
        p.push(Math.cos(a), Math.sin(a), z);
        n.push(0, 0, Math.sign(z));
      }
      for (let i = 0; i < sides; i++) {
        if (z > 0) idx.push(center, center + i + 1, center + i + 2);
        else idx.push(center, center + i + 2, center + i + 1);
      }
    }
    return meshData(p, n, idx);
  }

  function torus(radial = 24, tubular = 12) {
    const p = [], n = [], idx = [];
    for (let i = 0; i <= radial; i++) {
      const u = Math.PI * 2 * i / radial;
      for (let j = 0; j <= tubular; j++) {
        const v = Math.PI * 2 * j / tubular;
        const major = 0.35 + 0.1 * Math.cos(v);
        p.push(major * Math.cos(u), major * Math.sin(u), 0.1 * Math.sin(v));
        n.push(Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v));
      }
    }
    for (let i = 0; i < radial; i++) {
      for (let j = 0; j < tubular; j++) {
        const a = i * (tubular + 1) + j;
        idx.push(a, a + tubular + 1, a + 1, a + 1, a + tubular + 1, a + tubular + 2);
      }
    }
    return meshData(p, n, idx);
  }

  function box() {
    const p = [], n = [], idx = [];
    const faces = [
      [[1,0,0], [[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]],
      [[-1,0,0], [[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]]],
      [[0,1,0], [[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]]],
      [[0,-1,0], [[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]]],
      [[0,0,1], [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],
      [[0,0,-1], [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]]
    ];
    faces.forEach(([normal, vertices]) => {
      const base = p.length / 3;
      for (const v of vertices) {
        p.push(...v);
        n.push(...normal);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return meshData(p, n, idx);
  }

  function groundMesh() {
    return meshData(
      [-30, 0, -30, 30, 0, -30, 30, 0, 30, -30, 0, 30],
      [0,1,0, 0,1,0, 0,1,0, 0,1,0],
      [0,2,1, 0,3,2]
    );
  }

  function disk(segments = 48) {
    const p = [0, 0, 0], n = [0, 1, 0], idx = [];
    for (let i = 0; i <= segments; i++) {
      const a = Math.PI * 2 * i / segments;
      p.push(Math.cos(a), 0, Math.sin(a));
      n.push(0, 1, 0);
    }
    for (let i = 1; i <= segments; i++) idx.push(0, i, i + 1);
    return meshData(p, n, idx);
  }

  function identity() {
    return new Float32Array([
      1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1
    ]);
  }

  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f/aspect,0,0,0,
      0,f,0,0,
      0,0,(far+near)*nf,-1,
      0,0,2*far*near*nf,0
    ]);
  }

  function normalize(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function cross(a, b) {
    return [
      a[1]*b[2]-a[2]*b[1],
      a[2]*b[0]-a[0]*b[2],
      a[0]*b[1]-a[1]*b[0]
    ];
  }

  function dot(a, b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  }

  function lookAt(eye, target) {
    const z = normalize([eye[0]-target[0], eye[1]-target[1], eye[2]-target[2]]);
    const x = normalize(cross([0,1,0], z));
    const y = cross(z, x);
    return new Float32Array([
      x[0],y[0],z[0],0,
      x[1],y[1],z[1],0,
      x[2],y[2],z[2],0,
      -dot(x, eye),-dot(y, eye),-dot(z, eye),1
    ]);
  }

  function compose(position = [0,0,0], scale = [1,1,1]) {
    return new Float32Array([
      scale[0],0,0,0,
      0,scale[1],0,0,
      0,0,scale[2],0,
      position[0],position[1],position[2],1
    ]);
  }

  function between(a, b, thickness, depth) {
    const d = normalize([b[0]-a[0], b[1]-a[1], b[2]-a[2]]);
    let y = cross([0,0,1], d);
    if (Math.hypot(...y) < 0.01) y = [0,1,0];
    y = normalize(y);
    const z = normalize(cross(d, y));
    const length = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    return new Float32Array([
      d[0]*length,d[1]*length,d[2]*length,0,
      y[0]*thickness,y[1]*thickness,y[2]*thickness,0,
      z[0]*depth,z[1]*depth,z[2]*depth,0,
      (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,1
    ]);
  }

  function inverse(a) {
    const out = new Float32Array(16);
    const m = a;
    const b00 = m[0]*m[5]-m[1]*m[4];
    const b01 = m[0]*m[6]-m[2]*m[4];
    const b02 = m[0]*m[7]-m[3]*m[4];
    const b03 = m[1]*m[6]-m[2]*m[5];
    const b04 = m[1]*m[7]-m[3]*m[5];
    const b05 = m[2]*m[7]-m[3]*m[6];
    const b06 = m[8]*m[13]-m[9]*m[12];
    const b07 = m[8]*m[14]-m[10]*m[12];
    const b08 = m[8]*m[15]-m[11]*m[12];
    const b09 = m[9]*m[14]-m[10]*m[13];
    const b10 = m[9]*m[15]-m[11]*m[13];
    const b11 = m[10]*m[15]-m[11]*m[14];
    let det = b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;
    if (!det) return identity();
    det = 1 / det;
    out[0]=(m[5]*b11-m[6]*b10+m[7]*b09)*det;
    out[1]=(-m[1]*b11+m[2]*b10-m[3]*b09)*det;
    out[2]=(m[13]*b05-m[14]*b04+m[15]*b03)*det;
    out[3]=(-m[9]*b05+m[10]*b04-m[11]*b03)*det;
    out[4]=(-m[4]*b11+m[6]*b08-m[7]*b07)*det;
    out[5]=(m[0]*b11-m[2]*b08+m[3]*b07)*det;
    out[6]=(-m[12]*b05+m[14]*b02-m[15]*b01)*det;
    out[7]=(m[8]*b05-m[10]*b02+m[11]*b01)*det;
    out[8]=(m[4]*b10-m[5]*b08+m[7]*b06)*det;
    out[9]=(-m[0]*b10+m[1]*b08-m[3]*b06)*det;
    out[10]=(m[12]*b04-m[13]*b02+m[15]*b00)*det;
    out[11]=(-m[8]*b04+m[9]*b02-m[11]*b00)*det;
    out[12]=(-m[4]*b09+m[5]*b07-m[6]*b06)*det;
    out[13]=(m[0]*b09-m[1]*b07+m[2]*b06)*det;
    out[14]=(-m[12]*b03+m[13]*b01-m[14]*b00)*det;
    out[15]=(m[8]*b03-m[9]*b01+m[10]*b00)*det;
    return out;
  }

  function normalMatrix(m) {
    const inv = inverse(m);
    return new Float32Array([
      inv[0],inv[4],inv[8],
      inv[1],inv[5],inv[9],
      inv[2],inv[6],inv[10]
    ]);
  }

  const geometry = {
    sphere: sphere(),
    cylinder: cylinder(),
    torus: torus(),
    box: box(),
    ground: groundMesh(),
    disk: disk(),
    body: loft([
      {x:-2.02,w:.16,cy:.67,h:.19},
      {x:-1.92,w:.66,cy:.68,h:.27},
      {x:-1.58,w:.88,cy:.70,h:.33},
      {x:-.72,w:.94,cy:.70,h:.35},
      {x:.45,w:.93,cy:.70,h:.34},
      {x:1.38,w:.86,cy:.69,h:.31},
      {x:1.86,w:.69,cy:.66,h:.25},
      {x:2.06,w:.18,cy:.64,h:.18}
    ]),
    cabin: loft([
      {x:-1.36,w:.06,cy:1.00,h:.10},
      {x:-1.18,w:.66,cy:1.12,h:.26},
      {x:-.72,w:.75,cy:1.27,h:.42},
      {x:.30,w:.72,cy:1.30,h:.45},
      {x:.76,w:.65,cy:1.20,h:.34},
      {x:1.18,w:.08,cy:1.00,h:.08}
    ]),
    roof: loft([
      {x:-.78,w:.61,cy:1.61,h:.08,shape:3.0},
      {x:-.52,w:.67,cy:1.67,h:.09,shape:3.0},
      {x:.28,w:.65,cy:1.69,h:.08,shape:3.0},
      {x:.61,w:.56,cy:1.56,h:.08,shape:3.0}
    ])
  };

  const paint = {
    color: [0.72, 0.035, 0.025],
    roughness: 0.16,
    metallic: 0.72,
    emission: 0,
    alpha: 1,
    unlit: 0
  };

  const glass = {
    color: [0.018, 0.055, 0.075],
    roughness: 0.08,
    metallic: 0.58,
    emission: 0,
    alpha: 1,
    unlit: 0
  };

  const rubber = {
    color: [0.018, 0.02, 0.022],
    roughness: 0.83,
    metallic: 0,
    emission: 0,
    alpha: 1,
    unlit: 0
  };

  const darkMetal = {
    color: [0.10, 0.115, 0.13],
    roughness: 0.31,
    metallic: 0.8,
    emission: 0,
    alpha: 1,
    unlit: 0
  };

  const chrome = {
    color: [0.73, 0.78, 0.82],
    roughness: 0.12,
    metallic: 0.95,
    emission: 0,
    alpha: 1,
    unlit: 0
  };

  const opaque = [];
  const shadows = [];

  function add(mesh, transform, material) {
    opaque.push({ mesh, transform, material });
  }

  add(geometry.ground, compose([0,-0.006,0]), {
    color: [0.22,0.24,0.25], roughness: 0.92, metallic: 0,
    emission: 0, alpha: 1, unlit: 0
  });

  add(geometry.body, identity(), paint);
  add(geometry.cabin, identity(), glass);
  add(geometry.roof, identity(), paint);

  for (const side of [-1, 1]) {
    add(geometry.box, compose([-.05,.48,side*.76],[3.35,.12,.09]), paint);
    add(geometry.box, compose([.02,.57,side*.87],[1.72,.045,.025]), darkMetal);

    add(geometry.box, between(
      [-.67,.98,side*.69],[-.77,1.65,side*.61],.065,.10
    ), paint);
    add(geometry.box, between(
      [.70,.99,side*.68],[.40,1.68,side*.63],.075,.10
    ), paint);

    add(geometry.box, compose([.93,1.08,side*.78],[.29,.16,.18]), paint);
    add(geometry.sphere, compose([1.02,1.10,side*.89],[.13,.055,.11]), darkMetal);

    add(geometry.sphere, compose([1.94,.80,side*.55],[.075,.105,.19]), {
      color: [.75,.86,.94], roughness: .08, metallic: .25,
      emission: 1.8, alpha: 1, unlit: 0
    });
    add(geometry.sphere, compose([-1.94,.79,side*.53],[.06,.10,.19]), {
      color: [.65,.015,.008], roughness: .15, metallic: .1,
      emission: 1.35, alpha: 1, unlit: 0
    });
  }

  add(geometry.box, compose([1.98,.52,0],[.10,.17,1.03]), darkMetal);
  add(geometry.box, compose([2.035,.56,0],[.035,.075,.62]), chrome);
  add(geometry.box, compose([-2.00,.49,0],[.09,.14,1.04]), darkMetal);

  for (let i = -4; i <= 4; i++) {
    add(geometry.box, compose([2.025,.66,i*.058],[.025,.13,.018]), darkMetal);
  }

  for (const x of [-1.32, 1.34]) {
    for (const side of [-1, 1]) {
      const z = side * .84;
      add(geometry.torus, compose([x,.455,z]), rubber);
      add(geometry.cylinder, compose([x,.455,z],[.45,.45,.20]), rubber);

      const faceZ = side * .957;
      add(geometry.cylinder, compose([x,.455,faceZ],[.285,.285,.035]), darkMetal);
      add(geometry.cylinder, compose([x,.455,faceZ+side*.025],[.225,.225,.025]), chrome);
      add(geometry.cylinder, compose([x,.455,faceZ+side*.055],[.205,.205,.016]), {
        color: [.028,.03,.032], roughness: .38, metallic: .72,
        emission: 0, alpha: 1, unlit: 0
      });

      for (let s = 0; s < 5; s++) {
        const a = Math.PI * 2 * s / 5;
        const center = [x,.455,faceZ+side*.075];
        const end = [
          x + Math.cos(a) * .20,
          .455 + Math.sin(a) * .20,
          faceZ + side*.075
        ];
        add(geometry.box, between(center, end, .055, .045), chrome);
      }
      add(geometry.cylinder, compose([x,.455,faceZ+side*.09],[.065,.065,.06]), chrome);

      for (let s = 0; s < 18; s++) {
        const a = Math.PI * 2 * s / 18;
        const y = .455 + Math.sin(a) * .43;
        const xx = x + Math.cos(a) * .43;
        add(geometry.box, compose([xx,y,z],[.035,.035,.23]), rubber);
      }
    }
  }

  add(geometry.box, compose([.25,.91,.957],[.055,.055,.025]), chrome);
  add(geometry.box, compose([-.65,.91,.957],[.055,.055,.025]), chrome);
  add(geometry.box, compose([-.05,1.685,0],[1.25,.025,.035]), {
    color: [.84,.84,.82], roughness: .16, metallic: .78,
    emission: 0, alpha: 1, unlit: 0
  });

  shadows.push({
    mesh: geometry.disk,
    transform: compose([0,.004,0],[1.95,.0,1.05]),
    material: {
      color: [0.025,0.028,0.03], roughness: 1, metallic: 0,
      emission: 0, alpha: .34, unlit: 1
    }
  });

  for (const x of [-1.32, 1.34]) {
    for (const z of [-.84,.84]) {
      shadows.push({
        mesh: geometry.disk,
        transform: compose([x,.006,z],[.42,.0,.24]),
        material: {
          color: [0.01,0.012,0.014], roughness: 1, metallic: 0,
          emission: 0, alpha: .52, unlit: 1
        }
      });
    }
  }

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(program);

  let yaw = 0.78;
  let pitch = 0.38;
  let zoom = 1;
  let frame = 0;
  let pointer = null;
  let camera = [0,0,0];

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render() {
    frame = 0;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    const width = Math.max(1, Math.round(innerWidth * dpr));
    const height = Math.max(1, Math.round(innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const aspect = width / height;
    const fit = Math.max(7.2, 5.1 / aspect);
    const distance = fit * zoom;
    const target = [0,.72,0];
    camera = [
      target[0] + Math.cos(pitch) * Math.cos(yaw) * distance,
      target[1] + Math.sin(pitch) * distance,
      target[2] + Math.cos(pitch) * Math.sin(yaw) * distance
    ];

    const vp = multiply(
      perspective(38 * Math.PI / 180, aspect, .1, 80),
      lookAt(camera, target)
    );

    gl.viewport(0, 0, width, height);
    gl.clearColor(.46,.50,.54,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniform.uViewProjection, false, vp);
    gl.uniform3fv(uniform.uCamera, camera);

    function draw(item) {
      gl.bindVertexArray(item.mesh.vao);
      gl.uniformMatrix4fv(uniform.uModel, false, item.transform);
      gl.uniformMatrix3fv(uniform.uNormalMatrix, false, normalMatrix(item.transform));
      const m = item.material;
      gl.uniform3fv(uniform.uColor, m.color);
      gl.uniform1f(uniform.uRoughness, m.roughness);
      gl.uniform1f(uniform.uMetallic, m.metallic);
      gl.uniform1f(uniform.uEmission, m.emission);
      gl.uniform1f(uniform.uAlpha, m.alpha);
      gl.uniform1f(uniform.uUnlit, m.unlit);
      gl.drawElements(gl.TRIANGLES, item.mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    gl.depthMask(true);
    for (const item of opaque) draw(item);

    gl.depthMask(false);
    for (const item of shadows) draw(item);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  canvas.addEventListener("pointerdown", event => {
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    yaw -= dx * .008;
    pitch = Math.max(.12, Math.min(1.28, pitch + dy * .006));
    schedule();
  });

  function endPointer(event) {
    if (pointer && pointer.id === event.pointerId) {
      pointer = null;
      canvas.style.cursor = "grab";
    }
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    zoom = Math.max(.68, Math.min(1.75, zoom * Math.exp(event.deltaY * .001)));
    schedule();
  }, { passive: false });

  canvas.addEventListener("contextmenu", event => event.preventDefault());
  addEventListener("resize", schedule);
  canvas.addEventListener("webglcontextrestored", schedule);
  canvas.style.cursor = "grab";
  canvas.style.touchAction = "none";

  schedule();
})();
