export function makeKit(THREE, scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (color, roughness = 0.7, metalness = 0, emissive = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive });
  const finish = (o, m, p, s, r) => {
    o.material = m;
    if (p) o.position.set(...p);
    if (s) o.scale.set(...s);
    if (r) o.rotation.set(...r);
    o.castShadow = true;
    o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const sphere = (m, p, s = [1, 1, 1]) =>
    finish(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), m), m, p, s);
  const cyl = (m, p, r, h, r0 = r, r1 = r, rot) =>
    finish(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 32), m), m, p, [1, 1, 1], rot);
  const cone = (m, p, r, h, rot) =>
    finish(new THREE.Mesh(new THREE.ConeGeometry(r, h, 32), m), m, p, [1, 1, 1], rot);
  const torus = (m, p, major, minor, rot = [Math.PI / 2, 0, 0]) =>
    finish(new THREE.Mesh(new THREE.TorusGeometry(major, minor, 16, 40), m), m, p, [1, 1, 1], rot);
  const tube = (m, points, r) => {
    for (const p of [points[0], points.at(-1)]) sphere(m, p.toArray(), [r, r, r]);
    return finish(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, r, 12, false), m),
      m
    );
  };
  const box = (m, p, s, r) => finish(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), m, p, s, r);
  // Warm fill underneath the cheeks keeps the face readable in shadow.
  const light = (key = 0xffe5bf, fill = 0xb8caff) => {
    scene.add(new THREE.HemisphereLight(0xfffcfa, 0xffe3e0, 1.62));
    const sun = (color, power, x, y, z) => {
      const lamp = new THREE.DirectionalLight(color, power);
      lamp.position.set(x, y, z);
      scene.add(lamp);
      return lamp;
    };
    const k = sun(new THREE.Color(key).lerp(new THREE.Color(0xffffff), 0.55), 2.03, -4, 7, -6);
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 0.25, far: 23 });
    k.shadow.normalBias = 0.013;
    k.shadow.bias = -0.00025;
    sun(fill, 0.71, 4, 2, -4);
    sun(0xfff6e1, 2.1, 2, 4, 3);
  };
  function softShadow(p, s, color = 0x3e2541) {
    // Transparent concentric rings fade out towards the edge of the contact shadow.
    const g = new THREE.RingGeometry(0, 1, 64, 26);
    const pos = g.attributes.position,
      rgba = [],
      c = new THREE.Color(color);
    for (let i = 0; i < pos.count; i++) {
      const r2 = pos.getX(i) ** 2 + pos.getY(i) ** 2;
      rgba.push(c.r, c.g, c.b, 0.36 * Math.exp(-5 * r2) * (1 - r2));
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(rgba, 4));
    const shadow = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(s[0], s[2], 1);
    shadow.position.set(p[0], 0.004, p[2]);
    scene.add(shadow);
  }
  function floor(color) {
    const c = new THREE.Color(color);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      mat(c.clone().lerp(new THREE.Color(0xffffff), 0.55), 0.97)
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    const sky = new THREE.SphereGeometry(45, 32, 144);
    const colors = [],
      p = sky.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.smoothstep(p.getY(i) / 45, -0.16, 0.18);
      colors.push(...c.clone().lerp(scene.background, t).toArray());
    }
    sky.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    scene.add(
      new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))
    );
    const white = mat(0xf9faff);
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 1.1,
        z = 3.5 + Math.sin(i * 1.2);
      sphere(white, [x, -0.08, z], [1.5, 0.48 + 0.21 * Math.sin(2 * i), 1.5]);
    }
    const flakes = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
    const flakeGeometry = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 1; i < 90; i++) {
      const r = 0.015 + (0.042 * (i % 7)) / 7;
      const flake = new THREE.Mesh(flakeGeometry, flakes);
      flake.position.set(4.7 * Math.sin(8.7 * i), (i * 0.3161) % 7, 1.1 + ((i * 0.51) % 4));
      flake.scale.setScalar(r);
      scene.add(flake);
    }
  }
  function shadow() {
    softShadow([0, 0, 0], [2.35, 1, 1.62]);
  }
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function eye([x, y, z], iris) {
    sphere(mat(iris, 0.31), [x, y, z], [0.128, 0.157, 0.082]);
    sphere(white, [x + 0.036, y + 0.052, z - 0.075], [0.035, 0.035, 0.014]);
  }
  function smile(m, y) {
    const points = [];
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.083,
        v = y - 0.042 + 0.12 * (i / 4) ** 2;
      points.push(V(x, v, -0.82 * Math.sqrt(1 - (x / 1.02) ** 2 - ((v - 3.25) / 0.95) ** 2) - 0.018));
    }
    tube(m, points, 0.027);
  }
  function cheeks() {
    for (const side of [-1, 1]) {
      const o = sphere(mat(0xff9d97), [side * 0.563, 3.133, -0.677], [0.165, 0.083, 0.028]);
      o.rotation.y = -side * 0.5;
    }
  }
  function fork(m, a, b) {
    const p = V(...a),
      q = V(...b);
    tube(m, [p, p.clone().lerp(q, 0.45), q], 0.054);
  }
  function buttons(m) {
    for (const y of [1.89, 1.42, 0.95]) {
      const z = -1.05 * Math.sqrt(1 - ((y - 1.19) / 1.39) ** 2);
      sphere(m, [0, y, z], [0.108, 0.108, 0.063]);
    }
  }
  return {
    V,
    mat,
    sphere,
    cyl,
    cone,
    torus,
    tube,
    box,
    light,
    floor,
    shadow,
    eye,
    smile,
    fork,
    buttons,
    cheeks
  };
}
