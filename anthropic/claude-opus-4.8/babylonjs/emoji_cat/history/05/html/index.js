// 🐱 Claude Opus 4.8 + Babylon.js  No.05（同じプロンプトの5回目）
// 標準的な丸顔、三角柱の耳、縦長の黒い目、額のオレンジの縞、黒い逆三角の鼻、
// ω 形の口、左右3本ずつの灰色のひげ。質感はつや消し寄り。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#F6EAD2FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.5, 6.5, new Vector3(0, 0.08, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 14;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(-0.1, 1, -0.3), scene);
    sky.intensity = 0.92;
    sky.groundColor = Color3.FromHexString("#CBBE9A");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.4, -0.6, 1), scene);
    key.intensity = 0.25;

    function material(name, hex, gloss = 0.03, power = 16) {
        const mat = new StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FFC020");
    const orange = material("orange", "#FF9A30");
    const pink = material("pink", "#FFD1D3");
    const black = material("black", "#0C0806", 0.4, 60);
    const white = material("white", "#FFFFFF", 0.15);
    const gray = material("gray", "#9B9B9B");

    // 顔：標準的な丸顔。
    const FW = 1.14, FH = 1.04, FD = 0.84;
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const pos = head.getVerticesData("position");
    for (let i = 0; i < pos.length; i += 3) {
        const y = pos[i + 1];
        const widen = 1 + 0.1 * Math.max(0, -y);
        pos[i] *= FW * widen;
        pos[i + 1] = y * FH;
        pos[i + 2] *= FD;
    }
    head.updateVerticesData("position", pos);
    head.createNormals(true);
    head.material = yellow;

    const faceZ = (x, y) => {
        const widen = 1 + 0.1 * Math.max(0, -y / FH);
        const u = x / (FW * widen), v = y / FH;
        return -FD * Math.sqrt(Math.max(0, 1 - u * u - v * v));
    };

    function stroke(name, mat, points, radius, tess = 10) {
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
        // 耳：三角柱。
        const ear = MeshBuilder.CreateCylinder("ear", { diameter: 1.08, height: 0.3, tessellation: 3 }, scene);
        ear.material = yellow;
        ear.rotation.x = Math.PI / 2;
        ear.rotation.z = s * 0.26;
        ear.scaling.set(1, 1, 1.2);
        ear.position.set(s * 0.62, 1.1, -0.02);

        const inner = MeshBuilder.CreateCylinder("inner", { diameter: 0.6, height: 0.18, tessellation: 3 }, scene);
        inner.material = pink;
        inner.rotation.x = Math.PI / 2;
        inner.rotation.z = s * 0.26;
        inner.scaling.set(1, 1, 1.15);
        inner.position.set(s * 0.62, 1.04, -0.14);

        const sp = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const y = 1.0 - 0.5 * t;
            const x = s * (0.12 + 0.16 * t);
            sp.push(new Vector3(x, y, faceZ(x, y) - 0.02));
        }
        stroke("stripe", orange, sp, 0.05, 10);

        const ex = 0.46, ey = 0.08;
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 1, segments: 24 }, scene);
        eye.scaling.set(0.3, 0.44, 0.22);
        eye.position.set(s * ex, ey, faceZ(s * ex, ey) - 0.02);
        eye.material = black;
        const hi = MeshBuilder.CreateSphere("hi", { diameter: 1, segments: 12 }, scene);
        hi.scaling.set(0.07, 0.09, 0.05);
        hi.position.set(s * ex + 0.05, ey + 0.12, faceZ(s * ex, ey) - 0.1);
        hi.material = white;

        [0.02, -0.14, -0.3].forEach((y0) => {
            const a = new Vector3(s * 0.52, y0, faceZ(s * 0.52, y0) - 0.02);
            const b = new Vector3(s * 1.0, y0 + 0.04, -0.2);
            const c = new Vector3(s * 1.4, y0 + 0.1, -0.04);
            stroke("whisker", gray, [a, b, c], 0.026, 8);
        });
    }

    const nose = MeshBuilder.CreateCylinder("nose", { diameter: 0.34, height: 0.13, tessellation: 3 }, scene);
    nose.material = black;
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI;
    nose.position.set(0, -0.14, faceZ(0, -0.14) - 0.03);

    for (const s of [-1, 1]) {
        const m0 = new Vector3(0, -0.29, faceZ(0, -0.29) - 0.03);
        const m1 = new Vector3(s * 0.17, -0.45, faceZ(s * 0.17, -0.45) - 0.03);
        const m2 = new Vector3(s * 0.33, -0.37, faceZ(s * 0.33, -0.37) - 0.03);
        stroke("mouth", black, [m0, m1, m2], 0.042, 8);
    }

    return scene;
};

export default createScene;
