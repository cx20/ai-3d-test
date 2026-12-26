const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.88, 0.47, 0.33, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.88, 0.47, 0.33);
    scene.fogDensity = 0.014;

    // カメラ（正方形画面で雪だるまの顔がよく見え、全体が大きく収まる初期視点）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.12,
        Math.PI / 2 - 0.12,
        8.2,
        new BABYLON.Vector3(0.25, 2.0, 0.1),
        scene
    );
    camera.lowerRadiusLimit = 3.5;
    camera.upperRadiusLimit = 18;
    camera.upperBetaLimit = Math.PI / 2 - 0.03;
    camera.attachControl(canvas, true);

    // 夕方のライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.diffuse = new BABYLON.Color3(0.88, 0.68, 0.68);
    hemiLight.groundColor = new BABYLON.Color3(0.38, 0.34, 0.5);
    hemiLight.intensity = 0.65;

    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(0.55, -0.38, 0.74), scene);
    sunLight.position = new BABYLON.Vector3(-12, 9, -15);
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.72, 0.44);
    sunLight.specular = new BABYLON.Color3(0.9, 0.65, 0.4);
    sunLight.intensity = 1.15;

    const shadowGenerator = new BABYLON.ShadowGenerator(1024, sunLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 16;

    // マテリアル生成ヘルパー
    const makeMat = (name, r, g, b, spec = 0.12) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = new BABYLON.Color3(r, g, b);
        mat.specularColor = new BABYLON.Color3(spec, spec, spec);
        return mat;
    };

    const snowMat = makeMat("snowMat", 0.96, 0.97, 1.0, 0.15);
    const groundSnowMat = makeMat("groundSnowMat", 0.92, 0.91, 0.95, 0.08);
    const hillMat = makeMat("hillMat", 0.74, 0.64, 0.68, 0.05);
    const coalMat = makeMat("coalMat", 0.08, 0.08, 0.1, 0.35);
    const carrotMat = makeMat("carrotMat", 0.95, 0.42, 0.08, 0.2);
    const hatRedMat = makeMat("hatRedMat", 0.78, 0.1, 0.14, 0.12);
    const hatRimMat = makeMat("hatRimMat", 0.64, 0.08, 0.11, 0.1);
    const hatPomMat = makeMat("hatPomMat", 0.9, 0.2, 0.22, 0.1);
    const scarfGreenMat = makeMat("scarfGreenMat", 0.1, 0.48, 0.22, 0.1);
    const scarfDarkMat = makeMat("scarfDarkMat", 0.07, 0.38, 0.17, 0.1);
    const branchMat = makeMat("branchMat", 0.32, 0.2, 0.11, 0.08);
    const trunkMat = makeMat("trunkMat", 0.34, 0.21, 0.12, 0.06);
    const pineMat = makeMat("pineMat", 0.08, 0.28, 0.16, 0.08);

    // 夕方の野原（地面・なだらかな雪の起伏・遠景の丘・夕日）
    const ground = BABYLON.MeshBuilder.CreateDisc("ground", { radius: 45, tessellation: 48 }, scene);
    ground.rotation.x = Math.PI / 2;
    ground.material = groundSnowMat;
    ground.receiveShadows = true;

    const mounds = [
        { x: -0.75, z: 0.0, sx: 2.2, sy: 0.18, sz: 2.0 },
        { x: 1.65, z: 0.35, sx: 2.4, sy: 0.22, sz: 2.2 },
        { x: -3.2, z: 2.5, sx: 3.5, sy: 0.35, sz: 2.8 },
        { x: 4.5, z: 3.8, sx: 4.2, sy: 0.45, sz: 3.2 }
    ];
    mounds.forEach((m, i) => {
        const mound = BABYLON.MeshBuilder.CreateSphere(`mound${i}`, { diameter: 2, segments: 16 }, scene);
        mound.position.set(m.x, 0, m.z);
        mound.scaling.set(m.sx, m.sy, m.sz);
        mound.material = groundSnowMat;
        mound.receiveShadows = true;
    });

    const hills = [
        { x: -12, z: 18, sx: 11, sy: 2.6, sz: 7 },
        { x: 2, z: 22, sx: 13, sy: 3.2, sz: 8 },
        { x: 15, z: 17, sx: 10, sy: 2.8, sz: 7 }
    ];
    hills.forEach((h, i) => {
        const hill = BABYLON.MeshBuilder.CreateSphere(`hill${i}`, { diameter: 2, segments: 18 }, scene);
        hill.position.set(h.x, -0.3, h.z);
        hill.scaling.set(h.sx, h.sy, h.sz);
        hill.material = hillMat;
    });

    const sunMat = new BABYLON.StandardMaterial("sunMat", scene);
    sunMat.emissiveColor = new BABYLON.Color3(1.0, 0.82, 0.48);
    sunMat.disableLighting = true;
    const sunDisc = BABYLON.MeshBuilder.CreateSphere("sunDisc", { diameter: 3.4, segments: 24 }, scene);
    sunDisc.position.set(-7.5, 4.2, 28);
    sunDisc.material = sunMat;

    // 3段の雪だるま
    const snowman = new BABYLON.TransformNode("snowman", scene);
    snowman.position.set(-0.75, 0, 0);

    const addShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh);
        mesh.receiveShadows = true;
    };

    const bottomBall = BABYLON.MeshBuilder.CreateSphere("bottomBall", { diameter: 1.9, segments: 24 }, scene);
    bottomBall.scaling.y = 0.88;
    bottomBall.position.y = 0.78;
    bottomBall.material = snowMat;
    bottomBall.parent = snowman;
    addShadow(bottomBall);

    const middleBall = BABYLON.MeshBuilder.CreateSphere("middleBall", { diameter: 1.36, segments: 24 }, scene);
    middleBall.scaling.y = 0.92;
    middleBall.position.y = 1.95;
    middleBall.material = snowMat;
    middleBall.parent = snowman;
    addShadow(middleBall);

    const headBall = BABYLON.MeshBuilder.CreateSphere("headBall", { diameter: 0.96, segments: 24 }, scene);
    headBall.position.y = 2.94;
    headBall.material = snowMat;
    headBall.parent = snowman;
    addShadow(headBall);

    // 黒い目
    [-0.16, 0.16].forEach((ex, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere(`eye${i}`, { diameter: 0.11, segments: 12 }, scene);
        eye.position.set(ex, 3.02, -0.43);
        eye.material = coalMat;
        eye.parent = snowman;
    });

    // 黒い口（小さな石炭を弧状に配置）
    [-0.42, -0.21, 0, 0.21, 0.42].forEach((angle, i) => {
        const mx = Math.sin(angle) * 0.27;
        const my = 2.82 - Math.cos(angle) * 0.05;
        const mz = -Math.sqrt(Math.max(0.01, 0.48 * 0.48 - mx * mx - (my - 2.94) * (my - 2.94)));
        const mouthDot = BABYLON.MeshBuilder.CreateSphere(`mouth${i}`, { diameter: 0.055, segments: 10 }, scene);
        mouthDot.position.set(mx, my, mz);
        mouthDot.material = coalMat;
        mouthDot.parent = snowman;
    });

    // にんじんの鼻（円錐: diameterTop = 0）
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        { height: 0.46, diameterTop: 0, diameterBottom: 0.12, tessellation: 16 },
        scene
    );
    nose.position.set(0, 2.92, -0.65);
    nose.rotation.x = -Math.PI / 2 + 0.05;
    nose.material = carrotMat;
    nose.parent = snowman;
    addShadow(nose);

    // 中段のボタン
    [2.1, 1.85, 1.6].forEach((by, i) => {
        const dy = (by - 1.95) / 0.92;
        const bz = -Math.sqrt(Math.max(0.01, 0.68 * 0.68 - dy * dy));
        const btn = BABYLON.MeshBuilder.CreateSphere(`btn${i}`, { diameter: 0.095, segments: 12 }, scene);
        btn.position.set(-0.02, by, bz - 0.01);
        btn.material = coalMat;
        btn.parent = snowman;
    });

    // 赤いニット帽
    const hat = new BABYLON.TransformNode("hat", scene);
    hat.parent = snowman;
    hat.position.set(0, 3.28, 0.04);
    hat.rotation.x = 0.16;

    const hatRim = BABYLON.MeshBuilder.CreateTorus(
        "hatRim",
        { diameter: 0.84, thickness: 0.18, tessellation: 28 },
        scene
    );
    hatRim.material = hatRimMat;
    hatRim.parent = hat;
    addShadow(hatRim);

    const hatBody = BABYLON.MeshBuilder.CreateCylinder(
        "hatBody",
        { height: 0.42, diameterTop: 0.46, diameterBottom: 0.82, tessellation: 24 },
        scene
    );
    hatBody.position.y = 0.22;
    hatBody.material = hatRedMat;
    hatBody.parent = hat;
    addShadow(hatBody);

    const hatCrown = BABYLON.MeshBuilder.CreateSphere("hatCrown", { diameter: 0.48, segments: 18 }, scene);
    hatCrown.scaling.y = 0.72;
    hatCrown.position.y = 0.42;
    hatCrown.material = hatRedMat;
    hatCrown.parent = hat;
    addShadow(hatCrown);

    const hatPom = BABYLON.MeshBuilder.CreateSphere("hatPom", { diameter: 0.23, segments: 16 }, scene);
    hatPom.position.y = 0.64;
    hatPom.material = hatPomMat;
    hatPom.parent = hat;
    addShadow(hatPom);

    // 緑のマフラー
    const scarfRing = BABYLON.MeshBuilder.CreateTorus(
        "scarfRing",
        { diameter: 0.94, thickness: 0.22, tessellation: 28 },
        scene
    );
    scarfRing.position.set(0, 2.54, 0);
    scarfRing.rotation.z = 0.05;
    scarfRing.material = scarfGreenMat;
    scarfRing.parent = snowman;
    addShadow(scarfRing);

    const scarfKnot = BABYLON.MeshBuilder.CreateSphere("scarfKnot", { diameter: 0.24, segments: 14 }, scene);
    scarfKnot.scaling.set(1.1, 0.9, 0.8);
    scarfKnot.position.set(0.26, 2.48, -0.45);
    scarfKnot.material = scarfDarkMat;
    scarfKnot.parent = snowman;
    addShadow(scarfKnot);

    const scarfTail1 = BABYLON.MeshBuilder.CreateBox(
        "scarfTail1",
        { width: 0.2, height: 0.72, depth: 0.07 },
        scene
    );
    scarfTail1.position.set(0.36, 2.1, -0.64);
    scarfTail1.rotation.set(-0.2, -0.2, 0.14);
    scarfTail1.material = scarfGreenMat;
    scarfTail1.parent = snowman;
    addShadow(scarfTail1);

    const scarfTail2 = BABYLON.MeshBuilder.CreateBox(
        "scarfTail2",
        { width: 0.18, height: 0.52, depth: 0.07 },
        scene
    );
    scarfTail2.position.set(0.18, 2.18, -0.67);
    scarfTail2.rotation.set(-0.24, 0.14, -0.16);
    scarfTail2.material = scarfDarkMat;
    scarfTail2.parent = snowman;
    addShadow(scarfTail2);

    // 枝の腕（左右）
    [-1, 1].forEach((side) => {
        const arm = new BABYLON.TransformNode(`arm_${side}`, scene);
        arm.parent = snowman;
        arm.position.set(side * 0.58, 2.08, -0.02);
        arm.rotation.z = -side * 1.15;
        arm.rotation.y = side * 0.18;

        const mainBranch = BABYLON.MeshBuilder.CreateCylinder(
            `mainBranch_${side}`,
            { height: 1.05, diameterTop: 0.045, diameterBottom: 0.075, tessellation: 8 },
            scene
        );
        mainBranch.position.y = 0.5;
        mainBranch.material = branchMat;
        mainBranch.parent = arm;
        addShadow(mainBranch);

        const twig1 = BABYLON.MeshBuilder.CreateCylinder(
            `twig1_${side}`,
            { height: 0.34, diameterTop: 0.025, diameterBottom: 0.042, tessellation: 8 },
            scene
        );
        twig1.position.set(side * 0.09, 0.86, 0.02);
        twig1.rotation.z = -side * 0.65;
        twig1.material = branchMat;
        twig1.parent = arm;
        addShadow(twig1);

        const twig2 = BABYLON.MeshBuilder.CreateCylinder(
            `twig2_${side}`,
            { height: 0.28, diameterTop: 0.022, diameterBottom: 0.036, tessellation: 8 },
            scene
        );
        twig2.position.set(-side * 0.07, 0.78, -0.05);
        twig2.rotation.z = side * 0.58;
        twig2.rotation.x = -0.35;
        twig2.material = branchMat;
        twig2.parent = arm;
        addShadow(twig2);
    });

    // 隣の雪をかぶったモミの木
    const tree = new BABYLON.TransformNode("pineTree", scene);
    tree.position.set(1.65, 0, 0.35);

    const trunk = BABYLON.MeshBuilder.CreateCylinder(
        "trunk",
        { height: 1.05, diameterTop: 0.26, diameterBottom: 0.38, tessellation: 14 },
        scene
    );
    trunk.position.y = 0.52;
    trunk.material = trunkMat;
    trunk.parent = tree;
    addShadow(trunk);

    const tiers = [
        { y: 1.45, h: 1.55, d: 2.15, snowRatio: 0.42 },
        { y: 2.3, h: 1.42, d: 1.72, snowRatio: 0.46 },
        { y: 3.05, h: 1.26, d: 1.3, snowRatio: 0.5 },
        { y: 3.72, h: 1.08, d: 0.86, snowRatio: 0.58 }
    ];

    tiers.forEach((t, idx) => {
        // モミの葉（円錐: diameterTop = 0）
        const foliage = BABYLON.MeshBuilder.CreateCylinder(
            `foliage_${idx}`,
            { height: t.h, diameterTop: 0, diameterBottom: t.d, tessellation: 18 },
            scene
        );
        foliage.position.y = t.y;
        foliage.material = pineMat;
        foliage.parent = tree;
        addShadow(foliage);

        // 上部に積もった雪キャップ（円錐: diameterTop = 0）
        const snowH = t.h * t.snowRatio;
        const snowD = t.d * t.snowRatio + 0.1;
        const snowCap = BABYLON.MeshBuilder.CreateCylinder(
            `snowCap_${idx}`,
            { height: snowH, diameterTop: 0, diameterBottom: snowD, tessellation: 18 },
            scene
        );
        snowCap.position.y = t.y + t.h / 2 - snowH / 2 + 0.03;
        snowCap.material = snowMat;
        snowCap.parent = tree;
        addShadow(snowCap);

        // 枝先のこんもりした積雪
        const clumpCount = 8 - idx;
        const ringR = t.d * 0.43;
        const clumpY = t.y - t.h * 0.36;
        for (let i = 0; i < clumpCount; i++) {
            const a = (i / clumpCount) * Math.PI * 2 + idx * 0.5;
            const clump = BABYLON.MeshBuilder.CreateSphere(
                `snowClump_${idx}_${i}`,
                { diameter: 0.34 - idx * 0.04, segments: 10 },
                scene
            );
            clump.scaling.set(1.15, 0.55, 1.15);
            clump.position.set(Math.cos(a) * ringR, clumpY, Math.sin(a) * ringR);
            clump.material = snowMat;
            clump.parent = tree;
            addShadow(clump);
        }
    });

    return scene;
};
