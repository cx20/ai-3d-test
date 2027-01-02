(async () => {
  "use strict";

  const canvas = document.getElementById("gpu");
  const fail = message => {
    const box = document.createElement("div");
    box.textContent = message;
    Object.assign(box.style, {
      position: "fixed",
      inset: "0",
      display: "grid",
      placeItems: "center",
      padding: "24px",
      boxSizing: "border-box",
      background: "#10151c",
      color: "#eaf0f7",
      font: "16px sans-serif",
      textAlign: "center"
    });
    document.body.appendChild(box);
  };

  if (!navigator.gpu) {
    fail("このブラウザーでは WebGPU を利用できません。WebGPU 対応ブラウザーとグラフィック機能を有効にしてください。");
    return;
  }

  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    fail("WebGPU アダプターを取得できませんでした。");
    return;
  }

  const device = await adapter.requestDevice();
  device.lost.then(info => fail(`WebGPU デバイスが失われました: ${info.message}`));

  Object.assign(document.documentElement.style, {
    width: "100%",
    height: "100%",
    margin: "0",
    overflow: "hidden",
    background: "#10151c"
  });
  Object.assign(document.body.style, {
    width: "100%",
    height: "100%",
    margin: "0",
    overflow: "hidden",
    background: "#10151c"
  });
  Object.assign(canvas.style, {
    display: "block",
    width: "100vw",
    height: "100vh",
    touchAction: "none",
    cursor: "grab"
  });

  const TAU = Math.PI * 2;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = v => {
    const d = Math.hypot(...v) || 1;
    return [v[0] / d, v[1] / d, v[2] / d];
  };

  class Mesh {
    constructor() {
      this.positions = [];
      this.normals = [];
      this.colors = [];
      this.gloss = [];
      this.indices = [];
    }

    append(points, faces, color, gloss) {
      const start = this.positions.length;
      const localNormals = points.map(() => [0, 0, 0]);

      for (const point of points) {
        this.positions.push(point);
        this.colors.push(color);
        this.gloss.push(gloss);
      }

      for (const face of faces) {
        if (face.some(i => !Number.isFinite(points[i]?.[0]))) continue;
        const a = points[face[0]];
        const b = points[face[1]];
        const c = points[face[2]];
        const n = cross(sub(b, a), sub(c, a));
        for (const i of face) localNormals[i] = add(localNormals[i], n);
        this.indices.push(
          start + face[0],
          start + face[1],
          start + face[2]
        );
      }

      for (const n of localNormals) this.normals.push(norm(n));
    }

    surface(uCount, vCount, wrapU, wrapV, fn, color, gloss) {
      const points = [];
      const faces = [];
      for (let u = 0; u < uCount; u++) {
        for (let v = 0; v < vCount; v++) {
          points.push(fn(u / (uCount - 1), v / vCount));
        }
      }

      const maxV = wrapV ? vCount - 1 : vCount - 2;
      const maxU = wrapU ? uCount - 1 : uCount - 2;
      for (let u = 0; u <= maxU; u++) {
        const un = wrapU ? (u + 1) % uCount : u + 1;
        for (let v = 0; v <= maxV; v++) {
          const vn = wrapV ? (v + 1) % vCount : v + 1;
          const a = u * vCount + v;
          const b = un * vCount + v;
          const c = un * vCount + vn;
          const d = u * vCount + vn;
          faces.push([a, b, c], [a, c, d]);
        }
      }
      this.append(points, faces, color, gloss);
    }

    loft(stations, count, color, gloss, exponent = 0.58) {
      const signedPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
      this.surface(
        stations.length,
        count,
        false,
        true,
        (u, v) => {
          const i = Math.min(stations.length - 2, Math.floor(u * (stations.length - 1)));
          const t = u * (stations.length - 1) - i;
          const a = stations[i];
          const b = stations[i + 1];
          const mix = (q, r) => q + (r - q) * t;
          const x = mix(a[0], b[0]);
          const width = mix(a[1], b[1]);
          const bottom = mix(a[2], b[2]);
          const top = mix(a[3], b[3]);
          const angle = v * TAU;
          return [
            x,
            (bottom + top) * 0.5 + (top - bottom) * 0.5 * signedPow(Math.sin(angle), exponent),
            width * signedPow(Math.cos(angle), exponent)
          ];
        },
        color,
        gloss
      );

      for (const end of [0, stations.length - 1]) {
        const station = stations[end];
        const center = [(station[0]), (station[2] + station[3]) * 0.5, 0];
        const points = [center];
        for (let i = 0; i < count; i++) {
          const angle = i / count * TAU;
          points.push([
            station[0],
            center[1] + (station[3] - station[2]) * 0.5 * signedPow(Math.sin(angle), exponent),
            station[1] * signedPow(Math.cos(angle), exponent)
          ]);
        }
        const faces = [];
        for (let i = 0; i < count; i++) {
          const a = 1 + i;
          const b = 1 + (i + 1) % count;
          faces.push(end ? [0, a, b] : [0, b, a]);
        }
        this.append(points, faces, color, gloss);
      }
    }

    ellipsoid(x, y, z, sx, sy, sz, color, gloss) {
      this.surface(
        18,
        32,
        false,
        true,
        (u, v) => {
          const p = (0.001 + u * 0.998) * Math.PI;
          const a = v * TAU;
          return [
            x + sx * Math.cos(p),
            y + sy * Math.sin(p) * Math.cos(a),
            z + sz * Math.sin(p) * Math.sin(a)
          ];
        },
        color,
        gloss
      );
    }

    box(x, y, z, sx, sy, sz, color, gloss, rz = 0) {
      const cs = Math.cos(rz);
      const sn = Math.sin(rz);
      const corners = [];
      for (const xx of [-0.5, 0.5]) {
        for (const yy of [-0.5, 0.5]) {
          for (const zz of [-0.5, 0.5]) {
            const px = xx * sx;
            const py = yy * sy;
            corners.push([
              x + px * cs - py * sn,
              y + px * sn + py * cs,
              z + zz * sz
            ]);
          }
        }
      }

      const faces = [
        [0, 2, 6, 4], [1, 5, 7, 3],
        [0, 1, 3, 2], [4, 6, 7, 5],
        [0, 4, 5, 1], [2, 3, 7, 6]
      ];
      for (const quadFace of faces) {
        this.append(
          quadFace.map(i => corners[i]),
          [[0, 1, 2], [0, 2, 3]],
          color,
          gloss
        );
      }
    }

    quad(points, color, gloss) {
      this.append(points, [[0, 1, 2], [0, 2, 3]], color, gloss);
    }

    latheZ(x, y, z, profile, color, gloss, segments = 48) {
      const points = [];
      const faces = [];
      const rings = profile.length;
      for (let i = 0; i < rings; i++) {
        const [radius, depth] = profile[i];
        for (let j = 0; j < segments; j++) {
          const a = j / segments * TAU;
          points.push([
            x + Math.cos(a) * radius,
            y + Math.sin(a) * radius,
            z + depth
          ]);
        }
      }

      for (let i = 0; i < rings; i++) {
        const ni = (i + 1) % rings;
        for (let j = 0; j < segments; j++) {
          const nj = (j + 1) % segments;
          const a = i * segments + j;
          const b = ni * segments + j;
          const c = ni * segments + nj;
          const d = i * segments + nj;
          faces.push([a, b, c], [a, c, d]);
        }
      }
      this.append(points, faces, color, gloss);
    }
  }

  const paint = [0.63, 0.045, 0.025];
  const paintDark = [0.20, 0.012, 0.010];
  const glass = [0.025, 0.075, 0.105];
  const rubber = [0.018, 0.020, 0.024];
  const alloy = [0.44, 0.49, 0.53];
  const black = [0.012, 0.017, 0.022];
  const chrome = [0.70, 0.74, 0.78];
  const mesh = new Mesh();

  mesh.loft([
    [-2.28, 0.48, 0.46, 0.80],
    [-2.13, 0.78, 0.40, 0.98],
    [-1.72, 0.88, 0.39, 1.04],
    [-1.20, 0.91, 0.39, 1.06],
    [0.95, 0.90, 0.40, 1.06],
    [1.62, 0.86, 0.41, 1.02],
    [2.08, 0.77, 0.47, 0.91],
    [2.28, 0.43, 0.52, 0.76]
  ], 40, paint, 0.95, 0.62);

  mesh.loft([
    [-1.48, 0.58, 0.94, 1.04],
    [-1.30, 0.79, 0.95, 1.30],
    [-0.88, 0.75, 0.97, 1.65],
    [0.28, 0.72, 0.99, 1.67],
    [0.65, 0.72, 1.00, 1.48],
    [1.00, 0.65, 1.00, 1.03]
  ], 40, paint, 0.94, 0.68);

  for (const side of [-1, 1]) {
    const zLow = 0.805 * side;
    const zTop = 0.655 * side;
    const left = side < 0
      ? [[-1.25, 1.09, zLow], [-0.27, 1.09, zLow], [-0.27, 1.57, zTop], [-0.88, 1.61, zTop]]
      : [[-0.88, 1.61, zTop], [-0.27, 1.57, zTop], [-0.27, 1.09, zLow], [-1.25, 1.09, zLow]];
    const right = side < 0
      ? [[-0.20, 1.09, zLow], [0.74, 1.08, zLow], [0.56, 1.46, zTop], [-0.20, 1.58, zTop]]
      : [[-0.20, 1.58, zTop], [0.56, 1.46, zTop], [0.74, 1.08, zLow], [-0.20, 1.09, zLow]];
    mesh.quad(left, glass, 0.98);
    mesh.quad(right, glass, 0.98);

    mesh.box(-0.24, 1.34, 0.79 * side, 0.045, 0.53, 0.035, paintDark, 0.45);
    mesh.box(-0.16, 1.00, 0.88 * side, 0.25, 0.035, 0.025, chrome, 0.9);
    mesh.box(-1.34, 1.20, 0.82 * side, 0.16, 0.11, 0.19, paint, 0.88);
  }

  mesh.quad([
    [0.98, 1.055, -0.62], [0.98, 1.055, 0.62],
    [0.58, 1.49, 0.58], [0.58, 1.49, -0.58]
  ], glass, 0.99);
  mesh.quad([
    [-1.35, 1.08, 0.60], [-1.35, 1.08, -0.60],
    [-0.94, 1.54, -0.56], [-0.94, 1.54, 0.56]
  ], glass, 0.99);

  mesh.box(2.245, 0.61, 0, 0.07, 0.17, 0.84, black, 0.55);
  mesh.box(-2.245, 0.62, 0, 0.07, 0.16, 0.90, black, 0.45);
  mesh.box(2.25, 0.43, 0, 0.10, 0.09, 1.28, black, 0.35);
  mesh.box(-2.25, 0.43, 0, 0.10, 0.09, 1.24, black, 0.35);

  for (const side of [-1, 1]) {
    mesh.ellipsoid(2.245, 0.86, 0.57 * side, 0.075, 0.15, 0.255, [0.76, 0.87, 0.95], 1);
    mesh.ellipsoid(-2.255, 0.79, 0.57 * side, 0.07, 0.16, 0.23, [0.72, 0.025, 0.018], 0.8);
    mesh.ellipsoid(2.05, 0.84, 0.78 * side, 0.12, 0.035, 0.07, chrome, 1);
    mesh.box(2.26, 0.75, 0.59 * side, 0.08, 0.035, 0.26, [0.90, 0.95, 1], 1);
    mesh.ellipsoid(-2.245, 0.99, 0.25 * side, 0.035, 0.055, 0.14, [0.9, 0.025, 0.012], 0.8);
  }

  for (const wx of [-1.43, 1.43]) {
    for (const side of [-1, 1]) {
      const wz = 0.91 * side;
      const wy = 0.47;
      mesh.latheZ(wx, wy, wz, [
        [0.31, -0.145], [0.405, -0.145], [0.465, -0.085],
        [0.475, 0.0], [0.465, 0.085], [0.405, 0.145],
        [0.31, 0.145], [0.31, 0.085]
      ], rubber, 0.08, 56);

      mesh.latheZ(wx, wy, wz, [
        [0.02, -0.17], [0.30, -0.17], [0.325, -0.12],
        [0.325, 0.12], [0.30, 0.17], [0.02, 0.17]
      ], alloy, 0.92, 48);

      mesh.latheZ(wx, wy, wz, [
        [0.02, -0.185], [0.085, -0.185], [0.10, -0.15],
        [0.10, 0.15], [0.085, 0.185], [0.02, 0.185]
      ], chrome, 1, 32);

      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        mesh.box(
          wx - Math.sin(a) * 0.17,
          wy + Math.cos(a) * 0.17,
          wz + side * 0.105,
          0.055,
          0.25,
          0.055,
          chrome,
          0.98,
          a
        );
      }

      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU;
        mesh.ellipsoid(
          wx + Math.cos(a) * 0.115,
          wy + Math.sin(a) * 0.115,
          wz + side * 0.205,
          0.023, 0.023, 0.018,
          black,
          0.9
        );
      }

      mesh.box(wx + 0.20, wy + 0.01, wz + side * 0.06, 0.075, 0.24, 0.05, [0.22, 0.035, 0.02], 0.35);
    }
  }

  mesh.quad([
    [-50, 0, -50], [50, 0, -50],
    [50, 0, 50], [-50, 0, 50]
  ], [0.105, 0.125, 0.14], 0.2);

  const vertexData = new Float32Array(mesh.positions.length * 10);
  for (let i = 0; i < mesh.positions.length; i++) {
    const p = mesh.positions[i];
    const n = mesh.normals[i];
    const c = mesh.colors[i];
    vertexData.set([p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], mesh.gloss[i]], i * 10);
  }
  const indexData = new Uint32Array(mesh.indices);

  const vertexBuffer = device.createBuffer({
    size: vertexData.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
  });
  const indexBuffer = device.createBuffer({
    size: indexData.byteLength,
    usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST
  });
  const uniformBuffer = device.createBuffer({
    size: 96,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(vertexBuffer, 0, vertexData);
  device.queue.writeBuffer(indexBuffer, 0, indexData);

  const shader = device.createShaderModule({
    code: `
struct Globals {
  vp: mat4x4<f32>,
  eye: vec4<f32>,
  light: vec4<f32>,
};

@group(0) @binding(0) var<uniform> scene: Globals;

struct VertexOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) gloss: f32,
};

@vertex
fn vertexMain(
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) gloss: f32
) -> VertexOut {
  var output: VertexOut;
  output.clip = scene.vp * vec4<f32>(position, 1.0);
  output.world = position;
  output.normal = normal;
  output.color = color;
  output.gloss = gloss;
  return output;
}

fn softShadow(position: vec2<f32>, center: vec2<f32>, scale: vec2<f32>) -> f32 {
  let q = (position - center) / scale;
  return exp(-dot(q, q) * 1.7);
}

@fragment
fn fragmentMain(input: VertexOut) -> @location(0) vec4<f32> {
  var n = normalize(input.normal);
  let view = normalize(scene.eye.xyz - input.world);
  let light = normalize(scene.light.xyz);
  let halfVector = normalize(light + view);
  let diffuse = max(dot(n, light), 0.0);
  let wrap = max(dot(n, light) * 0.55 + 0.45, 0.0);
  let exponent = mix(8.0, 150.0, input.gloss);
  let specular = pow(max(dot(n, halfVector), 0.0), exponent);
  let reflection = reflect(-view, n);
  let skyMix = clamp(reflection.y * 0.5 + 0.5, 0.0, 1.0);
  let environment = mix(vec3<f32>(0.08, 0.10, 0.13), vec3<f32>(0.70, 0.80, 0.88), skyMix);
  let fresnel = pow(1.0 - max(dot(n, view), 0.0), 4.0);
  var shade = input.color * (0.20 + 0.78 * wrap + 0.15 * diffuse);
  shade += environment * (specular * (0.18 + 0.75 * input.gloss) + fresnel * 0.24 * input.gloss);

  if (input.world.y < 0.025) {
    let bodyShade = softShadow(input.world.xz, vec2<f32>(0.0, 0.0), vec2<f32>(2.45, 1.18));
    var wheelShade = 0.0;
    wheelShade += softShadow(input.world.xz, vec2<f32>(-1.43, -0.91), vec2<f32>(0.58, 0.34));
    wheelShade += softShadow(input.world.xz, vec2<f32>(-1.43,  0.91), vec2<f32>(0.58, 0.34));
    wheelShade += softShadow(input.world.xz, vec2<f32>( 1.43, -0.91), vec2<f32>(0.58, 0.34));
    wheelShade += softShadow(input.world.xz, vec2<f32>( 1.43,  0.91), vec2<f32>(0.58, 0.34));
    let shadow = clamp(bodyShade * 0.27 + wheelShade * 0.18, 0.0, 0.64);
    let floorLight = 0.72 + 0.25 * diffuse;
    shade = input.color * floorLight * (1.0 - shadow);
    shade += vec3<f32>(0.025, 0.03, 0.035) * fresnel;
  }

  shade = shade / (shade + vec3<f32>(0.76));
  shade = pow(shade, vec3<f32>(1.0 / 2.2));
  return vec4<f32>(shade, 1.0);
}
`
  });

  const pipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: {
      module: shader,
      entryPoint: "vertexMain",
      buffers: [{
        arrayStride: 40,
        attributes: [
          { shaderLocation: 0, offset: 0, format: "float32x3" },
          { shaderLocation: 1, offset: 12, format: "float32x3" },
          { shaderLocation: 2, offset: 24, format: "float32x3" },
          { shaderLocation: 3, offset: 36, format: "float32" }
        ]
      }]
    },
    fragment: {
      module: shader,
      entryPoint: "fragmentMain",
      targets: [{ format: navigator.gpu.getPreferredCanvasFormat() }]
    },
    primitive: {
      topology: "triangle-list",
      cullMode: "none",
      frontFace: "ccw"
    },
    depthStencil: {
      format: "depth24plus",
      depthWriteEnabled: true,
      depthCompare: "less"
    },
    multisample: { count: 4 }
  });

  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
  });

  const context = canvas.getContext("webgpu");
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({
    device,
    format,
    alphaMode: "opaque"
  });

  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov * 0.5);
    const range = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * range, -1,
      0, 0, 2 * far * near * range, 0
    ]);
  }

  function lookAt(eye, target) {
    const z = norm(sub(eye, target));
    const x = norm(cross([0, 1, 0], z));
    const y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
    ]);
  }

  function multiply(a, b) {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          sum += a[k * 4 + row] * b[column * 4 + k];
        }
        out[column * 4 + row] = sum;
      }
    }
    return out;
  }

  let yaw = 0.72;
  let pitch = 0.29;
  let zoom = 1;
  let depthTexture = null;
  let colorTexture = null;
  let queued = false;
  let dragging = false;
  let previousX = 0;
  let previousY = 0;

  function draw() {
    queued = false;
    const width = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    const height = Math.max(1, Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 2)));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      depthTexture?.destroy();
      colorTexture?.destroy();

      depthTexture = device.createTexture({
        size: [width, height],
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
        sampleCount: 4
      });
      colorTexture = device.createTexture({
        size: [width, height],
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
        sampleCount: 4
      });
    }

    const aspect = width / height;
    const verticalHalf = Math.PI / 8;
    const horizontalHalf = Math.atan(Math.tan(verticalHalf) * aspect);
    const limitingHalf = Math.min(verticalHalf, horizontalHalf);
    const distance = 2.78 / Math.sin(limitingHalf) * zoom;
    const target = [0, 0.73, 0];
    const eye = [
      target[0] + distance * Math.cos(pitch) * Math.cos(yaw),
      target[1] + distance * Math.sin(pitch),
      target[2] + distance * Math.cos(pitch) * Math.sin(yaw)
    ];

    const vp = multiply(
      perspective(Math.PI / 4, aspect, 0.1, 80),
      lookAt(eye, target)
    );
    const uniforms = new Float32Array(24);
    uniforms.set(vp, 0);
    uniforms.set([eye[0], eye[1], eye[2], 1], 16);
    uniforms.set([-0.4, 1, 0.5, 0], 20);
    device.queue.writeBuffer(uniformBuffer, 0, uniforms);

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorTexture.createView(),
        resolveTarget: context.getCurrentTexture().createView(),
        clearValue: { r: 0.08, g: 0.11, b: 0.15, a: 1 },
        loadOp: "clear",
        storeOp: "store"
      }],
      depthStencilAttachment: {
        view: depthTexture.createView(),
        depthClearValue: 1,
        depthLoadOp: "clear",
        depthStoreOp: "discard"
      }
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, vertexBuffer);
    pass.setIndexBuffer(indexBuffer, "uint32");
    pass.drawIndexed(indexData.length);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  function requestDraw() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  }

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;
    yaw -= (event.clientX - previousX) * 0.008;
    pitch = Math.max(-0.08, Math.min(1.25, pitch + (event.clientY - previousY) * 0.006));
    previousX = event.clientX;
    previousY = event.clientY;
    requestDraw();
  });

  const stopDragging = event => {
    dragging = false;
    canvas.style.cursor = "grab";
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  canvas.addEventListener("pointerup", stopDragging);
  canvas.addEventListener("pointercancel", stopDragging);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    zoom = Math.max(0.62, Math.min(1.8, zoom * Math.exp(event.deltaY * 0.001)));
    requestDraw();
  }, { passive: false });

  window.addEventListener("resize", requestDraw, { passive: true });
  new ResizeObserver(requestDraw).observe(canvas);
  requestDraw();
})();
