export function catKit(THREE, scene) {
  const T = THREE,
    pi = Math.PI,
    sides = [-1, 1],
    cream = "#fff6e5",
    rose = "#fb9296",
    ink = "#452735";
  const vec = (a) => new T.Vector3(...a);
  const sphere = new T.SphereGeometry(1, 48, 32),
    materials = new Map();
  function put(parent, obj, pos, rot) {
    parent.add(obj);
    obj.position.set(...pos);
    if (rot) obj.rotation.set(...rot);
    return obj;
  }
  function group(parent, pos = [0, 0, 0], rot) {
    return put(parent, new T.Group(), pos, rot);
  }
  function mat(color, options = {}) {
    return new T.MeshStandardMaterial({ color, roughness: 0.78, ...options });
  }
  function mesh(parent, geo, color, pos = [0, 0, 0], rot) {
    if (!color.isMaterial) {
      if (!materials.has(color)) materials.set(color, mat(color));
      color = materials.get(color);
    }
    const m = put(parent, new T.Mesh(geo, color), pos, rot);
    m.castShadow = m.receiveShadow = !color.isMeshBasicMaterial;
    return m;
  }
  function oval(parent, color, pos, size, rot) {
    const o = mesh(parent, sphere, color, pos, rot);
    o.scale.set(...size);
    return o;
  }
  function line(parent, color, pts, r, caps = true) {
    const curve = new T.CatmullRomCurve3(pts.map(vec));
    const o = mesh(
      parent,
      new T.TubeGeometry(curve, pts.length * 9, r, r > 0.08 ? 32 : 10, false),
      color
    );
    if (caps) for (const p of [pts[0], pts.at(-1)]) oval(parent, color, p, [r, r, r]);
    if (r < 0.03) o.castShadow = false;
    return o;
  }
  function tail(parent, pts, r, colors) {
    const map = canvas(1024, 4, (c) => {
      for (const [x, color] of colors) {
        c.fillStyle = color;
        c.fillRect(Math.round(x * 1024), 0, 1024, 4);
      }
    });
    line(parent, mat("#ffffff", { map }), pts, r, false);
    oval(parent, colors.at(-1)[1], pts.at(-1), [r, r, r]);
  }
  function soft(parent, color, pos, makePath, depth, round, rot) {
    const shape = new T.Shape();
    makePath(shape);
    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSegments: 7,
      steps: 1,
      bevelSize: round,
      bevelThickness: round,
      curveSegments: 16
    });
    geo.translate(0, 0, -depth / 2);
    return mesh(parent, geo, color, pos, rot);
  }
  function canvas(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  function studio(top, bottom) {
    scene.background = canvas(8, 512, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bottom);
      c.fillStyle = grad;
      c.fillRect(0, 0, 8, 512);
    });
    scene.add(new T.HemisphereLight(0xfffaff, 0xffdfdc, 1.72));
    const light = (p, c, i) => put(scene, new T.DirectionalLight(c, i), p);
    const key = light([-4, 7, 5], 0xfff1dd, 2.12);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 18 });
    key.shadow.normalBias = 0.013;
    key.shadow.bias = -0.00025;
    light([4, 2, 3], 0xe1f5ff, 0.64);
    light([1, 4, -4], 0xfff8f3, 2.4);
    const floor = mesh(
      scene,
      new T.PlaneGeometry(70, 70),
      new T.ShadowMaterial({ color: 0x371435, opacity: 0.054, depthWrite: false }),
      [0, 0, 0],
      [-pi / 2, 0, 0]
    );
    floor.castShadow = false;
  }
  const shade = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++)
      g.addColorStop(i / 12, "rgba(255,255,255," + Math.max(0, Math.exp((-i * i) / 27) - 0.005) + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function shadow(x, z, w, d, opacity = 0.28, y = 0.002) {
    mesh(
      scene,
      new T.PlaneGeometry(w * 2, d * 2),
      new T.MeshBasicMaterial({
        map: shade,
        color: 0x452238,
        transparent: true,
        opacity,
        depthWrite: false
      }),
      [x, y, z],
      [-pi / 2, 0, 0]
    );
  }
  function paw(parent, pos, color = cream, rot, scale = 1, pads = false) {
    const p = group(parent, pos, rot);
    p.scale.setScalar(scale);
    oval(p, color, [0, 0, 0], [0.226, 0.166, 0.261]);
    for (let i = -1; i <= 1; i++) {
      oval(p, color, [i * 0.115, -0.022, 0.143 - 0.028 * i * i], [0.104, 0.133, 0.15]);
      if (pads) oval(p, rose, [i * 0.114, -0.142, 0.146 - 0.027 * i * i], [0.045, 0.024, 0.058]);
    }
    if (pads) {
      oval(p, rose, [0, -0.159, -0.045], [0.106, 0.025, 0.072]);
      oval(p, rose, [0, -0.158, 0.004], [0.061, 0.023, 0.052]);
    }
    return p;
  }
  function ear(h, s, color, pink) {
    const e = group(h, [0.605 * s, 0.504, -0.005], [0, s * 0.38, 0]);
    e.scale.x = s;
    function contour(a) {
      a.moveTo(-0.33, -0.023);
      a.bezierCurveTo(-0.244, 0.236, 0.047, 0.507, 0.19, 0.565);
      a.bezierCurveTo(0.29, 0.607, 0.337, 0.128, 0.3, -0.083);
      a.bezierCurveTo(0.24, -0.27, -0.296, -0.24, -0.33, -0.023);
    }
    soft(e, color, [0, 0, 0], contour, 0.214, 0.107);
    const inset = soft(e, pink, [0.026, 0.054, 0.211], contour, 0.013, 0.038);
    inset.scale.set(0.752, 0.78, 0.85);
    for (let i = 0; i < 2; i++) {
      oval(
        e,
        cream,
        [0.056 + i * 0.113, 0.05, 0.258],
        [0.047, 0.126 - 0.023 * i, 0.043],
        [0, 0, -0.38 - 0.33 * i]
      );
    }
  }
  // Longitudes are measured from the nose. Paint markings directly onto the fur.
  function faceMap(o) {
    return canvas(2048, 1024, (c) => {
      c.translate(1024, 512);
      c.scale(1024 / pi, -1024 / pi);
      c.fillStyle = o.fur;
      c.fillRect(-pi, -pi / 2, 2 * pi, pi);
      const patch = (col, x, y, rx, ry, angle = 0) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, rx, ry, angle, 0, pi * 2);
        c.fill();
      };
      o.paint?.(c, patch);
      if (o.stripe) {
        patch(o.stripe, 0, 1.11, 0.108, 0.682);
        for (const s of sides) {
          patch(o.stripe, s * 0.382, 1.08, 0.094, 0.553, s * 0.136);
          patch(o.stripe, s * 1.52, 0.044, 0.588, 0.087, s * 0.194);
          patch(o.stripe, s * 1.59, -0.233, 0.566, 0.078, s * 0.124);
        }
      }
      if (o.bib) {
        c.fillStyle = o.bib;
        c.beginPath();
        c.moveTo(0, 0.29);
        c.bezierCurveTo(0.204, 0.29, 0.077, -0.285, 0.66, -0.408);
        c.bezierCurveTo(1.2, -0.487, 1.64, -1.06, 1.68, -1.6);
        c.lineTo(-1.68, -1.6);
        c.bezierCurveTo(-1.64, -1.06, -1.2, -0.487, -0.66, -0.408);
        c.bezierCurveTo(-0.077, -0.285, -0.204, 0.29, 0, 0.29);
        c.fill();
      }
      for (const s of sides) patch(o.blush || "#ff9890", 0.689 * s, -0.318, 0.137, 0.061, -s * 0.045);
    });
  }
  function head(parent, pos, rot, o) {
    const h = group(parent, pos, rot),
      scale = o.scale || 1;
    h.scale.setScalar(scale);
    const geo = new T.SphereGeometry(1, 112, 80, -pi / 2);
    // SphereGeometry starts at -X. Rotate its UV seam to the back of the head.
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i);
      a.setXYZ(i, a.getX(i) * 1.044 * (1 - 0.119 * y), y * 0.865, a.getZ(i) * 0.88);
    }
    geo.computeVertexNormals();
    mesh(h, geo, mat("#ffffff", { map: faceMap(o) }));
    const front = (x, y) =>
      0.88 * Math.sqrt(1 - (y / 0.865) ** 2 - (x / (1.044 * (1 - (0.119 * y) / 0.865))) ** 2);
    const milk = o.muzzle || o.bib || cream;
    const pupil = mat("#21192a", { roughness: 0.36 }),
      glint = new T.MeshBasicMaterial({ color: "#ffffff" });
    const pen = o.pen || ink;
    for (const s of sides) {
      ear(h, s, o.ears?.[(s + 1) / 2] || o.fur, o.pink || rose);
      const x = 0.401 * s,
        y = -0.057;
      if (o.sleep || o.happy || o.wink === s) {
        const path = [];
        for (let i = -4; i <= 4; i++) {
          const u = x + i * 0.039,
            v = y + (o.sleep ? -0.062 : 0.085) * (1 - (i / 4) ** 2);
          path.push([u, v, front(u, v) + 0.015]);
        }
        line(h, pen, path, 0.025);
      } else {
        const eye = group(h, [x, y, front(x, y)], [0.048, s * 0.301, 0]);
        eye.scale.setScalar(o.eyeScale || 1);
        oval(eye, "#302134", [0, 0, 0], [0.193, 0.211, 0.082]);
        oval(eye, o.iris || "#55b5a6", [0, -0.01, 0.023], [0.172, 0.189, 0.081]);
        const gaze = group(eye, [o.look?.[0] || 0, 0.016 + (o.look?.[1] || 0), 0.062]);
        oval(gaze, pupil, [0, 0, 0], [0.13, 0.161, 0.077]);
        oval(gaze, glint, [-0.048, 0.06, 0.069], [0.046, 0.046, 0.019]);
        oval(gaze, glint, [0.038, -0.046, 0.072], [0.019, 0.019, 0.01]);
      }
      oval(h, milk, [0.109 * s, -0.225, 0.839], [0.166, 0.132, 0.082]);
      for (let i = 0; i < 3; i++) {
        const v = -0.23 - i * 0.086;
        line(
          h,
          o.whisker || "#71444a",
          [
            [s * 0.708, v, front(0.708, v) - 0.012],
            [s * 1.033, v + 0.064 - i * 0.061, 0.559],
            [s * (1.319 - 0.031 * i), v + 0.09 - i * 0.118, 0.491]
          ],
          0.01
        );
      }
    }
    if (o.tongue) {
      oval(h, ink, [0, -0.326, 0.842], [0.098, 0.119, 0.048]);
      oval(h, "#ff7989", [0, -0.381, 0.878], [0.075, 0.064, 0.027]);
    }
    for (const s of sides)
      line(
        h,
        ink,
        [
          [0, -0.221, 0.929],
          [s * 0.07, -0.283, 0.921],
          [s * 0.136, -0.281, 0.916],
          [s * 0.178, -0.247, 0.911]
        ],
        0.015
      );
    const nose = soft(
      h,
      o.nose || "#c9636d",
      [0, -0.165, 0.931],
      (a) => {
        a.moveTo(-0.065, 0.009);
        a.bezierCurveTo(-0.066, 0.045, 0.066, 0.045, 0.065, 0.009);
        a.bezierCurveTo(0.064, -0.008, 0.014, -0.054, 0, -0.054);
        a.bezierCurveTo(-0.014, -0.054, -0.064, -0.008, -0.065, 0.009);
      },
      0.017,
      0.016
    );
    oval(nose, "#ffbbc0", [-0.024, 0.019, 0.026], [0.016, 0.009, 0.006]);
    return h;
  }
  return {
    group,
    mat,
    mesh,
    oval,
    line,
    tail,
    soft,
    canvas,
    studio,
    shadow,
    paw,
    head,
    pi,
    sides,
    cream,
    rose,
    ink
  };
}
