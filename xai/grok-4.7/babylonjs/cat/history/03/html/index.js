const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.94, 0.90, 0.86, 1);
    scene.ambientColor = new BABYLON.Color3(0.32, 0.28, 0.25);
    const side = Math.min(canvas.width || 720, canvas.height || 720);
    engine.setSize(side, side);

    const camera = new BABYLON.ArcRotateCamera("cam", -0.82, 1.06, 2.65, new BABYLON.Vector3(0, 0.38, 0), scene);
    camera.attachControl(canvas, true);
    camera.fov = 0.7;
    camera.lowerRadiusLimit = 1.4;
    camera.upperRadiusLimit = 8;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = 1.45;
    camera.minZ = 0.02;
    camera.wheelPrecision = 40;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.2, 1, 0.15), scene);
    hemi.intensity = 0.62;
    hemi.groundColor = new BABYLON.Color3(0.30, 0.24, 0.18);
    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.4, -1, -0.28), scene);
    sun.position = new BABYLON.Vector3(3.2, 6.5, 2.2);
    sun.intensity = 0.9;
    const sg = new BABYLON.ShadowGenerator(1024, sun);
    sg.useBlurExponentialShadowMap = true;
    sg.blurKernel = 28;
    sg.setDarkness(0.38);
    sg.bias = 0.0015;

    const mat = (name, r, g, b, spec = 0.04) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        return m;
    };
    const white = mat("white", 0.96, 0.94, 0.91);
    const orange = mat("orange", 0.86, 0.46, 0.16);
    const black = mat("black", 0.11, 0.09, 0.08);
    const pink = mat("pink", 0.91, 0.58, 0.56);
    const noseC = mat("nose", 0.84, 0.40, 0.44, 0.12);
    const dark = mat("dark", 0.07, 0.06, 0.06, 0.01);
    const whisk = mat("whisk", 0.72, 0.70, 0.66, 0.25);
    const wood = mat("wood", 0.58, 0.38, 0.18, 0.05);
    const floorC = mat("floor", 0.50, 0.43, 0.36);

    const cast = (mesh) => { sg.addShadowCaster(mesh, true); return mesh; };
    const blob = (name, d, x, y, z, sx, sy, sz, material, parent) => {
        const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: d, segments: 12 }, scene);
        mesh.position.set(x, y, z);
        mesh.scaling.set(sx, sy, sz);
        mesh.material = material;
        mesh.parent = parent;
        return mesh;
    };
    const cone = (name, h, db, parent, x, y, z, rx, ry, rz, material) => {
        const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: h, diameterBottom: db, diameterTop: 0, tessellation: 7
        }, scene);
        mesh.parent = parent;
        mesh.position.set(x, y, z);
        mesh.rotation.set(rx, ry, rz);
        mesh.material = material;
        return mesh;
    };

    const floor = BABYLON.MeshBuilder.CreateGround("floor", { width: 16, height: 16 }, scene);
    floor.material = floorC;
    floor.receiveShadows = true;

    const bowl = cast(BABYLON.MeshBuilder.CreateLathe("bowl", {
        shape: [
            new BABYLON.Vector3(0.18, 0, 0),
            new BABYLON.Vector3(0.88, 0.03, 0),
            new BABYLON.Vector3(1.04, 0.2, 0),
            new BABYLON.Vector3(1.1, 0.4, 0),
            new BABYLON.Vector3(1.0, 0.52, 0)
        ],
        tessellation: 28,
        sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene));
    bowl.material = wood;
    bowl.receiveShadows = true;
    for (let i = 0; i < 3; i++) {
        const ring = BABYLON.MeshBuilder.CreateTorus("ring" + i, { diameter: 2.04 - i * 0.1, thickness: 0.03, tessellation: 28 }, scene);
        ring.position.y = 0.14 + i * 0.13;
        ring.material = wood;
    }
    const rim = BABYLON.MeshBuilder.CreateTorus("rim", { diameter: 2.16, thickness: 0.065, tessellation: 32 }, scene);
    rim.position.y = 0.52;
    rim.material = wood;
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const slat = BABYLON.MeshBuilder.CreateCylinder("slat" + i, { height: 0.5, diameter: 0.028, tessellation: 5 }, scene);
        slat.position.set(Math.cos(a) * 1.02, 0.26, Math.sin(a) * 1.02);
        slat.material = wood;
    }

    const cat = new BABYLON.TransformNode("cat", scene);
    cat.position.y = 0.15;
    const body = cast(blob("body", 1.08, 0.02, 0.2, 0, 1.18, 0.66, 0.92, white, cat));
    cast(blob("hind", 0.68, -0.34, 0.15, -0.1, 1.05, 0.78, 0.9, orange, cat));
    const chest = blob("chest", 0.52, 0.3, 0.15, 0.14, 1.05, 0.78, 0.82, white, cat);
    blob("patchB", 0.4, 0.1, 0.36, -0.24, 1.1, 0.42, 0.75, black, cat);
    blob("patchO", 0.34, -0.08, 0.34, 0.26, 1, 0.4, 0.85, orange, cat);
    blob("pawL", 0.2, 0.2, 0.02, 0.26, 1.25, 0.38, 0.72, white, cat);
    blob("pawR", 0.18, 0.36, 0.015, 0.2, 1.1, 0.36, 0.68, white, cat);

    const head = cast(blob("head", 0.5, 0.42, 0.2, 0.2, 1.02, 0.9, 1.06, white, cat));
    head.rotation.set(0.45, -0.25, 0.5);
    blob("cheekO", 0.2, -0.12, 0.0, 0.06, 1, 0.75, 0.65, orange, head);
    blob("cheekB", 0.16, 0.12, 0.05, -0.02, 0.9, 0.65, 0.6, black, head);
    blob("muz", 0.18, 0, -0.08, 0.16, 1.3, 0.6, 0.7, white, head);
    const earL = cone("earL", 0.17, 0.12, head, -0.12, 0.22, 0, 0.25, 0, 0.45, orange);
    const earR = cone("earR", 0.16, 0.11, head, 0.13, 0.21, -0.01, 0.2, 0, -0.4, black);
    cone("inL", 0.09, 0.055, earL, 0, -0.02, 0.02, 0, 0, 0, pink);
    cone("inR", 0.085, 0.05, earR, 0, -0.02, 0.02, 0, 0, 0, pink);
    blob("eyeL", 0.075, -0.08, 0.02, 0.2, 1.45, 0.12, 0.4, dark, head);
    blob("eyeR", 0.075, 0.09, 0.015, 0.2, 1.4, 0.12, 0.4, dark, head);
    cone("nose", 0.04, 0.05, head, 0, -0.05, 0.25, Math.PI / 2, 0, 0, noseC);
    for (let s = -1; s <= 1; s += 2) {
        for (let k = 0; k < 3; k++) {
            const w = BABYLON.MeshBuilder.CreateCylinder("wh" + s + k, { height: 0.34, diameter: 0.005, tessellation: 4 }, scene);
            w.parent = head;
            w.material = whisk;
            w.position.set(s * 0.15, -0.05 + k * 0.012, 0.18);
            w.rotation.set((k - 1) * 0.15, 0, s * 1.22);
        }
    }

    const path = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const a = 0.15 + t * 2.45;
        path.push(new BABYLON.Vector3(Math.cos(a) * 0.56, 0.2 + Math.sin(t * Math.PI) * 0.035, Math.sin(a) * 0.38));
    }
    const tail = cast(BABYLON.MeshBuilder.CreateTube("tail", {
        path, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL,
        radiusFunction: (i) => 0.072 - i * 0.0028
    }, scene));
    tail.parent = cat;
    tail.material = orange;
    const tip = path[16];
    blob("tip", 0.09, tip.x, tip.y, tip.z, 1, 0.8, 1, black, cat);
    for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.38;
        cone("fur" + i, 0.07, 0.04, body, Math.cos(a) * 0.5, 0.32, Math.sin(a) * 0.4, -0.7, 0, a, i % 3 === 0 ? black : i % 3 === 1 ? orange : white);
    }

    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        time += scene.getEngine().getDeltaTime() * 0.001;
        const br = Math.sin(time * 2.3) * 0.5 + 0.5;
        body.scaling.y = 0.66 + br * 0.028;
        chest.position.y = 0.15 + br * 0.014;
        cat.position.y = 0.15 + br * 0.007;
    });
    return scene;
};
