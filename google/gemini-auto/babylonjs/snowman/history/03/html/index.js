const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.06, 0.08, 0.14, 1.0);

    // 正方形の画面で顔がよく見え、全体が大きく収まる初期視点
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.25, 6.2, new BABYLON.Vector3(0, 0.45, 0), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.5;
    camera.upperRadiusLimit = 14.0;
    camera.wheelPrecision = 40;

    // ライティング設定
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.8;
    hemiLight.groundColor = new BABYLON.Color3(0.25, 0.25, 0.35);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.6, -1.2, 0.8), scene);
    dirLight.position = new BABYLON.Vector3(3, 6, -4);
    dirLight.intensity = 0.9;

    const rimLight = new BABYLON.PointLight("rimLight", new BABYLON.Vector3(2.5, 2.5, 2.5), scene);
    rimLight.intensity = 0.6;

    // マテリアル定義
    const woodMat = new BABYLON.StandardMaterial("woodMat", scene);
    woodMat.diffuseColor = new BABYLON.Color3(0.36, 0.19, 0.08);
    woodMat.specularColor = new BABYLON.Color3(0.15, 0.08, 0.04);

    const woodDarkMat = new BABYLON.StandardMaterial("woodDarkMat", scene);
    woodDarkMat.diffuseColor = new BABYLON.Color3(0.24, 0.12, 0.05);
    woodDarkMat.specularColor = new BABYLON.Color3(0.1, 0.05, 0.02);

    const snowMat = new BABYLON.StandardMaterial("snowMat", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.96, 0.98, 1.0);
    snowMat.emissiveColor = new BABYLON.Color3(0.12, 0.14, 0.18);
    snowMat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.25);

    const blackMat = new BABYLON.StandardMaterial("blackMat", scene);
    blackMat.diffuseColor = new BABYLON.Color3(0.05, 0.05, 0.06);
    blackMat.specularColor = new BABYLON.Color3(0.7, 0.7, 0.7);

    const carrotMat = new BABYLON.StandardMaterial("carrotMat", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(0.95, 0.4, 0.05);

    const bucketMat = new BABYLON.StandardMaterial("bucketMat", scene);
    bucketMat.diffuseColor = new BABYLON.Color3(0.82, 0.1, 0.12);
    bucketMat.specularColor = new BABYLON.Color3(0.4, 0.4, 0.4);

    const branchMat = new BABYLON.StandardMaterial("branchMat", scene);
    branchMat.diffuseColor = new BABYLON.Color3(0.28, 0.16, 0.07);

    const glassMat = new BABYLON.PBRMaterial("glassMat", scene);
    glassMat.albedoColor = new BABYLON.Color3(0.9, 0.96, 1.0);
    glassMat.metallic = 0.0;
    glassMat.roughness = 0.06;
    glassMat.alpha = 0.22;
    glassMat.indexOfRefraction = 1.5;
    glassMat.transparencyMode = BABYLON.PBRMaterial.PBRMATERIAL_ALPHABLEND;
    glassMat.backFaceCulling = true;

    // 1. 木の台座
    const baseGroup = new BABYLON.TransformNode("baseGroup", scene);

    const baseBottom = BABYLON.MeshBuilder.CreateCylinder("baseBottom", {
        height: 0.28,
        diameterTop: 3.1,
        diameterBottom: 3.3,
        tessellation: 48
    }, scene);
    baseBottom.position.y = -1.66;
    baseBottom.material = woodDarkMat;
    baseBottom.parent = baseGroup;

    const baseMid = BABYLON.MeshBuilder.CreateCylinder("baseMid", {
        height: 0.42,
        diameterTop: 2.75,
        diameterBottom: 3.05,
        tessellation: 48
    }, scene);
    baseMid.position.y = -1.31;
    baseMid.material = woodMat;
    baseMid.parent = baseGroup;

    const baseTop = BABYLON.MeshBuilder.CreateTorus("baseTop", {
        diameter: 2.65,
        thickness: 0.16,
        tessellation: 48
    }, scene);
    baseTop.position.y = -1.08;
    baseTop.material = woodDarkMat;
    baseTop.parent = baseGroup;

    // 2. ドーム底面の積もった雪
    const snowGround = BABYLON.MeshBuilder.CreateCylinder("snowGround", {
        height: 0.25,
        diameterTop: 2.65,
        diameterBottom: 2.5,
        tessellation: 48
    }, scene);
    snowGround.position.y = -0.98;
    snowGround.material = snowMat;

    const snowMound = BABYLON.MeshBuilder.CreateSphere("snowMound", {
        diameterX: 2.6,
        diameterY: 0.35,
        diameterZ: 2.6,
        segments: 32
    }, scene);
    snowMound.position.y = -0.88;
    snowMound.material = snowMat;

    // 3. 雪だるま本体
    const snowman = new BABYLON.TransformNode("snowman", scene);
    snowman.position.y = -0.85;

    // 体（下段）
    const body = BABYLON.MeshBuilder.CreateSphere("body", {
        diameterX: 1.45,
        diameterY: 1.32,
        diameterZ: 1.45,
        segments: 32
    }, scene);
    body.position.y = 0.55;
    body.material = snowMat;
    body.parent = snowman;

    // 頭（上段）
    const head = BABYLON.MeshBuilder.CreateSphere("head", {
        diameterX: 1.05,
        diameterY: 0.98,
        diameterZ: 1.05,
        segments: 32
    }, scene);
    head.position.y = 1.52;
    head.material = snowMat;
    head.parent = snowman;

    // 体のボタン
    for (let i = 0; i < 3; i++) {
        const btn = BABYLON.MeshBuilder.CreateSphere("btn" + i, { diameter: 0.11, segments: 16 }, scene);
        const angle = -0.18 + i * 0.26;
        btn.position.set(0, 0.58 + Math.sin(angle) * 0.65, -Math.cos(angle) * 0.71);
        btn.material = blackMat;
        btn.parent = snowman;
    }

    // 黒い目
    const leftEye = BABYLON.MeshBuilder.CreateSphere("leftEye", { diameter: 0.12, segments: 16 }, scene);
    leftEye.position.set(-0.2, 1.62, -0.47);
    leftEye.material = blackMat;
    leftEye.parent = snowman;

    const rightEye = BABYLON.MeshBuilder.CreateSphere("rightEye", { diameter: 0.12, segments: 16 }, scene);
    rightEye.position.set(0.2, 1.62, -0.47);
    rightEye.material = blackMat;
    rightEye.parent = snowman;

    // 口（小さな炭）
    for (let i = -2; i <= 2; i++) {
        const mouthDot = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.065, segments: 12 }, scene);
        const x = i * 0.095;
        const y = 1.35 + (i * i) * 0.014;
        mouthDot.position.set(x, y, -0.49 + Math.abs(i) * 0.02);
        mouthDot.material = blackMat;
        mouthDot.parent = snowman;
    }

    // にんじんの鼻（CreateCylinder の diameterTop: 0 で円錐を作成）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.42,
        diameterTop: 0,
        diameterBottom: 0.14,
        tessellation: 20
    }, scene);
    nose.rotation.x = -Math.PI / 2 + 0.08;
    nose.position.set(0, 1.5, -0.68);
    nose.material = carrotMat;
    nose.parent = snowman;

    // 赤いバケツの帽子
    const bucketGroup = new BABYLON.TransformNode("bucketGroup", scene);
    bucketGroup.position.set(0.08, 2.08, 0.03);
    bucketGroup.rotation.set(-0.12, 0, -0.18);
    bucketGroup.parent = snowman;

    const bucketBody = BABYLON.MeshBuilder.CreateCylinder("bucketBody", {
        height: 0.56,
        diameterTop: 0.52,
        diameterBottom: 0.68,
        tessellation: 32
    }, scene);
    bucketBody.material = bucketMat;
    bucketBody.parent = bucketGroup;

    const bucketRim = BABYLON.MeshBuilder.CreateTorus("bucketRim", {
        diameter: 0.69,
        thickness: 0.055,
        tessellation: 32
    }, scene);
    bucketRim.position.y = -0.26;
    bucketRim.material = bucketMat;
    bucketRim.parent = bucketGroup;

    const bucketHandle = BABYLON.MeshBuilder.CreateTorus("bucketHandle", {
        diameter: 0.66,
        thickness: 0.022,
        tessellation: 32
    }, scene);
    bucketHandle.rotation.x = Math.PI / 3.2;
    bucketHandle.position.y = -0.05;
    bucketHandle.material = blackMat;
    bucketHandle.parent = bucketGroup;

    // 枝の腕（左右）
    const createBranchArm = (side) => {
        const armRoot = new BABYLON.TransformNode("armRoot" + side, scene);
        armRoot.position.set(side * 0.65, 0.85, 0);
        armRoot.rotation.z = side * -0.45;
        armRoot.rotation.y = side * 0.25;
        armRoot.parent = snowman;

        const mainBranch = BABYLON.MeshBuilder.CreateCylinder("mainBranch" + side, {
            height: 0.95,
            diameterTop: 0.045,
            diameterBottom: 0.08,
            tessellation: 12
        }, scene);
        mainBranch.rotation.z = side * -Math.PI / 2;
        mainBranch.position.x = side * 0.45;
        mainBranch.material = branchMat;
        mainBranch.parent = armRoot;

        const twig1 = BABYLON.MeshBuilder.CreateCylinder("twig1_" + side, {
            height: 0.3,
            diameterTop: 0.025,
            diameterBottom: 0.045,
            tessellation: 10
        }, scene);
        twig1.position.set(side * 0.72, 0.1, 0.04);
        twig1.rotation.z = side * -0.85;
        twig1.rotation.x = 0.2;
        twig1.material = branchMat;
        twig1.parent = armRoot;

        const twig2 = BABYLON.MeshBuilder.CreateCylinder("twig2_" + side, {
            height: 0.26,
            diameterTop: 0.02,
            diameterBottom: 0.04,
            tessellation: 10
        }, scene);
        twig2.position.set(side * 0.8, -0.08, -0.04);
        twig2.rotation.z = side * -2.1;
        twig2.material = branchMat;
        twig2.parent = armRoot;
    };

    createBranchArm(-1);
    createBranchArm(1);

    // 4. 舞う雪（ガラス球の内部に留まるよう球面制約付き）
    const domeCenterY = 0.55;
    const domeRadius = 1.92;
    const snowCount = 130;
    const snowflakes = [];

    const flakeBase = BABYLON.MeshBuilder.CreateSphere("flakeBase", { diameter: 0.055, segments: 8 }, scene);
    flakeBase.material = snowMat;
    flakeBase.isVisible = false;

    for (let i = 0; i < snowCount; i++) {
        const flake = flakeBase.createInstance("flake" + i);
        const r = Math.cbrt(Math.random()) * (domeRadius - 0.15);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = domeCenterY + r * Math.cos(phi);
        const z = r * Math.sin(phi) * Math.sin(theta);

        flake.position.set(x, Math.max(y, -0.75), z);
        const scale = 0.55 + Math.random() * 0.85;
        flake.scaling.setAll(scale);

        snowflakes.push({
            mesh: flake,
            speedY: 0.005 + Math.random() * 0.008,
            phase: Math.random() * Math.PI * 2,
            swayAmp: 0.003 + Math.random() * 0.005
        });
    }

    // 5. 透明なガラス球
    const glassSphere = BABYLON.MeshBuilder.CreateSphere("glassSphere", {
        diameter: domeRadius * 2,
        segments: 48
    }, scene);
    glassSphere.position.y = domeCenterY;
    glassSphere.material = glassMat;

    // ガラス表面のハイライト用インナーリム
    const innerRim = BABYLON.MeshBuilder.CreateTorus("innerRim", {
        diameter: 2.68,
        thickness: 0.06,
        tessellation: 48
    }, scene);
    innerRim.position.y = -0.96;
    innerRim.material = glassMat;

    // 雪のアニメーション更新
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        time += 0.02;
        for (let i = 0; i < snowflakes.length; i++) {
            const f = snowflakes[i];
            const m = f.mesh;

            m.position.y -= f.speedY;
            m.position.x += Math.sin(time + f.phase) * f.swayAmp;
            m.position.z += Math.cos(time * 0.9 + f.phase) * f.swayAmp;

            const dy = m.position.y - domeCenterY;
            const distSq = m.position.x * m.position.x + dy * dy + m.position.z * m.position.z;
            const maxR = domeRadius - 0.14;

            // 底面に落ちるか球の外周に近づいたら上部へ再配置
            if (m.position.y < -0.78 || distSq > maxR * maxR) {
                const r = Math.sqrt(Math.random()) * 1.35;
                const angle = Math.random() * Math.PI * 2;
                m.position.x = Math.cos(angle) * r;
                m.position.z = Math.sin(angle) * r;
                const maxH = Math.sqrt(Math.max(0.01, maxR * maxR - r * r));
                m.position.y = domeCenterY + maxH * (0.4 + Math.random() * 0.55);
            }
        }
    });

    return scene;
};
