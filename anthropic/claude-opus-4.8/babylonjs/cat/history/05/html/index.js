// 🐈 Claude Opus 4.8 + Babylon.js  No.05（「猫を作る」5回目）
// 段ボール箱に入ったハチワレ（白黒）。前足を箱のふちに掛けて顔を出す。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#E9E7E1FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.45, 1.22, 6.0, new Vector3(0, 0.9, 0), scene);
    camera.lowerRadiusLimit = 3; camera.upperRadiusLimit = 16; camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.3, 1, -0.2), scene);
    sky.intensity = 0.95; sky.groundColor = Color3.FromHexString("#BEB8AC");
    const key = new BABYLON.DirectionalLight("key", new Vector3(-0.5, -0.8, 0.5), scene);
    key.intensity = 0.45;

    function mat(name, hex, gloss = 0.08, power = 24) {
        const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss); m.specularPower = power; return m;
    }
    const black = mat("black", "#2A2622", 0.12, 40);
    const white = mat("white", "#F3EFE8");
    const pink = mat("pink", "#E8A0A0");
    const eyeg = mat("eyeg", "#C8B84A", 0.35, 60);
    const gray = mat("gray", "#9B9B9B");
    const card = mat("card", "#C79A5E", 0.04);
    const cardIn = mat("cardIn", "#B2854B", 0.03);

    const floor = MeshBuilder.CreateGround("floor", { width: 20, height: 20 }, scene);
    floor.material = mat("floor", "#D8D1C4", 0.03);

    function ell(name, x, y, z, sx, sy, sz, m) {
        const e = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        e.position.set(x, y, z); e.scaling.set(sx, sy, sz); e.material = m; return e;
    }

    // 段ボール箱（底 + 4面、手前の面は低め）。
    const bw = 1.7, bd = 1.5, bh = 1.1;
    const base = MeshBuilder.CreateBox("base", { width: bw, height: 0.1, depth: bd }, scene); base.material = card; base.position.set(0, 0.05, 0.1);
    function wall(w, h, d, x, y, z) { const b = MeshBuilder.CreateBox("w", { width: w, height: h, depth: d }, scene); b.material = card; b.position.set(x, y, z); return b; }
    wall(bw, bh, 0.1, 0, 0.6, 0.1 + bd / 2);           // 奥
    wall(0.1, bh, bd, -bw / 2, 0.6, 0.1);               // 左
    wall(0.1, bh, bd, bw / 2, 0.6, 0.1);                // 右
    const front = wall(bw, 0.6, 0.1, 0, 0.35, 0.1 - bd / 2); front.material = card; // 手前は低い
    // 開いたフタ（奥に倒す）。
    const flap = MeshBuilder.CreateBox("flap", { width: bw, height: 0.05, depth: 0.7 }, scene);
    flap.material = cardIn; flap.position.set(0, 1.1, 0.1 + bd / 2 + 0.3); flap.rotation.x = -0.5;

    // 猫（箱の中から上半身）。黒地に白い顔の中央・胸・前足。
    ell("body", 0, 0.7, 0.15, 0.6, 0.55, 0.6, black);
    ell("chest", 0, 0.78, -0.45, 0.42, 0.5, 0.3, white);

    const hy = 1.35, hz = -0.5;
    ell("head", 0, hy, hz, 0.5, 0.46, 0.48, black);
    ell("blaze", 0, hy - 0.02, hz - 0.3, 0.2, 0.34, 0.26, white); // 鼻すじの白（ハチワレ）
    ell("muzzle", 0, hy - 0.16, hz - 0.36, 0.26, 0.18, 0.2, white);

    for (const s of [-1, 1]) {
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.03, diameterBottom: 0.4, height: 0.46, tessellation: 24 }, scene);
        ear.material = black; ear.position.set(s * 0.3, hy + 0.44, hz + 0.06); ear.rotation.z = -s * 0.2; ear.scaling.z = 0.6;
        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.02, diameterBottom: 0.22, height: 0.3, tessellation: 18 }, scene);
        inner.material = pink; inner.position.set(s * 0.3, hy + 0.4, hz - 0.04); inner.rotation.z = -s * 0.2; inner.scaling.z = 0.6;
        ell("eye", s * 0.21, hy + 0.05, hz - 0.38, 0.1, 0.13, 0.06, eyeg);
        ell("pupil", s * 0.21, hy + 0.05, hz - 0.43, 0.035, 0.11, 0.04, mat("pup", "#17140F", 0.3, 60));
    }
    ell("nose", 0, hy - 0.1, hz - 0.5, 0.07, 0.05, 0.05, pink);

    // 前足を箱のふちに掛ける（白い足先）。
    for (const s of [-1, 1]) {
        const leg = MeshBuilder.CreateCylinder("leg", { diameterTop: 0.2, diameterBottom: 0.18, height: 0.7, tessellation: 14 }, scene);
        leg.material = black; leg.position.set(s * 0.3, 0.72, -0.62); leg.rotation.x = 0.5;
        ell("paw", s * 0.3, 0.42, -0.86, 0.15, 0.1, 0.2, white);
    }

    for (const s of [-1, 1]) for (const dy of [0.03, -0.04]) {
        const w = MeshBuilder.CreateCylinder("whisker", { diameter: 0.012, height: 0.66, tessellation: 5 }, scene);
        w.material = gray; w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3; w.position.set(s * 0.44, hy - 0.14 + dy, hz - 0.44);
    }

    // 毛糸玉（右手前）。
    const yarn = MeshBuilder.CreateSphere("yarn", { diameter: 0.5, segments: 20 }, scene);
    yarn.material = mat("yarn", "#C0506A", 0.08); yarn.position.set(1.4, 0.26, -0.8);

    return scene;
};

export default createScene;
