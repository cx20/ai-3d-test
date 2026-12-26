import { show } from "../../../viewer.js";
import { emojiKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { pi, sides, group, mesh, mat, oval, studio } = emojiKit(THREE, scene);
  studio("#89b0eb", "#f1e3fa", 2.19, 1.94);
  const T = THREE,
    dark = "#422433",
    gold = "#ffbd29",
    honey = "#ffad16",
    cream = "#fff3cd";
  const positions = [],
    colors = [];
  // Each triangle has a single normal and its own enamel colour.
  function triangle(a, b, c, tint) {
    const color = new T.Color(tint);
    for (const p of [a, b, c]) {
      positions.push(...p);
      colors.push(color.r, color.g, color.b);
    }
  }
  function quad(a, b, c, d, color, second = color) {
    triangle(a, b, c, color);
    triangle(a, c, d, second);
  }
  function vertex(radius, index, z) {
    const t = (pi * index) / 14;
    return [
      1.327 * radius * Math.sin(t) * (1 - 0.108 * radius * Math.cos(t)),
      1.121 * radius * Math.cos(t),
      z
    ];
  }
  const palette = ["#ffc532", "#ffd043", gold, "#ffc52a", "#ffba1e"];
  const rings = [
    [0, -0.993],
    [0.561, -0.838],
    [0.833, -0.535],
    [1, 0],
    [0.816, 0.541],
    [0.563, 0.802],
    [0.302, 0.937],
    [0, 0.976]
  ];
  for (let j = 0; j < rings.length - 1; j++) {
    const [r, z] = rings[j],
      [next, d] = rings[j + 1];
    for (let i = 0; i < 14; i++) {
      const a = vertex(r, i, z),
        b = vertex(r, i + 1, z),
        c = vertex(next, i + 1, d),
        e = vertex(next, i, d);
      let main = palette[(3 * i + j) % 5],
        second = palette[(i + j * 2) % 5];
      if (i > 9 && j >= 4 && j <= 5) {
        main = "#ffe497";
        second = "#ffedab";
      }
      if (i > 8 && j === 6) {
        main = cream;
        second = "#ffeebc";
      }
      quad(a, e, c, b, main, second);
    }
  }
  // Short kite-shaped tiger markings follow the folds in the head.
  for (const [i, width, length] of [
    [0, 0.448, 0.855],
    [2, 0.414, 0.682],
    [6, 0.397, 0.694],
    [8, 0.32, 0.563]
  ]) {
    const tip = vertex(0.816 - 0.253 * length, i, 0.556 + 0.261 * length);
    const middle = vertex(0.825, i, 0.552),
      top = vertex(1.005, i, 0);
    for (const sign of i === 0 ? [1] : sides) {
      const outer = vertex(1.001, i + sign * width, 0);
      const edge = vertex(0.821, i + 0.67 * sign * width, 0.551);
      const end = vertex(0.834, i, -0.535);
      if (sign > 0) {
        quad(top, middle, edge, outer, "#ed7015", "#fb7616");
        triangle(middle, tip, edge, "#ee6415");
        triangle(top, outer, end, "#f67515");
      } else {
        quad(top, outer, edge, middle, "#ff8919", "#f07314");
        triangle(middle, edge, tip, "#fa8212");
        triangle(top, end, outer, "#ea7011");
      }
    }
  }
  const peak = [1.095, 1.413, -0.212],
    foot = [0.298, 0.677, -0.156],
    corner = [1.241, 0.198, -0.158];
  const p = [1.036, 1.147, 0.075],
    q = [0.581, 0.678, 0.146],
    r = [1.096, 0.401, 0.127];
  quad(peak, foot, q, p, gold, "#ffd74b");
  quad(peak, p, r, corner, honey, gold);
  quad(foot, corner, r, q, gold, honey);
  const hollow = [0.955, 0.774, 0.033];
  triangle(p, q, hollow, "#ff8e82");
  triangle(q, r, hollow, "#ffb293");
  triangle(r, p, hollow, "#f76a6b");
  const back = [0.914, 0.709, -0.531];
  triangle(peak, back, foot, honey);
  triangle(corner, back, peak, gold);
  triangle(foot, back, corner, honey);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const facets = mat("#ffffff", 0.744, { flatShading: true, vertexColors: true, side: T.DoubleSide });
  const onyx = mat(dark, 0.479, { flatShading: true });
  const white = new T.MeshBasicMaterial({ color: "#fffdf3" });
  function gem(parent, m, xyz, scale, detail = 0) {
    return oval(parent, m, xyz, scale, null, new T.IcosahedronGeometry(1, detail));
  }
  function segment(parent, a, b, u, v, m = onyx) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b);
    const o = mesh(
      parent,
      new T.CylinderGeometry(v, u, from.distanceTo(to), 6),
      m,
      from.clone().lerp(to, 0.5).toArray()
    );
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
  }
  for (const s of sides) {
    const half = group(scene);
    half.scale.x = s;
    mesh(half, geo, facets);
    const eye = group(half, [0.549, 0.029, 0.899], [0, 0.283, 0]);
    gem(eye, onyx, [0, 0, 0], [0.17, 0.185, 0.098], 1);
    gem(eye, white, [-0.046 * s, 0.051, 0.089], [0.033, 0.033, 0.017]);
    for (let n = 0; n < 3; n++) {
      const y = -0.154 - 0.157 * n;
      segment(
        half,
        [0.81, y, 0.67 - 0.07 * n],
        [1.616 - 0.041 * n, y + 0.163 - 0.183 * n, 0.532 - 0.04 * n],
        0.033,
        0.01
      );
    }
    const mouth = [
      [0, -0.304, 0.991],
      [0.137, -0.423, 0.964],
      [0.277, -0.417, 0.941],
      [0.372, -0.336, 0.936]
    ];
    for (let i = 1; i < mouth.length; i++) {
      segment(half, mouth[i - 1], mouth[i], 0.026, 0.026);
      gem(half, onyx, mouth[i], [0.027, 0.027, 0.027]);
    }
  }
  segment(scene, [0, -0.19, 1.016], [0, -0.314, 0.99], 0.026, 0.025);
  mesh(
    scene,
    new T.ConeGeometry(0.164, 0.176, 3),
    mat("#fa6677", 0.48, { flatShading: true }),
    [0, -0.206, 1.026],
    [0, 0, pi]
  );
  return { eye: [0, 0.298, 8.77], target: [0, 0.139, 0], fov: 24.1 };
}

show(buildScene);
