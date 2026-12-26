var createScene = function () {
    const scene = new BABYLON.Scene(sceneEngine || engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1.0);

    // カメラ（-Z側から正面を見る配置）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.15,
        5.5,
        new BABYLON.Vector3(0, 0.1, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.0;
    camera.upperRadiusLimit = 10.0;

    // ライト（絵文字らしい明るい発色＋立体感）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, -0.5), scene);
    hemiLight.intensity = 0.95;
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.42, 0.38);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.4, -0.8, 0.8), scene);
    dirLight.intensity = 0.35;

    // マテリアル生成ヘルパー（テクスチャなし・色指定のみ）
    const createColorMat = (name, hex, specularLevel = 0.15) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(specularLevel, specularLevel, specularLevel);
        mat.emissiveColor = mat.diffuseColor.scale(0.12);
        return mat;
    };

    const yellowMat = createColorMat("yellowMat", "#FFCC4D", 0.12);
    const stripeMat = createColorMat("stripeMat", "#E08A1E", 0.08);
    const innerEarMat = createColorMat("innerEarMat", "#F49AC1", 0.08);
    const noseMat = createColorMat("noseMat", "#EA596E", 0.25);
    const darkMat = createColorMat("darkMat", "#292F33", 0.35);
    const whiskerMat = createColorMat("whiskerMat", "#4A3728", 0.1);
    const whiteMat = createColorMat("whiteMat", "#FFFFFF", 0.1);
    whiteMat.emissiveColor = new BABYLON.Color3(0.5, 0.5, 0.5);

    const catRoot = new BABYLON.TransformNode("catRoot", scene);

    // 1. 顔（横に少し広い楕円球）
    const headRadius = { x: 1.18, y: 0.98, z: 0.95 };
    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 2.0, segments: 32 }, scene);
    head.scaling = new BABYLON.Vector3(headRadius.x, headRadius.y, headRadius.z);
    head.material = yellowMat;
    head.parent = catRoot;

    // 顔表面（前面 -Z側）の座標を計算するヘルパー
    const pointOnHeadFront = (x, y, offset = 0.02) => {
        const term = 1 - Math.pow(x / headRadius.x, 2) - Math.pow(y / headRadius.y, 2);
        const z = -headRadius.z * Math.sqrt(Math.max(0.01, term)) - offset;
        return new BABYLON.Vector3(x, y, z);
    };

    // 2. 耳（外耳＋内耳）
    [-1, 1].forEach((side, idx) => {
        const earPivot = new BABYLON.TransformNode("earPivot" + idx, scene);
        earPivot.position = new BABYLON.Vector3(side * 0.72, 0.85, 0.02);
        earPivot.rotation.z = -side * 0.35;
        earPivot.parent = catRoot;

        // 外耳（丸みのある三角形）
        const outerEar = BABYLON.MeshBuilder.CreateCylinder(
            "outerEar" + idx,
            { diameterTop: 0.08, diameterBottom: 0.9, height: 0.95, tessellation: 24 },
            scene
        );
        outerEar.scaling = new BABYLON.Vector3(1.0, 1.0, 0.45);
        outerEar.material = yellowMat;
        outerEar.parent = earPivot;

        // 内耳（ピンクの三角形）
        const innerEar = BABYLON.MeshBuilder.CreateCylinder(
            "innerEar" + idx,
            { diameterTop: 0.06, diameterBottom: 0.82, height: 0.95, tessellation: 24 },
            scene
        );
        innerEar.scaling = new BABYLON.Vector3(0.62, 0.65, 0.32);
        innerEar.position = new BABYLON.Vector3(0, -0.08, -0.09);
        innerEar.material = innerEarMat;
        innerEar.parent = earPivot;
    });

    // 3. 額のトラ柄（縦3本）
    [-0.2, 0, 0.2].forEach((xPos, idx) => {
        const yStart = idx === 1 ? 0.56 : 0.62;
        const yEnd = idx === 1 ? 0.90 : 0.86;
        const path = [];
        for (let i = 0; i <= 8; i++) {
            const y = yStart + (yEnd - yStart) * (i / 8);
            path.push(pointOnHeadFront(xPos, y, 0.01));
        }
        const stripe = BABYLON.MeshBuilder.CreateTube(
            "foreheadStripe" + idx,
            { path, radius: 0.042, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL },
            scene
        );
        stripe.material = stripeMat;
        stripe.parent = catRoot;
    });

    // 4. 頬のトラ柄（左右各2本）
    [-1, 1].forEach((side, sIdx) => {
        [0.08, -0.10].forEach((yPos, yIdx) => {
            const path = [];
            for (let i = 0; i <= 8; i++) {
                const t = i / 8;
                const x = side * (0.86 + 0.26 * t);
                const y = yPos + (yIdx === 0 ? 0.03 * t : -0.03 * t);
                path.push(pointOnHeadFront(x, y, 0.01));
            }
            const cheekStripe = BABYLON.MeshBuilder.CreateTube(
                `cheekStripe_${sIdx}_${yIdx}`,
                { path, radius: 0.038, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL },
                scene
            );
            cheekStripe.material = stripeMat;
            cheekStripe.parent = catRoot;
        });
    });

    // 5. 目（左右＋白いハイライト）
    [-1, 1].forEach((side, idx) => {
        const eyePos = pointOnHeadFront(side * 0.44, 0.14, 0.01);
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + idx, { diameter: 0.27, segments: 20 }, scene);
        eye.scaling = new BABYLON.Vector3(0.88, 1.15, 0.55);
        eye.position = eyePos;
        eye.rotation.y = -side * 0.25;
        eye.material = darkMat;
        eye.parent = catRoot;

        // ハイライト
        const glint = BABYLON.MeshBuilder.CreateSphere("glint" + idx, { diameter: 0.065, segments: 12 }, scene);
        glint.position = new BABYLON.Vector3(eyePos.x - 0.04, eyePos.y + 0.055, eyePos.z - 0.065);
        glint.material = whiteMat;
        glint.parent = catRoot;
    });

    // 6. 鼻（ピンクの逆三角形）
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        { diameterTop: 0.24, diameterBottom: 0.05, height: 0.18, tessellation: 18 },
        scene
    );
    nose.scaling = new BABYLON.Vector3(1.0, 0.9, 0.55);
    nose.position = pointOnHeadFront(0, -0.11, 0.02);
    nose.material = noseMat;
    nose.parent = catRoot;

    // 7. 口（ω型）
    [-1, 1].forEach((side, idx) => {
        const mouthPath = [];
        const steps = 12;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps; // 0 -> 1
            const x = side * (0.28 * t);
            // 中央から下に膨らんで端で少し上がるカーブ
            const y = -0.21 - 0.13 * Math.sin(t * Math.PI * 0.85);
            mouthPath.push(pointOnHeadFront(x, y, 0.02));
        }
        const mouth = BABYLON.MeshBuilder.CreateTube(
            "mouth" + idx,
            { path: mouthPath, radius: 0.032, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL },
            scene
        );
        mouth.material = darkMat;
        mouth.parent = catRoot;
    });

    // 8. ひげ（左右各3本）
    [-1, 1].forEach((side, sIdx) => {
        const angles = [0.16, 0.0, -0.16];
        angles.forEach((angle, aIdx) => {
            const whisker = BABYLON.MeshBuilder.CreateCylinder(
                `whisker_${sIdx}_${aIdx}`,
                { diameter: 0.03, height: 0.72, tessellation: 10 },
                scene
            );
            whisker.rotation.z = Math.PI / 2 + side * angle;
            whisker.rotation.y = side * 0.18;
            whisker.position = new BABYLON.Vector3(
                side * 1.18,
                -0.18 + (1 - aIdx) * 0.09,
                -0.46
            );
            whisker.material = whiskerMat;
            whisker.parent = catRoot;
        });
    });

    return scene;
};
