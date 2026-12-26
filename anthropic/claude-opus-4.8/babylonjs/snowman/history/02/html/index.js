// ⛄ Claude Opus 4.8 + Babylon.js  No.02（「雪だるまを作る」2回目）
// 夕方の野原に立つ3段の雪だるま。ニット帽、緑のマフラー、石炭の目と口、
// にんじんの鼻、枝の腕。かたわらに小さなモミの木。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#E7C9A6FF");
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#EAD0B4");
    scene.fogStart = 14; scene.fogEnd = 36;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.12, 1.3, 9.0, new Vector3(0, 1.6, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 22;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.1, 1, 0), scene);
    sky.intensity = 0.8;
    sky.groundColor = Color3.FromHexString("#C7A98C");
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.7, -0.5, 0.4), scene);
    sun.intensity = 0.8;
    sun.diffuse = Color3.FromHexString("#FFE0B0");

    function mat(name, hex, gloss = 0.1, power = 32) {
        const m = new StandardMaterial(name, scene);
        m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss);
        m.specularPower = power;
        return m;
    }
    const snow = mat("snow", "#F5F7FC", 0.1, 20);
    const coal = mat("coal", "#1A1A1A", 0.3, 60);
    const carrot = mat("carrot", "#EE8626", 0.15);
    const wood = mat("wood", "#6B4A2B");
    const green = mat("green", "#2E8B57", 0.08);
    const knit = mat("knit", "#B23A48", 0.05);
    const pine = mat("pine", "#2F6B45", 0.05);

    const ground = MeshBuilder.CreateSphere("ground", { diameter: 50, segments: 48, updatable: true }, scene);
    ground.position.y = -24.0;
    ground.scaling.y = 0.4;
    const gp = ground.getVerticesData("position");
    for (let i = 0; i < gp.length; i += 3) gp[i + 1] += 0.6 * Math.sin(gp[i] * 0.3) * Math.cos(gp[i + 2] * 0.35);
    ground.updateVerticesData("position", gp);
    ground.createNormals(true);
    ground.material = snow;

    function snowball(y, r) {
        const b = MeshBuilder.CreateSphere("ball", { diameter: r * 2, segments: 48 }, scene);
        b.position.y = y; b.material = snow; return b;
    }
    // 3段。
    snowball(0.95, 0.95);
    snowball(2.35, 0.68);
    const headY = 3.4;
    snowball(headY, 0.5);

    for (const s of [-1, 1]) {
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 0.11, segments: 16 }, scene);
        eye.position.set(s * 0.17, headY + 0.1, -0.44);
        eye.material = coal;
    }
    const nose = MeshBuilder.CreateCylinder("nose", { diameterTop: 0, diameterBottom: 0.13, height: 0.5, tessellation: 18 }, scene);
    nose.material = carrot; nose.rotation.x = Math.PI / 2; nose.position.set(0, headY - 0.02, -0.66);
    for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.34;
        const m = MeshBuilder.CreateSphere("smile", { diameter: 0.06, segments: 10 }, scene);
        m.position.set(Math.sin(a) * 0.27, headY - 0.2 - Math.cos(a) * 0.04, -0.46);
        m.material = coal;
    }
    for (let i = 0; i < 3; i++) {
        const btn = MeshBuilder.CreateSphere("btn", { diameter: 0.12, segments: 12 }, scene);
        btn.position.set(0, 2.55 - i * 0.32, -0.66 + i * 0.02);
        btn.material = coal;
    }

    for (const s of [-1, 1]) {
        const arm = MeshBuilder.CreateCylinder("arm", { diameter: 0.06, height: 1.3, tessellation: 8 }, scene);
        arm.material = wood; arm.rotation.z = s * 1.0; arm.rotation.x = -0.25;
        arm.position.set(s * 0.8, 2.45, 0.12);
        const tw = MeshBuilder.CreateCylinder("twig", { diameter: 0.04, height: 0.4, tessellation: 6 }, scene);
        tw.material = wood; tw.rotation.z = s * 1.0 + 0.6; tw.position.set(s * 1.25, 2.9, 0.14);
    }

    // マフラー（緑）。
    const neck = MeshBuilder.CreateTorus("scarf", { diameter: 0.86, thickness: 0.18, tessellation: 24 }, scene);
    neck.material = green; neck.rotation.x = 1.3; neck.position.set(0, 2.85, 0); neck.scaling.set(1, 1, 0.8);
    const tail = MeshBuilder.CreateBox("tail", { width: 0.22, height: 0.7, depth: 0.1 }, scene);
    tail.material = green; tail.position.set(-0.26, 2.5, -0.42); tail.rotation.z = -0.12;

    // ニット帽。
    const cap = MeshBuilder.CreateSphere("cap", { diameter: 1.0, segments: 24, slice: 0.55 }, scene);
    cap.material = knit; cap.position.y = headY + 0.3; cap.scaling.y = 0.9;
    const folds = MeshBuilder.CreateTorus("fold", { diameter: 0.92, thickness: 0.14, tessellation: 24 }, scene);
    folds.material = knit; folds.position.y = headY + 0.32;
    const pom = MeshBuilder.CreateSphere("pom", { diameter: 0.26, segments: 16 }, scene);
    pom.material = snow; pom.position.y = headY + 0.84;

    // モミの木。
    const trunk = MeshBuilder.CreateCylinder("trunk", { diameter: 0.22, height: 0.6, tessellation: 10 }, scene);
    trunk.material = wood; trunk.position.set(2.6, 0.5, 0.5);
    [[1.5, 1.1, 1.35], [1.2, 0.85, 2.15], [0.85, 0.6, 2.8]].forEach(([d, h, y]) => {
        const c = MeshBuilder.CreateCylinder("pine", { diameterTop: 0, diameterBottom: d, height: h, tessellation: 20 }, scene);
        c.material = pine; c.position.set(2.6, y, 0.5);
    });

    const flake = MeshBuilder.CreateSphere("flake", { diameter: 0.06, segments: 6 }, scene);
    flake.material = snow;
    const M = [];
    for (let i = 0; i < 220; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 22, Math.random() * 13, (Math.random() - 0.5) * 20 - 2); M.push(...m.m); }
    flake.thinInstanceSetBuffer("matrix", new Float32Array(M), 16);

    return scene;
};

export default createScene;
