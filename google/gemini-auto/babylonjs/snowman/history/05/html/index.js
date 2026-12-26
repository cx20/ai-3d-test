const createScene = function () {
    const scene = new BABYLON.Scene(engine);

    // 朝の澄んだ空の色と霧の設定
    scene.clearColor = new BABYLON.Color4(0.76, 0.87, 0.97, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.76, 0.87, 0.97);
    scene.fogDensity = 0.015;

    // カメラ設定：正方形の画面で顔がよく見え、全体が大きく収まる初期視点
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.12, // わずかに斜め正面から
        Math.PI / 2 - 0.08,  // 目線より少し上からの角度
        6.8,                 // 全体がフレームいっぱいに収まる距離
        new BABYLON.Vector3(-0.1, 1.45, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.wheelPrecision = 40;
    camera.lowerRadiusLimit = 3.0;
    camera.upperRadiusLimit = 18.0;
    camera.upperBetaLimit = Math.PI / 2 - 0.03; // 地面の下に潜り込まないように制限

    // ライティング：朝の低い太陽の斜光と環境光
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.65;
    hemiLight.diffuse = new BABYLON.Color3(0.88, 0.93, 1.0);
    hemiLight.groundColor = new BABYLON.Color3(0.65, 0.72, 0.82);

    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(0.7, -0.45, 0.55), scene);
    sunLight.position = new BABYLON.Vector3(-12, 8, -10);
    sunLight.intensity = 1.25;
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.92, 0.80);

    // シャドウジェネレーター
    const shadowGenerator = new BABYLON.ShadowGenerator(1024, sunLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 16;

    // マテリアル定義
    const snowMat = new BABYLON.StandardMaterial("snowMat", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.97, 0.98, 1.0);
    snowMat.specularColor = new BABYLON.Color3(0.18, 0.2, 0.25);
    snowMat.roughness = 0.7;

    const blackEyeMat = new BABYLON.StandardMaterial("blackEyeMat", scene);
    blackEyeMat.diffuseColor = new BABYLON.Color3(0.08, 0.08, 0.1);
    blackEyeMat.specularColor = new BABYLON.Color3(0.6, 0.6, 0.6);

    const redEyeMat = new BABYLON.StandardMaterial("redEyeMat", scene);
    redEyeMat.diffuseColor = new BABYLON.Color3(0.82, 0.08, 0.12);
    redEyeMat.specularColor = new BABYLON.Color3(0.7, 0.4, 0.4);

    const carrotMat = new BABYLON.StandardMaterial("carrotMat", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(0.95, 0.42, 0.06);
    carrotMat.specularColor = new BABYLON.Color3(0.15, 0.1, 0.05);

    const branchMat = new BABYLON.StandardMaterial("branchMat", scene);
    branchMat.diffuseColor = new BABYLON.Color3(0.32, 0.20, 0.11);
    branchMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);

    const leafMat = new BABYLON.StandardMaterial("leafMat", scene);
    leafMat.diffuseColor = new BABYLON.Color3(0.18, 0.48, 0.16);
    leafMat.specularColor = new BABYLON.Color3(0.1, 0.15, 0.1);

    const scarfRedMat = new BABYLON.StandardMaterial("scarfRedMat", scene);
    scarfRedMat.diffuseColor = new BABYLON.Color3(0.80, 0.16, 0.20);

    const scarfBlueMat = new BABYLON.StandardMaterial("scarfBlueMat", scene);
    scarfBlueMat.diffuseColor = new BABYLON.Color3(0.18, 0.45, 0.72);

    const hatMat = new BABYLON.StandardMaterial("hatMat", scene);
    hatMat.diffuseColor = new BABYLON.Color3(0.18, 0.20, 0.24);

    // 地面（雪原）
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 80, height: 80, subdivisions: 2 }, scene);
    ground.material = snowMat;
    ground.receiveShadows = true;

    // 遠景の雪山（立体形状で奥行きを演出）
    const moundConfigs = [
        { x: -12, z: 18, r: 9, h: 4.5 },
        { x: 0, z: 22, r: 12, h: 6.0 },
        { x: 14, z: 19, r: 10, h: 5.0 },
        { x: -22, z: 12, r: 8, h: 3.5 },
        { x: 22, z: 14, r: 9, h: 4.0 }
    ];
    moundConfigs.forEach((cfg, idx) => {
        const mound = BABYLON.MeshBuilder.CreateSphere("mound" + idx, { diameter: cfg.r * 2, segments: 24 }, scene);
        mound.scaling.y = cfg.h / cfg.r;
        mound.position = new BABYLON.Vector3(cfg.x, 0, cfg.z);
        mound.material = snowMat;
        mound.receiveShadows = true;
    });

    // メッシュに影を登録するヘルパー
    const registerShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh);
        mesh.receiveShadows = true;
    };

    // ==========================================
    // 1. 背の高い親の雪だるま
    // ==========================================
    const parentRoot = new BABYLON.TransformNode("parentRoot", scene);
    parentRoot.position = new BABYLON.Vector3(-0.75, 0, 0.1);
    parentRoot.rotation.y = -0.22; // 子の方へ少し寄り添う向き

    // 胴体（下段・中段）と頭（上段）
    const pBottom = BABYLON.MeshBuilder.CreateSphere("pBottom", { diameter: 1.7, segments: 32 }, scene);
    pBottom.scaling.y = 0.92;
    pBottom.position.y = 0.75;
    pBottom.material = snowMat;
    pBottom.parent = parentRoot;
    registerShadow(pBottom);

    const pMiddle = BABYLON.MeshBuilder.CreateSphere("pMiddle", { diameter: 1.25, segments: 32 }, scene);
    pMiddle.scaling.y = 0.95;
    pMiddle.position.y = 1.92;
    pMiddle.material = snowMat;
    pMiddle.parent = parentRoot;
    registerShadow(pMiddle);

    const pHead = BABYLON.MeshBuilder.CreateSphere("pHead", { diameter: 0.92, segments: 32 }, scene);
    pHead.position.y = 2.82;
    pHead.material = snowMat;
    pHead.parent = parentRoot;
    registerShadow(pHead);

    // 親の黒い目
    [-1, 1].forEach((side, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("pEye" + i, { diameter: 0.095, segments: 16 }, scene);
        eye.position = new BABYLON.Vector3(side * 0.17, 2.90, -0.43);
        eye.material = blackEyeMat;
        eye.parent = parentRoot;
    });

    // 親のにんじんの鼻（円錐：diameterTop: 0）
    const pNose = BABYLON.MeshBuilder.CreateCylinder("pNose", {
        height: 0.38,
        diameterTop: 0,
        diameterBottom: 0.11,
        tessellation: 20
    }, scene);
    pNose.rotation.x = -Math.PI / 2 + 0.06;
    pNose.position = new BABYLON.Vector3(0, 2.80, -0.60);
    pNose.material = carrotMat;
    pNose.parent = parentRoot;
    registerShadow(pNose);

    // 親のボタン（炭）
    [2.10, 1.85, 1.60].forEach((yPos, i) => {
        const btn = BABYLON.MeshBuilder.CreateSphere("pBtn" + i, { diameter: 0.09, segments: 12 }, scene);
        const zOffset = Math.sqrt(Math.max(0, 0.625 * 0.625 - Math.pow(yPos - 1.92, 2))) - 0.01;
        btn.position = new BABYLON.Vector3(0, yPos, -zOffset);
        btn.material = blackEyeMat;
        btn.parent = parentRoot;
    });

    // 親のマフラー
    const pScarf = BABYLON.MeshBuilder.CreateTorus("pScarf", { diameter: 0.86, thickness: 0.14, tessellation: 32 }, scene);
    pScarf.position.y = 2.42;
    pScarf.material = scarfRedMat;
    pScarf.parent = parentRoot;
    registerShadow(pScarf);

    const pScarfTail = BABYLON.MeshBuilder.CreateBox("pScarfTail", { width: 0.16, height: 0.55, depth: 0.06 }, scene);
    pScarfTail.position = new BABYLON.Vector3(-0.28, 2.15, -0.42);
    pScarfTail.rotation.z = -0.15;
    pScarfTail.rotation.x = -0.15;
    pScarfTail.material = scarfRedMat;
    pScarfTail.parent = parentRoot;
    registerShadow(pScarfTail);

    // 親のバケツ帽子（円錐台）
    const pHat = BABYLON.MeshBuilder.CreateCylinder("pHat", {
        height: 0.36,
        diameterTop: 0.44,
        diameterBottom: 0.58,
        tessellation: 24
    }, scene);
    pHat.position = new BABYLON.Vector3(-0.08, 3.35, 0.02);
    pHat.rotation.z = 0.16;
    pHat.material = hatMat;
    pHat.parent = parentRoot;
    registerShadow(pHat);

    // 親の枝の腕（左腕は外側へ、右腕は子の方へ優しく伸ばす）
    const pLeftArm = BABYLON.MeshBuilder.CreateCylinder("pLeftArm", {
        height: 0.95,
        diameterTop: 0.035,
        diameterBottom: 0.065,
        tessellation: 12
    }, scene);
    pLeftArm.position = new BABYLON.Vector3(-0.92, 2.12, -0.05);
    pLeftArm.rotation.z = 1.05;
    pLeftArm.rotation.y = -0.2;
    pLeftArm.material = branchMat;
    pLeftArm.parent = parentRoot;
    registerShadow(pLeftArm);

    const pLeftTwig = BABYLON.MeshBuilder.CreateCylinder("pLeftTwig", {
        height: 0.28,
        diameterTop: 0.02,
        diameterBottom: 0.035,
        tessellation: 10
    }, scene);
    pLeftTwig.position = new BABYLON.Vector3(-1.20, 2.33, -0.08);
    pLeftTwig.rotation.z = 0.45;
    pLeftTwig.material = branchMat;
    pLeftTwig.parent = parentRoot;
    registerShadow(pLeftTwig);

    const pRightArm = BABYLON.MeshBuilder.CreateCylinder("pRightArm", {
        height: 0.85,
        diameterTop: 0.035,
        diameterBottom: 0.065,
        tessellation: 12
    }, scene);
    pRightArm.position = new BABYLON.Vector3(0.85, 1.95, -0.15);
    pRightArm.rotation.z = -1.25;
    pRightArm.rotation.y = 0.35;
    pRightArm.material = branchMat;
    pRightArm.parent = parentRoot;
    registerShadow(pRightArm);

    // ==========================================
    // 2. 小さな子の雪だるま
    // ==========================================
    const childRoot = new BABYLON.TransformNode("childRoot", scene);
    childRoot.position = new BABYLON.Vector3(0.62, 0, -0.05);
    childRoot.rotation.y = 0.25; // 親に寄り添いながら正面を向く

    // 胴体と頭
    const cBottom = BABYLON.MeshBuilder.CreateSphere("cBottom", { diameter: 1.15, segments: 32 }, scene);
    cBottom.scaling.y = 0.92;
    cBottom.position.y = 0.50;
    cBottom.material = snowMat;
    cBottom.parent = childRoot;
    registerShadow(cBottom);

    const cHead = BABYLON.MeshBuilder.CreateSphere("cHead", { diameter: 0.82, segments: 32 }, scene);
    cHead.position.y = 1.32;
    cHead.material = snowMat;
    cHead.parent = childRoot;
    registerShadow(cHead);

    // 子の黒い目（少し大きめで愛らしく）
    [-1, 1].forEach((side, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("cEye" + i, { diameter: 0.09, segments: 16 }, scene);
        eye.position = new BABYLON.Vector3(side * 0.15, 1.38, -0.38);
        eye.material = blackEyeMat;
        eye.parent = childRoot;
    });

    // 子のにんじんの鼻（円錐：diameterTop: 0）
    const cNose = BABYLON.MeshBuilder.CreateCylinder("cNose", {
        height: 0.28,
        diameterTop: 0,
        diameterBottom: 0.09,
        tessellation: 20
    }, scene);
    cNose.rotation.x = -Math.PI / 2 - 0.05; // 少し上向き
    cNose.position = new BABYLON.Vector3(0, 1.29, -0.51);
    cNose.material = carrotMat;
    cNose.parent = childRoot;
    registerShadow(cNose);

    // 子のマフラー
    const cScarf = BABYLON.MeshBuilder.CreateTorus("cScarf", { diameter: 0.74, thickness: 0.12, tessellation: 32 }, scene);
    cScarf.position.y = 0.98;
    cScarf.material = scarfBlueMat;
    cScarf.parent = childRoot;
    registerShadow(cScarf);

    // 子の枝の腕（左右に元気に広げる）
    [-1, 1].forEach((side, i) => {
        const arm = BABYLON.MeshBuilder.CreateCylinder("cArm" + i, {
            height: 0.62,
            diameterTop: 0.025,
            diameterBottom: 0.05,
            tessellation: 12
        }, scene);
        arm.position = new BABYLON.Vector3(side * 0.65, 0.78, -0.05);
        arm.rotation.z = -side * 0.95;
        arm.material = branchMat;
        arm.parent = childRoot;
        registerShadow(arm);

        const twig = BABYLON.MeshBuilder.CreateCylinder("cTwig" + i, {
            height: 0.20,
            diameterTop: 0.015,
            diameterBottom: 0.025,
            tessellation: 10
        }, scene);
        twig.position = new BABYLON.Vector3(side * 0.84, 0.92, -0.05);
        twig.rotation.z = -side * 0.35;
        twig.material = branchMat;
        twig.parent = childRoot;
        registerShadow(twig);
    });

    // ==========================================
    // 3. 足元の赤い目の雪うさぎ
    // ==========================================
    const rabbitRoot = new BABYLON.TransformNode("rabbitRoot", scene);
    rabbitRoot.position = new BABYLON.Vector3(0.12, 0, -1.05);
    rabbitRoot.rotation.y = -0.32;

    // 胴体（丸みのある楕円体）
    const rBody = BABYLON.MeshBuilder.CreateSphere("rBody", { diameter: 0.46, segments: 24 }, scene);
    rBody.scaling = new BABYLON.Vector3(0.95, 0.85, 1.25);
    rBody.position.y = 0.18;
    rBody.material = snowMat;
    rBody.parent = rabbitRoot;
    registerShadow(rBody);

    // 尻尾
    const rTail = BABYLON.MeshBuilder.CreateSphere("rTail", { diameter: 0.13, segments: 16 }, scene);
    rTail.position = new BABYLON.Vector3(0, 0.16, 0.28);
    rTail.material = snowMat;
    rTail.parent = rabbitRoot;
    registerShadow(rTail);

    // 赤い目（南天の実）
    [-1, 1].forEach((side, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("rEye" + i, { diameter: 0.048, segments: 16 }, scene);
        eye.position = new BABYLON.Vector3(side * 0.14, 0.23, -0.20);
        eye.material = redEyeMat;
        eye.parent = rabbitRoot;
    });

    // 緑の葉っぱの耳（2枚）
    [-1, 1].forEach((side, i) => {
        const ear = BABYLON.MeshBuilder.CreateSphere("rEar" + i, { diameter: 0.24, segments: 16 }, scene);
        ear.scaling = new BABYLON.Vector3(0.38, 0.08, 1.0);
        ear.position = new BABYLON.Vector3(side * 0.07, 0.37, 0.03);
        ear.rotation.x = 0.28;
        ear.rotation.y = side * 0.25;
        ear.rotation.z = -side * 0.18;
        ear.material = leafMat;
        ear.parent = rabbitRoot;
        registerShadow(ear);
    });

    return scene;
};
