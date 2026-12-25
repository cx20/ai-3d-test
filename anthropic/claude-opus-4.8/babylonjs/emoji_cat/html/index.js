// 🐱 Claude Opus 4.8 + Babylon.js  No.01「基本meshをそのまま組み上げる」
// 下ぶくれの黄色い丸顔、先の丸い三角の耳と淡いピンクの内耳、額から下りる2本のオレンジの縞、
// 縦長の黒い目、黒い逆三角の鼻、ω 形の口、左右3本ずつの灰色のひげ。
// 球・円錐・チューブといった基本meshだけで、絵文字の各部品を素直に組み立てる。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#D8ECE6FF");

    // 正面(顔の前)は -Z。カメラは -Z 側から原点を見る。
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.5, 6.6, new Vector3(0, 0.1, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 3.2;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.1, 1, -0.4), scene);
    sky.intensity = 0.85;
    sky.groundColor = Color3.FromHexString("#C7A58A");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.45, -0.6, 1), scene);
    key.intensity = 0.35;

    function material(name, hex, gloss = 0.08, power = 32) {
        const mat = new StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FFC022");
    const orange = material("orange", "#FF9A30");
    const pink = material("pink", "#FFD0D2");
    const black = material("black", "#0C0806", 0.6, 80);
    const white = material("white", "#FFFFFF", 0.2);
    const gray = material("gray", "#9B9B9B");

    // ---- 顔：球を少し平たくし、下ほど横へ広げて頬をふくらませる(下ぶくれ) ----
    const FW = 1.16, FH = 1.03, FD = 0.82;
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const pos = head.getVerticesData("position");
    for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2];
        const widen = 1 + 0.12 * Math.max(0, -y);        // 下半分を少し横に張り出す
        pos[i] = x * FW * widen;
        pos[i + 1] = y * FH;
        pos[i + 2] = z * FD;
    }
    head.updateVerticesData("position", pos);
    head.createNormals(true);
    head.material = yellow;

    // 顔表面の前側(-Z)の位置。各部品をこの面の少し手前に置く。
    const faceZ = (x, y) => {
        const widen = 1 + 0.12 * Math.max(0, -y / FH);
        const u = x / (FW * widen), v = y / FH;
        const t = Math.max(0, 1 - u * u - v * v);
        return -FD * Math.sqrt(t);
    };

    // 両端が丸くなるチューブ(縞・口・ひげに使う)。
    function stroke(name, mat, points, radius, tess = 12) {
        const path = Curve3.CreateCatmullRomSpline(points, 12, false).getPoints();
        const last = path.length - 1;
        const mesh = MeshBuilder.CreateTube(name, {
            path, tessellation: tess, cap: BABYLON.Mesh.CAP_ALL,
            radiusFunction: i => radius * Math.sqrt(Math.max(0.04, 1 - (1 - Math.min(i, last - i) / (last / 2)) ** 2))
        }, scene);
        mesh.material = mat;
        return mesh;
    }

    for (const s of [-1, 1]) {
        // ---- 耳：円錐を薄くつぶし、外へ傾けて頭の上に。先は丸みを残す ----
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.14, diameterBottom: 1.12, height: 1.25, tessellation: 40 }, scene);
        ear.material = yellow;
        ear.scaling.set(1, 1, 0.42);
        ear.rotation.z = -s * 0.42;
        ear.rotation.x = -0.12;
        ear.position.set(s * 0.62, 1.18, -0.08);

        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.08, diameterBottom: 0.72, height: 0.9, tessellation: 32 }, scene);
        inner.material = pink;
        inner.scaling.set(1, 1, 0.42);
        inner.rotation.z = -s * 0.42;
        inner.rotation.x = -0.12;
        inner.position.set(s * 0.6, 1.1, -0.2);

        // ---- 額の縞：てっぺん付近から下りる2本。顔表面に沿わせる ----
        const sp = [];
        for (let i = 0; i <= 10; i++) {
            const y = 1.0 - 0.52 * (i / 10);
            const x = s * (0.12 + 0.16 * (i / 10));
            sp.push(new Vector3(x, y, faceZ(x, y) - 0.02));
        }
        stroke("stripe", orange, sp, 0.052, 10);

        // ---- 目：縦長の黒い楕円 + 小さな白いハイライト ----
        const ex = 0.46, ey = 0.08;
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 1, segments: 24 }, scene);
        eye.scaling.set(0.3, 0.44, 0.22);
        eye.position.set(s * ex, ey, faceZ(s * ex, ey) + 0.02);
        eye.material = black;
        const hi = MeshBuilder.CreateSphere("hi", { diameter: 1, segments: 12 }, scene);
        hi.scaling.set(0.07, 0.09, 0.05);
        hi.position.set(s * ex + 0.05, ey + 0.12, faceZ(s * ex, ey) - 0.08);
        hi.material = white;

        // ---- ひげ：左右3本ずつ、頬から外へ短く広がる ----
        [[0.0, 0.06], [-0.18, 0.0], [-0.36, -0.05]].forEach(([y0, lift]) => {
            const a = new Vector3(s * 0.52, y0, faceZ(s * 0.52, y0) - 0.02);
            const b = new Vector3(s * 0.95, y0 + lift, -0.18);
            const c = new Vector3(s * 1.34, y0 + lift * 1.6, -0.05);
            stroke("whisker", gray, [a, b, c], 0.028, 8);
        });
    }

    // ---- 鼻：黒い逆三角(3角柱を薄くして下向きに) ----
    const nose = MeshBuilder.CreateCylinder("nose", { diameter: 0.34, height: 0.14, tessellation: 3 }, scene);
    nose.material = black;
    nose.rotation.x = Math.PI / 2;   // 三角の面を正面へ
    nose.rotation.z = Math.PI;       // 頂点を下へ(逆三角)
    nose.scaling.set(1, 1, 0.9);
    nose.position.set(0, -0.14, faceZ(0, -0.14) + 0.02);

    // ---- 口：鼻の下から ω 形。左右2つの弧(∪)をチューブで顔表面に沿わせる ----
    for (const s of [-1, 1]) {
        const m0 = new Vector3(0, -0.29, faceZ(0, -0.29) - 0.03);
        const m1 = new Vector3(s * 0.17, -0.45, faceZ(s * 0.17, -0.45) - 0.03);
        const m2 = new Vector3(s * 0.33, -0.37, faceZ(s * 0.33, -0.37) - 0.03);
        stroke("mouth", black, [m0, m1, m2], 0.042, 8);
    }

    return scene;
};

export default createScene;
