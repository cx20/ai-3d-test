// 🐱 GPT-6.3 Astra + Babylon.js
// 黄色い丸顔、ピンクの内耳、額のしま模様、丸い黒目、小さな逆三角の鼻、
// 左右に弧を描く口と、片側に3本ずつ広がるひげ。
var createScene = function () {
    const scene = new BABYLON.Scene(engine);
    const { Vector3, Color3, MeshBuilder } = BABYLON;
    scene.clearColor = new BABYLON.Color4(0.77, 0.91, 0.99, 1);

    const distance = 6.2;
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2,
        distance, new Vector3(0, 0.09, 0), scene);
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 12;
    camera.wheelDeltaPercentage = 0.05;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);

    // 縦長の画面ではひげ、横長の画面では耳まで収める。
    function fitCamera() {
        const aspect = engine.getAspectRatio(camera);
        camera.fov = 2 * Math.atan(Math.max(1.48, 2.01 / aspect) / distance);
    }
    fitCamera();
    const resizeObserver = engine.onResizeObservable.add(fitCamera);
    scene.onDisposeObservable.add(() => engine.onResizeObservable.remove(resizeObserver));

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.45), scene);
    sky.groundColor = new Color3(1, 0.63, 0.56);
    sky.intensity = 0.84;
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.5, -0.8, 0.95), scene);
    key.intensity = 0.39;
    const rim = new BABYLON.DirectionalLight("rim", new Vector3(-1, -0.5, -1), scene);
    rim.diffuse = new Color3(1, 0.89, 0.73);
    rim.intensity = 0.52;

    function material(name, hex, gloss = 0.08) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = 32;
        return mat;
    }
    const gold = material("gold", "#FFBA31");
    const coral = material("coral", "#FF727B");
    const cream = material("cream", "#FFE9B2");
    const dark = material("dark", "#422134", 0.025);
    const eye = material("eye", "#2B1929", 0.31);
    const white = material("white", "#FFFFFF", 0);
    white.emissiveColor = Color3.White();

    // 単位球を縦横に伸ばし、耳や鼻は高さに応じて先を細くする。
    function oval(name, mat, center, radii, { taper = 0, tilt = 0, segments = 32 } = {}) {
        const updatable = taper !== 0 || tilt !== 0;
        const mesh = MeshBuilder.CreateSphere(name, { diameter: 2, segments, updatable }, scene);
        if (updatable) {
            mesh.updateMeshPositions(positions => {
                for (let i = 0; i < positions.length; i += 3) {
                    const h = positions[i + 1];
                    positions[i] = positions[i] * (1 - taper * h) + tilt * h;
                    positions[i + 2] *= 1 - taper * h;
                }
            });
            mesh.refreshBoundingInfo();
        }
        mesh.scaling.set(...radii);
        mesh.position.set(...center);
        mesh.material = mat;
        return mesh;
    }

    const head = oval("head", gold, [0, -0.08, 0], [1.26, 1.03, 0.97], { taper: 0.12, segments: 112 });

    // 頭の上面にしま模様、正面に頬の赤みと口元の陰影を頂点カラーで描く。
    function ellipse(x, y, rx, ry) {
        return (x / rx) ** 2 + (y / ry) ** 2;
    }
    const vertices = head.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const colors = [];
    for (let i = 0; i < vertices.length; i += 3) {
        const x = Math.abs(vertices[i]);
        const y = vertices[i + 1];
        const z = vertices[i + 2];
        const center = ellipse(x, z + 0.325, 0.092, 0.42);
        const side = ellipse(x - 0.26 + 0.06 * z, z + 0.31, 0.083, 0.34);
        const stripe = y > 0 ? BABYLON.Scalar.Clamp((1.35 - Math.min(center, side)) * 1.5) : 0;
        const blush = z < 0 ? Math.exp(-ellipse(x - 0.56, y + 0.16, 0.15, 0.1)) : 0;
        const shade = z < 0 ? Math.exp(-ellipse(x - 0.13, y + 0.31, 0.205, 0.18)) : 0;
        colors.push(1 - 0.16 * shade, 1 - 0.39 * stripe - 0.36 * blush - 0.35 * shade,
            1 - 0.55 * stripe + 1.1 * blush, 1);
    }
    head.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);

    // ベジェ曲線に沿ったチューブの両端を小さな球で丸める。
    function stroke(name, points, radius) {
        const path = BABYLON.Curve3.CreateCubicBezier(...points, 24).getPoints();
        const line = MeshBuilder.CreateTube(name, { path, radius, tessellation: 12 }, scene);
        line.material = dark;
        for (const end of [path[0], path[path.length - 1]]) {
            oval(name + "Cap", dark, end.asArray(), [radius, radius, radius], { segments: 8 });
        }
    }

    for (const s of [-1, 1]) {
        const earShape = { taper: 0.6, tilt: 0.61 * s };
        oval("ear", gold, [0.79 * s, 0.69, 0], [0.43, 0.64, 0.31], earShape);
        const innerEar = oval("innerEar", coral, [0.815 * s, 0.74, -0.176], [0.298, 0.44, 0.162], earShape);
        innerEar.rotation.x = 0.208;

        const pupil = oval("eye", eye, [0.49 * s, 0.02, -0.888], [0.17, 0.202, 0.092]);
        pupil.rotation.y = -s * 0.33;
        oval("glint", white, [-0.27, 0.36, -0.89], [0.29, 0.24, 0.14], { segments: 16 }).parent = pupil;
        oval("sparkle", white, [0.31, -0.38, -0.876], [0.12, 0.105, 0.06], { segments: 12 }).parent = pupil;

        oval("muzzle", cream, [0.17 * s, -0.32, -0.89], [0.282, 0.211, 0.125]);
        stroke("smile", [
            new Vector3(0, -0.29, -1.002),
            new Vector3(0.056 * s, -0.414, -1.03),
            new Vector3(0.212 * s, -0.435, -1.028),
            new Vector3(0.284 * s, -0.32, -1.009)
        ], 0.023);

        for (const n of [-1, 0, 1]) {
            const y = -0.27 + 0.132 * n;
            stroke("whisker", [
                new Vector3(0.816 * s, y, -0.726),
                new Vector3(1.06 * s, y + 0.05 * n, -0.753),
                new Vector3(1.37 * s, y + 0.13 * n, -0.704),
                new Vector3((1.62 - 0.058 * n * n) * s, y + 0.174 * n - 0.015, -0.617)
            ], 0.018);
        }
    }

    oval("philtrum", dark, [0, -0.256, -0.998], [0.022, 0.063, 0.028], { segments: 12 });
    oval("nose", coral, [0, -0.17, -1.017], [0.112, 0.081, 0.076], { taper: -0.53 });
    return scene;
};
