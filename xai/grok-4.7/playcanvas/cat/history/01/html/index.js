(function () {
  const canvas = document.getElementById('app');
  const app = new pc.Application(canvas, {
    mouse: new pc.Mouse(canvas),
    touch: new pc.TouchDevice(canvas),
    graphicsDeviceOptions: { antialias: true, powerPreference: 'high-performance' }
  });
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.start();
  window.addEventListener('resize', function () { app.resizeCanvas(); });

  app.scene.ambientLight = new pc.Color(0.42, 0.38, 0.36);
  app.scene.exposure = 1.05;

  function lit(name, color, intensity, angles, shadows) {
    const e = new pc.Entity(name);
    e.addComponent('light', {
      type: 'directional',
      color: color,
      intensity: intensity,
      castShadows: !!shadows,
      shadowBias: 0.08,
      normalOffsetBias: 0.03,
      shadowDistance: 18,
      shadowResolution: 2048
    });
    e.setEulerAngles(angles[0], angles[1], angles[2]);
    app.root.addChild(e);
  }
  lit('sun', new pc.Color(1, 0.93, 0.82), 1.35, [48, 28, 0], true);
  lit('fill', new pc.Color(0.7, 0.78, 1), 0.38, [20, 200, 0], false);
  lit('rim', new pc.Color(1, 0.72, 0.45), 0.45, [10, 150, 0], false);

  function mat(r, g, b, gloss, metal, spec) {
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(r, g, b);
    m.gloss = gloss;
    m.metalness = metal;
    m.useMetalness = true;
    m.specular = new pc.Color(spec, spec, spec);
    m.update();
    return m;
  }
  const fur = mat(0.86, 0.48, 0.16, 0.22, 0, 0.28);
  const stripe = mat(0.42, 0.2, 0.07, 0.18, 0, 0.2);
  const cream = mat(0.96, 0.93, 0.86, 0.2, 0, 0.3);
  const pink = mat(0.92, 0.55, 0.58, 0.35, 0, 0.35);
  const eye = mat(0.25, 0.72, 0.32, 0.82, 0.05, 0.7);
  const dark = mat(0.06, 0.05, 0.05, 0.7, 0, 0.4);
  const collar = mat(0.72, 0.08, 0.1, 0.45, 0.05, 0.4);
  const gold = mat(1, 0.78, 0.28, 0.9, 0.85, 1);
  const yarnA = mat(0.75, 0.18, 0.22, 0.3, 0, 0.25);
  const yarnB = mat(0.95, 0.86, 0.55, 0.28, 0, 0.25);
  const floorM = mat(0.55, 0.48, 0.42, 0.12, 0, 0.15);

  function part(type, material, p, s, r, parent) {
    const e = new pc.Entity();
    e.addComponent('render', { type: type, castShadows: true, receiveShadows: true });
    e.render.meshInstances[0].material = material;
    e.setLocalPosition(p[0], p[1], p[2]);
    e.setLocalScale(s[0], s[1], s[2]);
    if (r) e.setLocalEulerAngles(r[0], r[1], r[2]);
    parent.addChild(e);
    return e;
  }

  const cat = new pc.Entity('cat');
  app.root.addChild(cat);

  part('sphere', fur, [0, 0.62, -0.02], [0.78, 0.62, 1.05], [8, 0, 0], cat);
  part('sphere', fur, [0, 0.48, -0.42], [0.72, 0.5, 0.62], null, cat);
  part('sphere', cream, [0, 0.58, 0.22], [0.42, 0.38, 0.48], null, cat);
  part('sphere', cream, [0, 0.78, 0.28], [0.28, 0.32, 0.22], null, cat);

  [[0.22, 0.72, 0.05, 18, 30], [-0.22, 0.7, -0.08, -12, -20],
   [0.12, 0.58, -0.15, 8, 10], [-0.18, 0.8, -0.28, 22, -15],
   [0.05, 0.66, -0.38, -8, 8]].forEach(function (t) {
    part('capsule', stripe, [t[0], t[1], t[2]], [0.07, 0.16, 0.22], [t[3], t[4], 20], cat);
  });

  const head = new pc.Entity('head');
  head.setLocalPosition(0, 1.12, 0.28);
  head.setLocalEulerAngles(-8, 0, 0);
  cat.addChild(head);
  part('sphere', fur, [0, 0, 0], [0.58, 0.52, 0.52], null, head);
  part('sphere', cream, [0, -0.06, 0.16], [0.32, 0.24, 0.28], null, head);
  part('sphere', pink, [0, -0.04, 0.38], [0.07, 0.05, 0.05], null, head);
  part('sphere', dark, [0, -0.08, 0.4], [0.035, 0.02, 0.02], null, head);

  [[-0.16, 0.08, 0.22], [0.16, 0.08, 0.22]].forEach(function (p) {
    part('sphere', eye, p, [0.11, 0.13, 0.08], null, head);
    part('sphere', dark, [p[0], p[1] - 0.01, p[2] + 0.05], [0.045, 0.07, 0.03], null, head);
    part('sphere', cream, [p[0] + 0.03, p[1] + 0.03, p[2] + 0.06], [0.025, 0.025, 0.02], null, head);
  });

  [[-1, 8], [1, -8]].forEach(function (s) {
    part('cone', fur, [0.2 * s[0], 0.28, -0.02], [0.2, 0.28, 0.16], [0, 0, s[1]], head);
    part('cone', pink, [0.18 * s[0], 0.24, 0.02], [0.1, 0.16, 0.08], [8, 0, s[1]], head);
  });
  [[-0.08, 0.16, 0.2], [0, 0.2, 0.18], [0.08, 0.15, 0.2]].forEach(function (p) {
    part('capsule', stripe, p, [0.035, 0.06, 0.08], [20, 0, 0], head);
  });

  [[-18, 8], [-8, 4], [8, -4], [18, -8], [-22, 16], [22, -16]].forEach(function (a, i) {
    const side = i < 4 ? (i < 2 ? -1 : 1) : (i === 4 ? -1 : 1);
    part('cylinder', cream, [0.12 * side, -0.02, 0.32], [0.008, 0.22, 0.008], [80, 0, a[0]], head);
  });

  part('torus', collar, [0, 0.9, 0.16], [0.34, 0.2, 0.34], [10, 0, 0], cat);
  part('sphere', gold, [0, 0.78, 0.4], [0.09, 0.1, 0.09], null, cat);
  part('cylinder', gold, [0, 0.86, 0.38], [0.02, 0.06, 0.02], [20, 0, 0], cat);
  part('sphere', dark, [0, 0.72, 0.44], [0.025, 0.025, 0.02], null, cat);

  [[-0.22, 0.1], [0.22, -0.1]].forEach(function (x) {
    part('capsule', fur, [x[0], 0.38, 0.32], [0.16, 0.28, 0.16], [18, 0, x[1]], cat);
    part('sphere', cream, [x[0], 0.12, 0.4], [0.16, 0.1, 0.18], null, cat);
  });
  [[-0.28], [0.28]].forEach(function (x) {
    part('sphere', fur, [x[0], 0.28, -0.48], [0.28, 0.22, 0.36], [0, 0, 10 * x[0]], cat);
    part('sphere', cream, [x[0] * 1.15, 0.1, -0.28], [0.14, 0.08, 0.16], null, cat);
  });

  const tailPts = [
    [-0.15, 0.55, -0.72], [-0.38, 0.62, -0.78], [-0.58, 0.78, -0.62],
    [-0.68, 0.98, -0.38], [-0.62, 1.12, -0.12], [-0.42, 1.16, 0.05]
  ];
  tailPts.forEach(function (p, i) {
    const k = 1 - i / 8;
    part('sphere', i % 2 ? stripe : fur, p, [0.16 * k, 0.15 * k, 0.16 * k], null, cat);
  });

  const yarn = new pc.Entity('yarn');
  yarn.setLocalPosition(0.55, 0.16, 0.42);
  cat.addChild(yarn);
  for (let i = 0; i < 14; i++) {
    const a = i * 0.9;
    part('sphere', i % 2 ? yarnA : yarnB,
      [Math.cos(a) * 0.1, 0.02 + (i % 3) * 0.03, Math.sin(a) * 0.1],
      [0.12, 0.1, 0.12], [i * 20, i * 15, 0], yarn);
  }
  part('cylinder', yarnB, [0.16, 0.08, 0.12], [0.015, 0.28, 0.015], [70, 20, 40], yarn);

  const ground = part('cylinder', floorM, [0, -0.02, 0], [6, 0.04, 6], null, app.root);
  ground.render.castShadows = false;

  const cam = new pc.Entity('cam');
  cam.addComponent('camera', {
    clearColor: new pc.Color(0.62, 0.7, 0.78),
    fov: 38,
    nearClip: 0.05,
    farClip: 40
  });
  app.root.addChild(cam);

  let yaw = 0.28, pitch = 0.22, dist = 3.15, drag = false, lx = 0, ly = 0;
  const target = new pc.Vec3(0, 0.72, 0.05);

  canvas.addEventListener('pointerdown', function (e) {
    drag = true; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', function () { drag = false; });
  canvas.addEventListener('pointercancel', function () { drag = false; });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.008;
    pitch = pc.math.clamp(pitch - (e.clientY - ly) * 0.006, -0.15, 1.15);
    lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    dist = pc.math.clamp(dist + e.deltaY * 0.003, 1.5, 8);
  }, { passive: false });

  app.on('update', function () {
    const aspect = (canvas.clientWidth || 1) / Math.max(canvas.clientHeight || 1, 1);
    const d = dist * (aspect < 1 ? Math.min(1.65, 0.78 / aspect) : 1);
    const cp = Math.cos(pitch);
    cam.setPosition(target.x + Math.sin(yaw) * cp * d, target.y + Math.sin(pitch) * d, target.z + Math.cos(yaw) * cp * d);
    cam.lookAt(target);
  });
})();
