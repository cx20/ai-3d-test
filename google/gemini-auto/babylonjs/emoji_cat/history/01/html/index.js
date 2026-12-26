var createScene = function () {
    var scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1.0);

    // カメラとライト
    var camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.2,
        6.5,
        new BABYLON.Vector3(0, 0.1, 0),
        scene
    );
    camera.attachControl(canvas, true);

    var hemiLight = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.85;

    var dirLight = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-0.4, -0.7, -1), scene);
    dirLight.position = new BABYLON.Vector3(2, 4, 6);
    dirLight.intensity = 0.65;

    // 色指定マテリアルヘルパー（テクスチャ不使用）
    function makeMat(name, r, g, b, specularStrength) {
        var mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = new BABYLON.Color3(r, g, b);
        var s = specularStrength !== undefined ? specularStrength : 0.12;
        mat.specularColor = new BABYLON.Color3(s, s, s);
        return mat;
    }

    var furMat = makeMat("furMat", 0.88, 0.62, 0.34, 0.15);
    var innerEarMat = makeMat("innerEarMat", 0.95, 0.68, 0.72, 0.1);
    var darkMat = makeMat("darkMat", 0.16, 0.12, 0.10, 0.25);
    var noseMat = makeMat("noseMat", 0.93, 0.56, 0.60, 0.2);

    var catRoot = new BABYLON.TransformNode("catEmoji", scene);

    // 1. 顔ベース（わずかに横長の楕円体）
    var head = BABYLON.MeshBuilder.CreateSphere("head", { segments: 32, diameter: 2.2 }, scene);
    head.scaling = new BABYLON.Vector3(1.12, 0.94, 0.82);
    head.material = furMat;
    head.parent = catRoot;

    // 2. 耳（左右：円錐状のテーパー円柱 + 内側ピンク）
    [-1, 1].forEach(function (side, idx) {
        var ear = BABYLON.MeshBuilder.CreateCylinder("ear_" + idx, {
            height: 1.05,
            diameterTop: 0.08,
            diameterBottom: 0.95,
            tessellation: 24
        }, scene);
        ear.scaling = new BABYLON.Vector3(1.0, 1.0, 0.55);
        ear.position = new BABYLON.Vector3(side * 0.82, 0.95, -0.05);
        ear.rotation.z = -side * 0.42;
        ear.rotation.x = 0.08;
        ear.material = furMat;
        ear.parent = catRoot;

        var innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar_" + idx, {
            height: 0.65,
            diameterTop: 0.04,
            diameterBottom: 0.52,
            tessellation: 20
        }, scene);
        innerEar.scaling = new BABYLON.Vector3(1.0, 1.0, 0.35);
        innerEar.position = new BABYLON.Vector3(side * 0.81, 0.90, 0.22);
        innerEar.rotation.z = -side * 0.42;
        innerEar.rotation.x = 0.14;
        innerEar.material = innerEarMat;
        innerEar.parent = catRoot;
    });

    // 3. 目（左右：縦長の楕円球）
    [-1, 1].forEach(function (side, idx) {
        var eye = BABYLON.MeshBuilder.CreateSphere("eye_" + idx, { segments: 20, diameter: 0.34 }, scene);
        eye.scaling = new BABYLON.Vector3(0.78, 1.35, 0.35);
        eye.position = new BABYLON.Vector3(side * 0.46, 0.18, 0.84);
        eye.rotation.y = side * 0.22;
        eye.material = darkMat;
        eye.parent = catRoot;
    });

    // 4. 鼻（丸みのある逆三角形：3角柱）
    var nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.22,
        diameter: 0.28,
        tessellation: 3
    }, scene);
    nose.scaling = new BABYLON.Vector3(1.15, 0.6, 0.85);
    nose.position = new BABYLON.Vector3(0, -0.10, 0.94);
    nose.rotation.x = Math.PI / 2;
    nose.rotation.z = Math.PI; // 逆三角形
    nose.material = noseMat;
    nose.parent = catRoot;

    // 5. 口（ω型の2つの半円弧：Torus を arc 指定で生成）
    [-1, 1].forEach(function (side, idx) {
        var mouthArc = BABYLON.MeshBuilder.CreateTorus("mouth_" + idx, {
            diameter: 0.44,
            thickness: 0.065,
            tessellation: 24,
            arc: 0.5
        }, scene);
        mouthArc.position = new BABYLON.Vector3(side * 0.21, -0.34, 0.87);
        mouthArc.rotation.x = Math.PI / 2;
        mouthArc.rotation.y = side * 0.18;
        mouthArc.rotation.z = side === -1 ? Math.PI : Math.PI * 0.5;
        mouthArc.material = darkMat;
        mouthArc.parent = catRoot;
    });

    // 6. ひげ（左右各2本：細い円柱）
    [-1, 1].forEach(function (side, sIdx) {
        [-0.08, 0.14].forEach(function (yOffset, wIdx) {
            var whisker = BABYLON.MeshBuilder.CreateCylinder("whisker_" + sIdx + "_" + wIdx, {
                height: 0.78,
                diameter: 0.04,
                tessellation: 10
            }, scene);
            whisker.position = new BABYLON.Vector3(side * 1.18, -0.18 + yOffset, 0.58);
            whisker.rotation.z = Math.PI / 2 + side * (wIdx === 0 ? 0.14 : -0.10);
            whisker.rotation.y = -side * 0.35;
            whisker.material = darkMat;
            whisker.parent = catRoot;
        });
    });

    // わずかな浮遊アニメーション
    var t = 0;
    scene.onBeforeRenderObservable.add(function () {
        t += engine.getDeltaTime() * 0.002;
        catRoot.position.y = Math.sin(t) * 0.06;
    });

    return scene;
};
