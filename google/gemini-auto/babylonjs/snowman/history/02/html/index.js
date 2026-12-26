const createScene = function () {
    const scene = new BABYLON.Scene(engine);

    // 夕方の空の色（背景色とフォグ）
    const eveningSkyColor = new BABYLON.Color4(0.92, 0.52, 0.38, 1.0);
    scene.clearColor = eveningSkyColor;
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.92, 0.52, 0.38);
    scene.fogDensity = 0.015;

    // カメラ設定（正方形の画面で顔がよく見え、雪だるまとモミの木が大きく収まる視点）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.15, // 少し斜め正面から
        Math.PI / 2.25,       // 目線の高さやや上から
        9.5,                  // 全体が大きく収まる距離
        new BABYLON.Vector3(0.4, 2.3, 0), // 雪だるまと木の中間あたりを注視
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 25;
    camera.upperBetaLimit = Math.PI / 2 - 0.05; // 地面の下に潜らないように制限

    // ライティング（夕方の暖かい太陽光と、空からの環境光）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.65;
    hemiLight.diffuse = new BABYLON.Color3(0.95, 0.75, 0.85);
    hemiLight.groundColor = new BABYLON.Color3(0.35, 0.38, 0.55);

    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(-0.8, -0.4, 0.6), scene);
    sunLight.intensity = 1.2;
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.72, 0.45);

    // マテリアル生成ヘルパー
    const createMat = (name, r, g, b, roughness = 0.8) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = new BABYLON.Color3(r, g, b);
        mat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        mat.roughness = roughness;
        return mat;
    };

    const snowMat = createMat("snowMat", 0.96, 0.97, 1.0);
    const groundMat = createMat("groundMat", 0.90, 0.92, 0.98);
    const redMat = createMat("redMat", 0.85, 0.12, 0.15);
    const darkRedMat = createMat("darkRedMat", 0.65, 0.08, 0.10);
    const greenMat = createMat("greenMat", 0.12, 0.55, 0.22);
    const darkGreenMat = createMat("darkGreenMat", 0.08, 0.40, 0.16);
    const blackMat = createMat("blackMat", 0.08, 0.08, 0.10);
    const orangeMat = createMat("orangeMat", 0.95, 0.42, 0.05);
    const woodMat = createMat("woodMat", 0.36, 0.20, 0.10);
    const treeMat = createMat("treeMat", 0.08, 0.32, 0.15);
    const sunDiscMat = createMat("sunDiscMat", 1.0, 0.65, 0.30);
    sunDiscMat.emissiveColor = new BABYLON.Color3(1.0, 0.55, 0.25);

    // 1. 夕方の野原（雪原と遠くの夕日、なだらかな丘）
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 80, height: 80 }, scene);
    ground.material = groundMat;

    // 遠くの丘（立体感の演出）
    const hillConfigs = [
        { x: -12, z: 22, sx: 18, sy: 4, sz: 12 },
        { x: 14, z: 25, sx: 22, sy: 5, sz: 14 },
        { x: 0, z: 30, sx: 26, sy: 3.5, sz: 12 }
    ];
    hillConfigs.forEach((h, i) => {
        const hill = BABYLON.MeshBuilder.CreateSphere("hill" + i, { diameter: 1, segments: 24 }, scene);
        hill.scaling = new BABYLON.Vector3(h.sx, h.sy, h.sz);
        hill.position = new BABYLON.Vector3(h.x, 0, h.z);
        hill.material = groundMat;
    });

    // 夕日の球体
    const sunSphere = BABYLON.MeshBuilder.CreateSphere("sunSphere", { diameter: 6 }, scene);
    sunSphere.position = new BABYLON.Vector3(18, 6, 38);
    sunSphere.material = sunDiscMat;

    // 2. 3段の雪だるま（左側に配置）
    const snowman = new BABYLON.TransformNode("snowman", scene);
    snowman.position = new BABYLON.Vector3(-1.1, 0, 0);
    snowman.rotation.y = 0.22; // カメラの方に少し顔を向ける

    // 下段・中段・上段の雪玉
    const bottomBall = BABYLON.MeshBuilder.CreateSphere("bottomBall", { diameter: 2.3, segments: 32 }, scene);
    bottomBall.position.y = 1.05;
    bottomBall.material = snowMat;
    bottomBall.parent = snowman;

    const midBall = BABYLON.MeshBuilder.CreateSphere("midBall", { diameter: 1.75, segments: 32 }, scene);
    midBall.position.y = 2.65;
    midBall.material = snowMat;
    midBall.parent = snowman;

    const headBall = BABYLON.MeshBuilder.CreateSphere("headBall", { diameter: 1.3, segments: 32 }, scene);
    headBall.position.y = 3.92;
    headBall.material = snowMat;
    headBall.parent = snowman;

    // 胴体のボタン（黒い石）
    [2.95, 2.55].forEach((by, idx) => {
        const btn = BABYLON.MeshBuilder.CreateSphere("btn" + idx, { diameter: 0.14 }, scene);
        btn.position = new BABYLON.Vector3(0, by, -0.84 + idx * 0.03);
        btn.material = blackMat;
        btn.parent = snowman;
    });

    // 黒い目（2つ）
    [-0.22, 0.22].forEach((ex, idx) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + idx, { diameter: 0.15 }, scene);
        eye.position = new BABYLON.Vector3(ex, 4.05, -0.58);
        eye.material = blackMat;
        eye.parent = snowman;
    });

    // にんじんの鼻（CreateCylinder の diameterTop: 0 で円錐を作成）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.65,
        diameterTop: 0,
        diameterBottom: 0.20,
        tessellation: 20
    }, scene);
    nose.rotation.x = -Math.PI / 2;
    nose.position = new BABYLON.Vector3(0, 3.88, -0.88);
    nose.material = orangeMat;
    nose.parent = snowman;

    // 緑のマフラー（首元のリング＋垂れ下がる2本の布）
    const scarfRing = BABYLON.MeshBuilder.CreateTorus("scarfRing", {
        diameter: 1.25,
        thickness: 0.26,
        tessellation: 32
    }, scene);
    scarfRing.position = new BABYLON.Vector3(0, 3.35, 0);
    scarfRing.rotation.z = 0.06;
    scarfRing.material = greenMat;
    scarfRing.parent = snowman;

    const scarfTail1 = BABYLON.MeshBuilder.CreateBox("scarfTail1", { width: 0.26, height: 0.95, depth: 0.08 }, scene);
    scarfTail1.position = new BABYLON.Vector3(0.32, 2.92, -0.68);
    scarfTail1.rotation = new BABYLON.Vector3(-0.22, 0.15, -0.18);
    scarfTail1.material = greenMat;
    scarfTail1.parent = snowman;

    const scarfTail2 = BABYLON.MeshBuilder.CreateBox("scarfTail2", { width: 0.24, height: 0.78, depth: 0.08 }, scene);
    scarfTail2.position = new BABYLON.Vector3(0.46, 2.98, -0.60);
    scarfTail2.rotation = new BABYLON.Vector3(-0.18, 0.25, -0.32);
    scarfTail2.material = darkGreenMat;
    scarfTail2.parent = snowman;

    // 赤いニット帽（折り返し＋本体＋ポンポン）
    const hatGroup = new BABYLON.TransformNode("hatGroup", scene);
    hatGroup.position = new BABYLON.Vector3(0, 4.42, 0);
    hatGroup.rotation = new BABYLON.Vector3(0.12, 0, -0.12); // 少し斜めにかぶる
    hatGroup.parent = snowman;

    const hatCuff = BABYLON.MeshBuilder.CreateTorus("hatCuff", {
        diameter: 1.05,
        thickness: 0.22,
        tessellation: 32
    }, scene);
    hatCuff.material = darkRedMat;
    hatCuff.parent = hatGroup;

    const hatBody = BABYLON.MeshBuilder.CreateCylinder("hatBody", {
        height: 0.75,
        diameterTop: 0.35,
        diameterBottom: 1.05,
        tessellation: 24
    }, scene);
    hatBody.position.y = 0.38;
    hatBody.material = redMat;
    hatBody.parent = hatGroup;

    const hatPom = BABYLON.MeshBuilder.CreateSphere("hatPom", { diameter: 0.34, segments: 20 }, scene);
    hatPom.position.y = 0.82;
    hatPom.material = snowMat;
    hatPom.parent = hatGroup;

    // 枝の腕（左右それぞれ主枝＋小枝）
    const createBranchArm = (side) => {
        const armRoot = new BABYLON.TransformNode("armRoot_" + side, scene);
        armRoot.position = new BABYLON.Vector3(side * 0.78, 2.85, 0);
        armRoot.rotation.z = side * -0.55;
        armRoot.rotation.y = side * -0.2;
        armRoot.parent = snowman;

        const mainBranch = BABYLON.MeshBuilder.CreateCylinder("mainBranch_" + side, {
            height: 1.35,
            diameterTop: 0.05,
            diameterBottom: 0.11,
            tessellation: 12
        }, scene);
        mainBranch.position.y = 0.65;
        mainBranch.material = woodMat;
        mainBranch.parent = armRoot;

        const twig1 = BABYLON.MeshBuilder.CreateCylinder("twig1_" + side, {
            height: 0.42,
            diameterTop: 0.03,
            diameterBottom: 0.06,
            tessellation: 10
        }, scene);
        twig1.position = new BABYLON.Vector3(side * 0.12, 0.95, 0);
        twig1.rotation.z = side * -0.65;
        twig1.material = woodMat;
        twig1.parent = armRoot;

        const twig2 = BABYLON.MeshBuilder.CreateCylinder("twig2_" + side, {
            height: 0.35,
            diameterTop: 0.025,
            diameterBottom: 0.05,
            tessellation: 10
        }, scene);
        twig2.position = new BABYLON.Vector3(side * -0.10, 1.12, -0.05);
        twig2.rotation.z = side * 0.55;
        twig2.material = woodMat;
        twig2.parent = armRoot;
    };
    createBranchArm(-1); // 右腕（向かって左）
    createBranchArm(1);  // 左腕（向かって右）

    // 3. 雪をかぶったモミの木（右側に配置）
    const tree = new BABYLON.TransformNode("firTree", scene);
    tree.position = new BABYLON.Vector3(1.85, 0, 0.8);

    // 幹
    const trunk = BABYLON.MeshBuilder.CreateCylinder("trunk", {
        height: 1.6,
        diameterTop: 0.45,
        diameterBottom: 0.65,
        tessellation: 16
    }, scene);
    trunk.position.y = 0.8;
    trunk.material = woodMat;
    trunk.parent = tree;

    // 4段の葉（円錐）と各段の上にかぶさる雪（円錐）
    const tiers = [
        { y: 1.85, h: 1.7, d: 2.9 },
        { y: 2.85, h: 1.55, d: 2.35 },
        { y: 3.75, h: 1.35, d: 1.75 },
        { y: 4.55, h: 1.15, d: 1.15 }
    ];

    tiers.forEach((t, idx) => {
        // モミの葉（円錐: diameterTop: 0）
        const foliage = BABYLON.MeshBuilder.CreateCylinder("foliage_" + idx, {
            height: t.h,
            diameterTop: 0,
            diameterBottom: t.d,
            tessellation: 24
        }, scene);
        foliage.position.y = t.y;
        foliage.material = treeMat;
        foliage.parent = tree;

        // 葉の上に積もった雪の帽子（やや平たい円錐: diameterTop: 0）
        const snowCap = BABYLON.MeshBuilder.CreateCylinder("snowCap_" + idx, {
            height: t.h * 0.52,
            diameterTop: 0,
            diameterBottom: t.d * 0.62,
            tessellation: 24
        }, scene);
        snowCap.position.y = t.y + t.h * 0.25;
        snowCap.material = snowMat;
        snowCap.parent = tree;
    });

    return scene;
};
