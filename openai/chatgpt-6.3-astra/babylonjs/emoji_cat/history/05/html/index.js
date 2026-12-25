// 🐱 は、黄色い丸顔、ピンクの入った三角耳、黒い丸目、
// 小さなピンクの鼻、左右に分かれた笑い口、両側のひげが特徴。
// 額には茶色がかったオレンジ色の縞が入っている。
var createScene = function () {
    const scene = new BABYLON.Scene(engine);
    const V = BABYLON.Vector3;
    const B = BABYLON.MeshBuilder;
    scene.clearColor = new BABYLON.Color4(1, 1, 1, 1);

    const camera = new BABYLON.ArcRotateCamera("camera",
        -Math.PI / 2, Math.PI / 2, 5.4, new V(0, 0.12, 0), scene);
    camera.fov = 0.73;
    // 縦長の画面でも左右のひげまで収める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
            : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });
    camera.lowerRadiusLimit = 2.5;
    camera.upperRadiusLimit = 10;
    camera.attachControl(canvas, true);
    camera.wheelDeltaPercentage = 0.04;

    const hemi = new BABYLON.HemisphericLight("hemi", new V(0, 1, -0.5), scene);
    hemi.intensity = 0.85;
    hemi.groundColor = new BABYLON.Color3(0.93, 0.7, 0.55);
    const key = new BABYLON.DirectionalLight("key", new V(1, -1, 1), scene);
    key.intensity = 0.43;

    function material(name, color) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = BABYLON.Color3.FromHexString(color);
        m.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        return m;
    }
    const yellow = material("yellow", "#FFCC42");
    const stripe = material("orange", "#ED8326");
    const pink = material("pink", "#FC8997");
    const black = material("black", "#281D1B");
    const white = material("white", "#FFFFFF");

    function oval(name, pos, size, mat) {
        const mesh = B.CreateSphere(name, { diameter: 1, segments: 48 }, scene);
        mesh.position = pos;
        mesh.scaling = size;
        mesh.material = mat;
        return mesh;
    }

    // 頭は横に少し広い楕円体
    oval("face", V.Zero(), new V(2.5, 2.1, 1.85), yellow);

    // 額の曲面に沿って短い縞を並べる
    for (let i = -1; i <= 1; i++) {
        const path = [];
        const x = 0.285 * i;
        const r = Math.sqrt(1 - (x / 1.25) ** 2);
        for (let j = 0; j <= 20; j++) {
            const angle = j / 20 * (i === 0 ? 0.97 : 0.76);
            path.push(new V(x, 1.05 * r * Math.cos(angle), -0.925 * r * Math.sin(angle)));
        }
        const marking = B.CreateTube("stripe", {
            path, radiusFunction: n => 0.102 * Math.sqrt(1 - (n / 20) ** 2), tessellation: 24
        }, scene);
        marking.material = stripe;
    }

    for (const side of [-1, 1]) {
        // 耳は円すいを前後につぶして外側へ傾ける
        const ear = B.CreateCylinder("ear", {
            height: 1.13, diameterTop: 0.025, diameterBottom: 1.04, tessellation: 32
        }, scene);
        ear.position.set(side * 0.81, 0.885, 0);
        ear.rotation.z = -side * Math.PI / 9;
        ear.scaling.z = 0.65;
        ear.material = yellow;
        const inside = ear.clone("innerEar");
        inside.scaling.scaleInPlace(0.67);
        inside.position.z = -0.162;
        inside.rotation.x = 0.16;
        inside.material = pink;

        oval("eye", new V(side * 0.455, 0.07, -0.855), new V(0.29, 0.319, 0.2), black);
        oval("shine", new V(side * 0.455 - 0.045, 0.124, -0.938), new V(0.079, 0.079, 0.04), white);

        const smile = BABYLON.Curve3.CreateCubicBezier(
            new V(0, -0.206, -0.927), new V(0.036 * side, -0.39, -0.91),
            new V(0.285 * side, -0.433, -0.874), new V(0.355 * side, -0.252, -0.865), 24);
        const mouth = B.CreateTube("mouth", {
            path: smile.getPoints(), radius: 0.026, cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        mouth.material = black;

        for (let row = -1; row <= 1; row++) {
            const whisker = B.CreateTube("whisker", {
                path: [
                    new V(0.744 * side, -0.254 + row * 0.122, -0.72),
                    new V(1.57 * side, -0.254 + row * 0.344, -0.61)
                ],
                radius: 0.02, cap: BABYLON.Mesh.CAP_ALL
            }, scene);
            whisker.material = black;
        }
    }

    oval("nose", new V(0, -0.152, -0.943), new V(0.242, 0.156, 0.117), pink);
    return scene;
};
