const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.93, 0.89, 0.84, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -1.12,
        1.18,
        2.45,
        new BABYLON.Vector3(0.02, 0.78, -0.22),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.56;
    camera.minZ = 0.04;
    camera.wheelPrecision = 60;
    camera.lowerRadiusLimit = 1.45;
    camera.upperRadiusLimit = 8;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.45;
    camera.panningSensibility = 90;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, -0.25), scene);
    hemi.intensity = 0.48;
    hemi.diffuse = new BABYLON.Color3(1, 0.97, 0.93);
    hemi.groundColor = new BABYLON.Color3(0.38, 0.3, 0.24);

    const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(-0.28, -1, 0.52), scene);
    key.position = new BABYLON.Vector3(1.4, 4.4, -3.4);
    key.intensity = 1.25;
    key.diffuse = new BABYLON.Color3(1, 0.96, 0.9);
    key.orthoLeft = -2.4;
    key.orthoRight = 2.4;
    key.orthoTop = 2.4;
    key.orthoBottom = -2.4;
    key.shadowMinZ = 0.2;
    key.shadowMaxZ = 14;

    const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(0.55, -0.35, 0.15), scene);
    fill.intensity = 0.22;
    fill.diffuse = new BABYLON.Color3(0.85, 0.9, 1);

    const rim = new BABYLON.DirectionalLight("rim", new BABYLON.Vector3(0.1, -0.4, -1), scene);
    rim.intensity = 0.35;
    rim.diffuse = new BABYLON.Color3(1, 0.94, 0.86);

    const shadows = new BABYLON.ShadowGenerator(2048, key);
    shadows.useBlurExponentialShadowMap = true;
    shadows.blurKernel = 28;
    shadows.darkness = 0.38;
    shadows.bias = 0.0004;
    shadows.normalBias = 0.015;

    function std(name, rgb, spec, power) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(rgb[0], rgb[1], rgb[2]);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        m.specularPower = power;
        return m;
    }

    const cardboard = std("cardboard", [0.74, 0.52, 0.31], 0.04, 16);
    const cardboardDark = std("cardboardDark", [0.58, 0.4, 0.24], 0.03, 12);
    const cardboardEdge = std("cardboardEdge", [0.82, 0.64, 0.42], 0.05, 18);
    const floorMat = std("floor", [0.76, 0.72, 0.66], 0.03, 20);
    const whiteFur = std("whiteFur", [0.96, 0.95, 0.92], 0.07, 28);
    whiteFur.ambientColor = new BABYLON.Color3(0.22, 0.21, 0.2);
    const blackFur = std("blackFur", [0.07, 0.07, 0.08], 0.14, 22);
    blackFur.ambientColor = new BABYLON.Color3(0.08, 0.08, 0.09);
    const pink = std("pink", [0.93, 0.55, 0.58], 0.18, 24);
    const noseMat = std("nose", [0.86, 0.4, 0.48], 0.55, 48);
    const clawMat = std("claw", [0.85, 0.82, 0.74], 0.3, 32);
    const whiskerMat = std("whisker", [0.9, 0.9, 0.88], 0.15, 16);
    const yarnMat = std("yarn", [0.82, 0.12, 0.14], 0.12, 20);
    const yarnDeep = std("yarnDeep", [0.62, 0.06, 0.1], 0.08, 16);
    const eyeWhite = std("eyeWhite", [0.95, 0.95, 0.93], 0.4, 40);
    const irisMat = std("iris", [0.78, 0.55, 0.12], 0.8, 64);
    irisMat.emissiveColor = new BABYLON.Color3(0.18, 0.1, 0.02);
    const pupilMat = std("pupil", [0.02, 0.02, 0.025], 0.9, 80);
    const lidMat = std("lid", [0.08, 0.08, 0.09], 0.05, 12);

    function solid(mesh) {
        shadows.addShadowCaster(mesh);
        mesh.receiveShadows = true;
        return mesh;
    }

    function hash(n) {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    function alignUp(mesh, dir) {
        const d = dir.normalizeToNew();
        const axis = BABYLON.Vector3.Cross(BABYLON.Axis.Y, d);
        if (axis.lengthSquared() < 1e-8) {
            mesh.rotationQuaternion = d.y > 0 ? BABYLON.Quaternion.Identity() : BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI);
            return;
        }
        axis.normalize();
        const angle = Math.acos(BABYLON.Scalar.Clamp(BABYLON.Vector3.Dot(BABYLON.Axis.Y, d), -1, 1));
        mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis, angle);
    }

    const ground = solid(BABYLON.MeshBuilder.CreateGround("ground", { width: 10, height: 10 }, scene));
    ground.material = floorMat;
    ground.receiveShadows = true;

    const box = new BABYLON.TransformNode("box", scene);
    const W = 1.52, D = 1.22, H = 0.78, TH = 0.05, frontH = 0.56;

    function panel(name, w, h, d, x, y, z, mat) {
        const m = solid(BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene));
        m.position.set(x, y, z);
        m.material = mat || cardboard;
        m.parent = box;
        return m;
    }

    panel("bottom", W, TH, D, 0, TH / 2, 0, cardboardDark);
    panel("back", W, H, TH, 0, H / 2 + 0.02, D / 2 - TH / 2);
    panel("left", TH, H, D, -W / 2 + TH / 2, H / 2 + 0.02, 0);
    panel("right", TH, H, D, W / 2 - TH / 2, H / 2 + 0.02, 0);
    panel("front", W - 0.02, frontH, TH, 0, frontH / 2, -D / 2 + TH / 2);

    const flap = solid(BABYLON.MeshBuilder.CreateBox("frontFlap", { width: 1.22, height: 0.035, depth: 0.32 }, scene));
    flap.material = cardboard;
    flap.parent = box;
    flap.position.set(0, 0.6, -0.76);
    flap.rotation.x = 0.22;

    [["flapL", -1, 0.55], ["flapR", 1, -0.55]].forEach(function (spec) {
        const f = solid(BABYLON.MeshBuilder.CreateBox(spec[0], { width: 0.28, height: 0.03, depth: 0.7 }, scene));
        f.material = cardboardEdge;
        f.parent = box;
        f.position.set(spec[1] * (W / 2 + 0.02), H - 0.02, 0.02);
        f.rotation.z = spec[2];
    });

    for (let i = 0; i < 7; i++) {
        const rib = BABYLON.MeshBuilder.CreateBox("rib" + i, { width: 1.46, height: 0.012, depth: 0.012 }, scene);
        rib.material = cardboardDark;
        rib.parent = box;
        rib.position.set(0, 0.12 + i * 0.09, -D / 2 - 0.002);
    }

    const cat = new BABYLON.TransformNode("cat", scene);

    const chest = solid(BABYLON.MeshBuilder.CreateSphere("chest", { diameter: 0.62, segments: 14 }, scene));
    chest.scaling.set(0.95, 0.72, 0.8);
    chest.position.set(0, 0.42, -0.16);
    chest.parent = cat;
    chest.material = whiteFur;

    const torso = solid(BABYLON.MeshBuilder.CreateSphere("torso", { diameter: 0.78, segments: 14 }, scene));
    torso.scaling.set(1.05, 0.72, 1.15);
    torso.position.set(0, 0.4, 0.12);
    torso.parent = cat;
    torso.material = blackFur;

    const haunch = solid(BABYLON.MeshBuilder.CreateSphere("haunch", { diameter: 0.46, segments: 12 }, scene));
    haunch.scaling.set(1.3, 0.75, 0.85);
    haunch.position.set(0, 0.36, 0.38);
    haunch.parent = cat;
    haunch.material = blackFur;

    const tailPath = [
        new BABYLON.Vector3(0.12, 0.38, 0.48),
        new BABYLON.Vector3(0.28, 0.42, 0.32),
        new BABYLON.Vector3(0.22, 0.46, 0.08),
        new BABYLON.Vector3(0.02, 0.4, -0.02)
    ];
    const tail = solid(BABYLON.MeshBuilder.CreateTube("tail", { path: tailPath, radius: 0.045, tessellation: 8 }, scene));
    tail.parent = cat;
    tail.material = blackFur;

    const head = new BABYLON.TransformNode("head", scene);
    head.parent = cat;
    head.position.set(0, 0.98, -0.2);

    const skull = solid(BABYLON.MeshBuilder.CreateSphere("skull", { diameter: 0.64, segments: 18 }, scene));
    skull.scaling.set(1.06, 0.96, 0.98);
    skull.parent = head;
    skull.material = whiteFur;

    const cap = solid(BABYLON.MeshBuilder.CreateSphere("cap", { diameter: 0.5, segments: 14 }, scene));
    cap.scaling.set(1.05, 0.62, 0.85);
    cap.position.set(0, 0.16, 0.06);
    cap.parent = head;
    cap.material = blackFur;

    [-1, 1].forEach(function (s, idx) {
        const patch = solid(BABYLON.MeshBuilder.CreateSphere("mask" + idx, { diameter: 0.24, segments: 12 }, scene));
        patch.scaling.set(1.15, 0.85, 0.55);
        patch.position.set(s * 0.13, 0.03, -0.22);
        patch.parent = head;
        patch.material = blackFur;
    });

    const blaze = solid(BABYLON.MeshBuilder.CreateSphere("blaze", { diameter: 0.2, segments: 10 }, scene));
    blaze.scaling.set(0.55, 1.35, 0.45);
    blaze.position.set(0, 0.08, -0.28);
    blaze.parent = head;
    blaze.material = whiteFur;

    const muzzle = solid(BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.28, segments: 12 }, scene));
    muzzle.scaling.set(1.25, 0.72, 0.7);
    muzzle.position.set(0, -0.1, -0.24);
    muzzle.parent = head;
    muzzle.material = whiteFur;

    function makeEar(name, side) {
        const ear = solid(BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 0.28,
            diameterBottom: 0.2,
            diameterTop: 0,
            tessellation: 10
        }, scene));
        ear.parent = head;
        ear.position.set(side * 0.18, 0.28, -0.02);
        ear.rotation.z = side * -0.42;
        ear.rotation.x = 0.28;
        ear.material = blackFur;

        const inner = solid(BABYLON.MeshBuilder.CreateCylinder(name + "In", {
            height: 0.16,
            diameterBottom: 0.1,
            diameterTop: 0,
            tessellation: 8
        }, scene));
        inner.parent = ear;
        inner.position.set(0, -0.02, -0.035);
        inner.material = pink;
        return ear;
    }

    const earL = makeEar("earL", -1);
    const earR = makeEar("earR", 1);
    const earLBase = earL.rotation.clone();
    const earRBase = earR.rotation.clone();

    const pupils = [];
    const lids = [];
    [-1, 1].forEach(function (s, idx) {
        const eye = new BABYLON.TransformNode("eye" + idx, scene);
        eye.parent = head;
        eye.position.set(s * 0.125, 0.03, -0.27);

        const white = solid(BABYLON.MeshBuilder.CreateSphere("sclera" + idx, { diameter: 0.115, segments: 12 }, scene));
        white.scaling.set(1.15, 1.25, 0.55);
        white.parent = eye;
        white.material = eyeWhite;

        const iris = solid(BABYLON.MeshBuilder.CreateSphere("iris" + idx, { diameter: 0.078, segments: 12 }, scene));
        iris.parent = eye;
        iris.position.z = -0.02;
        iris.material = irisMat;

        const pupil = solid(BABYLON.MeshBuilder.CreateSphere("pupil" + idx, { diameter: 0.028, segments: 8 }, scene));
        pupil.scaling.y = 1.7;
        pupil.parent = eye;
        pupil.position.z = -0.045;
        pupil.material = pupilMat;
        pupils.push(pupil);

        const glint = BABYLON.MeshBuilder.CreateSphere("glint" + idx, { diameter: 0.016, segments: 6 }, scene);
        glint.parent = eye;
        glint.position.set(0.018, 0.02, -0.055);
        glint.material = eyeWhite;

        const lid = solid(BABYLON.MeshBuilder.CreateSphere("lid" + idx, { diameter: 0.12, segments: 10 }, scene));
        lid.scaling.set(1.2, 0.08, 0.6);
        lid.parent = eye;
        lid.position.set(0, 0.045, -0.02);
        lid.material = lidMat;
        lid.baseY = lid.position.y;
        lids.push(lid);
    });

    const nose = solid(BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.045,
        diameterBottom: 0.07,
        diameterTop: 0,
        tessellation: 8
    }, scene));
    nose.parent = head;
    nose.position.set(0, -0.07, -0.36);
    nose.rotation.x = -Math.PI / 2.15;
    nose.material = noseMat;

    [-1, 1].forEach(function (s, idx) {
        const nostril = BABYLON.MeshBuilder.CreateSphere("nostril" + idx, { diameter: 0.012, segments: 6 }, scene);
        nostril.parent = head;
        nostril.position.set(s * 0.015, -0.078, -0.378);
        nostril.material = pupilMat;
    });

    const smile = solid(BABYLON.MeshBuilder.CreateTube("smile", {
        path: [
            new BABYLON.Vector3(-0.045, -0.115, -0.34),
            new BABYLON.Vector3(-0.02, -0.132, -0.355),
            new BABYLON.Vector3(0, -0.118, -0.36),
            new BABYLON.Vector3(0.02, -0.132, -0.355),
            new BABYLON.Vector3(0.045, -0.115, -0.34)
        ],
        radius: 0.004,
        tessellation: 5
    }, scene));
    smile.parent = head;
    smile.material = pupilMat;

    function whisker(name, origin, tip, droop) {
        const path = [];
        for (let i = 0; i <= 7; i++) {
            const u = i / 7;
            const p = BABYLON.Vector3.Lerp(origin, tip, u);
            p.y -= Math.sin(u * Math.PI) * droop;
            path.push(p);
        }
        const w = BABYLON.MeshBuilder.CreateTube(name, { path: path, radius: 0.0035, tessellation: 4 }, scene);
        w.parent = head;
        w.material = whiskerMat;
        return w;
    }

    [-1, 1].forEach(function (s) {
        whisker("w" + s + "a", new BABYLON.Vector3(s * 0.06, -0.08, -0.34), new BABYLON.Vector3(s * 0.34, -0.05, -0.4), 0.01);
        whisker("w" + s + "b", new BABYLON.Vector3(s * 0.06, -0.1, -0.35), new BABYLON.Vector3(s * 0.36, -0.11, -0.4), 0.015);
        whisker("w" + s + "c", new BABYLON.Vector3(s * 0.05, -0.12, -0.33), new BABYLON.Vector3(s * 0.3, -0.17, -0.36), 0.02);
    });

    function addFur(parent, count, radius, length, seed) {
        for (let i = 0; i < count; i++) {
            const u = hash(seed + i * 3.1);
            const v = hash(seed + i * 5.7);
            const theta = u * Math.PI * 2;
            const yBias = -0.25 + v * 1.25;
            const ring = Math.sqrt(Math.max(0, 1 - yBias * yBias));
            const dir = new BABYLON.Vector3(Math.cos(theta) * ring, yBias, Math.sin(theta) * ring);
            if (dir.y < -0.45) continue;
            const h = length * (0.65 + hash(seed + i) * 0.7);
            const strand = BABYLON.MeshBuilder.CreateCylinder("fur" + seed + "_" + i, {
                height: h,
                diameterBottom: 0.008 + hash(seed + i + 2) * 0.008,
                diameterTop: 0,
                tessellation: 4
            }, scene);
            const face = dir.z < -0.05;
            const blazeZone = Math.abs(dir.x) < 0.16 + Math.max(0, -dir.y) * 0.15;
            strand.material = (face && (blazeZone || dir.y < -0.02)) || dir.y < -0.15 ? whiteFur : blackFur;
            strand.parent = parent;
            alignUp(strand, dir);
            strand.position = dir.normalizeToNew().scale(radius + h * 0.45);
        }
    }

    addFur(head, 80, 0.31, 0.055, 11);

    function makeLeg(name, x) {
        const leg = solid(BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 0.34,
            diameterTop: 0.11,
            diameterBottom: 0.1,
            tessellation: 10
        }, scene));
        leg.parent = cat;
        leg.position.set(x, 0.5, -0.4);
        leg.rotation.x = -0.85;
        leg.material = whiteFur;
        return leg;
    }

    makeLeg("legL", -0.22);
    makeLeg("legR", 0.24);

    function makePaw(name, x) {
        const paw = new BABYLON.TransformNode(name, scene);
        paw.parent = cat;
        paw.position.set(x, 0.64, -0.78);
        paw.rotation.x = -0.62;
        paw.rotation.z = x > 0 ? -0.12 : 0.08;

        const pad = solid(BABYLON.MeshBuilder.CreateSphere(name + "Pad", { diameter: 0.2, segments: 12 }, scene));
        pad.scaling.set(1.05, 0.48, 1.28);
        pad.parent = paw;
        pad.material = whiteFur;

        const mainBean = BABYLON.MeshBuilder.CreateSphere(name + "MainBean", { diameter: 0.055, segments: 8 }, scene);
        mainBean.scaling.set(1.1, 0.45, 1.3);
        mainBean.parent = paw;
        mainBean.position.set(0, -0.02, -0.02);
        mainBean.material = pink;

        for (let i = 0; i < 4; i++) {
            const toe = solid(BABYLON.MeshBuilder.CreateSphere(name + "Toe" + i, { diameter: 0.072, segments: 8 }, scene));
            toe.parent = paw;
            toe.position.set(-0.055 + i * 0.037, 0.015, -0.09);
            toe.material = whiteFur;

            const bean = BABYLON.MeshBuilder.CreateSphere(name + "Bean" + i, { diameter: 0.026, segments: 6 }, scene);
            bean.parent = toe;
            bean.position.set(0, -0.01, -0.02);
            bean.material = pink;

            const claw = BABYLON.MeshBuilder.CreateCylinder(name + "Claw" + i, {
                height: 0.028,
                diameterBottom: 0.01,
                diameterTop: 0,
                tessellation: 5
            }, scene);
            claw.parent = toe;
            claw.rotation.x = Math.PI / 2;
            claw.position.set(0, 0.005, -0.04);
            claw.material = clawMat;
        }

        for (let i = 0; i < 8; i++) {
            const tuft = BABYLON.MeshBuilder.CreateCylinder(name + "Tuft" + i, {
                height: 0.03,
                diameterBottom: 0.008,
                diameterTop: 0,
                tessellation: 4
            }, scene);
            tuft.parent = paw;
            tuft.position.set(-0.06 + (i % 4) * 0.04, 0.04, -0.02 - Math.floor(i / 4) * 0.05);
            tuft.rotation.x = -0.4;
            tuft.material = whiteFur;
        }
        return paw;
    }

    const pawL = makePaw("pawL", -0.2);
    const pawR = makePaw("pawR", 0.26);
    const pawLBaseX = pawL.rotation.x;
    const pawRBaseX = pawR.rotation.x;
    const pawRBaseY = pawR.position.y;

    const yarn = new BABYLON.TransformNode("yarn", scene);
    yarn.position.set(0.92, 0.16, -0.98);
    const yarnCore = solid(BABYLON.MeshBuilder.CreateSphere("yarnCore", { diameter: 0.3, segments: 14 }, scene));
    yarnCore.parent = yarn;
    yarnCore.material = yarnMat;

    for (let i = 0; i < 7; i++) {
        const ring = solid(BABYLON.MeshBuilder.CreateTorus("yarnRing" + i, {
            diameter: 0.28 + (i % 3) * 0.025,
            thickness: 0.038,
            tessellation: 18
        }, scene));
        ring.parent = yarn;
        ring.rotation.set(hash(i + 40) * Math.PI, hash(i + 80) * Math.PI, hash(i + 120) * Math.PI);
        ring.material = i % 2 === 0 ? yarnMat : yarnDeep;
    }

    const loose = [
        new BABYLON.Vector3(0.1, 0.05, 0.08),
        new BABYLON.Vector3(0.18, 0.0, -0.02),
        new BABYLON.Vector3(0.12, -0.06, -0.12),
        new BABYLON.Vector3(0.02, -0.1, -0.16)
    ];
    const strand = solid(BABYLON.MeshBuilder.CreateTube("yarnStrand", { path: loose, radius: 0.012, tessellation: 6 }, scene));
    strand.parent = yarn;
    strand.material = yarnMat;
    const strandTip = BABYLON.MeshBuilder.CreateCylinder("yarnTip", {
        height: 0.04,
        diameterBottom: 0.02,
        diameterTop: 0,
        tessellation: 6
    }, scene);
    strandTip.parent = yarn;
    strandTip.position.copyFrom(loose[3]);
    strandTip.rotation.x = 0.8;
    strandTip.material = yarnDeep;

    const yarnBaseY = yarn.position.y;
    let time = 0;

    scene.registerBeforeRender(function () {
        const dt = scene.getEngine().getDeltaTime() / 1000;
        time += dt;

        head.rotation.y = Math.sin(time * 0.65) * 0.1;
        head.rotation.z = Math.sin(time * 0.4) * 0.035;
        head.rotation.x = Math.sin(time * 0.5) * 0.03;
        head.position.y = 0.98 + Math.sin(time * 1.25) * 0.008;

        torso.scaling.y = 0.72 * (1 + Math.sin(time * 1.35) * 0.018);
        chest.scaling.y = 0.72 * (1 + Math.sin(time * 1.35) * 0.022);

        const cycle = time % 4.4;
        let blink = 0;
        if (cycle > 3.95) blink = Math.sin(((cycle - 3.95) / 0.32) * Math.PI);
        if (cycle > 1.2 && cycle < 1.42) blink = Math.max(blink, Math.sin(((cycle - 1.2) / 0.22) * Math.PI) * 0.65);
        lids.forEach(function (lid) {
            lid.scaling.y = 0.08 + blink * 1.2;
            lid.position.y = lid.baseY - blink * 0.04;
        });

        const look = Math.sin(time * 0.55);
        pupils.forEach(function (p, i) {
            p.position.x = look * 0.01;
            p.position.y = Math.sin(time * 0.4 + i) * 0.004;
        });

        const twitch = Math.pow(Math.max(0, Math.sin(time * 2.7)), 14);
        earL.rotation.z = earLBase.z + twitch * 0.28;
        earR.rotation.z = earRBase.z - twitch * 0.12;

        const bat = Math.sin(time * 1.7);
        pawR.rotation.x = pawRBaseX + bat * 0.16;
        pawR.position.y = pawRBaseY + Math.max(0, bat) * 0.02;
        pawL.rotation.x = pawLBaseX + Math.sin(time * 1.7 + 1.4) * 0.05;

        yarn.rotation.y = time * 0.45;
        yarn.rotation.z = Math.sin(time * 0.9) * 0.08;
        yarn.position.y = yarnBaseY + Math.abs(Math.sin(time * 1.7)) * 0.012;
    });

    return scene;
};
