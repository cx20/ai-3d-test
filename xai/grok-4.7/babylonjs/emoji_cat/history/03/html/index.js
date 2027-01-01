const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.86, 0.9, 0.94, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera", -Math.PI / 2, 1.42, 11.5,
        new BABYLON.Vector3(0, 0.7, 0), scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 32;
    camera.lowerBetaLimit = 0.15;
    camera.upperBetaLimit = Math.PI - 0.15;
    camera.wheelPrecision = 40;
    camera.minZ = 0.05;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, -0.3), scene);
    hemi.intensity = 0.95;
    hemi.groundColor = new BABYLON.Color3(0.45, 0.4, 0.34);
    const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.15, -0.35, 1), scene);
    key.intensity = 0.42;

    const root = new BABYLON.TransformNode("cat", scene);
    root.scaling.setAll(0.34);

    const mat = (hex) => {
        const m = new BABYLON.StandardMaterial(hex, scene);
        m.diffuseColor = BABYLON.Color3.FromHexString(hex);
        m.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
        return m;
    };
    const faceM = mat("#FFCC4D");
    const earM = mat("#F4A3B8");
    const stripeM = mat("#D9922B");
    const eyeM = mat("#2A2A2A");
    const noseM = mat("#F08B5A");
    const mouthM = mat("#7A5340");
    const whiskM = mat("#FFF6DC");

    const seen = new Set();
    const spawn = (material) => {
        const src = BABYLON.MeshBuilder.CreateBox("src", { size: 0.9 }, scene);
        src.material = material;
        src.isVisible = false;
        src.isPickable = false;
        return (x, y, z) => {
            const key = x + "," + y + "," + z;
            if (seen.has(key)) return;
            seen.add(key);
            const v = src.createInstance("v");
            v.position.set(x, y, z);
            v.parent = root;
        };
    };
    const face = spawn(faceM);
    const earIn = spawn(earM);
    const stripe = spawn(stripeM);
    const eye = spawn(eyeM);
    const nose = spawn(noseM);
    const mouth = spawn(mouthM);
    const whisk = spawn(whiskM);

    for (let y = -7; y <= 6; y++) {
        for (let x = -7; x <= 7; x++) {
            if (x * x + y * y <= 50) {
                face(x, y, 0);
                face(x, y, -1);
                if (x * x + y * y <= 16) face(x, y, 1);
            }
        }
    }

    const addEar = (sign) => {
        const body = [[5, 2, 5], [6, 2, 6], [7, 3, 6], [8, 3, 6], [9, 4, 6], [10, 4, 5], [11, 5, 5]];
        const inner = [[6, 3, 4], [7, 4, 5], [8, 4, 5], [9, 5, 5]];
        for (const [y, a, b] of body) {
            for (let x = a; x <= b; x++) {
                face(sign * x, y, 0);
                face(sign * x, y, -1);
            }
        }
        for (const [y, a, b] of inner) {
            for (let x = a; x <= b; x++) earIn(sign * x, y, -2);
        }
    };
    addEar(-1);
    addEar(1);

    [[-2, 6], [-2, 5], [-1, 4], [0, 6], [0, 5], [0, 4], [2, 6], [2, 5], [1, 4]]
        .forEach(([x, y]) => stripe(x, y, -2));

    for (const s of [-1, 1]) {
        for (let y = 1; y <= 3; y++) {
            eye(s * 2, y, -2);
            eye(s * 3, y, -2);
        }
    }

    nose(0, 0, -2);
    nose(-1, -1, -2);
    nose(0, -1, -3);
    nose(1, -1, -2);

    [[-2, -2], [2, -2], [-3, -3], [-1, -3], [1, -3], [3, -3], [-2, -4], [0, -4], [2, -4]]
        .forEach(([x, y]) => mouth(x, y, -2));

    const line = (x0, y0, x1, y1) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            whisk(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), -2);
        }
    };
    line(-7, 1, -13, 3);
    line(-7, -1, -13, -1);
    line(-6, -3, -13, -5);
    line(7, 1, 13, 3);
    line(7, -1, 13, -1);
    line(6, -3, 13, -5);

    return scene;
};
