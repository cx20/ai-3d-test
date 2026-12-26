// 🐈 Claude Opus 4.8 + Babylon.js  No.04（「猫を作る」4回目）
// 月夜に歩く黒猫。4本足で立つ横向きの姿、しっぽを立てる。背後に月。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#141A2EFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 1.15, 1.38, 6.8, new Vector3(0, 0.9, 0), scene);
    camera.lowerRadiusLimit = 3; camera.upperRadiusLimit = 18; camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const moon = new BABYLON.HemisphericLight("moon", new Vector3(-0.3, 1, -0.3), scene);
    moon.intensity = 0.55; moon.diffuse = Color3.FromHexString("#B9C4E0"); moon.groundColor = Color3.FromHexString("#2A3350");
    const rim = new BABYLON.DirectionalLight("rim", new Vector3(0.6, -0.2, -0.6), scene);
    rim.intensity = 0.5; rim.diffuse = Color3.FromHexString("#C9D3EC");

    function mat(name, hex, gloss = 0.14, power = 40) {
        const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss); m.specularPower = power; return m;
    }
    const fur = mat("fur", "#26262E", 0.18, 50);
    const pink = mat("pink", "#C98A8A");
    const gray = mat("gray", "#9FA4B0");

    const floor = MeshBuilder.CreateGround("floor", { width: 24, height: 24 }, scene);
    floor.material = mat("floor", "#20283F", 0.05);

    // 月（emissive）。
    const moonMesh = MeshBuilder.CreateSphere("moonM", { diameter: 2.4, segments: 32 }, scene);
    const moonMat = mat("moonMat", "#F3EAC6", 0); moonMat.emissiveColor = Color3.FromHexString("#EDE2B8");
    moonMesh.material = moonMat; moonMesh.position.set(-3.2, 3.3, 5);

    function ell(name, x, y, z, sx, sy, sz, m) {
        const e = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        e.position.set(x, y, z); e.scaling.set(sx, sy, sz); e.material = m; return e;
    }

    // 体：横長（歩行）。前が -Z。
    ell("body", 0, 0.95, 0, 0.5, 0.52, 1.0, fur);
    ell("hind", 0, 0.95, 0.55, 0.56, 0.6, 0.5, fur);   // 後ろの腰
    ell("shoulder", 0, 0.98, -0.5, 0.48, 0.52, 0.45, fur);

    // 首と頭（前方・やや上げる）。
    ell("neck", 0, 1.15, -0.85, 0.34, 0.36, 0.4, fur);
    const hy = 1.42, hz = -1.15;
    ell("head", 0, hy, hz, 0.42, 0.4, 0.42, fur);
    ell("muzzle", 0, hy - 0.12, hz - 0.3, 0.24, 0.17, 0.2, fur);

    for (const s of [-1, 1]) {
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.03, diameterBottom: 0.34, height: 0.4, tessellation: 24 }, scene);
        ear.material = fur; ear.position.set(s * 0.24, hy + 0.38, hz + 0.05); ear.rotation.z = -s * 0.18; ear.scaling.z = 0.6;
        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.02, diameterBottom: 0.18, height: 0.26, tessellation: 16 }, scene);
        inner.material = pink; inner.position.set(s * 0.24, hy + 0.34, hz - 0.03); inner.rotation.z = -s * 0.18; inner.scaling.z = 0.6;
        ell("eye", s * 0.18, hy + 0.05, hz - 0.33, 0.09, 0.11, 0.06, mat("eyeg", "#C8D24A", 0.4, 70));
    }
    ell("nose", 0, hy - 0.06, hz - 0.44, 0.06, 0.045, 0.045, pink);

    // 4本足（歩行の位相）。前足と後ろ足で前後をずらす。
    function leg(x, z, swing) {
        const l = MeshBuilder.CreateCylinder("leg", { diameterTop: 0.2, diameterBottom: 0.15, height: 0.95, tessellation: 14 }, scene);
        l.material = fur; l.position.set(x, 0.48, z + swing * 0.18); l.rotation.x = swing * 0.35;
        ell("paw", x, 0.07, z + swing * 0.34, 0.14, 0.1, 0.2, fur);
    }
    leg(-0.28, -0.6, 1); leg(0.28, -0.6, -1);   // 前足
    leg(-0.3, 0.6, -1); leg(0.3, 0.6, 1);        // 後ろ足

    // しっぽ：立てて先をゆるく曲げる。
    const tp = [new Vector3(0, 1.15, 0.95), new Vector3(0.05, 1.7, 1.2), new Vector3(0.0, 2.2, 1.1), new Vector3(-0.25, 2.45, 0.8)];
    MeshBuilder.CreateTube("tail", { path: Curve3.CreateCatmullRomSpline(tp, 18, false).getPoints(), radius: 0.13, tessellation: 14, cap: BABYLON.Mesh.CAP_ALL }, scene).material = fur;

    for (const s of [-1, 1]) for (const dy of [0.02, -0.05]) {
        const w = MeshBuilder.CreateCylinder("whisker", { diameter: 0.01, height: 0.56, tessellation: 5 }, scene);
        w.material = gray; w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3; w.position.set(s * 0.36, hy - 0.1 + dy, hz - 0.36);
    }

    // 星。
    const star = MeshBuilder.CreateSphere("star", { diameter: 0.06, segments: 6 }, scene);
    const sm = mat("sm", "#FFFFFF", 0); sm.emissiveColor = Color3.FromHexString("#FFFDEA"); star.material = sm;
    const S = [];
    for (let i = 0; i < 140; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 34, 4 + Math.random() * 11, 6 + Math.random() * 8); S.push(...m.m); }
    star.thinInstanceSetBuffer("matrix", new Float32Array(S), 16);

    return scene;
};

export default createScene;
