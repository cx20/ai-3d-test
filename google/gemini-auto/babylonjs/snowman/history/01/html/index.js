const createScene = function () {
    const scene = new BABYLON.Scene(engine);

    // カメラとライト
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 4,
        Math.PI / 3,
        10,
        new BABYLON.Vector3(0, 1.8, 0),
        scene
    );
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.9;

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-1, -2, -1), scene);
    dirLight.position = new BABYLON.Vector3(5, 10, 5);
    dirLight.intensity = 0.6;

    // マテリアル
    const snowMat = new BABYLON.StandardMaterial("snowMat", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.96, 0.98, 1.0);
    snowMat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.25);

    const coalMat = new BABYLON.StandardMaterial("coalMat", scene);
    coalMat.diffuseColor = new BABYLON.Color3(0.12, 0.12, 0.14);

    const carrotMat = new BABYLON.StandardMaterial("carrotMat", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(0.95, 0.42, 0.08);

    const woodMat = new BABYLON.StandardMaterial("woodMat", scene);
    woodMat.diffuseColor = new BABYLON.Color3(0.35, 0.2, 0.1);

    const hatMat = new BABYLON.StandardMaterial("hatMat", scene);
    hatMat.diffuseColor = new BABYLON.Color3(0.15, 0.15, 0.2);

    const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.88, 0.93, 0.98);

    // 地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 20, height: 20 }, scene);
    ground.material = groundMat;

    // 雪だるまのルート
    const snowman = new BABYLON.TransformNode("snowman", scene);

    // 胴体（下・中）と頭（上）
    const bottomBody = BABYLON.MeshBuilder.CreateSphere("bottomBody", { diameter: 2.2, segments: 24 }, scene);
    bottomBody.position.y = 1.1;
    bottomBody.material = snowMat;
    bottomBody.parent = snowman;

    const midBody = BABYLON.MeshBuilder.CreateSphere("midBody", { diameter: 1.55, segments: 24 }, scene);
    midBody.position.y = 2.65;
    midBody.material = snowMat;
    midBody.parent = snowman;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.05, segments: 24 }, scene);
    head.position.y = 3.75;
    head.material = snowMat;
    head.parent = snowman;

    // 目
    const leftEye = BABYLON.MeshBuilder.CreateSphere("leftEye", { diameter: 0.11 }, scene);
    leftEye.position = new BABYLON.Vector3(-0.2, 3.88, 0.46);
    leftEye.material = coalMat;
    leftEye.parent = snowman;

    const rightEye = leftEye.clone("rightEye");
    rightEye.position.x = 0.2;
    rightEye.parent = snowman;

    // 鼻（にんじん）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.55,
        diameterTop: 0.02,
        diameterBottom: 0.14,
        tessellation: 12
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position = new BABYLON.Vector3(0, 3.72, 0.72);
    nose.material = carrotMat;
    nose.parent = snowman;

    // ボタン
    [2.95, 2.65, 2.35].forEach((y, i) => {
        const button = BABYLON.MeshBuilder.CreateSphere(`button_${i}`, { diameter: 0.12 }, scene);
        button.position = new BABYLON.Vector3(0, y, 0.74);
        button.material = coalMat;
        button.parent = snowman;
    });

    // 腕（枝）
    [-1, 1].forEach((dir) => {
        const arm = BABYLON.MeshBuilder.CreateCylinder(`arm_${dir}`, {
            height: 1.35,
            diameter: 0.09
        }, scene);
        arm.position = new BABYLON.Vector3(dir * 1.15, 2.9, 0);
        arm.rotation.z = dir * (Math.PI / 2.6);
        arm.material = woodMat;
        arm.parent = snowman;
    });

    // 帽子
    const brim = BABYLON.MeshBuilder.CreateCylinder("hatBrim", {
        height: 0.08,
        diameter: 1.35,
        tessellation: 24
    }, scene);
    brim.position.y = 4.22;
    brim.material = hatMat;
    brim.parent = snowman;

    const crown = BABYLON.MeshBuilder.CreateCylinder("hatCrown", {
        height: 0.65,
        diameter: 0.85,
        tessellation: 24
    }, scene);
    crown.position.y = 4.55;
    crown.material = hatMat;
    crown.parent = snowman;

    // 影の設定
    const shadowGenerator = new BABYLON.ShadowGenerator(1024, dirLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    snowman.getChildMeshes().forEach((mesh) => {
        shadowGenerator.addShadowCaster(mesh);
        mesh.receiveShadows = true;
    });
    ground.receiveShadows = true;

    return scene;
};
