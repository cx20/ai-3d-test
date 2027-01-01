function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.metadata = { waving: false };
    scene.clearColor = new BABYLON.Color4(0.47, 0.72, 0.96, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.62,
        1.16,
        14.5,
        new BABYLON.Vector3(0, 2.15, 0),
        scene
    );
    camera.fov = 0.8;
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 5;
    camera.upperRadiusLimit = 40;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2.08;
    camera.wheelPrecision = 50;
    camera.pinchPrecision = 50;
    camera.panningSensibility = 0;
    camera.minZ = 0.1;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, -0.25), scene);
    hemi.intensity = 0.7;
    hemi.diffuse = new BABYLON.Color3(0.9, 0.94, 1);
    hemi.groundColor = new BABYLON.Color3(0.42, 0.48, 0.58);
    hemi.specular = new BABYLON.Color3(0.25, 0.28, 0.32);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.45, -0.8, 0.5), scene);
    sun.position = new BABYLON.Vector3(-8, 14, -10);
    sun.intensity = 0.75;

    const makeMat = (name, diffuse, specular, power) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = diffuse;
        m.specularColor = specular;
        m.specularPower = power;
        return m;
    };

    const snowMat = makeMat("snow", new BABYLON.Color3(0.98, 0.985, 1), new BABYLON.Color3(0.5, 0.54, 0.6), 48);
    const groundMat = makeMat("ground", new BABYLON.Color3(0.9, 0.94, 0.98), new BABYLON.Color3(0.3, 0.35, 0.4), 20);
    const blackMat = makeMat("black", new BABYLON.Color3(0.04, 0.04, 0.045), new BABYLON.Color3(0.18, 0.18, 0.2), 16);
    const carrotMat = makeMat("carrot", new BABYLON.Color3(0.95, 0.42, 0.05), new BABYLON.Color3(0.28, 0.16, 0.08), 18);
    const hatMat = makeMat("hat", new BABYLON.Color3(0.07, 0.09, 0.32), new BABYLON.Color3(0.72, 0.78, 0.95), 26);
    const scarfMat = makeMat("scarf", new BABYLON.Color3(0.84, 0.07, 0.1), new BABYLON.Color3(0.4, 0.12, 0.12), 22);
    const armMat = makeMat("arm", new BABYLON.Color3(0.4, 0.25, 0.12), new BABYLON.Color3(0.12, 0.08, 0.05), 10);

    const ground = BABYLON.MeshBuilder.CreateGround("snowGround", { width: 80, height: 80, subdivisions: 2 }, scene);
    ground.material = groundMat;
    ground.position.y = -0.01;

    const bottomR = 1.15;
    const midR = 0.84;
    const headR = 0.58;
    const bottomY = bottomR;
    const midY = bottomY + bottomR + midR - 0.42;
    const headY = midY + midR + headR - 0.3;

    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", { diameter: bottomR * 2, segments: 32 }, scene);
    bottom.position.y = bottomY;
    bottom.material = snowMat;

    const mid = BABYLON.MeshBuilder.CreateSphere("mid", { diameter: midR * 2, segments: 32 }, scene);
    mid.position.y = midY;
    mid.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: headR * 2, segments: 32 }, scene);
    head.position.y = headY;
    head.material = snowMat;

    [-1, 1].forEach((side, i) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.11, segments: 12 }, scene);
        eye.material = blackMat;
        const x = side * 0.17;
        const localY = 0.12;
        const z = -Math.sqrt(Math.max(0.001, headR * headR - x * x - localY * localY));
        eye.position.set(x, headY + localY, z - 0.012);
    });

    for (let i = 0; i < 5; i++) {
        const t = -0.55 + i * 0.275;
        const dot = BABYLON.MeshBuilder.CreateSphere("smile" + i, { diameter: 0.042, segments: 8 }, scene);
        dot.material = blackMat;
        const x = Math.sin(t) * 0.2;
        const localY = -0.2 - Math.cos(t) * 0.035;
        const z = -Math.sqrt(Math.max(0.001, headR * headR - x * x - localY * localY));
        dot.position.set(x, headY + localY, z - 0.006);
    }

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.5,
        diameterTop: 0,
        diameterBottom: 0.12,
        tessellation: 12
    }, scene);
    nose.material = carrotMat;
    nose.rotation.x = -Math.PI / 2 - 0.34;
    nose.position.set(0, headY + 0.01, -headR + 0.05);

    for (let i = 0; i < 3; i++) {
        const btn = BABYLON.MeshBuilder.CreateSphere("button" + i, { diameter: 0.12, segments: 12 }, scene);
        btn.material = blackMat;
        const localY = 0.3 - i * 0.28;
        const z = -Math.sqrt(Math.max(0.001, midR * midR - localY * localY));
        btn.position.set(0, midY + localY, z - 0.01);
    }

    const hatRoot = new BABYLON.TransformNode("hatRoot", scene);
    hatRoot.position.set(0, headY + headR - 0.06, 0.02);
    hatRoot.rotation.z = -0.1;
    hatRoot.rotation.x = 0.1;

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", { height: 0.07, diameter: 1.2, tessellation: 32 }, scene);
    brim.material = hatMat;
    brim.parent = hatRoot;

    const crown = BABYLON.MeshBuilder.CreateCylinder("crown", { height: 0.7, diameter: 0.56, tessellation: 28 }, scene);
    crown.material = hatMat;
    crown.parent = hatRoot;
    crown.position.y = 0.385;

    const band = BABYLON.MeshBuilder.CreateCylinder("band", { height: 0.11, diameter: 0.6, tessellation: 28 }, scene);
    band.material = blackMat;
    band.parent = hatRoot;
    band.position.y = 0.12;

    const neckY = headY - headR + 0.06;
    const wrap = BABYLON.MeshBuilder.CreateTorus("scarf", { diameter: 0.76, thickness: 0.12, tessellation: 28 }, scene);
    wrap.material = scarfMat;
    wrap.position.y = neckY;
    wrap.scaling.y = 0.4;

    const endA = BABYLON.MeshBuilder.CreateBox("scarfA", { width: 0.2, height: 0.82, depth: 0.05 }, scene);
    endA.material = scarfMat;
    endA.position.set(-0.2, neckY - 0.44, -0.32);
    endA.rotation.z = 0.16;
    endA.rotation.y = 0.2;

    const endB = BABYLON.MeshBuilder.CreateBox("scarfB", { width: 0.18, height: 0.58, depth: 0.05 }, scene);
    endB.material = scarfMat;
    endB.position.set(0.08, neckY - 0.3, -0.36);
    endB.rotation.z = -0.1;
    endB.rotation.y = -0.12;

    const makeArm = (name, xSign) => {
        const pivot = new BABYLON.TransformNode(name + "Pivot", scene);
        pivot.position.set(xSign * midR * 0.62, midY + 0.2, 0.06);

        const arm = BABYLON.MeshBuilder.CreateCylinder(name, { height: 1.15, diameter: 0.085, tessellation: 8 }, scene);
        arm.material = armMat;
        arm.parent = pivot;
        arm.position.y = -0.58;

        const twigA = BABYLON.MeshBuilder.CreateCylinder(name + "A", { height: 0.26, diameter: 0.038, tessellation: 6 }, scene);
        twigA.material = armMat;
        twigA.parent = arm;
        twigA.position.set(0, -0.5, 0);
        twigA.rotation.z = xSign * 0.75;

        const twigB = BABYLON.MeshBuilder.CreateCylinder(name + "B", { height: 0.2, diameter: 0.032, tessellation: 6 }, scene);
        twigB.material = armMat;
        twigB.parent = arm;
        twigB.position.set(0, -0.46, 0.01);
        twigB.rotation.z = xSign * -0.5;
        twigB.rotation.x = 0.45;
        return pivot;
    };

    const rightPivot = makeArm("rightArm", -1);
    const leftPivot = makeArm("leftArm", 1);
    leftPivot.rotation.z = 0.62;
    leftPivot.rotation.x = 0.18;
    rightPivot.rotation.z = -0.55;
    rightPivot.rotation.x = 0.18;

    let phase = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(scene.getEngine().getDeltaTime() * 0.001, 0.05);
        const waving = !!(scene.metadata && scene.metadata.waving);
        phase += dt * (waving ? 7.5 : 1.1);
        const targetZ = waving ? -2.05 + Math.sin(phase) * 0.78 : -0.55 + Math.sin(phase) * 0.08;
        const targetX = waving ? 0.45 + Math.cos(phase) * 0.48 : 0.18 + Math.sin(phase * 0.8) * 0.04;
        const k = 1 - Math.exp(-dt * 8);
        rightPivot.rotation.z += (targetZ - rightPivot.rotation.z) * k;
        rightPivot.rotation.x += (targetX - rightPivot.rotation.x) * k;
    });

    return scene;
}
