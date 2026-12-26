const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.91, 0.85, 1.0);
    scene.ambientColor = new BABYLON.Color3(0.22, 0.19, 0.16);

    // --- カメラ（正方形画面で猫とかごが大きく見える構図） ---
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2 + 0.36,
        Math.PI / 3.15,
        4.65,
        new BABYLON.Vector3(0.02, 0.38, -0.04),
        scene
    );
    camera.fov = 0.64;
    camera.minZ = 0.1;
    camera.lowerRadiusLimit = 2.2;
    camera.upperRadiusLimit = 8.0;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI / 2.08;
    camera.wheelDeltaPercentage = 0.015;
    camera.attachControl(canvas, true);

    // --- 照明（午後の柔らかい日差し＋環境光＋リムライト） ---
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.1, 1, -0.2), scene);
    hemiLight.intensity = 0.68;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.97, 0.92);
    hemiLight.groundColor = new BABYLON.Color3(0.55, 0.44, 0.35);

    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(-0.55, -0.85, 0.48), scene);
    sunLight.position = new BABYLON.Vector3(4.2, 6.2, -3.6);
    sunLight.intensity = 1.18;
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.84);
    sunLight.specular = new BABYLON.Color3(0.6, 0.55, 0.48);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.65, -0.35, -0.65), scene);
    rimLight.intensity = 0.32;
    rimLight.diffuse = new BABYLON.Color3(0.86, 0.91, 1.0);
    rimLight.specular = new BABYLON.Color3(0.2, 0.22, 0.26);

    const shadowGenerator = new BABYLON.ShadowGenerator(2048, sunLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.015;

    // --- 疑似乱数（再現性のある毛並み・模様用） ---
    let seed = 4219;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };

    // --- プロシージャルテクスチャ生成 ---
    const createSoftShadowTexture = (name, maxAlpha) => {
        const tex = new BABYLON.DynamicTexture(name, 256, scene, true);
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, 256, 256);
        const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
        grad.addColorStop(0.0, `rgba(0,0,0,${maxAlpha})`);
        grad.addColorStop(0.55, `rgba(0,0,0,${maxAlpha * 0.58})`);
        grad.addColorStop(0.85, `rgba(0,0,0,${maxAlpha * 0.16})`);
        grad.addColorStop(1.0, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.hasAlpha = true;
        tex.update();
        return tex;
    };

    const createWoodTexture = () => {
        const tex = new BABYLON.DynamicTexture("woodTex", { width: 512, height: 512 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#d9be9d";
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i % 2 === 0 ? "rgba(180,140,100,0.14)" : "rgba(255,245,230,0.12)";
            ctx.fillRect(0, i * 128, 512, 128);
            ctx.fillStyle = "rgba(115,82,52,0.22)";
            ctx.fillRect(0, i * 128, 512, 2);
        }
        for (let i = 0; i < 360; i++) {
            const y = rand() * 512;
            ctx.strokeStyle = rand() > 0.5 ? "rgba(130,92,58,0.09)" : "rgba(248,236,218,0.08)";
            ctx.lineWidth = 1 + rand() * 2;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(170, y + (rand() - 0.5) * 8, 340, y + (rand() - 0.5) * 8, 512, y);
            ctx.stroke();
        }
        tex.uScale = 3;
        tex.vScale = 3;
        tex.update();
        return tex;
    };

    const createRattanTexture = (name, baseHex) => {
        const tex = new BABYLON.DynamicTexture(name, { width: 256, height: 256 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 240; i++) {
            const y = rand() * 256;
            ctx.strokeStyle = rand() > 0.45 ? "rgba(95,58,24,0.18)" : "rgba(255,238,204,0.16)";
            ctx.lineWidth = 0.8 + rand() * 1.5;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(256, y + (rand() - 0.5) * 3);
            ctx.stroke();
        }
        tex.update();
        return tex;
    };

    const createFabricTexture = () => {
        const tex = new BABYLON.DynamicTexture("fabricTex", { width: 256, height: 256 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#e6dfd2";
        ctx.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 4) {
            ctx.fillStyle = y % 8 === 0 ? "rgba(180,168,150,0.18)" : "rgba(255,252,245,0.16)";
            ctx.fillRect(0, y, 256, 2);
        }
        for (let x = 0; x < 256; x += 4) {
            ctx.fillStyle = x % 8 === 0 ? "rgba(170,158,140,0.15)" : "rgba(255,252,245,0.12)";
            ctx.fillRect(x, 0, 2, 256);
        }
        tex.uScale = 5;
        tex.vScale = 5;
        tex.update();
        return tex;
    };

    const drawFurStrokes = (ctx, w, h, count, colors, lengthMin, lengthMax) => {
        for (let i = 0; i < count; i++) {
            const x = rand() * w;
            const y = rand() * h;
            const len = lengthMin + rand() * (lengthMax - lengthMin);
            const ang = (rand() - 0.5) * 0.45;
            ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
            ctx.lineWidth = 0.7 + rand() * 1.1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
            ctx.stroke();
        }
    };

    const createFurBumpTexture = () => {
        const tex = new BABYLON.DynamicTexture("furBump", { width: 512, height: 512 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, 512, 512);
        drawFurStrokes(ctx, 512, 512, 3200, ["#656565", "#727272", "#949494", "#a8a8a8"], 6, 16);
        tex.uScale = 2;
        tex.vScale = 2;
        tex.update();
        return tex;
    };

    const createBodyCalicoTexture = () => {
        const tex = new BABYLON.DynamicTexture("bodyCalico", { width: 512, height: 512 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#f7f3eb";
        ctx.fillRect(0, 0, 512, 512);

        const drawPatch = (cx, cy, rx, ry, rot, fill) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        // 背中〜脇腹の大きな三毛模様（茶と黒）
        drawPatch(150, 210, 95, 72, 0.25, "#cf6c2b");
        drawPatch(170, 195, 62, 42, -0.1, "#b8581f");
        drawPatch(345, 240, 108, 78, -0.2, "#242022");
        drawPatch(390, 310, 72, 56, 0.3, "#2b2528");
        drawPatch(260, 130, 75, 52, 0.15, "#d87735");
        drawPatch(85, 310, 66, 52, -0.3, "#272325");
        drawPatch(435, 165, 68, 48, 0.2, "#cc6829");

        // 模様の境界を毛並みストロークで自然になじませる
        drawFurStrokes(ctx, 512, 512, 4200, [
            "rgba(255,251,243,0.22)",
            "rgba(220,210,196,0.16)",
            "rgba(180,92,38,0.11)",
            "rgba(38,33,35,0.09)"
        ], 7, 18);

        tex.update();
        return tex;
    };

    const createHeadCalicoTexture = () => {
        const tex = new BABYLON.DynamicTexture("headCalico", { width: 512, height: 512 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#f8f4ec";
        ctx.fillRect(0, 0, 512, 512);

        // 額から頭頂・左右にかけて非対称な三毛模様（鼻筋と頬下は白）
        ctx.fillStyle = "#cf6c2b";
        ctx.beginPath();
        ctx.ellipse(170, 155, 125, 105, -0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#231f21";
        ctx.beginPath();
        ctx.ellipse(355, 165, 120, 102, 0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#b8581f";
        ctx.beginPath();
        ctx.ellipse(150, 120, 65, 40, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // マズル周りと顎下を明るく白く保つ
        ctx.fillStyle = "#faf6ef";
        ctx.beginPath();
        ctx.ellipse(256, 330, 115, 88, 0, 0, Math.PI * 2);
        ctx.fill();

        drawFurStrokes(ctx, 512, 512, 3000, [
            "rgba(255,252,245,0.22)",
            "rgba(215,205,190,0.15)",
            "rgba(195,100,40,0.10)",
            "rgba(35,30,32,0.08)"
        ], 6, 14);

        tex.update();
        return tex;
    };

    const createTailCalicoTexture = () => {
        const tex = new BABYLON.DynamicTexture("tailCalico", { width: 256, height: 256 }, scene, true);
        const ctx = tex.getContext();
        ctx.fillStyle = "#252123";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#cf6b2b";
        ctx.fillRect(0, 62, 256, 62);
        ctx.fillStyle = "#f7f3eb";
        ctx.fillRect(0, 124, 256, 44);
        ctx.fillStyle = "#231f21";
        ctx.fillRect(0, 168, 256, 56);
        ctx.fillStyle = "#f7f3eb";
        ctx.fillRect(0, 224, 256, 32);
        drawFurStrokes(ctx, 256, 256, 1400, [
            "rgba(255,250,242,0.18)",
            "rgba(30,25,26,0.18)",
            "rgba(215,112,48,0.16)"
        ], 6, 15);
        tex.update();
        return tex;
    };

    const furBumpTex = createFurBumpTexture();

    // --- 共通マテリアル ---
    const makeFurMat = (name, tex, color) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        if (tex) mat.diffuseTexture = tex;
        if (color) mat.diffuseColor = color;
        mat.bumpTexture = furBumpTex;
        mat.bumpTexture.level = 0.28;
        mat.specularColor = new BABYLON.Color3(0.08, 0.07, 0.06);
        mat.specularPower = 18;
        return mat;
    };

    const whiteFurMat = makeFurMat("whiteFurMat", null, new BABYLON.Color3(0.97, 0.95, 0.91));
    const orangeFurMat = makeFurMat("orangeFurMat", null, new BABYLON.Color3(0.81, 0.43, 0.17));
    const blackFurMat = makeFurMat("blackFurMat", null, new BABYLON.Color3(0.15, 0.13, 0.14));
    const bodyCalicoMat = makeFurMat("bodyCalicoMat", createBodyCalicoTexture(), null);
    const headCalicoMat = makeFurMat("headCalicoMat", createHeadCalicoTexture(), null);
    const tailCalicoMat = makeFurMat("tailCalicoMat", createTailCalicoTexture(), null);

    const pinkSkinMat = new BABYLON.StandardMaterial("pinkSkinMat", scene);
    pinkSkinMat.diffuseColor = new BABYLON.Color3(0.90, 0.65, 0.64);
    pinkSkinMat.specularColor = new BABYLON.Color3(0.12, 0.10, 0.10);

    const noseMat = new BABYLON.StandardMaterial("noseMat", scene);
    noseMat.diffuseColor = new BABYLON.Color3(0.86, 0.50, 0.49);
    noseMat.specularColor = new BABYLON.Color3(0.32, 0.28, 0.28);
    noseMat.specularPower = 48;

    const lineDarkMat = new BABYLON.StandardMaterial("lineDarkMat", scene);
    lineDarkMat.diffuseColor = new BABYLON.Color3(0.16, 0.12, 0.11);
    lineDarkMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);

    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.98, 0.97, 0.95);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.18, 0.17, 0.16);
    whiskerMat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);

    // --- 1. 床と接地影 ---
    const floor = BABYLON.MeshBuilder.CreateGround("floor", { width: 16, height: 16 }, scene);
    const floorMat = new BABYLON.StandardMaterial("floorMat", scene);
    floorMat.diffuseTexture = createWoodTexture();
    floorMat.specularColor = new BABYLON.Color3(0.10, 0.09, 0.08);
    floor.material = floorMat;
    floor.receiveShadows = true;

    const basketAO = BABYLON.MeshBuilder.CreateDisc("basketAO", { radius: 1.52, tessellation: 48 }, scene);
    basketAO.rotation.x = Math.PI / 2;
    basketAO.position.y = 0.004;
    const basketAOMat = new BABYLON.StandardMaterial("basketAOMat", scene);
    basketAOMat.diffuseColor = new BABYLON.Color3(0.12, 0.08, 0.05);
    basketAOMat.emissiveColor = new BABYLON.Color3(0.12, 0.08, 0.05);
    basketAOMat.disableLighting = true;
    basketAOMat.opacityTexture = createSoftShadowTexture("basketAOTex", 0.52);
    basketAO.material = basketAOMat;

    // --- 2. 編みかご（Woven Basket） ---
    const basketRoot = new BABYLON.TransformNode("basketRoot", scene);

    const rattanMatA = new BABYLON.StandardMaterial("rattanMatA", scene);
    rattanMatA.diffuseTexture = createRattanTexture("rattanA", "#c69257");
    rattanMatA.specularColor = new BABYLON.Color3(0.18, 0.14, 0.10);

    const rattanMatB = new BABYLON.StandardMaterial("rattanMatB", scene);
    rattanMatB.diffuseTexture = createRattanTexture("rattanB", "#b37c42");
    rattanMatB.specularColor = new BABYLON.Color3(0.15, 0.12, 0.08);

    const rattanRimMat = new BABYLON.StandardMaterial("rattanRimMat", scene);
    rattanRimMat.diffuseTexture = createRattanTexture("rattanRim", "#cf9d62");
    rattanRimMat.specularColor = new BABYLON.Color3(0.20, 0.16, 0.11);

    // 底板
    const basketBase = BABYLON.MeshBuilder.CreateCylinder("basketBase", {
        diameterTop: 2.18,
        diameterBottom: 2.12,
        height: 0.07,
        tessellation: 40
    }, scene);
    basketBase.position.y = 0.035;
    basketBase.material = rattanMatB;
    basketBase.parent = basketRoot;
    basketBase.receiveShadows = true;

    // 内側ライナー（編み目の隙間から床が透けすぎないように）
    const basketInnerWall = BABYLON.MeshBuilder.CreateCylinder("basketInnerWall", {
        diameterTop: 2.48,
        diameterBottom: 2.08,
        height: 0.50,
        tessellation: 40,
        openEnded: true
    }, scene);
    basketInnerWall.position.y = 0.30;
    const innerDarkMat = new BABYLON.StandardMaterial("innerDarkMat", scene);
    innerDarkMat.diffuseColor = new BABYLON.Color3(0.45, 0.29, 0.15);
    innerDarkMat.specularColor = new BABYLON.Color3(0.05, 0.04, 0.03);
    innerDarkMat.backFaceCulling = false;
    basketInnerWall.material = innerDarkMat;
    basketInnerWall.parent = basketRoot;
    basketInnerWall.receiveShadows = true;

    // 縦の支柱（リブ）
    const ribCount = 24;
    for (let i = 0; i < ribCount; i++) {
        const ang = (i / ribCount) * Math.PI * 2;
        const p0 = new BABYLON.Vector3(Math.cos(ang) * 1.07, 0.05, Math.sin(ang) * 1.07);
        const p1 = new BABYLON.Vector3(Math.cos(ang) * 1.18, 0.31, Math.sin(ang) * 1.18);
        const p2 = new BABYLON.Vector3(Math.cos(ang) * 1.28, 0.56, Math.sin(ang) * 1.28);
        const rib = BABYLON.MeshBuilder.CreateTube("rib_" + i, {
            path: [p0, p1, p2],
            radius: 0.022,
            tessellation: 8
        }, scene);
        rib.material = rattanMatB;
        rib.parent = basketRoot;
        rib.receiveShadows = true;
    }

    // 横の交互編み（サイン波で内外にうねらせる）
    const weaveRows = 7;
    const weaveSteps = 96;
    for (let row = 0; row < weaveRows; row++) {
        const t = row / (weaveRows - 1);
        const y = 0.095 + t * 0.43;
        const baseR = 1.08 + t * 0.20;
        const phase = (row % 2) * Math.PI;
        const path = [];
        for (let s = 0; s <= weaveSteps; s++) {
            const ang = (s / weaveSteps) * Math.PI * 2;
            const wave = Math.sin(ang * (ribCount / 2) + phase) * 0.024;
            const r = baseR + wave;
            path.push(new BABYLON.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
        }
        const strand = BABYLON.MeshBuilder.CreateTube("weave_" + row, {
            path: path,
            radius: 0.036,
            tessellation: 10
        }, scene);
        strand.material = row % 2 === 0 ? rattanMatA : rattanMatB;
        strand.parent = basketRoot;
        strand.receiveShadows = true;
        shadowGenerator.addShadowCaster(strand);
    }

    // 上部のねじり編み縁（2本の螺旋チューブ）
    for (let k = 0; k < 2; k++) {
        const rimPath = [];
        const steps = 110;
        for (let s = 0; s <= steps; s++) {
            const ang = (s / steps) * Math.PI * 2;
            const twist = ang * 26 + k * Math.PI;
            const r = 1.29 + Math.cos(twist) * 0.026;
            const y = 0.565 + Math.sin(twist) * 0.026;
            rimPath.push(new BABYLON.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
        }
        const rimTube = BABYLON.MeshBuilder.CreateTube("rimTube_" + k, {
            path: rimPath,
            radius: 0.036,
            tessellation: 10
        }, scene);
        rimTube.material = k === 0 ? rattanRimMat : rattanMatA;
        rimTube.parent = basketRoot;
        rimTube.receiveShadows = true;
        shadowGenerator.addShadowCaster(rimTube);
    }

    // 左右の小さな編み込みハンドル
    [-1, 1].forEach((side, idx) => {
        const hPath = [];
        for (let s = 0; s <= 18; s++) {
            const u = s / 18;
            const a = (u - 0.5) * 0.52;
            const r = 1.30 + Math.sin(u * Math.PI) * 0.10;
            const y = 0.56 + Math.sin(u * Math.PI) * 0.14;
            hPath.push(new BABYLON.Vector3(side * Math.cos(a) * r, y, Math.sin(a) * r));
        }
        const handle = BABYLON.MeshBuilder.CreateTube("handle_" + idx, {
            path: hPath,
            radius: 0.033,
            tessellation: 10
        }, scene);
        handle.material = rattanRimMat;
        handle.parent = basketRoot;
        shadowGenerator.addShadowCaster(handle);
    });

    // --- 3. かごの中のふっくらクッション ---
    const cushionMat = new BABYLON.StandardMaterial("cushionMat", scene);
    cushionMat.diffuseTexture = createFabricTexture();
    cushionMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);

    const cushion = BABYLON.MeshBuilder.CreateSphere("cushion", {
        diameterX: 2.32,
        diameterY: 0.44,
        diameterZ: 2.32,
        segments: 32
    }, scene);
    cushion.position.y = 0.21;
    // 猫の重みで中央がふんわりくぼむように頂点変形
    const cPos = cushion.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    for (let i = 0; i < cPos.length; i += 3) {
        const x = cPos[i];
        const y = cPos[i + 1];
        const z = cPos[i + 2];
        const dist = Math.sqrt(x * x + z * z);
        if (y > 0) {
            const dip = Math.exp(-dist * dist * 1.4) * 0.11;
            const ripple = Math.sin(Math.atan2(z, x) * 6) * 0.012 * Math.min(dist, 1.0);
            cPos[i + 1] = y - dip + ripple;
        }
    }
    cushion.updateVerticesData(BABYLON.VertexBuffer.PositionKind, cPos);
    cushion.createNormals(true);
    cushion.material = cushionMat;
    cushion.parent = basketRoot;
    cushion.receiveShadows = true;

    // クッション上の猫の接地影
    const catAO = BABYLON.MeshBuilder.CreateDisc("catAO", { radius: 0.98, tessellation: 36 }, scene);
    catAO.rotation.x = Math.PI / 2;
    catAO.position.set(0.0, 0.285, -0.02);
    const catAOMat = new BABYLON.StandardMaterial("catAOMat", scene);
    catAOMat.diffuseColor = new BABYLON.Color3(0.18, 0.14, 0.11);
    catAOMat.emissiveColor = new BABYLON.Color3(0.18, 0.14, 0.11);
    catAOMat.disableLighting = true;
    catAOMat.opacityTexture = createSoftShadowTexture("catAOTex", 0.42);
    catAO.material = catAOMat;

    // --- 4. 丸くなって眠る三毛猫 ---
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.position.set(0.0, 0.26, 0.02);

    // 呼吸で膨らむ胴体用ピボット（底面基準）
    const breathPivot = new BABYLON.TransformNode("breathPivot", scene);
    breathPivot.parent = catRoot;

    // 胴体（背骨のC字カーブに沿った滑らかなボリューム）
    const spinePath = [];
    const spinePoints = 28;
    for (let i = 0; i <= spinePoints; i++) {
        const u = i / spinePoints;
        // 右前(肩) → 奥(背中) → 左奥(腰) → 左手前(お尻)
        const ang = -0.18 + u * 3.88;
        const rad = 0.50 + Math.sin(u * Math.PI) * 0.07;
        const y = 0.18 + Math.sin(u * Math.PI) * 0.08;
        spinePath.push(new BABYLON.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
    }

    const bodyMesh = BABYLON.MeshBuilder.CreateTube("catBody", {
        path: spinePath,
        radiusFunction: (i) => {
            const u = i / spinePoints;
            if (u < 0.08) return 0.18 + (u / 0.08) * 0.11;
            if (u > 0.90) return 0.30 * (1 - ((u - 0.90) / 0.10) * 0.52);
            return 0.29 + Math.sin(u * Math.PI) * 0.085;
        },
        tessellation: 28,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    bodyMesh.scaling.y = 0.84;
    bodyMesh.position.y = 0.03;
    bodyMesh.material = bodyCalicoMat;
    bodyMesh.parent = breathPivot;
    bodyMesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(bodyMesh);

    // お尻と太ももの丸み（自然な肉付き）
    const hipBall = BABYLON.MeshBuilder.CreateSphere("hipBall", {
        diameterX: 0.64,
        diameterY: 0.50,
        diameterZ: 0.62,
        segments: 24
    }, scene);
    hipBall.position.set(-0.44, 0.21, -0.14);
    hipBall.material = bodyCalicoMat;
    hipBall.parent = breathPivot;
    hipBall.receiveShadows = true;
    shadowGenerator.addShadowCaster(hipBall);

    // 胸〜首元の白いふわっとした毛並み
    const chestFluff = BABYLON.MeshBuilder.CreateSphere("chestFluff", {
        diameterX: 0.52,
        diameterY: 0.42,
        diameterZ: 0.50,
        segments: 20
    }, scene);
    chestFluff.position.set(0.36, 0.19, -0.12);
    chestFluff.material = whiteFurMat;
    chestFluff.parent = breathPivot;
    chestFluff.receiveShadows = true;
    shadowGenerator.addShadowCaster(chestFluff);

    // 胸元・背中の細かな立体毛束（円錐は diameterTop: 0）
    const addFurTuft = (parent, pos, rot, w, h, mat) => {
        const tuft = BABYLON.MeshBuilder.CreateCylinder("furTuft", {
            diameterTop: 0,
            diameterBottom: w,
            height: h,
            tessellation: 8
        }, scene);
        tuft.position.copyFrom(pos);
        tuft.rotation.copyFrom(rot);
        tuft.scaling.z = 0.55;
        tuft.material = mat;
        tuft.parent = parent;
        return tuft;
    };

    for (let i = 0; i < 10; i++) {
        const a = -0.7 + i * 0.16;
        addFurTuft(
            breathPivot,
            new BABYLON.Vector3(0.42 + Math.cos(a) * 0.18, 0.18 + (i % 2) * 0.03, -0.26 + Math.sin(a) * 0.14),
            new BABYLON.Vector3(1.1, a + 0.5, 0.2),
            0.09,
            0.11,
            whiteFurMat
        );
    }

    // 前足（顎の下にそっと折りたたんだ白い手）
    const createPaw = (name, pos, rotY) => {
        const pawNode = new BABYLON.TransformNode(name, scene);
        pawNode.position.copyFrom(pos);
        pawNode.rotation.y = rotY;
        pawNode.parent = catRoot;

        const arm = BABYLON.MeshBuilder.CreateSphere(name + "_arm", {
            diameterX: 0.22,
            diameterY: 0.14,
            diameterZ: 0.30,
            segments: 16
        }, scene);
        arm.material = whiteFurMat;
        arm.parent = pawNode;
        arm.receiveShadows = true;
        shadowGenerator.addShadowCaster(arm);

        for (let t = -1; t <= 1; t++) {
            const toe = BABYLON.MeshBuilder.CreateSphere(name + "_toe_" + t, {
                diameterX: 0.075,
                diameterY: 0.068,
                diameterZ: 0.095,
                segments: 12
            }, scene);
            toe.position.set(t * 0.052, -0.015, -0.135);
            toe.material = whiteFurMat;
            toe.parent = pawNode;
            shadowGenerator.addShadowCaster(toe);
        }

        const pad = BABYLON.MeshBuilder.CreateSphere(name + "_pad", {
            diameterX: 0.08,
            diameterY: 0.04,
            diameterZ: 0.07,
            segments: 10
        }, scene);
        pad.position.set(0, -0.05, -0.11);
        pad.material = pinkSkinMat;
        pad.parent = pawNode;
        return pawNode;
    };

    createPaw("frontPawLeft", new BABYLON.Vector3(0.05, 0.08, -0.46), 0.55);
    createPaw("frontPawRight", new BABYLON.Vector3(0.42, 0.08, -0.42), -0.45);

    // 内側に丸めた後ろ足先（少しだけ覗く白い足）
    const hindPaw = BABYLON.MeshBuilder.CreateSphere("hindPaw", {
        diameterX: 0.20,
        diameterY: 0.13,
        diameterZ: 0.25,
        segments: 14
    }, scene);
    hindPaw.position.set(-0.24, 0.09, -0.34);
    hindPaw.rotation.y = 0.8;
    hindPaw.material = whiteFurMat;
    hindPaw.parent = catRoot;
    hindPaw.receiveShadows = true;
    shadowGenerator.addShadowCaster(hindPaw);

    // --- 5. 頭部（顔・閉じた目・鼻・口・耳・ひげ） ---
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position.set(0.24, 0.27, -0.33);
    // カメラ側（右手前）に可愛く顔を向け、少し首をかしげて眠る
    headPivot.rotation.set(0.18, Math.PI + 0.34, 0.20);
    headPivot.parent = catRoot;

    // 頭蓋（頬がふっくらした猫らしい丸顔）
    const cranium = BABYLON.MeshBuilder.CreateSphere("cranium", {
        diameterX: 0.56,
        diameterY: 0.48,
        diameterZ: 0.50,
        segments: 28
    }, scene);
    cranium.material = headCalicoMat;
    cranium.parent = headPivot;
    cranium.receiveShadows = true;
    shadowGenerator.addShadowCaster(cranium);

    // ふっくらした頬と頬の毛束
    [-1, 1].forEach((side) => {
        const cheek = BABYLON.MeshBuilder.CreateSphere("cheek_" + side, {
            diameterX: 0.22,
            diameterY: 0.18,
            diameterZ: 0.20,
            segments: 16
        }, scene);
        cheek.position.set(side * 0.17, -0.055, 0.10);
        cheek.material = whiteFurMat;
        cheek.parent = headPivot;
        cheek.receiveShadows = true;

        for (let k = 0; k < 2; k++) {
            addFurTuft(
                headPivot,
                new BABYLON.Vector3(side * (0.27 + k * 0.02), -0.05 - k * 0.035, 0.04 - k * 0.02),
                new BABYLON.Vector3(0.1, 0, -side * (1.25 + k * 0.18)),
                0.075,
                0.10,
                whiteFurMat
            );
        }
    });

    // マズル（ω型のぷっくりしたひげ袋）＋下顎
    [-1, 1].forEach((side) => {
        const muzzlePad = BABYLON.MeshBuilder.CreateSphere("muzzlePad_" + side, {
            diameterX: 0.135,
            diameterY: 0.11,
            diameterZ: 0.12,
            segments: 16
        }, scene);
        muzzlePad.position.set(side * 0.058, -0.068, 0.225);
        muzzlePad.material = whiteFurMat;
        muzzlePad.parent = headPivot;
        muzzlePad.receiveShadows = true;
    });

    const noseBridge = BABYLON.MeshBuilder.CreateSphere("noseBridge", {
        diameterX: 0.13,
        diameterY: 0.12,
        diameterZ: 0.14,
        segments: 14
    }, scene);
    noseBridge.position.set(0, -0.01, 0.205);
    noseBridge.material = whiteFurMat;
    noseBridge.parent = headPivot;

    const chin = BABYLON.MeshBuilder.CreateSphere("chin", {
        diameterX: 0.13,
        diameterY: 0.085,
        diameterZ: 0.11,
        segments: 14
    }, scene);
    chin.position.set(0, -0.125, 0.20);
    chin.material = whiteFurMat;
    chin.parent = headPivot;

    // 鼻（丸みのある逆三角の立体）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        diameterTop: 0,
        diameterBottom: 0.062,
        height: 0.048,
        tessellation: 12
    }, scene);
    nose.position.set(0, -0.032, 0.278);
    nose.rotation.set(Math.PI, 0, 0);
    nose.scaling.set(1.15, 0.85, 0.65);
    nose.material = noseMat;
    nose.parent = headPivot;

    // 穏やかな眠り口（ωカーブ）
    const mouthPath = [
        new BABYLON.Vector3(-0.072, -0.082, 0.268),
        new BABYLON.Vector3(-0.038, -0.098, 0.282),
        new BABYLON.Vector3(0.0, -0.078, 0.286),
        new BABYLON.Vector3(0.038, -0.098, 0.282),
        new BABYLON.Vector3(0.072, -0.082, 0.268)
    ];
    const mouth = BABYLON.MeshBuilder.CreateTube("mouth", {
        path: mouthPath,
        radius: 0.0065,
        tessellation: 8
    }, scene);
    mouth.material = lineDarkMat;
    mouth.parent = headPivot;

    const philtrum = BABYLON.MeshBuilder.CreateTube("philtrum", {
        path: [
            new BABYLON.Vector3(0, -0.048, 0.283),
            new BABYLON.Vector3(0, -0.078, 0.286)
        ],
        radius: 0.0055,
        tessellation: 6
    }, scene);
    philtrum.material = lineDarkMat;
    philtrum.parent = headPivot;

    // 閉じた目（安らかに微笑むような緩やかな弧＋まぶたの丸み）
    [-1, 1].forEach((side) => {
        const lidBump = BABYLON.MeshBuilder.CreateSphere("lidBump_" + side, {
            diameterX: 0.11,
            diameterY: 0.075,
            diameterZ: 0.06,
            segments: 14
        }, scene);
        lidBump.position.set(side * 0.118, 0.040, 0.210);
        lidBump.rotation.y = side * 0.34;
        lidBump.material = side === -1 ? orangeFurMat : blackFurMat;
        lidBump.parent = headPivot;

        const eyeArc = [];
        for (let i = 0; i <= 12; i++) {
            const u = i / 12;
            const localX = (u - 0.5) * 0.105;
            // 下向きに優しくカーブし、目尻側がわずかに上がる眠り目
            const localY = Math.pow(u - 0.45, 2) * 0.075 - 0.012;
            const localZ = Math.cos((u - 0.5) * Math.PI * 0.9) * 0.022;
            eyeArc.push(new BABYLON.Vector3(
                side * 0.115 + localX * Math.cos(side * 0.36),
                0.024 + localY,
                0.228 + localZ - side * localX * Math.sin(0.36)
            ));
        }
        const closedEye = BABYLON.MeshBuilder.CreateTube("closedEye_" + side, {
            path: eyeArc,
            radius: 0.0085,
            tessellation: 8
        }, scene);
        closedEye.material = lineDarkMat;
        closedEye.parent = headPivot;
    });

    // 耳（円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作成）
    const createEar = (name, side, outerMat) => {
        const earPivot = new BABYLON.TransformNode(name, scene);
        earPivot.position.set(side * 0.165, 0.175, -0.01);
        earPivot.rotation.set(0.14, side * 0.18, -side * 0.46);
        earPivot.parent = headPivot;

        const outerEar = BABYLON.MeshBuilder.CreateCylinder(name + "_outer", {
            diameterTop: 0,
            diameterBottom: 0.22,
            height: 0.26,
            tessellation: 16
        }, scene);
        outerEar.position.y = 0.11;
        outerEar.scaling.set(0.95, 1.0, 0.55);
        outerEar.material = outerMat;
        outerEar.parent = earPivot;
        outerEar.receiveShadows = true;
        shadowGenerator.addShadowCaster(outerEar);

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(name + "_inner", {
            diameterTop: 0,
            diameterBottom: 0.145,
            height: 0.19,
            tessellation: 14
        }, scene);
        innerEar.position.set(0, 0.095, 0.026);
        innerEar.scaling.set(0.90, 1.0, 0.38);
        innerEar.material = pinkSkinMat;
        innerEar.parent = earPivot;

        // 耳の付け根の白い飾り毛
        for (let k = 0; k < 2; k++) {
            addFurTuft(
                earPivot,
                new BABYLON.Vector3(-side * 0.04, 0.04 + k * 0.03, 0.045),
                new BABYLON.Vector3(0.3, 0, side * (0.7 + k * 0.2)),
                0.035,
                0.075,
                whiteFurMat
            );
        }
        return earPivot;
    };

    const rightEarPivot = createEar("rightEar", -1, orangeFurMat);
    const leftEarPivot = createEar("leftEar", 1, blackFurMat);

    // ひげ（左右のひげ袋から4本ずつ＋眉ひげ2本ずつ）
    const whiskerPivot = new BABYLON.TransformNode("whiskerPivot", scene);
    whiskerPivot.parent = headPivot;

    [-1, 1].forEach((side) => {
        for (let w = 0; w < 4; w++) {
            const yOff = -0.052 - w * 0.015;
            const zOff = 0.242 - w * 0.008;
            const spreadY = (1.5 - w) * 0.038;
            const len = 0.25 + (w === 1 || w === 2 ? 0.05 : 0);
            const path = [
                new BABYLON.Vector3(side * 0.075, yOff, zOff),
                new BABYLON.Vector3(side * (0.075 + len * 0.55), yOff + spreadY * 0.45, zOff - 0.015),
                new BABYLON.Vector3(side * (0.075 + len), yOff + spreadY - 0.025, zOff - 0.055)
            ];
            const whisker = BABYLON.MeshBuilder.CreateTube(`whisker_${side}_${w}`, {
                path: path,
                radius: 0.0032,
                tessellation: 6
            }, scene);
            whisker.material = whiskerMat;
            whisker.parent = whiskerPivot;
        }

        // 眉ひげ
        for (let b = 0; b < 2; b++) {
            const bPath = [
                new BABYLON.Vector3(side * (0.095 + b * 0.02), 0.105, 0.205),
                new BABYLON.Vector3(side * (0.145 + b * 0.03), 0.155 + b * 0.015, 0.195),
                new BABYLON.Vector3(side * (0.195 + b * 0.035), 0.185 + b * 0.01, 0.165)
            ];
            const brow = BABYLON.MeshBuilder.CreateTube(`brow_${side}_${b}`, {
                path: bPath,
                radius: 0.0028,
                tessellation: 6
            }, scene);
            brow.material = whiskerMat;
            brow.parent = whiskerPivot;
        }
    });

    // --- 6. 体に沿うしっぽ（先端が静かに揺れる） ---
    const tailBasePoints = [
        new BABYLON.Vector3(-0.48, 0.13, -0.26),
        new BABYLON.Vector3(-0.74, 0.11, -0.46),
        new BABYLON.Vector3(-0.62, 0.09, -0.74),
        new BABYLON.Vector3(-0.22, 0.085, -0.88),
        new BABYLON.Vector3(0.22, 0.085, -0.86),
        new BABYLON.Vector3(0.58, 0.095, -0.68),
        new BABYLON.Vector3(0.76, 0.115, -0.42)
    ];
    const tailCurve = BABYLON.Curve3.CreateCatmullRomSpline(tailBasePoints, 6, false);
    const tailRestPath = tailCurve.getPoints();
    const tailWorkPath = tailRestPath.map((p) => p.clone());
    const tailRadiusFn = (i) => {
        const u = i / (tailRestPath.length - 1);
        return 0.088 * (1 - u * 0.40) + Math.sin(u * Math.PI) * 0.012;
    };

    const tailMesh = BABYLON.MeshBuilder.CreateTube("catTail", {
        path: tailWorkPath,
        radiusFunction: tailRadiusFn,
        tessellation: 16,
        cap: BABYLON.Mesh.CAP_ALL,
        updatable: true
    }, scene);
    tailMesh.material = tailCalicoMat;
    tailMesh.parent = catRoot;
    tailMesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(tailMesh);

    // --- 7. ポーズに合う自然なアニメーション（静かな寝息・耳の微動・しっぽ先端の揺れ） ---
    let elapsed = 0;
    const baseHeadY = headPivot.position.y;
    const baseHeadRotX = headPivot.rotation.x;
    const baseHeadRotZ = headPivot.rotation.z;
    const baseRightEarRotZ = rightEarPivot.rotation.z;
    const baseLeftEarRotZ = leftEarPivot.rotation.z;

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() * 0.001, 0.05);
        elapsed += dt;

        // 静かな寝息（吸うときにゆっくり膨らみ、吐いて一拍やすむ非対称カーブ）
        const breathPhase = elapsed * 1.48;
        const breath = Math.pow(0.5 + 0.5 * Math.sin(breathPhase), 1.65);

        breathPivot.scaling.set(
            1.0 + breath * 0.022,
            1.0 + breath * 0.048,
            1.0 + breath * 0.024
        );

        // 呼吸に連動した頭のわずかな上下と傾き
        headPivot.position.y = baseHeadY + breath * 0.010;
        headPivot.rotation.x = baseHeadRotX - breath * 0.024;
        headPivot.rotation.z = baseHeadRotZ + Math.sin(elapsed * 0.65) * 0.012;

        // ひげの微細な揺らぎ
        whiskerPivot.rotation.x = -breath * 0.022;

        // 時おり眠りの中でピクッと動く耳
        const twitchCycleR = elapsed % 8.4;
        let earTwitchR = 0;
        if (twitchCycleR < 0.45) {
            earTwitchR = Math.sin(twitchCycleR * Math.PI * 6.5) * Math.exp(-twitchCycleR * 6.0) * 0.14;
        }
        rightEarPivot.rotation.z = baseRightEarRotZ + earTwitchR;

        const twitchCycleL = (elapsed + 4.1) % 11.2;
        let earTwitchL = 0;
        if (twitchCycleL < 0.38) {
            earTwitchL = Math.sin(twitchCycleL * Math.PI * 5.8) * Math.exp(-twitchCycleL * 7.0) * 0.10;
        }
        leftEarPivot.rotation.z = baseLeftEarRotZ - earTwitchL;

        // しっぽ先端のゆるやかな揺れ
        const sway = Math.sin(elapsed * 0.92) * 0.038 + Math.sin(elapsed * 1.85) * 0.012;
        const lift = Math.sin(elapsed * 0.92 + 0.9) * 0.018;
        const count = tailRestPath.length;
        for (let i = 0; i < count; i++) {
            const u = i / (count - 1);
            const weight = Math.max(0, (u - 0.55) / 0.45);
            const w2 = weight * weight;
            tailWorkPath[i].x = tailRestPath[i].x + sway * w2 * 0.7;
            tailWorkPath[i].y = tailRestPath[i].y + lift * w2;
            tailWorkPath[i].z = tailRestPath[i].z - sway * w2;
        }
        BABYLON.MeshBuilder.CreateTube("catTail", {
            path: tailWorkPath,
            radiusFunction: tailRadiusFn,
            instance: tailMesh
        });
    });

    return scene;
};
