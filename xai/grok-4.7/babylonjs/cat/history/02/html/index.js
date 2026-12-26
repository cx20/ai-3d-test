function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.64, 0.8, 0.95, 1);
    scene.ambientColor = new BABYLON.Color3(0.28, 0.26, 0.22);
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = new BABYLON.Color3(0.72, 0.84, 0.74);
    scene.fogStart = 5.5;
    scene.fogEnd = 14;

    const camera = new BABYLON.ArcRotateCamera(
        "camera", 2.82, 1.2, 2.42,
        new BABYLON.Vector3(0.02, 0.46, 0.0), scene
    );
    camera.fov = 0.5;
    camera.minZ = 0.04;
    camera.inertia = 0.82;
    camera.angularSensibilityX = 700;
    camera.angularSensibilityY = 700;
    camera.wheelPrecision = 90;
    camera.lowerBetaLimit = 0.45;
    camera.upperBetaLimit = 1.45;
    camera.lowerRadiusLimit = 1.55;
    camera.upperRadiusLimit = 12;
    camera.attachControl(canvas, true);

    const hemi = new BABYLON.HemisphericLight("sky", new BABYLON.Vector3(0.15, 1, 0.05), scene);
    hemi.intensity = 0.42;
    hemi.diffuse = new BABYLON.Color3(0.75, 0.86, 1);
    hemi.groundColor = new BABYLON.Color3(0.45, 0.38, 0.24);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.55, -1.15, 0.42), scene);
    sun.position = new BABYLON.Vector3(4.5, 7.5, -2.2);
    sun.intensity = 1.25;
    sun.diffuse = new BABYLON.Color3(1, 0.93, 0.78);
    sun.specular = new BABYLON.Color3(1, 0.96, 0.88);

    const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(0.7, -0.25, -0.4), scene);
    fill.intensity = 0.18;
    fill.diffuse = new BABYLON.Color3(0.7, 0.8, 0.9);

    const shadows = new BABYLON.ShadowGenerator(2048, sun);
    shadows.useBlurExponentialShadowMap = true;
    shadows.blurKernel = 28;
    shadows.darkness = 0.38;
    shadows.bias = 0.0015;
    shadows.normalBias = 0.02;
    const cast = (m) => shadows.addShadowCaster(m, true);

    function mat(name, r, g, b, spec) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec || 0.04, spec || 0.035, spec || 0.03);
        m.specularPower = 32;
        return m;
    }

    const woodA = mat("woodA", 0.62, 0.4, 0.22, 0.06);
    const woodB = mat("woodB", 0.54, 0.34, 0.18, 0.05);
    const woodC = mat("woodC", 0.7, 0.48, 0.26, 0.05);
    const orange = mat("orange", 0.78, 0.46, 0.2, 0.05);
    const stripe = mat("stripe", 0.28, 0.13, 0.06, 0.03);
    const cream = mat("cream", 0.94, 0.84, 0.7, 0.05);
    const pink = mat("pink", 0.9, 0.52, 0.55, 0.12);
    const earPink = mat("earPink", 0.86, 0.48, 0.5, 0.04);
    const cushionMat = mat("cushion", 0.16, 0.36, 0.72, 0.08);
    const cushionDark = mat("cushionDark", 0.1, 0.24, 0.52, 0.04);
    const cupMat = mat("cup", 0.9, 0.88, 0.82, 0.22);
    const cupBand = mat("cupBand", 0.18, 0.32, 0.58, 0.1);
    const teaMat = mat("tea", 0.28, 0.48, 0.18, 0.35);
    teaMat.specularPower = 64;
    const leaf = mat("leaf", 0.28, 0.55, 0.22, 0.03);
    const leafD = mat("leafD", 0.16, 0.4, 0.16, 0.02);
    const soil = mat("soil", 0.32, 0.4, 0.18, 0.02);
    const stoneMat = mat("stone", 0.55, 0.54, 0.5, 0.04);
    const noseMat = mat("nose", 0.84, 0.4, 0.46, 0.35);
    noseMat.specularPower = 48;
    const eyeMat = mat("eye", 0.45, 0.68, 0.22, 0.7);
    eyeMat.specularPower = 80;
    const pupilMat = mat("pupil", 0.04, 0.04, 0.035, 0.2);
    const whiteMat = mat("white", 0.96, 0.97, 0.95, 0.15);
    const whiskerMat = mat("whisker", 0.93, 0.91, 0.86, 0.02);
    const mouthMat = mat("mouth", 0.35, 0.16, 0.14, 0.02);

    const engawa = new BABYLON.TransformNode("engawa", scene);
    const woods = [woodA, woodB, woodC, woodA, woodB];
    for (let i = 0; i < 9; i++) {
        const plank = BABYLON.MeshBuilder.CreateBox("plank" + i, {
            width: 0.3, height: 0.07, depth: 2.15
        }, scene);
        plank.position.set(-1.2 + i * 0.3, 0.035, 0.05);
        plank.material = woods[i % woods.length];
        plank.receiveShadows = true;
        plank.parent = engawa;
    }
    const edge = BABYLON.MeshBuilder.CreateBox("edge", {
        width: 2.72, height: 0.1, depth: 0.08
    }, scene);
    edge.position.set(0, 0.02, -1.02);
    edge.material = woodB;
    edge.receiveShadows = true;

    const postL = BABYLON.MeshBuilder.CreateBox("postL", { width: 0.08, height: 0.72, depth: 0.08 }, scene);
    postL.position.set(-1.28, 0.4, 0.95);
    postL.material = woodB;
    cast(postL);
    const postR = postL.clone("postR");
    postR.position.x = 1.28;
    cast(postR);

    const garden = BABYLON.MeshBuilder.CreateBox("garden", {
        width: 10, height: 0.08, depth: 8
    }, scene);
    garden.position.set(0, -0.08, 4.3);
    garden.material = soil;
    garden.receiveShadows = true;

    function bush(x, y, z, sx, sy, sz, dark) {
        const b = BABYLON.MeshBuilder.CreateSphere("bush", { diameter: 1, segments: 10 }, scene);
        b.position.set(x, y, z);
        b.scaling.set(sx, sy, sz);
        b.material = dark ? leafD : leaf;
        b.receiveShadows = true;
        cast(b);
        return b;
    }
    bush(-1.7, 0.32, 2.3, 0.9, 0.55, 0.8, false);
    bush(-0.7, 0.42, 2.7, 1.1, 0.7, 0.95, true);
    bush(0.55, 0.28, 2.35, 0.7, 0.42, 0.65, false);
    bush(1.5, 0.5, 2.85, 1.25, 0.8, 1.05, true);
    bush(2.2, 0.3, 2.2, 0.6, 0.4, 0.55, false);
    bush(-2.3, 0.55, 3.4, 1.3, 0.9, 1.1, true);

    for (let i = 0; i < 7; i++) {
        const tree = BABYLON.MeshBuilder.CreateCylinder("shrub" + i, {
            height: 0.7 + (i % 3) * 0.18,
            diameterTop: 0,
            diameterBottom: 0.42 + (i % 2) * 0.12,
            tessellation: 8
        }, scene);
        tree.position.set(-2.4 + i * 0.85, 0.35 + (i % 3) * 0.05, 3.6 + (i % 2) * 0.35);
        tree.material = i % 2 ? leafD : leaf;
        cast(tree);
    }
    for (let i = 0; i < 18; i++) {
        const g = BABYLON.MeshBuilder.CreateCylinder("grass" + i, {
            height: 0.16 + (i % 5) * 0.03,
            diameterTop: 0,
            diameterBottom: 0.012,
            tessellation: 4
        }, scene);
        g.position.set(-1.8 + (i % 9) * 0.42, 0.08, 1.55 + Math.floor(i / 9) * 0.28);
        g.rotation.z = (i % 5 - 2) * 0.12;
        g.material = i % 2 ? leaf : leafD;
    }
    const stone = BABYLON.MeshBuilder.CreateSphere("stone", { diameter: 0.28, segments: 6 }, scene);
    stone.scaling.set(1.3, 0.55, 1);
    stone.position.set(1.15, 0.06, 1.7);
    stone.material = stoneMat;
    stone.receiveShadows = true;
    cast(stone);

    const cushion = BABYLON.MeshBuilder.CreateSphere("cushion", { diameter: 1.05, segments: 28 }, scene);
    cushion.scaling.set(1.2, 0.2, 0.98);
    cushion.position.set(0, 0.145, 0.02);
    cushion.material = cushionMat;
    cushion.receiveShadows = true;
    cast(cushion);
    const pip = BABYLON.MeshBuilder.CreateTorus("pip", { diameter: 1.12, thickness: 0.045, tessellation: 28 }, scene);
    pip.position.y = 0.12;
    pip.material = cushionDark;
    cast(pip);

    const contact = BABYLON.MeshBuilder.CreateDisc("contact", { radius: 0.62, tessellation: 28 }, scene);
    contact.rotation.x = Math.PI / 2;
    contact.position.y = 0.072;
    const contactMat = mat("contact", 0.05, 0.04, 0.03, 0);
    contactMat.alpha = 0.28;
    contact.material = contactMat;

    const cup = new BABYLON.TransformNode("cupRoot", scene);
    cup.position.set(0.62, 0.07, 0.18);
    const cupOuter = BABYLON.MeshBuilder.CreateCylinder("yunomi", {
        height: 0.16, diameterTop: 0.15, diameterBottom: 0.11, tessellation: 24
    }, scene);
    cupOuter.parent = cup;
    cupOuter.position.y = 0.08;
    cupOuter.material = cupMat;
    cast(cupOuter);
    const cupInner = BABYLON.MeshBuilder.CreateCylinder("yunomiIn", {
        height: 0.13, diameterTop: 0.128, diameterBottom: 0.1, tessellation: 24
    }, scene);
    cupInner.parent = cup;
    cupInner.position.y = 0.1;
    cupInner.material = mat("cupIn", 0.82, 0.8, 0.74, 0.1);
    const band = BABYLON.MeshBuilder.CreateCylinder("band", {
        height: 0.028, diameterTop: 0.148, diameterBottom: 0.142, tessellation: 24
    }, scene);
    band.parent = cup;
    band.position.y = 0.11;
    band.material = cupBand;
    const tea = BABYLON.MeshBuilder.CreateCylinder("tea", {
        height: 0.02, diameter: 0.112, tessellation: 20
    }, scene);
    tea.parent = cup;
    tea.position.y = 0.105;
    tea.material = teaMat;

    const cat = new BABYLON.TransformNode("cat", scene);
    cat.position.y = 0.02;

    const body = BABYLON.MeshBuilder.CreateSphere("body", { diameter: 0.78, segments: 28 }, scene);
    body.parent = cat;
    body.position.set(0, 0.4, 0.06);
    body.scaling.set(1.05, 0.62, 1.18);
    body.material = orange;
    cast(body);

    const belly = BABYLON.MeshBuilder.CreateSphere("belly", { diameter: 0.42, segments: 16 }, scene);
    belly.parent = cat;
    belly.position.set(0, 0.3, -0.22);
    belly.scaling.set(1.05, 0.62, 0.7);
    belly.material = cream;
    cast(belly);

    const haunch = BABYLON.MeshBuilder.CreateSphere("haunch", { diameter: 0.46, segments: 16 }, scene);
    haunch.parent = cat;
    haunch.position.set(0, 0.36, 0.36);
    haunch.scaling.set(1.15, 0.78, 0.85);
    haunch.material = orange;
    cast(haunch);

    const chest = BABYLON.MeshBuilder.CreateSphere("chest", { diameter: 0.4, segments: 16 }, scene);
    chest.parent = cat;
    chest.position.set(0, 0.4, -0.28);
    chest.scaling.set(0.95, 0.72, 0.72);
    chest.material = orange;
    cast(chest);

    for (let i = 0; i < 5; i++) {
        const bandFur = BABYLON.MeshBuilder.CreateTorus("tabby" + i, {
            diameter: 0.62 - i * 0.02, thickness: 0.028, tessellation: 22
        }, scene);
        bandFur.parent = cat;
        bandFur.position.set(0, 0.46, -0.12 + i * 0.12);
        bandFur.scaling.set(1.02, 0.55, 1);
        bandFur.rotation.x = 0.15 * (i - 2);
        bandFur.material = stripe;
        cast(bandFur);
    }

    function spike(parent, x, y, z, rx, ry, rz, h, material) {
        const s = BABYLON.MeshBuilder.CreateCylinder("fur", {
            height: h, diameterTop: 0, diameterBottom: 0.016, tessellation: 4
        }, scene);
        s.parent = parent;
        s.position.set(x, y, z);
        s.rotation.set(rx, ry, rz);
        s.material = material;
        return s;
    }
    for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        const along = (i % 7) / 6;
        const x = Math.cos(a) * (0.34 + (i % 3) * 0.02);
        const z = -0.22 + along * 0.62;
        const y = 0.48 + Math.sin(a) * 0.08;
        const dark = i % 3 === 0;
        spike(cat, x, y, z, 0.7 + (i % 4) * 0.08, a, (i % 5 - 2) * 0.15, 0.045 + (i % 4) * 0.008, dark ? stripe : orange);
    }

    const pawL = BABYLON.MeshBuilder.CreateSphere("pawL", { diameter: 0.2, segments: 12 }, scene);
    pawL.parent = cat;
    pawL.position.set(-0.16, 0.24, -0.4);
    pawL.scaling.set(0.85, 0.45, 1.15);
    pawL.material = orange;
    cast(pawL);
    const pawR = pawL.clone("pawR");
    pawR.position.x = 0.16;
    cast(pawR);
    const toeL = BABYLON.MeshBuilder.CreateSphere("toeL", { diameter: 0.07, segments: 8 }, scene);
    toeL.parent = cat;
    toeL.position.set(-0.2, 0.23, -0.5);
    toeL.material = cream;
    const toeR = toeL.clone("toeR");
    toeR.position.x = 0.2;

    const head = new BABYLON.TransformNode("head", scene);
    head.parent = cat;
    head.position.set(0, 0.62, -0.34);

    const skull = BABYLON.MeshBuilder.CreateSphere("skull", { diameter: 0.4, segments: 24 }, scene);
    skull.parent = head;
    skull.scaling.set(1.05, 0.96, 0.98);
    skull.material = orange;
    cast(skull);

    const cheekL = BABYLON.MeshBuilder.CreateSphere("cheekL", { diameter: 0.16, segments: 10 }, scene);
    cheekL.parent = head;
    cheekL.position.set(-0.12, -0.06, -0.12);
    cheekL.material = cream;
    const cheekR = cheekL.clone("cheekR");
    cheekR.position.x = 0.12;
    const muzzle = BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.16, segments: 12 }, scene);
    muzzle.parent = head;
    muzzle.position.set(0, -0.07, -0.16);
    muzzle.scaling.set(1.25, 0.75, 0.7);
    muzzle.material = cream;
    cast(muzzle);

    function ear(name, x, tilt) {
        const e = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 0.16, diameterTop: 0, diameterBottom: 0.11, tessellation: 10
        }, scene);
        e.parent = head;
        e.position.set(x, 0.18, 0.0);
        e.rotation.z = tilt;
        e.rotation.x = 0.12;
        e.material = orange;
        cast(e);
        const inner = BABYLON.MeshBuilder.CreateCylinder(name + "In", {
            height: 0.1, diameterTop: 0, diameterBottom: 0.06, tessellation: 8
        }, scene);
        inner.parent = e;
        inner.position.y = -0.01;
        inner.position.z = -0.02;
        inner.material = earPink;
        return e;
    }
    const earL = ear("earL", -0.1, 0.42);
    const earR = ear("earR", 0.1, -0.42);

    const brow = BABYLON.MeshBuilder.CreateCylinder("browM", {
        height: 0.09, diameterTop: 0, diameterBottom: 0.03, tessellation: 5
    }, scene);
    brow.parent = head;
    brow.position.set(0, 0.08, -0.18);
    brow.rotation.x = -0.6;
    brow.material = stripe;
    const browL = BABYLON.MeshBuilder.CreateBox("browL", { width: 0.06, height: 0.012, depth: 0.02 }, scene);
    browL.parent = head;
    browL.position.set(-0.06, 0.07, -0.18);
    browL.rotation.z = 0.5;
    browL.material = stripe;
    const browR = browL.clone("browR");
    browR.position.x = 0.06;
    browR.rotation.z = -0.5;

    function eye(name, x) {
        const iris = BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.078, segments: 12 }, scene);
        iris.parent = head;
        iris.position.set(x, 0.02, -0.175);
        iris.material = eyeMat;
        const pupil = BABYLON.MeshBuilder.CreateBox(name + "p", {
            width: 0.012, height: 0.046, depth: 0.01
        }, scene);
        pupil.parent = iris;
        pupil.position.z = -0.035;
        pupil.material = pupilMat;
        const glint = BABYLON.MeshBuilder.CreateSphere(name + "g", { diameter: 0.018, segments: 6 }, scene);
        glint.parent = iris;
        glint.position.set(0.015, 0.016, -0.036);
        glint.material = whiteMat;
        const lid = BABYLON.MeshBuilder.CreateSphere(name + "lid", { diameter: 0.086, segments: 10 }, scene);
        lid.parent = head;
        lid.position.set(x, 0.055, -0.16);
        lid.scaling.set(1, 0.55, 0.7);
        lid.material = orange;
        return lid;
    }
    const lidL = eye("eyeL", -0.075);
    const lidR = eye("eyeR", 0.075);
    const lidBaseY = 0.055;

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.045, diameterTop: 0, diameterBottom: 0.045, tessellation: 8
    }, scene);
    nose.parent = head;
    nose.position.set(0, -0.04, -0.21);
    nose.rotation.x = -Math.PI / 2.35;
    nose.material = noseMat;
    cast(nose);

    const mouthL = BABYLON.MeshBuilder.CreateCylinder("mouthL", {
        height: 0.045, diameter: 0.006, tessellation: 5
    }, scene);
    mouthL.parent = head;
    mouthL.position.set(-0.018, -0.075, -0.2);
    mouthL.rotation.z = 0.7;
    mouthL.rotation.x = 0.4;
    mouthL.material = mouthMat;
    const mouthR = mouthL.clone("mouthR");
    mouthR.position.x = 0.018;
    mouthR.rotation.z = -0.7;

    function whisker(name, x, y, yaw, pitch) {
        const w = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 0.32, diameter: 0.0045, tessellation: 4
        }, scene);
        w.parent = head;
        w.position.set(x, y, -0.18);
        w.rotation.z = yaw;
        w.rotation.x = pitch;
        w.material = whiskerMat;
        return w;
    }
    whisker("w1", -0.1, -0.04, 1.15, 0.25);
    whisker("w2", -0.11, -0.06, 1.35, 0.05);
    whisker("w3", -0.1, -0.08, 1.55, -0.18);
    whisker("w4", 0.1, -0.04, -1.15, 0.25);
    whisker("w5", 0.11, -0.06, -1.35, 0.05);
    whisker("w6", 0.1, -0.08, -1.55, -0.18);

    for (let i = 0; i < 14; i++) {
        const a = -0.8 + (i % 7) * 0.26;
        spike(head, Math.sin(a) * 0.16, 0.12, Math.cos(a) * 0.12 - 0.02, -0.8, a, 0, 0.04, i % 2 ? stripe : orange);
    }

    const tail = new BABYLON.TransformNode("tail", scene);
    tail.parent = cat;
    const tailPath = [];
    for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const a = t * Math.PI * 1.25;
        tailPath.push(new BABYLON.Vector3(
            0.08 + Math.sin(a) * 0.34,
            0.3 + Math.sin(t * Math.PI) * 0.05,
            0.32 - t * 0.08 + Math.cos(a) * 0.12
        ));
    }
    const tailMesh = BABYLON.MeshBuilder.CreateTube("tailMesh", {
        path: tailPath,
        radiusFunction: (i, dist) => 0.055 * (1 - dist * 0.45),
        tessellation: 10,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    tailMesh.parent = tail;
    tailMesh.material = orange;
    cast(tailMesh);
    for (let i = 0; i < 8; i++) {
        const p = tailPath[2 + i * 2];
        if (!p) break;
        spike(tail, p.x, p.y + 0.04, p.z, -0.4, 0.2 * i, 0.4, 0.035, i % 2 ? stripe : orange);
    }
    const tailTip = BABYLON.MeshBuilder.CreateCylinder("tailTip", {
        height: 0.07, diameterTop: 0, diameterBottom: 0.04, tessellation: 8
    }, scene);
    tailTip.parent = tail;
    tailTip.position.copyFrom(tailPath[tailPath.length - 1]);
    tailTip.rotation.z = -0.8;
    tailTip.material = stripe;

    let time = 0;
    let nextFlick = 2.4;
    let flick = 0;
    scene.registerBeforeRender(() => {
        const dt = scene.getEngine().getDeltaTime() * 0.001;
        time += dt;
        const breath = Math.sin(time * 1.55);
        cat.scaling.y = 1 + breath * 0.018;
        cat.position.y = 0.02 + breath * 0.006;
        head.rotation.x = Math.sin(time * 0.7) * 0.035;
        head.rotation.y = Math.sin(time * 0.45) * 0.04;
        tail.rotation.y = Math.sin(time * 1.25) * 0.09;
        tail.rotation.z = Math.sin(time * 0.9) * 0.03;

        const cycle = time % 4.6;
        const blink = cycle < 0.14 ? Math.sin((cycle / 0.14) * Math.PI) : 0;
        lidL.position.y = lidBaseY - blink * 0.045;
        lidR.position.y = lidBaseY - blink * 0.045;

        if (time > nextFlick) {
            flick = 1;
            nextFlick = time + 3.2 + (time % 1.7);
        }
        flick = Math.max(0, flick - dt * 3.2);
        const twitch = Math.sin(flick * Math.PI) * 0.38;
        earL.rotation.z = 0.42 + twitch;
        earR.rotation.z = -0.42 - twitch * 0.35;

        tea.position.y = 0.105 + Math.sin(time * 1.8) * 0.0015;
    });

    return scene;
}
