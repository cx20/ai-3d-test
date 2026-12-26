const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1);

    // カメラ・ライト
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI * 0.25,
        Math.PI * 0.35,
        5.5,
        new BABYLON.Vector3(0, 1.0, 0),
        scene
    );
    camera.attachControl(canvas, true);

    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.85;

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.6, -1, -0.5), scene);
    dirLight.position = new BABYLON.Vector3(4, 6, 4);
    dirLight.intensity = 0.9;

    // 地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 10, height: 10 }, scene);
    const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.88, 0.9, 0.93);
    ground.material = groundMat;

    // 猫のルート
    const cat = new BABYLON.TransformNode("cat", scene);

    // マテリアル
    const furMat = new BABYLON.StandardMaterial("furMat", scene);
    furMat.diffuseColor = new BABYLON.Color3(0.95, 0.62, 0.28); // 茶トラ風
    furMat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);

    const accentMat = new BABYLON.StandardMaterial("accentMat", scene);
    accentMat.diffuseColor = new BABYLON.Color3(0.98, 0.96, 0.93); // 白系（胸・足先・しっぽ先）

    const pinkMat = new BABYLON.StandardMaterial("pinkMat", scene);
    pinkMat.diffuseColor = new BABYLON.Color3(0.95, 0.55, 0.65);

    const darkMat = new BABYLON.StandardMaterial("darkMat", scene);
    darkMat.diffuseColor = new BABYLON.Color3(0.12, 0.12, 0.15);

    // 胴体
    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameterX: 1.05, diameterY: 0.95, diameterZ: 1.75, segments: 24 }, scene);
    body.position = new BABYLON.Vector3(0, 0.95, 0);
    body.material = furMat;
    body.parent = cat;

    // 胸の白いパッチ
    const chest = BABYLON.MeshBuilder.CreateSphere("chest", { diameterX: 0.72, diameterY: 0.72, diameterZ: 0.6, segments: 16 }, scene);
    chest.position = new BABYLON.Vector3(0, 0.88, 0.68);
    chest.material = accentMat;
    chest.parent = cat;

    // 頭グループ
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position = new BABYLON.Vector3(0, 1.62, 0.72);
    headPivot.parent = cat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 0.92, segments: 24 }, scene);
    head.scaling = new BABYLON.Vector3(1.08, 0.95, 1.0);
    head.material = furMat;
    head.parent = headPivot;

    // 耳（左右）
    const createEar = (name, side) => {
        const ear = BABYLON.MeshBuilder.CreateCylinder(name, { diameterTop: 0.02, diameterBottom: 0.36, height: 0.45, tessellation: 3 }, scene);
        ear.position = new BABYLON.Vector3(side * 0.28, 0.46, -0.02);
        ear.rotation = new BABYLON.Vector3(-0.1, side * 0.15, -side * 0.25);
        ear.material = furMat;
        ear.parent = headPivot;

        const inner = BABYLON.MeshBuilder.CreateCylinder(name + "Inner", { diameterTop: 0.01, diameterBottom: 0.2, height: 0.32, tessellation: 3 }, scene);
        inner.position = new BABYLON.Vector3(0, -0.02, 0.07);
        inner.scaling = new BABYLON.Vector3(0.8, 0.9, 0.4);
        inner.material = pinkMat;
        inner.parent = ear;
    };
    createEar("earL", -1);
    createEar("earR", 1);

    // 目・鼻・口元
    const createEye = (name, side) => {
        const eye = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.14, segments: 12 }, scene);
        eye.position = new BABYLON.Vector3(side * 0.19, 0.07, 0.41);
        eye.scaling = new BABYLON.Vector3(1.0, 1.15, 0.55);
        eye.material = darkMat;
        eye.parent = headPivot;

        const glint = BABYLON.MeshBuilder.CreateSphere(name + "Glint", { diameter: 0.04, segments: 8 }, scene);
        glint.position = new BABYLON.Vector3(side * 0.03, 0.03, 0.05);
        glint.material = accentMat;
        glint.parent = eye;
    };
    createEye("eyeL", -1);
    createEye("eyeR", 1);

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", { diameterTop: 0.09, diameterBottom: 0.02, height: 0.08, tessellation: 3 }, scene);
    nose.position = new BABYLON.Vector3(0, -0.03, 0.47);
    nose.rotation.x = Math.PI;
    nose.material = pinkMat;
    nose.parent = headPivot;

    // ひげ（左右各3本）
    const createWhiskers = (side) => {
        for (let i = 0; i < 3; i++) {
            const pts = [
                new BABYLON.Vector3(side * 0.14, -0.05 - i * 0.04, 0.42),
                new BABYLON.Vector3(side * 0.56, -0.02 - i * 0.07, 0.34)
            ];
            const whisker = BABYLON.MeshBuilder.CreateTube("whisker" + side + "_" + i, { path: pts, radius: 0.008 }, scene);
            whisker.material = accentMat;
            whisker.parent = headPivot;
        }
    };
    createWhiskers(-1);
    createWhiskers(1);

    // 脚（4本 + 白い靴下）
    const legSpecs = [
        { name: "legFL", x: -0.32, z: 0.52 },
        { name: "legFR", x: 0.32, z: 0.52 },
        { name: "legBL", x: -0.32, z: -0.52 },
        { name: "legBR", x: 0.32, z: -0.52 }
    ];
    const legs = legSpecs.map((spec) => {
        const pivot = new BABYLON.TransformNode(spec.name + "Pivot", scene);
        pivot.position = new BABYLON.Vector3(spec.x, 0.62, spec.z);
        pivot.parent = cat;

        const leg = BABYLON.MeshBuilder.CreateCylinder(spec.name, { diameter: 0.24, height: 0.62, tessellation: 14 }, scene);
        leg.position.y = -0.31;
        leg.material = furMat;
        leg.parent = pivot;

        const paw = BABYLON.MeshBuilder.CreateSphere(spec.name + "Paw", { diameterX: 0.26, diameterY: 0.18, diameterZ: 0.32 }, scene);
        paw.position = new BABYLON.Vector3(0, -0.56, 0.04);
        paw.material = accentMat;
        paw.parent = pivot;

        return pivot;
    });

    // しっぽ（ピボットで揺らす）
    const tailPivot = new BABYLON.TransformNode("tailPivot", scene);
    tailPivot.position = new BABYLON.Vector3(0, 1.15, -0.82);
    tailPivot.parent = cat;

    const tail = BABYLON.MeshBuilder.CreateCylinder("tail", { diameterTop: 0.11, diameterBottom: 0.18, height: 1.1, tessellation: 14 }, scene);
    tail.position = new BABYLON.Vector3(0, 0.42, -0.32);
    tail.rotation.x = -0.65;
    tail.material = furMat;
    tail.parent = tailPivot;

    const tailTip = BABYLON.MeshBuilder.CreateSphere("tailTip", { diameter: 0.22 }, scene);
    tailTip.position = new BABYLON.Vector3(0, 0.96, -0.68);
    tailTip.material = accentMat;
    tailTip.parent = tailPivot;

    // 軽いアニメーション（しっぽ・呼吸・首の傾げ）
    let t = 0;
    scene.onBeforeRenderObservable.add(() => {
        t += scene.getEngine().getDeltaTime() * 0.002;
        tailPivot.rotation.y = Math.sin(t * 2.2) * 0.35;
        headPivot.rotation.z = Math.sin(t * 0.9) * 0.08;
        body.scaling.y = 1 + Math.sin(t * 1.5) * 0.02;

        // 脚はごくわずかなアイドル揺れ（必要に応じて歩行回転に変更可能）
        legs[0].rotation.x = Math.sin(t * 1.2) * 0.03;
        legs[3].rotation.x = Math.sin(t * 1.2) * 0.03;
    });

    return scene;
};
