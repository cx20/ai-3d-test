const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.91, 0.85, 1.0);

    // 正方形の初期画面で猫と段ボール・赤い毛糸玉が大きくバランスよく収まる構図
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.28,
        Math.PI / 2 - 0.3,
        4.85,
        new BABYLON.Vector3(0.22, 1.24, -0.22),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.minZ = 0.1;
    camera.wheelDeltaPercentage = 0.02;
    camera.lowerRadiusLimit = 2.6;
    camera.upperRadiusLimit = 9.0;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2 - 0.04;

    // 照明（暖かい室内光＋太陽光＋黒毛の輪郭を浮かせるリムライト）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.2, 1.0, -0.35), scene);
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.97, 0.92);
    hemiLight.groundColor = new BABYLON.Color3(0.56, 0.48, 0.4);
    hemiLight.intensity = 0.85;

    const sunLight = new BABYLON.DirectionalLight(
        "sunLight",
        new BABYLON.Vector3(0.52, -1.0, 0.42).normalize(),
        scene
    );
    sunLight.position = new BABYLON.Vector3(-4.2, 7.8, -3.6);
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.95, 0.86);
    sunLight.intensity = 1.45;

    const rimLight = new BABYLON.DirectionalLight(
        "rimLight",
        new BABYLON.Vector3(-0.55, -0.25, -0.8).normalize(),
        scene
    );
    rimLight.diffuse = new BABYLON.Color3(0.84, 0.9, 1.0);
    rimLight.intensity = 0.48;

    const shadowGenerator = new BABYLON.ShadowGenerator(2048, sunLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.02;
    shadowGenerator.darkness = 0.22;

    const addShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh, false);
        mesh.receiveShadows = true;
        return mesh;
    };

    // マテリアル生成ヘルパー（テクスチャ不使用・PBRで質感を表現）
    const makePBR = (name, r, g, b, roughness, sheenIntensity = 0, sheenColor = null) => {
        const mat = new BABYLON.PBRMaterial(name, scene);
        mat.albedoColor = new BABYLON.Color3(r, g, b);
        mat.metallic = 0.0;
        mat.roughness = roughness;
        if (sheenIntensity > 0) {
            mat.sheen.isEnabled = true;
            mat.sheen.intensity = sheenIntensity;
            mat.sheen.color = sheenColor || new BABYLON.Color3(0.8, 0.8, 0.8);
            mat.sheen.roughness = 0.65;
        }
        return mat;
    };

    const blackFurMat = makePBR("blackFurMat", 0.075, 0.078, 0.092, 0.78, 0.5, new BABYLON.Color3(0.36, 0.39, 0.48));
    const whiteFurMat = makePBR("whiteFurMat", 0.96, 0.95, 0.92, 0.82, 0.35, new BABYLON.Color3(1.0, 0.99, 0.97));
    const pinkMat = makePBR("pinkMat", 0.93, 0.59, 0.63, 0.52);
    const noseMat = makePBR("noseMat", 0.88, 0.48, 0.54, 0.35);
    const pawPadMat = makePBR("pawPadMat", 0.86, 0.5, 0.55, 0.55);
    const mouthLineMat = makePBR("mouthLineMat", 0.25, 0.16, 0.18, 0.6);
    const whiskerMat = makePBR("whiskerMat", 0.98, 0.98, 0.98, 0.35);

    const eyeIrisMat = makePBR("eyeIrisMat", 0.88, 0.66, 0.14, 0.14);
    eyeIrisMat.emissiveColor = new BABYLON.Color3(0.14, 0.09, 0.01);
    const eyeRimMat = makePBR("eyeRimMat", 0.04, 0.04, 0.05, 0.25);
    const eyePupilMat = makePBR("eyePupilMat", 0.01, 0.01, 0.015, 0.05);

    const eyeHighlightMat = new BABYLON.StandardMaterial("eyeHighlightMat", scene);
    eyeHighlightMat.disableLighting = true;
    eyeHighlightMat.emissiveColor = new BABYLON.Color3(1, 1, 1);

    const cardboardOuterMat = makePBR("cardboardOuterMat", 0.74, 0.56, 0.37, 0.88);
    const cardboardInnerMat = makePBR("cardboardInnerMat", 0.56, 0.41, 0.27, 0.93);
    const cardboardEdgeMat = makePBR("cardboardEdgeMat", 0.5, 0.36, 0.23, 0.94);
    const tapeMat = makePBR("tapeMat", 0.81, 0.68, 0.49, 0.62);
    const labelMat = makePBR("labelMat", 0.95, 0.93, 0.88, 0.85);
    const inkMat = makePBR("inkMat", 0.18, 0.16, 0.15, 0.8);

    const yarnMats = [
        makePBR("yarnMat0", 0.76, 0.1, 0.12, 0.85, 0.45, new BABYLON.Color3(1.0, 0.45, 0.45)),
        makePBR("yarnMat1", 0.67, 0.07, 0.09, 0.88, 0.4, new BABYLON.Color3(0.95, 0.35, 0.35)),
        makePBR("yarnMat2", 0.83, 0.15, 0.16, 0.82, 0.45, new BABYLON.Color3(1.0, 0.55, 0.52)),
    ];

    // 床と立体フローリング板
    const floorBase = BABYLON.MeshBuilder.CreateGround("floorBase", { width: 22, height: 22 }, scene);
    floorBase.material = makePBR("floorBaseMat", 0.85, 0.76, 0.64, 0.82);
    floorBase.receiveShadows = true;

    const plankMats = [
        makePBR("plankMat0", 0.86, 0.75, 0.61, 0.74),
        makePBR("plankMat1", 0.82, 0.71, 0.57, 0.78),
        makePBR("plankMat2", 0.88, 0.78, 0.65, 0.72),
    ];
    for (let i = -7; i <= 7; i++) {
        const plank = BABYLON.MeshBuilder.CreateBox(
            `plank_${i}`,
            { width: 16, height: 0.012, depth: 0.96 },
            scene
        );
        plank.position.set(0, -0.004, i * 0.98);
        plank.material = plankMats[(i + 14) % plankMats.length];
        plank.receiveShadows = true;
    }

    // 接地影（アンビエントオクルージョン用ソフトコンタクトシャドウ）
    const makeContactShadow = (name, rx, rz, x, z, alpha, yOffset = 0.003) => {
        const disc = BABYLON.MeshBuilder.CreateDisc(name, { radius: 1, tessellation: 40 }, scene);
        disc.rotation.x = Math.PI / 2;
        disc.scaling.set(rx, rz, 1);
        disc.position.set(x, yOffset, z);
        const mat = new BABYLON.StandardMaterial(`${name}Mat`, scene);
        mat.disableLighting = true;
        mat.emissiveColor = new BABYLON.Color3(0.16, 0.11, 0.07);
        mat.alpha = alpha;
        disc.material = mat;
        return disc;
    };

    makeContactShadow("boxShadowOuter", 1.55, 1.38, 0.04, 0.04, 0.14, 0.003);
    makeContactShadow("boxShadowInner", 1.24, 1.08, 0.02, 0.02, 0.24, 0.004);
    makeContactShadow("yarnShadowOuter", 0.52, 0.52, 1.48, -1.16, 0.16, 0.003);
    makeContactShadow("yarnShadowInner", 0.3, 0.3, 1.46, -1.16, 0.32, 0.004);

    // =========================================================================
    // 段ボール箱
    // =========================================================================
    const boxRoot = new BABYLON.TransformNode("boxRoot", scene);
    const boxW = 2.3;
    const boxD = 2.0;
    const boxH = 1.38;
    const wallT = 0.075;

    const createBoxPart = (name, w, h, d, x, y, z, mat, parent = boxRoot) => {
        const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
        m.position.set(x, y, z);
        m.material = mat;
        m.parent = parent;
        return addShadow(m);
    };

    // 底面と4面の壁（外装＋内装の2層で陰影を自然に）
    createBoxPart("boxBottom", boxW, wallT, boxD, 0, wallT / 2, 0, cardboardInnerMat);
    createBoxPart("boxFront", boxW, boxH, wallT, 0, boxH / 2, -boxD / 2 + wallT / 2, cardboardOuterMat);
    createBoxPart("boxBack", boxW, boxH, wallT, 0, boxH / 2, boxD / 2 - wallT / 2, cardboardOuterMat);
    createBoxPart("boxLeft", wallT, boxH, boxD - wallT * 2, -boxW / 2 + wallT / 2, boxH / 2, 0, cardboardOuterMat);
    createBoxPart("boxRight", wallT, boxH, boxD - wallT * 2, boxW / 2 - wallT / 2, boxH / 2, 0, cardboardOuterMat);

    // 箱の内壁ライナー（中が暗く落ち着いた段ボール色に見えるように）
    createBoxPart("innerBack", boxW - wallT * 2.1, boxH - 0.04, 0.012, 0, boxH / 2, boxD / 2 - wallT - 0.006, cardboardInnerMat);
    createBoxPart("innerLeft", 0.012, boxH - 0.04, boxD - wallT * 2.1, -boxW / 2 + wallT + 0.006, boxH / 2, 0, cardboardInnerMat);
    createBoxPart("innerRight", 0.012, boxH - 0.04, boxD - wallT * 2.1, boxW / 2 - wallT - 0.006, boxH / 2, 0, cardboardInnerMat);
    createBoxPart("innerFront", boxW - wallT * 2.1, boxH - 0.04, 0.012, 0, boxH / 2, -boxD / 2 + wallT + 0.006, cardboardInnerMat);

    // 上端の段ボール断面リム
    createBoxPart("rimFront", boxW, 0.016, wallT * 0.9, 0, boxH + 0.006, -boxD / 2 + wallT / 2, cardboardEdgeMat);
    createBoxPart("rimBack", boxW, 0.016, wallT * 0.9, 0, boxH + 0.006, boxD / 2 - wallT / 2, cardboardEdgeMat);
    createBoxPart("rimLeft", wallT * 0.9, 0.016, boxD, -boxW / 2 + wallT / 2, boxH + 0.006, 0, cardboardEdgeMat);
    createBoxPart("rimRight", wallT * 0.9, 0.016, boxD, boxW / 2 - wallT / 2, boxH + 0.006, 0, cardboardEdgeMat);

    // 4枚のフタ（フラップ）
    const makeFlap = (name, w, len, thick, px, py, pz, rotX, rotZ) => {
        const pivot = new BABYLON.TransformNode(`${name}Pivot`, scene);
        pivot.parent = boxRoot;
        pivot.position.set(px, py, pz);
        pivot.rotation.set(rotX, 0, rotZ);

        const flap = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: len, depth: thick }, scene);
        flap.position.y = len / 2;
        flap.material = cardboardOuterMat;
        flap.parent = pivot;
        addShadow(flap);

        const edge = BABYLON.MeshBuilder.CreateBox(`${name}Edge`, { width: w * 0.99, height: 0.018, depth: thick * 0.9 }, scene);
        edge.position.y = len + 0.006;
        edge.material = cardboardEdgeMat;
        edge.parent = pivot;
        return pivot;
    };

    // 前フラップは外側に大きく開いて垂れ下がり、猫の前足が縁に掛けやすいように
    makeFlap("flapFront", boxW - 0.04, 0.86, 0.055, 0, boxH, -boxD / 2 + 0.02, -2.55, 0);
    // 後ろフラップは少し後ろへ傾けて猫のシルエットを引き立てる
    makeFlap("flapBack", boxW - 0.04, 0.88, 0.055, 0, boxH, boxD / 2 - 0.02, 0.52, 0);
    // 左右フラップは非対称に外へ開く
    makeFlap("flapLeft", 0.055, 0.82, boxD - 0.08, -boxW / 2 + 0.02, boxH, 0, 0, 1.32);
    makeFlap("flapRight", 0.055, 0.82, boxD - 0.08, boxW / 2 - 0.02, boxH, 0, 0, -1.2);

    // クラフトテープと配送ラベル風の立体ディテール
    createBoxPart("tapeBottomFront", boxW + 0.01, 0.14, 0.01, 0, 0.16, -boxD / 2 - 0.004, tapeMat);
    createBoxPart("tapeCornerL", 0.1, boxH * 0.85, 0.01, -boxW / 2 + 0.04, boxH * 0.45, -boxD / 2 - 0.004, tapeMat);
    createBoxPart("labelBase", 0.56, 0.34, 0.008, -0.66, 0.54, -boxD / 2 - 0.005, labelMat);
    for (let b = 0; b < 9; b++) {
        const barW = b % 3 === 0 ? 0.024 : 0.012;
        createBoxPart(`bar_${b}`, barW, 0.11, 0.006, -0.84 + b * 0.036, 0.46, -boxD / 2 - 0.009, inkMat);
    }
    createBoxPart("labelLine1", 0.38, 0.018, 0.006, -0.67, 0.62, -boxD / 2 - 0.009, inkMat);
    createBoxPart("labelLine2", 0.28, 0.015, 0.006, -0.72, 0.57, -boxD / 2 - 0.009, inkMat);

    // =========================================================================
    // 白黒のハチワレ猫
    // =========================================================================
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    const bodyPivot = new BABYLON.TransformNode("bodyPivot", scene);
    bodyPivot.parent = catRoot;
    bodyPivot.position.set(0, 1.05, -0.35);

    const makeEllipsoid = (name, dx, dy, dz, x, y, z, mat, parent, rx = 0, ry = 0, rz = 0) => {
        const m = BABYLON.MeshBuilder.CreateSphere(
            name,
            { diameterX: dx, diameterY: dy, diameterZ: dz, segments: 24 },
            scene
        );
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.material = mat;
        m.parent = parent;
        return addShadow(m);
    };

    // 円錐は必ず MeshBuilder.CreateCylinder の diameterTop: 0 で生成
    const makeCone = (name, height, diameterBottom, x, y, z, mat, parent, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
        const m = BABYLON.MeshBuilder.CreateCylinder(
            name,
            { height, diameterTop: 0, diameterBottom, tessellation: 14 },
            scene
        );
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.scaling.set(sx, sy, sz);
        m.material = mat;
        m.parent = parent;
        return addShadow(m);
    };

    // 胴体（箱の中に丸く収まり、前傾して顔と前足を出している姿勢）
    makeEllipsoid("torsoBack", 1.32, 1.08, 1.35, 0, -0.05, 0.34, blackFurMat, bodyPivot, 0.25, 0, 0);
    makeEllipsoid("shoulders", 1.18, 0.92, 0.98, 0, 0.22, -0.14, blackFurMat, bodyPivot, 0.15, 0, 0);
    makeEllipsoid("neck", 0.72, 0.68, 0.68, 0, 0.56, -0.34, blackFurMat, bodyPivot);

    // 白い胸毛（ふっくらしたビブ）
    makeEllipsoid("chestWhiteMain", 0.82, 0.8, 0.66, 0, 0.28, -0.46, whiteFurMat, bodyPivot, -0.18, 0, 0);
    makeEllipsoid("chestWhiteUpper", 0.62, 0.5, 0.52, 0, 0.54, -0.5, whiteFurMat, bodyPivot);
    // 胸元の毛並みの房
    for (let i = -2; i <= 2; i++) {
        makeCone(
            `chestTuft_${i}`,
            0.22,
            0.16,
            i * 0.12,
            0.35 - Math.abs(i) * 0.03,
            -0.75 + Math.abs(i) * 0.03,
            whiteFurMat,
            bodyPivot,
            Math.PI - 0.32,
            0,
            i * 0.14,
            1,
            1,
            0.55
        );
    }

    // 箱の後ろ側から少し覗く黒猫のしっぽ
    const tailPivot = new BABYLON.TransformNode("tailPivot", scene);
    tailPivot.parent = bodyPivot;
    tailPivot.position.set(-0.52, 0.18, 0.88);
    const tailCurve = BABYLON.Curve3.CreateCatmullRomSpline(
        [
            new BABYLON.Vector3(0, 0, 0),
            new BABYLON.Vector3(-0.14, 0.36, 0.14),
            new BABYLON.Vector3(-0.22, 0.76, 0.05),
            new BABYLON.Vector3(-0.06, 1.06, -0.1),
            new BABYLON.Vector3(0.08, 1.14, -0.16),
        ],
        18
    );
    const tailMesh = BABYLON.MeshBuilder.CreateTube(
        "catTail",
        {
            path: tailCurve.getPoints(),
            radiusFunction: (i) => 0.105 * (1 - i / 120),
            tessellation: 14,
            cap: BABYLON.Mesh.CAP_ALL,
        },
        scene
    );
    tailMesh.material = blackFurMat;
    tailMesh.parent = tailPivot;
    addShadow(tailMesh);

    // =========================================================================
    // 頭部（ハチワレ模様・耳・目・鼻・口・ひげ・毛並み）
    // =========================================================================
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.parent = bodyPivot;
    headPivot.position.set(0, 0.84, -0.44);

    // 顔のベース（白毛）
    makeEllipsoid("headBaseWhite", 1.16, 1.02, 1.04, 0, 0, 0, whiteFurMat, headPivot);
    // ふっくらした白い頬
    makeEllipsoid("cheekL", 0.56, 0.44, 0.5, 0.32, -0.14, -0.22, whiteFurMat, headPivot, 0, -0.22, -0.12);
    makeEllipsoid("cheekR", 0.56, 0.44, 0.5, -0.32, -0.14, -0.22, whiteFurMat, headPivot, 0, 0.22, 0.12);
    // 白いあご・鼻筋
    makeEllipsoid("chinWhite", 0.34, 0.24, 0.32, 0, -0.31, -0.38, whiteFurMat, headPivot);
    makeEllipsoid("noseBridge", 0.22, 0.26, 0.24, 0, 0.04, -0.44, whiteFurMat, headPivot, -0.2, 0, 0);

    // ハチワレの黒い毛（額の中央が逆V字「八」に白く割れる構造）
    makeEllipsoid("crownBlackBack", 1.17, 1.01, 0.96, 0, 0.07, 0.12, blackFurMat, headPivot);
    makeEllipsoid("crownBlackTop", 1.02, 0.64, 0.86, 0, 0.26, 0.02, blackFurMat, headPivot);
    // 左右に斜めに分かれるハチワレ前髪パーツ
    makeEllipsoid("hachiwareL", 0.72, 0.66, 0.72, 0.28, 0.22, -0.14, blackFurMat, headPivot, 0.12, -0.24, -0.52);
    makeEllipsoid("hachiwareR", 0.72, 0.66, 0.72, -0.28, 0.22, -0.14, blackFurMat, headPivot, 0.12, 0.24, 0.52);
    // こめかみ〜頬の上部の黒毛
    makeEllipsoid("templeBlackL", 0.5, 0.58, 0.62, 0.4, 0.04, -0.02, blackFurMat, headPivot, 0, -0.18, -0.2);
    makeEllipsoid("templeBlackR", 0.5, 0.58, 0.62, -0.4, 0.04, -0.02, blackFurMat, headPivot, 0, 0.18, 0.2);

    // 頬のふわふわ毛並み（左右3段の小さな房）
    for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
            makeCone(
                `cheekFur_${side}_${k}`,
                0.2,
                0.15,
                side * (0.52 - k * 0.03),
                -0.06 - k * 0.1,
                -0.14 - k * 0.03,
                k === 0 ? blackFurMat : whiteFurMat,
                headPivot,
                0.12,
                side * 0.2,
                side * (-1.38 - k * 0.18),
                1,
                1,
                0.55
            );
        }
    }

    // マズル（ω型の口元）とピンクの鼻
    makeEllipsoid("muzzleL", 0.26, 0.21, 0.24, 0.125, -0.16, -0.48, whiteFurMat, headPivot, 0, -0.15, 0);
    makeEllipsoid("muzzleR", 0.26, 0.21, 0.24, -0.125, -0.16, -0.48, whiteFurMat, headPivot, 0, 0.15, 0);

    // 逆三角形の可愛いピンクの鼻（diameterTop: 0 の円錐を逆さにして丸みを付与）
    const noseMesh = makeCone("catNose", 0.11, 0.145, 0, -0.095, -0.565, noseMat, headPivot, Math.PI + 0.28, 0, 0, 1.05, 0.85, 0.55);
    makeEllipsoid("catNoseTop", 0.14, 0.07, 0.08, 0, -0.062, -0.562, noseMat, headPivot);
    void noseMesh;

    // 鼻下の人中と「ω」の口ライン
    const createMouthStroke = (name, pts) => {
        const curve = BABYLON.Curve3.CreateCatmullRomSpline(pts, 10);
        const tube = BABYLON.MeshBuilder.CreateTube(
            name,
            { path: curve.getPoints(), radius: 0.009, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL },
            scene
        );
        tube.material = mouthLineMat;
        tube.parent = headPivot;
        return tube;
    };
    createMouthStroke("philtrum", [
        new BABYLON.Vector3(0, -0.13, -0.57),
        new BABYLON.Vector3(0, -0.19, -0.585),
    ]);
    createMouthStroke("mouthL", [
        new BABYLON.Vector3(0, -0.19, -0.585),
        new BABYLON.Vector3(0.065, -0.235, -0.565),
        new BABYLON.Vector3(0.145, -0.215, -0.525),
    ]);
    createMouthStroke("mouthR", [
        new BABYLON.Vector3(0, -0.19, -0.585),
        new BABYLON.Vector3(-0.065, -0.235, -0.565),
        new BABYLON.Vector3(-0.145, -0.215, -0.525),
    ]);

    // 両目（琥珀色の虹彩・縦長瞳孔・キャッチライト・瞬き用まぶた）
    const eyelids = [];
    for (const side of [-1, 1]) {
        const eyePivot = new BABYLON.TransformNode(`eyePivot_${side}`, scene);
        eyePivot.parent = headPivot;
        eyePivot.position.set(side * 0.235, 0.035, -0.435);
        eyePivot.rotation.set(0.04, side * -0.24, side * 0.07);

        // 黒いアイライン枠
        const rim = BABYLON.MeshBuilder.CreateSphere(
            `eyeRim_${side}`,
            { diameterX: 0.255, diameterY: 0.245, diameterZ: 0.16, segments: 20 },
            scene
        );
        rim.material = eyeRimMat;
        rim.parent = eyePivot;

        // 虹彩
        const iris = BABYLON.MeshBuilder.CreateSphere(
            `eyeIris_${side}`,
            { diameterX: 0.225, diameterY: 0.218, diameterZ: 0.155, segments: 20 },
            scene
        );
        iris.position.z = -0.015;
        iris.material = eyeIrisMat;
        iris.parent = eyePivot;

        // 縦長の猫瞳孔
        const pupil = BABYLON.MeshBuilder.CreateSphere(
            `eyePupil_${side}`,
            { diameterX: 0.095, diameterY: 0.175, diameterZ: 0.08, segments: 16 },
            scene
        );
        pupil.position.z = -0.068;
        pupil.material = eyePupilMat;
        pupil.parent = eyePivot;

        // 大小2つのキャッチライト
        const hiMain = BABYLON.MeshBuilder.CreateSphere(`eyeHiMain_${side}`, { diameter: 0.046, segments: 12 }, scene);
        hiMain.position.set(-0.045, 0.045, -0.095);
        hiMain.material = eyeHighlightMat;
        hiMain.parent = eyePivot;

        const hiSub = BABYLON.MeshBuilder.CreateSphere(`eyeHiSub_${side}`, { diameter: 0.022, segments: 10 }, scene);
        hiSub.position.set(0.045, -0.042, -0.092);
        hiSub.material = eyeHighlightMat;
        hiSub.parent = eyePivot;

        // 瞬き用の上まぶた（半球を回転させて開閉）
        const lid = BABYLON.MeshBuilder.CreateSphere(
            `eyelid_${side}`,
            { diameterX: 0.272, diameterY: 0.268, diameterZ: 0.24, slice: 0.52, segments: 18 },
            scene
        );
        lid.position.z = -0.005;
        lid.rotation.x = 0.62;
        lid.material = blackFurMat;
        lid.parent = eyePivot;
        eyelids.push(lid);
    }

    // 両耳（外耳は黒・内耳はピンク・耳毛は白。円錐は CreateCylinder diameterTop: 0）
    const earPivots = [];
    for (const side of [-1, 1]) {
        const earPivot = new BABYLON.TransformNode(`earPivot_${side}`, scene);
        earPivot.parent = headPivot;
        earPivot.position.set(side * 0.36, 0.39, 0.02);
        earPivot.rotation.set(-0.16, side * -0.24, side * -0.34);

        // 外耳（丸みを帯びた三角形）
        makeCone(`earOuter_${side}`, 0.58, 0.44, 0, 0.26, 0, blackFurMat, earPivot, 0, 0, 0, 1.0, 1.0, 0.52);
        // 耳付け根の黒毛つながり
        makeEllipsoid(`earBase_${side}`, 0.38, 0.24, 0.26, 0, 0.02, 0.02, blackFurMat, earPivot);
        // 内耳のピンク
        makeCone(`earInner_${side}`, 0.42, 0.27, 0, 0.22, -0.068, pinkMat, earPivot, 0.06, 0, 0, 0.96, 1.0, 0.32);
        // 内耳の白い飾り毛
        for (let t = 0; t < 3; t++) {
            makeCone(
                `earTuft_${side}_${t}`,
                0.15,
                0.036,
                side * -0.07,
                0.09 + t * 0.045,
                -0.1,
                whiteFurMat,
                earPivot,
                -0.25,
                0,
                side * (-0.95 + t * 0.16)
            );
        }
        earPivots.push(earPivot);
    }

    // ひげ（左右4本ずつの頬ひげ＋2本ずつの眉ひげ）
    for (const side of [-1, 1]) {
        for (let w = 0; w < 4; w++) {
            const y0 = -0.12 - w * 0.026;
            const len = 0.56 + (w === 1 || w === 2 ? 0.12 : 0);
            const droop = -0.05 - w * 0.045;
            const pts = BABYLON.Curve3.CreateCatmullRomSpline(
                [
                    new BABYLON.Vector3(side * 0.17, y0, -0.5),
                    new BABYLON.Vector3(side * (0.17 + len * 0.45), y0 + 0.015 + droop * 0.3, -0.49),
                    new BABYLON.Vector3(side * (0.17 + len), y0 + droop, -0.37 - w * 0.015),
                ],
                12
            ).getPoints();
            const whisker = BABYLON.MeshBuilder.CreateTube(
                `whisker_${side}_${w}`,
                {
                    path: pts,
                    radiusFunction: (i) => 0.0075 * (1 - (i / 14) * 0.72),
                    tessellation: 6,
                },
                scene
            );
            whisker.material = whiskerMat;
            whisker.parent = headPivot;
        }
        // 眉の上のひげ
        for (let b = 0; b < 2; b++) {
            const pts = BABYLON.Curve3.CreateCatmullRomSpline(
                [
                    new BABYLON.Vector3(side * (0.19 + b * 0.05), 0.21, -0.41),
                    new BABYLON.Vector3(side * (0.31 + b * 0.06), 0.34 + b * 0.03, -0.43),
                    new BABYLON.Vector3(side * (0.43 + b * 0.06), 0.41 + b * 0.02, -0.38),
                ],
                8
            ).getPoints();
            const brow = BABYLON.MeshBuilder.CreateTube(
                `browWhisker_${side}_${b}`,
                {
                    path: pts,
                    radiusFunction: (i) => 0.0055 * (1 - (i / 10) * 0.7),
                    tessellation: 6,
                },
                scene
            );
            brow.material = whiskerMat;
            brow.parent = headPivot;
        }
    }

    // =========================================================================
    // 段ボールの縁に掛けた白い前足（左右2本）
    // =========================================================================
    const createFrontPaw = (name, x, z, isLeft) => {
        const pivot = new BABYLON.TransformNode(`${name}Pivot`, scene);
        pivot.parent = catRoot;
        pivot.position.set(x, boxH + 0.02, z);

        // 箱の中から伸びる腕（付け根は黒、手首から先は白い靴下模様）
        makeEllipsoid(`${name}UpperArm`, 0.3, 0.48, 0.32, 0, -0.18, 0.2, blackFurMat, pivot, 0.45, 0, 0);
        makeEllipsoid(`${name}Forearm`, 0.27, 0.3, 0.42, 0, 0.05, -0.02, whiteFurMat, pivot, 0.18, 0, 0);
        // 縁にちょこんと乗る丸い前足先
        makeEllipsoid(`${name}Paw`, 0.31, 0.2, 0.34, 0, 0.02, -0.22, whiteFurMat, pivot, -0.16, 0, 0);

        // 4本の指のふくらみ
        const toeOffsets = [-0.095, -0.032, 0.032, 0.095];
        toeOffsets.forEach((tx, idx) => {
            const tz = idx === 1 || idx === 2 ? -0.355 : -0.33;
            makeEllipsoid(`${name}Toe_${idx}`, 0.095, 0.11, 0.13, tx, -0.01, tz, whiteFurMat, pivot);
            // 足裏からほんのり見えるピンクの肉球
            makeEllipsoid(`${name}Pad_${idx}`, 0.055, 0.04, 0.065, tx, -0.062, tz + 0.015, pawPadMat, pivot);
        });
        makeEllipsoid(`${name}MainPad`, 0.14, 0.045, 0.12, 0, -0.065, -0.22, pawPadMat, pivot);

        if (isLeft) {
            pivot.rotation.y = -0.16;
        } else {
            pivot.rotation.y = 0.12;
        }
        return pivot;
    };

    const rightPawPivot = createFrontPaw("rightPaw", -0.38, -0.84, false);
    const leftPawPivot = createFrontPaw("leftPaw", 0.39, -0.86, true);
    void rightPawPivot;

    // =========================================================================
    // 赤い毛糸玉（3Dの巻き糸とほどけた糸先）
    // =========================================================================
    const yarnRoot = new BABYLON.TransformNode("yarnRoot", scene);
    yarnRoot.position.set(1.46, 0.35, -1.16);

    const yarnBallPivot = new BABYLON.TransformNode("yarnBallPivot", scene);
    yarnBallPivot.parent = yarnRoot;

    const yarnCore = BABYLON.MeshBuilder.CreateSphere("yarnCore", { diameter: 0.62, segments: 20 }, scene);
    yarnCore.material = yarnMats[1];
    yarnCore.parent = yarnBallPivot;
    addShadow(yarnCore);

    // 幾重にも巻かれた立体毛糸リング
    const strandCount = 30;
    for (let s = 0; s < strandCount; s++) {
        const torus = BABYLON.MeshBuilder.CreateTorus(
            `yarnStrand_${s}`,
            {
                diameter: 0.61 + (s % 5) * 0.018,
                thickness: 0.068 + (s % 3) * 0.008,
                tessellation: 32,
            },
            scene
        );
        torus.rotation.set(
            (s * 0.73) % Math.PI,
            (s * 1.17) % Math.PI,
            (s * 0.49) % Math.PI
        );
        torus.material = yarnMats[s % yarnMats.length];
        torus.parent = yarnBallPivot;
        addShadow(torus);
    }

    // 床にほどけて箱の前へ伸びる赤い毛糸の端
    const looseYarnPts = BABYLON.Curve3.CreateCatmullRomSpline(
        [
            new BABYLON.Vector3(1.22, 0.09, -1.12),
            new BABYLON.Vector3(1.02, 0.024, -1.28),
            new BABYLON.Vector3(0.76, 0.024, -1.48),
            new BABYLON.Vector3(0.46, 0.024, -1.36),
            new BABYLON.Vector3(0.22, 0.024, -1.52),
            new BABYLON.Vector3(0.02, 0.022, -1.46),
        ],
        36
    ).getPoints();
    const looseYarn = BABYLON.MeshBuilder.CreateTube(
        "looseYarn",
        { path: looseYarnPts, radius: 0.022, tessellation: 10, cap: BABYLON.Mesh.CAP_ALL },
        scene
    );
    looseYarn.material = yarnMats[0];
    addShadow(looseYarn);

    // =========================================================================
    // ポーズに合う自然なアニメーション
    // =========================================================================
    let elapsed = 0;
    let blinkTimer = 2.6;
    let blinkProgress = 0;
    let isBlinking = false;

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() * 0.001, 0.05);
        elapsed += dt;

        // 穏やかな呼吸
        const breath = Math.sin(elapsed * 2.1);
        bodyPivot.position.y = 1.05 + breath * 0.018;
        bodyPivot.scaling.y = 1.0 + breath * 0.012;

        // 赤い毛糸玉を気にしつつカメラ側も見る好奇心あふれる首の動き
        const lookWave = Math.sin(elapsed * 0.75);
        headPivot.rotation.y = -0.14 + lookWave * 0.16;
        headPivot.rotation.x = -0.09 + Math.sin(elapsed * 0.75 - 0.6) * 0.065;
        headPivot.rotation.z = Math.sin(elapsed * 0.55) * 0.075;

        // 自然な瞬き
        blinkTimer -= dt;
        if (blinkTimer <= 0 && !isBlinking) {
            isBlinking = true;
            blinkProgress = 0;
            blinkTimer = 3.2 + Math.sin(elapsed * 1.7) * 1.1;
        }
        let lidAngle = 0.62;
        if (isBlinking) {
            blinkProgress += dt * 7.5;
            if (blinkProgress >= Math.PI) {
                isBlinking = false;
                lidAngle = 0.62;
            } else {
                lidAngle = 0.62 - Math.sin(blinkProgress) * 1.38;
            }
        }
        eyelids[0].rotation.x = lidAngle;
        eyelids[1].rotation.x = lidAngle;

        // 耳のピクッとした動き
        const twitchL = Math.pow(Math.max(0, Math.sin(elapsed * 1.9)), 18) * 0.14;
        const twitchR = Math.pow(Math.max(0, Math.sin(elapsed * 1.35 + 2.1)), 20) * 0.12;
        earPivots[0].rotation.z = 0.34 + twitchR;
        earPivots[1].rotation.z = -0.34 - twitchL;

        // 毛糸玉側の左前足が箱の縁を軽くトントンする仕草
        const pawTap = Math.pow(Math.max(0, Math.sin(elapsed * 1.5 - 0.4)), 6);
        leftPawPivot.rotation.x = pawTap * 0.16;
        leftPawPivot.position.y = boxH + 0.02 + pawTap * 0.022;

        // 後ろから覗くしっぽのゆったりした揺れ
        tailPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.12;
        tailPivot.rotation.x = Math.cos(elapsed * 1.0) * 0.06;

        // 赤い毛糸玉のわずかな揺らぎ
        yarnBallPivot.rotation.z = Math.sin(elapsed * 1.15) * 0.045;
        yarnBallPivot.rotation.x = Math.cos(elapsed * 0.9) * 0.035;
    });

    return scene;
};
