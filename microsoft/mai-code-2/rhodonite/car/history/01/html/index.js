import Rn from "rhodonite";

async function main() {
  const canvas = document.getElementById("app");
  canvas.style.touchAction = "none";

  const engine = await Rn.Engine.init({
    backend: Rn.RenderBackend.WebGL2,
    canvas
  });

  const v = (x, y, z) => Rn.Vector3.fromCopy3(x, y, z);

  const cameraEntity = Rn.createCameraEntity(engine, true);
  const camera = cameraEntity.getCamera();
  camera.type = Rn.CameraType.Perspective;
  camera.setFovyAndChangeFocalLength(40);
  camera.zNear = 0.05;
  camera.zFar = 100;

  const keyLight = Rn.createLightEntity(engine);
  keyLight.getLight().type = Rn.LightType.Directional;
  keyLight.getLight().intensity = 1.25;
  keyLight.localEulerAngles = v(-0.7, -0.5, 0.25);

  const rimLight = Rn.createLightEntity(engine);
  rimLight.getLight().type = Rn.LightType.Directional;
  rimLight.getLight().intensity = 0.5;
  rimLight.localEulerAngles = v(0.35, 2.2, -0.2);

  const ambient = Rn.createLightEntity(engine);
  ambient.getLight().type = Rn.LightType.Ambient;
  ambient.getLight().intensity = 0.42;

  function material(color, constant = false) {
    const result = Rn.MaterialHelper.createClassicUberMaterial(engine, {
      isLighting: true,
      isSkinning: false
    });
    result.params.shadingModel = constant
      ? Rn.ShadingModel.Constant.index
      : Rn.ShadingModel.Lambert.index;
    result.params.diffuseColorFactor = Rn.Vector4.fromCopy4(
      color[0],
      color[1],
      color[2],
      1
    );
    return result;
  }

  const paint = material([0.035, 0.25, 0.72]);
  const paintLight = material([0.12, 0.4, 0.9]);
  const glass = material([0.025, 0.07, 0.11]);
  const glassReflection = material([0.2, 0.36, 0.47], true);
  const tire = material([0.025, 0.028, 0.032]);
  const sidewall = material([0.08, 0.085, 0.09]);
  const rim = material([0.58, 0.64, 0.68]);
  const brake = material([0.25, 0.27, 0.28]);
  const black = material([0.012, 0.016, 0.02]);
  const silver = material([0.75, 0.78, 0.8]);
  const headlight = material([0.82, 0.94, 1], true);
  const tailLight = material([1, 0.035, 0.015], true);
  const amber = material([1, 0.42, 0.02], true);
  const groundMat = material([0.24, 0.29, 0.32]);
  const shadowMat = material([0.11, 0.14, 0.16]);

  function box(position, dimensions, mat, rotation = [0, 0, 0]) {
    const entity = Rn.MeshHelper.createCube(engine, {
      widthVector: v(dimensions[0], dimensions[1], dimensions[2]),
      material: mat
    });
    entity.localPosition = v(position[0], position[1], position[2]);
    entity.localEulerAngles = v(rotation[0], rotation[1], rotation[2]);
    return entity;
  }

  function sphere(position, scale, mat) {
    const entity = Rn.MeshHelper.createSphere(engine, {
      radius: 1,
      widthSegments: 24,
      heightSegments: 16,
      material: mat
    });
    entity.localPosition = v(position[0], position[1], position[2]);
    entity.localScale = v(scale[0], scale[1], scale[2]);
    return entity;
  }

  function cylinder(position, radius, height, mat, rotation) {
    const entity = Rn.MeshHelper.createCylinder(engine, {
      radiusBottom: radius,
      radiusTop: radius,
      height,
      radialSegments: 32,
      includeCaps: true,
      material: mat
    });
    entity.localPosition = v(position[0], position[1], position[2]);
    entity.localEulerAngles = v(rotation[0], rotation[1], rotation[2]);
    return entity;
  }

  function createMesh(positions, indices, mat) {
    const normalData = new Float32Array(positions.length);

    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i] * 3;
      const ib = indices[i + 1] * 3;
      const ic = indices[i + 2] * 3;

      const abx = positions[ib] - positions[ia];
      const aby = positions[ib + 1] - positions[ia + 1];
      const abz = positions[ib + 2] - positions[ia + 2];
      const acx = positions[ic] - positions[ia];
      const acy = positions[ic + 1] - positions[ia + 1];
      const acz = positions[ic + 2] - positions[ia + 2];

      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;

      for (const vertexIndex of [
        indices[i],
        indices[i + 1],
        indices[i + 2]
      ]) {
        const offset = vertexIndex * 3;
        normalData[offset] += nx;
        normalData[offset + 1] += ny;
        normalData[offset + 2] += nz;
      }
    }

    for (let i = 0; i < normalData.length; i += 3) {
      const length = Math.hypot(
        normalData[i],
        normalData[i + 1],
        normalData[i + 2]
      ) || 1;
      normalData[i] /= length;
      normalData[i + 1] /= length;
      normalData[i + 2] /= length;
    }

    const primitive = new Rn.Primitive(engine);
    primitive.copyVertexData({
      attributes: [
        new Float32Array(positions),
        normalData
      ],
      attributeSemantics: [
        Rn.VertexAttribute.Position.XYZ,
        Rn.VertexAttribute.Normal.XYZ
      ],
      primitiveMode: Rn.PrimitiveMode.Triangles,
      indices: new Uint32Array(indices),
      material: mat
    });

    const mesh = new Rn.Mesh(engine);
    mesh.addPrimitive(primitive);
    const entity = Rn.createMeshEntity(engine);
    entity.getMesh().setMesh(mesh);
    return entity;
  }

  function loft(rings, mat) {
    const positions = [];
    const indices = [];
    const ringSize = rings[0].length;
    rings[0].forEach(() => {});

    for (const ring of rings) {
      for (const point of ring) {
        positions.push(point[0], point[1], point[2]);
      }
    }

    for (let ring = 0; ring < rings.length - 1; ring++) {
      for (let j = 0; j < ringSize; j++) {
        const next = (j + 1) % ringSize;
        const a = ring * ringSize + j;
        const b = ring * ringSize + next;
        const c = (ring + 1) * ringSize + next;
        const d = (ring + 1) * ringSize + j;
        indices.push(a, b, c, a, c, d);
      }
    }

    const rearCenter = positions.length / 3;
    positions.push(
      0,
      rings[0].reduce((sum, point) => sum + point[1], 0) / ringSize,
      rings[0][0][2]
    );

    const frontCenter = positions.length / 3;
    positions.push(
      0,
      rings[rings.length - 1].reduce(
        (sum, point) => sum + point[1],
        0
      ) / ringSize,
      rings[rings.length - 1][0][2]
    );

    for (let j = 0; j < ringSize; j++) {
      const next = (j + 1) % ringSize;
      indices.push(rearCenter, next, j);
      const first = (rings.length - 1) * ringSize;
      indices.push(frontCenter, first + j, first + next);
    }

    return createMesh(positions, indices, mat);
  }

  function bodyRing(z, width, centerY, halfHeight) {
    const points = [];
    const count = 20;
    const exponent = 0.62;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const x = width * Math.sign(cosine) *
        Math.pow(Math.abs(cosine), exponent);
      const y = centerY + halfHeight * Math.sign(sine) *
        Math.pow(Math.abs(sine), exponent);
      points.push([x, y, z]);
    }
    return points;
  }

  const bodyRings = [
    bodyRing(-2.34, 0.52, 0.71, 0.16),
    bodyRing(-2.22, 0.82, 0.75, 0.34),
    bodyRing(-1.82, 0.94, 0.78, 0.41),
    bodyRing(-0.95, 0.97, 0.79, 0.43),
    bodyRing(0.75, 0.96, 0.78, 0.43),
    bodyRing(1.72, 0.91, 0.76, 0.39),
    bodyRing(2.16, 0.77, 0.72, 0.3),
    bodyRing(2.36, 0.48, 0.69, 0.16)
  ];
  loft(bodyRings, paint);

  function cabinRing(z, lowerY, upperY, lowerWidth, upperWidth) {
    const dy = upperY - lowerY;
    return [
      [ lowerWidth, lowerY, z],
      [ lowerWidth, lowerY + dy * 0.58, z],
      [ upperWidth, upperY - 0.08, z],
      [ upperWidth * 0.72, upperY, z],
      [-upperWidth * 0.72, upperY, z],
      [-upperWidth, upperY - 0.08, z],
      [-lowerWidth, lowerY + dy * 0.58, z],
      [-lowerWidth, lowerY, z],
      [-lowerWidth * 0.72, lowerY, z],
      [ lowerWidth * 0.72, lowerY, z]
    ];
  }

  loft([
    cabinRing(-1.25, 1.08, 1.48, 0.78, 0.58),
    cabinRing(-1.02, 1.08, 1.64, 0.8, 0.64),
    cabinRing(-0.45, 1.08, 1.68, 0.81, 0.66),
    cabinRing(0.28, 1.08, 1.68, 0.81, 0.65),
    cabinRing(0.7, 1.08, 1.61, 0.79, 0.61),
    cabinRing(1.08, 1.08, 1.12, 0.76, 0.7)
  ], glass);

  box([0, 1.69, -0.35], [1.3, 0.075, 1.42], paint, [0, 0, 0]);
  box([0, 1.105, 1.18], [1.68, 0.035, 1.48], paintLight);

  createMesh([
    -0.59, 1.145, 1.091,
     0.59, 1.145, 1.091,
     0.46, 1.58, 0.735,
    -0.46, 1.58, 0.735
  ], [0, 1, 2, 0, 2, 3], glass);

  createMesh([
    -0.42, 1.38, 0.887,
    -0.05, 1.38, 0.887,
     0.14, 1.57, 0.774,
    -0.23, 1.57, 0.774
  ], [0, 1, 2, 0, 2, 3], glassReflection);

  for (const side of [-1, 1]) {
    box([side * 0.79, 1.37, -0.12], [0.055, 0.55, 0.075], paint);
    box([side * 0.79, 1.3, 0.48], [0.05, 0.43, 0.07], paint);
    box([side * 0.966, 0.91, -0.2], [0.012, 0.59, 0.022], black);
    box([side * 0.982, 1.03, -0.38], [0.025, 0.035, 0.23], silver);
    sphere([side * 1.08, 1.25, 0.58], [0.16, 0.085, 0.18], paint);
    box([side * 1.0, 1.23, 0.56], [0.11, 0.055, 0.05], black);
  }

  const axleZ = [-1.48, 1.48];
  const wheelY = 0.43;

  for (const side of [-1, 1]) {
    for (const z of axleZ) {
      const wheelX = side * 0.965;

      cylinder(
        [wheelX, wheelY, z],
        0.43,
        0.3,
        tire,
        [0, 0, Math.PI / 2]
      );
      cylinder(
        [side * 1.122, wheelY, z],
        0.35,
        0.018,
        sidewall,
        [0, 0, Math.PI / 2]
      );
      cylinder(
        [side * 1.138, wheelY, z],
        0.292,
        0.024,
        brake,
        [0, 0, Math.PI / 2]
      );
      cylinder(
        [side * 1.154, wheelY, z],
        0.275,
        0.025,
        rim,
        [0, 0, Math.PI / 2]
      );

      for (let spoke = 0; spoke < 6; spoke++) {
        const angle = spoke * Math.PI / 3;
        box(
          [
            side * 1.172,
            wheelY + Math.cos(angle) * 0.15,
            z + Math.sin(angle) * 0.15
          ],
          [0.025, 0.3, 0.045],
          silver,
          [angle, 0, 0]
        );
      }

      cylinder(
        [side * 1.19, wheelY, z],
        0.072,
        0.035,
        black,
        [0, 0, Math.PI / 2]
      );
    }
  }

  for (const side of [-1, 1]) {
    box([side * 0.52, 0.86, 2.34], [0.48, 0.15, 0.055], headlight);
    box([side * 0.72, 0.66, 2.33], [0.22, 0.075, 0.045], amber);
    box([side * 0.52, 0.88, -2.33], [0.49, 0.16, 0.055], tailLight);
    box([side * 0.71, 0.61, -2.28], [0.2, 0.07, 0.045], black);
  }

  box([0, 0.67, 2.375], [0.78, 0.19, 0.035], black);
  for (const x of [-0.22, 0, 0.22]) {
    box([x, 0.68, 2.398], [0.055, 0.14, 0.015], silver);
  }
  box([0, 0.48, 2.3], [1.42, 0.085, 0.1], paint);
  box([0, 0.5, -2.31], [1.45, 0.1, 0.1], paint);

  box([0, -0.055, 0], [30, 0.1, 30], groundMat);
  sphere([0, 0.012, 0], [1.12, 0.012, 2.2], shadowMat);
  sphere([0, 0.018, 0], [0.82, 0.009, 1.85], black);

  let azimuth = 0.72;
  let elevation = 0.36;
  let zoom = 1;
  let dragging = false;
  let previousX = 0;
  let previousY = 0;
  let fitFactor = 1;
  const target = {x: 0, y: 0.77, z: 0};

  function updateCamera() {
    const radius = 7.8 * fitFactor * zoom;
    const horizontal = Math.cos(elevation) * radius;
    const px = target.x + Math.sin(azimuth) * horizontal;
    const py = target.y + Math.sin(elevation) * radius;
    const pz = target.z + Math.cos(azimuth) * horizontal;
    const dx = target.x - px;
    const dy = target.y - py;
    const dz = target.z - pz;
    const length = Math.hypot(dx, dy, dz);

    cameraEntity.localPosition = v(px, py, pz);
    camera.direction = v(dx / length, dy / length, dz / length);
    camera.up = v(
      -Math.sin(elevation) * Math.sin(azimuth),
      Math.cos(elevation),
      -Math.sin(elevation) * Math.cos(azimuth)
    );
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, canvas.clientHeight || window.innerHeight);
    engine.resizeCanvas(width, height);
    camera.aspect = canvas.width / canvas.height;
    fitFactor = Math.max(1, 1 / camera.aspect);
    updateCamera();
  }

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;

    azimuth -= (event.clientX - previousX) * 0.007;
    elevation = Math.max(
      0.12,
      Math.min(1.18, elevation + (event.clientY - previousY) * 0.006)
    );
    previousX = event.clientX;
    previousY = event.clientY;
    updateCamera();
  });

  const endDrag = event => {
    dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    zoom = Math.max(
      0.62,
      Math.min(2.3, zoom * Math.exp(event.deltaY * 0.001))
    );
    updateCamera();
  }, {passive: false});

  window.addEventListener("resize", resize);
  resize();

  const background = Rn.Vector4.fromCopy4(0.42, 0.58, 0.68, 1);
  engine.startRenderLoop(() => engine.processAuto(background));
}

main().catch(console.error);
