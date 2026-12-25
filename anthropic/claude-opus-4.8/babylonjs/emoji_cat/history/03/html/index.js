// 🐱 Claude Opus 4.8 + Babylon.js  No.03（同じプロンプトの3回目）
// 少し縦長の黄色い顔、大きめの耳、まん丸に近い黒い目、額のオレンジの縞、
// 黒い逆三角の鼻、ω 形の口、左右3本ずつの灰色のひげ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#DCEFE4FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.54, 6.7, new Vector3(0, 0.12, 0), scene);
    camera.fov = 0.54;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.2, 1, -0.2), scene);
    sky.intensity = 0.82;
    sky.groundColor = Color3.FromHexString("#C2A079");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.5, -0.6, 1), scene);
    key.intensity = 0.38;

    function material(name, hex, gloss = 0.07, power = 28) {
        const mat = new StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FEBE1E");
    const orange = material("orange", "#FF9828");
    const pink = material("pink", "#FFCECF");
    const black = material("black", "#0C0806", 0.55, 80);
    const white = material("white", "#FFFFFF", 0.2);
    const gray = material("gray", "#9A9A9A");

    // 顔：わずかに縦長。下は控えめに広げる。
    const FW = 1.08, FH = 1.12, FD = 0.82;
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const pos = head.getVerticesData("position");
    for (let i = 0; i < pos.length; i += 3) {
        const y = pos[i + 1];
        const widen = 1 + 0.07 * Math.max(0, -y);
        pos[i] *= FW * widen;
        pos[i + 1] = y * FH;
        pos[i + 2] *= FD;
    }
    head.updateVerticesData("position", pos);
    head.createNormals(true);
    head.material = yellow;

    const faceZ = (x, y) => {
        const widen = 1 + 0.07 * Math.max(0, -y / FH);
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
        // 耳：大きめの円錐、ほぼ立てる。
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.12, diameterBottom: 1.2, height: 1.45, tessellation: 40 }, scene);
        ear.material = yellow;
        ear.scaling.set(1, 1, 0.4);
        ear.rotation.z = -s * 0.3;
        ear.rotation.x = -0.1;
        ear.position.set(s * 0.58, 1.3, -0.06);

        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.06, diameterBottom: 0.78, height: 1.05, tessellation: 32 }, scene);
        inner.material = pink;
        inner.scaling.set(1, 1, 0.4);
        inner.rotation.z = -s * 0.3;
        inner.rotation.x = -0.1;
        inner.position.set(s * 0.56, 1.24, -0.18);

        const sp = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const y = 1.05 - 0.5 * t;
            const x = s * (0.13 + 0.15 * t);
            sp.push(new Vector3(x, y, faceZ(x, y) - 0.02));
        }
        stroke("stripe", orange, sp, 0.048, 10);

        // 目：まん丸に近い大きめの目 + 大きなハイライト。
        const ex = 0.44, ey = 0.12;
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 1, segments: 24 }, scene);
        eye.scaling.set(0.38, 0.42, 0.26);
        eye.position.set(s * ex, ey, faceZ(s * ex, ey) - 0.02);
        eye.material = black;
        const hi = MeshBuilder.CreateSphere("hi", { diameter: 1, segments: 12 }, scene);
        hi.scaling.set(0.1, 0.11, 0.06);
        hi.position.set(s * ex + 0.07, ey + 0.1, faceZ(s * ex, ey) - 0.13);
        hi.material = white;

        [0.04, -0.12, -0.28].forEach((y0) => {
            const a = new Vector3(s * 0.5, y0, faceZ(s * 0.5, y0) - 0.02);
            const b = new Vector3(s * 0.95, y0 + 0.05, -0.2);
            const c = new Vector3(s * 1.32, y0 + 0.12, -0.05);
            stroke("whisker", gray, [a, b, c], 0.028, 8);
        });
    }

    const nose = MeshBuilder.CreateCylinder("nose", { diameter: 0.38, height: 0.14, tessellation: 3 }, scene);
    nose.material = black;
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI;
    nose.position.set(0, -0.12, faceZ(0, -0.12) - 0.03);

    for (const s of [-1, 1]) {
        const m0 = new Vector3(0, -0.28, faceZ(0, -0.28) - 0.03);
        const m1 = new Vector3(s * 0.2, -0.45, faceZ(s * 0.2, -0.45) - 0.03);
        const m2 = new Vector3(s * 0.38, -0.34, faceZ(s * 0.38, -0.34) - 0.03);
        stroke("mouth", black, [m0, m1, m2], 0.042, 8);
    }

    return scene;
};

export default createScene;
