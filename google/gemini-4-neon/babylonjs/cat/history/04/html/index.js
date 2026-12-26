function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.02, 0.035, 0.08, 1.0);
    scene.ambientColor = new BABYLON.Color3(0.06, 0.08, 0.14);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.022;
    scene.fogColor = new BABYLON.Color3(0.03, 0.05, 0.11);

    // 正方形画面で猫が大きく映える構図（やや斜め前・わずかに見上げ）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 + 0.30,
        Math.PI / 2 - 0.07,
        3.05,
        new BABYLON.Vector3(0.05, 0.62, 0.0),
        scene
    );
    camera.fov = 0.68;
    camera.minZ = 0.1;
    camera.lowerRadiusLimit = 1.6;
    camera.upperRadiusLimit = 8.0;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2 + 0.22;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    // グロー（満月・金色の目・遠くの窓明かり）
    const glow = new BABYLON.GlowLayer("glow", scene);
    glow.intensity = 0.45;

    // ---------------------------------------------------------
    // 照明とシャドウ
    // ---------------------------------------------------------
    // 夜空の環境光
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.52;
    hemiLight.diffuse = new BABYLON.Color3(0.28, 0.38, 0.62);
    hemiLight.groundColor = new BABYLON.Color3(0.05, 0.06, 0.10);

    // 満月からの主光源（影を落とす）
    const moonLight = new BABYLON.DirectionalLight("moonLight", new BABYLON.Vector3(0.26, -0.62, -0.74), scene);
    moonLight.position = new BABYLON.Vector3(-3.0, 7.2, 8.5);
    moonLight.intensity = 1.75;
    moonLight.diffuse = new BABYLON.Color3(0.76, 0.86, 1.0);
    moonLight.specular = new BABYLON.Color3(0.85, 0.92, 1.0);

    // 輪郭を際立たせるバックリムライト
    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(-0.22, -0.35, -0.91), scene);
    rimLight.intensity = 1.05;
    rimLight.diffuse = new BABYLON.Color3(0.62, 0.78, 1.0);
    rimLight.specular = new BABYLON.Color3(0.9, 0.95, 1.0);

    // 顔と毛並みの立体感を引き出す弱い前方フィルライト
    const fillLight = new BABYLON.DirectionalLight("fillLight", new BABYLON.Vector3(-0.35, -0.25, 0.90), scene);
    fillLight.intensity = 0.32;
    fillLight.diffuse = new BABYLON.Color3(0.32, 0.42, 0.65);
    fillLight.specular = new BABYLON.Color3(0.18, 0.22, 0.30);

    // ソフトシャドウ（塀上面への接地影・シルエット影）
    const shadowGenerator = new BABYLON.ShadowGenerator(2048, moonLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0004;
    shadowGenerator.normalBias = 0.015;
    shadowGenerator.darkness = 0.28;

    // ---------------------------------------------------------
    // マテリアル（テクスチャ不使用・すべてコード生成）
    // ---------------------------------------------------------
    // 黒猫の毛並み（月光が輪郭に当たるフレネル効果付き）
    const catFurMat = new BABYLON.StandardMaterial("catFurMat", scene);
    catFurMat.diffuseColor = new BABYLON.Color3(0.042, 0.046, 0.060);
    catFurMat.specularColor = new BABYLON.Color3(0.32, 0.40, 0.58);
    catFurMat.specularPower = 38;
    catFurMat.emissiveColor = new BABYLON.Color3(0.55, 0.70, 0.98);
    catFurMat.emissiveFresnelParameters = new BABYLON.FresnelParameters();
    catFurMat.emissiveFresnelParameters.bias = 0.54;
    catFurMat.emissiveFresnelParameters.power = 3.4;
    catFurMat.emissiveFresnelParameters.leftColor = new BABYLON.Color3(1.0, 1.0, 1.0);
    catFurMat.emissiveFresnelParameters.rightColor = new BABYLON.Color3(0.0, 0.0, 0.0);

    // 黒猫の少し濃い部位（足先・耳の外縁など）
    const catDarkMat = catFurMat.clone("catDarkMat");
    catDarkMat.diffuseColor = new BABYLON.Color3(0.03, 0.033, 0.045);
    catDarkMat.emissiveFresnelParameters.bias = 0.58;

    // 耳の内側
    const innerEarMat = new BABYLON.StandardMaterial("innerEarMat", scene);
    innerEarMat.diffuseColor = new BABYLON.Color3(0.14, 0.09, 0.11);
    innerEarMat.specularColor = new BABYLON.Color3(0.06, 0.05, 0.06);

    // 鼻（ほのかな濡れ光沢）
    const noseMat = new BABYLON.StandardMaterial("noseMat", scene);
    noseMat.diffuseColor = new BABYLON.Color3(0.16, 0.12, 0.14);
    noseMat.specularColor = new BABYLON.Color3(0.65, 0.65, 0.75);
    noseMat.specularPower = 96;

    // 金色の目（虹彩）
    const eyeGoldMat = new BABYLON.StandardMaterial("eyeGoldMat", scene);
    eyeGoldMat.diffuseColor = new BABYLON.Color3(0.98, 0.74, 0.12);
    eyeGoldMat.emissiveColor = new BABYLON.Color3(0.72, 0.48, 0.05);
    eyeGoldMat.specularColor = new BABYLON.Color3(1.0, 0.95, 0.75);
    eyeGoldMat.specularPower = 128;

    // 目の外縁リング
    const eyeRimMat = new BABYLON.StandardMaterial("eyeRimMat", scene);
    eyeRimMat.diffuseColor = new BABYLON.Color3(0.28, 0.15, 0.02);
    eyeRimMat.emissiveColor = new BABYLON.Color3(0.14, 0.07, 0.01);

    // 瞳孔
    const pupilMat = new BABYLON.StandardMaterial("pupilMat", scene);
    pupilMat.diffuseColor = new BABYLON.Color3(0.01, 0.01, 0.015);
    pupilMat.specularColor = new BABYLON.Color3(0.3, 0.35, 0.45);
    pupilMat.specularPower = 128;

    // キャッチライト
    const catchLightMat = new BABYLON.StandardMaterial("catchLightMat", scene);
    catchLightMat.emissiveColor = new BABYLON.Color3(1.0, 1.0, 0.98);
    catchLightMat.disableLighting = true;

    // ひげ（月光を受けて白く光る）
    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.85, 0.90, 1.0);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.35, 0.42, 0.56);
    whiskerMat.alpha = 0.85;

    // 接地影（足元のコンタクトシャドウ）
    const contactShadowMat = new BABYLON.StandardMaterial("contactShadowMat", scene);
    contactShadowMat.diffuseColor = new BABYLON.Color3(0.0, 0.0, 0.0);
    contactShadowMat.specularColor = new BABYLON.Color3(0.0, 0.0, 0.0);
    contactShadowMat.disableLighting = true;
    contactShadowMat.alpha = 0.55;

    // 塀・屋根・月のマテリアル
    const wallPlasterMat = new BABYLON.StandardMaterial("wallPlasterMat", scene);
    wallPlasterMat.diffuseColor = new BABYLON.Color3(0.20, 0.22, 0.28);
    wallPlasterMat.specularColor = new BABYLON.Color3(0.06, 0.08, 0.12);

    const wallCapMat = new BABYLON.StandardMaterial("wallCapMat", scene);
    wallCapMat.diffuseColor = new BABYLON.Color3(0.26, 0.29, 0.37);
    wallCapMat.specularColor = new BABYLON.Color3(0.18, 0.22, 0.30);
    wallCapMat.specularPower = 32;

    const wallStoneMat = new BABYLON.StandardMaterial("wallStoneMat", scene);
    wallStoneMat.diffuseColor = new BABYLON.Color3(0.15, 0.17, 0.23);
    wallStoneMat.specularColor = new BABYLON.Color3(0.08, 0.10, 0.14);

    const roofTileMat = new BABYLON.StandardMaterial("roofTileMat", scene);
    roofTileMat.diffuseColor = new BABYLON.Color3(0.11, 0.14, 0.22);
    roofTileMat.specularColor = new BABYLON.Color3(0.30, 0.38, 0.56);
    roofTileMat.specularPower = 48;

    const roofRidgeMat = new BABYLON.StandardMaterial("roofRidgeMat", scene);
    roofRidgeMat.diffuseColor = new BABYLON.Color3(0.16, 0.20, 0.30);
    roofRidgeMat.specularColor = new BABYLON.Color3(0.35, 0.42, 0.60);

    const houseWallMat = new BABYLON.StandardMaterial("houseWallMat", scene);
    houseWallMat.diffuseColor = new BABYLON.Color3(0.09, 0.11, 0.17);
    houseWallMat.specularColor = new BABYLON.Color3(0.04, 0.05, 0.08);

    const warmWindowMat = new BABYLON.StandardMaterial("warmWindowMat", scene);
    warmWindowMat.emissiveColor = new BABYLON.Color3(1.0, 0.68, 0.28);
    warmWindowMat.disableLighting = true;

    const moonMat = new BABYLON.StandardMaterial("moonMat", scene);
    moonMat.emissiveColor = new BABYLON.Color3(0.98, 0.96, 0.86);
    moonMat.disableLighting = true;

    const moonCraterMat = new BABYLON.StandardMaterial("moonCraterMat", scene);
    moonCraterMat.emissiveColor = new BABYLON.Color3(0.80, 0.78, 0.70);
    moonCraterMat.disableLighting = true;
    moonCraterMat.alpha = 0.55;

    const moonHaloInnerMat = new BABYLON.StandardMaterial("moonHaloInnerMat", scene);
    moonHaloInnerMat.emissiveColor = new BABYLON.Color3(0.75, 0.84, 1.0);
    moonHaloInnerMat.disableLighting = true;
    moonHaloInnerMat.alpha = 0.13;

    const moonHaloOuterMat = new BABYLON.StandardMaterial("moonHaloOuterMat", scene);
    moonHaloOuterMat.emissiveColor = new BABYLON.Color3(0.42, 0.58, 0.92);
    moonHaloOuterMat.disableLighting = true;
    moonHaloOuterMat.alpha = 0.06;

    const starMat = new BABYLON.StandardMaterial("starMat", scene);
    starMat.emissiveColor = new BABYLON.Color3(0.88, 0.93, 1.0);
    starMat.disableLighting = true;

    // ---------------------------------------------------------
    // ヘルパー関数
    // ---------------------------------------------------------
    const registerCatMesh = (mesh) => {
        mesh.receiveShadows = false;
        shadowGenerator.addShadowCaster(mesh, true);
        return mesh;
    };

    const addSpherePart = (name, parent, pos, scale, rot, mat, segments = 16) => {
        const m = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 1, segments }, scene);
        m.parent = parent;
        m.position.set(pos[0], pos[1], pos[2]);
        m.scaling.set(scale[0], scale[1], scale[2]);
        if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
        m.material = mat;
        return registerCatMesh(m);
    };

    // 円錐は CreateCylinder の diameterTop: 0 で生成（毛束・耳など）
    const addFurTuft = (name, parent, pos, baseDiam, height, rot, mat = catFurMat) => {
        const m = BABYLON.MeshBuilder.CreateCylinder(
            name,
            { diameterTop: 0, diameterBottom: baseDiam, height, tessellation: 7 },
            scene
        );
        m.parent = parent;
        m.position.set(pos[0], pos[1], pos[2]);
        m.rotation.set(rot[0], rot[1], rot[2]);
        m.material = mat;
        return registerCatMesh(m);
    };

    // ---------------------------------------------------------
    // 満月・夜空・星
    // ---------------------------------------------------------
    const moonGroup = new BABYLON.TransformNode("moonGroup", scene);
    moonGroup.position.set(-1.35, 3.05, 16.5);

    const moon = BABYLON.MeshBuilder.CreateSphere("moon", { diameter: 3.1, segments: 32 }, scene);
    moon.parent = moonGroup;
    moon.material = moonMat;

    // テクスチャなしで月の海（模様）を立体的に表現
    const craters = [
        [-0.45, 0.35, -1.46, 0.95, 0.72, 0.14],
        [0.35, 0.45, -1.46, 0.78, 0.62, 0.14],
        [-0.10, -0.15, -1.48, 0.85, 0.55, 0.14],
        [0.52, -0.35, -1.43, 0.62, 0.50, 0.14],
        [-0.65, -0.45, -1.36, 0.52, 0.46, 0.14],
    ];
    craters.forEach((c, i) => {
        const patch = BABYLON.MeshBuilder.CreateSphere("moonSea_" + i, { diameter: 1, segments: 12 }, scene);
        patch.parent = moonGroup;
        patch.position.set(c[0], c[1], c[2]);
        patch.scaling.set(c[3], c[4], c[5]);
        patch.material = moonCraterMat;
    });

    const haloInner = BABYLON.MeshBuilder.CreateSphere("moonHaloInner", { diameter: 4.1, segments: 24 }, scene);
    haloInner.parent = moonGroup;
    haloInner.material = moonHaloInnerMat;

    const haloOuter = BABYLON.MeshBuilder.CreateSphere("moonHaloOuter", { diameter: 5.8, segments: 24 }, scene);
    haloOuter.parent = moonGroup;
    haloOuter.material = moonHaloOuterMat;

    // 星空（再現性のある疑似乱数配置）
    let seed = 4219;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 65; i++) {
        const sx = (rand() - 0.5) * 36;
        const sy = 1.2 + rand() * 14;
        const sz = 14 + rand() * 14;
        if (Math.hypot(sx - moonGroup.position.x, sy - moonGroup.position.y) < 3.4) continue;
        const star = BABYLON.MeshBuilder.CreateSphere("star_" + i, { diameter: 0.04 + rand() * 0.05, segments: 6 }, scene);
        star.position.set(sx, sy, sz);
        star.material = starMat;
    }

    // ---------------------------------------------------------
    // 塀（猫が歩く上面 Y = 0、歩行に合わせて目地・笠木が滑らかに流れる）
    // ---------------------------------------------------------
    const wallRoot = new BABYLON.TransformNode("wallRoot", scene);

    // 塀の本体（漆喰壁）
    const wallBody = BABYLON.MeshBuilder.CreateBox("wallBody", { width: 22, height: 2.6, depth: 0.46 }, scene);
    wallBody.parent = wallRoot;
    wallBody.position.set(0, -1.36, 0);
    wallBody.material = wallPlasterMat;
    wallBody.receiveShadows = true;

    // 塀の上面（笠木ベース：Y = 0 が天面）
    const wallCapBase = BABYLON.MeshBuilder.CreateBox("wallCapBase", { width: 22, height: 0.09, depth: 0.58 }, scene);
    wallCapBase.parent = wallRoot;
    wallCapBase.position.set(0, -0.045, 0);
    wallCapBase.material = wallCapMat;
    wallCapBase.receiveShadows = true;

    // 笠木の縁取りモールディング
    const wallTrim = BABYLON.MeshBuilder.CreateBox("wallTrim", { width: 22, height: 0.05, depth: 0.52 }, scene);
    wallTrim.parent = wallRoot;
    wallTrim.position.set(0, -0.115, 0);
    wallTrim.material = wallStoneMat;
    wallTrim.receiveShadows = true;

    // 歩行速度に合わせてループスクロールする笠木ブロックと石積みディテール
    const wallScrollSegments = [];
    const segSpan = 1.0;
    const segCount = 16;
    const halfWallLength = (segSpan * segCount) / 2;

    for (let i = 0; i < segCount; i++) {
        const seg = new BABYLON.TransformNode("wallSeg_" + i, scene);
        seg.parent = wallRoot;
        seg.position.x = -halfWallLength + (i + 0.5) * segSpan;

        // 笠木石の目地溝（上面のわずかな段差）
        const capGroove = BABYLON.MeshBuilder.CreateBox("capGroove_" + i, { width: 0.025, height: 0.094, depth: 0.586 }, scene);
        capGroove.parent = seg;
        capGroove.position.set(-segSpan * 0.5, -0.046, 0);
        capGroove.material = wallStoneMat;
        capGroove.receiveShadows = true;

        // 壁面の石ブロック（2段の互い違い）
        for (let row = 0; row < 3; row++) {
            const bx = (row % 2 === 0) ? -0.22 : 0.24;
            const by = -0.28 - row * 0.24;
            const bw = 0.44 + ((i + row) % 3) * 0.05;
            const stone = BABYLON.MeshBuilder.CreateBox("stone_" + i + "_" + row, { width: bw, height: 0.19, depth: 0.49 }, scene);
            stone.parent = seg;
            stone.position.set(bx, by, 0);
            stone.material = wallStoneMat;
            stone.receiveShadows = true;
        }
        wallScrollSegments.push(seg);
    }

    // ---------------------------------------------------------
    // 背景の屋根（奥行きのある瓦屋根群）
    // ---------------------------------------------------------
    const createHouseWithRoof = (name, pos, width, depth, wallH, roofH, rotY, hasWarmWindow) => {
        const house = new BABYLON.TransformNode(name, scene);
        house.position.set(pos[0], pos[1], pos[2]);
        house.rotation.y = rotY;

        // 建物本体
        const body = BABYLON.MeshBuilder.CreateBox(name + "_body", { width, height: wallH, depth }, scene);
        body.parent = house;
        body.position.y = wallH * 0.5;
        body.material = houseWallMat;

        // 切妻屋根（左右の傾斜スラブ）
        const overhangX = 0.45;
        const overhangZ = 0.35;
        const halfDepth = depth * 0.5 + overhangZ;
        const slopeLen = Math.hypot(halfDepth, roofH);
        const slopeAngle = Math.atan2(roofH, halfDepth);

        [-1, 1].forEach((side, idx) => {
            const slope = BABYLON.MeshBuilder.CreateBox(
                name + "_slope_" + idx,
                { width: width + overhangX * 2, height: 0.10, depth: slopeLen },
                scene
            );
            slope.parent = house;
            slope.position.set(0, wallH + roofH * 0.5, side * halfDepth * 0.5);
            slope.rotation.x = side * slopeAngle;
            slope.material = roofTileMat;

            // 瓦のうねり（等間隔のリブ）
            const tileCount = Math.floor((width + overhangX * 2) / 0.36);
            for (let t = 0; t <= tileCount; t++) {
                const tx = -(width + overhangX * 2) * 0.5 + t * ((width + overhangX * 2) / tileCount);
                const rib = BABYLON.MeshBuilder.CreateCylinder(
                    name + "_rib_" + idx + "_" + t,
                    { diameter: 0.08, height: slopeLen, tessellation: 6 },
                    scene
                );
                rib.parent = slope;
                rib.position.set(tx, 0.045, 0);
                rib.rotation.x = Math.PI / 2;
                rib.material = roofTileMat;
            }
        });

        // 棟瓦（屋根の頂上）
        const ridge = BABYLON.MeshBuilder.CreateBox(
            name + "_ridge",
            { width: width + overhangX * 2 + 0.12, height: 0.18, depth: 0.22 },
            scene
        );
        ridge.parent = house;
        ridge.position.set(0, wallH + roofH + 0.05, 0);
        ridge.material = roofRidgeMat;

        // 両端の鬼瓦風装飾
        [-1, 1].forEach((end, idx) => {
            const oni = BABYLON.MeshBuilder.CreateBox(
                name + "_oni_" + idx,
                { width: 0.12, height: 0.26, depth: 0.28 },
                scene
            );
            oni.parent = house;
            oni.position.set(end * (width * 0.5 + overhangX + 0.04), wallH + roofH + 0.11, 0);
            oni.material = roofRidgeMat;
        });

        // 妻側の三角壁（破風）
        [-1, 1].forEach((end, idx) => {
            const gable = BABYLON.MeshBuilder.CreateCylinder(
                name + "_gable_" + idx,
                { diameterTop: 0, diameterBottom: depth * 1.15, height: roofH, tessellation: 4 },
                scene
            );
            gable.parent = house;
            gable.position.set(end * (width * 0.5 - 0.04), wallH + roofH * 0.5, 0);
            gable.rotation.y = Math.PI / 4;
            gable.scaling.set(0.08, 1.0, 1.0);
            gable.material = houseWallMat;
        });

        // ほんのり暖かい室内灯の窓
        if (hasWarmWindow) {
            const win = BABYLON.MeshBuilder.CreateBox(name + "_win", { width: 0.55, height: 0.48, depth: 0.04 }, scene);
            win.parent = house;
            win.position.set(width * 0.18, wallH * 0.62, -depth * 0.5 - 0.01);
            win.material = warmWindowMat;
        }

        return house;
    };

    createHouseWithRoof("roofLeft", [-3.3, -2.5, 4.6], 4.2, 2.8, 2.4, 1.05, 0.14, true);
    createHouseWithRoof("roofCenter", [1.5, -2.6, 5.4], 4.8, 3.1, 2.3, 1.15, -0.09, false);
    createHouseWithRoof("roofFarLeft", [-6.2, -2.2, 9.2], 5.6, 3.4, 2.9, 1.35, 0.06, false);
    createHouseWithRoof("roofFarRight", [5.6, -2.4, 8.6], 5.2, 3.2, 2.7, 1.25, -0.16, true);

    // ---------------------------------------------------------
    // 黒猫の造形（+X 方向に向かって塀の上を歩く）
    // ---------------------------------------------------------
    const catRoot = new BABYLON.TransformNode("catRoot", scene);

    // 胴体（しなやかな猫の曲線）
    const bodyRoot = new BABYLON.TransformNode("bodyRoot", scene);
    bodyRoot.parent = catRoot;
    bodyRoot.position.set(0, 0.56, 0);

    // 背骨〜体幹を滑らかに繋ぐチューブ
    const spinePath = [
        new BABYLON.Vector3(-0.46, -0.02, 0),
        new BABYLON.Vector3(-0.24, 0.05, 0),
        new BABYLON.Vector3(0.02, 0.03, 0),
        new BABYLON.Vector3(0.28, 0.05, 0),
        new BABYLON.Vector3(0.45, 0.09, 0),
    ];
    const spineRadii = [0.135, 0.155, 0.140, 0.152, 0.132];
    const spineTube = BABYLON.MeshBuilder.CreateTube(
        "catSpine",
        {
            path: spinePath,
            radiusFunction: (i) => spineRadii[i] || 0.14,
            tessellation: 20,
            cap: BABYLON.Mesh.CAP_ALL,
        },
        scene
    );
    spineTube.parent = bodyRoot;
    spineTube.scaling.set(1.0, 1.04, 0.84);
    spineTube.material = catFurMat;
    registerCatMesh(spineTube);

    // 胸・肩甲骨・腹・腰の肉付き
    addSpherePart("chest", bodyRoot, [0.34, 0.03, 0], [0.42, 0.34, 0.28], [0, 0, 0.12], catFurMat, 18);
    addSpherePart("brisket", bodyRoot, [0.44, -0.03, 0], [0.28, 0.25, 0.22], [0, 0, -0.18], catFurMat, 16);
    addSpherePart("shoulderL", bodyRoot, [0.32, 0.11, -0.08], [0.24, 0.20, 0.14], [0.1, 0, 0.18], catFurMat, 14);
    addSpherePart("shoulderR", bodyRoot, [0.32, 0.11, 0.08], [0.24, 0.20, 0.14], [-0.1, 0, 0.18], catFurMat, 14);
    addSpherePart("waist", bodyRoot, [-0.04, -0.02, 0], [0.46, 0.28, 0.24], [0, 0, -0.05], catFurMat, 16);
    addSpherePart("pelvis", bodyRoot, [-0.36, 0.02, 0], [0.40, 0.33, 0.28], [0, 0, -0.14], catFurMat, 18);

    // 背中・胸元の毛並み（立体的な毛束）
    for (let i = 0; i < 6; i++) {
        const bx = -0.32 + i * 0.13;
        const by = 0.175 + Math.sin(i * 0.8) * 0.015;
        addFurTuft("backFur_" + i, bodyRoot, [bx, by, 0], 0.055, 0.11, [0, 0, 1.15]);
    }
    for (let i = 0; i < 5; i++) {
        const fz = (i - 2) * 0.042;
        addFurTuft("chestFur_" + i, bodyRoot, [0.54, -0.02 - Math.abs(fz) * 0.4, fz], 0.045, 0.10, [0, 0, -2.05]);
    }

    // ---------------------------------------------------------
    // 首・頭・耳・金色の目・鼻・ひげ
    // ---------------------------------------------------------
    const neckNode = new BABYLON.TransformNode("neckNode", scene);
    neckNode.parent = bodyRoot;
    neckNode.position.set(0.45, 0.11, 0);

    addSpherePart("neck", neckNode, [0.06, 0.09, 0], [0.22, 0.26, 0.20], [0, 0, -0.35], catFurMat, 16);

    const headNode = new BABYLON.TransformNode("headNode", scene);
    headNode.parent = neckNode;
    headNode.position.set(0.14, 0.21, 0);

    // 頭蓋・頬・マズル・下顎
    addSpherePart("cranium", headNode, [0.02, 0.04, 0], [0.31, 0.27, 0.29], [0, 0, -0.08], catFurMat, 20);
    addSpherePart("forehead", headNode, [0.08, 0.08, 0], [0.21, 0.18, 0.22], [0, 0, -0.18], catFurMat, 16);
    addSpherePart("cheekL", headNode, [0.04, -0.02, -0.105], [0.20, 0.16, 0.14], [0, 0.25, 0], catFurMat, 14);
    addSpherePart("cheekR", headNode, [0.04, -0.02, 0.105], [0.20, 0.16, 0.14], [0, -0.25, 0], catFurMat, 14);
    addSpherePart("muzzleBridge", headNode, [0.145, 0.015, 0], [0.14, 0.10, 0.11], [0, 0, -0.28], catFurMat, 14);
    addSpherePart("whiskerPadL", headNode, [0.165, -0.032, -0.036], [0.10, 0.075, 0.078], [0, 0.15, 0], catFurMat, 12);
    addSpherePart("whiskerPadR", headNode, [0.165, -0.032, 0.036], [0.10, 0.075, 0.078], [0, -0.15, 0], catFurMat, 12);
    addSpherePart("chin", headNode, [0.145, -0.068, 0], [0.095, 0.06, 0.085], [0, 0, -0.1], catFurMat, 12);

    // 頬のふさ毛（左右各3束）
    [-1, 1].forEach((side, sIdx) => {
        for (let i = 0; i < 3; i++) {
            addFurTuft(
                "cheekTuft_" + sIdx + "_" + i,
                headNode,
                [-0.01 - i * 0.025, -0.02 - i * 0.022, side * (0.145 + i * 0.008)],
                0.036,
                0.085,
                [side * 1.35, 0, 0.65 + i * 0.15]
            );
        }
    });

    // 鼻（小さな逆三角の立体）
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "catNose",
        { diameterTop: 0, diameterBottom: 0.044, height: 0.034, tessellation: 3 },
        scene
    );
    nose.parent = headNode;
    nose.position.set(0.212, -0.006, 0);
    nose.rotation.set(0, Math.PI / 2, Math.PI);
    nose.scaling.set(1.15, 0.85, 0.72);
    nose.material = noseMat;
    registerCatMesh(nose);

    // 耳（左右・CreateCylinder の diameterTop: 0 で生成、独立アニメーション用ノード付き）
    const ears = [];
    [-1, 1].forEach((side, idx) => {
        const earNode = new BABYLON.TransformNode("earNode_" + idx, scene);
        earNode.parent = headNode;
        earNode.position.set(-0.025, 0.135, side * 0.088);
        earNode.rotation.set(side * 0.24, side * -0.18, -0.12);

        const outerEar = BABYLON.MeshBuilder.CreateCylinder(
            "outerEar_" + idx,
            { diameterTop: 0, diameterBottom: 0.135, height: 0.195, tessellation: 12 },
            scene
        );
        outerEar.parent = earNode;
        outerEar.position.set(0, 0.085, 0);
        outerEar.scaling.set(0.58, 1.0, 1.0);
        outerEar.material = catDarkMat;
        registerCatMesh(outerEar);

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(
            "innerEar_" + idx,
            { diameterTop: 0, diameterBottom: 0.085, height: 0.145, tessellation: 10 },
            scene
        );
        innerEar.parent = earNode;
        innerEar.position.set(0.026, 0.078, 0);
        innerEar.scaling.set(0.32, 1.0, 0.88);
        innerEar.material = innerEarMat;

        // 耳元の毛束（ear tufts）
        addFurTuft("earTuftA_" + idx, earNode, [0.028, 0.03, side * -0.025], 0.022, 0.055, [side * 0.5, 0, -0.9]);
        addFurTuft("earTuftB_" + idx, earNode, [0.025, 0.055, side * -0.015], 0.018, 0.048, [side * 0.35, 0, -1.0]);

        ears.push({ node: earNode, baseRotX: side * 0.24, baseRotZ: -0.12, side });
    });

    // 金色の目（アーモンド型・縦長瞳孔・キャッチライト・まぶた）
    const eyelids = [];
    [-1, 1].forEach((side, idx) => {
        const eyeAnchor = new BABYLON.TransformNode("eyeAnchor_" + idx, scene);
        eyeAnchor.parent = headNode;
        eyeAnchor.position.set(0.135, 0.038, side * 0.068);
        eyeAnchor.rotation.set(side * -0.16, side * 0.44, 0.10);

        // 暗い外縁
        const rim = BABYLON.MeshBuilder.CreateSphere("eyeRim_" + idx, { diameter: 0.080, segments: 14 }, scene);
        rim.parent = eyeAnchor;
        rim.scaling.set(0.55, 0.92, 1.08);
        rim.material = eyeRimMat;

        // 金色の虹彩
        const iris = BABYLON.MeshBuilder.CreateSphere("eyeIris_" + idx, { diameter: 0.074, segments: 16 }, scene);
        iris.parent = eyeAnchor;
        iris.position.x = 0.005;
        iris.scaling.set(0.55, 0.88, 1.02);
        iris.material = eyeGoldMat;

        // 縦長スリット瞳孔
        const pupil = BABYLON.MeshBuilder.CreateSphere("eyePupil_" + idx, { diameter: 0.052, segments: 12 }, scene);
        pupil.parent = eyeAnchor;
        pupil.position.x = 0.022;
        pupil.scaling.set(0.30, 1.05, 0.38);
        pupil.material = pupilMat;

        // 瞳のハイライト（キャッチライト）
        const glint = BABYLON.MeshBuilder.CreateSphere("eyeGlint_" + idx, { diameter: 0.013, segments: 8 }, scene);
        glint.parent = eyeAnchor;
        glint.position.set(0.028, 0.014, side * -0.012);
        glint.material = catchLightMat;

        // 上まぶた（まばたきアニメーション用）
        const lid = BABYLON.MeshBuilder.CreateSphere("eyelid_" + idx, { diameter: 0.086, segments: 12 }, scene);
        lid.parent = eyeAnchor;
        lid.position.set(0.002, 0.026, 0);
        lid.scaling.set(0.66, 0.55, 1.12);
        lid.material = catDarkMat;
        eyelids.push(lid);
    });

    // ひげ（口元左右各4本＋眉ひげ左右各2本）
    [-1, 1].forEach((side, sIdx) => {
        for (let i = 0; i < 4; i++) {
            const wy = -0.020 - i * 0.011;
            const len = 0.19 + (i === 1 || i === 2 ? 0.04 : 0);
            const path = [
                new BABYLON.Vector3(0.175, wy, side * 0.058),
                new BABYLON.Vector3(0.160 - i * 0.005, wy - 0.006, side * (0.058 + len * 0.52)),
                new BABYLON.Vector3(0.115 - i * 0.012, wy - 0.028 - i * 0.006, side * (0.058 + len)),
            ];
            const w = BABYLON.MeshBuilder.CreateTube(
                "whisker_" + sIdx + "_" + i,
                { path, radius: 0.0023, tessellation: 5 },
                scene
            );
            w.parent = headNode;
            w.material = whiskerMat;
        }
        // 眉ひげ
        for (let b = 0; b < 2; b++) {
            const path = [
                new BABYLON.Vector3(0.115, 0.095 + b * 0.01, side * 0.055),
                new BABYLON.Vector3(0.125, 0.135 + b * 0.015, side * (0.095 + b * 0.015)),
                new BABYLON.Vector3(0.105, 0.165 + b * 0.02, side * (0.135 + b * 0.02)),
            ];
            const bw = BABYLON.MeshBuilder.CreateTube(
                "browWhisker_" + sIdx + "_" + b,
                { path, radius: 0.002, tessellation: 5 },
                scene
            );
            bw.parent = headNode;
            bw.material = whiskerMat;
        }
    });

    // ---------------------------------------------------------
    // 四肢（猫らしい関節構造＋動的接地影）
    // ---------------------------------------------------------
    const createFrontLeg = (name, zOffset) => {
        const shoulder = new BABYLON.TransformNode(name + "_shoulder", scene);
        shoulder.parent = bodyRoot;
        shoulder.position.set(0.35, -0.02, zOffset);

        // 上腕
        addSpherePart(name + "_upper", shoulder, [0, -0.12, 0], [0.125, 0.28, 0.115], [0, 0, 0], catFurMat, 14);

        const elbow = new BABYLON.TransformNode(name + "_elbow", scene);
        elbow.parent = shoulder;
        elbow.position.set(0, -0.24, 0);

        // 前腕
        addSpherePart(name + "_lower", elbow, [0, -0.13, 0], [0.092, 0.29, 0.088], [0, 0, 0], catDarkMat, 14);

        const pawNode = new BABYLON.TransformNode(name + "_pawNode", scene);
        pawNode.parent = elbow;
        pawNode.position.set(0.01, -0.265, 0);

        // 足先（丸み＋指のふくらみ）
        addSpherePart(name + "_paw", pawNode, [0.025, -0.012, 0], [0.115, 0.068, 0.086], [0, 0, 0], catDarkMat, 12);
        [-0.024, 0, 0.024].forEach((tz, ti) => {
            addSpherePart(name + "_toe_" + ti, pawNode, [0.068, -0.022, tz], [0.036, 0.032, 0.028], [0, 0, 0], catDarkMat, 8);
        });

        // 足元コンタクトシャドウ
        const cShadow = BABYLON.MeshBuilder.CreateDisc(name + "_cShadow", { radius: 0.095, tessellation: 16 }, scene);
        cShadow.rotation.x = Math.PI / 2;
        cShadow.position.y = 0.003;
        cShadow.material = contactShadowMat.clone(name + "_cShadowMat");

        return { shoulder, elbow, pawNode, cShadow };
    };

    const createBackLeg = (name, zOffset) => {
        const hip = new BABYLON.TransformNode(name + "_hip", scene);
        hip.parent = bodyRoot;
        hip.position.set(-0.37, 0.01, zOffset);

        // 太もも（力強い丸み）
        addSpherePart(name + "_thigh", hip, [0, -0.11, 0], [0.185, 0.30, 0.140], [0, 0, 0.06], catFurMat, 16);

        const knee = new BABYLON.TransformNode(name + "_knee", scene);
        knee.parent = hip;
        knee.position.set(0.02, -0.22, 0);

        // すね
        addSpherePart(name + "_shin", knee, [0, -0.125, 0], [0.105, 0.28, 0.095], [0, 0, 0], catFurMat, 14);

        const hock = new BABYLON.TransformNode(name + "_hock", scene);
        hock.parent = knee;
        hock.position.set(0, -0.245, 0);

        // かかと〜足首
        addSpherePart(name + "_metatarsus", hock, [0, -0.065, 0], [0.078, 0.155, 0.074], [0, 0, 0], catDarkMat, 12);

        const pawNode = new BABYLON.TransformNode(name + "_pawNode", scene);
        pawNode.parent = hock;
        pawNode.position.set(0.01, -0.135, 0);

        // 後ろ足先
        addSpherePart(name + "_paw", pawNode, [0.030, -0.010, 0], [0.125, 0.068, 0.088], [0, 0, 0], catDarkMat, 12);
        [-0.024, 0, 0.024].forEach((tz, ti) => {
            addSpherePart(name + "_toe_" + ti, pawNode, [0.076, -0.020, tz], [0.036, 0.032, 0.028], [0, 0, 0], catDarkMat, 8);
        });

        const cShadow = BABYLON.MeshBuilder.CreateDisc(name + "_cShadow", { radius: 0.10, tessellation: 16 }, scene);
        cShadow.rotation.x = Math.PI / 2;
        cShadow.position.y = 0.003;
        cShadow.material = contactShadowMat.clone(name + "_cShadowMat");

        return { hip, knee, hock, pawNode, cShadow };
    };

    const frontL = createFrontLeg("frontL", -0.095);
    const frontR = createFrontLeg("frontR", 0.095);
    const backL = createBackLeg("backL", -0.102);
    const backR = createBackLeg("backR", 0.102);

    // 胴体直下の柔らかな接地影
    const bodyShadow = BABYLON.MeshBuilder.CreateDisc("bodyContactShadow", { radius: 0.42, tessellation: 20 }, scene);
    bodyShadow.rotation.x = Math.PI / 2;
    bodyShadow.scaling.set(1.35, 0.48, 1.0);
    bodyShadow.position.set(0.0, 0.002, 0.0);
    const bodyShadowMat = contactShadowMat.clone("bodyShadowMat");
    bodyShadowMat.alpha = 0.30;
    bodyShadow.material = bodyShadowMat;

    // ---------------------------------------------------------
    // 上向きのしっぽ（9節の関節で優雅な「？」型カーブとしなり）
    // ---------------------------------------------------------
    const tailJoints = [];
    const tailSegCount = 9;
    const tailBaseZAngles = [0.58, 0.16, 0.02, -0.12, -0.18, -0.22, -0.26, -0.32, -0.30];
    let prevTailNode = bodyRoot;

    for (let i = 0; i < tailSegCount; i++) {
        const j = new BABYLON.TransformNode("tailJoint_" + i, scene);
        j.parent = prevTailNode;
        if (i === 0) {
            j.position.set(-0.50, 0.09, 0);
        } else {
            j.position.set(0, 0.102, 0);
        }

        const t = i / (tailSegCount - 1);
        const radius = 0.088 - t * 0.032;
        addSpherePart(
            "tailSeg_" + i,
            j,
            [0, 0.052, 0],
            [radius, 0.145, radius],
            [0, 0, 0],
            catFurMat,
            12
        );

        // しっぽのふっくらした毛並み
        if (i >= 1 && i <= tailSegCount - 2) {
            addFurTuft("tailFur_" + i, j, [-radius * 0.38, 0.05, 0], 0.032, 0.075, [0, 0, 0.55]);
        }

        tailJoints.push({ node: j, baseZ: tailBaseZAngles[i] });
        prevTailNode = j;
    }

    // ---------------------------------------------------------
    // ポーズに合う自然な歩行・しっぽ・耳・まばたきアニメーション
    // ---------------------------------------------------------
    let elapsed = 0.35; // 初期画面で美しい歩行ポーズになる位相から開始
    const walkSpeed = 2.45; // ゆったり優雅な忍び足の角速度
    const wallScrollSpeed = 0.52; // 接地中の足の動きに同期させた塀のスクロール速度

    const updateFrontLeg = (leg, phase) => {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        const lift = Math.max(0, c); // 前に踏み出すときに足を持ち上げる

        // 肩の前後スイング + 肘の曲がり + 足首の返し
        leg.shoulder.rotation.z = s * 0.42 + lift * 0.14;
        leg.elbow.rotation.z = -0.14 - lift * 0.62 - Math.max(0, -s) * 0.12;
        leg.pawNode.rotation.z = -leg.shoulder.rotation.z - leg.elbow.rotation.z + lift * 0.35;

        // 接地影を足先の真下に追従（浮くと薄く広がる）
        leg.pawNode.computeWorldMatrix(true);
        const wp = leg.pawNode.getAbsolutePosition();
        leg.cShadow.position.x = wp.x + 0.025;
        leg.cShadow.position.z = wp.z;
        const h = Math.max(0, wp.y - 0.04);
        const scale = 1.0 + h * 1.4;
        leg.cShadow.scaling.set(scale * 1.15, scale * 0.85, 1);
        leg.cShadow.material.alpha = Math.max(0.08, 0.56 - h * 2.2);
    };

    const updateBackLeg = (leg, phase) => {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        const lift = Math.max(0, c);

        // 猫特有のZ字シルエットを保ちつつ力強く蹴り出す
        leg.hip.rotation.z = 0.28 + s * 0.36 + lift * 0.18;
        leg.knee.rotation.z = -0.68 - lift * 0.42 + Math.max(0, -s) * 0.14;
        leg.hock.rotation.z = 0.44 + lift * 0.25 - Math.max(0, -s) * 0.10;
        leg.pawNode.rotation.z = -leg.hip.rotation.z - leg.knee.rotation.z - leg.hock.rotation.z + lift * 0.28;

        leg.pawNode.computeWorldMatrix(true);
        const wp = leg.pawNode.getAbsolutePosition();
        leg.cShadow.position.x = wp.x + 0.025;
        leg.cShadow.position.z = wp.z;
        const h = Math.max(0, wp.y - 0.04);
        const scale = 1.0 + h * 1.4;
        leg.cShadow.scaling.set(scale * 1.2, scale * 0.85, 1);
        leg.cShadow.material.alpha = Math.max(0.08, 0.56 - h * 2.2);
    };

    const applyAnimation = (t) => {
        const p = t * walkSpeed;

        // 胴体の重心上下・左右ロール・わずかなピッチ
        bodyRoot.position.y = 0.555 + Math.sin(p * 2.0) * 0.016;
        bodyRoot.rotation.x = Math.sin(p) * 0.032;
        bodyRoot.rotation.z = Math.cos(p * 2.0) * 0.022;
        bodyRoot.rotation.y = Math.sin(p) * 0.03;

        // 4ビートの猫歩き（前後左右の自然な位相差）
        updateFrontLeg(frontL, p);
        updateFrontLeg(frontR, p + Math.PI);
        updateBackLeg(backR, p + 0.55);
        updateBackLeg(backL, p + Math.PI + 0.55);

        // 首と頭（歩行の安定化＋カメラ側へのさりげない視線）
        neckNode.rotation.z = -bodyRoot.rotation.z * 0.7 + Math.sin(p * 2.0 - 0.5) * 0.025;
        headNode.rotation.y = 0.26 + Math.sin(t * 0.55) * 0.14;
        headNode.rotation.z = -0.04 + Math.sin(p * 2.0 - 0.8) * 0.02;
        headNode.rotation.x = Math.sin(t * 0.45) * 0.04;

        // 耳のピクッとした動き
        const earCycle = t % 4.6;
        const twitch = earCycle < 0.22 ? Math.sin((earCycle / 0.22) * Math.PI) * 0.18 : 0;
        ears.forEach((e, idx) => {
            e.node.rotation.x = e.baseRotX + (idx === 0 ? twitch : twitch * 0.35);
            e.node.rotation.z = e.baseRotZ + Math.sin(t * 1.1 + idx) * 0.03;
        });

        // まばたき（約4.2秒に1回）
        const blinkCycle = t % 4.2;
        const blink = blinkCycle < 0.18 ? Math.sin((blinkCycle / 0.18) * Math.PI) : 0;
        eyelids.forEach((lid) => {
            lid.position.y = 0.026 - blink * 0.026;
            lid.scaling.y = 0.55 + blink * 0.58;
        });

        // 上向きしっぽの優雅な波打ち
        for (let i = 0; i < tailJoints.length; i++) {
            const j = tailJoints[i];
            const wavePhase = t * 1.75 - i * 0.42;
            const amp = 0.04 + (i / tailJoints.length) * 0.095;
            j.node.rotation.z = j.baseZ + Math.sin(wavePhase) * amp * 0.7;
            j.node.rotation.x = Math.cos(wavePhase * 0.85) * amp;
        }
    };

    // 初期フレームのポーズを即時反映
    applyAnimation(elapsed);

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() * 0.001, 0.05);
        elapsed += dt;
        applyAnimation(elapsed);

        // 猫の歩みに合わせて塀の目地・石積みを滑らかに後方へ流す
        for (let i = 0; i < wallScrollSegments.length; i++) {
            const seg = wallScrollSegments[i];
            seg.position.x -= wallScrollSpeed * dt;
            if (seg.position.x < -halfWallLength) {
                seg.position.x += segSpan * segCount;
            }
        }
    });

    return scene;
}
