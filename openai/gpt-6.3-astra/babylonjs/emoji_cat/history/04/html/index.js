/*
🐱
顔はふっくらとした明るい黄土色の楕円。上にとがった左右の耳があり内側は桃色。
黒い楕円の目には小さな光が入り、鼻は丸みを帯びたピンク色。
口は鼻の下から二つの弧に分かれる。頬には左右それぞれ3本のひげ。
*/
var createScene = function () {
    const scene = new BABYLON.Scene(engine);
    const { MeshBuilder, Vector3, Color3, Color4 } = BABYLON;
    scene.clearColor = new Color4(0.96, 0.95, 1, 1);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2,
        6, new Vector3(0, 0.18, 0), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.8;
    camera.upperRadiusLimit = 11;
    camera.wheelDeltaPercentage = 0.04;
    camera.fov = 0.72;
    // 縦長の画面でも左右のひげまで収める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
            : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -1), scene);
    sky.intensity = 0.9;
    sky.groundColor = new Color3(1, 0.75, 0.6);
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(1, -1, 1), scene);
    sun.intensity = 0.35;

    function mat(name, hex, shine = 0.04) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(shine);
        return m;
    }

    const yellow = mat("fur", "#FFBE38");
    const pink = mat("innerEar", "#FF97A4");
    const rose = mat("nose", "#F67383", 0.25);
    const charcoal = mat("whiskers", "#422B24");
    const black = mat("eyes", "#211717", 0.35);
    const white = mat("reflections", "#FFFFFF");

    function ellipsoid(name, center, radii, color) {
        const mesh = MeshBuilder.CreateSphere(name, {diameter: 2, segments: 40}, scene);
        mesh.position.set(...center);
        mesh.scaling.set(...radii);
        mesh.material = color;
        return mesh;
    }

    // 球を上に行くほど細くして、先の丸い耳にする。
    function ear(s, inside) {
        const mesh = MeshBuilder.CreateSphere("ear", { diameter: 2, segments: 32, updatable: true }, scene);
        mesh.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i += 3) {
                const y = p[i + 1];
                p[i] *= 1 - 0.7 * y;
                p[i + 2] *= 1 - 0.7 * y;
            }
        });
        mesh.scaling.set(0.46, 0.67, 0.29);
        if (inside) mesh.scaling.scaleInPlace(0.68);
        mesh.position.set(s * 0.87, 0.85, inside ? -0.165 : 0);
        mesh.rotation.z = -s * 0.39;
        mesh.material = inside ? pink : yellow;
        return mesh;
    }

    function arc(name, a, b, c, radius) {
        const path = BABYLON.Curve3.CreateQuadraticBezier(
            new Vector3(...a), new Vector3(...b), new Vector3(...c), 20
        ).getPoints();
        const mesh = MeshBuilder.CreateTube(name, {path, radius, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL}, scene);
        mesh.material = charcoal;
    }

    ellipsoid("head", [0, 0, 0], [1.38, 1.13, 1.04], yellow);
    ellipsoid("nose", [0, -0.116, -1.054], [0.145, 0.096, 0.07], rose);
    ellipsoid("lip", [0, -0.236, -1.033], [0.025, 0.084, 0.025], charcoal);

    for (const s of [-1, 1]) {
        ear(s, false);
        ear(s, true);
        const eye = ellipsoid("eye", [s * 0.535, 0.095, -0.944], [0.172, 0.224, 0.117], black);
        eye.rotation.y = -s * 0.3;
        const spot = ellipsoid("spot", [-0.28, 0.32, -0.9], [0.31, 0.24, 0.12], white);
        spot.parent = eye;

        arc("mouth", [0, -0.285, -1.031], [s * 0.18, -0.54, -0.979],
            [s * 0.39, -0.29, -0.961], 0.029);

        for (let i = -1; i <= 1; i++) {
            arc("whisker", [s * 0.79, -0.245 + 0.115 * i, -0.835],
                [s * 1.2, -0.18 + 0.248 * i, -0.81],
                [s * (1.78 - 0.082 * i * i), -0.24 + 0.4 * i, -0.67], 0.021);
        }
    }
    return scene;
};
