/*
🐱 の特徴
・顔はやや横長で、丸みのある黄色。
・左右の耳は外側に少し開いた三角形で、内側はピンク。
・目は黒い縦長の楕円。白いハイライトがある。
・中央に小さなピンクの鼻、その下に黒い「ω」形の口。
・両頬から細いひげが3本ずつ扇状に伸びる。
*/
var createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(1, 0.97, 0.89, 1);

    const V = BABYLON.Vector3;
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2,
        5.8, new V(0, 0.15, 0), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.6;
    camera.upperRadiusLimit = 10;
    camera.wheelDeltaPercentage = 0.04;
    camera.fov = 0.68;
    // 縦長の画面でも左右のひげまで収める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
            : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const fill = new BABYLON.HemisphericLight("fill", new V(0, 1, -1), scene);
    fill.intensity = 0.8;
    fill.groundColor = new BABYLON.Color3(0.9, 0.72, 0.63);
    const light = new BABYLON.DirectionalLight("light", new V(1, -2, 1), scene);
    light.intensity = 0.48;

    function paint(name, hex) {
        const material = new BABYLON.StandardMaterial(name, scene);
        material.diffuseColor = BABYLON.Color3.FromHexString(hex);
        material.specularColor = new BABYLON.Color3(0.07, 0.07, 0.07);
        return material;
    }
    const yellow = paint("yellow", "#FFCA35");
    const pink = paint("pink", "#FF9099");
    const black = paint("black", "#30201D");
    const white = paint("white", "#FFFFFF");

    function sphere(name, position, scale, material) {
        const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        mesh.position = position;
        mesh.scaling = scale;
        mesh.material = material;
        return mesh;
    }

    function tube(name, path, radius) {
        const mesh = BABYLON.MeshBuilder.CreateTube(name, {
            path, radius, cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        mesh.material = black;
    }

    sphere("face", V.Zero(), new V(1.24, 1.06, 0.95), yellow);

    // 耳は奥行きを抑えた円すいを2つ重ねる。
    function ear(side, inner) {
        const cone = BABYLON.MeshBuilder.CreateCylinder(inner ? "inside" : "ear", {
            diameterTop: 0.04, diameterBottom: inner ? 0.62 : 1.02,
            height: inner ? 0.68 : 1, tessellation: 48
        }, scene);
        cone.scaling.z = 0.6;
        cone.rotation.z = -side * 0.32;
        cone.position.set(side * 0.81, inner ? 0.87 : 0.91, inner ? -0.18 : 0);
        cone.material = inner ? pink : yellow;
    }

    for (const side of [-1, 1]) {
        ear(side, false);
        ear(side, true);
        sphere("eye", new V(side * 0.46, 0.12, -0.88), new V(0.132, 0.2, 0.085), black);
        sphere("highlight", new V(side * 0.46 - 0.035, 0.192, -0.951), new V(0.038, 0.038, 0.022), white);

        const smile = BABYLON.Curve3.CreateQuadraticBezier(
            new V(0, -0.22, -0.954),
            new V(side * 0.16, -0.49, -0.91),
            new V(side * 0.33, -0.265, -0.891), 24
        );
        tube("mouth", smile.getPoints(), 0.026);

        for (let i = -1; i <= 1; i++) {
            const y = -0.22 + 0.125 * i;
            tube("whisker", [
                new V(side * 0.78, y, -0.7),
                new V(side * 1.56, y + 0.18 * i, -0.62)
            ], 0.017);
        }
    }
    tube("mouthCenter", [new V(0, -0.13, -0.966), new V(0, -0.225, -0.954)], 0.025);
    sphere("nose", new V(0, -0.105, -0.955), new V(0.112, 0.073, 0.066), pink);
    return scene;
};
