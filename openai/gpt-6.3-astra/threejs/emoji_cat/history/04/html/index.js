import { show } from "../../../viewer.js";
import { emojiKit } from "../../../emoji-kit.js";

function buildScene(THREE, scene) {
  const { studio, mat } = emojiKit(THREE, scene);
  studio("#9c94de", "#f0c5ef", 2.044, 1.635);
  const T = THREE,
    ink = "#452233",
    orange = "#ef751c",
    yellow = "#ffca32",
    amber = "#f8a328";
  const cream = "#fff3be",
    pink = "#fb7083";
  // Half widths of the silhouette, from the crown to the chin.
  const widths = [5, 8, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 10, 8, 6];
  const voxels = new Map();
  function add(x, y, z, c) {
    voxels.set([x, y, z].join(","), [x, y, z, c]);
  }
  for (let x = -14; x <= 14; x++) {
    const a = Math.abs(x);
    for (let y = 14; y >= -10; y--) {
      const inHead = a <= widths[10 - y],
        ear = y >= 3 && y <= 14 && a >= y - 1 && a <= 13 + (y < 14 ? 1 : 0);
      if (!ear && !inHead) continue;
      let depth = 0,
        tint = yellow,
        back = amber,
        edge = false;
      if (inHead) {
        const w = widths[10 - y];
        depth = 2 + Math.round(6.74 * Math.sqrt(Math.max(0, 1 - (a / 14.85) ** 2 - (y / 10.94) ** 2)));
        edge = a === w || a > widths[9 - y] || a > widths[11 - y] || Math.abs(y) === 10;
        if ((a <= 1 && y >= 7) || (a === 0 && y === 6) || (a >= 3 && a <= 4 && y >= 7)) tint = orange;
        if (((y === 3 || y === 4) && a >= 11) || (y === 1 && a >= 12)) tint = orange;
        if (tint === yellow && edge) tint = amber;
        if (a <= 5 && y <= -2 && y >= -7 && Math.abs(y + 4.5) + Math.max(0, a - 3) < 4) tint = cream;
        if (a >= 5 && a <= 7 && y >= -1 && y <= 2) {
          tint = ink;
          if (y === 1 && ((x < 0 && a === 7) || (x > 0 && a === 5))) tint = "#fffefa";
          if (y === -1 && a === 6) tint = "#87524b";
        }
        if ((y === -2 && a <= 1) || (y === -3 && !a)) tint = pink;
        if ((y === -4 && (!a || a === 4)) || (y === -5 && a >= 1 && a <= 3)) tint = ink;
        if (y === -2 && a >= 8 && a <= 10) tint = "#ff9671";
      } else {
        depth = 1 + (14 - y > 1 ? 1 : 0);
        tint = a === 14 || y === 14 || a === y - 1 ? amber : yellow;
        if (a >= y + 2 && a <= 12 && y <= 10) tint = pink;
        if (a >= y + 1 && a <= 12 && y === 11) tint = "#ffad96";
      }
      for (let z = -depth; z <= depth; z++) {
        const c = z === depth ? tint : (edge || !inHead) && z < 0 ? back : z < 0 ? "#ffb52b" : yellow;
        add(x, y, z, c);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let n = 0; n < 3; n++)
      for (let i = 0; i < 7; i++) {
        const x = s * (10 + i),
          y = -3 - 2 * n + (1 - n) * Math.floor((i + 1) / 3);
        add(x, y, 6, ink);
        if (i > 0 && (i + 1) % 3 === 0 && n !== 1) add(x, y - 1 + n, 6, ink);
      }
  }
  // Keep exposed bricks only, then draw them all in one instanced mesh.
  const offsets = [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1]
  ];
  const shell = Array.from(voxels.values()).filter(([x, y, z]) =>
    offsets.some(([u, v, w]) => !voxels.has([x + u, y + v, z + w].join(",")))
  );
  const cube = new T.BoxGeometry(1, 1, 1, 4, 4, 4);
  const pos = cube.attributes.position,
    normal = cube.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(pos, i);
    const inner = v.clone().clampScalar(-0.443, 0.443);
    const n = v.sub(inner).normalize();
    pos.setXYZ(i, ...inner.addScaledVector(n, 0.057).toArray());
    normal.setXYZ(i, ...n.toArray());
  }
  const blocks = new T.InstancedMesh(cube, mat("#ffffff", 0.678), shell.length);
  const matrix = new T.Matrix4();
  shell.forEach(([x, y, z, c], i) => {
    blocks.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    blocks.setColorAt(i, new T.Color(c));
  });
  blocks.castShadow = blocks.receiveShadow = true;
  blocks.scale.setScalar(0.098);
  scene.add(blocks);
  return { eye: [0.202, 0.854, 9.96], target: [0, 0.183, 0], fov: 21.92 };
}

show(buildScene);
