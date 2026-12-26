export function emojiKit(THREE, scene) {
  const T = THREE,
    pi = Math.PI,
    sides = [-1, 1];
  function group(parent, pos = [0, 0, 0], rot) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    return o;
  }
  function mat(color, roughness = 0.68, extra = {}) {
    return new T.MeshStandardMaterial({ color, roughness, ...extra });
  }
  function mesh(parent, geo, m, pos = [0, 0, 0], rot) {
    const o = new T.Mesh(geo, m.isMaterial ? m : mat(m));
    parent.add(o);
    o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial;
    return o;
  }
  function studio(top, low, ambient = 1.76, keyPower = 2.05) {
    const sky = new T.SphereGeometry(45, 40, 144);
    const colors = [],
      point = sky.attributes.position;
    for (let i = 0; i < point.count; i++) {
      const y = point.getY(i) / 45;
      const f = T.MathUtils.smoothstep(y, -0.335, 0.353);
      colors.push(...new T.Color(low).lerp(new T.Color(top), f).toArray());
    }
    sky.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    mesh(scene, sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }));
    scene.add(new T.HemisphereLight(0xfffaff, 0xffded4, ambient));
    function sun(pos, color, intensity) {
      const light = new T.DirectionalLight(color, intensity);
      scene.add(light);
      light.position.set(...pos);
      return light;
    }
    const key = sun([-4, 6, 6], 0xfff1de, keyPower);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.normalBias = 0.009;
    key.shadow.bias = -0.0003;
    Object.assign(key.shadow.camera, {
      left: -2.55,
      right: 2.55,
      top: 2.55,
      bottom: -2.55,
      near: 1,
      far: 18
    });
    sun([4, 2, 3], 0xeafbff, 0.615);
    sun([3, 4, -4], 0xfff4dd, 2.68);
    sun([-4, -1, -3], 0xffe2d9, 0.93);
  }
  function oval(parent, m, pos, size, rot, geo = new T.SphereGeometry(1, 56, 36)) {
    const o = mesh(parent, geo, m, pos, rot);
    o.scale.set(...size);
    return o;
  }
  function line(parent, m, pts, r, rounded = true) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const o = mesh(parent, new T.TubeGeometry(curve, pts.length * 9, r, 14, false), m);
    if (rounded) for (const p of [pts[0], pts.at(-1)]) oval(parent, m, p, [r, r, r]);
    return o;
  }
  function shape(parent, m, pos, path, depth, bevel, rot) {
    const s = new T.Shape();
    path(s);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth,
      bevelSegments: 9,
      bevelThickness: bevel,
      bevelSize: bevel,
      curveSegments: 20
    });
    g.translate(0, 0, -depth / 2);
    return mesh(parent, g, m, pos, rot);
  }
  function ear(s) {
    s.moveTo(-0.389, -0.16);
    s.bezierCurveTo(-0.39, 0.017, 0.075, 0.491, 0.251, 0.527);
    s.bezierCurveTo(0.369, 0.554, 0.46, -0.017, 0.355, -0.329);
    s.bezierCurveTo(0.267, -0.48, -0.376, -0.344, -0.389, -0.16);
  }
  function nose(s) {
    s.moveTo(-0.117, 0.017);
    s.bezierCurveTo(-0.12, 0.082, 0.119, 0.082, 0.117, 0.017);
    s.bezierCurveTo(0.117, -0.014, 0.029, -0.098, 0, -0.098);
    s.bezierCurveTo(-0.031, -0.098, -0.117, -0.014, -0.117, 0.017);
  }
  function smile(parent, m, center, width, height, r, droop = 0) {
    const [x, y, z] = center;
    for (const s of sides)
      line(
        parent,
        m,
        [
          [x, y, z],
          [x + s * 0.28 * width, y - 0.81 * height, z],
          [x + s * 0.58 * width, y - height, z],
          [x + s * 0.83 * width, y - 0.78 * height, z - 0.015],
          [x + s * width, y - 0.28 * height, z - droop]
        ],
        r
      );
  }
  function bead(parent, pos, size, base, angle = 0) {
    const eye = group(parent, pos, [0, angle, 0]);
    eye.scale.set(...size);
    oval(eye, base, [0, 0, 0], [1, 1, 1]);
    const white = new T.MeshBasicMaterial({ color: "#fffdf8" });
    oval(eye, white, [-0.293, 0.358, 0.882], [0.219, 0.196, 0.112]);
    oval(eye, white, [0.383, -0.214, 0.901], [0.091, 0.081, 0.052]);
    return eye;
  }
  // Project elliptical markings onto the same curved surface as the head.
  function stripes(parent, m, project, brow, flank) {
    function spot(cx, cy, rx, ry, tilt, point) {
      const g = new T.BufferGeometry();
      // Concentric rings keep the faces of each stripe close to the skull.
      const positions = point(cx, cy),
        indices = [];
      const rings = 24,
        n = 64;
      for (let i = 1; i <= rings; i++) {
        for (let j = 0; j < n; j++) {
          const t = (j * 2 * pi) / n,
            u = (i / rings) * Math.cos(t),
            v = (i / rings) * Math.sin(t);
          const x = cx + rx * u + tilt * v,
            y = cy + ry * v;
          positions.push(...point(x, y));
          const a = 1 + (i - 1) * n + j,
            b = 1 + (i - 1) * n + ((j + 1) % n);
          if (i === 1) indices.push(0, a, b);
          else indices.push(a - n, a, b, b, b - n, a - n);
        }
      }
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const stripe = mesh(parent, g, m);
      stripe.material.side = T.DoubleSide;
      stripe.castShadow = false;
    }
    for (const [x, y, w, h, d] of brow) {
      spot(x, y, w, h, d, (u, v) =>
        project(Math.sin(u), Math.cos(u) * Math.cos(v), Math.cos(u) * Math.sin(v), 1.003)
      );
    }
    for (const s of sides)
      for (const [x, y, w, h, d] of flank) {
        spot(x, y, w, h, d, (u, v) =>
          project(s * Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v), 1.003)
        );
      }
  }
  function sculpt(parent, m, project) {
    const g = new T.SphereGeometry(1, 144, 96);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...project(p.getX(i), p.getY(i), p.getZ(i), 1));
    g.computeVertexNormals();
    return mesh(parent, g, m);
  }
  return {
    pi,
    sides,
    group,
    mat,
    mesh,
    studio,
    oval,
    line,
    shape,
    ear,
    nose,
    smile,
    bead,
    stripes,
    sculpt
  };
}
