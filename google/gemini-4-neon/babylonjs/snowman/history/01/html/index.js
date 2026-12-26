const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.65, 0.8, 0.95, 1);

    // カメラ・ライト
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.4,
        9,
        new BABYLON.Vector3(0, 1.8, 0),
        scene
    );
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0.4, 1, -0.5), scene);
    light.intensity = 1.0;

    // マテリアル
    const snowMat = new BABYLON.StandardMaterial("snowMat", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.95, 0.97, 1.0);
    snowMat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);

    const blackMat = new BABYLON.StandardMaterial("blackMat", scene);
    blackMat.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    const carrotMat = new BABYLON.StandardMaterial("carrotMat", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(1.0, 0.45, 0.05);

    const redMat = new BABYLON.StandardMaterial("redMat", scene);
    redMat.diffuseColor = new BABYLON.Color3(0.85, 0.1, 0.15);

    const woodMat = new BABYLON.StandardMaterial("woodMat", scene);
    woodMat.diffuseColor = new BABYLON.Color3(0.4, 0.24, 0.12);

    // 雪の地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 14, height: 14 }, scene);
    ground.material = snowMat;

    // 体（下の雪玉）
    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 2.0 }, scene);
    body.position.y = 1.0;
    body.material = snowMat;

    // 頭（上の雪玉）
    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.3 }, scene);
    head.position.y = 2.5;
    head.material = snowMat;

    // マフラー
    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", { diameter: 1.15, thickness: 0.22 }, scene);
    scarf.position.y = 1.98;
    scarf.material = redMat;

    // 目
    [-0.22, 0.22].forEach((x, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.14 }, scene);
        eye.position.set(x, 2.65, -0.58);
        eye.material = blackMat;
    });

    // 鼻（ニンジン）
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        { diameterTop: 0, diameterBottom: 0.18, height: 0.55 },
        scene
    );
    nose.position.set(0, 2.5, -0.82);
    nose.rotation.x = -Math.PI / 2;
    nose.material = carrotMat;

    // ボタン
    [
        [1.45, -0.89],
        [1.15, -0.99],
        [0.85, -0.99]
    ].forEach(([y, z], i) => {
        const button = BABYLON.MeshBuilder.CreateSphere("button" + i, { diameter: 0.14 }, scene);
        button.position.set(0, y, z);
        button.material = blackMat;
    });

    // 帽子（シルクハット）
    const hatBrim = BABYLON.MeshBuilder.CreateCylinder("hatBrim", { diameter: 1.4, height: 0.08 }, scene);
    hatBrim.position.y = 3.08;
    hatBrim.material = blackMat;

    const hatTop = BABYLON.MeshBuilder.CreateCylinder("hatTop", { diameter: 0.9, height: 0.7 }, scene);
    hatTop.position.y = 3.45;
    hatTop.material = blackMat;

    const hatBand = BABYLON.MeshBuilder.CreateCylinder("hatBand", { diameter: 0.93, height: 0.14 }, scene);
    hatBand.position.y = 3.18;
    hatBand.material = redMat;

    // 腕（枝）
    const leftArm = BABYLON.MeshBuilder.CreateCylinder("leftArm", { diameter: 0.08, height: 1.3 }, scene);
    leftArm.position.set(-1.15, 1.5, 0);
    leftArm.rotation.z = Math.PI / 3;
    leftArm.material = woodMat;

    const rightArm = BABYLON.MeshBuilder.CreateCylinder("rightArm", { diameter: 0.08, height: 1.3 }, scene);
    rightArm.position.set(1.15, 1.5, 0);
    rightArm.rotation.z = -Math.PI / 3;
    rightArm.material = woodMat;

    return scene;
};
