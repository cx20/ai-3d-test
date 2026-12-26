// ⛄ Claude Opus 4.8 + Babylon.js  No.01（「雪だるまを作る」1回目）
// 朝の雪原に立つ2段の雪だるま。石炭の目とボタン、にんじんの鼻、木の枝の腕、
// 黒いシルクハット、赤いマフラー。地面はなだらかな雪原。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#AFD4EEFF");
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#CFE6F5");
    scene.fogStart = 14; scene.fogEnd = 34;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.28, 8.2, new Vector3(0, 1.5, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 20;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.2, 1, -0.1), scene);
    sky.intensity = 0.9;
    sky.groundColor = Color3.FromHexString("#AEC4D6");
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(-0.6, -0.8, 0.5), scene);
    sun.intensity = 0.7;
    sun.position = new Vector3(8, 12, -8);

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
    const hat = mat("hat", "#232326", 0.25, 50);

    // 地面：大きく平たい球をなだらかな雪原に。
    const ground = MeshBuilder.CreateSphere("ground", { diameter: 46, segments: 48, updatable: true }, scene);
    ground.position.y = -22.2;
    ground.scaling.y = 0.4;
    const gp = ground.getVerticesData("position");
    for (let i = 0; i < gp.length; i += 3) {
        gp[i + 1] += 0.5 * Math.sin(gp[i] * 0.4) * Math.cos(gp[i + 2] * 0.4);
    }
    ground.updateVerticesData("position", gp);
    ground.createNormals(true);
    ground.material = snow;

    // 手で丸めたような雪玉。
    function snowball(y, r) {
        const b = MeshBuilder.CreateSphere("ball", { diameter: r * 2, segments: 48, updatable: true }, scene);
        const p = b.getVerticesData("position");
        for (let i = 0; i < p.length; i += 3) {
            const n = 1 + 0.02 * Math.sin(p[i] * 6) * Math.sin(p[i + 1] * 6) * Math.sin(p[i + 2] * 6);
            p[i] *= n; p[i + 1] *= n; p[i + 2] *= n;
        }
        b.updateVerticesData("position", p);
        b.createNormals(true);
        b.position.y = y;
        b.material = snow;
        return b;
    }
    const body = snowball(1.0, 1.0);
    const headY = 2.35;
    snowball(headY, 0.62);

    // 顔：石炭の目、にんじんの鼻、石炭の口。前方は -Z。
    for (const s of [-1, 1]) {
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 0.14, segments: 16 }, scene);
        eye.position.set(s * 0.2, headY + 0.14, -0.56);
        eye.material = coal;
    }
    const nose = MeshBuilder.CreateCylinder("nose", { diameterTop: 0, diameterBottom: 0.16, height: 0.6, tessellation: 20 }, scene);
    nose.material = carrot;
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, headY + 0.02, -0.82);
    for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.32;
        const m = MeshBuilder.CreateSphere("smile", { diameter: 0.08, segments: 10 }, scene);
        m.position.set(Math.sin(a) * 0.34, headY - 0.18 - Math.cos(a) * 0.06, -0.58);
        m.material = coal;
    }
    // ボタン。
    for (let i = 0; i < 3; i++) {
        const btn = MeshBuilder.CreateSphere("btn", { diameter: 0.14, segments: 12 }, scene);
        btn.position.set(0, 1.35 - i * 0.34, -0.97 + i * 0.03);
        btn.material = coal;
    }

    // 腕：枝。
    for (const s of [-1, 1]) {
        const arm = MeshBuilder.CreateCylinder("arm", { diameter: 0.07, height: 1.5, tessellation: 8 }, scene);
        arm.material = wood;
        arm.rotation.z = s * 1.15;
        arm.rotation.x = -0.2;
        arm.position.set(s * 0.95, 1.55, 0.1);
        for (const d of [-1, 1]) {
            const tw = MeshBuilder.CreateCylinder("twig", { diameter: 0.045, height: 0.45, tessellation: 6 }, scene);
            tw.material = wood;
            tw.rotation.z = s * 1.15 + d * 0.6;
            tw.position.set(s * 1.5, 2.0, 0.12);
        }
    }

    // マフラー：首まわりの輪 + 垂れ下がり。
    const neck = MeshBuilder.CreateTorus("scarf", { diameter: 1.0, thickness: 0.2, tessellation: 24 }, scene);
    neck.material = red;
    neck.rotation.x = 1.35;
    neck.position.set(0, 1.78, 0);
    neck.scaling.set(1, 1, 0.8);
    const tail = MeshBuilder.CreateBox("tail", { width: 0.26, height: 0.75, depth: 0.12 }, scene);
    tail.material = red;
    tail.position.set(0.28, 1.4, -0.5);
    tail.rotation.z = 0.15;

    // シルクハット。
    const brim = MeshBuilder.CreateCylinder("brim", { diameter: 1.15, height: 0.07, tessellation: 40 }, scene);
    brim.material = hat;
    brim.position.y = headY + 0.5;
    const top = MeshBuilder.CreateCylinder("top", { diameter: 0.78, height: 0.7, tessellation: 40 }, scene);
    top.material = hat;
    top.position.y = headY + 0.85;
    const band = MeshBuilder.CreateCylinder("band", { diameter: 0.8, height: 0.14, tessellation: 40 }, scene);
    band.material = red;
    band.position.y = headY + 0.6;

    // 降る雪（thin instance）。
    const flake = MeshBuilder.CreateSphere("flake", { diameter: 0.07, segments: 6 }, scene);
    flake.material = snow;
    const M = [];
    for (let i = 0; i < 260; i++) {
        const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 20, Math.random() * 12, (Math.random() - 0.5) * 20 - 2);
        M.push(...m.m);
    }
    flake.thinInstanceSetBuffer("matrix", new Float32Array(M), 16);

    return scene;
};

export default createScene;
