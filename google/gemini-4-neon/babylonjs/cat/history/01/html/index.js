const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.93, 0.95, 0.98, 1.0);

    // カメラ
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 2 - 0.5,
        Math.PI / 2.4,
        7.5,
        new BABYLON.Vector3(0, 1.3, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 15;

    // ライト
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.85;

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-1, -2, -1), scene);
    dirLight.position = new BABYLON.Vector3(4, 8, 4);
    dirLight.intensity = 0.7;

    const shadowGenerator = new BABYLON.ShadowGenerator(1024, dirLight);
    shadowGenerator.useBlurExponentialShadowMap = true;

    // マテリアル生成ヘルパー
    const createMat = (name, r, g, b, specular = 0.15) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = new BABYLON.Color3(r, g, b);
        mat.specularColor = new BABYLON.Color3(specular, specular, specular);
        return mat;
    };

    const furMat = createMat("furMat", 0.95, 0.68, 0.35);
    const bellyMat = createMat("bellyMat", 0.98, 0.94, 0.88);
    const pinkMat = createMat("pinkMat", 0.95, 0.62, 0.68);
    const darkMat = createMat("darkMat", 0.12, 0.12, 0.14, 0.6);
    const whiteMat = createMat("whiteMat", 1.0, 1.0, 1.0, 0.8);
    const collarMat = createMat("collarMat", 0.85, 0.2, 0.22);
    const bellMat = createMat("bellMat", 0.95, 0.8, 0.2, 0.8);
    const groundMat = createMat("groundMat", 0.85, 0.88, 0.82, 0.05);

    // 地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 12, height: 12 }, scene);
    ground.material = groundMat;
    ground.receiveShadows = true;

    // 猫のルートノード
    const cat = new BABYLON.TransformNode("cat", scene);

    const addShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh);
        return mesh;
    };

    // 胴体
    const body = addShadow(BABYLON.MeshBuilder.CreateSphere("body", {
        diameterX: 1.5,
        diameterY: 1.85,
        diameterZ: 1.55
    }, scene));
    body.position = new BABYLON.Vector3(0, 1.0, -0.1);
    body.rotation.x = -0.15;
    body.material = furMat;
    body.parent = cat;

    // お腹の模様
    const belly = BABYLON.MeshBuilder.CreateSphere("belly", {
        diameterX: 1.05,
        diameterY: 1.3,
        diameterZ: 0.7
    }, scene);
    belly.position = new BABYLON.Vector3(0, 0.95, 0.42);
    belly.rotation.x = -0.15;
    belly.material = bellyMat;
    belly.parent = cat;

    // 頭ノード（アニメーション用）
    const headNode = new BABYLON.TransformNode("headNode", scene);
    headNode.position = new BABYLON.Vector3(0, 2.25, 0.25);
    headNode.parent = cat;

    const head = addShadow(BABYLON.MeshBuilder.CreateSphere("head", {
        diameterX: 1.55,
        diameterY: 1.35,
        diameterZ: 1.4
    }, scene));
    head.material = furMat;
    head.parent = headNode;

    // 耳（左右）
    [-1, 1].forEach((side, idx) => {
        const ear = addShadow(BABYLON.MeshBuilder.CreateCylinder(`ear_${idx}`, {
            diameterTop: 0.04,
            diameterBottom: 0.52,
            height: 0.65,
            tessellation: 16
        }, scene));
        ear.scaling.z = 0.45;
        ear.position = new BABYLON.Vector3(side * 0.48, 0.68, -0.05);
        ear.rotation = new BABYLON.Vector3(0.1, 0, -side * 0.35);
        ear.material = furMat;
        ear.parent = headNode;

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(`innerEar_${idx}`, {
            diameterTop: 0.02,
            diameterBottom: 0.32,
            height: 0.45,
            tessellation: 16
        }, scene);
        innerEar.scaling.z = 0.35;
        innerEar.position = new BABYLON.Vector3(side * 0.48, 0.64, 0.03);
        innerEar.rotation = ear.rotation.clone();
        innerEar.material = pinkMat;
        innerEar.parent = headNode;
    });

    // 目・ハイライト（左右）
    [-1, 1].forEach((side, idx) => {
        const eye = BABYLON.MeshBuilder.CreateSphere(`eye_${idx}`, { diameter: 0.24 }, scene);
        eye.position = new BABYLON.Vector3(side * 0.32, 0.1, 0.58);
        eye.material = darkMat;
        eye.parent = headNode;

        const highlight = BABYLON.MeshBuilder.CreateSphere(`highlight_${idx}`, { diameter: 0.07 }, scene);
        highlight.position = new BABYLON.Vector3(side * 0.32 + 0.04, 0.15, 0.68);
        highlight.material = whiteMat;
        highlight.parent = headNode;
    });

    // マズル（口元）と鼻
    [-1, 1].forEach((side, idx) => {
        const muzzle = BABYLON.MeshBuilder.CreateSphere(`muzzle_${idx}`, {
            diameterX: 0.32,
            diameterY: 0.24,
            diameterZ: 0.26
        }, scene);
        muzzle.position = new BABYLON.Vector3(side * 0.15, -0.15, 0.63);
        muzzle.material = bellyMat;
        muzzle.parent = headNode;
    });

    const nose = BABYLON.MeshBuilder.CreateSphere("nose", {
        diameterX: 0.16,
        diameterY: 0.11,
        diameterZ: 0.12
    }, scene);
    nose.position = new BABYLON.Vector3(0, -0.05, 0.72);
    nose.material = pinkMat;
    nose.parent = headNode;

    // ヒゲ（左右3本ずつ）
    [-1, 1].forEach((side, sIdx) => {
        [-0.12, 0, 0.12].forEach((angleOffset, wIdx) => {
            const whisker = BABYLON.MeshBuilder.CreateCylinder(`whisker_${sIdx}_${wIdx}`, {
                diameter: 0.02,
                height: 0.65
            }, scene);
            whisker.position = new BABYLON.Vector3(side * 0.55, -0.12 + angleOffset * 0.4, 0.58);
            whisker.rotation = new BABYLON.Vector3(0, -side * 0.2, Math.PI / 2 + side * angleOffset);
            whisker.material = darkMat;
            whisker.parent = headNode;
        });
    });

    // 首輪と鈴
    const collar = BABYLON.MeshBuilder.CreateTorus("collar", {
        diameter: 1.0,
        thickness: 0.12,
        tessellation: 24
    }, scene);
    collar.position = new BABYLON.Vector3(0, 1.68, 0.16);
    collar.rotation.x = 0.18;
    collar.material = collarMat;
    collar.parent = cat;

    const bell = BABYLON.MeshBuilder.CreateSphere("bell", { diameter: 0.22 }, scene);
    bell.position = new BABYLON.Vector3(0, 1.56, 0.7);
    bell.material = bellMat;
    bell.parent = cat;

    // 前脚・前足（左右）
    [-1, 1].forEach((side, idx) => {
        const frontLeg = addShadow(BABYLON.MeshBuilder.CreateCylinder(`frontLeg_${idx}`, {
            diameterTop: 0.32,
            diameterBottom: 0.28,
            height: 1.0
        }, scene));
        frontLeg.position = new BABYLON.Vector3(side * 0.32, 0.52, 0.52);
        frontLeg.material = furMat;
        frontLeg.parent = cat;

        const frontPaw = addShadow(BABYLON.MeshBuilder.CreateSphere(`frontPaw_${idx}`, {
            diameterX: 0.34,
            diameterY: 0.2,
            diameterZ: 0.42
        }, scene));
        frontPaw.position = new BABYLON.Vector3(side * 0.32, 0.1, 0.62);
        frontPaw.material = bellyMat;
        frontPaw.parent = cat;
    });

    // 後ろ脚（お座り姿勢のもも・足）
    [-1, 1].forEach((side, idx) => {
        const haunch = addShadow(BABYLON.MeshBuilder.CreateSphere(`haunch_${idx}`, {
            diameterX: 0.68,
            diameterY: 0.85,
            diameterZ: 0.92
        }, scene));
        haunch.position = new BABYLON.Vector3(side * 0.58, 0.48, -0.22);
        haunch.material = furMat;
        haunch.parent = cat;

        const backPaw = addShadow(BABYLON.MeshBuilder.CreateSphere(`backPaw_${idx}`, {
            diameterX: 0.36,
            diameterY: 0.2,
            diameterZ: 0.48
        }, scene));
        backPaw.position = new BABYLON.Vector3(side * 0.56, 0.1, 0.18);
        backPaw.material = bellyMat;
        backPaw.parent = cat;
    });

    // しっぽ（アニメーション用ピボット付き）
    const tailPivot = new BABYLON.TransformNode("tailPivot", scene);
    tailPivot.position = new BABYLON.Vector3(0, 0.35, -0.78);
    tailPivot.parent = cat;

    const tailPath = [
        new BABYLON.Vector3(0, 0, 0),
        new BABYLON.Vector3(0, 0.18, -0.52),
        new BABYLON.Vector3(0.08, 0.68, -0.88),
        new BABYLON.Vector3(0.12, 1.32, -0.82),
        new BABYLON.Vector3(0.04, 1.68, -0.55)
    ];
    const tail = addShadow(BABYLON.MeshBuilder.CreateTube("tail", {
        path: tailPath,
        radius: 0.11,
        cap: BABYLON.Mesh.CAP_ALL,
        tessellation: 12
    }, scene));
    tail.material = furMat;
    tail.parent = tailPivot;

    // 待機アニメーション（しっぽ振り・首かしげ）
    let t = 0;
    scene.onBeforeRenderObservable.add(() => {
        t += engine.getDeltaTime() * 0.001;
        tailPivot.rotation.y = Math.sin(t * 2.5) * 0.35;
        tailPivot.rotation.z = Math.cos(t * 2.5) * 0.1;
        headNode.rotation.z = Math.sin(t * 1.2) * 0.08;
        headNode.rotation.y = Math.sin(t * 0.8) * 0.12;
    });

    return scene;
};
