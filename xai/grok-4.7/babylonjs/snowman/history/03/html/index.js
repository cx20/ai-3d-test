function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.62, 0.78, 0.92, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera", Math.PI / 2, 1.25, 5.9,
        new BABYLON.Vector3(0, 1.9, 0), scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 14;
    camera.wheelPrecision = 45;
    camera.panningSensibility = 0;
    camera.minZ = 0.1;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.2, 1, 0.3), scene);
    hemi.intensity = 0.92;
    hemi.groundColor = new BABYLON.Color3(0.35, 0.32, 0.28);
    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.3, -0.7, -1), scene);
    sun.position.set(1.5, 5, 5);
    sun.intensity = 0.5;

    const woodMat = new BABYLON.StandardMaterial("wood", scene);
    woodMat.diffuseColor = new BABYLON.Color3(0.48, 0.29, 0.13);
    woodMat.specularColor = new BABYLON.Color3(0.1, 0.07, 0.04);

    const snowMat = new BABYLON.StandardMaterial("snow", scene);
    snowMat.diffuseColor = new BABYLON.Color3(0.97, 0.98, 1);
    snowMat.specularColor = new BABYLON.Color3(0.16, 0.16, 0.18);

    const blackMat = new BABYLON.StandardMaterial("black", scene);
    blackMat.diffuseColor = new BABYLON.Color3(0.04, 0.04, 0.045);

    const carrotMat = new BABYLON.StandardMaterial("carrot", scene);
    carrotMat.diffuseColor = new BABYLON.Color3(0.95, 0.42, 0.06);

    const branchMat = new BABYLON.StandardMaterial("branch", scene);
    branchMat.diffuseColor = new BABYLON.Color3(0.36, 0.22, 0.1);

    const redMat = new BABYLON.StandardMaterial("red", scene);
    redMat.diffuseColor = new BABYLON.Color3(0.78, 0.07, 0.08);
    redMat.specularColor = new BABYLON.Color3(0.4, 0.22, 0.22);

    const glassMat = new BABYLON.StandardMaterial("glass", scene);
    glassMat.diffuseColor = new BABYLON.Color3(0.75, 0.88, 1);
    glassMat.specularColor = new BABYLON.Color3(1, 1, 1);
    glassMat.alpha = 0.16;
    glassMat.backFaceCulling = false;
    glassMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;

    const pedestal = BABYLON.MeshBuilder.CreateCylinder("pedestal", {
        height: 0.42, diameterTop: 3.5, diameterBottom: 3.9, tessellation: 48
    }, scene);
    pedestal.position.y = 0.21;
    pedestal.material = woodMat;

    const collar = BABYLON.MeshBuilder.CreateCylinder("collar", {
        height: 0.16, diameter: 2.55, tessellation: 40
    }, scene);
    collar.position.y = 0.48;
    collar.material = woodMat;

    const globe = BABYLON.MeshBuilder.CreateSphere("globe", { diameter: 3.35, segments: 48 }, scene);
    globe.position.y = 2.08;
    globe.material = glassMat;

    const snowBed = BABYLON.MeshBuilder.CreateCylinder("snowBed", {
        height: 0.22, diameterTop: 2.15, diameterBottom: 2.45, tessellation: 32
    }, scene);
    snowBed.position.y = 0.68;
    snowBed.material = snowMat;

    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 1.12, segments: 28 }, scene);
    body.position.y = 1.18;
    body.material = snowMat;

    const torso = BABYLON.MeshBuilder.CreateSphere("torso", { diameter: 0.86, segments: 24 }, scene);
    torso.position.y = 1.95;
    torso.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 0.62, segments: 24 }, scene);
    head.position.y = 2.58;
    head.material = snowMat;

    const eyeL = BABYLON.MeshBuilder.CreateSphere("eyeL", { diameter: 0.09, segments: 10 }, scene);
    eyeL.position.set(-0.11, 2.64, 0.27);
    eyeL.material = blackMat;
    const eyeR = eyeL.clone("eyeR");
    eyeR.position.x = 0.11;

    for (let i = -2; i <= 2; i++) {
        const lip = BABYLON.MeshBuilder.CreateSphere("lip" + i, { diameter: 0.04, segments: 6 }, scene);
        lip.position.set(i * 0.05, 2.46 - Math.abs(i) * 0.016, 0.27);
        lip.material = blackMat;
    }

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.36, diameterTop: 0, diameterBottom: 0.09, tessellation: 10
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.56, 0.46);
    nose.material = carrotMat;

    [-1, 1].forEach((side) => {
        const arm = BABYLON.MeshBuilder.CreateCylinder("arm" + side, {
            height: 0.62, diameter: 0.05, tessellation: 8
        }, scene);
        arm.position.set(side * 0.64, 2.02, 0);
        arm.rotation.z = side * -1.05;
        arm.material = branchMat;

        const twig = BABYLON.MeshBuilder.CreateCylinder("twig" + side, {
            height: 0.2, diameterTop: 0, diameterBottom: 0.028, tessellation: 6
        }, scene);
        twig.position.set(side * 0.9, 2.2, 0.04);
        twig.rotation.z = side * 0.45;
        twig.rotation.x = 0.55;
        twig.material = branchMat;
    });

    for (let i = 0; i < 3; i++) {
        const coal = BABYLON.MeshBuilder.CreateSphere("coal" + i, { diameter: 0.07, segments: 8 }, scene);
        coal.position.set(0, 2.1 - i * 0.18, 0.4);
        coal.material = blackMat;
    }

    const bucket = BABYLON.MeshBuilder.CreateCylinder("bucket", {
        height: 0.34, diameterTop: 0.5, diameterBottom: 0.42, tessellation: 24
    }, scene);
    bucket.position.y = 3.02;
    bucket.material = redMat;

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", {
        height: 0.045, diameter: 0.64, tessellation: 24
    }, scene);
    brim.position.y = 2.86;
    brim.material = redMat;

    const lid = BABYLON.MeshBuilder.CreateCylinder("lid", {
        height: 0.04, diameter: 0.48, tessellation: 20
    }, scene);
    lid.position.y = 3.18;
    lid.material = redMat;

    const handle = BABYLON.MeshBuilder.CreateTorus("handle", {
        diameter: 0.32, thickness: 0.028, tessellation: 16
    }, scene);
    handle.position.set(0.24, 3.1, 0);
    handle.rotation.z = Math.PI / 2.5;
    handle.material = redMat;

    const flakes = [];
    for (let i = 0; i < 70; i++) {
        const flake = BABYLON.MeshBuilder.CreateSphere("flake" + i, {
            diameter: 0.035 + (i % 5) * 0.008, segments: 4
        }, scene);
        flake.material = snowMat;
        const ang = (i * 2.399) % (Math.PI * 2);
        const rad = (i % 10) * 0.11;
        flake.position.set(Math.cos(ang) * rad, 1.05 + (i % 16) * 0.13, Math.sin(ang) * rad);
        flake.metadata = { v: 0.32 + (i % 7) * 0.06, wobble: i * 0.7 };
        flakes.push(flake);
    }

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
        for (const flake of flakes) {
            const md = flake.metadata;
            flake.position.y -= md.v * dt;
            flake.position.x += Math.sin(md.wobble + flake.position.y * 5) * 0.15 * dt;
            const dx = flake.position.x;
            const dy = flake.position.y - 2.08;
            const dz = flake.position.z;
            if (flake.position.y < 0.84 || dx * dx + dy * dy + dz * dz > 2.1) {
                const a = Math.random() * Math.PI * 2;
                const r = Math.random() * 1.05;
                flake.position.set(Math.cos(a) * r, 3.15 - r * 0.15, Math.sin(a) * r);
            }
        }
    });

    return scene;
}
