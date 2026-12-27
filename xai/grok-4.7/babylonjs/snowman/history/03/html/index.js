const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.62, 0.74, 0.86, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        1.12,
        8.1,
        new BABYLON.Vector3(0, 2.72, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 18;
    camera.wheelPrecision = 40;
    camera.minZ = 0.05;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, 0.3), scene);
    hemi.intensity = 0.85;
    hemi.diffuse = new BABYLON.Color3(1, 1, 1);
    hemi.groundColor = new BABYLON.Color3(0.35, 0.4, 0.5);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.25, -0.55, -1), scene);
    sun.position = new BABYLON.Vector3(1, 6, 6);
    sun.intensity = 0.7;

    const woodMat = new BABYLON.StandardMaterial("woodMat", scene);
    woodMat.diffuseColor = new BABYLON.Color3(0.5, 0.3, 0.13);
    woodMat.specularColor = new BABYLON.Color3(0.12, 0.08, 0.04);

    const woodDarkMat = new BABYLON.StandardMaterial("woodDarkMat", scene);
    woodDarkMat.diffuseColor = new BABYLON.Color3(0.36, 0.2, 0.08);
    woodDarkMat.specularColor = new BABYLON.Color3(0.08, 0.05, 0.03);

    const snowMat = new BABYLON.StandardMaterial("snowMat", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.96, 0.97, 1);
    snowMat.specularColor = new BABYLON.Color3(0.25, 0.25, 0.28);
    snowMat.emissiveColor = new BABYLON.Color3(0.12, 0.13, 0.15);

    const coalMat = new BABYLON.StandardMaterial("coalMat", scene);
    coalMat.diffuseColor = new BABYLON.Color3(0.04, 0.04, 0.045);
    coalMat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);

    const carrotMat = new BABYLON.StandardMaterial("carrotMat", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(0.95, 0.45, 0.08);
    carrotMat.emissiveColor = new BABYLON.Color3(0.2, 0.07, 0);
    carrotMat.specularColor = new BABYLON.Color3(0.15, 0.08, 0.02);

    const branchMat = new BABYLON.StandardMaterial("branchMat", scene);
    branchMat.diffuseColor = new BABYLON.Color3(0.38, 0.24, 0.1);
    branchMat.specularColor = new BABYLON.Color3(0.05, 0.04, 0.02);

    const bucketMat = new BABYLON.StandardMaterial("bucketMat", scene);
    bucketMat.diffuseColor = new BABYLON.Color3(0.78, 0.08, 0.09);
    bucketMat.specularColor = new BABYLON.Color3(0.35, 0.12, 0.12);
    bucketMat.specularPower = 32;

    const glassMat = new BABYLON.StandardMaterial("glassMat", scene);
    glassMat.diffuseColor = new BABYLON.Color3(0.75, 0.88, 0.95);
    glassMat.specularColor = new BABYLON.Color3(1, 1, 1);
    glassMat.specularPower = 96;
    glassMat.emissiveColor = new BABYLON.Color3(0.08, 0.12, 0.16);
    glassMat.alpha = 0.16;
    glassMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    glassMat.backFaceCulling = false;
    glassMat.needDepthPrePass = true;

    const foot = BABYLON.MeshBuilder.CreateCylinder("foot", { height: 0.32, diameter: 4.7, tessellation: 48 }, scene);
    foot.position.y = 0.16;
    foot.material = woodDarkMat;

    const column = BABYLON.MeshBuilder.CreateCylinder("column", {
        height: 0.7,
        diameterTop: 2.7,
        diameterBottom: 3.15,
        tessellation: 40
    }, scene);
    column.position.y = 0.67;
    column.material = woodMat;

    const cap = BABYLON.MeshBuilder.CreateCylinder("cap", { height: 0.28, diameter: 3.7, tessellation: 48 }, scene);
    cap.position.y = 1.16;
    cap.material = woodDarkMat;

    const floorY = 1.3;
    const globeCenter = new BABYLON.Vector3(0, 3.08, 0);
    const globeRadius = 2.34;

    const glass = BABYLON.MeshBuilder.CreateSphere("glass", { diameter: globeRadius * 2, segments: 48 }, scene);
    glass.position.copyFrom(globeCenter);
    glass.material = glassMat;

    const snowFloor = BABYLON.MeshBuilder.CreateCylinder("snowFloor", { height: 0.1, diameter: 2.85, tessellation: 40 }, scene);
    snowFloor.position.y = floorY + 0.02;
    snowFloor.material = snowMat;

    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 1.16, segments: 24 }, scene);
    body.position.y = floorY + 0.52;
    body.material = snowMat;

    const belly = BABYLON.MeshBuilder.CreateSphere("belly", { diameter: 0.86, segments: 24 }, scene);
    belly.position.y = floorY + 1.28;
    belly.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 0.66, segments: 24 }, scene);
    head.position.y = floorY + 1.92;
    head.material = snowMat;

    const eyeL = BABYLON.MeshBuilder.CreateSphere("eyeL", { diameter: 0.09, segments: 10 }, scene);
    eyeL.parent = head;
    eyeL.position = new BABYLON.Vector3(-0.11, 0.06, 0.29);
    eyeL.material = coalMat;

    const eyeR = BABYLON.MeshBuilder.CreateSphere("eyeR", { diameter: 0.09, segments: 10 }, scene);
    eyeR.parent = head;
    eyeR.position = new BABYLON.Vector3(0.11, 0.06, 0.29);
    eyeR.material = coalMat;

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.4,
        diameterTop: 0,
        diameterBottom: 0.1,
        tessellation: 10
    }, scene);
    nose.parent = head;
    nose.rotation.x = Math.PI / 2;
    nose.position = new BABYLON.Vector3(0, -0.01, 0.46);
    nose.material = carrotMat;

    const smile = [[-0.12, -0.1, 0.29], [-0.06, -0.14, 0.3], [0, -0.155, 0.3], [0.06, -0.14, 0.3], [0.12, -0.1, 0.29]];
    for (let i = 0; i < smile.length; i++) {
        const dot = BABYLON.MeshBuilder.CreateSphere("smile" + i, { diameter: 0.045, segments: 8 }, scene);
        dot.parent = head;
        dot.position = new BABYLON.Vector3(smile[i][0], smile[i][1], smile[i][2]);
        dot.material = coalMat;
    }

    const buttonYs = [-0.12, 0.08, 0.26];
    for (let i = 0; i < buttonYs.length; i++) {
        const button = BABYLON.MeshBuilder.CreateSphere("button" + i, { diameter: 0.09, segments: 10 }, scene);
        button.parent = belly;
        button.position = new BABYLON.Vector3(0, buttonYs[i], 0.4);
        button.material = coalMat;
    }

    function addBranch(name, side) {
        const arm = BABYLON.MeshBuilder.CreateCylinder(name, { height: 0.78, diameter: 0.065, tessellation: 6 }, scene);
        arm.material = branchMat;
        arm.position = new BABYLON.Vector3(side * 0.58, belly.position.y + 0.08, 0.05);
        arm.rotation.z = side * 1.02;
        arm.rotation.x = 0.35;

        const forkA = BABYLON.MeshBuilder.CreateCylinder(name + "A", { height: 0.26, diameter: 0.035, tessellation: 5 }, scene);
        forkA.parent = arm;
        forkA.material = branchMat;
        forkA.position.y = 0.28;
        forkA.rotation.z = side * -0.85;
        forkA.rotation.x = 0.4;

        const forkB = BABYLON.MeshBuilder.CreateCylinder(name + "B", { height: 0.2, diameter: 0.03, tessellation: 5 }, scene);
        forkB.parent = arm;
        forkB.material = branchMat;
        forkB.position.y = 0.22;
        forkB.rotation.z = side * 0.7;
        forkB.rotation.y = 0.6;
    }
    addBranch("armL", -1);
    addBranch("armR", 1);

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", { height: 0.07, diameter: 0.92, tessellation: 24 }, scene);
    brim.parent = head;
    brim.position.y = 0.28;
    brim.material = bucketMat;

    const crown = BABYLON.MeshBuilder.CreateCylinder("crown", { height: 0.36, diameter: 0.56, tessellation: 24 }, scene);
    crown.parent = head;
    crown.position.y = 0.48;
    crown.material = bucketMat;

    const handle = BABYLON.MeshBuilder.CreateTorus("handle", { diameter: 0.34, thickness: 0.035, tessellation: 20 }, scene);
    handle.parent = crown;
    handle.position.x = 0.26;
    handle.rotation.z = Math.PI / 2;
    handle.material = bucketMat;

    const innerR = 2.08;
    const flakes = [];
    function parkFlake(mesh, atTop) {
        const y = atTop
            ? globeCenter.y + 1.15 + Math.random() * 0.7
            : globeCenter.y - 1.3 + Math.random() * 2.7;
        const room = Math.sqrt(Math.max(0.04, innerR * innerR - (y - globeCenter.y) * (y - globeCenter.y)));
        const rad = Math.sqrt(Math.random()) * room * 0.88;
        const ang = Math.random() * Math.PI * 2;
        mesh.position.set(Math.cos(ang) * rad, Math.max(y, floorY + 0.12), Math.sin(ang) * rad);
    }

    for (let i = 0; i < 72; i++) {
        const flake = BABYLON.MeshBuilder.CreateSphere("flake" + i, {
            diameter: 0.045 + (i % 5) * 0.012,
            segments: 4
        }, scene);
        flake.material = snowMat;
        parkFlake(flake, false);
        flakes.push({
            mesh: flake,
            speed: 0.28 + (i % 7) * 0.06,
            drift: ((i % 9) - 4) * 0.04
        });
    }

    scene.registerBeforeRender(() => {
        const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
        for (let i = 0; i < flakes.length; i++) {
            const flake = flakes[i];
            const p = flake.mesh.position;
            p.y -= flake.speed * dt;
            p.x += flake.drift * dt;
            const away = BABYLON.Vector3.Distance(p, globeCenter);
            if (p.y < floorY + 0.08 || away > innerR) {
                parkFlake(flake.mesh, true);
            }
        }
    });

    return scene;
};
