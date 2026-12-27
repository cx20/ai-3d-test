const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.012, 0.016, 0.045, 1);

    const side = 760;
    canvas.width = side;
    canvas.height = side;
    canvas.style.width = side + "px";
    canvas.style.height = side + "px";
    engine.setSize(side, side);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        1.25,
        3.15,
        new BABYLON.Vector3(0, 1.38, 0),
        scene
    );
    camera.fov = 0.58;
    camera.lowerRadiusLimit = 2.05;
    camera.upperRadiusLimit = 16;
    camera.wheelPrecision = 55;
    camera.attachControl(canvas, true);

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemi.intensity = 0.07;
    hemi.diffuse = new BABYLON.Color3(0.28, 0.34, 0.62);
    hemi.groundColor = new BABYLON.Color3(0.01, 0.012, 0.02);

    const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.12, -0.42, 1), scene);
    key.intensity = 0.28;
    key.diffuse = new BABYLON.Color3(0.45, 0.52, 0.78);
    key.specular = new BABYLON.Color3(0.2, 0.22, 0.3);

    const rim = new BABYLON.DirectionalLight("rim", new BABYLON.Vector3(-0.55, -0.28, -1), scene);
    rim.intensity = 1.45;
    rim.diffuse = new BABYLON.Color3(0.78, 0.86, 1);
    rim.specular = new BABYLON.Color3(1, 0.92, 0.72);

    const moonLight = new BABYLON.DirectionalLight("moonLight", new BABYLON.Vector3(0.42, -1, -0.18), scene);
    moonLight.position = new BABYLON.Vector3(-2.2, 7.5, 2.4);
    moonLight.intensity = 0.62;
    moonLight.diffuse = new BABYLON.Color3(0.72, 0.8, 1);
    moonLight.specular = new BABYLON.Color3(0.45, 0.5, 0.65);

    const shadows = new BABYLON.ShadowGenerator(1024, moonLight);
    shadows.useBlurExponentialShadowMap = true;
    shadows.blurKernel = 18;
    shadows.darkness = 0.38;
    shadows.bias = 0.0015;

    const mat = (name, diffuse, spec, power, emissive) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = diffuse;
        m.specularColor = spec || new BABYLON.Color3(0.15, 0.15, 0.16);
        m.specularPower = power || 48;
        if (emissive) m.emissiveColor = emissive;
        return m;
    };

    const fur = mat("fur", new BABYLON.Color3(0.025, 0.025, 0.03), new BABYLON.Color3(0.55, 0.52, 0.42), 28);
    const furEdge = mat("furEdge", new BABYLON.Color3(0.07, 0.07, 0.08), new BABYLON.Color3(0.95, 0.9, 0.75), 18);
    const skin = mat("skin", new BABYLON.Color3(0.015, 0.015, 0.018), new BABYLON.Color3(0.25, 0.24, 0.22), 40);
    const gold = mat("gold", new BABYLON.Color3(0.35, 0.22, 0.02), new BABYLON.Color3(1, 0.85, 0.4), 20, new BABYLON.Color3(1, 0.68, 0.12));
    const pupilMat = mat("pupil", new BABYLON.Color3(0.01, 0.01, 0.01), new BABYLON.Color3(0.02, 0.02, 0.02), 8);
    const noseMat = mat("nose", new BABYLON.Color3(0.16, 0.07, 0.08), new BABYLON.Color3(0.4, 0.2, 0.2), 24);
    const earIn = mat("earIn", new BABYLON.Color3(0.18, 0.09, 0.1), new BABYLON.Color3(0.2, 0.12, 0.12), 16);
    const whiskerMat = mat("whisker", new BABYLON.Color3(0.82, 0.8, 0.74), new BABYLON.Color3(0.9, 0.9, 0.85), 12);
    const wallMat = mat("wall", new BABYLON.Color3(0.16, 0.15, 0.14), new BABYLON.Color3(0.08, 0.08, 0.07), 20);
    const wallCap = mat("wallCap", new BABYLON.Color3(0.22, 0.2, 0.18), new BABYLON.Color3(0.1, 0.09, 0.08), 16);
    const roofMat = mat("roof", new BABYLON.Color3(0.1, 0.11, 0.13), new BABYLON.Color3(0.12, 0.13, 0.16), 12);
    const houseMat = mat("house", new BABYLON.Color3(0.08, 0.085, 0.1), new BABYLON.Color3(0.05, 0.05, 0.06), 10);
    const groundMat = mat("ground", new BABYLON.Color3(0.03, 0.035, 0.04), new BABYLON.Color3(0.02, 0.02, 0.02), 8);
    const moonMat = mat("moon", new BABYLON.Color3(0.9, 0.92, 0.85), new BABYLON.Color3(0.2, 0.2, 0.18), 8, new BABYLON.Color3(0.95, 0.93, 0.78));
    const windowMat = mat("window", new BABYLON.Color3(0.2, 0.14, 0.05), new BABYLON.Color3(0.3, 0.2, 0.1), 8, new BABYLON.Color3(0.55, 0.32, 0.08));

    const node = (name, parent) => {
        const n = new BABYLON.TransformNode(name, scene);
        n.parent = parent || null;
        return n;
    };
    const cast = (mesh) => shadows.addShadowCaster(mesh, false);

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 28, height: 18 }, scene);
    ground.material = groundMat;
    ground.receiveShadows = true;
    ground.position.z = 2;

    const wall = BABYLON.MeshBuilder.CreateBox("wall", { width: 9.2, height: 1.05, depth: 0.34 }, scene);
    wall.position.y = 0.52;
    wall.material = wallMat;
    wall.receiveShadows = true;
    for (let i = -6; i <= 6; i++) {
        const post = BABYLON.MeshBuilder.CreateBox("post" + i, { width: 0.12, height: 1.22, depth: 0.4 }, scene);
        post.position.set(i * 0.72, 0.61, 0);
        post.material = i % 2 === 0 ? wallCap : wallMat;
        post.receiveShadows = true;
        const cap = BABYLON.MeshBuilder.CreateBox("cap" + i, { width: 0.22, height: 0.08, depth: 0.46 }, scene);
        cap.position.set(i * 0.72, 1.12, 0);
        cap.material = wallCap;
        cap.receiveShadows = true;
    }
    const walkTop = BABYLON.MeshBuilder.CreateBox("walkTop", { width: 8.6, height: 0.08, depth: 0.42 }, scene);
    walkTop.position.y = 1.08;
    walkTop.material = wallCap;
    walkTop.receiveShadows = true;

    const addHouse = (x, z, w, d, h, roofH) => {
        const body = BABYLON.MeshBuilder.CreateBox("house", { width: w, depth: d, height: h }, scene);
        body.position.set(x, h / 2, z);
        body.material = houseMat;
        const roof = BABYLON.MeshBuilder.CreateCylinder("roof", {
            height: roofH, diameterBottom: Math.max(w, d) * 0.92, diameterTop: 0, tessellation: 4
        }, scene);
        roof.position.set(x, h + roofH * 0.38, z);
        roof.rotation.y = Math.PI / 4;
        roof.material = roofMat;
        const win = BABYLON.MeshBuilder.CreateBox("win", { width: 0.22, height: 0.28, depth: 0.04 }, scene);
        win.position.set(x, h * 0.55, z - d / 2 - 0.01);
        win.material = windowMat;
    };
    addHouse(-2.4, 3.1, 1.5, 1.3, 1.35, 0.85);
    addHouse(0.15, 4.0, 1.8, 1.45, 1.7, 1.05);
    addHouse(2.3, 3.3, 1.35, 1.2, 1.15, 0.75);
    addHouse(-0.8, 5.4, 2.1, 1.6, 2.05, 1.2);
    addHouse(1.7, 5.6, 1.2, 1.1, 2.4, 1.35);

    const moonMesh = BABYLON.MeshBuilder.CreateSphere("moon", { diameter: 1.15, segments: 28 }, scene);
    moonMesh.position.set(2.05, 4.85, 3.6);
    moonMesh.material = moonMat;
    const halo = BABYLON.MeshBuilder.CreateSphere("halo", { diameter: 2.1, segments: 18 }, scene);
    halo.parent = moonMesh;
    const haloMat = moonMat.clone("haloMat");
    haloMat.alpha = 0.12;
    haloMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    halo.material = haloMat;
    for (let i = 0; i < 40; i++) {
        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, { diameter: 0.025 + (i % 4) * 0.012, segments: 4 }, scene);
        star.position.set((i % 10) * 0.85 - 3.6, 3.2 + (i % 5) * 0.55, 2 + (i % 7) * 0.7);
        star.material = mat("star" + i, new BABYLON.Color3(0.8, 0.82, 0.9), new BABYLON.Color3(0, 0, 0), 1, new BABYLON.Color3(0.7, 0.75, 0.9));
    }

    const cat = node("cat");
    cat.position.y = 1.12;

    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 1, segments: 18 }, scene);
    body.parent = cat;
    body.scaling.set(0.78, 0.62, 1.15);
    body.position.set(0, 0.52, -0.02);
    body.material = fur;
    cast(body);

    const chest = BABYLON.MeshBuilder.CreateSphere("chest", { diameter: 0.72, segments: 16 }, scene);
    chest.parent = cat;
    chest.scaling.set(0.85, 0.82, 0.9);
    chest.position.set(0, 0.5, 0.42);
    chest.material = fur;
    cast(chest);

    const haunch = BABYLON.MeshBuilder.CreateSphere("haunch", { diameter: 0.62, segments: 14 }, scene);
    haunch.parent = cat;
    haunch.scaling.set(0.9, 0.85, 0.85);
    haunch.position.set(0, 0.5, -0.48);
    haunch.material = fur;
    cast(haunch);

    const neck = node("neck", cat);
    neck.position.set(0, 0.72, 0.62);
    const neckMesh = BABYLON.MeshBuilder.CreateSphere("neckMesh", { diameter: 0.32, segments: 10 }, scene);
    neckMesh.parent = neck;
    neckMesh.scaling.set(0.8, 0.7, 1);
    neckMesh.material = fur;
    cast(neckMesh);

    const head = node("head", neck);
    head.position.set(0, 0.12, 0.22);
    const skull = BABYLON.MeshBuilder.CreateSphere("skull", { diameter: 0.46, segments: 16 }, scene);
    skull.parent = head;
    skull.scaling.set(1.05, 0.92, 1.02);
    skull.material = fur;
    cast(skull);

    const muzzle = BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.2, segments: 12 }, scene);
    muzzle.parent = head;
    muzzle.position.set(0, -0.06, 0.2);
    muzzle.scaling.set(1.1, 0.75, 0.85);
    muzzle.material = skin;

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.045, diameterBottom: 0.055, diameterTop: 0, tessellation: 6
    }, scene);
    nose.parent = head;
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.02, 0.3);
    nose.material = noseMat;

    const makeEar = (sx) => {
        const ear = BABYLON.MeshBuilder.CreateCylinder("ear", {
            height: 0.2, diameterBottom: 0.15, diameterTop: 0, tessellation: 8
        }, scene);
        ear.parent = head;
        ear.position.set(0.12 * sx, 0.2, -0.02);
        ear.rotation.z = -0.35 * sx;
        ear.rotation.x = -0.25;
        ear.material = fur;
        cast(ear);
        const inner = BABYLON.MeshBuilder.CreateCylinder("earIn", {
            height: 0.12, diameterBottom: 0.08, diameterTop: 0, tessellation: 8
        }, scene);
        inner.parent = ear;
        inner.position.y = -0.02;
        inner.position.z = 0.02;
        inner.material = earIn;
    };
    makeEar(1);
    makeEar(-1);

    const eyes = [];
    [-1, 1].forEach((sx) => {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye", { diameter: 0.09, segments: 10 }, scene);
        eye.parent = head;
        eye.position.set(0.1 * sx, 0.04, 0.2);
        eye.material = gold;
        const pupil = BABYLON.MeshBuilder.CreateBox("pupil", { width: 0.012, height: 0.055, depth: 0.01 }, scene);
        pupil.parent = eye;
        pupil.position.z = 0.04;
        pupil.material = pupilMat;
        const lid = BABYLON.MeshBuilder.CreateSphere("lid", { diameter: 0.098, segments: 8 }, scene);
        lid.parent = eye;
        lid.position.y = 0.02;
        lid.material = fur;
        eyes.push(lid);
    });

    for (let s = -1; s <= 1; s += 2) {
        for (let i = 0; i < 3; i++) {
            const w = BABYLON.MeshBuilder.CreateCylinder("whisker", {
                height: 0.34, diameter: 0.006, tessellation: 4
            }, scene);
            w.parent = head;
            w.position.set(0.1 * s, -0.05 - i * 0.015, 0.24);
            w.rotation.z = s * (Math.PI / 2.7 - i * 0.18);
            w.rotation.y = s * 0.35;
            w.material = whiskerMat;
        }
    }

    const addGuard = (parent, x, y, z, h, rx, ry, rz) => {
        const g = BABYLON.MeshBuilder.CreateCylinder("guard", {
            height: h, diameterBottom: 0.012, diameterTop: 0, tessellation: 4
        }, scene);
        g.parent = parent;
        g.position.set(x, y, z);
        g.rotation.set(rx, ry, rz);
        g.material = furEdge;
    };
    for (let i = 0; i < 7; i++) {
        addGuard(cat, 0, 0.86 - i * 0.02, 0.35 - i * 0.13, 0.11 + (i % 3) * 0.02, -0.7, 0, 0);
    }
    addGuard(head, 0, 0.16, 0.05, 0.1, -0.4, 0, 0);
    addGuard(head, 0.08, 0.1, 0.08, 0.08, -0.5, 0.2, 0.3);
    addGuard(head, -0.08, 0.1, 0.08, 0.08, -0.5, -0.2, -0.3);

    const legs = [];
    const addLeg = (x, z, upperH, lowerH, phase) => {
        const hip = node("hip", cat);
        hip.position.set(x, 0.38, z);
        const upper = BABYLON.MeshBuilder.CreateCylinder("upper", {
            height: upperH, diameter: z < 0 ? 0.13 : 0.09, tessellation: 8
        }, scene);
        upper.parent = hip;
        upper.position.y = -upperH / 2;
        upper.material = fur;
        cast(upper);
        const knee = node("knee", hip);
        knee.position.y = -upperH;
        const lower = BABYLON.MeshBuilder.CreateCylinder("lower", {
            height: lowerH, diameter: 0.07, tessellation: 8
        }, scene);
        lower.parent = knee;
        lower.position.y = -lowerH / 2;
        lower.material = fur;
        cast(lower);
        const pawPivot = node("pawPivot", knee);
        pawPivot.position.y = -lowerH;
        const paw = BABYLON.MeshBuilder.CreateSphere("paw", { diameter: 0.12, segments: 8 }, scene);
        paw.parent = pawPivot;
        paw.scaling.set(0.85, 0.45, 1.15);
        paw.position.z = 0.02;
        paw.material = skin;
        cast(paw);
        for (let t = -1; t <= 1; t++) {
            const claw = BABYLON.MeshBuilder.CreateCylinder("claw", {
                height: 0.03, diameterBottom: 0.012, diameterTop: 0, tessellation: 4
            }, scene);
            claw.parent = paw;
            claw.rotation.x = Math.PI / 2;
            claw.position.set(t * 0.025, -0.02, 0.06);
            claw.material = pupilMat;
        }
        legs.push({ hip, knee, pawPivot, phase, front: z > 0 });
    };
    addLeg(-0.16, 0.42, 0.26, 0.24, 0);
    addLeg(0.16, 0.42, 0.26, 0.24, Math.PI);
    addLeg(-0.16, -0.42, 0.3, 0.26, Math.PI);
    addLeg(0.16, -0.42, 0.3, 0.26, 0);

    const tail = node("tail", cat);
    tail.position.set(0, 0.62, -0.72);
    let parentSeg = tail;
    const segs = [];
    for (let i = 0; i < 6; i++) {
        const seg = node("tailSeg" + i, parentSeg);
        if (i > 0) seg.position.y = 0.12;
        seg.rotation.x = i === 0 ? -0.55 : -0.22;
        const mesh = BABYLON.MeshBuilder.CreateCylinder("tailMesh", {
            height: 0.14, diameterTop: 0.055 - i * 0.006, diameterBottom: 0.07 - i * 0.006, tessellation: 8
        }, scene);
        mesh.parent = seg;
        mesh.position.y = 0.07;
        mesh.material = fur;
        cast(mesh);
        addGuard(seg, 0, 0.08, 0, 0.07, -0.8, 0, 0);
        segs.push(seg);
        parentSeg = seg;
    }
    const tailTip = BABYLON.MeshBuilder.CreateCylinder("tailTip", {
        height: 0.1, diameterBottom: 0.04, diameterTop: 0, tessellation: 6
    }, scene);
    tailTip.parent = parentSeg;
    tailTip.position.y = 0.16;
    tailTip.material = furEdge;
    cast(tailTip);

    let time = 0;
    let gait = 0;
    let yaw = Math.PI / 2;
    scene.registerBeforeRender(() => {
        const dt = Math.min(0.05, scene.getEngine().getDeltaTime() * 0.001);
        time += dt;
        const path = time * 0.42;
        const moving = Math.abs(Math.cos(path));
        cat.position.x = Math.sin(path) * 2.35;
        const targetYaw = Math.cos(path) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        yaw += (targetYaw - yaw) * (1 - Math.exp(-dt * 4.5));
        cat.rotation.y = yaw;
        gait += dt * (3.5 + moving * 9);
        cat.position.y = 1.12 + Math.abs(Math.sin(gait)) * 0.025 * moving;
        body.rotation.z = Math.sin(gait * 0.5) * 0.03 * moving;
        chest.rotation.x = Math.sin(gait) * 0.04 * moving;
        neck.rotation.x = -0.12 + Math.sin(gait * 2) * 0.03 * moving;
        neck.rotation.y = Math.sin(time * 0.7) * 0.08;
        head.rotation.x = 0.08 + Math.sin(time * 1.3) * 0.04;
        const blink = Math.pow(Math.max(0, Math.sin(time * 0.85)), 28);
        eyes.forEach((lid) => { lid.scaling.y = 0.2 + blink * 1.6; lid.position.y = 0.01 + blink * 0.02; });
        legs.forEach((leg) => {
            const s = Math.sin(gait + leg.phase);
            const amp = (leg.front ? 0.55 : 0.48) * Math.min(1, moving * 1.6);
            leg.hip.rotation.x = s * amp;
            leg.knee.rotation.x = 0.35 + Math.max(0, Math.sin(gait + leg.phase + 0.7)) * 0.75 * Math.min(1, moving * 1.6);
            leg.pawPivot.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) * 0.82;
        });
        tail.rotation.z = Math.sin(time * 2.2) * 0.12;
        tail.rotation.y = Math.sin(time * 1.4) * 0.08;
        segs.forEach((seg, i) => {
            seg.rotation.z = Math.sin(time * 2.6 + i * 0.45) * 0.05;
        });
    });

    return scene;
};
