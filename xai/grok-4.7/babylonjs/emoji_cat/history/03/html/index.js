const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.94, 0.95, 0.97, 1);
    scene.ambientColor = new BABYLON.Color3(0.28, 0.26, 0.22);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        1.42,
        14.2,
        new BABYLON.Vector3(0, 0.85, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.lowerRadiusLimit = 8;
    camera.upperRadiusLimit = 36;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2 + 0.35;
    camera.wheelPrecision = 50;
    camera.panningSensibility = 70;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, 0.35), scene);
    hemi.intensity = 0.9;
    const dir = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-0.35, -0.55, -1), scene);
    dir.position = new BABYLON.Vector3(2, 6, 8);
    dir.intensity = 0.48;

    const S = 0.46;
    const root = new BABYLON.TransformNode("cat", scene);

    const makeMat = function (name, hex) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(0.04, 0.04, 0.04);
        return mat;
    };

    const faceMat = makeMat("face", "#FFCC4D");
    const sideMat = makeMat("side", "#F0B429");
    const earInMat = makeMat("earIn", "#E8A23A");
    const stripeMat = makeMat("stripe", "#C68642");
    const eyeMat = makeMat("eye", "#1A1A1A");
    const noseMat = makeMat("nose", "#E07A3D");
    const mouthMat = makeMat("mouth", "#6B4423");
    const whiskerMat = makeMat("whisker", "#5C3D28");

    const put = function (x, y, z, mat, w, h, d) {
        const mesh = BABYLON.MeshBuilder.CreateBox("voxel", {
            width: S * (w || 1) * 0.92,
            height: S * (h || 1) * 0.92,
            depth: S * (d || 1) * 0.92
        }, scene);
        mesh.position.set(x * S, y * S, z * S);
        mesh.material = mat;
        mesh.parent = root;
        return mesh;
    };

    for (let y = -5; y <= 5; y++) {
        for (let x = -6; x <= 6; x++) {
            const rr = x * x + y * y;
            if (rr <= 32) {
                const layers = rr <= 8 ? 3 : rr <= 20 ? 2 : 1;
                for (let z = 0; z < layers; z++) {
                    put(x, y, -z, z === 0 ? faceMat : sideMat);
                }
            }
        }
    }

    const ears = [
        [-5, 6], [-4, 6], [-3, 6], [-2, 6],
        [-5, 7], [-4, 7], [-3, 7],
        [-5, 8], [-4, 8],
        [-5, 9],
        [5, 6], [4, 6], [3, 6], [2, 6],
        [5, 7], [4, 7], [3, 7],
        [5, 8], [4, 8],
        [5, 9]
    ];
    ears.forEach(function (c) {
        put(c[0], c[1], 0, faceMat);
        put(c[0], c[1], -1, sideMat);
    });

    const innerEars = [
        [-4, 6], [-4, 7], [-5, 7],
        [4, 6], [4, 7], [5, 7]
    ];
    innerEars.forEach(function (c) {
        put(c[0], c[1], 1, earInMat);
    });

    const stripes = [
        [-2, 4], [-2, 5],
        [0, 3], [0, 4], [0, 5],
        [2, 4], [2, 5]
    ];
    stripes.forEach(function (c) {
        put(c[0], c[1], 1, stripeMat);
    });

    const eyes = [
        [-3, 3], [-2, 3], [-3, 2], [-2, 2],
        [2, 3], [3, 3], [2, 2], [3, 2]
    ];
    eyes.forEach(function (c) {
        put(c[0], c[1], 1, eyeMat);
    });

    put(0, 0, 1, noseMat);

    const mouth = [
        [-2, -1], [0, -1], [2, -1],
        [-1, -2], [1, -2]
    ];
    mouth.forEach(function (c) {
        put(c[0], c[1], 1, mouthMat);
    });

    [-1, 0, 1].forEach(function (y) {
        for (let x = -10; x <= -5; x++) {
            put(x, y, 1.05, whiskerMat);
        }
        for (let x = 5; x <= 10; x++) {
            put(x, y, 1.05, whiskerMat);
        }
    });

    return scene;
};
