export function makeKit(THREE, scene) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (color, roughness = 0.65, metalness = 0, emissive = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive });
  const add = (o, m, p, s, r) => {
    o.material = m;
    if (p) o.position.set(p[0], p[1], p[2]);
    if (s) o.scale.set(s[0], s[1], s[2]);
    if (r) o.rotation.set(r[0], r[1], r[2]);
    scene.add(o);
    return o;
  };
  const sphere = (m, p, s = [1, 1, 1]) =>
    add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m), m, p, s);
  const cone = (m, p, r, h, rot) =>
    add(new THREE.Mesh(new THREE.ConeGeometry(r, h, 32), m), m, p, [1, 1, 1], rot);
  const torus = (m, p, major, minor, rot) =>
    add(new THREE.Mesh(new THREE.TorusGeometry(major, minor, 18, 48), m), m, p, [1, 1, 1], rot);
  const tube = (m, points, radius) => {
    for (const p of [points[0], points.at(-1)]) sphere(m, p.toArray(), [radius, radius, radius]);
    return add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 10, false),
        m
      ),
      m
    );
  };
  const faceZ = (x, y, extra = 0.035) =>
    -0.62 * Math.sqrt(Math.max(0.15, 1 - (x * x) / 4.2025 - ((y - 2) * (y - 2)) / 3.3856)) - extra;
  const eyes = (dark, y = 2.35, open = true, wink = false) => {
    if (!open) {
      tube(
        dark,
        [
          V(-0.82, y, faceZ(-0.82, y, 0.08)),
          V(-0.62, y - 0.12, faceZ(-0.62, y - 0.08, 0.08)),
          V(-0.42, y, faceZ(-0.42, y, 0.08))
        ],
        0.055
      );
      tube(
        dark,
        [
          V(0.42, y, faceZ(0.42, y, 0.08)),
          V(0.62, y - 0.08, faceZ(0.62, y - 0.08, 0.08)),
          V(0.82, y, faceZ(0.82, y, 0.08))
        ],
        0.055
      );
      return;
    }
    (wink ? [-0.62] : [-0.62, 0.62]).forEach((x) => {
      const z = faceZ(x, y, 0.06);
      sphere(mat(0xfffbeb, 0.32), [x, y, z], [0.328, 0.37, 0.116]);
      sphere(dark, [x, y, z - 0.09], [0.275, 0.323, 0.073]);
      sphere(mat(0xffffff, 0.12, 0, 0xffffff), [x + 0.075, y + 0.1, z - 0.158], [0.075, 0.075, 0.026]);
    });
  };
  const ears = (gold, pink) => {
    cone(gold, [-1.12, 3.6, 0], 0.715, 1.38, [0, 0, 0.38]);
    cone(gold, [1.12, 3.6, 0], 0.715, 1.38, [0, 0, -0.38]);
    cone(pink, [-1.12, 3.61, -0.384], 0.402, 0.84, [0, 0, 0.38]);
    cone(pink, [1.12, 3.61, -0.384], 0.402, 0.84, [0, 0, -0.38]);
  };
  const stripes = (orange) => {
    for (const x of [-0.424, 0, 0.424]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12,
          y = 3.725 - u * (x ? 0.53 : 0.689),
          a = x * (0.84 + 0.2 * u);
        pts.push(V(a, y, faceZ(a, y, 0.018)));
      }
      tube(orange, pts, 0.079);
    }
  };
  const noseMouth = (pink, dark, y = 1.98, mouthY = 1.76) => {
    const z = faceZ(0, y, 0.049);
    for (const side of [-1, 1])
      sphere(mat(0xffe9ae), [side * 0.205, mouthY + 0.067, -0.633], [0.323, 0.233, 0.101]);
    sphere(pink, [0, y, z], [0.19, 0.14, 0.07]);
    tube(
      dark,
      [
        V(-0.26, mouthY + 0.1, faceZ(-0.26, mouthY + 0.1, 0.11)),
        V(-0.13, mouthY, faceZ(-0.13, mouthY, 0.11)),
        V(0, mouthY + 0.08, faceZ(0, mouthY + 0.08, 0.12)),
        V(0.13, mouthY, faceZ(0.13, mouthY, 0.11)),
        V(0.26, mouthY + 0.1, faceZ(0.26, mouthY + 0.1, 0.11))
      ],
      0.035
    );
  };
  const whiskers = (dark, y = 1.68) => {
    for (const s of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        const v = y + i * 0.162;
        tube(
          dark,
          [
            V(s * 1.165, v, faceZ(1.165, v, 0.006)),
            V(s * 1.78, v + i * 0.098, -0.468),
            V(s * 2.338, v + i * 0.254, -0.378)
          ],
          0.035
        );
      }
  };
  const light = (key = 0xffe5c6, fill = 0xb8caff) => {
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x59627c, 2.12));
    const d = new THREE.DirectionalLight(key, 1.78);
    d.position.set(-4, 5, -6);
    scene.add(d);
    const p = new THREE.PointLight(fill, 2.4, 14);
    p.position.set(4, 2, -5);
    scene.add(p);
  };
  return { V, mat, sphere, cone, torus, tube, faceZ, eyes, ears, stripes, noseMouth, whiskers, light };
}
