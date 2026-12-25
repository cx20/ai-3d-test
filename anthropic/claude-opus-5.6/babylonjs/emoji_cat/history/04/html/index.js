// 🐱 Claude Opus 5.6 + Babylon.js  No.04「折り紙のような多面体の絵文字」
// 丸みを平らな三角形の面に置きかえ、面ごとの明暗だけで立体を見せる。
// 黄色い顔、オレンジの縞、ピンクの内耳、八角形の黒い目、逆三角の鼻、折れ線の口、灰色のひげ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#4B5A8FFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.22, 1.42, 6.5, new Vector3(0, 0.22, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 14;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    // 縦長の画面でもひげが切れないよう、短い辺を基準に画角を決める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.4), scene);
    sky.intensity = 0.7;
    sky.groundColor = Color3.FromHexString("#F0A07C");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.8, -0.8, 1), scene);
    key.position.set(-4, 4, -5);
    key.intensity = 0.38;
    // 影の奥行きの範囲をモデルの周辺に絞る。初期値のままでは広すぎて影が出ない。
    key.shadowMinZ = 1;
    key.shadowMaxZ = 16;
    const back = new BABYLON.DirectionalLight("back", new Vector3(-0.6, -0.2, -1), scene);
    back.intensity = 0.24;

    const paper = new BABYLON.StandardMaterial("paper", scene);
    paper.specularColor = Color3.Black();
    paper.backFaceCulling = false;
    const ink = new BABYLON.StandardMaterial("ink", scene);
    ink.specularColor = new Color3(0.35, 0.35, 0.35);
    ink.specularPower = 30;

    const YELLOW = "#FFC022", ORANGE = "#FF8F24", PINK = "#FFC6CA", BLACK = "#120D0C", GRAY = "#B0B0B4";
    const shadow = new BABYLON.ShadowGenerator(1024, key);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.006;
    shadow.normalBias = 0.01;
    shadow.darkness = 0.3;

    // 三角形の一覧から、面ごとに法線と色を持つ mesh を作る。center より外を表とする。
    function facets(name, mat, triangles, center) {
        const data = new BABYLON.VertexData();
        data.positions = []; data.normals = []; data.colors = []; data.indices = [];
        triangles.forEach(({ points, hex }, i) => {
            let [a, b, c] = points;
            let n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
            if (Vector3.Dot(n, a.add(b).add(c).scale(1 / 3).subtract(center)) < 0) n = n.negate();
            else [b, c] = [c, b];
            // 折り目が見えるよう、面ごとに明るさをわずかに変える。
            const color = Color3.FromHexString(hex).scale(0.95 + 0.1 * Math.abs(Math.sin(i * 2.4)));
            [a, b, c].forEach((p, j) => {
                data.positions.push(...p.asArray());
                data.normals.push(...n.asArray());
                data.colors.push(color.r, color.g, color.b, 1);
                data.indices.push(i * 3 + j);
            });
        });
        const mesh = new BABYLON.Mesh(name, scene);
        data.applyToMesh(mesh);
        mesh.material = mat;
        mesh.receiveShadows = true;
        shadow.addShadowCaster(mesh);
        return mesh;
    }

    // 顔：高さごとに輪を作り、半マスずつずらしながら三角形でつなぐ。
    const SIDES = 14;
    const levels = [
        [-1.03, 0.42, 0.34], [-0.86, 0.9, 0.7], [-0.42, 1.2, 0.95], [0.1, 1.17, 0.98],
        [0.52, 1.03, 0.84], [0.86, 0.72, 0.56], [1.02, 0.3, 0.26]
    ];
    const ring = levels.map(([y, rx, rz], i) => Array.from({ length: SIDES }, (_, j) => {
        const a = 2 * Math.PI * (j + (i % 2) / 2) / SIDES;
        const square = (Math.abs(Math.sin(a)) ** 2.3 + Math.abs(Math.cos(a)) ** 2.3) ** (-1 / 2.3);
        return new Vector3(rx * square * Math.sin(a), y, -rz * square * Math.cos(a));
    }));
    const shell = [];
    const tint = points => {
        const c = points[0].add(points[1]).add(points[2]).scale(1 / 3);
        return c.y > 0.6 && Math.abs(c.x) > 0.1 && Math.abs(c.x) < 0.4 ? ORANGE : YELLOW;
    };
    const add = (...points) => shell.push({ points, hex: tint(points) });
    for (let i = 0; i < ring.length - 1; i++) {
        const [low, high] = [ring[i], ring[i + 1]];
        for (let j = 0; j < SIDES; j++) {
            const next = (j + 1) % SIDES;
            if (i % 2 === 0) {
                add(low[j], low[next], high[j]);
                add(high[j], high[next], low[next]);
            } else {
                add(high[j], high[next], low[j]);
                add(low[j], low[next], high[next]);
            }
        }
    }
    [[ring[0], -1.06], [ring[ring.length - 1], 1.05]].forEach(([edge, y]) =>
        edge.forEach((p, j) => add(p, edge[(j + 1) % SIDES], new Vector3(0, y, 0))));
    facets("head", paper, shell, Vector3.Zero());

    // 正面から見た (x, y) に、顔の面までの奥行きを調べて部品を置く。
    scene.meshes.forEach(mesh => mesh.computeWorldMatrix(true));
    const front = (x, y) => {
        const hit = new BABYLON.Ray(new Vector3(x, y, -5), Vector3.Forward(), 10).intersectsMesh(scene.getMeshByName("head"));
        return hit.hit ? hit.pickedPoint.z : 0;
    };

    // 多角形の輪郭を2枚重ね、手前を小さくした宝石形。
    function gem(name, hex, outline, z, height, shrink) {
        const middle = outline.reduce((sum, p) => sum.add(p)).scale(1 / outline.length);
        const base = outline.map(p => new Vector3(p.x, p.y, z + 0.08));
        const top = outline.map(p => Vector3.Lerp(middle, p, shrink)).map(p => new Vector3(p.x, p.y, z - height));
        const triangles = [];
        outline.forEach((_, i) => {
            const j = (i + 1) % outline.length;
            triangles.push({ points: [base[i], base[j], top[i]], hex }, { points: [top[i], top[j], base[j]], hex });
            triangles.push({ points: [top[i], top[j], new Vector3(middle.x, middle.y, z - height)], hex });
        });
        return facets(name, ink, triangles, new Vector3(middle.x, middle.y, z + 0.08));
    }
    // 角ばった棒を折れ線に沿ってつなぐ。
    function stick(name, hex, path, radius) {
        const mesh = MeshBuilder.CreateTube(name, { path, radiusFunction: radius, tessellation: 4, cap: BABYLON.Mesh.CAP_ALL }, scene);
        mesh.convertToFlatShadedMesh();
        const mat = ink.clone(name);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.Black();
        mesh.material = mat;
        shadow.addShadowCaster(mesh);
    }

    for (const s of [-1, 1]) {
        const at = (x, y, z) => new Vector3(x * s, y, z);

        // 耳：前後に稜線を持つ三角の板。手前の面を折り込んで内耳にする。
        const tip = at(1.0, 1.56, 0.06), outer = at(1.16, 0.1, 0.02), inner = at(0.3, 0.84, 0);
        const rear = at(0.74, 0.66, 0.32), sink = at(0.82, 0.78, 0.04);
        const core = at(0.83, 0.85, 0.12);
        const rim = p => Vector3.Lerp(p, at(0.86, 0.86, 0), 0.26).add(new Vector3(0, 0, -0.12));
        const [tipIn, outerIn, innerIn] = [tip, outer, inner].map(rim);
        const yellow = (...points) => ({ points, hex: YELLOW });
        facets("ear", paper, [
            yellow(tip, outer, rear), yellow(tip, inner, rear), yellow(outer, inner, rear),
            yellow(tip, outer, tipIn), yellow(outer, outerIn, tipIn),
            yellow(tip, inner, tipIn), yellow(inner, innerIn, tipIn),
            yellow(outer, inner, outerIn), yellow(inner, innerIn, outerIn)
        ], core);
        facets("innerEar", paper, [[tipIn, outerIn], [outerIn, innerIn], [innerIn, tipIn]]
            .map(edge => ({ points: [...edge, sink], hex: PINK })), at(0.83, 0.85, 1));

        const eye = Array.from({ length: 8 }, (_, i) => {
            const a = Math.PI * (i + 0.5) / 4;
            return at(0.56 + 0.19 * Math.cos(a), 0.12 + 0.23 * Math.sin(a), 0);
        });
        gem("eye", BLACK, eye, front(0.56, 0.12), 0.08, 0.62);
        const glint = [[-0.09, 0.2], [-0.02, 0.24], [-0.02, 0.15]].map(([x, y]) =>
            new Vector3(0.56 * s + x, y, front(0.56, 0.12) - 0.085));
        const shine = facets("glint", paper.clone("glint"), [{ points: glint, hex: "#FFFFFF" }], new Vector3(0.56 * s, 0.12, 0));
        shine.material.emissiveColor = Color3.White();

        const lip = (x, y) => at(x, y, front(x, y) - 0.03);
        stick("mouth", BLACK, [lip(0, -0.26), lip(0.07, -0.46), lip(0.22, -0.55), lip(0.36, -0.49), lip(0.44, -0.34)], () => 0.05);

        [[-0.14, 0.05], [-0.3, -0.3], [-0.46, -0.6]].forEach(([y0, y1], i) => {
            const z = front(0.9, y0);
            stick("whisker", GRAY, [at(0.86, y0, z + 0.03), at(i === 1 ? 1.52 : 1.42, y1, z - 0.08)], j => [0.045, 0.012][j]);
        });
    }

    gem("nose", BLACK, [[-0.22, -0.08], [0.22, -0.08], [0.09, -0.27], [-0.09, -0.27]].map(([x, y]) => new Vector3(x, y, 0)),
        front(0, -0.17), 0.13, 0.55);

    return scene;
};

export default createScene;
