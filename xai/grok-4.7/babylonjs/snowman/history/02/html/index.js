const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.78, 0.4, 0.28, 1);
    scene.ambientColor = new BABYLON.Color3(0.42, 0.32, 0.34);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        0.22,
        1.16,
        8.1,
        new BABYLON.Vector3(0.35, 1.45, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.5;
    camera.upperRadiusLimit = 28;
    camera.wheelPrecision = 50;
    camera.minZ = 0.05;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, 0.2), scene);
    hemi.intensity = 0.5;
    hemi.diffuse = new BABYLON.Color3(0.85, 0.7, 0.68);
    hemi.groundColor = new BABYLON.Color3(0.28, 0.2, 0.14);

    const sunLight = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.85, -0.28, 0.45), scene);
    sunLight.intensity = 0.95;
    sunLight.diffuse = new BABYLON.Color3(1, 0.58, 0.28);

    const mat = function (name, rgb, spec) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(rgb[0], rgb[1], rgb[2]);
        m.specularColor = new BABYLON.Color3(spec || 0.04, spec || 0.04, spec || 0.04);
        return m;
    };

    const snowMat = mat("snow", [0.94, 0.96, 0.98], 0.22);
    const fieldMat = mat("field", [0.34, 0.4, 0.18], 0.02);
    const patchMat = mat("patch", [0.86, 0.89, 0.92], 0.08);
    const coalMat = mat("coal", [0.06, 0.06, 0.07], 0.08);
    const carrotMat = mat("carrot", [0.95, 0.42, 0.08], 0.12);
    const woodMat = mat("wood", [0.4, 0.25, 0.12], 0.03);
    const hatMat = mat("hat", [0.78, 0.08, 0.12], 0.06);
    const scarfMat = mat("scarf", [0.1, 0.5, 0.22], 0.05);
    const firMat = mat("fir", [0.08, 0.32, 0.14], 0.03);
    const sunMat = mat("sunDisc", [1, 0.55, 0.18], 0);
    sunMat.emissiveColor = new BABYLON.Color3(1, 0.48, 0.12);

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 48, height: 48 }, scene);
    ground.material = fieldMat;

    [[-2.2, 1.4, 2.4], [1.6, -1.8, 1.8], [3.4, 1.1, 1.5], [-3.5, -0.6, 2.1], [0.2, 2.6, 1.3]].forEach(function (p, i) {
        const patch = BABYLON.MeshBuilder.CreateCylinder("patch" + i, {
            height: 0.06, diameterTop: p[2], diameterBottom: p[2] * 1.08, tessellation: 16
        }, scene);
        patch.position.set(p[0], 0.03, p[1]);
        patch.material = patchMat;
    });

    const sunDisc = BABYLON.MeshBuilder.CreateSphere("sunDisc", { diameter: 1.6, segments: 16 }, scene);
    sunDisc.position.set(-7.5, 4.2, -12);
    sunDisc.material = sunMat;

    const sx = -0.95;
    const tiers = [
        { y: 0.78, d: 1.8 },
        { y: 1.95, d: 1.32 },
        { y: 2.78, d: 0.92 }
    ];
    tiers.forEach(function (t, i) {
        const ball = BABYLON.MeshBuilder.CreateSphere("ball" + i, { diameter: t.d, segments: 24 }, scene);
        ball.position.set(sx, t.y, 0);
        ball.material = snowMat;
    });

    const drift = BABYLON.MeshBuilder.CreateCylinder("drift", {
        height: 0.16, diameterTop: 2.1, diameterBottom: 2.5, tessellation: 20
    }, scene);
    drift.position.set(sx, 0.06, 0.05);
    drift.material = snowMat;

    [[-0.16, 2.86], [0.16, 2.86]].forEach(function (e, i) {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.1, segments: 10 }, scene);
        eye.position.set(sx + e[0], e[1], 0.4);
        eye.material = coalMat;
    });

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.46, diameterTop: 0, diameterBottom: 0.11, tessellation: 10
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(sx, 2.72, 0.64);
    nose.material = carrotMat;

    [[-0.16, 2.56], [-0.06, 2.52], [0.05, 2.51], [0.15, 2.54], [0.22, 2.6]].forEach(function (m, i) {
        const dot = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.055, segments: 8 }, scene);
        dot.position.set(sx + m[0], m[1], 0.4);
        dot.material = coalMat;
    });

    [2.05, 1.78, 1.52].forEach(function (y, i) {
        const btn = BABYLON.MeshBuilder.CreateSphere("btn" + i, { diameter: 0.1, segments: 8 }, scene);
        btn.position.set(sx, y, 0.64 - i * 0.04);
        btn.material = coalMat;
    });

    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", {
        diameter: 0.98, thickness: 0.11, tessellation: 28
    }, scene);
    scarf.position.set(sx, 2.38, 0);
    scarf.material = scarfMat;

    [-0.1, 0.1].forEach(function (ox, i) {
        const tail = BABYLON.MeshBuilder.CreateBox("tail" + i, { width: 0.16, height: 0.62, depth: 0.06 }, scene);
        tail.position.set(sx + ox, 2.02, 0.42);
        tail.rotation.z = ox * 1.2;
        tail.rotation.x = 0.15;
        tail.material = scarfMat;
    });

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", {
        height: 0.08, diameter: 1.08, tessellation: 24
    }, scene);
    brim.position.set(sx, 3.16, 0);
    brim.material = hatMat;

    const crown = BABYLON.MeshBuilder.CreateCylinder("crown", {
        height: 0.58, diameterTop: 0.38, diameterBottom: 0.78, tessellation: 18
    }, scene);
    crown.position.set(sx, 3.46, 0);
    crown.material = hatMat;

    const pom = BABYLON.MeshBuilder.CreateSphere("pom", { diameter: 0.24, segments: 12 }, scene);
    pom.position.set(sx + 0.06, 3.82, 0.04);
    pom.material = hatMat;

    function twig(name, x, y, z, len, diam, rx, ry, rz) {
        const t = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: len, diameter: diam, tessellation: 6
        }, scene);
        t.position.set(x, y, z);
        t.rotation.set(rx, ry, rz);
        t.material = woodMat;
        return t;
    }
    twig("armL", sx - 1.05, 2.18, 0.05, 1.05, 0.07, 0.15, 0.2, 1.15);
    twig("twigL1", sx - 1.42, 2.42, 0.08, 0.38, 0.04, 0.2, 0, 0.35);
    twig("twigL2", sx - 1.28, 2.05, 0.16, 0.32, 0.035, 0.9, 0.2, 0.4);
    twig("armR", sx + 1.05, 2.12, 0.02, 1.0, 0.07, 0.1, -0.15, -1.2);
    twig("twigR1", sx + 1.4, 2.38, 0.06, 0.36, 0.04, -0.15, 0, -0.3);
    twig("twigR2", sx + 1.22, 1.95, 0.12, 0.3, 0.035, 1.0, 0, -0.5);

    const tx = 2.35;
    const trunk = BABYLON.MeshBuilder.CreateCylinder("trunk", {
        height: 1.15, diameter: 0.28, tessellation: 8
    }, scene);
    trunk.position.set(tx, 0.55, 0.15);
    trunk.material = woodMat;

    [[1.55, 1.15, 2.5], [2.35, 1.0, 1.9], [3.1, 0.9, 1.3], [3.75, 0.75, 0.75]].forEach(function (c, i) {
        const cone = BABYLON.MeshBuilder.CreateCylinder("fir" + i, {
            height: c[1], diameterTop: 0, diameterBottom: c[2], tessellation: 12
        }, scene);
        cone.position.set(tx, c[0], 0.15);
        cone.material = firMat;

        const cap = BABYLON.MeshBuilder.CreateCylinder("snowCap" + i, {
            height: c[1] * 0.28, diameterTop: 0, diameterBottom: c[2] * 0.42, tessellation: 12
        }, scene);
        cap.position.set(tx, c[0] + c[1] * 0.28, 0.15);
        cap.material = snowMat;
    });

    return scene;
};
