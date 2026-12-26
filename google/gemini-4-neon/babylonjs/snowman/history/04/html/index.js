const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.02, 0.035, 0.095, 1.0);

    // カメラ（正方形画面で顔がよく見え、全体が大きく収まる初期視点）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 + 0.18,
        Math.PI / 2 - 0.08,
        6.7,
        new BABYLON.Vector3(0.16, 1.9, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 18;
    camera.upperBetaLimit = Math.PI / 2 - 0.03;
    camera.wheelDeltaPercentage = 0.02;

    // ライティング（夜の星明かり＋ランタンの暖色光）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.diffuse = new BABYLON.Color3(0.36, 0.48, 0.78);
    hemiLight.groundColor = new BABYLON.Color3(0.10, 0.14, 0.24);
    hemiLight.intensity = 0.75;

    const moonLight = new BABYLON.DirectionalLight("moonLight", new BABYLON.Vector3(0.42, -0.68, 0.60), scene);
    moonLight.position = new BABYLON.Vector3(-6, 10, -8);
    moonLight.diffuse = new BABYLON.Color3(0.72, 0.84, 1.0);
    moonLight.specular = new BABYLON.Color3(0.35, 0.45, 0.65);
    moonLight.intensity = 0.7;

    const shadowGenerator = new BABYLON.ShadowGenerator(1024, moonLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 16;

    const glowLayer = new BABYLON.GlowLayer("glow", scene);
    glowLayer.intensity = 0.55;

    // マテリアル生成ヘルパー
    const makeMat = (name, diffuse, specular = new BABYLON.Color3(0.1, 0.1, 0.1), emissive = null) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = diffuse;
        mat.specularColor = specular;
        if (emissive) {
            mat.emissiveColor = emissive;
        }
        return mat;
    };

    const snowMat = makeMat("snowMat", new BABYLON.Color3(0.95, 0.97, 1.0), new BABYLON.Color3(0.15, 0.18, 0.25));
    const groundMat = makeMat("groundMat", new BABYLON.Color3(0.86, 0.91, 0.98), new BABYLON.Color3(0.08, 0.10, 0.16));
    const coalMat = makeMat("coalMat", new BABYLON.Color3(0.04, 0.04, 0.05), new BABYLON.Color3(0.35, 0.35, 0.4));
    const carrotMat = makeMat("carrotMat", new BABYLON.Color3(0.95, 0.42, 0.08), new BABYLON.Color3(0.2, 0.12, 0.06));
    const branchMat = makeMat("branchMat", new BABYLON.Color3(0.28, 0.16, 0.09), new BABYLON.Color3(0.05, 0.03, 0.02));
    const hatMat = makeMat("hatMat", new BABYLON.Color3(0.06, 0.11, 0.28), new BABYLON.Color3(0.18, 0.22, 0.35));
    const scarfMat = makeMat("scarfMat", new BABYLON.Color3(0.92, 0.34, 0.07), new BABYLON.Color3(0.12, 0.08, 0.05));
    const scarfAccentMat = makeMat("scarfAccentMat", new BABYLON.Color3(1.0, 0.56, 0.16), new BABYLON.Color3(0.12, 0.08, 0.05));
    const metalMat = makeMat("metalMat", new BABYLON.Color3(0.14, 0.13, 0.15), new BABYLON.Color3(0.4, 0.38, 0.42));
    const pineMat = makeMat("pineMat", new BABYLON.Color3(0.07, 0.18, 0.16), new BABYLON.Color3(0.03, 0.05, 0.05));

    // 雪の地面と周囲の緩やかな丘
    const ground = BABYLON.MeshBuilder.CreateCylinder("ground", { height: 0.4, diameter: 64, tessellation: 48 }, scene);
    ground.position.y = -0.2;
    ground.material = groundMat;
    ground.receiveShadows = true;

    const mounds = [
        { x: -6.5, z: 7.5, sx: 6.5, sy: 1.5, sz: 5.5 },
        { x: 7.5, z: 9.0, sx: 7.5, sy: 1.9, sz: 6.0 },
        { x: 0.5, z: 12.0, sx: 9.0, sy: 2.2, sz: 6.5 }
    ];
    mounds.forEach((m, i) => {
        const hill = BABYLON.MeshBuilder.CreateSphere("hill" + i, { diameter: 2, segments: 24 }, scene);
        hill.scaling = new BABYLON.Vector3(m.sx, m.sy, m.sz);
        hill.position = new BABYLON.Vector3(m.x, -0.35, m.z);
        hill.material = groundMat;
        hill.receiveShadows = true;
    });

    // 雪だるま本体
    const snowman = new BABYLON.TransformNode("snowman", scene);

    const lowerBody = BABYLON.MeshBuilder.CreateSphere("lowerBody", { diameter: 2.2, segments: 32 }, scene);
    lowerBody.scaling = new BABYLON.Vector3(1.0, 0.88, 1.0);
    lowerBody.position = new BABYLON.Vector3(0, 0.9, 0);
    lowerBody.material = snowMat;
    lowerBody.parent = snowman;
    lowerBody.receiveShadows = true;
    shadowGenerator.addShadowCaster(lowerBody);

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.44, segments: 32 }, scene);
    head.position = new BABYLON.Vector3(0, 2.42, 0);
    head.material = snowMat;
    head.parent = snowman;
    head.receiveShadows = true;
    shadowGenerator.addShadowCaster(head);

    // 黒い目
    [-0.24, 0.24].forEach((x, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.13, segments: 16 }, scene);
        eye.position = new BABYLON.Vector3(x, 2.55, -0.66);
        eye.material = coalMat;
        eye.parent = snowman;
    });

    // にんじんの鼻（CreateCylinder の diameterTop: 0 で円錐を作成）
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        { height: 0.56, diameterTop: 0, diameterBottom: 0.16, tessellation: 20 },
        scene
    );
    nose.position = new BABYLON.Vector3(0, 2.39, -0.92);
    nose.rotation.x = -Math.PI / 2 - 0.06;
    nose.material = carrotMat;
    nose.parent = snowman;
    shadowGenerator.addShadowCaster(nose);

    // 笑顔の口（小さな黒い石）
    for (let i = -2; i <= 2; i++) {
        const x = i * 0.11;
        const y = 2.15 + i * i * 0.018;
        const dy = y - 2.42;
        const z = -Math.sqrt(Math.max(0.01, 0.72 * 0.72 - x * x - dy * dy));
        const pebble = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.072, segments: 12 }, scene);
        pebble.position = new BABYLON.Vector3(x, y, z);
        pebble.material = coalMat;
        pebble.parent = snowman;
    }

    // 胴体の黒いボタン
    [1.36, 1.04, 0.72].forEach((y, i) => {
        const ny = (y - 0.9) / 0.968;
        const z = -1.1 * Math.sqrt(Math.max(0.01, 1 - ny * ny));
        const button = BABYLON.MeshBuilder.CreateSphere("button" + i, { diameter: 0.12, segments: 14 }, scene);
        button.position = new BABYLON.Vector3(0, y, z);
        button.material = coalMat;
        button.parent = snowman;
    });

    // オレンジのマフラー
    const scarfRoot = new BABYLON.TransformNode("scarfRoot", scene);
    scarfRoot.parent = snowman;

    const scarfRing1 = BABYLON.MeshBuilder.CreateTorus(
        "scarfRing1",
        { diameter: 1.24, thickness: 0.24, tessellation: 36 },
        scene
    );
    scarfRing1.position = new BABYLON.Vector3(0, 1.80, 0);
    scarfRing1.material = scarfMat;
    scarfRing1.parent = scarfRoot;
    shadowGenerator.addShadowCaster(scarfRing1);

    const scarfRing2 = BABYLON.MeshBuilder.CreateTorus(
        "scarfRing2",
        { diameter: 1.32, thickness: 0.18, tessellation: 36 },
        scene
    );
    scarfRing2.position = new BABYLON.Vector3(0, 1.71, 0);
    scarfRing2.rotation.z = 0.05;
    scarfRing2.material = scarfAccentMat;
    scarfRing2.parent = scarfRoot;

    const scarfKnot = BABYLON.MeshBuilder.CreateSphere("scarfKnot", { diameter: 0.28, segments: 16 }, scene);
    scarfKnot.position = new BABYLON.Vector3(-0.34, 1.73, -0.58);
    scarfKnot.material = scarfMat;
    scarfKnot.parent = scarfRoot;

    const createScarfTail = (name, w, h, pos, rot, mat) => {
        const tail = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: 0.075 }, scene);
        tail.position = pos;
        tail.rotation = rot;
        tail.material = mat;
        tail.parent = scarfRoot;
        shadowGenerator.addShadowCaster(tail);

        for (let i = 0; i < 4; i++) {
            const fringe = BABYLON.MeshBuilder.CreateBox(
                name + "Fringe" + i,
                { width: 0.035, height: 0.12, depth: 0.04 },
                scene
            );
            const fx = -w / 2 + (w / 3) * i;
            fringe.position = new BABYLON.Vector3(fx, -h / 2 - 0.05, 0);
            fringe.material = scarfAccentMat;
            fringe.parent = tail;
        }
    };

    createScarfTail(
        "scarfTailLong",
        0.25,
        0.74,
        new BABYLON.Vector3(-0.46, 1.36, -0.84),
        new BABYLON.Vector3(-0.34, 0.36, -0.10),
        scarfMat
    );
    createScarfTail(
        "scarfTailShort",
        0.21,
        0.50,
        new BABYLON.Vector3(-0.24, 1.46, -0.86),
        new BABYLON.Vector3(-0.42, 0.18, 0.12),
        scarfAccentMat
    );

    // 紺のシルクハット
    const hatRoot = new BABYLON.TransformNode("hatRoot", scene);
    hatRoot.position = new BABYLON.Vector3(0.05, 3.03, 0.02);
    hatRoot.rotation = new BABYLON.Vector3(-0.06, 0, -0.10);
    hatRoot.parent = snowman;

    const hatBrim = BABYLON.MeshBuilder.CreateCylinder(
        "hatBrim",
        { height: 0.07, diameter: 1.58, tessellation: 36 },
        scene
    );
    hatBrim.material = hatMat;
    hatBrim.parent = hatRoot;
    shadowGenerator.addShadowCaster(hatBrim);

    const hatCrown = BABYLON.MeshBuilder.CreateCylinder(
        "hatCrown",
        { height: 0.88, diameterTop: 1.00, diameterBottom: 0.88, tessellation: 36 },
        scene
    );
    hatCrown.position.y = 0.45;
    hatCrown.material = hatMat;
    hatCrown.parent = hatRoot;
    shadowGenerator.addShadowCaster(hatCrown);

    const hatBand = BABYLON.MeshBuilder.CreateCylinder(
        "hatBand",
        { height: 0.13, diameterTop: 0.92, diameterBottom: 0.905, tessellation: 36 },
        scene
    );
    hatBand.position.y = 0.10;
    hatBand.material = scarfMat;
    hatBand.parent = hatRoot;

    // 枝の腕（始点と終点を結ぶヘルパー）
    const createBranch = (name, start, end, rStart, rEnd) => {
        const len = BABYLON.Vector3.Distance(start, end);
        const branch = BABYLON.MeshBuilder.CreateCylinder(
            name,
            { height: len, diameterTop: rEnd * 2, diameterBottom: rStart * 2, tessellation: 10 },
            scene
        );
        branch.position = start.add(end).scale(0.5);
        const dir = end.subtract(start).normalize();
        const quat = new BABYLON.Quaternion();
        BABYLON.Quaternion.FromUnitVectorsToRef(BABYLON.Vector3.Up(), dir, quat);
        branch.rotationQuaternion = quat;
        branch.material = branchMat;
        branch.parent = snowman;
        shadowGenerator.addShadowCaster(branch);
    };

    // 右側（+X）の枝の腕
    const rShoulder = new BABYLON.Vector3(0.90, 1.42, 0.0);
    const rElbow = new BABYLON.Vector3(1.56, 1.66, -0.14);
    const rHand = new BABYLON.Vector3(2.04, 2.04, -0.26);
    createBranch("rArm1", rShoulder, rElbow, 0.055, 0.044);
    createBranch("rArm2", rElbow, rHand, 0.044, 0.030);
    createBranch("rTwig1", rHand, new BABYLON.Vector3(2.34, 2.30, -0.30), 0.026, 0.012);
    createBranch("rTwig2", rHand, new BABYLON.Vector3(2.36, 2.02, -0.40), 0.024, 0.010);
    createBranch("rTwig3", new BABYLON.Vector3(1.82, 1.86, -0.20), new BABYLON.Vector3(1.94, 2.22, -0.16), 0.024, 0.010);

    // 左側（-X）の枝の腕
    const lShoulder = new BABYLON.Vector3(-0.90, 1.42, 0.0);
    const lElbow = new BABYLON.Vector3(-1.56, 1.56, -0.10);
    const lHand = new BABYLON.Vector3(-2.06, 1.84, -0.22);
    createBranch("lArm1", lShoulder, lElbow, 0.055, 0.044);
    createBranch("lArm2", lElbow, lHand, 0.044, 0.030);
    createBranch("lTwig1", lHand, new BABYLON.Vector3(-2.36, 2.08, -0.26), 0.026, 0.012);
    createBranch("lTwig2", lHand, new BABYLON.Vector3(-2.38, 1.76, -0.34), 0.024, 0.010);
    createBranch("lTwig3", new BABYLON.Vector3(-1.82, 1.70, -0.16), new BABYLON.Vector3(-1.96, 2.04, -0.14), 0.024, 0.010);

    // 足元の暖かく光るランタン
    const lantern = new BABYLON.TransformNode("lantern", scene);
    lantern.position = new BABYLON.Vector3(1.24, 0.0, -0.84);
    lantern.rotation.y = -0.35;

    const lanternBase = BABYLON.MeshBuilder.CreateCylinder(
        "lanternBase",
        { height: 0.09, diameterTop: 0.42, diameterBottom: 0.48, tessellation: 16 },
        scene
    );
    lanternBase.position.y = 0.045;
    lanternBase.material = metalMat;
    lanternBase.parent = lantern;
    shadowGenerator.addShadowCaster(lanternBase);

    const glassMat = new BABYLON.StandardMaterial("glassMat", scene);
    glassMat.diffuseColor = new BABYLON.Color3(1.0, 0.72, 0.30);
    glassMat.emissiveColor = new BABYLON.Color3(0.95, 0.50, 0.12);
    glassMat.alpha = 0.52;

    const lanternGlass = BABYLON.MeshBuilder.CreateCylinder(
        "lanternGlass",
        { height: 0.46, diameterTop: 0.34, diameterBottom: 0.30, tessellation: 16 },
        scene
    );
    lanternGlass.position.y = 0.32;
    lanternGlass.material = glassMat;
    lanternGlass.parent = lantern;

    const candle = BABYLON.MeshBuilder.CreateCylinder(
        "candle",
        { height: 0.17, diameter: 0.10, tessellation: 14 },
        scene
    );
    candle.position.y = 0.175;
    candle.material = makeMat("candleMat", new BABYLON.Color3(0.98, 0.92, 0.80));
    candle.parent = lantern;

    const flameMat = new BABYLON.StandardMaterial("flameMat", scene);
    flameMat.emissiveColor = new BABYLON.Color3(1.0, 0.85, 0.35);
    flameMat.disableLighting = true;

    const flameCore = BABYLON.MeshBuilder.CreateSphere("flameCore", { diameter: 0.11, segments: 12 }, scene);
    flameCore.position.y = 0.30;
    flameCore.material = flameMat;
    flameCore.parent = lantern;

    const flameTip = BABYLON.MeshBuilder.CreateCylinder(
        "flameTip",
        { height: 0.16, diameterTop: 0, diameterBottom: 0.10, tessellation: 12 },
        scene
    );
    flameTip.position.y = 0.38;
    flameTip.material = flameMat;
    flameTip.parent = lantern;

    for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        const post = BABYLON.MeshBuilder.CreateCylinder(
            "lanternPost" + i,
            { height: 0.48, diameter: 0.032, tessellation: 8 },
            scene
        );
        post.position = new BABYLON.Vector3(Math.cos(angle) * 0.18, 0.32, Math.sin(angle) * 0.18);
        post.material = metalMat;
        post.parent = lantern;
    }

    const lanternRoof = BABYLON.MeshBuilder.CreateCylinder(
        "lanternRoof",
        { height: 0.16, diameterTop: 0.14, diameterBottom: 0.50, tessellation: 16 },
        scene
    );
    lanternRoof.position.y = 0.63;
    lanternRoof.material = metalMat;
    lanternRoof.parent = lantern;
    shadowGenerator.addShadowCaster(lanternRoof);

    const lanternCap = BABYLON.MeshBuilder.CreateCylinder(
        "lanternCap",
        { height: 0.10, diameterTop: 0, diameterBottom: 0.15, tessellation: 16 },
        scene
    );
    lanternCap.position.y = 0.76;
    lanternCap.material = metalMat;
    lanternCap.parent = lantern;

    const lanternRing = BABYLON.MeshBuilder.CreateTorus(
        "lanternRing",
        { diameter: 0.18, thickness: 0.024, tessellation: 20 },
        scene
    );
    lanternRing.position.y = 0.87;
    lanternRing.rotation.x = Math.PI / 2;
    lanternRing.material = metalMat;
    lanternRing.parent = lantern;

    // ランタンの暖かいポイントライト
    const lanternLight = new BABYLON.PointLight(
        "lanternLight",
        new BABYLON.Vector3(1.24, 0.36, -0.84),
        scene
    );
    lanternLight.diffuse = new BABYLON.Color3(1.0, 0.62, 0.22);
    lanternLight.specular = new BABYLON.Color3(1.0, 0.76, 0.40);
    lanternLight.intensity = 2.6;
    lanternLight.range = 9.5;

    // 背景の針葉樹（円錐はすべて CreateCylinder の diameterTop: 0）
    const createPineTree = (name, x, z, scale) => {
        const tree = new BABYLON.TransformNode(name, scene);
        tree.position = new BABYLON.Vector3(x, 0, z);
        tree.scaling = new BABYLON.Vector3(scale, scale, scale);

        const trunk = BABYLON.MeshBuilder.CreateCylinder(name + "Trunk", { height: 0.9, diameter: 0.28 }, scene);
        trunk.position.y = 0.45;
        trunk.material = branchMat;
        trunk.parent = tree;

        const tiers = [
            { y: 1.35, h: 1.5, d: 1.7 },
            { y: 2.25, h: 1.35, d: 1.35 },
            { y: 3.05, h: 1.15, d: 0.95 }
        ];
        tiers.forEach((t, i) => {
            const cone = BABYLON.MeshBuilder.CreateCylinder(
                name + "Cone" + i,
                { height: t.h, diameterTop: 0, diameterBottom: t.d, tessellation: 14 },
                scene
            );
            cone.position.y = t.y;
            cone.material = pineMat;
            cone.parent = tree;
        });
    };

    createPineTree("tree1", -5.2, 6.2, 1.15);
    createPineTree("tree2", -3.4, 8.2, 0.9);
    createPineTree("tree3", 5.4, 7.0, 1.25);
    createPineTree("tree4", 3.6, 9.2, 0.85);

    // 星空（外部画像を使わず小さな発光球を天球上に配置）
    const starMats = [
        new BABYLON.StandardMaterial("starMatWhite", scene),
        new BABYLON.StandardMaterial("starMatBlue", scene),
        new BABYLON.StandardMaterial("starMatWarm", scene)
    ];
    starMats[0].emissiveColor = new BABYLON.Color3(0.95, 0.97, 1.0);
    starMats[1].emissiveColor = new BABYLON.Color3(0.72, 0.86, 1.0);
    starMats[2].emissiveColor = new BABYLON.Color3(1.0, 0.92, 0.72);
    starMats.forEach((m) => {
        m.disableLighting = true;
    });

    const hash = (n) => {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return s - Math.floor(s);
    };

    for (let i = 0; i < 180; i++) {
        const theta = hash(i * 3 + 1) * Math.PI * 2;
        const phi = 0.08 + hash(i * 3 + 2) * (Math.PI * 0.44);
        const radius = 26 + hash(i * 3 + 3) * 14;
        const size = 0.07 + Math.pow(hash(i * 5 + 4), 3) * 0.20;

        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, { diameter: size, segments: 6 }, scene);
        star.position = new BABYLON.Vector3(
            radius * Math.cos(phi) * Math.cos(theta),
            radius * Math.sin(phi),
            radius * Math.cos(phi) * Math.sin(theta)
        );
        star.material = starMats[i % starMats.length];
    }

    // ランタンの穏やかな炎の揺らぎ
    let elapsed = 0;
    scene.registerBeforeRender(() => {
        elapsed += engine.getDeltaTime() * 0.001;
        const flicker = Math.sin(elapsed * 7.5) * 0.14 + Math.sin(elapsed * 13.2) * 0.08;
        lanternLight.intensity = 2.6 + flicker;
        const scaleY = 1.0 + flicker * 0.25;
        flameTip.scaling.y = scaleY;
        flameCore.scaling.setAll(1.0 + flicker * 0.12);
    });

    return scene;
};
