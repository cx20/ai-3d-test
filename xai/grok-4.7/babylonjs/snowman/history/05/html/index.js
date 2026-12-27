const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.68, 0.82, 0.95, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 2,
        1.2,
        5.7,
        new BABYLON.Vector3(0.15, 1.55, 0.35),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.lowerRadiusLimit = 2.4;
    camera.upperRadiusLimit = 22;
    camera.wheelDeltaPercentage = 0.012;
    camera.panningSensibility = 60;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, 0.2), scene);
    hemi.intensity = 0.7;
    hemi.diffuse = new BABYLON.Color3(0.86, 0.92, 1);
    hemi.groundColor = new BABYLON.Color3(0.72, 0.78, 0.86);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.55, -0.42, -0.35), scene);
    sun.intensity = 0.9;
    sun.diffuse = new BABYLON.Color3(1, 0.9, 0.72);

    function mat(name, color, spec) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = color;
        m.specularColor = spec || new BABYLON.Color3(0.06, 0.06, 0.06);
        return m;
    }

    const snowMat = mat("snow", new BABYLON.Color3(0.96, 0.97, 0.99), new BABYLON.Color3(0.18, 0.18, 0.2));
    const groundMat = mat("ground", new BABYLON.Color3(0.9, 0.94, 0.97));
    const eyeMat = mat("eye", new BABYLON.Color3(0.04, 0.04, 0.05));
    const carrotMat = mat("carrot", new BABYLON.Color3(0.95, 0.42, 0.08));
    const branchMat = mat("branch", new BABYLON.Color3(0.34, 0.2, 0.1));
    const redMat = mat("red", new BABYLON.Color3(0.82, 0.06, 0.08));
    const skyMat = mat("sky", new BABYLON.Color3(0.62, 0.78, 0.93));
    skyMat.emissiveColor = new BABYLON.Color3(0.55, 0.74, 0.92);
    skyMat.disableLighting = true;
    const sunMat = mat("sunOrb", new BABYLON.Color3(1, 0.86, 0.5));
    sunMat.emissiveColor = new BABYLON.Color3(1, 0.78, 0.4);
    sunMat.disableLighting = true;

    const sky = BABYLON.MeshBuilder.CreateSphere("sky", {
        diameter: 90,
        segments: 12,
        sideOrientation: BABYLON.Mesh.BACKSIDE
    }, scene);
    sky.material = skyMat;

    const sunOrb = BABYLON.MeshBuilder.CreateSphere("sunOrb", { diameter: 1.8, segments: 16 }, scene);
    sunOrb.position = new BABYLON.Vector3(-14, 7.5, 10);
    sunOrb.material = sunMat;

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 48, height: 48 }, scene);
    ground.material = groundMat;

    [[-4.2, -2.5, 1.6], [3.6, -3.2, 1.3], [-2.8, 3.4, 1.1], [4.5, 2.2, 0.9], [0.2, -5.5, 2.2]].forEach(function (d, i) {
        const drift = BABYLON.MeshBuilder.CreateSphere("drift" + i, { diameter: d[2], segments: 10 }, scene);
        drift.position = new BABYLON.Vector3(d[0], d[2] * 0.18, d[1]);
        drift.scaling.y = 0.38;
        drift.material = snowMat;
    });

    function addSnowman(id, x, z, scale, yaw) {
        const root = new BABYLON.TransformNode(id, scene);
        root.position = new BABYLON.Vector3(x, 0, z);
        root.rotation.y = yaw;

        const rb = 1.02 * scale;
        const rm = 0.74 * scale;
        const rh = 0.5 * scale;
        const yb = rb * 0.86;
        const ym = yb + rb * 0.62 + rm * 0.68;
        const yh = ym + rm * 0.55 + rh * 0.78;

        const bottom = BABYLON.MeshBuilder.CreateSphere(id + "Bottom", { diameter: rb * 2, segments: 24 }, scene);
        bottom.parent = root;
        bottom.position.y = yb;
        bottom.scaling.y = 0.9;
        bottom.material = snowMat;

        const mid = BABYLON.MeshBuilder.CreateSphere(id + "Mid", { diameter: rm * 2, segments: 24 }, scene);
        mid.parent = root;
        mid.position.y = ym;
        mid.material = snowMat;

        const head = BABYLON.MeshBuilder.CreateSphere(id + "Head", { diameter: rh * 2, segments: 24 }, scene);
        head.parent = root;
        head.position.y = yh;
        head.material = snowMat;

        [-1, 1].forEach(function (s, i) {
            const eye = BABYLON.MeshBuilder.CreateSphere(id + "Eye" + i, { diameter: 0.11 * scale, segments: 10 }, scene);
            eye.parent = root;
            eye.position = new BABYLON.Vector3(s * rh * 0.34, yh + rh * 0.14, rh * 0.9);
            eye.material = eyeMat;
        });

        const noseLen = 0.52 * scale;
        const nose = BABYLON.MeshBuilder.CreateCylinder(id + "Nose", {
            height: noseLen,
            diameterTop: 0,
            diameterBottom: 0.13 * scale,
            tessellation: 10
        }, scene);
        nose.parent = root;
        nose.rotation.x = Math.PI / 2;
        nose.position = new BABYLON.Vector3(0, yh - rh * 0.04, rh * 0.72 + noseLen * 0.32);
        nose.material = carrotMat;

        for (let i = -2; i <= 2; i++) {
            const dot = BABYLON.MeshBuilder.CreateSphere(id + "Mouth" + i, { diameter: 0.04 * scale, segments: 6 }, scene);
            const a = i * 0.22;
            dot.parent = root;
            dot.position = new BABYLON.Vector3(Math.sin(a) * rh * 0.36, yh - rh * 0.32 - Math.abs(i) * 0.012 * scale, rh * 0.9);
            dot.material = eyeMat;
        }

        [0.15, -0.22].forEach(function (dy, i) {
            const btn = BABYLON.MeshBuilder.CreateSphere(id + "Btn" + i, { diameter: 0.1 * scale, segments: 8 }, scene);
            btn.parent = root;
            btn.position = new BABYLON.Vector3(0, ym + dy * scale, rm * 0.92);
            btn.material = eyeMat;
        });

        [-1, 1].forEach(function (s, i) {
            const armLen = 1.05 * scale;
            const arm = BABYLON.MeshBuilder.CreateCylinder(id + "Arm" + i, {
                height: armLen,
                diameterTop: 0.03 * scale,
                diameterBottom: 0.065 * scale,
                tessellation: 6
            }, scene);
            arm.parent = root;
            arm.material = branchMat;
            arm.setPivotPoint(new BABYLON.Vector3(0, -armLen / 2, 0));
            arm.position = new BABYLON.Vector3(s * rm * 0.92, ym + 0.08 * scale, 0.02 * scale);
            arm.rotation.z = -s * 1.05;
            arm.rotation.x = 0.42;

            const twig = BABYLON.MeshBuilder.CreateCylinder(id + "Twig" + i, {
                height: 0.32 * scale,
                diameterTop: 0.018 * scale,
                diameterBottom: 0.032 * scale,
                tessellation: 5
            }, scene);
            twig.parent = arm;
            twig.material = branchMat;
            twig.position.y = armLen * 0.22;
            twig.rotation.z = s * 0.85;
            twig.rotation.x = 0.4;
        });
    }

    addSnowman("parent", -0.42, 0, 1, 0.12);
    addSnowman("child", 0.92, 0.28, 0.56, -0.38);

    const rabbit = new BABYLON.TransformNode("rabbit", scene);
    rabbit.position = new BABYLON.Vector3(0.05, 0, 1.12);

    const body = BABYLON.MeshBuilder.CreateSphere("rabbitBody", { diameter: 0.4, segments: 16 }, scene);
    body.parent = rabbit;
    body.scaling = new BABYLON.Vector3(0.82, 0.68, 1.28);
    body.position.y = 0.15;
    body.material = snowMat;

    const rHead = BABYLON.MeshBuilder.CreateSphere("rabbitHead", { diameter: 0.26, segments: 16 }, scene);
    rHead.parent = rabbit;
    rHead.position = new BABYLON.Vector3(0, 0.28, 0.2);
    rHead.material = snowMat;

    [-1, 1].forEach(function (s, i) {
        const ear = BABYLON.MeshBuilder.CreateCylinder("rabbitEar" + i, {
            height: 0.36,
            diameterTop: 0,
            diameterBottom: 0.07,
            tessellation: 8
        }, scene);
        ear.parent = rabbit;
        ear.position = new BABYLON.Vector3(s * 0.055, 0.52, 0.18);
        ear.rotation.z = -s * 0.18;
        ear.rotation.x = -0.12;
        ear.material = snowMat;

        const eye = BABYLON.MeshBuilder.CreateSphere("rabbitEye" + i, { diameter: 0.045, segments: 8 }, scene);
        eye.parent = rabbit;
        eye.position = new BABYLON.Vector3(s * 0.055, 0.3, 0.33);
        eye.material = redMat;
    });

    const rNose = BABYLON.MeshBuilder.CreateSphere("rabbitNose", { diameter: 0.035, segments: 8 }, scene);
    rNose.parent = rabbit;
    rNose.position = new BABYLON.Vector3(0, 0.26, 0.33);
    rNose.material = carrotMat;

    const tail = BABYLON.MeshBuilder.CreateSphere("rabbitTail", { diameter: 0.1, segments: 8 }, scene);
    tail.parent = rabbit;
    tail.position = new BABYLON.Vector3(0, 0.18, -0.2);
    tail.material = snowMat;

    return scene;
};
