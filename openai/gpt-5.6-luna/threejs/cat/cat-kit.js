export function makeKit(THREE, scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (color, roughness = 0.72, metalness = 0.0, emissive = 0x000000) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive });
    return m;
  };
  const finish = (o, material, p, s, r) => {
    o.material = material;
    if (p) o.position.set(p[0], p[1], p[2]);
    if (s) o.scale.set(s[0], s[1], s[2]);
    if (r) o.rotation.set(r[0], r[1], r[2]);
    o.castShadow = true;
    o.receiveShadow = true;
    scene.add(o);
    return o;
  };
  const sphere = (material, p, s = [1, 1, 1]) =>
    finish(new THREE.Mesh(new THREE.SphereGeometry(1, 44, 30), material), material, p, s);
  const ellipsoid = (material, p, s) => sphere(material, p, s);
  const box = (material, p, s, r) =>
    finish(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material), material, p, s, r);
  const cyl = (material, p, radius, height, r) =>
    finish(
      new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32), material),
      material,
      p,
      [1, 1, 1],
      r
    );
  const cone = (material, p, radius, height, r) =>
    finish(
      new THREE.Mesh(new THREE.ConeGeometry(radius, height, 32), material),
      material,
      p,
      [1, 1, 1],
      r
    );
  const torus = (material, p, major, minor, r) =>
    finish(
      new THREE.Mesh(new THREE.TorusGeometry(major, minor, 16, 40), material),
      material,
      p,
      [1, 1, 1],
      r
    );
  const tube = (material, points, radius, closed = false) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 32, radius, 12, closed);
    if (radius < 0.02) {
      const strand = finish(new THREE.Mesh(geo, material), material);
      strand.castShadow = false;
      return strand;
    }
    if (!closed)
      for (const p of [points[0], points.at(-1)])
        sphere(material, p.toArray(), [radius, radius, radius]);
    return finish(new THREE.Mesh(geo, material), material);
  };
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
  function floor(color) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.ShadowMaterial({ color: 0x382037, opacity: 0.082, depthWrite: false })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    scene.add(plane);
    const sky = new THREE.SphereGeometry(48, 32, 144);
    const verts = sky.attributes.position,
      colors = [];
    for (let i = 0; i < verts.count; i++) {
      const a = THREE.MathUtils.smoothstep(verts.getY(i) / 48, -0.42, 0.12);
      const tone = new THREE.Color(color)
        .lerp(new THREE.Color(0xffffff), 0.15)
        .lerp(scene.background, a);
      colors.push(tone.r, tone.g, tone.b);
    }
    sky.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    scene.add(
      new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }))
    );
  }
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
  const ink = mat(0x281a2a, 0.34),
    white = new THREE.MeshBasicMaterial({ color: 0xfffdf8 });
  function eye([x, y, z], iris) {
    sphere(ink, [x, y, z], [0.168, 0.19, 0.085]);
    sphere(mat(iris, 0.33), [x, y - 0.009, z - 0.026], [0.152, 0.166, 0.081]);
    sphere(ink, [x, y + 0.014, z - 0.069], [0.122, 0.147, 0.071]);
    sphere(white, [x + 0.042, y + 0.061, z - 0.128], [0.045, 0.045, 0.02]);
    sphere(white, [x - 0.043, y - 0.036, z - 0.134], [0.017, 0.017, 0.013]);
  }
  function muzzle(y, z, pink, whiskers) {
    const milk = mat(0xfff1d9);
    for (const s of [-1, 1]) {
      sphere(milk, [s * 0.118, y - 0.066, z + 0.008], [0.185, 0.136, 0.089]);
      tube(
        ink,
        [
          V(0, y - 0.039, z - 0.091),
          V(s * 0.092, y - 0.124, z - 0.092),
          V(s * 0.176, y - 0.116, z - 0.091),
          V(s * 0.21, y - 0.08, z - 0.079)
        ],
        0.016
      );
      for (let i = -1; i <= 1; i++) {
        tube(
          whiskers,
          [
            V(s * 0.562, y - 0.041 + i * 0.064, z + 0.235),
            V(s * 0.89, y - 0.044 + i * 0.122, z + 0.237),
            V(s * 1.192, y - 0.049 + i * 0.219, z + 0.275)
          ],
          0.012
        );
      }
    }
    sphere(pink, [0, y, z - 0.083], [0.097, 0.068, 0.056]);
    sphere(white, [0.032, y + 0.021, z - 0.133], [0.017, 0.011, 0.008]);
  }
  function paw(m, x, y, z, pads = false) {
    sphere(m, [x, y, z], [0.259, 0.216, 0.242]);
    for (const i of [-1, 0, 1]) {
      const a = x + 0.139 * i;
      sphere(m, [a, y + (pads ? 0.132 : -0.043), z - 0.117 + 0.021 * i * i], [0.115, 0.132, 0.147]);
      if (pads) sphere(mat(0xf58c98), [a, y + 0.15, z - 0.253 + 0.021 * i * i], [0.057, 0.055, 0.019]);
    }
    if (pads) sphere(mat(0xf58c98), [x, y - 0.054, z - 0.233], [0.106, 0.083, 0.023]);
    if (y < 0.25) softShadow([x, 0, z], [0.548, 0.01, 0.44]);
  }
  return {
    V,
    mat,
    sphere,
    ellipsoid,
    box,
    cyl,
    cone,
    torus,
    tube,
    light,
    floor,
    softShadow,
    eye,
    muzzle,
    paw
  };
}
