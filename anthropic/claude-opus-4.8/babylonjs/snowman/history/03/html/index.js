// ⛄ Claude Opus 4.8 + Babylon.js  No.03（「雪だるまを作る」3回目）
// 昼の雪原に立つ2段の雪だるま。赤いバケツの帽子、水色のマフラー、イヤーマフ、
// 石炭の目と口、にんじんの鼻、枝の腕。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#BFE1F2FF");
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#DCEFF8");
    scene.fogStart = 16; scene.fogEnd = 38;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.32, 8.0, new Vector3(0, 1.4, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 20;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(-0.2, 1, -0.1), scene);
    sky.intensity = 0.95;
    sky.groundColor = Color3.FromHexString("#BCD2E0");
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.5, -0.8, 0.4), scene);
    sun.intensity = 0.65;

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
    const cyan = mat("cyan", "#4FB0D6", 0.08);
    const bucket = mat("bucket", "#C33C34", 0.3, 45);
    const muff = mat("muff", "#3C4C9A", 0.05);

    const ground = MeshBuilder.CreateSphere("ground", { diameter: 48, segments: 48, updatable: true }, scene);
    ground.position.y = -23.0; ground.scaling.y = 0.42;
    const gp = ground.getVerticesData("position");
    for (let i = 0; i < gp.length; i += 3) gp[i + 1] += 0.5 * Math.sin(gp[i] * 0.45 + 1) * Math.cos(gp[i + 2] * 0.4);
    ground.updateVerticesData("position", gp); ground.createNormals(true); ground.material = snow;

    function snowball(y, r) {
        const b = MeshBuilder.CreateSphere("ball", { diameter: r * 2, segments: 48, updatable: true }, scene);
        const p = b.getVerticesData("position");
        for (let i = 0; i < p.length; i += 3) { const n = 1 + 0.018 * Math.sin(p[i] * 7) * Math.sin(p[i + 2] * 7); p[i] *= n; p[i + 1] *= n; p[i + 2] *= n; }
        b.updateVerticesData("position", p); b.createNormals(true);
        b.position.y = y; b.material = snow; return b;
    }
    snowball(1.05, 1.05);
    const headY = 2.5;
    snowball(headY, 0.66);

    for (const s of [-1, 1]) {
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 0.14, segments: 16 }, scene);
        eye.position.set(s * 0.21, headY + 0.13, -0.6); eye.material = coal;
    }
    const nose = MeshBuilder.CreateCylinder("nose", { diameterTop: 0, diameterBottom: 0.16, height: 0.58, tessellation: 18 }, scene);
    nose.material = carrot; nose.rotation.x = Math.PI / 2; nose.position.set(0, headY, -0.86);
    for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.33;
        const m = MeshBuilder.CreateSphere("smile", { diameter: 0.08, segments: 10 }, scene);
        m.position.set(Math.sin(a) * 0.36, headY - 0.2 - Math.cos(a) * 0.05, -0.62); m.material = coal;
    }
    for (let i = 0; i < 3; i++) {
        const btn = MeshBuilder.CreateSphere("btn", { diameter: 0.14, segments: 12 }, scene);
        btn.position.set(0, 1.42 - i * 0.36, -1.02 + i * 0.04); btn.material = coal;
    }

    for (const s of [-1, 1]) {
        const arm = MeshBuilder.CreateCylinder("arm", { diameter: 0.07, height: 1.5, tessellation: 8 }, scene);
        arm.material = wood; arm.rotation.z = s * 1.1; arm.rotation.x = -0.15; arm.position.set(s * 1.0, 1.6, 0.1);
        for (const d of [-1, 1]) {
            const tw = MeshBuilder.CreateCylinder("twig", { diameter: 0.045, height: 0.42, tessellation: 6 }, scene);
            tw.material = wood; tw.rotation.z = s * 1.1 + d * 0.5; tw.position.set(s * 1.55, 2.05, 0.12);
        }
    }

    // イヤーマフ：バンド + 両耳。
    const band = MeshBuilder.CreateTorus("band", { diameter: 1.25, thickness: 0.07, tessellation: 28 }, scene);
    band.material = muff; band.position.y = headY + 0.5; band.rotation.x = 0.1; band.scaling.z = 0.7;
    for (const s of [-1, 1]) {
        const e = MeshBuilder.CreateSphere("earmuff", { diameter: 0.4, segments: 20 }, scene);
        e.material = muff; e.position.set(s * 0.64, headY + 0.18, 0); e.scaling.x = 0.7;
    }

    // マフラー（水色）。
    const neck = MeshBuilder.CreateTorus("scarf", { diameter: 1.05, thickness: 0.2, tessellation: 24 }, scene);
    neck.material = cyan; neck.rotation.x = 1.35; neck.position.set(0, 1.9, 0); neck.scaling.set(1, 1, 0.8);
    const tail = MeshBuilder.CreateBox("tail", { width: 0.26, height: 0.8, depth: 0.12 }, scene);
    tail.material = cyan; tail.position.set(0.3, 1.5, -0.55); tail.rotation.z = 0.18;

    // 赤いバケツの帽子（上すぼまりの筒）。
    const hat = MeshBuilder.CreateCylinder("hat", { diameterTop: 0.72, diameterBottom: 0.92, height: 0.78, tessellation: 36 }, scene);
    hat.material = bucket; hat.position.y = headY + 0.72; hat.rotation.z = 0.08;
    const himo = MeshBuilder.CreateTorus("rim", { diameter: 0.94, thickness: 0.06, tessellation: 36 }, scene);
    himo.material = bucket; himo.position.y = headY + 0.4; himo.rotation.z = 0.08;

    const flake = MeshBuilder.CreateSphere("flake", { diameter: 0.07, segments: 6 }, scene);
    flake.material = snow;
    const M = [];
    for (let i = 0; i < 180; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 20, Math.random() * 12, (Math.random() - 0.5) * 20 - 2); M.push(...m.m); }
    flake.thinInstanceSetBuffer("matrix", new Float32Array(M), 16);

    return scene;
};

export default createScene;
