import { show } from "../../../viewer.js";
import { catKit } from "../../../cat-kit.js";

function buildScene(THREE, scene) {
  const { group, mat, mesh, oval, line, tail, studio, shadow, paw, head, pi, sides, cream } = catKit(
    THREE,
    scene
  );
  studio("#73cbd1", "#ebf7de");
  const ginger = "#f6a144",
    stripe = "#cc5923",
    bow = "#119592";
  const cat = group(scene, [0, 0, 0], [0, -0.125, 0]);
  shadow(0, 0.03, 1.97, 1.41, 0.35);
  shadow(1.025, -0.5, 0.994, 0.64, 0.17);
  tail(
    cat,
    [
      [0, 0.42, -0.39],
      [0.6, 0.226, -0.53],
      [1.139, 0.289, -0.508],
      [1.379, 0.629, -0.315],
      [1.374, 0.963, -0.195],
      [1.21, 1.085, -0.145]
    ],
    0.155,
    [
      [0, ginger],
      [0.466, stripe],
      [0.55, ginger],
      [0.68, stripe],
      [0.76, ginger],
      [0.865, cream]
    ]
  );
  oval(cat, ginger, [0, 0.765, -0.085], [0.697, 0.834, 0.656]);
  oval(cat, cream, [0, 0.862, 0.302], [0.489, 0.677, 0.322]);
  for (const s of sides) {
    oval(cat, ginger, [0.524 * s, 0.477, -0.183], [0.342, 0.453, 0.451], [0, 0, s * 0.195]);
    paw(cat, [0.64 * s, 0.157, 0.052], cream, [0, s * 0.26, 0], 0.96);
    line(
      cat,
      ginger,
      [
        [0.394 * s, 1.002, 0.292],
        [0.335 * s, 0.721, 0.42],
        [0.271 * s, 0.312, 0.498]
      ],
      0.206
    );
    paw(cat, [0.269 * s, 0.168, 0.559], cream, null, 1.113);
    shadow(0.269 * s, 0.597, 0.49, 0.601, 0.37);
    shadow(0.646 * s, 0.072, 0.462, 0.538, 0.287);
  }
  head(cat, [0, 2, 0.071], [-0.086, 0.31, 0.094], {
    fur: ginger,
    bib: cream,
    stripe,
    iris: "#55b9a3",
    tongue: true
  });
  const ribbon = group(cat, [0, 1.114, 0.655], [-0.127, 0, -0.065]);
  for (const s of sides) {
    oval(ribbon, bow, [s * 0.228, 0.016, 0], [0.238, 0.168, 0.091], [0, s * 0.22, s * 0.21]);
    oval(ribbon, "#09636b", [s * 0.185, 0.016, 0.084], [0.109, 0.024, 0.012], [0, s * 0.19, s * 0.21]);
  }
  oval(ribbon, "#27b5a4", [0, 0, 0.079], [0.133, 0.127, 0.111]);
  const gold = mat("#ffbe30", { roughness: 0.3, metalness: 0.21 });
  oval(ribbon, gold, [0, -0.202, 0.063], [0.153, 0.155, 0.153]);
  mesh(ribbon, new THREE.TorusGeometry(0.153, 0.016, 10, 48), gold, [0, -0.18, 0.063], [pi / 2, 0, 0]);
  oval(ribbon, "#81422a", [0, -0.247, 0.209], [0.035, 0.035, 0.008]);
  line(
    ribbon,
    "#81422a",
    [
      [0, -0.25, 0.208],
      [0, -0.292, 0.188],
      [0, -0.331, 0.147]
    ],
    0.011
  );
  return { eye: [1.29, 3.25, 8.6], target: [0.125, 1.538, 0], fov: 24.8 };
}

show(buildScene);
