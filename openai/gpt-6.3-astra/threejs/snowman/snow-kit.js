export function snowKit(T, scene) {
  const V = (a) => new T.Vector3(...a);
  const snow = 0xf4faff,
    coal = 0x262338,
    bark = 0x653526;
  let seed = 42;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const materials = new Map();
  const sphere = new T.SphereGeometry(1, 36, 24);
  function add(parent, obj, x, y, z) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    return add(parent, new T.Group(), x, y, z);
  }
  function mesh(parent, geometry, color, x, y, z) {
    if (typeof color === "number") {
      if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }));
      color = materials.get(color);
    }
    const obj = new T.Mesh(geometry, color);
    obj.castShadow = obj.receiveShadow = true;
    return add(parent, obj, x, y, z);
  }
  function ball(parent, color, x, y, z, rx, ry = rx, rz = rx) {
    const b = mesh(parent, sphere, color, x, y, z);
    b.scale.set(rx, ry, rz);
    return b;
  }
  function drum(parent, color, x, y, z, bottom, top, height) {
    return mesh(parent, new T.CylinderGeometry(top, bottom, height, 56), color, x, y, z);
  }
  function ring(parent, color, y, radius, thickness) {
    const obj = mesh(parent, new T.TorusGeometry(radius, thickness, 14, 64), color, 0, y, 0);
    obj.rotation.x = Math.PI / 2;
    return obj;
  }
  function curve(parent, color, radius, points, caps = true) {
    const path = new T.CatmullRomCurve3(points.map(V));
    mesh(parent, new T.TubeGeometry(path, points.length * 6, radius, 12, false), color, 0, 0, 0);
    if (caps) {
      ball(parent, color, ...points[0], radius);
      ball(parent, color, ...points[points.length - 1], radius);
    }
  }
  function stick(parent, color, a, b, r, tip = r) {
    const d = V(b).sub(V(a));
    const obj = drum(parent, color, ...V(a).lerp(V(b), 0.5).toArray(), r, tip, d.length());
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return obj;
  }
  function twig(parent, a, b, c, d) {
    stick(parent, bark, a, b, 0.092, 0.067);
    stick(parent, bark, b, c, 0.069, 0.045);
    stick(parent, bark, b, d, 0.052, 0.033);
    for (const p of [b, c, d]) ball(parent, bark, ...p, p === b ? 0.068 : 0.044);
  }
  function face(parent, y, radius, expression = "smile", angle = 0) {
    const h = group(parent, 0, y, 0);
    h.scale.setScalar(radius);
    h.rotation.y = angle;
    ball(h, snow, 0, 0, 0, 1);
    const onHead = (x, y, lift = 0) => [x, y, Math.sqrt(1 - x * x - y * y) + lift];
    for (const s of [-1, 1]) {
      if (expression === "happy" || (expression === "wink" && s < 0)) {
        curve(
          h,
          coal,
          0.033,
          [0.19, 0.25, 0.32, 0.39, 0.45].map((x) => onHead(x * s, 0.2 - 4 * (x - 0.32) ** 2))
        );
      } else if (expression !== "goggles") {
        const eye = group(h, ...onHead(0.32 * s, 0.15));
        eye.rotation.y = s * 0.34;
        ball(eye, coal, 0, 0, 0, 0.093, 0.116, 0.071);
        ball(eye, 0xffffff, -0.023, 0.037, 0.062, 0.025);
      }
      ball(h, 0xff9891, ...onHead(0.53 * s, -0.12, -0.008), 0.145, 0.077, 0.028).rotation.y = s * 0.58;
    }
    const end = [0.075, -0.07, 1.57];
    stick(h, 0xff751b, [0, -0.048, 0.945], end, 0.143, 0.023);
    ball(h, 0xff751b, ...end, 0.023);
    if (expression === "smile") {
      for (let i = -3; i <= 3; ++i) ball(h, coal, ...onHead(i * 0.123, -0.39 + i * i * 0.014), 0.046);
    } else {
      curve(
        h,
        coal,
        0.027,
        [-3, -2, -1, 0, 1, 2, 3].map((i) => onHead(0.094 * i, -0.37 + 0.014 * i * i))
      );
    }
    return h;
  }
  function scarf(parent, y, radius, color, edge) {
    const wrap = group(parent, 0, y, 0);
    wrap.rotation.z = -0.065;
    ring(wrap, color, 0.06, radius, 0.128);
    ring(wrap, color, -0.065, radius + 0.026, 0.139);
    ring(wrap, edge, -0.094, radius + 0.15, 0.022);
    return wrap;
  }
  function shadow(parent, x, y, z, w, d) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "rgba(32,40,80,.62)");
    g.addColorStop(0.54, "rgba(32,40,80,.26)");
    g.addColorStop(1, "rgba(32,40,80,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
    const mat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false
    });
    const obj = new T.Mesh(new T.PlaneGeometry(2 * w, 2 * d), mat);
    obj.rotation.x = -Math.PI / 2;
    add(parent, obj, x, y, z);
  }
  function winter(top, horizon, sun = 0xffebd4, power = 2.1, fill = 1.85) {
    scene.background = new T.Color(horizon);
    scene.fog = new T.Fog(horizon, 11.8, 30);
    const sky = new T.SphereGeometry(65, 48, 64);
    const colors = [];
    for (let i = 0; i < sky.attributes.position.count; i++) {
      const t = T.MathUtils.clamp(sky.attributes.position.getY(i) / 22, 0, 1);
      colors.push(...new T.Color(horizon).lerp(new T.Color(top), 1 - (1 - t) ** 3).toArray());
    }
    sky.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    scene.add(
      new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }))
    );
    const ground = mesh(scene, new T.PlaneGeometry(120, 120), snow, 0, 0, 0);
    ground.castShadow = false;
    ground.rotation.x = -Math.PI / 2;
    scene.add(new T.HemisphereLight(0xe9f6ff, 0xb6badd, fill));
    const key = add(scene, new T.DirectionalLight(sun, power), -5, 9, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 0.1, far: 28 });
    key.shadow.normalBias = 0.012;
    key.shadow.bias = -0.00012;
    add(scene, new T.DirectionalLight(0xc1e5ff, power * 0.82), 3, 4, -5);
  }
  function pine(x, z, height, needles = 0x206265) {
    const p = group(scene, x, 0, z);
    p.scale.setScalar(height);
    drum(p, bark, 0, 0.15, 0, 0.047, 0.034, 0.3);
    for (let i = 0; i < 4; ++i) {
      const y = 0.36 + 0.155 * i,
        r = 0.273 - 0.046 * i;
      drum(p, needles, 0, y, 0, r, 0.012, 0.372);
      drum(p, snow, 0, y + 0.044, 0, r * 0.93, 0.005, 0.35);
      ring(p, snow, y - 0.129, r * 0.853, r * 0.083);
    }
  }
  function flakes(count, z = -2) {
    const dots = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshBasicMaterial({ color: 0xffffff }),
      count
    );
    for (let i = 0; i < count; i++) {
      const r = 0.012 + rand() ** 2 * 0.04;
      dots.setMatrixAt(
        i,
        new T.Matrix4().makeScale(r, r, r).setPosition(rand() * 22 - 11, rand() * 12, z - rand() * 12)
      );
    }
    scene.add(dots);
  }
  return {
    snow,
    coal,
    bark,
    rand,
    add,
    group,
    mesh,
    ball,
    drum,
    ring,
    curve,
    stick,
    twig,
    face,
    scarf,
    shadow,
    winter,
    pine,
    flakes
  };
}
