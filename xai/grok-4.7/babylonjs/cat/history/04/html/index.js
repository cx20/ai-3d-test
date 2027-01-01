const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.01, 0.014, 0.04, 1);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.07;
    scene.fogColor = new BABYLON.Color3(0.01, 0.014, 0.04);

    const camera = new BABYLON.ArcRotateCamera("cam", Math.PI / 2, 1.5, 2.55, new BABYLON.Vector3(0, 1.4, 0), scene);
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.minZ = 0.04;
    camera.lowerRadiusLimit = 1.2;
    camera.upperRadiusLimit = 20;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.7;
    camera.wheelPrecision = 50;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 1, 0.4), scene);
    hemi.intensity = 0.28;
    hemi.diffuse = new BABYLON.Color3(0.4, 0.48, 0.7);
    hemi.groundColor = new BABYLON.Color3(0.015, 0.012, 0.02);

    const moonLight = new BABYLON.DirectionalLight("moonLight", new BABYLON.Vector3(0.35, -1, 0.1), scene);
    moonLight.position.set(-3, 8, 1);
    moonLight.intensity = 1.2;
    moonLight.diffuse = new BABYLON.Color3(0.75, 0.82, 1);
    moonLight.specular = new BABYLON.Color3(0.9, 0.93, 1);
    moonLight.autoCalcShadowZBounds = true;

    const rim = new BABYLON.DirectionalLight("rim", new BABYLON.Vector3(-0.2, -0.3, 1), scene);
    rim.intensity = 1.9;
    rim.diffuse = new BABYLON.Color3(0.5, 0.65, 1);
    rim.specular = new BABYLON.Color3(1, 0.97, 0.9);

    const sg = new BABYLON.ShadowGenerator(1024, moonLight);
    sg.useContactHardeningShadow = true;
    sg.contactHardeningLightSizeUVRatio = 0.05;
    sg.bias = 0.001;
    sg.normalBias = 0.02;
    sg.setDarkness(0.3);

    const mat = (name, d, e, sp) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = d;
        if (e) m.emissiveColor = e;
        m.specularColor = sp || new BABYLON.Color3(0.04, 0.04, 0.05);
        return m;
    };
    const fur = mat("fur", new BABYLON.Color3(0.028, 0.028, 0.032), new BABYLON.Color3(0.012, 0.014, 0.02), new BABYLON.Color3(0.75, 0.8, 0.95));
    fur.specularPower = 28;
    const gold = mat("gold", new BABYLON.Color3(0.5, 0.32, 0.05), new BABYLON.Color3(1, 0.78, 0.16));
    const pink = mat("pink", new BABYLON.Color3(0.45, 0.15, 0.17));
    const dark = mat("dark", new BABYLON.Color3(0.008, 0.008, 0.01));
    const wallMat = mat("wall", new BABYLON.Color3(0.5, 0.51, 0.54));
    const houseMat = mat("house", new BABYLON.Color3(0.17, 0.18, 0.22));
    const roofMat = mat("roof", new BABYLON.Color3(0.28, 0.1, 0.1));
    const groundMat = mat("ground", new BABYLON.Color3(0.045, 0.05, 0.06));
    const moonMat = mat("moon", new BABYLON.Color3(1, 0.96, 0.82), new BABYLON.Color3(1, 0.97, 0.86));
    moonMat.disableLighting = true;
    const whiskerMat = mat("whisker", new BABYLON.Color3(0.85, 0.85, 0.88), new BABYLON.Color3(0.35, 0.35, 0.38));

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 40, height: 40 }, scene);
    ground.material = groundMat;
    ground.receiveShadows = true;
    const wall = BABYLON.MeshBuilder.CreateBox("wall", { width: 8.6, height: 1.12, depth: 0.42 }, scene);
    wall.position.y = 0.56;
    wall.material = wallMat;
    wall.receiveShadows = true;
    for (let i = -3; i <= 3; i++) {
        const post = BABYLON.MeshBuilder.CreateBox("post", { width: 0.1, height: 1.28, depth: 0.1 }, scene);
        post.position.set(i * 1.2, 0.64, 0.24);
        post.material = wallMat;
        post.receiveShadows = true;
    }
    [[-0.5, -3.6, 1.7, 1.5, 0.9], [1.7, -4.4, 2.1, 1.9, 1.05], [3.8, -3.2, 1.3, 1.2, 0.75]].forEach(([x, z, w, h, rh]) => {
        const b = BABYLON.MeshBuilder.CreateBox("house", { width: w, height: h, depth: w * 0.7 }, scene);
        b.position.set(x, h / 2, z);
        b.material = houseMat;
        b.receiveShadows = true;
        const roof = BABYLON.MeshBuilder.CreateCylinder("roof", { height: rh, diameterTop: 0, diameterBottom: w * 1.15, tessellation: 4 }, scene);
        roof.position.set(x, h + rh * 0.4, z);
        roof.rotation.y = Math.PI / 4;
        roof.material = roofMat;
        roof.receiveShadows = true;
    });

    const moon = BABYLON.MeshBuilder.CreateSphere("moon", { diameter: 0.78, segments: 16 }, scene);
    moon.position.set(-1.2, 2.65, -1.6);
    moon.material = moonMat;
    for (let i = 0; i < 12; i++) {
        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, { diameter: 0.02 + (i % 3) * 0.01, segments: 3 }, scene);
        star.position.set(-3.2 + (i % 7) * 0.9, 2.25 + (i % 4) * 0.3, -1.1 - (i % 5) * 0.65);
        star.material = moonMat;
    }

    const cat = new BABYLON.TransformNode("cat", scene);
    cat.position.y = 1.12;
    const cast = (mesh) => { mesh.material = fur; sg.addShadowCaster(mesh); return mesh; };
    const sph = (n, d, x, y, z, sx, sy, sz) => {
        const m = cast(BABYLON.MeshBuilder.CreateSphere(n, { diameter: d, segments: 10 }, scene));
        m.parent = cat;
        m.position.set(x, y, z);
        if (sx) m.scaling.set(sx, sy, sz);
        return m;
    };
    sph("body", 1, 0.06, 0.44, 0, 1.15, 0.48, 0.4);
    sph("haunch", 0.58, -0.38, 0.46, 0, 0.82, 0.52, 0.46);
    const head = sph("head", 0.42, 0.76, 0.64, 0);
    const muzzle = cast(BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.17, segments: 8 }, scene));
    muzzle.parent = head;
    muzzle.position.set(0.14, -0.055, 0);
    muzzle.scaling.set(1.1, 0.7, 1.15);
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", { height: 0.04, diameterTop: 0, diameterBottom: 0.038, tessellation: 6 }, scene);
    nose.parent = muzzle;
    nose.position.set(0.065, 0.02, 0);
    nose.rotation.z = -Math.PI / 2;
    nose.material = pink;

    const ears = [];
    const eyes = [];
    [1, -1].forEach((s) => {
        const ear = BABYLON.MeshBuilder.CreateCylinder("ear", { height: 0.18, diameterTop: 0, diameterBottom: 0.11, tessellation: 5 }, scene);
        ear.parent = head;
        ear.position.set(-0.02, 0.17, s * 0.08);
        ear.rotation.set(s * 0.3, 0, -0.18);
        ear.material = fur;
        sg.addShadowCaster(ear);
        const inner = BABYLON.MeshBuilder.CreateCylinder("inner", { height: 0.1, diameterTop: 0, diameterBottom: 0.055, tessellation: 5 }, scene);
        inner.parent = ear;
        inner.position.set(0.008, 0.01, s * 0.01);
        inner.material = pink;
        ears.push(ear);
        const eye = BABYLON.MeshBuilder.CreateSphere("eye", { diameter: 0.07, segments: 8 }, scene);
        eye.parent = head;
        eye.position.set(0.13, 0.03, s * 0.15);
        eye.material = gold;
        const pupil = BABYLON.MeshBuilder.CreateBox("pupil", { width: 0.01, height: 0.044, depth: 0.01 }, scene);
        pupil.parent = eye;
        pupil.position.set(0.006, 0, s * 0.028);
        pupil.material = dark;
        eyes.push(eye);
        for (let w = -1; w <= 1; w++) {
            const wh = BABYLON.MeshBuilder.CreateBox("wh", { width: 0.3, height: 0.006, depth: 0.006 }, scene);
            wh.parent = muzzle;
            wh.position.set(0.12, w * 0.012, s * 0.035);
            wh.rotation.set(w * 0.1, s * 0.48, 0);
            wh.material = whiskerMat;
        }
    });
    for (let i = 0; i < 6; i++) {
        const tuft = BABYLON.MeshBuilder.CreateCylinder("tuft", { height: 0.08, diameterTop: 0, diameterBottom: 0.04, tessellation: 4 }, scene);
        tuft.parent = cat;
        tuft.position.set(-0.38 + i * 0.15, 0.68, 0);
        tuft.rotation.set(0.4, 0, -0.5);
        tuft.material = fur;
    }

    const tail = new BABYLON.TransformNode("tail", scene);
    tail.parent = cat;
    tail.position.set(-0.58, 0.52, 0);
    tail.rotation.z = 0.4;
    let tailParent = tail;
    [0.12, 0.1, 0.08, 0.065, 0.05].forEach((d, i) => {
        const piv = new BABYLON.TransformNode("tp" + i, scene);
        piv.parent = tailParent;
        piv.position.y = i ? 0.1 : 0;
        piv.rotation.z = i ? 0.24 : 0;
        const seg = cast(BABYLON.MeshBuilder.CreateSphere("ts" + i, { diameter: d, segments: 6 }, scene));
        seg.parent = piv;
        seg.position.y = 0.065;
        tailParent = piv;
    });
    const tip = BABYLON.MeshBuilder.CreateCylinder("tailTip", { height: 0.08, diameterTop: 0, diameterBottom: 0.04, tessellation: 5 }, scene);
    tip.parent = tailParent;
    tip.position.y = 0.12;
    tip.material = fur;

    const legs = [[0.3, 0.11, 0], [0.3, -0.11, Math.PI], [-0.34, 0.11, Math.PI], [-0.34, -0.11, 0]].map(([x, z, phase]) => {
        const hip = new BABYLON.TransformNode("hip", scene);
        hip.parent = cat;
        hip.position.set(x, 0.32, z);
        const upper = cast(BABYLON.MeshBuilder.CreateCylinder("up", { height: 0.17, diameterTop: 0.07, diameterBottom: 0.05, tessellation: 6 }, scene));
        upper.parent = hip;
        upper.position.y = -0.085;
        const knee = new BABYLON.TransformNode("knee", scene);
        knee.parent = hip;
        knee.position.y = -0.17;
        const lower = cast(BABYLON.MeshBuilder.CreateCylinder("lo", { height: 0.14, diameterTop: 0.045, diameterBottom: 0.03, tessellation: 6 }, scene));
        lower.parent = knee;
        lower.position.y = -0.07;
        const paw = cast(BABYLON.MeshBuilder.CreateSphere("paw", { diameter: 0.07, segments: 5 }, scene));
        paw.parent = lower;
        paw.position.y = -0.085;
        paw.scaling.set(1.25, 0.4, 0.85);
        return { hip, knee, phase };
    });

    const glow = new BABYLON.HighlightLayer("glow", scene);
    glow.addMesh(moon, new BABYLON.Color3(1, 0.95, 0.75));
    eyes.forEach((e) => glow.addMesh(e, new BABYLON.Color3(1, 0.8, 0.22)));

    let t = 0;
    scene.registerBeforeRender(() => {
        const dt = engine.getDeltaTime() * 0.001;
        t += dt;
        const w = t * 6;
        const dir = Math.cos(t * 0.4) >= 0 ? 0 : Math.PI;
        cat.rotation.y += (dir - cat.rotation.y) * Math.min(1, dt * 5);
        cat.position.x = Math.sin(t * 0.4) * 0.32;
        cat.position.y = 1.12 + Math.abs(Math.sin(w)) * 0.014;
        cat.rotation.z = Math.sin(w) * 0.02;
        head.rotation.z = Math.sin(w + 0.4) * 0.04;
        ears[0].rotation.x = 0.3 + Math.sin(t * 1.5) * 0.04;
        ears[1].rotation.x = -0.3 + Math.sin(t * 1.5 + 1) * 0.04;
        const blink = Math.pow(Math.max(0, Math.sin(t * 0.75)), 48);
        eyes.forEach((e) => { e.scaling.y = 1 - blink * 0.9; });
        tail.rotation.y = Math.sin(t * 2.2) * 0.22;
        tail.rotation.z = 0.4 + Math.sin(t * 1.6) * 0.06;
        legs.forEach((l) => {
            const s = Math.sin(w + l.phase);
            l.hip.rotation.z = s * 0.55;
            l.knee.rotation.z = 0.1 + Math.max(0, -s) * 0.6;
        });
    });
    return scene;
};
