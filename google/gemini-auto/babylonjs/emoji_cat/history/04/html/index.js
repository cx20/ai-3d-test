const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1.0);

    // 正面から耳とひげの先まで大きく収めるカメラ設定
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.08,
        5.8,
        new BABYLON.Vector3(0, 0.15, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.0;
    camera.upperRadiusLimit = 12.0;

    // ローポリの陰影を際立たせるライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0.3), scene);
    hemiLight.intensity = 0.65;
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.38, 0.25);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.6, -1.0, 0.8), scene);
    dirLight.position = new BABYLON.Vector3(4, 6, -5);
    dirLight.intensity = 0.85;

    // マテリアル生成ヘルパー（フラットシェーディング適用）
    const createFlatMat = (name, hexColor) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hexColor);
        mat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);
        return mat;
    };

    const yellowMat = createFlatMat("yellowMat", "#FFCC4D"); // 顔の黄色
    const earInnerMat = createFlatMat("earInnerMat", "#F4900C"); // 耳の内側（濃いオレンジ）
    const darkBrownMat = createFlatMat("darkBrownMat", "#664500"); // 額の縞・ひげ・口
    const eyeMat = createFlatMat("eyeMat", "#292F33"); // 黒い目
    const noseMat = createFlatMat("noseMat", "#FF7892"); // ピンクの鼻

    // 大きな三角形の面を持つローポリ形状にする変換ヘルパー
    const makeLowPoly = (mesh) => {
        mesh.convertToFlatShadedMesh();
        return mesh;
    };

    const catRoot = new BABYLON.TransformNode("catRoot", scene);

    // 1. 黄色い丸顔（多面体：IcoSphere subdivision: 1 で大きな三角形面を構成）
    const head = makeLowPoly(
        BABYLON.MeshBuilder.CreateIcoSphere("head", { radius: 1.5, subdivisions: 1 }, scene)
    );
    head.scaling = new BABYLON.Vector3(1.12, 0.96, 0.82);
    head.material = yellowMat;
    head.parent = catRoot;

    // 2. 三角の耳（CreateCylinder diameterTop: 0, tessellation: 4 でローポリ三角錐）
    [-1, 1].forEach((side, idx) => {
        const earGroup = new BABYLON.TransformNode("earGroup" + idx, scene);
        earGroup.position = new BABYLON.Vector3(side * 1.12, 1.25, -0.05);
        earGroup.rotation = new BABYLON.Vector3(0.12, side * -0.15, side * -0.42);
        earGroup.parent = catRoot;

        // 外耳（黄色）
        const outerEar = makeLowPoly(
            BABYLON.MeshBuilder.CreateCylinder("outerEar" + idx, {
                height: 1.25,
                diameterTop: 0,
                diameterBottom: 1.25,
                tessellation: 4
            }, scene)
        );
        outerEar.scaling = new BABYLON.Vector3(1.0, 1.0, 0.55);
        outerEar.rotation.y = Math.PI / 4;
        outerEar.material = yellowMat;
        outerEar.parent = earGroup;

        // 内耳（オレンジ：埋まらないよう前面に配置）
        const innerEar = makeLowPoly(
            BABYLON.MeshBuilder.CreateCylinder("innerEar" + idx, {
                height: 0.82,
                diameterTop: 0,
                diameterBottom: 0.78,
                tessellation: 4
            }, scene)
        );
        innerEar.scaling = new BABYLON.Vector3(1.0, 1.0, 0.45);
        innerEar.rotation.y = Math.PI / 4;
        innerEar.position = new BABYLON.Vector3(0, -0.08, -0.14);
        innerEar.material = earInnerMat;
        innerEar.parent = earGroup;
    });

    // 3. 額の縞（中央1本＋左右2本、表面に沿って前方に浮かせて配置）
    const stripeConfigs = [
        { x: 0, y: 1.12, z: -0.78, h: 0.52, rx: -0.68, rz: 0 },
        { x: -0.34, y: 1.08, z: -0.76, h: 0.44, rx: -0.66, rz: 0.14 },
        { x: 0.34, y: 1.08, z: -0.76, h: 0.44, rx: -0.66, rz: -0.14 }
    ];
    stripeConfigs.forEach((cfg, idx) => {
        const stripe = makeLowPoly(
            BABYLON.MeshBuilder.CreateCylinder("stripe" + idx, {
                height: cfg.h,
                diameterTop: 0.11,
                diameterBottom: 0.08,
                tessellation: 5
            }, scene)
        );
        stripe.scaling = new BABYLON.Vector3(1.0, 1.0, 0.5);
        stripe.position = new BABYLON.Vector3(cfg.x, cfg.y, cfg.z);
        stripe.rotation = new BABYLON.Vector3(cfg.rx, 0, cfg.rz);
        stripe.material = darkBrownMat;
        stripe.parent = catRoot;
    });

    // 4. 黒い目（縦長の多面体、顔の表面からしっかり突出）
    [-1, 1].forEach((side, idx) => {
        const eye = makeLowPoly(
            BABYLON.MeshBuilder.CreateIcoSphere("eye" + idx, { radius: 0.22, subdivisions: 1 }, scene)
        );
        eye.scaling = new BABYLON.Vector3(0.75, 1.25, 0.55);
        eye.position = new BABYLON.Vector3(side * 0.58, 0.16, -1.16);
        eye.rotation = new BABYLON.Vector3(-0.12, side * 0.26, 0);
        eye.material = eyeMat;
        eye.parent = catRoot;
    });

    // 5. 小さな鼻（逆三角形のローポリ立体）
    const nose = makeLowPoly(
        BABYLON.MeshBuilder.CreateCylinder("nose", {
            height: 0.24,
            diameterTop: 0.28,
            diameterBottom: 0,
            tessellation: 3
        }, scene)
    );
    nose.scaling = new BABYLON.Vector3(1.15, 0.85, 0.65);
    nose.position = new BABYLON.Vector3(0, -0.22, -1.26);
    nose.rotation = new BABYLON.Vector3(0.18, Math.PI, 0);
    nose.material = noseMat;
    nose.parent = catRoot;

    // 6. ω形の口（4本の多面体バーをV字×2に組んで表面に沿って配置）
    const mouthSegments = [
        { x: -0.11, y: -0.45, z: -1.22, rz: -0.58, rx: 0.28 },
        { x: -0.31, y: -0.45, z: -1.18, rz: 0.58, rx: 0.28 },
        { x: 0.11, y: -0.45, z: -1.22, rz: 0.58, rx: 0.28 },
        { x: 0.31, y: -0.45, z: -1.18, rz: -0.58, rx: 0.28 }
    ];
    mouthSegments.forEach((seg, idx) => {
        const bar = makeLowPoly(
            BABYLON.MeshBuilder.CreateCylinder("mouth" + idx, {
                height: 0.30,
                diameterTop: 0.085,
                diameterBottom: 0.085,
                tessellation: 5
            }, scene)
        );
        bar.position = new BABYLON.Vector3(seg.x, seg.y, seg.z);
        bar.rotation = new BABYLON.Vector3(seg.rx, 0, seg.rz);
        bar.material = darkBrownMat;
        bar.parent = catRoot;
    });

    // 7. 左右のひげ（各3本、顔の輪郭から外へ広がるローポリ角柱）
    [-1, 1].forEach((side, sIdx) => {
        const whiskerConfigs = [
            { y: -0.16, rz: side * 1.38, ry: side * -0.25 },
            { y: -0.34, rz: side * 1.56, ry: side * -0.22 },
            { y: -0.52, rz: side * 1.74, ry: side * -0.18 }
        ];
        whiskerConfigs.forEach((wCfg, wIdx) => {
            const whisker = makeLowPoly(
                BABYLON.MeshBuilder.CreateCylinder(`whisker_${sIdx}_${wIdx}`, {
                    height: 0.92,
                    diameterTop: 0.045,
                    diameterBottom: 0.08,
                    tessellation: 5
                }, scene)
            );
            whisker.position = new BABYLON.Vector3(side * 1.55, wCfg.y, -0.52);
            whisker.rotation = new BABYLON.Vector3(0.08, wCfg.ry, wCfg.rz);
            whisker.material = darkBrownMat;
            whisker.parent = catRoot;
        });
    });

    return scene;
};
