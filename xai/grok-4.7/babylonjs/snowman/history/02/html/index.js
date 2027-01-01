function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.62, 0.36, 0.38, 1);
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = new BABYLON.Color3(0.66, 0.4, 0.38);
    scene.fogStart = 18;
    scene.fogEnd = 46;

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 2 - 0.16,
        1.2,
        8.3,
        new BABYLON.Vector3(0.95, 2.4, 0),
        scene
    );
    camera.fov = 0.74;
    camera.minZ = 0.05;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 24;
    camera.lowerBetaLimit = 0.28;
    camera.upperBetaLimit = 1.48;
    camera.wheelPrecision = 45;
    camera.attachControl(canvas, true);

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0.15), scene);
    hemi.intensity = 0.42;
    hemi.diffuse = new BABYLON.Color3(0.9, 0.64, 0.58);
    hemi.groundColor = new BABYLON.Color3(0.16, 0.13, 0.15);
    hemi.specular = new BABYLON.Color3(0.08, 0.08, 0.08);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.85, -0.62, -0.4), scene);
    sun.diffuse = new BABYLON.Color3(1, 0.48, 0.22);
    sun.intensity = 0.82;

    const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(-0.15, -0.28, -1), scene);
    fill.diffuse = new BABYLON.Color3(1, 0.74, 0.58);
    fill.intensity = 0.48;

    function makeMat(name, r, g, b, spec, er, eg, eb) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        if (er !== undefined) m.emissiveColor = new BABYLON.Color3(er, eg, eb);
        return m;
    }

    const snowMat = makeMat("snow", 0.94, 0.96, 0.98, 0.12, 0.08, 0.08, 0.1);
    const capSnowMat = makeMat("capSnow", 0.96, 0.97, 1, 0.1, 0.1, 0.1, 0.12);
    const eyeMat = makeMat("eye", 0.02, 0.02, 0.025, 0.4);
    eyeMat.specularPower = 28;
    const catchMat = makeMat("catch", 1, 1, 1, 0.1, 0.85, 0.85, 0.9);
    const noseMat = makeMat("nose", 0.95, 0.42, 0.06, 0.12, 0.12, 0.04, 0);
    const woodMat = makeMat("wood", 0.38, 0.22, 0.1, 0.04);
    const hatMat = makeMat("hat", 0.82, 0.09, 0.13, 0.06, 0.12, 0.015, 0.02);
    const scarfMat = makeMat("scarf", 0.1, 0.58, 0.26, 0.05, 0.02, 0.07, 0.03);
    const treeMat = makeMat("tree", 0.08, 0.36, 0.16, 0.03, 0.01, 0.03, 0.01);
    const trunkMat = makeMat("trunk", 0.32, 0.18, 0.09, 0.03);
    const groundMat = makeMat("ground", 0.76, 0.8, 0.8, 0.03, 0.04, 0.04, 0.05);
    const grassMat = makeMat("grass", 0.16, 0.32, 0.12, 0.02);
    const hillMat = makeMat("hill", 0.32, 0.22, 0.28, 0.02, 0.04, 0.02, 0.03);

    function cone(name, height, diameterBottom, x, y, z, material, tessellation) {
        const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: height,
            diameterTop: 0,
            diameterBottom: diameterBottom,
            tessellation: tessellation || 14
        }, scene);
        mesh.position.set(x, y, z);
        mesh.material = material;
        return mesh;
    }

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 70, height: 70 }, scene);
    ground.material = groundMat;

    const mound = BABYLON.MeshBuilder.CreateSphere("mound", { diameter: 1.8, segments: 12 }, scene);
    mound.scaling.set(1.7, 0.18, 1.35);
    mound.position.set(0.1, 0.04, 0.1);
    mound.material = snowMat;

    const treeMound = BABYLON.MeshBuilder.CreateSphere("treeMound", { diameter: 1.5, segments: 10 }, scene);
    treeMound.scaling.set(1.6, 0.16, 1.3);
    treeMound.position.set(2.6, 0.03, -0.3);
    treeMound.material = snowMat;

    [[-2.2, 1.1], [1.7, 1.5], [4.1, 0.5], [-3.1, -0.8], [3.8, -1.4], [0.6, -2.1], [-1.4, 2.3], [5.1, 1.6], [2.1, 2.2], [-4.2, 1.8]].forEach(function (p, i) {
        cone("grass" + i, 0.22 + (i % 3) * 0.06, 0.1, p[0], 0.1, p[1], grassMat, 5);
    });

    [[-9, -12, 7], [8, -14, 8], [0, -18, 10]].forEach(function (h, i) {
        const hill = BABYLON.MeshBuilder.CreateSphere("hill" + i, { diameter: h[2], segments: 8 }, scene);
        hill.scaling.y = 0.32;
        hill.position.set(h[0], -0.6, h[1]);
        hill.material = hillMat;
    });

    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", { diameter: 2, segments: 28 }, scene);
    bottom.position.y = 1;
    bottom.material = snowMat;

    const mid = BABYLON.MeshBuilder.CreateSphere("mid", { diameter: 1.44, segments: 28 }, scene);
    mid.position.y = 2.5;
    mid.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 1.04, segments: 28 }, scene);
    head.position.y = 3.52;
    head.material = snowMat;

    [[-0.15, 3.64, 0.43], [0.15, 3.64, 0.43]].forEach(function (p, i) {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + i, { diameter: 0.13, segments: 12 }, scene);
        eye.position.set(p[0], p[1], p[2]);
        eye.material = eyeMat;
        const glint = BABYLON.MeshBuilder.CreateSphere("glint" + i, { diameter: 0.035, segments: 6 }, scene);
        glint.position.set(p[0] + 0.03, p[1] + 0.03, p[2] + 0.055);
        glint.material = catchMat;
    });

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.5,
        diameterBottom: 0.12,
        diameterTop: 0,
        tessellation: 10
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.46, 0.72);
    nose.material = noseMat;

    [[-0.16, 3.3, 0.4], [-0.06, 3.26, 0.45], [0.06, 3.26, 0.45], [0.16, 3.3, 0.4]].forEach(function (p, i) {
        const dot = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.05, segments: 8 }, scene);
        dot.position.set(p[0], p[1], p[2]);
        dot.material = eyeMat;
    });

    [[0, 2.78, 0.62], [0, 2.5, 0.66], [0, 2.22, 0.6]].forEach(function (p, i) {
        const btn = BABYLON.MeshBuilder.CreateSphere("btn" + i, { diameter: 0.1, segments: 10 }, scene);
        btn.position.set(p[0], p[1], p[2]);
        btn.material = eyeMat;
    });

    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", { diameter: 1.12, thickness: 0.16, tessellation: 28 }, scene);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 3.16;
    scarf.material = scarfMat;

    const knot = BABYLON.MeshBuilder.CreateSphere("knot", { diameter: 0.22, segments: 12 }, scene);
    knot.scaling.set(1.15, 0.8, 0.85);
    knot.position.set(0.02, 3.12, 0.52);
    knot.material = scarfMat;

    const tailA = BABYLON.MeshBuilder.CreateBox("tailA", { width: 0.2, height: 0.82, depth: 0.07 }, scene);
    tailA.position.set(-0.16, 2.68, 0.58);
    tailA.rotation.z = 0.16;
    tailA.rotation.x = -0.08;
    tailA.material = scarfMat;

    const tailB = BABYLON.MeshBuilder.CreateBox("tailB", { width: 0.18, height: 0.68, depth: 0.07 }, scene);
    tailB.position.set(0.16, 2.74, 0.56);
    tailB.rotation.z = -0.2;
    tailB.material = scarfMat;

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", { height: 0.13, diameter: 1.16, tessellation: 28 }, scene);
    brim.position.y = 3.98;
    brim.material = hatMat;

    const hat = BABYLON.MeshBuilder.CreateCylinder("hat", {
        height: 0.68,
        diameterBottom: 0.96,
        diameterTop: 0.72,
        tessellation: 28
    }, scene);
    hat.position.y = 4.38;
    hat.material = hatMat;

    [[4.16, 0.94], [4.34, 0.86], [4.5, 0.78]].forEach(function (rib, i) {
        const ring = BABYLON.MeshBuilder.CreateTorus("rib" + i, { diameter: rib[1], thickness: 0.038, tessellation: 22 }, scene);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = rib[0];
        ring.material = hatMat;
    });

    const pom = BABYLON.MeshBuilder.CreateSphere("pom", { diameter: 0.3, segments: 12 }, scene);
    pom.position.set(0.03, 4.82, 0.04);
    pom.material = hatMat;
    [[0.1, 4.86, 0.08], [-0.06, 4.8, 0.1]].forEach(function (p, i) {
        const fluff = BABYLON.MeshBuilder.CreateSphere("fluff" + i, { diameter: 0.16, segments: 8 }, scene);
        fluff.position.set(p[0], p[1], p[2]);
        fluff.material = hatMat;
    });

    function addArm(name, side) {
        const shoulder = new BABYLON.TransformNode(name + "Shoulder", scene);
        shoulder.position = new BABYLON.Vector3(-0.55 * side, 2.72, 0.08);
        shoulder.rotation.z = 1.12 * side;

        const arm = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 1.02,
            diameterBottom: 0.09,
            diameterTop: 0.04,
            tessellation: 6
        }, scene);
        arm.parent = shoulder;
        arm.position.y = 0.52;
        arm.material = woodMat;

        const twigA = BABYLON.MeshBuilder.CreateCylinder(name + "A", {
            height: 0.36,
            diameterBottom: 0.032,
            diameterTop: 0.012,
            tessellation: 5
        }, scene);
        twigA.parent = arm;
        twigA.position = new BABYLON.Vector3(0.02 * side, 0.1, 0);
        twigA.rotation.z = -0.9 * side;
        twigA.material = woodMat;

        const twigB = BABYLON.MeshBuilder.CreateCylinder(name + "B", {
            height: 0.28,
            diameterBottom: 0.026,
            diameterTop: 0.01,
            tessellation: 5
        }, scene);
        twigB.parent = arm;
        twigB.position = new BABYLON.Vector3(-0.01 * side, 0.28, 0);
        twigB.rotation.z = 0.75 * side;
        twigB.material = woodMat;
    }
    addArm("armL", 1);
    addArm("armR", -1);

    const tx = 2.6;
    const tz = -0.3;
    const trunk = BABYLON.MeshBuilder.CreateCylinder("trunk", { height: 0.7, diameter: 0.3, tessellation: 8 }, scene);
    trunk.position.set(tx, 0.35, tz);
    trunk.material = trunkMat;

    [[1.85, 2.25, 1.25], [1.55, 1.7, 2.15], [1.3, 1.2, 2.95], [1.1, 0.75, 3.65], [0.85, 0.42, 4.25]].forEach(function (t, i) {
        cone("fir" + i, t[0], t[1], tx, t[2], tz, treeMat, 12);
    });
    [[0.5, 0.85, 1.85], [0.42, 0.62, 2.62], [0.36, 0.45, 3.32], [0.3, 0.28, 3.95]].forEach(function (s, i) {
        cone("snowCap" + i, s[0], s[1], tx, s[2], tz, capSnowMat, 10);
    });
    [[-0.55, 1.45, 0.4], [0.5, 1.6, -0.15], [-0.4, 2.35, 0.28], [0.42, 2.5, -0.12], [-0.22, 3.15, 0.18], [0.28, 3.28, -0.08], [0.02, 4.15, 0.06]].forEach(function (p, i) {
        const bit = BABYLON.MeshBuilder.CreateSphere("snowBit" + i, { diameter: 0.16 + (i % 3) * 0.04, segments: 8 }, scene);
        bit.position.set(tx + p[0], p[1], tz + p[2]);
        bit.material = capSnowMat;
    });

    return scene;
}
