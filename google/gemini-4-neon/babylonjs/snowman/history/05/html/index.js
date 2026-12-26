const createScene = () => {
    const scene = new BABYLON.Scene(engine);

    // 朝の澄んだ空と柔らかな朝霧
    scene.clearColor = new BABYLON.Color4(0.76, 0.87, 0.96, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.84, 0.90, 0.96);
    scene.fogDensity = 0.016;

    // 正方形画面で顔がよく見え、全体が大きく収まる初期視点
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 - 0.06,
        Math.PI / 2 - 0.11,
        6.2,
        new BABYLON.Vector3(0.0, 1.62, -0.15),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.6;
    camera.upperRadiusLimit = 14.0;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2 - 0.03;
    camera.wheelPrecision = 30;

    // 空からの柔らかい環境光と雪面の青み照り返し
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.diffuse = new BABYLON.Color3(0.92, 0.96, 1.0);
    hemiLight.groundColor = new BABYLON.Color3(0.56, 0.67, 0.82);
    hemiLight.intensity = 0.78;

    // 低い位置から差し込む暖かい朝日
    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(-0.68, -0.44, 0.58), scene);
    sunLight.position = new BABYLON.Vector3(10, 7, -9);
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.90, 0.78);
    sunLight.specular = new BABYLON.Color3(0.55, 0.50, 0.45);
    sunLight.intensity = 0.95;

    const shadowGenerator = new BABYLON.ShadowGenerator(1024, sunLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 16;
    const addShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh);
        return mesh;
    };

    // マテリアル生成ヘルパー
    const makeMat = (name, diff, spec = new BABYLON.Color3(0.1, 0.1, 0.1), power = 32, emissive = null) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = diff;
        mat.specularColor = spec;
        mat.specularPower = power;
        if (emissive) mat.emissiveColor = emissive;
        return mat;
    };

    const snowMat = makeMat("snowMat", new BABYLON.Color3(0.96, 0.98, 1.0), new BABYLON.Color3(0.22, 0.24, 0.28), 36);
    const groundSnowMat = makeMat("groundSnowMat", new BABYLON.Color3(0.93, 0.96, 1.0), new BABYLON.Color3(0.14, 0.16, 0.20), 24);
    const coalMat = makeMat("coalMat", new BABYLON.Color3(0.08, 0.08, 0.10), new BABYLON.Color3(0.35, 0.35, 0.38), 64);
    const carrotMat = makeMat("carrotMat", new BABYLON.Color3(0.95, 0.42, 0.08), new BABYLON.Color3(0.2, 0.12, 0.06), 24);
    const twigMat = makeMat("twigMat", new BABYLON.Color3(0.30, 0.19, 0.11), new BABYLON.Color3(0.06, 0.04, 0.03), 12);
    const parentScarfMat = makeMat("parentScarfMat", new BABYLON.Color3(0.76, 0.14, 0.18), new BABYLON.Color3(0.12, 0.05, 0.05), 16);
    const childScarfMat = makeMat("childScarfMat", new BABYLON.Color3(0.92, 0.68, 0.16), new BABYLON.Color3(0.12, 0.10, 0.05), 16);
    const hatMat = makeMat("hatMat", new BABYLON.Color3(0.14, 0.16, 0.22), new BABYLON.Color3(0.15, 0.16, 0.20), 24);
    const childHatMat = makeMat("childHatMat", new BABYLON.Color3(0.20, 0.46, 0.72), new BABYLON.Color3(0.12, 0.15, 0.20), 16);
    const berryMat = makeMat("berryMat", new BABYLON.Color3(0.86, 0.08, 0.10), new BABYLON.Color3(0.55, 0.35, 0.35), 96, new BABYLON.Color3(0.10, 0.01, 0.01));
    const leafMat = makeMat("leafMat", new BABYLON.Color3(0.14, 0.42, 0.20), new BABYLON.Color3(0.18, 0.25, 0.16), 32);
    const pineMat = makeMat("pineMat", new BABYLON.Color3(0.18, 0.36, 0.26), new BABYLON.Color3(0.08, 0.10, 0.08), 16);

    // 朝の雪原と遠景の雪丘
    const ground = BABYLON.MeshBuilder.CreateDisc("ground", { radius: 42, tessellation: 48 }, scene);
    ground.rotation.x = Math.PI / 2;
    ground.material = groundSnowMat;
    ground.receiveShadows = true;

    const hills = [
        { pos: [-11, -1.6, 15], scale: [13, 3.6, 9] },
        { pos: [10, -1.8, 17], scale: [15, 4.2, 10] },
        { pos: [0, -2.4, 22], scale: [18, 5.2, 11] },
        { pos: [-1.2, -0.28, 1.4], scale: [2.8, 0.45, 2.2] },
        { pos: [1.5, -0.30, 1.2], scale: [2.4, 0.42, 2.0] }
    ];
    hills.forEach((h, i) => {
        const hill = BABYLON.MeshBuilder.CreateSphere("hill" + i, { diameter: 2, segments: 20 }, scene);
        hill.position.set(h.pos[0], h.pos[1], h.pos[2]);
        hill.scaling.set(h.scale[0], h.scale[1], h.scale[2]);
        hill.material = groundSnowMat;
        hill.receiveShadows = true;
    });

    // 遠景の雪をかぶった針葉樹（円錐は diameterTop: 0）
    const createSnowPine = (name, x, z, scale) => {
        const root = new BABYLON.TransformNode(name, scene);
        root.position.set(x, 0, z);
        root.scaling.setAll(scale);

        const trunk = BABYLON.MeshBuilder.CreateCylinder(name + "_trunk", { height: 1.0, diameterTop: 0.28, diameterBottom: 0.36, tessellation: 10 }, scene);
        trunk.position.y = 0.5;
        trunk.material = twigMat;
        trunk.parent = root;

        const tiers = [
            { y: 1.4, h: 1.5, d: 1.7 },
            { y: 2.3, h: 1.35, d: 1.35 },
            { y: 3.1, h: 1.15, d: 0.95 }
        ];
        tiers.forEach((t, idx) => {
            const foliage = BABYLON.MeshBuilder.CreateCylinder(name + "_f" + idx, { height: t.h, diameterTop: 0, diameterBottom: t.d, tessellation: 14 }, scene);
            foliage.position.y = t.y;
            foliage.material = pineMat;
            foliage.parent = root;

            const cap = BABYLON.MeshBuilder.CreateCylinder(name + "_s" + idx, { height: t.h * 0.46, diameterTop: 0, diameterBottom: t.d * 0.54, tessellation: 14 }, scene);
            cap.position.y = t.y + t.h * 0.28;
            cap.material = snowMat;
            cap.parent = root;
        });
    };

    createSnowPine("pine1", -5.8, 7.5, 1.15);
    createSnowPine("pine2", -3.9, 10.2, 0.9);
    createSnowPine("pine3", 5.6, 8.2, 1.25);
    createSnowPine("pine4", 7.8, 11.0, 0.95);
    createSnowPine("pine5", 2.8, 13.5, 1.05);

    // 枝の腕を作成するヘルパー
    const createBranchArm = (name, parent, pos, rot, length, thickness, side) => {
        const joint = new BABYLON.TransformNode(name, scene);
        joint.parent = parent;
        joint.position.copyFrom(pos);
        joint.rotation.copyFrom(rot);

        const main = addShadow(BABYLON.MeshBuilder.CreateCylinder(name + "_main", {
            height: length,
            diameterTop: thickness * 0.55,
            diameterBottom: thickness,
            tessellation: 10
        }, scene));
        main.position.y = length * 0.5;
        main.material = twigMat;
        main.parent = joint;

        const twig1 = addShadow(BABYLON.MeshBuilder.CreateCylinder(name + "_twig1", {
            height: length * 0.38,
            diameterTop: thickness * 0.35,
            diameterBottom: thickness * 0.6,
            tessellation: 8
        }, scene));
        twig1.position.set(side * length * 0.10, length * 0.72, 0);
        twig1.rotation.z = -side * 0.65;
        twig1.material = twigMat;
        twig1.parent = joint;

        const twig2 = addShadow(BABYLON.MeshBuilder.CreateCylinder(name + "_twig2", {
            height: length * 0.28,
            diameterTop: thickness * 0.3,
            diameterBottom: thickness * 0.5,
            tessellation: 8
        }, scene));
        twig2.position.set(-side * length * 0.08, length * 0.82, -0.02);
        twig2.rotation.z = side * 0.58;
        twig2.rotation.x = -0.25;
        twig2.material = twigMat;
        twig2.parent = joint;

        return joint;
    };

    // 顔のパーツ（黒い目・にんじんの鼻・笑顔の口）を作成するヘルパー
    const addFace = (prefix, headNode, headRadius, eyeSize, noseLen, noseBase) => {
        [-1, 1].forEach((side, idx) => {
            const eye = addShadow(BABYLON.MeshBuilder.CreateSphere(prefix + "_eye" + idx, { diameter: eyeSize, segments: 12 }, scene));
            eye.position.set(side * headRadius * 0.35, headRadius * 0.18, -headRadius * 0.90);
            eye.material = coalMat;
            eye.parent = headNode;
        });

        // にんじんの鼻（円錐は diameterTop: 0）
        const nose = addShadow(BABYLON.MeshBuilder.CreateCylinder(prefix + "_nose", {
            height: noseLen,
            diameterTop: 0,
            diameterBottom: noseBase,
            tessellation: 14
        }, scene));
        nose.rotation.x = -Math.PI / 2;
        nose.position.set(0, -headRadius * 0.03, -(headRadius * 0.88 + noseLen * 0.45));
        nose.material = carrotMat;
        nose.parent = headNode;

        // 炭の笑顔
        for (let i = -2; i <= 2; i++) {
            const angle = i * 0.22;
            const dot = BABYLON.MeshBuilder.CreateSphere(prefix + "_mouth" + (i + 2), { diameter: eyeSize * 0.52, segments: 10 }, scene);
            dot.position.set(
                Math.sin(angle) * headRadius * 0.58,
                -headRadius * 0.30 + Math.abs(i) * headRadius * 0.055,
                -Math.cos(angle) * headRadius * 0.89
            );
            dot.material = coalMat;
            dot.parent = headNode;
        }
    };

    // =========================================================
    // 1. 背の高い親雪だるま（左寄り・3段）
    // =========================================================
    const parentRoot = new BABYLON.TransformNode("parentSnowman", scene);
    parentRoot.position.set(-0.56, 0, 0.04);
    parentRoot.rotation.y = -0.10; // わずかに子の方へ寄り添う向き

    const pBase = addShadow(BABYLON.MeshBuilder.CreateSphere("pBase", { diameter: 1.48, segments: 24 }, scene));
    pBase.scaling.set(1.04, 0.88, 1.04);
    pBase.position.y = 0.60;
    pBase.material = snowMat;
    pBase.receiveShadows = true;
    pBase.parent = parentRoot;

    const pMid = addShadow(BABYLON.MeshBuilder.CreateSphere("pMid", { diameter: 1.12, segments: 24 }, scene));
    pMid.scaling.set(1.0, 0.96, 1.0);
    pMid.position.set(0.03, 1.56, 0);
    pMid.material = snowMat;
    pMid.receiveShadows = true;
    pMid.parent = parentRoot;

    // 親の胴ボタン
    [-0.18, 0.04, 0.25].forEach((by, idx) => {
        const btn = addShadow(BABYLON.MeshBuilder.CreateSphere("pBtn" + idx, { diameter: 0.095, segments: 10 }, scene));
        const r = Math.sqrt(Math.max(0.01, 0.55 * 0.55 - by * by));
        btn.position.set(0.03, 1.56 + by, -r * 0.97);
        btn.material = coalMat;
        btn.parent = parentRoot;
    });

    // 親の赤いマフラー
    const pScarfRing = addShadow(BABYLON.MeshBuilder.CreateTorus("pScarfRing", { diameter: 0.80, thickness: 0.16, tessellation: 24 }, scene));
    pScarfRing.position.set(0.05, 2.02, 0);
    pScarfRing.material = parentScarfMat;
    pScarfRing.parent = parentRoot;

    const pScarfTail = addShadow(BABYLON.MeshBuilder.CreateBox("pScarfTail", { width: 0.19, height: 0.56, depth: 0.07 }, scene));
    pScarfTail.position.set(-0.24, 1.72, -0.40);
    pScarfTail.rotation.set(-0.18, 0.15, -0.14);
    pScarfTail.material = parentScarfMat;
    pScarfTail.parent = parentRoot;

    // 親の頭（少しだけ子の方へ優しく傾ける）
    const pHeadNode = new BABYLON.TransformNode("pHeadNode", scene);
    pHeadNode.position.set(0.06, 2.44, 0);
    pHeadNode.rotation.set(0.04, -0.06, -0.07);
    pHeadNode.parent = parentRoot;

    const pHead = addShadow(BABYLON.MeshBuilder.CreateSphere("pHead", { diameter: 0.86, segments: 24 }, scene));
    pHead.scaling.set(1.0, 0.96, 1.0);
    pHead.material = snowMat;
    pHead.receiveShadows = true;
    pHead.parent = pHeadNode;

    addFace("parent", pHeadNode, 0.43, 0.10, 0.42, 0.13);

    // 親のシルクハット
    const pHatNode = new BABYLON.TransformNode("pHatNode", scene);
    pHatNode.position.set(-0.02, 0.37, 0);
    pHatNode.rotation.z = 0.08;
    pHatNode.parent = pHeadNode;

    const pHatBrim = addShadow(BABYLON.MeshBuilder.CreateCylinder("pHatBrim", { height: 0.06, diameter: 0.94, tessellation: 24 }, scene));
    pHatBrim.material = hatMat;
    pHatBrim.parent = pHatNode;

    const pHatCrown = addShadow(BABYLON.MeshBuilder.CreateCylinder("pHatCrown", { height: 0.56, diameterTop: 0.62, diameterBottom: 0.56, tessellation: 24 }, scene));
    pHatCrown.position.y = 0.30;
    pHatCrown.material = hatMat;
    pHatCrown.parent = pHatNode;

    const pHatRibbon = BABYLON.MeshBuilder.CreateCylinder("pHatRibbon", { height: 0.11, diameterTop: 0.59, diameterBottom: 0.58, tessellation: 24 }, scene);
    pHatRibbon.position.y = 0.09;
    pHatRibbon.material = parentScarfMat;
    pHatRibbon.parent = pHatNode;

    // 親の枝の腕（左腕は外へ、右腕は子の方へ優しく添える）
    createBranchArm("pLeftArm", parentRoot, new BABYLON.Vector3(-0.46, 1.66, 0), new BABYLON.Vector3(0.05, 0, 1.05), 1.05, 0.075, -1);
    createBranchArm("pRightArm", parentRoot, new BABYLON.Vector3(0.50, 1.62, 0.06), new BABYLON.Vector3(-0.18, 0, -1.72), 0.98, 0.072, 1);

    // =========================================================
    // 2. 小さな子の雪だるま（右寄り・親に寄り添う2段）
    // =========================================================
    const childRoot = new BABYLON.TransformNode("childSnowman", scene);
    childRoot.position.set(0.64, 0, -0.14);
    childRoot.rotation.y = 0.14; // わずかに親の方へ向く

    const cBase = addShadow(BABYLON.MeshBuilder.CreateSphere("cBase", { diameter: 1.02, segments: 24 }, scene));
    cBase.scaling.set(1.05, 0.90, 1.05);
    cBase.position.y = 0.43;
    cBase.material = snowMat;
    cBase.receiveShadows = true;
    cBase.parent = childRoot;

    // 子の胴ボタン
    [-0.10, 0.12].forEach((by, idx) => {
        const btn = addShadow(BABYLON.MeshBuilder.CreateSphere("cBtn" + idx, { diameter: 0.075, segments: 10 }, scene));
        const r = Math.sqrt(Math.max(0.01, 0.50 * 0.50 - by * by));
        btn.position.set(0, 0.43 + by, -r * 1.01);
        btn.material = coalMat;
        btn.parent = childRoot;
    });

    // 子の黄色いマフラー
    const cScarfRing = addShadow(BABYLON.MeshBuilder.CreateTorus("cScarfRing", { diameter: 0.64, thickness: 0.13, tessellation: 24 }, scene));
    cScarfRing.position.set(-0.03, 0.85, 0);
    cScarfRing.material = childScarfMat;
    cScarfRing.parent = childRoot;

    const cScarfTail = addShadow(BABYLON.MeshBuilder.CreateBox("cScarfTail", { width: 0.15, height: 0.36, depth: 0.06 }, scene));
    cScarfTail.position.set(0.18, 0.64, -0.34);
    cScarfTail.rotation.set(-0.18, -0.15, 0.16);
    cScarfTail.material = childScarfMat;
    cScarfTail.parent = childRoot;

    // 子の頭（親側へ少し傾けて甘える仕草）
    const cHeadNode = new BABYLON.TransformNode("cHeadNode", scene);
    cHeadNode.position.set(-0.05, 1.19, 0);
    cHeadNode.rotation.set(-0.04, 0.05, 0.09);
    cHeadNode.parent = childRoot;

    const cHead = addShadow(BABYLON.MeshBuilder.CreateSphere("cHead", { diameter: 0.72, segments: 24 }, scene));
    cHead.scaling.set(1.0, 0.96, 1.0);
    cHead.material = snowMat;
    cHead.receiveShadows = true;
    cHead.parent = cHeadNode;

    addFace("child", cHeadNode, 0.36, 0.092, 0.30, 0.105);

    // 子の青いニット帽と白いポンポン
    const cHatNode = new BABYLON.TransformNode("cHatNode", scene);
    cHatNode.position.set(0.02, 0.25, 0.02);
    cHatNode.rotation.z = -0.10;
    cHatNode.parent = cHeadNode;

    const cHatBand = addShadow(BABYLON.MeshBuilder.CreateTorus("cHatBand", { diameter: 0.62, thickness: 0.11, tessellation: 24 }, scene));
    cHatBand.material = childHatMat;
    cHatBand.parent = cHatNode;

    const cHatDome = addShadow(BABYLON.MeshBuilder.CreateSphere("cHatDome", { diameter: 0.64, segments: 20 }, scene));
    cHatDome.scaling.set(1.0, 0.85, 1.0);
    cHatDome.position.y = 0.08;
    cHatDome.material = childHatMat;
    cHatDome.parent = cHatNode;

    const cHatPom = addShadow(BABYLON.MeshBuilder.CreateSphere("cHatPom", { diameter: 0.18, segments: 14 }, scene));
    cHatPom.position.y = 0.40;
    cHatPom.material = snowMat;
    cHatPom.parent = cHatNode;

    // 子の枝の腕（左腕は親側へ、右腕は元気に斜め上へ）
    createBranchArm("cLeftArm", childRoot, new BABYLON.Vector3(-0.44, 0.56, 0.02), new BABYLON.Vector3(0.08, 0, 1.48), 0.62, 0.055, -1);
    createBranchArm("cRightArm", childRoot, new BABYLON.Vector3(0.45, 0.58, 0), new BABYLON.Vector3(-0.08, 0, -0.92), 0.68, 0.055, 1);

    // =========================================================
    // 3. 足元の赤い目の雪うさぎ（親子の手前中央）
    // =========================================================
    const rabbitRoot = new BABYLON.TransformNode("snowRabbit", scene);
    rabbitRoot.position.set(0.08, 0, -0.92);
    rabbitRoot.rotation.y = -0.22;

    const rBody = addShadow(BABYLON.MeshBuilder.CreateSphere("rBody", { diameter: 0.50, segments: 20 }, scene));
    rBody.scaling.set(0.95, 0.78, 1.24);
    rBody.position.y = 0.17;
    rBody.material = snowMat;
    rBody.receiveShadows = true;
    rBody.parent = rabbitRoot;

    // 赤い目（南天の実）
    [-1, 1].forEach((side, idx) => {
        const rEye = addShadow(BABYLON.MeshBuilder.CreateSphere("rEye" + idx, { diameter: 0.072, segments: 12 }, scene));
        rEye.position.set(side * 0.115, 0.23, -0.265);
        rEye.material = berryMat;
        rEye.parent = rabbitRoot;
    });

    // 緑の葉っぱの耳
    [-1, 1].forEach((side, idx) => {
        const ear = addShadow(BABYLON.MeshBuilder.CreateSphere("rEar" + idx, { diameter: 1, segments: 14 }, scene));
        ear.scaling.set(0.11, 0.026, 0.34);
        ear.position.set(side * 0.11, 0.34, 0.03);
        ear.rotation.set(0.36, side * 0.28, -side * 0.18);
        ear.material = leafMat;
        ear.parent = rabbitRoot;
    });

    // 丸いしっぽ
    const rTail = addShadow(BABYLON.MeshBuilder.CreateSphere("rTail", { diameter: 0.12, segments: 12 }, scene));
    rTail.position.set(0, 0.16, 0.31);
    rTail.material = snowMat;
    rTail.parent = rabbitRoot;

    return scene;
};
