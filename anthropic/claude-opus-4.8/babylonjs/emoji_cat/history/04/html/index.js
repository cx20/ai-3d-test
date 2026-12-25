// 🐱 Claude Opus 4.8 + Babylon.js  No.04（同じプロンプトの4回目）
// 横広でぷっくりした黄色い顔、小さめの耳、小さめの目、額のオレンジの縞、
// 黒い逆三角の鼻、ω 形の口、左右3本ずつの灰色のひげ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#E6E1F2FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.5, 6.5, new Vector3(0, 0.0, 0), scene);
    camera.fov = 0.56;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.25), scene);
    sky.intensity = 0.88;
    sky.groundColor = Color3.FromHexString("#B8A7C0");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.3, -0.7, 1), scene);
    key.intensity = 0.3;

    function material(name, hex, gloss = 0.06, power = 24) {
        const mat = new StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FFC424");
    const orange = material("orange", "#FD9A2E");
    const pink = material("pink", "#FFD0D2");
    const black = material("black", "#0C0806", 0.5, 70);
    const white = material("white", "#FFFFFF", 0.2);
    const gray = material("gray", "#9C9C9C");

    // 顔：横に広く平たい。下を強めに広げてぷっくり。
    const FW = 1.22, FH = 0.98, FD = 0.8;
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const pos = head.getVerticesData("position");
    for (let i = 0; i < pos.length; i += 3) {
        const y = pos[i + 1];
        const widen = 1 + 0.16 * Math.max(0, -y);
        pos[i] *= FW * widen;
        pos[i + 1] = y * FH;
        pos[i + 2] *= FD;
    }
    head.updateVerticesData("position", pos);
    head.createNormals(true);
    head.material = yellow;

    const faceZ = (x, y) => {
        const widen = 1 + 0.16 * Math.max(0, -y / FH);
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
        // 耳：小さめの円錐。
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.14, diameterBottom: 0.96, height: 1.02, tessellation: 40 }, scene);
        ear.material = yellow;
        ear.scaling.set(1, 1, 0.44);
        ear.rotation.z = -s * 0.5;
        ear.rotation.x = -0.14;
        ear.position.set(s * 0.72, 0.98, -0.08);

        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.08, diameterBottom: 0.6, height: 0.72, tessellation: 32 }, scene);
        inner.material = pink;
        inner.scaling.set(1, 1, 0.44);
        inner.rotation.z = -s * 0.5;
        inner.rotation.x = -0.14;
        inner.position.set(s * 0.7, 0.92, -0.2);

        const sp = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const y = 0.9 - 0.46 * t;
            const x = s * (0.12 + 0.17 * t);
            sp.push(new Vector3(x, y, faceZ(x, y) - 0.02));
        }
        stroke("stripe", orange, sp, 0.046, 10);

        // 目：小さめの縦長 + 小さなハイライト。
        const ex = 0.5, ey = 0.04;
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 1, segments: 24 }, scene);
        eye.scaling.set(0.26, 0.4, 0.2);
        eye.position.set(s * ex, ey, faceZ(s * ex, ey) - 0.02);
        eye.material = black;
        const hi = MeshBuilder.CreateSphere("hi", { diameter: 1, segments: 12 }, scene);
        hi.scaling.set(0.06, 0.08, 0.04);
        hi.position.set(s * ex + 0.05, ey + 0.11, faceZ(s * ex, ey) - 0.1);
        hi.material = white;

        // ひげ：長め。
        [0.0, -0.16, -0.32].forEach((y0) => {
            const a = new Vector3(s * 0.56, y0, faceZ(s * 0.56, y0) - 0.02);
            const b = new Vector3(s * 1.1, y0 + 0.03, -0.18);
            const c = new Vector3(s * 1.55, y0 + 0.07, -0.03);
            stroke("whisker", gray, [a, b, c], 0.026, 8);
        });
    }

    const nose = MeshBuilder.CreateCylinder("nose", { diameter: 0.34, height: 0.12, tessellation: 3 }, scene);
    nose.material = black;
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI;
    nose.position.set(0, -0.16, faceZ(0, -0.16) - 0.03);

    for (const s of [-1, 1]) {
        const m0 = new Vector3(0, -0.3, faceZ(0, -0.3) - 0.03);
        const m1 = new Vector3(s * 0.16, -0.44, faceZ(s * 0.16, -0.44) - 0.03);
        const m2 = new Vector3(s * 0.31, -0.37, faceZ(s * 0.31, -0.37) - 0.03);
        stroke("mouth", black, [m0, m1, m2], 0.04, 8);
    }

    return scene;
};

export default createScene;
