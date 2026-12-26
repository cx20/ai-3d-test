const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.07, 0.1, 0.18, 1);

    // 正方形画面で顔がよく見え、全体が大きく収まる初期視点
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 + 0.16,
        Math.PI / 2 - 0.1,
        8.3,
        new BABYLON.Vector3(0, 0.35, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 4.2;
    camera.upperRadiusLimit = 18;
    camera.lowerBetaLimit = 0.2;
    camera.upperBetaLimit = Math.PI / 2 + 0.35;
    camera.wheelPrecision = 30;
    camera.minZ = 0.1;

    // ライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.78;
    hemiLight.diffuse = new BABYLON.Color3(0.95, 0.97, 1.0);
    hemiLight.groundColor = new BABYLON.Color3(0.32, 0.26, 0.24);

    const keyLight = new BABYLON.DirectionalLight("keyLight", new BABYLON.Vector3(-0.55, -0.8, 0.65), scene);
    keyLight.intensity = 0.9;
    keyLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.9);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.6, -0.3, -0.7), scene);
    rimLight.intensity = 0.35;
    rimLight.diffuse = new BABYLON.Color3(0.75, 0.88, 1.0);

    // マテリアル生成ヘルパー
    const makeMat = (name, diff, spec = new BABYLON.Color3(0.15, 0.15, 0.15), power = 32, emissive = null) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = diff;
        m.specularColor = spec;
        m.specularPower = power;
        if (emissive) m.emissiveColor = emissive;
        return m;
    };

    const snowMat = makeMat("snowMat", new BABYLON.Color3(0.95, 0.97, 1.0), new BABYLON.Color3(0.25, 0.25, 0.3), 24, new BABYLON.Color3(0.1, 0.12, 0.16));
    const flakeMat = makeMat("flakeMat", new BABYLON.Color3(1, 1, 1), new BABYLON.Color3(0.3, 0.3, 0.3), 16, new BABYLON.Color3(0.35, 0.38, 0.45));
    const woodMainMat = makeMat("woodMainMat", new BABYLON.Color3(0.42, 0.23, 0.11), new BABYLON.Color3(0.22, 0.15, 0.1), 40);
    const woodDarkMat = makeMat("woodDarkMat", new BABYLON.Color3(0.28, 0.14, 0.06), new BABYLON.Color3(0.2, 0.14, 0.1), 48);
    const brassMat = makeMat("brassMat", new BABYLON.Color3(0.82, 0.65, 0.25), new BABYLON.Color3(0.9, 0.8, 0.5), 64);
    const coalMat = makeMat("coalMat", new BABYLON.Color3(0.06, 0.06, 0.07), new BABYLON.Color3(0.4, 0.4, 0.45), 64);
    const carrotMat = makeMat("carrotMat", new BABYLON.Color3(0.95, 0.42, 0.08), new BABYLON.Color3(0.25, 0.18, 0.1), 24);
    const branchMat = makeMat("branchMat", new BABYLON.Color3(0.26, 0.15, 0.07), new BABYLON.Color3(0.08, 0.06, 0.04), 16);
    const bucketMat = makeMat("bucketMat", new BABYLON.Color3(0.82, 0.12, 0.14), new BABYLON.Color3(0.55, 0.35, 0.35), 48);
    const metalMat = makeMat("metalMat", new BABYLON.Color3(0.75, 0.78, 0.82), new BABYLON.Color3(0.9, 0.92, 0.95), 96);
    const scarfMat = makeMat("scarfMat", new BABYLON.Color3(0.78, 0.12, 0.15), new BABYLON.Color3(0.15, 0.1, 0.1), 16);

    // --- 木の台座 ---
    const baseRoot = new BABYLON.TransformNode("baseRoot", scene);

    const baseUpperTrim = BABYLON.MeshBuilder.CreateTorus("baseUpperTrim", {
        diameter: 3.85,
        thickness: 0.2,
        tessellation: 48
    }, scene);
    baseUpperTrim.position.y = -1.28;
    baseUpperTrim.material = woodDarkMat;
    baseUpperTrim.parent = baseRoot;

    const baseBody = BABYLON.MeshBuilder.CreateCylinder("baseBody", {
        height: 0.92,
        diameterTop: 3.92,
        diameterBottom: 4.56,
        tessellation: 48
    }, scene);
    baseBody.position.y = -1.75;
    baseBody.material = woodMainMat;
    baseBody.parent = baseRoot;

    const baseRing = BABYLON.MeshBuilder.CreateTorus("baseRing", {
        diameter: 4.26,
        thickness: 0.08,
        tessellation: 48
    }, scene);
    baseRing.position.y = -1.75;
    baseRing.material = woodDarkMat;
    baseRing.parent = baseRoot;

    const baseFoot = BABYLON.MeshBuilder.CreateCylinder("baseFoot", {
        height: 0.24,
        diameterTop: 4.72,
        diameterBottom: 4.82,
        tessellation: 48
    }, scene);
    baseFoot.position.y = -2.28;
    baseFoot.material = woodDarkMat;
    baseFoot.parent = baseRoot;

    const plaque = BABYLON.MeshBuilder.CreateBox("plaque", {
        width: 1.05,
        height: 0.34,
        depth: 0.08
    }, scene);
    plaque.position.set(0, -1.75, -2.14);
    plaque.rotation.x = -0.32;
    plaque.material = brassMat;
    plaque.parent = baseRoot;

    // --- ドーム内の雪地面 ---
    const snowGround = BABYLON.MeshBuilder.CreateSphere("snowGround", {
        diameter: 3.72,
        segments: 32
    }, scene);
    snowGround.scaling.set(1, 0.22, 1);
    snowGround.position.y = -1.28;
    snowGround.material = snowMat;

    // --- 雪だるま ---
    const snowman = new BABYLON.TransformNode("snowman", scene);

    // 胴体と頭
    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 1.68, segments: 32 }, scene);
    body.scaling.set(1, 0.92, 1);
    body.position.y = -0.25;
    body.material = snowMat;
    body.parent = snowman;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.24, segments: 32 }, scene);
    head.scaling.set(1, 0.96, 1);
    head.position.y = 0.98;
    head.material = snowMat;
    head.parent = snowman;

    // 首元のマフラー
    const scarfRing = BABYLON.MeshBuilder.CreateTorus("scarfRing", {
        diameter: 0.98,
        thickness: 0.16,
        tessellation: 32
    }, scene);
    scarfRing.position.y = 0.44;
    scarfRing.material = scarfMat;
    scarfRing.parent = snowman;

    const scarfTail = BABYLON.MeshBuilder.CreateBox("scarfTail", {
        width: 0.22,
        height: 0.52,
        depth: 0.09
    }, scene);
    scarfTail.position.set(0.32, 0.18, -0.56);
    scarfTail.rotation.set(-0.35, -0.25, 0.18);
    scarfTail.material = scarfMat;
    scarfTail.parent = snowman;

    // 黒い目
    [-0.22, 0.22].forEach((x, idx) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye_" + idx, { diameter: 0.15, segments: 16 }, scene);
        eye.position.set(x, 1.08, -0.55);
        eye.material = coalMat;
        eye.parent = snowman;
    });

    // 口（黒い石の笑顔）
    for (let i = -2; i <= 2; i++) {
        const angle = i * 0.22;
        const mouthDot = BABYLON.MeshBuilder.CreateSphere("mouth_" + (i + 2), { diameter: 0.075, segments: 12 }, scene);
        mouthDot.position.set(
            Math.sin(angle) * 0.57,
            0.78 + Math.abs(i) * 0.025,
            -Math.cos(angle) * 0.57
        );
        mouthDot.material = coalMat;
        mouthDot.parent = snowman;
    }

    // にんじんの鼻（CreateCylinder + diameterTop: 0 の円錐）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.52,
        diameterTop: 0,
        diameterBottom: 0.16,
        tessellation: 16
    }, scene);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.96, -0.79);
    nose.material = carrotMat;
    nose.parent = snowman;

    // 胴体の黒いボタン
    [0.12, -0.18, -0.48].forEach((y, idx) => {
        const dy = y - (-0.25);
        const z = -Math.sqrt(Math.max(0.01, 0.84 * 0.84 - (dy / 0.92) * (dy / 0.92)));
        const button = BABYLON.MeshBuilder.CreateSphere("button_" + idx, { diameter: 0.13, segments: 14 }, scene);
        button.position.set(0, y, z + 0.02);
        button.material = coalMat;
        button.parent = snowman;
    });

    // 枝の腕（左右）
    const createBranchArm = (side) => {
        const armRoot = new BABYLON.TransformNode("arm_" + side, scene);
        armRoot.position.set(side * 0.72, 0.12, -0.05);
        armRoot.rotation.z = side * -1.05;
        armRoot.rotation.y = side * -0.22;
        armRoot.parent = snowman;

        const mainBranch = BABYLON.MeshBuilder.CreateCylinder("mainBranch_" + side, {
            height: 1.05,
            diameterTop: 0.045,
            diameterBottom: 0.085,
            tessellation: 12
        }, scene);
        mainBranch.position.y = 0.48;
        mainBranch.material = branchMat;
        mainBranch.parent = armRoot;

        const twig1 = BABYLON.MeshBuilder.CreateCylinder("twig1_" + side, {
            height: 0.36,
            diameterTop: 0.025,
            diameterBottom: 0.045,
            tessellation: 10
        }, scene);
        twig1.position.set(side * 0.12, 0.82, 0);
        twig1.rotation.z = side * -0.65;
        twig1.material = branchMat;
        twig1.parent = armRoot;

        const twig2 = BABYLON.MeshBuilder.CreateCylinder("twig2_" + side, {
            height: 0.3,
            diameterTop: 0.022,
            diameterBottom: 0.04,
            tessellation: 10
        }, scene);
        twig2.position.set(side * -0.1, 0.9, -0.04);
        twig2.rotation.z = side * 0.6;
        twig2.rotation.x = -0.3;
        twig2.material = branchMat;
        twig2.parent = armRoot;
    };
    createBranchArm(-1);
    createBranchArm(1);

    // 赤いバケツの帽子
    const bucketRoot = new BABYLON.TransformNode("bucketRoot", scene);
    bucketRoot.position.set(0.05, 1.82, 0.02);
    bucketRoot.rotation.set(0.1, 0, -0.16);
    bucketRoot.parent = snowman;

    const bucketBody = BABYLON.MeshBuilder.CreateCylinder("bucketBody", {
        height: 0.76,
        diameterTop: 0.7,
        diameterBottom: 0.94,
        tessellation: 32
    }, scene);
    bucketBody.material = bucketMat;
    bucketBody.parent = bucketRoot;

    const bucketRim = BABYLON.MeshBuilder.CreateTorus("bucketRim", {
        diameter: 0.95,
        thickness: 0.065,
        tessellation: 32
    }, scene);
    bucketRim.position.y = -0.36;
    bucketRim.material = bucketMat;
    bucketRim.parent = bucketRoot;

    const bucketBand = BABYLON.MeshBuilder.CreateTorus("bucketBand", {
        diameter: 0.79,
        thickness: 0.03,
        tessellation: 32
    }, scene);
    bucketBand.position.y = 0.14;
    bucketBand.material = metalMat;
    bucketBand.parent = bucketRoot;

    const bucketHandle = BABYLON.MeshBuilder.CreateTorus("bucketHandle", {
        diameter: 0.98,
        thickness: 0.026,
        tessellation: 32
    }, scene);
    bucketHandle.position.set(0, -0.26, -0.12);
    bucketHandle.rotation.x = 0.85;
    bucketHandle.material = metalMat;
    bucketHandle.parent = bucketRoot;

    // --- 舞う雪 ---
    const domeCenterY = 0.5;
    const domeRadius = 2.6;
    const snowBoundR = domeRadius - 0.22;
    const snowCount = 95;
    const flakes = [];

    const flakeTemplate = BABYLON.MeshBuilder.CreateSphere("snowFlake_0", {
        diameter: 0.07,
        segments: 6
    }, scene);
    flakeTemplate.material = flakeMat;

    const spawnInDome = (data, randomHeight) => {
        const y = randomHeight
            ? -0.82 + Math.random() * 3.65
            : 2.15 + Math.random() * 0.65;
        const dy = y - domeCenterY;
        const maxR = Math.sqrt(Math.max(0.05, snowBoundR * snowBoundR - dy * dy)) * 0.92;
        const r = Math.sqrt(Math.random()) * maxR;
        const angle = Math.random() * Math.PI * 2;
        data.baseX = Math.cos(angle) * r;
        data.baseZ = Math.sin(angle) * r;
        data.y = y;
        data.mesh.position.set(data.baseX, data.y, data.baseZ);
    };

    for (let i = 0; i < snowCount; i++) {
        const mesh = i === 0 ? flakeTemplate : flakeTemplate.createInstance("snowFlake_" + i);
        const s = 0.55 + Math.random() * 0.95;
        mesh.scaling.set(s, s, s);
        const data = {
            mesh,
            baseX: 0,
            baseZ: 0,
            y: 0,
            speed: 0.26 + Math.random() * 0.34,
            swayAmp: 0.08 + Math.random() * 0.14,
            swayFreq: 0.8 + Math.random() * 1.2,
            phase: Math.random() * Math.PI * 2
        };
        spawnInDome(data, true);
        flakes.push(data);
    }

    let elapsed = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
        elapsed += dt;

        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.y -= f.speed * dt;

            let x = f.baseX + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp;
            let z = f.baseZ + Math.cos(elapsed * f.swayFreq * 0.85 + f.phase) * f.swayAmp;

            const dy = f.y - domeCenterY;
            const horizR2 = x * x + z * z;
            const maxHorizR2 = snowBoundR * snowBoundR - dy * dy;

            if (f.y < -0.88 || maxHorizR2 <= 0.04) {
                spawnInDome(f, false);
            } else {
                if (horizR2 > maxHorizR2) {
                    const scale = Math.sqrt(maxHorizR2 / horizR2) * 0.95;
                    x *= scale;
                    z *= scale;
                }
                f.mesh.position.set(x, f.y, z);
            }
        }
    });

    // --- 透明なガラス球 ---
    const glassDome = BABYLON.MeshBuilder.CreateSphere("glassDome", {
        diameter: domeRadius * 2,
        segments: 48
    }, scene);
    glassDome.position.y = domeCenterY;

    const glassMat = new BABYLON.StandardMaterial("glassMat", scene);
    glassMat.diffuseColor = new BABYLON.Color3(0.8, 0.92, 1.0);
    glassMat.specularColor = new BABYLON.Color3(1.0, 1.0, 1.0);
    glassMat.specularPower = 160;
    glassMat.emissiveColor = new BABYLON.Color3(0.55, 0.72, 0.95);
    glassMat.alpha = 0.52;
    glassMat.backFaceCulling = true;

    glassMat.opacityFresnelParameters = new BABYLON.FresnelParameters();
    glassMat.opacityFresnelParameters.bias = 0.06;
    glassMat.opacityFresnelParameters.power = 3.0;
    glassMat.opacityFresnelParameters.leftColor = BABYLON.Color3.White();
    glassMat.opacityFresnelParameters.rightColor = new BABYLON.Color3(0.06, 0.06, 0.06);

    glassMat.emissiveFresnelParameters = new BABYLON.FresnelParameters();
    glassMat.emissiveFresnelParameters.bias = 0.08;
    glassMat.emissiveFresnelParameters.power = 3.5;
    glassMat.emissiveFresnelParameters.leftColor = new BABYLON.Color3(0.8, 0.9, 1.0);
    glassMat.emissiveFresnelParameters.rightColor = BABYLON.Color3.Black();

    glassDome.material = glassMat;

    return scene;
};
