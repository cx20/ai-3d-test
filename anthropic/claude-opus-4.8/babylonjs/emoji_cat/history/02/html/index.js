// 🐱 Claude Opus 4.8 + Babylon.js  No.02（同じプロンプトの2回目）
// 丸みの強い黄色い顔、三角柱でつくった耳と淡いピンクの内耳、額のオレンジの縞2本、
// 縦長の黒い目、黒い逆三角の鼻、ω 形の口、左右3本ずつの灰色のひげ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#CFE0F2FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.46, 6.4, new Vector3(0, 0.05, 0), scene);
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.3), scene);
    sky.intensity = 0.9;
    sky.groundColor = Color3.FromHexString("#CBB49A");
    const key = new BABYLON.DirectionalLight("key", new Vector3(-0.4, -0.5, 1), scene);
    key.intensity = 0.3;

    function material(name, hex, gloss = 0.1, power = 40) {
        const mat = new StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FFC222");
    const orange = material("orange", "#FF9B30");
    const pink = material("pink", "#FFD2D4");
    const black = material("black", "#0B0705", 0.5, 70);
    const white = material("white", "#FFFFFF", 0.2);
    const gray = material("gray", "#9E9E9E");

    // 顔：ほぼ球。奥行きだけ少し薄く、下をわずかに広げる。
    const FW = 1.12, FH = 1.08, FD = 0.86;
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const pos = head.getVerticesData("position");
    for (let i = 0; i < pos.length; i += 3) {
        const y = pos[i + 1];
        const widen = 1 + 0.08 * Math.max(0, -y);
        pos[i] *= FW * widen;
        pos[i + 1] = y * FH;
        pos[i + 2] *= FD;
    }
    head.updateVerticesData("position", pos);
    head.createNormals(true);
    head.material = yellow;

    const faceZ = (x, y) => {
        const widen = 1 + 0.08 * Math.max(0, -y / FH);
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
        // 耳：三角柱(3角形の面を正面へ向ける)を外へ傾ける。
        const ear = MeshBuilder.CreateCylinder("ear", { diameter: 1.15, height: 0.34, tessellation: 3 }, scene);
        ear.material = yellow;
        ear.rotation.x = Math.PI / 2;
        ear.rotation.z = s * 0.2;
        ear.scaling.set(1, 1, 1.15);
        ear.position.set(s * 0.6, 1.12, -0.02);

        const inner = MeshBuilder.CreateCylinder("inner", { diameter: 0.68, height: 0.2, tessellation: 3 }, scene);
        inner.material = pink;
        inner.rotation.x = Math.PI / 2;
        inner.rotation.z = s * 0.2;
        inner.scaling.set(1, 1, 1.1);
        inner.position.set(s * 0.6, 1.06, -0.16);

        // 額の縞：少し湾曲させた2本。
        const sp = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const y = 1.02 - 0.5 * t;
            const x = s * (0.1 + 0.2 * t + 0.03 * Math.sin(t * Math.PI));
            sp.push(new Vector3(x, y, faceZ(x, y) - 0.02));
        }
        stroke("stripe", orange, sp, 0.05, 10);

        // 目：大きめの縦長楕円 + ハイライト。
        const ex = 0.45, ey = 0.1;
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 1, segments: 24 }, scene);
        eye.scaling.set(0.33, 0.46, 0.24);
        eye.position.set(s * ex, ey, faceZ(s * ex, ey) - 0.02);
        eye.material = black;
        const hi = MeshBuilder.CreateSphere("hi", { diameter: 1, segments: 12 }, scene);
        hi.scaling.set(0.08, 0.1, 0.05);
        hi.position.set(s * ex + 0.06, ey + 0.13, faceZ(s * ex, ey) - 0.12);
        hi.material = white;

        // ひげ：ほぼまっすぐ、外へ。
        [0.02, -0.14, -0.3].forEach((y0) => {
            const a = new Vector3(s * 0.5, y0, faceZ(s * 0.5, y0) - 0.02);
            const b = new Vector3(s * 0.98, y0 + 0.03, -0.2);
            const c = new Vector3(s * 1.38, y0 + 0.08, -0.04);
            stroke("whisker", gray, [a, b, c], 0.026, 8);
        });
    }

    // 鼻：逆三角(薄い3角柱)。
    const nose = MeshBuilder.CreateCylinder("nose", { diameter: 0.36, height: 0.13, tessellation: 3 }, scene);
    nose.material = black;
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI;
    nose.position.set(0, -0.13, faceZ(0, -0.13) - 0.03);

    // 口：鼻の下から短い縦線 + ω。
    stroke("philtrum", black, [new Vector3(0, -0.19, faceZ(0, -0.19) - 0.03), new Vector3(0, -0.3, faceZ(0, -0.3) - 0.03)], 0.03, 8);
    for (const s of [-1, 1]) {
        const m0 = new Vector3(0, -0.3, faceZ(0, -0.3) - 0.03);
        const m1 = new Vector3(s * 0.18, -0.46, faceZ(s * 0.18, -0.46) - 0.03);
        const m2 = new Vector3(s * 0.34, -0.37, faceZ(s * 0.34, -0.37) - 0.03);
        stroke("mouth", black, [m0, m1, m2], 0.04, 8);
    }

    return scene;
};

export default createScene;
