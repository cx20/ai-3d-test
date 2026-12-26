// 🐈 Claude Opus 4.8 + Babylon.js  No.02（「猫を作る」2回目）
// 香箱座りの茶トラ。前足をしまって丸い塊になった姿。座布団の上。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#EDE6DAFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.5, 1.2, 5.6, new Vector3(0, 0.7, -0.1), scene);
    camera.lowerRadiusLimit = 3; camera.upperRadiusLimit = 16; camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.3, 1, -0.2), scene);
    sky.intensity = 0.95; sky.groundColor = Color3.FromHexString("#C2B49C");
    const key = new BABYLON.DirectionalLight("key", new Vector3(-0.5, -0.8, 0.5), scene);
    key.intensity = 0.45;

    function mat(name, hex, gloss = 0.08, power = 24) {
        const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss); m.specularPower = power; return m;
    }
    const fur = mat("fur", "#D98E3E");
    const darkf = mat("dark", "#A85F1E");
    const cream = mat("cream", "#F2E4CC");
    const pink = mat("pink", "#E8A0A0");
    const black = mat("black", "#17140F", 0.3, 60);
    const gray = mat("gray", "#9B9B9B");
    const cushion = mat("cushion", "#7A8CA3", 0.05);

    const floor = MeshBuilder.CreateGround("floor", { width: 20, height: 20 }, scene);
    floor.material = mat("floor", "#DAD3C6", 0.03);

    function ell(name, x, y, z, sx, sy, sz, m) {
        const e = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        e.position.set(x, y, z); e.scaling.set(sx, sy, sz); e.material = m; return e;
    }

    // 座布団。
    const zabuton = MeshBuilder.CreateBox("zabuton", { width: 2.4, height: 0.22, depth: 2.0 }, scene);
    zabuton.material = cushion; zabuton.position.set(0, 0.11, 0);

    // 体：低く丸い香箱（前へ少し伸びる）。
    ell("body", 0, 0.62, 0.05, 0.86, 0.5, 1.05, fur);
    ell("chest", 0, 0.5, -0.8, 0.6, 0.42, 0.45, cream);

    // 頭。
    const hy = 0.95, hz = -1.05;
    ell("head", 0, hy, hz, 0.52, 0.47, 0.5, fur);
    ell("muzzle", 0, hy - 0.14, hz - 0.34, 0.28, 0.2, 0.2, cream);

    for (const s of [-1, 1]) {
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.03, diameterBottom: 0.4, height: 0.46, tessellation: 24 }, scene);
        ear.material = fur; ear.position.set(s * 0.3, hy + 0.46, hz + 0.06); ear.rotation.z = -s * 0.2; ear.scaling.z = 0.6;
        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.02, diameterBottom: 0.22, height: 0.3, tessellation: 18 }, scene);
        inner.material = pink; inner.position.set(s * 0.3, hy + 0.42, hz - 0.04); inner.rotation.z = -s * 0.2; inner.scaling.z = 0.6;
        ell("eye", s * 0.22, hy + 0.04, hz - 0.4, 0.11, 0.07, 0.07, black); // 細めた目
    }
    ell("nose", 0, hy - 0.08, hz - 0.52, 0.07, 0.05, 0.05, pink);

    // しまった前足（胸の下にちょこん）。
    for (const s of [-1, 1]) ell("paw", s * 0.26, 0.33, -1.0, 0.16, 0.1, 0.26, cream);

    // しっぽ：体の右側に沿わせて前へ。
    const tp = [new Vector3(0.0, 0.5, 1.0), new Vector3(0.75, 0.42, 0.6), new Vector3(0.9, 0.36, -0.3), new Vector3(0.6, 0.32, -0.95)];
    MeshBuilder.CreateTube("tail", { path: Curve3.CreateCatmullRomSpline(tp, 16, false).getPoints(), radius: 0.16, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL }, scene).material = fur;

    // 縞：背の表面に沿う短い帯（丸みに合わせて高さを決める）。
    for (let i = 0; i < 5; i++) {
        const z = 0.5 - i * 0.28;
        const top = 0.62 + 0.5 * Math.sqrt(Math.max(0, 1 - ((z - 0.05) / 1.05) ** 2));
        const w = 0.5 * Math.sqrt(Math.max(0.1, 1 - ((z - 0.05) / 1.05) ** 2));
        ell("stripe" + i, 0, top - 0.04, z, w, 0.05, 0.08, darkf);
    }
    // しっぽの縞（しっぽに沿うリング）。
    [[0.86, 0.36, 0.1], [0.72, 0.33, -0.7]].forEach(([x, y, z]) => { const t = MeshBuilder.CreateTorus("ts", { diameter: 0.36, thickness: 0.06, tessellation: 18 }, scene); t.material = darkf; t.position.set(x, y, z); t.rotation.z = 1.4; });

    for (const s of [-1, 1]) for (const dy of [0.03, -0.03, -0.09]) {
        const w = MeshBuilder.CreateCylinder("whisker", { diameter: 0.012, height: 0.68, tessellation: 5 }, scene);
        w.material = gray; w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3; w.position.set(s * 0.46, hy - 0.12 + dy, hz - 0.45);
    }

    return scene;
};

export default createScene;
