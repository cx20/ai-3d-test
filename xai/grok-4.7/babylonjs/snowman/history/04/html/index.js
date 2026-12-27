const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.012, 0.018, 0.06, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        0,
        1.18,
        6.4,
        new BABYLON.Vector3(0, 2.35, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 20;
    camera.wheelPrecision = 50;
    camera.minZ = 0.05;

    const moon = new BABYLON.HemisphericLight(
        "moon",
        new BABYLON.Vector3(-0.3, 1, 0.4),
        scene
    );
    moon.intensity = 0.38;
    moon.diffuse = new BABYLON.Color3(0.65, 0.72, 0.95);
    moon.groundColor = new BABYLON.Color3(0.05, 0.06, 0.12);

    const fill = new BABYLON.DirectionalLight(
        "fill",
        new BABYLON.Vector3(0.2, -0.4, -1),
        scene
    );
    fill.intensity = 0.22;
    fill.diffuse = new BABYLON.Color3(0.75, 0.82, 1);

    const mat = (name, diffuse, spec, power, emissive) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = diffuse;
        m.specularColor = spec || new BABYLON.Color3(0.04, 0.04, 0.04);
        m.specularPower = power == null ? 16 : power;
        if (emissive) m.emissiveColor = emissive;
        return m;
    };

    const snowMat = mat(
        "snow",
        new BABYLON.Color3(0.93, 0.95, 0.98),
        new BABYLON.Color3(0.35, 0.38, 0.42),
        28
    );
    const coalMat = mat("coal", new BABYLON.Color3(0.02, 0.02, 0.025));
    const carrotMat = mat("carrot", new BABYLON.Color3(0.95, 0.42, 0.08));
    const woodMat = mat("wood", new BABYLON.Color3(0.32, 0.2, 0.1));
    const hatMat = mat(
        "hat",
        new BABYLON.Color3(0.05, 0.08, 0.28),
        new BABYLON.Color3(0.55, 0.6, 0.85),
        48
    );
    const bandMat = mat(
        "band",
        new BABYLON.Color3(0.03, 0.045, 0.16),
        new BABYLON.Color3(0.4, 0.45, 0.7),
        64
    );
    const scarfMat = mat(
        "scarf",
        new BABYLON.Color3(0.95, 0.42, 0.08),
        new BABYLON.Color3(0.3, 0.16, 0.05),
        20
    );
    const glowMat = mat(
        "glow",
        new BABYLON.Color3(1, 0.62, 0.18),
        new BABYLON.Color3(0, 0, 0),
        1,
        new BABYLON.Color3(1, 0.55, 0.12)
    );
    const metalMat = mat(
        "metal",
        new BABYLON.Color3(0.22, 0.16, 0.08),
        new BABYLON.Color3(0.7, 0.55, 0.25),
        40
    );
    const groundMat = mat(
        "ground",
        new BABYLON.Color3(0.72, 0.78, 0.86),
        new BABYLON.Color3(0.15, 0.16, 0.2),
        12
    );
    const starMat = mat(
        "star",
        new BABYLON.Color3(1, 1, 1),
        new BABYLON.Color3(0, 0, 0),
        1,
        new BABYLON.Color3(0.9, 0.93, 1)
    );

    const ground = BABYLON.MeshBuilder.CreateCylinder("ground", {
        height: 0.08,
        diameter: 16,
        tessellation: 48
    }, scene);
    ground.position.y = -0.04;
    ground.material = groundMat;

    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", { diameter: 2.1, segments: 24 }, scene);
    bottom.position.y = 1.05;
    bottom.material = snowMat;

    const middle = BABYLON.MeshBuilder.CreateSphere("middle", { diameter: 1.55, segments: 24 }, scene);
    middle.position.y = 2.45;
    middle.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.1, segments: 24 }, scene);
    head.position.y = 3.48;
    head.material = snowMat;

    const eyeY = 3.6;
    const eyeZ = 0.5;
    [-0.16, 0.16].forEach((x, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.1, segments: 10 }, scene);
        eye.position.set(x, eyeY, eyeZ);
        eye.material = coalMat;
    });

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.46,
        diameterTop: 0,
        diameterBottom: 0.12,
        tessellation: 10
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.46, 0.74);
    nose.material = carrotMat;

    for (let i = 0; i < 5; i++) {
        const bead = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.045, segments: 8 }, scene);
        const a = -0.55 + i * 0.275;
        bead.position.set(Math.sin(a) * 0.22, 3.24 + Math.cos(a) * 0.02, 0.5);
        bead.material = coalMat;
    }

    [2.55, 2.28, 2.0].forEach((y, i) => {
        const button = BABYLON.MeshBuilder.CreateSphere("button" + i, { diameter: 0.1, segments: 10 }, scene);
        button.position.set(0, y, 0.72 - i * 0.06);
        button.material = coalMat;
    });

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", {
        height: 0.055,
        diameter: 1.2,
        tessellation: 28
    }, scene);
    brim.position.y = 3.98;
    brim.material = hatMat;

    const crown = BABYLON.MeshBuilder.CreateCylinder("crown", {
        height: 0.78,
        diameter: 0.64,
        tessellation: 28
    }, scene);
    crown.position.y = 4.4;
    crown.material = hatMat;

    const band = BABYLON.MeshBuilder.CreateCylinder("band", {
        height: 0.12,
        diameter: 0.68,
        tessellation: 28
    }, scene);
    band.position.y = 4.08;
    band.material = bandMat;

    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", {
        diameter: 0.92,
        thickness: 0.13,
        tessellation: 28
    }, scene);
    scarf.position.y = 3.02;
    scarf.rotation.x = Math.PI / 2;
    scarf.material = scarfMat;

    [-0.08, 0.1].forEach((x, i) => {
        const tail = BABYLON.MeshBuilder.CreateBox("tail" + i, {
            width: 0.16,
            height: 0.72,
            depth: 0.06
        }, scene);
        tail.position.set(x, 2.58, 0.48);
        tail.rotation.z = i === 0 ? 0.08 : -0.12;
        tail.material = scarfMat;
        const tip = BABYLON.MeshBuilder.CreateBox("fringe" + i, {
            width: 0.16,
            height: 0.08,
            depth: 0.07
        }, scene);
        tip.position.set(x, 2.2, 0.48);
        tip.material = scarfMat;
    });

    const addArm = (side) => {
        const arm = BABYLON.MeshBuilder.CreateCylinder("arm" + side, {
            height: 1.25,
            diameterTop: 0.05,
            diameterBottom: 0.11,
            tessellation: 7
        }, scene);
        arm.position.set(side * 1.15, 2.72, 0.12);
        arm.rotation.set(0.35, 0, side * -1.15);
        arm.material = woodMat;

        const twig = BABYLON.MeshBuilder.CreateCylinder("twig" + side, {
            height: 0.38,
            diameterTop: 0,
            diameterBottom: 0.045,
            tessellation: 6
        }, scene);
        twig.position.set(side * 1.55, 2.95, 0.22);
        twig.rotation.set(-0.5, 0, side * -0.35);
        twig.material = woodMat;
    };
    addArm(-1);
    addArm(1);

    const lx = 1.28;
    const lz = 0.95;
    const base = BABYLON.MeshBuilder.CreateCylinder("lanternBase", {
        height: 0.06,
        diameter: 0.36,
        tessellation: 8
    }, scene);
    base.position.set(lx, 0.05, lz);
    base.material = metalMat;

    const glass = BABYLON.MeshBuilder.CreateCylinder("lanternGlass", {
        height: 0.4,
        diameter: 0.26,
        tessellation: 8
    }, scene);
    glass.position.set(lx, 0.28, lz);
    glass.material = glowMat;

    const cap = BABYLON.MeshBuilder.CreateCylinder("lanternCap", {
        height: 0.16,
        diameterTop: 0,
        diameterBottom: 0.34,
        tessellation: 8
    }, scene);
    cap.position.set(lx, 0.54, lz);
    cap.material = metalMat;

    const handle = BABYLON.MeshBuilder.CreateTorus("handle", {
        diameter: 0.22,
        thickness: 0.025,
        tessellation: 16
    }, scene);
    handle.position.set(lx, 0.66, lz);
    handle.rotation.x = Math.PI / 2;
    handle.material = metalMat;

    const flame = BABYLON.MeshBuilder.CreateSphere("flame", { diameter: 0.1, segments: 8 }, scene);
    flame.position.set(lx, 0.32, lz);
    flame.material = mat(
        "flame",
        new BABYLON.Color3(1, 0.85, 0.4),
        new BABYLON.Color3(0, 0, 0),
        1,
        new BABYLON.Color3(1, 0.75, 0.25)
    );

    const lanternLight = new BABYLON.PointLight(
        "lanternLight",
        new BABYLON.Vector3(lx, 0.35, lz),
        scene
    );
    lanternLight.diffuse = new BABYLON.Color3(1, 0.62, 0.22);
    lanternLight.specular = new BABYLON.Color3(1, 0.7, 0.3);
    lanternLight.intensity = 18;
    lanternLight.range = 7;

    const starPositions = [
        [-6, 8, -4], [4, 9, -7], [-2, 11, 3], [7, 7, 2], [-8, 6, 5],
        [1, 10, -2], [9, 8, -5], [-5, 9, -8], [3, 6.5, 8], [-9, 10, -1],
        [6, 11, 4], [-3, 7, 7], [8, 5.5, -2], [-7, 8.5, 6], [2, 12, -6],
        [5, 7, -9], [-4, 6, -3], [10, 9, 1], [-1, 8, 9], [0, 13, 0],
        [-6, 12, 2], [4, 5, 5], [7, 10, -8], [-8, 7, -6], [3, 9, 6]
    ];
    starPositions.forEach((p, i) => {
        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, {
            diameter: i % 5 === 0 ? 0.16 : 0.08,
            segments: 6
        }, scene);
        star.position.set(p[0], p[1], p[2]);
        star.material = starMat;
    });

    const moonOrb = BABYLON.MeshBuilder.CreateSphere("moonOrb", { diameter: 0.7, segments: 16 }, scene);
    moonOrb.position.set(-7.5, 8.2, -6);
    moonOrb.material = mat(
        "moonMat",
        new BABYLON.Color3(0.9, 0.92, 0.8),
        new BABYLON.Color3(0, 0, 0),
        1,
        new BABYLON.Color3(0.75, 0.78, 0.62)
    );

    return scene;
};
