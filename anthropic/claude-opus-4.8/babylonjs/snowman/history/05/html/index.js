// ⛄ Claude Opus 4.8 + Babylon.js  No.05（「雪だるまを作る」5回目）
// 朝の雪原に並ぶ親子の雪だるま。大小2体、1本の赤いマフラーを分け合う。
// 大きい方は枝の腕、にんじんの鼻、石炭の目と口。足もとに小さな雪うさぎ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#C7E4F2FF");
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#DCEFF8");
    scene.fogStart = 16; scene.fogEnd = 40;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.34, 9.2, new Vector3(0, 1.2, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 24;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.2, 1, -0.1), scene);
    sky.intensity = 0.95; sky.groundColor = Color3.FromHexString("#BCD2E0");
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(-0.5, -0.8, 0.4), scene);
    sun.intensity = 0.6;

    function mat(name, hex, gloss = 0.1, power = 32) {
        const m = new StandardMaterial(name, scene);
        m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss);
        m.specularPower = power;
        return m;
    }
    const snow = mat("snow", "#F7FAFF", 0.12, 24);
    const coal = mat("coal", "#1A1A1A", 0.3, 60);
    const carrot = mat("carrot", "#F08A2A", 0.15);
    const wood = mat("wood", "#6B4A2B");
    const red = mat("red", "#D23B36", 0.08);
    const leaf = mat("leaf", "#3C8C4A", 0.05);
    const berry = mat("berry", "#D23B36", 0.2);

    const ground = MeshBuilder.CreateSphere("ground", { diameter: 52, segments: 48, updatable: true }, scene);
    ground.position.y = -25.0; ground.scaling.y = 0.4;
    const gp = ground.getVerticesData("position");
    for (let i = 0; i < gp.length; i += 3) gp[i + 1] += 0.5 * Math.sin(gp[i] * 0.4) * Math.cos(gp[i + 2] * 0.4);
    ground.updateVerticesData("position", gp); ground.createNormals(true); ground.material = snow;

    function snowball(x, y, r) {
        const b = MeshBuilder.CreateSphere("ball", { diameter: r * 2, segments: 40 }, scene);
        b.position.set(x, y, 0); b.material = snow; return b;
    }
    function dot(x, y, z, d, m) { const s = MeshBuilder.CreateSphere("dot", { diameter: d, segments: 12 }, scene); s.position.set(x, y, z); s.material = m; return s; }

    // 親（左）。
    const PX = -0.95;
    snowball(PX, 1.0, 1.0);
    const pHeadY = 2.35;
    snowball(PX, pHeadY, 0.6);
    for (const s of [-1, 1]) dot(PX + s * 0.2, pHeadY + 0.13, -0.54, 0.13, coal);
    const pNose = MeshBuilder.CreateCylinder("pnose", { diameterTop: 0, diameterBottom: 0.15, height: 0.52, tessellation: 18 }, scene);
    pNose.material = carrot; pNose.rotation.x = Math.PI / 2; pNose.position.set(PX, pHeadY, -0.8);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; dot(PX + Math.sin(a) * 0.32, pHeadY - 0.19 - Math.cos(a) * 0.05, -0.56, 0.075, coal); }
    for (let i = 0; i < 2; i++) dot(PX, 1.3 - i * 0.34, -0.96, 0.13, coal);
    // 親の腕（外側だけ枝）。
    const arm = MeshBuilder.CreateCylinder("arm", { diameter: 0.07, height: 1.4, tessellation: 8 }, scene);
    arm.material = wood; arm.rotation.z = -1.15; arm.rotation.x = -0.2; arm.position.set(PX - 0.9, 1.55, 0.1);
    const tw = MeshBuilder.CreateCylinder("twig", { diameter: 0.045, height: 0.4, tessellation: 6 }, scene);
    tw.material = wood; tw.rotation.z = -1.15 - 0.6; tw.position.set(PX - 1.42, 2.0, 0.12);

    // 子（右）。
    const CX = 0.85;
    snowball(CX, 0.7, 0.7);
    const cHeadY = 1.72;
    snowball(CX, cHeadY, 0.44);
    for (const s of [-1, 1]) dot(CX + s * 0.14, cHeadY + 0.1, -0.4, 0.1, coal);
    const cNose = MeshBuilder.CreateCylinder("cnose", { diameterTop: 0, diameterBottom: 0.11, height: 0.38, tessellation: 16 }, scene);
    cNose.material = carrot; cNose.rotation.x = Math.PI / 2; cNose.position.set(CX, cHeadY - 0.02, -0.58);
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.34; dot(CX + Math.sin(a) * 0.22, cHeadY - 0.16 - Math.cos(a) * 0.03, -0.42, 0.055, coal); }
    const cArm = MeshBuilder.CreateCylinder("carm", { diameter: 0.05, height: 1.0, tessellation: 8 }, scene);
    cArm.material = wood; cArm.rotation.z = 1.1; cArm.rotation.x = -0.2; cArm.position.set(CX + 0.62, 1.1, 0.1);

    // 1本のマフラー（赤）を2体で分け合う：親の首→子の首へつなぐ。
    const p1 = MeshBuilder.CreateTorus("pscarf", { diameter: 0.98, thickness: 0.18, tessellation: 24 }, scene);
    p1.material = red; p1.rotation.x = 1.35; p1.position.set(PX, 1.78, 0); p1.scaling.set(1, 1, 0.8);
    const c1 = MeshBuilder.CreateTorus("cscarf", { diameter: 0.72, thickness: 0.14, tessellation: 24 }, scene);
    c1.material = red; c1.rotation.x = 1.35; c1.position.set(CX, 1.3, 0); c1.scaling.set(1, 1, 0.8);
    const link = MeshBuilder.CreateBox("link", { width: 1.5, height: 0.2, depth: 0.1 }, scene);
    link.material = red; link.position.set((PX + CX) / 2 + 0.05, 1.5, -0.4); link.rotation.z = -0.3;

    // 雪うさぎ（足もと、右手前）。
    const bunny = snowball(0.1, 0.28, 0.28); bunny.scaling.z = 1.2; bunny.position.set(0.1, 0.26, -1.4);
    for (const s of [-1, 1]) { const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.02, diameterBottom: 0.09, height: 0.34, tessellation: 10 }, scene); ear.material = leaf; ear.position.set(0.1 + s * 0.09, 0.5, -1.45); ear.rotation.x = -0.3; }
    for (const s of [-1, 1]) dot(0.1 + s * 0.08, 0.3, -1.66, 0.06, berry);

    const flake = MeshBuilder.CreateSphere("flake", { diameter: 0.06, segments: 6 }, scene);
    flake.material = snow;
    const M = [];
    for (let i = 0; i < 160; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 22, Math.random() * 12, (Math.random() - 0.5) * 18 - 2); M.push(...m.m); }
    flake.thinInstanceSetBuffer("matrix", new Float32Array(M), 16);

    return scene;
};

export default createScene;
