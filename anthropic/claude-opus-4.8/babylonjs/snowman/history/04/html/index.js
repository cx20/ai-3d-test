// ⛄ Claude Opus 4.8 + Babylon.js  No.04（「雪だるまを作る」4回目）
// 星空の夜、ランタンの灯りで照らされた2段の雪だるま。紺のシルクハット、
// オレンジのマフラー、石炭の目と口、にんじんの鼻、枝の腕。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#0E1A33FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.1, 1.33, 8.4, new Vector3(0, 1.5, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 22;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const moon = new BABYLON.HemisphericLight("moon", new Vector3(0.2, 1, -0.2), scene);
    moon.intensity = 0.45;
    moon.diffuse = Color3.FromHexString("#AEB9D6");
    moon.groundColor = Color3.FromHexString("#2A3350");
    // ランタンの灯り。
    const lamp = new BABYLON.PointLight("lamp", new Vector3(1.7, 1.2, -1.6), scene);
    lamp.diffuse = Color3.FromHexString("#FFC46B");
    lamp.intensity = 0.9;
    lamp.range = 10;

    function mat(name, hex, gloss = 0.1, power = 32) {
        const m = new StandardMaterial(name, scene);
        m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss);
        m.specularPower = power;
        return m;
    }
    const snow = mat("snow", "#E8EEF8", 0.16, 32);
    const coal = mat("coal", "#111214", 0.3, 60);
    const carrot = mat("carrot", "#E8862A", 0.15);
    const wood = mat("wood", "#5A3F26");
    const orange = mat("orange", "#E8882E", 0.08);
    const hatm = mat("hat", "#1C2A4A", 0.3, 50);
    const glass = mat("glass", "#FFD98A", 0.4, 60); glass.emissiveColor = Color3.FromHexString("#FFB347");
    const metal = mat("metal", "#30343E", 0.5, 80);

    const ground = MeshBuilder.CreateSphere("ground", { diameter: 50, segments: 48, updatable: true }, scene);
    ground.position.y = -24.0; ground.scaling.y = 0.4;
    const gp = ground.getVerticesData("position");
    for (let i = 0; i < gp.length; i += 3) gp[i + 1] += 0.5 * Math.sin(gp[i] * 0.4) * Math.cos(gp[i + 2] * 0.4);
    ground.updateVerticesData("position", gp); ground.createNormals(true); ground.material = snow;

    function snowball(y, r) {
        const b = MeshBuilder.CreateSphere("ball", { diameter: r * 2, segments: 48 }, scene);
        b.position.y = y; b.material = snow; return b;
    }
    snowball(1.0, 1.0);
    const headY = 2.4;
    snowball(headY, 0.62);

    for (const s of [-1, 1]) {
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 0.14, segments: 16 }, scene);
        eye.position.set(s * 0.2, headY + 0.13, -0.56); eye.material = coal;
    }
    const nose = MeshBuilder.CreateCylinder("nose", { diameterTop: 0, diameterBottom: 0.16, height: 0.56, tessellation: 18 }, scene);
    nose.material = carrot; nose.rotation.x = Math.PI / 2; nose.position.set(0, headY, -0.82);
    for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.33;
        const m = MeshBuilder.CreateSphere("smile", { diameter: 0.08, segments: 10 }, scene);
        m.position.set(Math.sin(a) * 0.34, headY - 0.19 - Math.cos(a) * 0.05, -0.58); m.material = coal;
    }
    for (let i = 0; i < 3; i++) {
        const btn = MeshBuilder.CreateSphere("btn", { diameter: 0.14, segments: 12 }, scene);
        btn.position.set(0, 1.35 - i * 0.34, -0.97 + i * 0.03); btn.material = coal;
    }

    for (const s of [-1, 1]) {
        const arm = MeshBuilder.CreateCylinder("arm", { diameter: 0.07, height: 1.5, tessellation: 8 }, scene);
        arm.material = wood; arm.rotation.z = s * 1.15; arm.rotation.x = -0.2; arm.position.set(s * 0.95, 1.55, 0.1);
        const tw = MeshBuilder.CreateCylinder("twig", { diameter: 0.045, height: 0.45, tessellation: 6 }, scene);
        tw.material = wood; tw.rotation.z = s * 1.15 + 0.6; tw.position.set(s * 1.5, 2.0, 0.12);
    }

    const neck = MeshBuilder.CreateTorus("scarf", { diameter: 1.0, thickness: 0.2, tessellation: 24 }, scene);
    neck.material = orange; neck.rotation.x = 1.35; neck.position.set(0, 1.8, 0); neck.scaling.set(1, 1, 0.8);
    const tail = MeshBuilder.CreateBox("tail", { width: 0.26, height: 0.75, depth: 0.12 }, scene);
    tail.material = orange; tail.position.set(-0.3, 1.42, -0.48); tail.rotation.z = -0.15;

    const brim = MeshBuilder.CreateCylinder("brim", { diameter: 1.15, height: 0.07, tessellation: 40 }, scene);
    brim.material = hatm; brim.position.y = headY + 0.5;
    const top = MeshBuilder.CreateCylinder("top", { diameter: 0.78, height: 0.7, tessellation: 40 }, scene);
    top.material = hatm; top.position.y = headY + 0.85;

    // 右手にランタン（枝から吊るす）。
    const hook = MeshBuilder.CreateCylinder("hook", { diameter: 0.03, height: 0.5, tessellation: 6 }, scene);
    hook.material = metal; hook.position.set(1.7, 1.55, -1.6);
    const cage = MeshBuilder.CreateCylinder("cage", { diameter: 0.34, height: 0.5, tessellation: 12 }, scene);
    cage.material = metal; cage.position.set(1.7, 1.2, -1.6);
    const flame = MeshBuilder.CreateSphere("flame", { diameter: 0.26, segments: 16 }, scene);
    flame.material = glass; flame.position.set(1.7, 1.2, -1.6);
    const cap = MeshBuilder.CreateCylinder("cap", { diameterTop: 0.05, diameterBottom: 0.36, height: 0.16, tessellation: 12 }, scene);
    cap.material = metal; cap.position.set(1.7, 1.5, -1.6);

    // 星（thin instance、emissive）。
    const star = MeshBuilder.CreateSphere("star", { diameter: 0.07, segments: 6 }, scene);
    const starMat = mat("starMat", "#FFFFFF", 0); starMat.emissiveColor = Color3.FromHexString("#FFFDE6"); star.material = starMat;
    const S = [];
    for (let i = 0; i < 160; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 34, 6 + Math.random() * 12, -8 - Math.random() * 10); S.push(...m.m); }
    star.thinInstanceSetBuffer("matrix", new Float32Array(S), 16);

    // 降る雪。
    const flake = MeshBuilder.CreateSphere("flake", { diameter: 0.06, segments: 6 }, scene);
    flake.material = snow;
    const M = [];
    for (let i = 0; i < 160; i++) { const m = BABYLON.Matrix.Translation((Math.random() - 0.5) * 18, Math.random() * 11, (Math.random() - 0.5) * 16 - 2); M.push(...m.m); }
    flake.thinInstanceSetBuffer("matrix", new Float32Array(M), 16);

    return scene;
};

export default createScene;
