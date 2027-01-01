const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.015, 0.03, 0.09, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera", -Math.PI / 2, 1.32, 6.8,
        new BABYLON.Vector3(0, 2.15, 0), scene
    );
    camera.fov = 0.72;
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.4;
    camera.upperRadiusLimit = 22;
    camera.wheelPrecision = 40;

    const fill = new BABYLON.HemisphericLight("fill", new BABYLON.Vector3(-0.2, 1, 0.4), scene);
    fill.intensity = 0.28;
    fill.diffuse = new BABYLON.Color3(0.45, 0.55, 0.85);
    fill.groundColor = new BABYLON.Color3(0.04, 0.05, 0.1);

    const mat = (name, r, g, b, er, eg, eb) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(0.12, 0.12, 0.14);
        if (er) m.emissiveColor = new BABYLON.Color3(er, eg, eb);
        return m;
    };
    const snow = mat("snow", 0.94, 0.96, 0.99);
    snow.specularColor = new BABYLON.Color3(0.3, 0.32, 0.36);
    const coal = mat("coal", 0.04, 0.04, 0.05);
    const carrot = mat("carrot", 0.96, 0.42, 0.06);
    const navy = mat("navy", 0.06, 0.09, 0.32);
    navy.specularColor = new BABYLON.Color3(0.5, 0.55, 0.75);
    navy.specularPower = 48;
    const scarfMat = mat("scarf", 0.95, 0.4, 0.07);
    const wood = mat("wood", 0.36, 0.22, 0.1);
    const metal = mat("metal", 0.28, 0.2, 0.1);
    metal.specularColor = new BABYLON.Color3(0.55, 0.45, 0.25);
    const glow = mat("glow", 1, 0.68, 0.22, 1, 0.5, 0.08);
    const starMat = mat("star", 0.9, 0.92, 1, 0.95, 0.96, 1);

    const ground = BABYLON.MeshBuilder.CreateCylinder("ground", { diameter: 20, height: 0.12 }, scene);
    ground.position.y = -0.06;
    ground.material = mat("gmat", 0.78, 0.84, 0.92);

    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", { diameter: 1.72, segments: 20 }, scene);
    bottom.position.y = 0.84;
    bottom.material = snow;
    const mid = BABYLON.MeshBuilder.CreateSphere("mid", { diameter: 1.26, segments: 20 }, scene);
    mid.position.y = 2.08;
    mid.material = snow;
    const head = BABYLON.MeshBuilder.CreateSphere("head", { diameter: 0.9, segments: 20 }, scene);
    head.position.y = 2.98;
    head.material = snow;

    const eye = BABYLON.MeshBuilder.CreateSphere("eyeL", { diameter: 0.1 }, scene);
    eye.position.set(-0.16, 3.08, 0.41);
    eye.material = coal;
    eye.clone("eyeR").position.x = 0.16;

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        diameterTop: 0, diameterBottom: 0.11, height: 0.46, tessellation: 8
    }, scene);
    nose.material = carrot;
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.94, 0.62);

    [[0, 2.8, 0.43], [-0.12, 2.76, 0.42], [0.12, 2.76, 0.42], [-0.2, 2.81, 0.38], [0.2, 2.81, 0.38]]
        .forEach((p, i) => {
            const dot = BABYLON.MeshBuilder.CreateSphere("mouth" + i, { diameter: 0.045 }, scene);
            dot.position.set(p[0], p[1], p[2]);
            dot.material = coal;
        });
    [2.22, 2.0, 1.78].forEach((y, i) => {
        const btn = BABYLON.MeshBuilder.CreateSphere("btn" + i, { diameter: 0.09 }, scene);
        btn.position.set(0, y, 0.64);
        btn.material = coal;
    });

    const twig = (parent, name, y, rot, len) => {
        const t = BABYLON.MeshBuilder.CreateCylinder(name, {
            diameterTop: 0, diameterBottom: 0.032, height: len, tessellation: 5
        }, scene);
        t.material = wood;
        t.parent = parent;
        t.position.y = y;
        t.rotation.z = rot;
    };
    const arm = (side) => {
        const a = BABYLON.MeshBuilder.CreateCylinder("arm" + side, {
            diameterTop: 0.03, diameterBottom: 0.065, height: 1.12, tessellation: 6
        }, scene);
        a.material = wood;
        a.position.set(side * 0.7, 2.16, 0.08);
        a.rotation.set(0.4, side * 0.25, side * -1.02);
        twig(a, "twA" + side, 0.32, side * 0.85, 0.36);
        twig(a, "twB" + side, 0.08, side * -0.75, 0.26);
    };
    arm(1);
    arm(-1);

    const brim = BABYLON.MeshBuilder.CreateCylinder("brim", { diameter: 0.98, height: 0.04, tessellation: 24 }, scene);
    brim.position.y = 3.4;
    brim.material = navy;
    const crown = BABYLON.MeshBuilder.CreateCylinder("crown", { diameter: 0.52, height: 0.52, tessellation: 20 }, scene);
    crown.position.y = 3.68;
    crown.material = navy;
    const band = BABYLON.MeshBuilder.CreateCylinder("band", { diameter: 0.545, height: 0.07, tessellation: 20 }, scene);
    band.position.y = 3.46;
    band.material = coal;

    const wrap = BABYLON.MeshBuilder.CreateTorus("wrap", { diameter: 0.76, thickness: 0.1, tessellation: 18 }, scene);
    wrap.position.y = 2.56;
    wrap.rotation.x = Math.PI / 2;
    wrap.rotation.z = 0.4;
    wrap.material = scarfMat;
    const tail = BABYLON.MeshBuilder.CreateBox("tail", { width: 0.14, height: 0.58, depth: 0.045 }, scene);
    tail.material = scarfMat;
    tail.position.set(0.26, 2.22, 0.36);
    tail.rotation.set(0.12, 0.2, 0.2);
    const tail2 = tail.clone("tail2");
    tail2.position.x = 0.42;
    tail2.rotation.z = -0.15;

    const lx = 1.28, lz = 0.95;
    const post = BABYLON.MeshBuilder.CreateCylinder("post", { diameter: 0.035, height: 0.28 }, scene);
    post.position.set(lx, 0.14, lz);
    post.material = metal;
    const chamber = BABYLON.MeshBuilder.CreateCylinder("chamber", { diameter: 0.24, height: 0.3, tessellation: 8 }, scene);
    chamber.position.set(lx, 0.42, lz);
    chamber.material = glow;
    const cap = BABYLON.MeshBuilder.CreateCylinder("cap", {
        diameterTop: 0, diameterBottom: 0.32, height: 0.14, tessellation: 8
    }, scene);
    cap.position.set(lx, 0.64, lz);
    cap.material = metal;
    const ring = BABYLON.MeshBuilder.CreateTorus("ring", { diameter: 0.18, thickness: 0.016, tessellation: 10 }, scene);
    ring.position.set(lx, 0.74, lz);
    ring.material = metal;

    const lamp = new BABYLON.PointLight("lamp", new BABYLON.Vector3(lx, 0.42, lz), scene);
    lamp.diffuse = new BABYLON.Color3(1, 0.62, 0.22);
    lamp.specular = new BABYLON.Color3(1, 0.7, 0.35);
    lamp.intensity = 14;
    lamp.range = 7;

    const pool = BABYLON.MeshBuilder.CreateCylinder("pool", { diameter: 1.3, height: 0.02 }, scene);
    pool.position.set(lx, 0.02, lz);
    pool.material = mat("pool", 1, 0.62, 0.22, 0.55, 0.24, 0.04);

    for (let i = 0; i < 42; i++) {
        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, {
            diameter: 0.04 + (i % 4) * 0.02, segments: 4
        }, scene);
        const a = i * 2.399963;
        star.position.set(Math.cos(a) * (7 + i % 8), 7 + (i * 13) % 14, Math.sin(a) * (7 + i % 8));
        star.material = starMat;
    }

    return scene;
};
