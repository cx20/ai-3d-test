const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.75, 0.87, 0.96, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.84, 0.91, 0.94);
    scene.fogDensity = 0.032;

    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.exposure = 1.06;
    scene.imageProcessingConfiguration.contrast = 1.08;

    // 正方形画面で猫が大きく主役に見え、隣の湯のみと奥の庭が収まる構図
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI * 0.43,
        Math.PI * 0.39,
        1.92,
        new BABYLON.Vector3(-0.07, 0.33, 0.06),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.68;
    camera.minZ = 0.05;
    camera.wheelPrecision = 40;
    camera.lowerRadiusLimit = 1.05;
    camera.upperRadiusLimit = 5.2;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = Math.PI * 0.48;

    // 照明（日なたの暖かい直射日光＋空と縁側のバウンス光）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.1, 1, 0.15), scene);
    hemiLight.diffuse = new BABYLON.Color3(0.95, 0.97, 1.0);
    hemiLight.groundColor = new BABYLON.Color3(0.56, 0.44, 0.31);
    hemiLight.intensity = 0.62;

    const sunLight = new BABYLON.DirectionalLight(
        "sunLight",
        new BABYLON.Vector3(-0.52, -0.78, -0.44).normalize(),
        scene
    );
    sunLight.position = new BABYLON.Vector3(3.4, 5.2, 2.8);
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.82);
    sunLight.specular = new BABYLON.Color3(1.0, 0.95, 0.86);
    sunLight.intensity = 1.68;

    const fillLight = new BABYLON.PointLight("fillLight", new BABYLON.Vector3(1.6, 1.1, 1.8), scene);
    fillLight.diffuse = new BABYLON.Color3(0.98, 0.92, 0.82);
    fillLight.intensity = 0.22;

    const shadowGenerator = new BABYLON.ShadowGenerator(2048, sunLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.014;

    const addShadow = (mesh) => {
        shadowGenerator.addShadowCaster(mesh, false);
    };

    // 疑似乱数（再現性のあるプロシージャル生成用）
    const createRng = (seed) => {
        let s = seed >>> 0;
        return () => {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    };

    // --- プロシージャルテクスチャ群 ---
    const createFurTextures = () => {
        const size = 512;
        const diffTex = new BABYLON.DynamicTexture("furDiffTex", { width: size, height: size }, scene, true);
        const bumpTex = new BABYLON.DynamicTexture("furBumpTex", { width: size, height: size }, scene, true);
        const dCtx = diffTex.getContext();
        const bCtx = bumpTex.getContext();
        const rng = createRng(101);

        dCtx.fillStyle = "#ece7e0";
        dCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#808080";
        bCtx.fillRect(0, 0, size, size);

        for (let i = 0; i < 6500; i++) {
            const x = rng() * size;
            const y = rng() * size;
            const len = 8 + rng() * 18;
            const dx = (rng() - 0.5) * 4;
            const shade = Math.floor(210 + rng() * 45);
            const warm = Math.floor(shade * 0.96);
            const cool = Math.floor(shade * 0.90);
            dCtx.strokeStyle = `rgba(${shade},${warm},${cool},0.35)`;
            dCtx.lineWidth = 0.8 + rng() * 1.1;
            dCtx.beginPath();
            dCtx.moveTo(x, y);
            dCtx.lineTo(x + dx, y + len);
            dCtx.stroke();

            const bVal = Math.floor(95 + rng() * 75);
            bCtx.strokeStyle = `rgba(${bVal},${bVal},${bVal},0.45)`;
            bCtx.lineWidth = 1.0;
            bCtx.beginPath();
            bCtx.moveTo(x, y);
            bCtx.lineTo(x + dx, y + len);
            bCtx.stroke();
        }
        diffTex.update();
        bumpTex.update();
        diffTex.uScale = 3.0;
        diffTex.vScale = 3.0;
        bumpTex.uScale = 3.0;
        bumpTex.vScale = 3.0;
        return { diffTex, bumpTex };
    };

    const createEyeTexture = () => {
        const size = 256;
        const tex = new BABYLON.DynamicTexture("catEyeTex", { width: size, height: size }, scene, true);
        const ctx = tex.getContext();
        const cx = size / 2;
        const cy = size / 2;

        // 琥珀〜ハニーゴールドの虹彩
        const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 118);
        grad.addColorStop(0.0, "#f2c64b");
        grad.addColorStop(0.45, "#d89a2b");
        grad.addColorStop(0.82, "#8f5f1a");
        grad.addColorStop(1.0, "#2d2010");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // 放射状の虹彩繊維
        const rng = createRng(77);
        for (let i = 0; i < 160; i++) {
            const a = (i / 160) * Math.PI * 2 + (rng() - 0.5) * 0.04;
            ctx.strokeStyle = rng() > 0.5 ? "rgba(255,230,130,0.22)" : "rgba(95,55,15,0.24)";
            ctx.lineWidth = 1.2 + rng() * 1.6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
            ctx.lineTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
            ctx.stroke();
        }

        // 日なたで少し細まった猫らしい縦長瞳孔
        ctx.fillStyle = "#09080a";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 24, 68, 0, 0, Math.PI * 2);
        ctx.fill();

        // 生き生きとしたキャッチライト
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.beginPath();
        ctx.ellipse(cx - 24, cy - 26, 13, 10, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath();
        ctx.arc(cx + 18, cy + 20, 5.5, 0, Math.PI * 2);
        ctx.fill();

        tex.update();
        return tex;
    };

    const createZabutonTextures = () => {
        const size = 512;
        const diffTex = new BABYLON.DynamicTexture("zabutonDiff", { width: size, height: size }, scene, true);
        const bumpTex = new BABYLON.DynamicTexture("zabutonBump", { width: size, height: size }, scene, true);
        const dCtx = diffTex.getContext();
        const bCtx = bumpTex.getContext();
        const rng = createRng(202);

        // 落ち着いた藍青ベース
        dCtx.fillStyle = "#2b4f7c";
        dCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = "#808080";
        bCtx.fillRect(0, 0, size, size);

        // 紬風の縦横織り目
        for (let y = 0; y < size; y += 3) {
            const v = Math.floor((rng() - 0.5) * 18);
            dCtx.fillStyle = `rgba(${43 + v},${79 + v},${124 + v},0.45)`;
            dCtx.fillRect(0, y, size, 1.5);
            bCtx.fillStyle = y % 6 === 0 ? "rgba(150,150,150,0.4)" : "rgba(105,105,105,0.4)";
            bCtx.fillRect(0, y, size, 1.5);
        }
        for (let x = 0; x < size; x += 3) {
            const v = Math.floor((rng() - 0.5) * 16);
            dCtx.fillStyle = `rgba(${38 + v},${72 + v},${116 + v},0.35)`;
            dCtx.fillRect(x, 0, 1.5, size);
            bCtx.fillStyle = x % 6 === 0 ? "rgba(148,148,148,0.35)" : "rgba(110,110,110,0.35)";
            bCtx.fillRect(x, 0, 1.5, size);
        }

        // さりげない和風の七宝・絣風模様
        dCtx.strokeStyle = "rgba(155,192,228,0.16)";
        dCtx.lineWidth = 1.6;
        const step = 64;
        for (let y = 0; y <= size; y += step) {
            for (let x = 0; x <= size; x += step) {
                dCtx.beginPath();
                dCtx.arc(x, y, step * 0.5, 0, Math.PI * 2);
                dCtx.stroke();
            }
        }

        diffTex.update();
        bumpTex.update();
        return { diffTex, bumpTex };
    };

    const createWoodTexture = (seed, baseR, baseG, baseB) => {
        const w = 512;
        const h = 256;
        const tex = new BABYLON.DynamicTexture("woodTex_" + seed, { width: w, height: h }, scene, true);
        const ctx = tex.getContext();
        const rng = createRng(seed);

        ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        ctx.fillRect(0, 0, w, h);

        for (let y = 0; y < h; y++) {
            const wave = Math.sin(y * 0.08 + seed) * 10 + Math.sin(y * 0.23) * 4;
            const delta = Math.sin((y + wave) * 0.19) * 14 + (rng() - 0.5) * 6;
            const r = Math.min(255, Math.max(0, Math.floor(baseR + delta)));
            const g = Math.min(255, Math.max(0, Math.floor(baseG + delta * 0.85)));
            const b = Math.min(255, Math.max(0, Math.floor(baseB + delta * 0.65)));
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(0, y, w, 1.5);
        }
        // 細かい木質繊維
        for (let i = 0; i < 450; i++) {
            const y = rng() * h;
            ctx.fillStyle = rng() > 0.5 ? "rgba(85,52,26,0.12)" : "rgba(255,230,190,0.08)";
            ctx.fillRect(rng() * w, y, 40 + rng() * 140, 1);
        }
        tex.update();
        return tex;
    };

    const createYunomiTexture = () => {
        const size = 256;
        const tex = new BABYLON.DynamicTexture("yunomiTex", { width: size, height: size }, scene, true);
        const ctx = tex.getContext();
        const rng = createRng(404);

        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0.0, "#7c6248");
        grad.addColorStop(0.10, "#d7d0be");
        grad.addColorStop(0.55, "#c5c8b4");
        grad.addColorStop(0.84, "#97a087");
        grad.addColorStop(1.0, "#766450");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // ろくろ目と鉄点
        for (let y = 0; y < size; y += 4) {
            ctx.fillStyle = "rgba(80,72,58,0.07)";
            ctx.fillRect(0, y, size, 1.5);
        }
        for (let i = 0; i < 240; i++) {
            ctx.fillStyle = "rgba(65,50,38,0.32)";
            ctx.beginPath();
            ctx.arc(rng() * size, rng() * size, 0.6 + rng() * 1.3, 0, Math.PI * 2);
            ctx.fill();
        }
        tex.update();
        return tex;
    };

    const createSoftRadialTexture = (name, innerAlpha, r = 0, g = 0, b = 0) => {
        const size = 256;
        const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, true);
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, size, size);
        const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
        grad.addColorStop(0.0, `rgba(${r},${g},${b},${innerAlpha})`);
        grad.addColorStop(0.55, `rgba(${r},${g},${b},${innerAlpha * 0.48})`);
        grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        tex.hasAlpha = true;
        tex.update();
        return tex;
    };

    const createContactShadow = (name, width, depth, y, x, z, opacity) => {
        const plane = BABYLON.MeshBuilder.CreateGround(name, { width, height: depth }, scene);
        plane.position.set(x, y, z);
        const mat = new BABYLON.StandardMaterial(name + "_mat", scene);
        const tex = createSoftRadialTexture(name + "_tex", opacity, 18, 12, 8);
        mat.diffuseTexture = tex;
        mat.useAlphaFromDiffuseTexture = true;
        mat.specularColor = BABYLON.Color3.Black();
        mat.emissiveColor = new BABYLON.Color3(0, 0, 0);
        mat.disableLighting = true;
        mat.zOffset = -1;
        plane.material = mat;
        plane.isPickable = false;
        return plane;
    };

    // --- 1. 縁側（えんがわ）と和室の一部 ---
    const engawaGroup = new BABYLON.TransformNode("engawaGroup", scene);
    const plankCount = 11;
    const plankWidth = 0.34;
    const plankLength = 5.4;
    const woodTexA = createWoodTexture(11, 186, 138, 88);
    const woodTexB = createWoodTexture(23, 174, 126, 78);

    for (let i = 0; i < plankCount; i++) {
        const plank = BABYLON.MeshBuilder.CreateBox(
            "plank_" + i,
            { width: plankLength, height: 0.08, depth: plankWidth - 0.008 },
            scene
        );
        plank.position.set(0, -0.04, 1.85 - i * plankWidth);
        const mat = new BABYLON.StandardMaterial("plankMat_" + i, scene);
        mat.diffuseTexture = i % 2 === 0 ? woodTexA : woodTexB;
        mat.specularColor = new BABYLON.Color3(0.24, 0.20, 0.16);
        mat.specularPower = 38;
        plank.material = mat;
        plank.receiveShadows = true;
        plank.parent = engawaGroup;
    }

    // 縁側の外枠（框）と縁の下の影
    const kamachi = BABYLON.MeshBuilder.CreateBox("kamachi", { width: plankLength, height: 0.12, depth: 0.14 }, scene);
    kamachi.position.set(0, -0.055, -1.78);
    const darkWoodMat = new BABYLON.StandardMaterial("darkWoodMat", scene);
    darkWoodMat.diffuseTexture = createWoodTexture(31, 128, 88, 52);
    darkWoodMat.specularColor = new BABYLON.Color3(0.18, 0.15, 0.12);
    kamachi.material = darkWoodMat;
    kamachi.receiveShadows = true;
    kamachi.parent = engawaGroup;

    const underVeranda = BABYLON.MeshBuilder.CreateBox("underVeranda", { width: plankLength, height: 0.5, depth: 1.8 }, scene);
    underVeranda.position.set(0, -0.34, -0.95);
    const shadowUnderMat = new BABYLON.StandardMaterial("shadowUnderMat", scene);
    shadowUnderMat.diffuseColor = new BABYLON.Color3(0.14, 0.11, 0.09);
    shadowUnderMat.specularColor = BABYLON.Color3.Black();
    underVeranda.material = shadowUnderMat;
    underVeranda.parent = engawaGroup;

    // 縁側の柱（画面左端のアクセント＆木漏れ日の影）
    const pillar = BABYLON.MeshBuilder.CreateBox("pillar", { width: 0.16, height: 3.2, depth: 0.16 }, scene);
    pillar.position.set(1.55, 1.56, -1.68);
    pillar.material = darkWoodMat;
    pillar.receiveShadows = true;
    addShadow(pillar);
    pillar.parent = engawaGroup;

    // 和室側の敷居と開いた障子戸の一部
    const shikii = BABYLON.MeshBuilder.CreateBox("shikii", { width: plankLength, height: 0.04, depth: 0.12 }, scene);
    shikii.position.set(0, 0.01, 1.98);
    shikii.material = darkWoodMat;
    shikii.receiveShadows = true;
    shikii.parent = engawaGroup;

    const shojiFrame = BABYLON.MeshBuilder.CreateBox("shojiFrame", { width: 1.2, height: 2.1, depth: 0.04 }, scene);
    shojiFrame.position.set(1.85, 1.06, 1.98);
    const shojiMat = new BABYLON.StandardMaterial("shojiMat", scene);
    shojiMat.diffuseColor = new BABYLON.Color3(0.96, 0.94, 0.88);
    shojiMat.emissiveColor = new BABYLON.Color3(0.16, 0.14, 0.10);
    shojiMat.specularColor = BABYLON.Color3.Black();
    shojiFrame.material = shojiMat;
    shojiFrame.parent = engawaGroup;

    // --- 2. 青い座布団（猫の重みで中央がくぼむ立体造形） ---
    const zabutonGroup = new BABYLON.TransformNode("zabutonGroup", scene);
    const zabutonTextures = createZabutonTextures();
    const zabutonMat = new BABYLON.StandardMaterial("zabutonMat", scene);
    zabutonMat.diffuseTexture = zabutonTextures.diffTex;
    zabutonMat.bumpTexture = zabutonTextures.bumpTex;
    zabutonMat.bumpTexture.level = 0.45;
    zabutonMat.specularColor = new BABYLON.Color3(0.08, 0.10, 0.14);
    zabutonMat.specularPower = 16;

    const zabuton = BABYLON.MeshBuilder.CreateSphere(
        "zabuton",
        { diameter: 1.0, segments: 36, updatable: true },
        scene
    );
    {
        const pos = zabuton.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const indices = zabuton.getIndices();
        const halfW = 0.47;
        const halfD = 0.46;
        for (let i = 0; i < pos.length; i += 3) {
            const nx = pos[i] * 2.0;
            const ny = pos[i + 1] * 2.0;
            const nz = pos[i + 2] * 2.0;

            // 球から角丸クッション（スクワークル）へ変換
            const rXZ = Math.sqrt(nx * nx + nz * nz);
            let sx = nx;
            let sz = nz;
            if (rXZ > 1e-4) {
                const ux = nx / rXZ;
                const uz = nz / rXZ;
                const sqFactor = 1.0 / Math.pow(Math.pow(Math.abs(ux), 4.2) + Math.pow(Math.abs(uz), 4.2), 1 / 4.2);
                const blend = Math.min(1.0, rXZ * 1.08);
                const scale = 1.0 + (sqFactor - 1.0) * blend * 0.92;
                sx = nx * scale;
                sz = nz * scale;
            }

            const x = sx * halfW;
            const z = sz * halfD;
            const distFromCenter = Math.sqrt((x / halfW) ** 2 + (z / halfD) ** 2);

            let y;
            if (ny >= 0) {
                // 上面：猫が乗る中央を優しく凹ませ、周囲をふっくらさせる
                const puff = Math.pow(Math.max(0, 1 - distFromCenter * distFromCenter * 0.65), 0.55);
                const catIndent = 0.036 * Math.exp(-((x * 2.8) ** 2 + (z * 2.3) ** 2));
                y = 0.055 + ny * 0.088 * puff - catIndent * ny;
            } else {
                // 下面：床にしっかり接地するようフラット寄り
                y = 0.055 + ny * 0.055;
                if (y < 0.002) y = 0.002;
            }
            pos[i] = x;
            pos[i + 1] = y;
            pos[i + 2] = z;
        }
        const normals = [];
        BABYLON.VertexData.ComputeNormals(pos, indices, normals);
        zabuton.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
        zabuton.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
    }
    zabuton.material = zabutonMat;
    zabuton.receiveShadows = true;
    addShadow(zabuton);
    zabuton.parent = zabutonGroup;

    // 座布団の四隅の房（タッセル：円錐は diameterTop: 0 で作成）
    const tasselMat = new BABYLON.StandardMaterial("tasselMat", scene);
    tasselMat.diffuseColor = new BABYLON.Color3(0.14, 0.27, 0.46);
    tasselMat.specularColor = new BABYLON.Color3(0.06, 0.08, 0.12);
    const cornerSigns = [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
    ];
    cornerSigns.forEach(([sx, sz], idx) => {
        const knot = BABYLON.MeshBuilder.CreateSphere("tasselKnot_" + idx, { diameter: 0.026, segments: 10 }, scene);
        knot.position.set(sx * 0.455, 0.048, sz * 0.445);
        knot.material = tasselMat;
        knot.parent = zabutonGroup;

        const cone = BABYLON.MeshBuilder.CreateCylinder(
            "tasselCone_" + idx,
            { diameterTop: 0, diameterBottom: 0.032, height: 0.065, tessellation: 12 },
            scene
        );
        cone.position.set(sx * 0.48, 0.03, sz * 0.47);
        cone.rotation.z = sx * 0.65;
        cone.rotation.x = -sz * 0.65;
        cone.material = tasselMat;
        cone.parent = zabutonGroup;
        addShadow(cone);
    });

    // 座布団の接地影
    createContactShadow("zabutonShadow", 1.18, 1.16, 0.003, 0, 0, 0.48);

    // --- 3. 香箱座りの茶トラ猫 ---
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.position.set(0.0, 0.103, 0.02);

    // 猫と座布団の接地影
    createContactShadow("catShadow", 0.68, 0.82, 0.107, 0.0, 0.02, 0.50);

    const { diffTex: furDiffTex, bumpTex: furBumpTex } = createFurTextures();
    const catFurMat = new BABYLON.StandardMaterial("catFurMat", scene);
    catFurMat.diffuseTexture = furDiffTex;
    catFurMat.bumpTexture = furBumpTex;
    catFurMat.bumpTexture.level = 0.34;
    catFurMat.specularColor = new BABYLON.Color3(0.14, 0.11, 0.08);
    catFurMat.specularPower = 20;

    // 色のブレンド用ユーティリティ
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    const mixRGB = (c1, c2, t) => {
        const k = Math.max(0, Math.min(1, t));
        return [lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)];
    };

    const COL_ORANGE = [0.85, 0.53, 0.23];
    const COL_LIGHT = [0.95, 0.76, 0.49];
    const COL_STRIPE = [0.56, 0.26, 0.08];
    const COL_CREAM = [0.97, 0.94, 0.88];

    // 胴体メッシュ（香箱座り特有の丸い背中・張り出した後ろ足太もも・フラットな底面）
    const bodyPivot = new BABYLON.TransformNode("bodyPivot", scene);
    bodyPivot.parent = catRoot;

    const body = BABYLON.MeshBuilder.CreateSphere(
        "catBody",
        { diameter: 1.0, segments: 44, updatable: true },
        scene
    );
    {
        const pos = body.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const indices = body.getIndices();
        const colors = [];

        for (let i = 0; i < pos.length; i += 3) {
            const nx = pos[i] * 2.0;
            const ny = pos[i + 1] * 2.0;
            const nz = pos[i + 2] * 2.0;

            // 前後長さ・幅・高さの有機的プロポーション
            let x = nx * 0.205;
            let y = (ny + 1.0) * 0.175;
            let z = nz * 0.305;

            // お尻〜腰をふっくら広く、肩側をやや締める
            const hipBoost = Math.exp(-((nz + 0.42) ** 2) * 3.0);
            x *= 1.0 + 0.16 * hipBoost;

            // 香箱座りで折りたたんだ後ろ足の太ももが両脇に張り出す丸み
            const haunch = Math.exp(-((Math.abs(nx) - 0.78) ** 2) * 5.0) *
                Math.exp(-((nz + 0.38) ** 2) * 4.5) *
                Math.exp(-((ny + 0.28) ** 2) * 4.0);
            x += Math.sign(nx) * 0.032 * haunch;
            y += 0.014 * haunch;

            // 背中の優雅なアーチ（中央〜腰がやや高く丸い）
            if (ny > 0) {
                const arch = Math.exp(-((nz + 0.12) ** 2) * 2.2);
                y += 0.038 * arch * ny;
            }

            // 胸元のモフモフした前張り出し
            const chest = Math.exp(-((nz - 0.85) ** 2) * 4.5) * Math.exp(-(nx * nx) * 2.2);
            z += 0.035 * chest;

            // 座布団に接する下面を滑らかにフラット化
            if (y < 0.025) {
                y = 0.004 + Math.max(0, y) * 0.84;
                x *= 1.04;
            }

            pos[i] = x;
            pos[i + 1] = y;
            pos[i + 2] = z;

            // 茶トラ模様の頂点カラー（背骨ライン・トラ縞・胸とお腹の白い毛）
            let col = [...COL_ORANGE];
            // 脇腹にかけて少し明るいアプリコット
            const sideFade = Math.max(0, 1 - Math.max(0, ny));
            col = mixRGB(col, COL_LIGHT, sideFade * 0.38);

            // マッカレルタビー（サバトラ・茶トラの縦縞）
            const stripeWave = Math.sin((z * 26.0) + Math.cos(Math.abs(x) * 9.0) * 1.15);
            const stripeMask = Math.pow(Math.max(0, stripeWave), 2.4) * Math.max(0, Math.min(1, (y - 0.05) * 4.5));
            col = mixRGB(col, COL_STRIPE, stripeMask * 0.78);

            // 背骨に沿う濃い茶ライン
            const spineMask = Math.exp(-(x * x) * 145.0) * Math.max(0, ny);
            col = mixRGB(col, COL_STRIPE, spineMask * 0.72);

            // 胸元の白いエプロンと腹部のクリーム色
            const chestWhite = Math.exp(-((z - 0.27) ** 2) * 32.0) * Math.exp(-(x * x) * 38.0) *
                Math.max(0, Math.min(1, (0.28 - y) * 5.0));
            const bellyWhite = Math.max(0, Math.min(1, (0.075 - y) * 12.0));
            col = mixRGB(col, COL_CREAM, Math.max(chestWhite * 0.96, bellyWhite * 0.85));

            colors.push(col[0], col[1], col[2], 1.0);
        }

        const normals = [];
        BABYLON.VertexData.ComputeNormals(pos, indices, normals);
        body.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
        body.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
        body.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
    }
    body.useVertexColors = true;
    body.material = catFurMat;
    body.receiveShadows = true;
    addShadow(body);
    body.parent = bodyPivot;

    // 胸元のモフモフした飾り毛（白いエプロン）
    const creamFurMat = catFurMat.clone("creamFurMat");
    creamFurMat.diffuseColor = new BABYLON.Color3(0.97, 0.94, 0.88);
    const chestFluff = BABYLON.MeshBuilder.CreateSphere("chestFluff", { diameter: 0.19, segments: 20 }, scene);
    chestFluff.scaling.set(0.92, 0.88, 0.62);
    chestFluff.position.set(0, 0.17, 0.275);
    chestFluff.material = creamFurMat;
    chestFluff.receiveShadows = true;
    addShadow(chestFluff);
    chestFluff.parent = bodyPivot;

    // 香箱座りで胸の下に内向きに折り込んだ左右の前足
    const orangeFurMat = catFurMat.clone("orangeFurMat");
    orangeFurMat.diffuseColor = new BABYLON.Color3(0.86, 0.55, 0.24);

    [-1, 1].forEach((side) => {
        const sName = side > 0 ? "L" : "R";
        const armGroup = new BABYLON.TransformNode("foldedArm_" + sName, scene);
        armGroup.position.set(side * 0.115, 0.068, 0.235);
        armGroup.rotation.y = -side * 0.58;
        armGroup.parent = bodyPivot;

        // 上腕〜肘の丸み
        const upperArm = BABYLON.MeshBuilder.CreateSphere("upperArm_" + sName, { diameter: 0.135, segments: 18 }, scene);
        upperArm.scaling.set(0.82, 0.78, 1.38);
        upperArm.position.set(side * 0.025, 0.015, -0.02);
        upperArm.material = orangeFurMat;
        upperArm.receiveShadows = true;
        addShadow(upperArm);
        upperArm.parent = armGroup;

        // 内側に折り込まれた前腕
        const forearm = BABYLON.MeshBuilder.CreateSphere("forearm_" + sName, { diameter: 0.105, segments: 18 }, scene);
        forearm.scaling.set(0.88, 0.66, 1.48);
        forearm.position.set(-side * 0.015, -0.022, 0.055);
        forearm.rotation.y = -side * 0.42;
        forearm.material = orangeFurMat;
        forearm.receiveShadows = true;
        addShadow(forearm);
        forearm.parent = armGroup;

        // 白い靴下のようにわずかに覗く丸い前足先
        const paw = BABYLON.MeshBuilder.CreateSphere("paw_" + sName, { diameter: 0.082, segments: 16 }, scene);
        paw.scaling.set(0.95, 0.62, 1.15);
        paw.position.set(-side * 0.055, -0.032, 0.095);
        paw.material = creamFurMat;
        paw.receiveShadows = true;
        addShadow(paw);
        paw.parent = armGroup;
    });

    // 尻尾（体の左脇＝画面左側に優雅に巻き付き、先端がゆったり揺れる）
    const tailBasePivot = new BABYLON.TransformNode("tailBasePivot", scene);
    tailBasePivot.position.set(0.05, 0.055, -0.27);
    tailBasePivot.parent = bodyPivot;

    const createTailSegment = (name, points, rStart, rEnd, parent) => {
        const tube = BABYLON.MeshBuilder.CreateTube(
            name,
            {
                path: points,
                radiusFunction: (i) => {
                    const t = i / (points.length - 1);
                    return lerp(rStart, rEnd, t);
                },
                tessellation: 16,
                cap: BABYLON.Mesh.CAP_ALL,
                updatable: false
            },
            scene
        );
        const pos = tube.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const colors = [];
        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i];
            const z = pos[i + 2];
            const ring = Math.pow(Math.max(0, Math.sin((x + z) * 28.0)), 2.0);
            const col = mixRGB(COL_ORANGE, COL_STRIPE, ring * 0.78);
            colors.push(col[0], col[1], col[2], 1.0);
        }
        tube.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
        tube.useVertexColors = true;
        tube.material = catFurMat;
        tube.receiveShadows = true;
        addShadow(tube);
        tube.parent = parent;
        return tube;
    };

    const tailPtsBase = [
        new BABYLON.Vector3(0.0, 0.01, 0.0),
        new BABYLON.Vector3(0.13, -0.005, -0.03),
        new BABYLON.Vector3(0.22, -0.012, 0.06),
        new BABYLON.Vector3(0.235, -0.014, 0.19)
    ];
    createTailSegment("tailBase", tailPtsBase, 0.044, 0.039, tailBasePivot);

    const tailTipPivot = new BABYLON.TransformNode("tailTipPivot", scene);
    tailTipPivot.position.set(0.235, -0.014, 0.19);
    tailTipPivot.parent = tailBasePivot;

    const tailPtsTip = [
        new BABYLON.Vector3(0.0, 0.0, 0.0),
        new BABYLON.Vector3(0.005, 0.002, 0.10),
        new BABYLON.Vector3(-0.032, 0.008, 0.19),
        new BABYLON.Vector3(-0.088, 0.018, 0.25)
    ];
    createTailSegment("tailTip", tailPtsTip, 0.039, 0.028, tailTipPivot);

    // --- 4. 頭・顔（額のM字、頬毛、目、鼻、マズル、ひげ、耳） ---
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position.set(0.0, 0.305, 0.245);
    headPivot.rotation.x = 0.05;
    headPivot.rotation.y = 0.08;
    headPivot.parent = bodyPivot;

    // 頭本体（ふっくらした頬と少し出た鼻筋を頂点変形＋茶トラ顔模様）
    const head = BABYLON.MeshBuilder.CreateSphere(
        "catHead",
        { diameter: 1.0, segments: 42, updatable: true },
        scene
    );
    {
        const pos = head.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const indices = head.getIndices();
        const colors = [];

        for (let i = 0; i < pos.length; i += 3) {
            const nx = pos[i] * 2.0;
            const ny = pos[i + 1] * 2.0;
            const nz = pos[i + 2] * 2.0;

            let x = nx * 0.162;
            let y = ny * 0.144;
            let z = nz * 0.148;

            // 猫らしい頬のふっくら感（下側・横側が少し張り出す）
            const cheek = Math.exp(-((Math.abs(nx) - 0.82) ** 2) * 4.5) *
                Math.exp(-((ny + 0.24) ** 2) * 5.0) *
                Math.exp(-((nz - 0.18) ** 2) * 3.5);
            x += Math.sign(nx) * 0.024 * cheek;

            // 鼻筋の穏やかな張り出し
            const snout = Math.exp(-(nx * nx) * 8.5) * Math.exp(-((ny + 0.18) ** 2) * 7.0) * Math.max(0, nz);
            z += 0.036 * snout;

            // 頭頂部をわずかにフラット寄りに（耳の付け根が自然に見える）
            if (ny > 0.65) {
                y -= (ny - 0.65) * 0.018;
            }

            // 眼窩のわずかな凹み
            const eyeL = Math.exp(-((x - 0.060) ** 2 + (y - 0.018) ** 2) * 480.0) * Math.max(0, nz);
            const eyeR = Math.exp(-((x + 0.060) ** 2 + (y - 0.018) ** 2) * 480.0) * Math.max(0, nz);
            z -= 0.012 * (eyeL + eyeR);

            pos[i] = x;
            pos[i + 1] = y;
            pos[i + 2] = z;

            // 茶トラ顔の頂点カラー
            let col = [...COL_ORANGE];
            // 頬の下・鼻筋をやや明るく
            const faceLight = Math.exp(-((y + 0.04) ** 2) * 90.0) * Math.max(0, nz);
            col = mixRGB(col, COL_LIGHT, faceLight * 0.35);

            // 額の茶トラ「M」字マーク（中央の縦線＋左右のV字アーチ）
            if (z > 0.02 && y > 0.025 && y < 0.135) {
                const ax = Math.abs(x);
                const centerLine = Math.exp(-(ax * ax) * 3200.0) * Math.exp(-((y - 0.082) ** 2) * 700.0);
                const innerArch = Math.exp(-((ax - (0.018 + (y - 0.045) * 0.32)) ** 2) * 3600.0) *
                    Math.exp(-((y - 0.078) ** 2) * 580.0);
                const outerArch = Math.exp(-((ax - (0.048 + (y - 0.045) * 0.22)) ** 2) * 3400.0) *
                    Math.exp(-((y - 0.082) ** 2) * 550.0);
                const mMark = Math.min(1, centerLine + innerArch + outerArch);
                col = mixRGB(col, COL_STRIPE, mMark * 0.85);
            }

            // 後頭部のトラ縞
            if (z < 0.03) {
                const backStripe = Math.pow(Math.max(0, Math.sin(x * 46.0) * Math.cos(y * 12.0)), 2.2);
                col = mixRGB(col, COL_STRIPE, backStripe * 0.55);
            }

            // 目尻から頬へ伸びるクレオパトラライン（茶トラの特徴）
            if (z > -0.02 && Math.abs(x) > 0.065) {
                const ax = Math.abs(x);
                const line1 = Math.exp(-((y - (0.012 - (ax - 0.07) * 0.32)) ** 2) * 5200.0);
                const line2 = Math.exp(-((y - (-0.016 - (ax - 0.07) * 0.28)) ** 2) * 5200.0);
                const cheekMask = Math.exp(-((ax - 0.115) ** 2) * 280.0);
                col = mixRGB(col, COL_STRIPE, Math.min(1, (line1 + line2) * cheekMask) * 0.75);
            }

            // 目の周りの淡いクリーム色の縁取り
            const eyeRingL = Math.exp(-((x - 0.060) ** 2 * 1.1 + (y - 0.018) ** 2 * 1.4) * 520.0);
            const eyeRingR = Math.exp(-((x + 0.060) ** 2 * 1.1 + (y - 0.018) ** 2 * 1.4) * 520.0);
            col = mixRGB(col, COL_CREAM, Math.min(1, (eyeRingL + eyeRingR) * Math.max(0, nz)) * 0.55);

            // 口元〜顎下の白毛
            const muzzleWhite = Math.exp(-(x * x) * 145.0) * Math.exp(-((y + 0.065) ** 2) * 220.0) *
                Math.max(0, Math.min(1, (z - 0.03) * 8.0));
            col = mixRGB(col, COL_CREAM, muzzleWhite * 0.95);

            colors.push(col[0], col[1], col[2], 1.0);
        }

        const normals = [];
        BABYLON.VertexData.ComputeNormals(pos, indices, normals);
        head.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
        head.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
        head.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
    }
    head.useVertexColors = true;
    head.material = catFurMat;
    head.receiveShadows = true;
    addShadow(head);
    head.parent = headPivot;

    // ぷっくりしたマズル（ω型の左右ウィスカーパッドと白い顎）
    [-1, 1].forEach((side) => {
        const pad = BABYLON.MeshBuilder.CreateSphere("whiskerPad_" + side, { diameter: 0.062, segments: 16 }, scene);
        pad.scaling.set(1.08, 0.88, 0.95);
        pad.position.set(side * 0.028, -0.044, 0.140);
        pad.material = creamFurMat;
        pad.receiveShadows = true;
        pad.parent = headPivot;
    });

    const chin = BABYLON.MeshBuilder.CreateSphere("chin", { diameter: 0.056, segments: 14 }, scene);
    chin.scaling.set(1.15, 0.72, 0.92);
    chin.position.set(0, -0.072, 0.128);
    chin.material = creamFurMat;
    chin.parent = headPivot;

    // ピンク〜レンガ色の小さな鼻（少し湿ったツヤ）
    const noseMat = new BABYLON.StandardMaterial("noseMat", scene);
    noseMat.diffuseColor = new BABYLON.Color3(0.84, 0.45, 0.40);
    noseMat.specularColor = new BABYLON.Color3(0.75, 0.65, 0.65);
    noseMat.specularPower = 72;

    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "catNose",
        { diameterTop: 0, diameterBottom: 0.036, height: 0.026, tessellation: 12 },
        scene
    );
    nose.scaling.set(1.15, 0.95, 0.72);
    nose.position.set(0, -0.022, 0.166);
    nose.rotation.x = Math.PI;
    nose.material = noseMat;
    nose.parent = headPivot;

    // 口元の小さなライン（人中）
    const mouthMat = new BABYLON.StandardMaterial("mouthMat", scene);
    mouthMat.diffuseColor = new BABYLON.Color3(0.30, 0.17, 0.14);
    mouthMat.specularColor = BABYLON.Color3.Black();
    const philtrum = BABYLON.MeshBuilder.CreateTube(
        "philtrum",
        {
            path: [
                new BABYLON.Vector3(0, -0.032, 0.168),
                new BABYLON.Vector3(0, -0.052, 0.166)
            ],
            radius: 0.0024,
            tessellation: 8
        },
        scene
    );
    philtrum.material = mouthMat;
    philtrum.parent = headPivot;

    // 左右の目（虹彩テクスチャ＋アイライン＋アニメーション用まぶた）
    const eyeTex = createEyeTexture();
    const eyeMat = new BABYLON.StandardMaterial("eyeMat", scene);
    eyeMat.diffuseTexture = eyeTex;
    eyeMat.specularColor = new BABYLON.Color3(0.95, 0.95, 0.95);
    eyeMat.specularPower = 128;
    eyeMat.emissiveColor = new BABYLON.Color3(0.08, 0.06, 0.02);

    const eyelinerMat = new BABYLON.StandardMaterial("eyelinerMat", scene);
    eyelinerMat.diffuseColor = new BABYLON.Color3(0.16, 0.10, 0.06);
    eyelinerMat.specularColor = BABYLON.Color3.Black();

    const eyelidMat = catFurMat.clone("eyelidMat");
    eyelidMat.diffuseColor = new BABYLON.Color3(0.84, 0.54, 0.25);

    const upperEyelids = [];
    const lowerEyelids = [];

    [-1, 1].forEach((side) => {
        const sName = side > 0 ? "L" : "R";
        const eyeSocket = new BABYLON.TransformNode("eyeSocket_" + sName, scene);
        eyeSocket.position.set(side * 0.058, 0.017, 0.123);
        eyeSocket.rotation.y = side * 0.34;
        eyeSocket.rotation.x = -0.06;
        eyeSocket.parent = headPivot;

        // 眼球（正面の円盤＋丸みでUVのズレを完全に防ぐ）
        const eyeball = BABYLON.MeshBuilder.CreateSphere("eyeball_" + sName, { diameter: 0.048, segments: 20 }, scene);
        eyeball.scaling.set(1.04, 0.96, 0.72);
        eyeball.material = eyelinerMat;
        eyeball.parent = eyeSocket;

        const iris = BABYLON.MeshBuilder.CreateDisc("iris_" + sName, { radius: 0.0225, tessellation: 24 }, scene);
        iris.position.set(0, 0, 0.0185);
        iris.rotation.y = Math.PI;
        iris.material = eyeMat;
        iris.parent = eyeSocket;

        // 透明な角膜の光沢ドーム
        const cornea = BABYLON.MeshBuilder.CreateSphere("cornea_" + sName, { diameter: 0.046, segments: 18 }, scene);
        cornea.scaling.set(1.02, 0.95, 0.45);
        cornea.position.set(0, 0, 0.012);
        const corneaMat = new BABYLON.StandardMaterial("corneaMat_" + sName, scene);
        corneaMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
        corneaMat.alpha = 0.14;
        corneaMat.specularColor = new BABYLON.Color3(1, 1, 1);
        corneaMat.specularPower = 180;
        cornea.material = corneaMat;
        cornea.parent = eyeSocket;

        // 上まぶた（回転させて瞬き・うっとり半目を表現）
        const upperLid = BABYLON.MeshBuilder.CreateSphere(
            "upperLid_" + sName,
            { diameter: 0.054, slice: 0.52, segments: 18 },
            scene
        );
        upperLid.scaling.set(1.08, 1.0, 0.85);
        upperLid.rotation.x = -0.78;
        upperLid.material = eyelidMat;
        upperLid.parent = eyeSocket;
        upperEyelids.push(upperLid);

        // 下まぶた
        const lowerLid = BABYLON.MeshBuilder.CreateSphere(
            "lowerLid_" + sName,
            { diameter: 0.053, slice: 0.45, segments: 18 },
            scene
        );
        lowerLid.scaling.set(1.06, 1.0, 0.84);
        lowerLid.rotation.x = Math.PI + 0.92;
        lowerLid.material = eyelidMat;
        lowerLid.parent = eyeSocket;
        lowerEyelids.push(lowerLid);
    });

    // 左右の耳（円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作成）
    const innerEarMat = new BABYLON.StandardMaterial("innerEarMat", scene);
    innerEarMat.diffuseColor = new BABYLON.Color3(0.88, 0.65, 0.58);
    innerEarMat.specularColor = new BABYLON.Color3(0.06, 0.04, 0.04);

    const earPivots = [];
    [-1, 1].forEach((side) => {
        const sName = side > 0 ? "L" : "R";
        const earPivot = new BABYLON.TransformNode("earPivot_" + sName, scene);
        earPivot.position.set(side * 0.088, 0.108, -0.005);
        earPivot.rotation.set(0.14, side * 0.24, -side * 0.30);
        earPivot.parent = headPivot;
        earPivots.push({ node: earPivot, side, baseRotZ: -side * 0.30, baseRotY: side * 0.24 });

        const outerEar = BABYLON.MeshBuilder.CreateCylinder(
            "outerEar_" + sName,
            { diameterTop: 0, diameterBottom: 0.108, height: 0.132, tessellation: 18 },
            scene
        );
        outerEar.scaling.set(0.95, 1.0, 0.58);
        outerEar.position.set(0, 0.055, 0);
        outerEar.material = orangeFurMat;
        outerEar.receiveShadows = true;
        addShadow(outerEar);
        outerEar.parent = earPivot;

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(
            "innerEar_" + sName,
            { diameterTop: 0, diameterBottom: 0.078, height: 0.104, tessellation: 16 },
            scene
        );
        innerEar.scaling.set(0.88, 1.0, 0.36);
        innerEar.position.set(0, 0.048, 0.015);
        innerEar.material = innerEarMat;
        innerEar.parent = earPivot;

        // 耳の付け根の白い飾り毛
        for (let t = 0; t < 3; t++) {
            const tuft = BABYLON.MeshBuilder.CreateCylinder(
                `earTuft_${sName}_${t}`,
                { diameterTop: 0, diameterBottom: 0.015, height: 0.046, tessellation: 8 },
                scene
            );
            tuft.position.set(-side * (0.016 - t * 0.008), 0.025 + t * 0.012, 0.024);
            tuft.rotation.z = -side * (0.95 + t * 0.15);
            tuft.rotation.x = 0.25;
            tuft.material = creamFurMat;
            tuft.parent = earPivot;
        }
    });

    // ひげ（左右各5本）と眉ひげ（左右各2本）
    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.98, 0.97, 0.95);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.18, 0.18, 0.17);
    whiskerMat.specularColor = BABYLON.Color3.Black();

    [-1, 1].forEach((side) => {
        for (let w = 0; w < 5; w++) {
            const spreadY = (w - 2) * 0.0085;
            const len = 0.135 + (w === 2 ? 0.025 : 0.0);
            const path = [
                new BABYLON.Vector3(side * 0.042, -0.044 + spreadY * 0.55, 0.146 - Math.abs(w - 2) * 0.004),
                new BABYLON.Vector3(side * (0.042 + len * 0.52), -0.046 + spreadY * 1.4, 0.144 - len * 0.08),
                new BABYLON.Vector3(side * (0.042 + len), -0.064 + spreadY * 2.1, 0.125 - len * 0.22)
            ];
            const whisker = BABYLON.MeshBuilder.CreateTube(
                `whisker_${side}_${w}`,
                {
                    path,
                    radiusFunction: (i) => lerp(0.0017, 0.0004, i / (path.length - 1)),
                    tessellation: 6
                },
                scene
            );
            whisker.material = whiskerMat;
            whisker.parent = headPivot;
        }

        // 眉ひげ
        for (let b = 0; b < 2; b++) {
            const path = [
                new BABYLON.Vector3(side * (0.045 + b * 0.012), 0.062, 0.118),
                new BABYLON.Vector3(side * (0.075 + b * 0.018), 0.088 + b * 0.008, 0.132),
                new BABYLON.Vector3(side * (0.105 + b * 0.022), 0.098 + b * 0.012, 0.138)
            ];
            const brow = BABYLON.MeshBuilder.CreateTube(
                `browWhisker_${side}_${b}`,
                {
                    path,
                    radiusFunction: (i) => lerp(0.0013, 0.0003, i / (path.length - 1)),
                    tessellation: 6
                },
                scene
            );
            brow.material = whiskerMat;
            brow.parent = headPivot;
        }
    });

    // --- 5. 隣の湯のみと茶托（画面右側） ---
    const teaGroup = new BABYLON.TransformNode("teaGroup", scene);
    teaGroup.position.set(-0.66, 0.0, 0.16);

    // 茶托の接地影
    createContactShadow("teaShadow", 0.30, 0.30, 0.003, -0.66, 0.16, 0.45);

    // 木製茶托
    const saucerShape = [
        new BABYLON.Vector3(0.0, 0.002, 0),
        new BABYLON.Vector3(0.065, 0.002, 0),
        new BABYLON.Vector3(0.095, 0.010, 0),
        new BABYLON.Vector3(0.112, 0.020, 0),
        new BABYLON.Vector3(0.106, 0.024, 0),
        new BABYLON.Vector3(0.066, 0.013, 0),
        new BABYLON.Vector3(0.056, 0.019, 0),
        new BABYLON.Vector3(0.048, 0.012, 0),
        new BABYLON.Vector3(0.0, 0.012, 0)
    ];
    const saucer = BABYLON.MeshBuilder.CreateLathe(
        "saucer",
        { shape: saucerShape, tessellation: 32, sideOrientation: BABYLON.Mesh.DOUBLESIDE },
        scene
    );
    const saucerMat = new BABYLON.StandardMaterial("saucerMat", scene);
    saucerMat.diffuseColor = new BABYLON.Color3(0.32, 0.16, 0.09);
    saucerMat.specularColor = new BABYLON.Color3(0.45, 0.35, 0.28);
    saucerMat.specularPower = 64;
    saucer.material = saucerMat;
    saucer.receiveShadows = true;
    addShadow(saucer);
    saucer.parent = teaGroup;

    // 湯のみ本体（ろくろ形状）
    const yunomiShape = [
        new BABYLON.Vector3(0.0, 0.013, 0),
        new BABYLON.Vector3(0.042, 0.013, 0),
        new BABYLON.Vector3(0.046, 0.026, 0),
        new BABYLON.Vector3(0.062, 0.052, 0),
        new BABYLON.Vector3(0.066, 0.105, 0),
        new BABYLON.Vector3(0.064, 0.148, 0),
        new BABYLON.Vector3(0.058, 0.148, 0),
        new BABYLON.Vector3(0.058, 0.105, 0),
        new BABYLON.Vector3(0.052, 0.048, 0),
        new BABYLON.Vector3(0.0, 0.032, 0)
    ];
    const yunomi = BABYLON.MeshBuilder.CreateLathe(
        "yunomi",
        { shape: yunomiShape, tessellation: 36, sideOrientation: BABYLON.Mesh.DOUBLESIDE },
        scene
    );
    const yunomiMat = new BABYLON.StandardMaterial("yunomiMat", scene);
    yunomiMat.diffuseTexture = createYunomiTexture();
    yunomiMat.specularColor = new BABYLON.Color3(0.55, 0.55, 0.50);
    yunomiMat.specularPower = 84;
    yunomi.material = yunomiMat;
    yunomi.receiveShadows = true;
    addShadow(yunomi);
    yunomi.parent = teaGroup;

    // 温かい煎茶
    const teaLiquid = BABYLON.MeshBuilder.CreateDisc("teaLiquid", { radius: 0.058, tessellation: 28 }, scene);
    teaLiquid.rotation.x = Math.PI / 2;
    teaLiquid.position.y = 0.125;
    const teaMat = new BABYLON.StandardMaterial("teaMat", scene);
    teaMat.diffuseColor = new BABYLON.Color3(0.24, 0.38, 0.14);
    teaMat.specularColor = new BABYLON.Color3(0.75, 0.80, 0.72);
    teaMat.specularPower = 96;
    teaMat.alpha = 0.92;
    teaLiquid.material = teaMat;
    teaLiquid.parent = teaGroup;

    // 湯気（外部テクスチャを使わず DynamicTexture で表現）
    const steamTex = createSoftRadialTexture("steamTex", 0.34, 255, 255, 252);
    const steamPuffs = [];
    for (let i = 0; i < 4; i++) {
        const puff = BABYLON.MeshBuilder.CreatePlane("steam_" + i, { width: 0.11, height: 0.16 }, scene);
        const sMat = new BABYLON.StandardMaterial("steamMat_" + i, scene);
        sMat.diffuseTexture = steamTex;
        sMat.useAlphaFromDiffuseTexture = true;
        sMat.emissiveColor = new BABYLON.Color3(0.95, 0.96, 0.94);
        sMat.specularColor = BABYLON.Color3.Black();
        sMat.disableLighting = true;
        sMat.backFaceCulling = false;
        puff.material = sMat;
        puff.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y;
        puff.position.set(0, 0.16 + i * 0.06, 0);
        puff.parent = teaGroup;
        steamPuffs.push({ mesh: puff, mat: sMat, phase: i * 0.25 });
    }

    // --- 6. 奥の緑の庭（苔地・飛び石・刈り込み・庭木・竹垣） ---
    const gardenGroup = new BABYLON.TransformNode("gardenGroup", scene);
    const gRng = createRng(808);

    // 庭の地面（苔と土のプロシージャルテクスチャ）
    const groundTex = new BABYLON.DynamicTexture("gardenGroundTex", { width: 512, height: 512 }, scene, true);
    {
        const ctx = groundTex.getContext();
        ctx.fillStyle = "#4d6b38";
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2400; i++) {
            const x = gRng() * 512;
            const y = gRng() * 512;
            const rad = 2 + gRng() * 14;
            const pick = gRng();
            if (pick < 0.55) ctx.fillStyle = "rgba(86,120,52,0.28)";
            else if (pick < 0.85) ctx.fillStyle = "rgba(62,90,38,0.28)";
            else ctx.fillStyle = "rgba(116,96,68,0.22)";
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
        }
        groundTex.update();
        groundTex.uScale = 4;
        groundTex.vScale = 4;
    }
    const gardenGround = BABYLON.MeshBuilder.CreateGround("gardenGround", { width: 16, height: 12 }, scene);
    gardenGround.position.set(0, -0.52, -7.2);
    const groundMat = new BABYLON.StandardMaterial("gardenGroundMat", scene);
    groundMat.diffuseTexture = groundTex;
    groundMat.specularColor = BABYLON.Color3.Black();
    gardenGround.material = groundMat;
    gardenGround.receiveShadows = true;
    gardenGround.parent = gardenGroup;

    // 沓脱ぎ石と飛び石
    const stoneMat = new BABYLON.StandardMaterial("stoneMat", scene);
    stoneMat.diffuseColor = new BABYLON.Color3(0.50, 0.51, 0.48);
    stoneMat.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);
    const stoneData = [
        { x: -0.35, y: -0.36, z: -2.25, sx: 0.78, sy: 0.32, sz: 0.48 },
        { x: -0.95, y: -0.47, z: -3.05, sx: 0.48, sy: 0.14, sz: 0.40 },
        { x: -0.42, y: -0.47, z: -3.75, sx: 0.44, sy: 0.14, sz: 0.38 },
        { x: 0.18, y: -0.47, z: -4.45, sx: 0.50, sy: 0.14, sz: 0.42 }
    ];
    stoneData.forEach((s, idx) => {
        const stone = BABYLON.MeshBuilder.CreateSphere("stone_" + idx, { diameter: 1.0, segments: 14 }, scene);
        stone.scaling.set(s.sx, s.sy, s.sz);
        stone.position.set(s.x, s.y, s.z);
        stone.rotation.y = idx * 0.7;
        stone.material = stoneMat;
        stone.receiveShadows = true;
        addShadow(stone);
        stone.parent = gardenGroup;
    });

    // 緑の刈り込み（ツツジ・サツキ風の丸い茂み）
    const bushColors = [
        new BABYLON.Color3(0.24, 0.46, 0.18),
        new BABYLON.Color3(0.30, 0.54, 0.21),
        new BABYLON.Color3(0.19, 0.39, 0.15)
    ];
    const bushMats = bushColors.map((c, i) => {
        const m = new BABYLON.StandardMaterial("bushMat_" + i, scene);
        m.diffuseColor = c;
        m.specularColor = new BABYLON.Color3(0.06, 0.10, 0.04);
        return m;
    });
    const bushPositions = [
        [-2.2, -0.15, -3.1, 1.35, 0.85, 1.15],
        [-1.3, -0.22, -3.8, 1.10, 0.72, 1.00],
        [0.95, -0.12, -3.3, 1.50, 0.92, 1.20],
        [2.15, -0.10, -3.9, 1.65, 1.05, 1.35],
        [-0.25, -0.18, -5.1, 1.85, 1.02, 1.35],
        [1.45, -0.14, -5.3, 1.75, 1.10, 1.30]
    ];
    bushPositions.forEach((b, i) => {
        const bush = BABYLON.MeshBuilder.CreateSphere("bush_" + i, { diameter: 1.0, segments: 16 }, scene);
        bush.scaling.set(b[3], b[4], b[5]);
        bush.position.set(b[0], b[1], b[2]);
        bush.material = bushMats[i % bushMats.length];
        bush.receiveShadows = true;
        addShadow(bush);
        bush.parent = gardenGroup;
    });

    // 庭木（幹・枝・そよぐ緑の葉群）
    const barkMat = new BABYLON.StandardMaterial("barkMat", scene);
    barkMat.diffuseColor = new BABYLON.Color3(0.32, 0.24, 0.17);
    barkMat.specularColor = BABYLON.Color3.Black();

    const swayingCanopies = [];
    const buildTree = (name, x, z, scale) => {
        const treeNode = new BABYLON.TransformNode(name, scene);
        treeNode.position.set(x, -0.52, z);
        treeNode.parent = gardenGroup;

        const trunkPath = [
            new BABYLON.Vector3(0, 0, 0),
            new BABYLON.Vector3(0.08 * scale, 1.1 * scale, 0.05 * scale),
            new BABYLON.Vector3(-0.04 * scale, 2.2 * scale, -0.06 * scale)
        ];
        const trunk = BABYLON.MeshBuilder.CreateTube(
            name + "_trunk",
            {
                path: trunkPath,
                radiusFunction: (i) => lerp(0.12 * scale, 0.045 * scale, i / (trunkPath.length - 1)),
                tessellation: 10
            },
            scene
        );
        trunk.material = barkMat;
        addShadow(trunk);
        trunk.parent = treeNode;

        const canopyPivot = new BABYLON.TransformNode(name + "_canopy", scene);
        canopyPivot.position.set(-0.04 * scale, 2.15 * scale, -0.04 * scale);
        canopyPivot.parent = treeNode;
        swayingCanopies.push({ node: canopyPivot, offset: x * 1.3 });

        const leafOffsets = [
            [0.0, 0.35, 0.0, 1.35],
            [-0.65, 0.05, 0.25, 1.05],
            [0.68, 0.12, -0.15, 1.10],
            [0.15, -0.10, 0.62, 0.95],
            [-0.25, 0.55, -0.45, 1.00]
        ];
        leafOffsets.forEach((lf, idx) => {
            const clump = BABYLON.MeshBuilder.CreateSphere(
                `${name}_leaf_${idx}`,
                { diameter: lf[3] * scale, segments: 14 },
                scene
            );
            clump.scaling.set(1.15, 0.78, 1.08);
            clump.position.set(lf[0] * scale, lf[1] * scale, lf[2] * scale);
            clump.material = bushMats[(idx + 1) % bushMats.length];
            clump.receiveShadows = true;
            addShadow(clump);
            clump.parent = canopyPivot;
        });
    };

    buildTree("gardenTreeL", -2.35, -4.6, 1.18);
    buildTree("gardenTreeR", 2.05, -4.9, 1.28);
    buildTree("gardenTreeBack", -0.15, -6.4, 1.35);

    // 奥の竹垣（和の背景を引き締める）
    const bambooMat = new BABYLON.StandardMaterial("bambooMat", scene);
    bambooMat.diffuseColor = new BABYLON.Color3(0.58, 0.54, 0.34);
    bambooMat.specularColor = new BABYLON.Color3(0.18, 0.18, 0.12);

    const fenceZ = -6.8;
    for (let i = -8; i <= 8; i++) {
        const pole = BABYLON.MeshBuilder.CreateCylinder(
            "bambooV_" + i,
            { diameter: 0.055, height: 1.85, tessellation: 10 },
            scene
        );
        pole.position.set(i * 0.55, 0.4, fenceZ);
        pole.material = bambooMat;
        pole.parent = gardenGroup;
    }
    [0.05, 0.65, 1.22].forEach((hy, idx) => {
        const bar = BABYLON.MeshBuilder.CreateCylinder(
            "bambooH_" + idx,
            { diameter: 0.05, height: 9.2, tessellation: 10 },
            scene
        );
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, hy, fenceZ + 0.04);
        bar.material = bambooMat;
        bar.parent = gardenGroup;
    });

    // --- 7. ポーズに合う自然なアニメーション ---
    let elapsed = 0;
    let blinkTimer = 2.6;
    let blinkProgress = -1;
    let earTwitchTimer = 3.8;
    let earTwitchSide = 0;
    let earTwitchProgress = -1;

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() * 0.001, 0.05);
        elapsed += dt;

        // 1. ゆったりとした呼吸（胸と背中がわずかに上下）
        const breath = Math.sin(elapsed * 1.65);
        bodyPivot.scaling.y = 1.0 + breath * 0.018;
        bodyPivot.scaling.x = 1.0 + breath * 0.011;

        // 2. 日なたでくつろぐ頭の微細な揺らぎ
        headPivot.position.y = 0.305 + breath * 0.0045;
        headPivot.rotation.x = 0.05 + Math.sin(elapsed * 0.85) * 0.03;
        headPivot.rotation.y = 0.08 + Math.sin(elapsed * 0.42) * 0.09;
        headPivot.rotation.z = Math.sin(elapsed * 0.55 + 1.0) * 0.035;

        // 3. 自然な瞬きとうっとりした半目
        blinkTimer -= dt;
        if (blinkTimer <= 0 && blinkProgress < 0) {
            blinkProgress = 0;
            blinkTimer = 3.2 + (Math.sin(elapsed * 7.3) * 0.5 + 0.5) * 3.5;
        }
        let lidClose = 0.12 + 0.06 * Math.sin(elapsed * 0.5); // 日なたのうっとり感
        if (blinkProgress >= 0) {
            blinkProgress += dt * 2.8;
            if (blinkProgress >= 1.0) {
                blinkProgress = -1;
            } else {
                const env = Math.sin(blinkProgress * Math.PI);
                lidClose = Math.max(lidClose, env);
            }
        }
        upperEyelids.forEach((lid) => {
            lid.rotation.x = lerp(-0.82, 0.12, lidClose);
        });
        lowerEyelids.forEach((lid) => {
            lid.rotation.x = Math.PI + lerp(0.94, 0.58, lidClose);
        });

        // 4. たまに片耳がピクッと動く猫らしい仕草
        earTwitchTimer -= dt;
        if (earTwitchTimer <= 0 && earTwitchProgress < 0) {
            earTwitchProgress = 0;
            earTwitchSide = Math.sin(elapsed * 5.1) > 0 ? 0 : 1;
            earTwitchTimer = 3.5 + (Math.cos(elapsed * 3.7) * 0.5 + 0.5) * 4.5;
        }
        let twitch = 0;
        if (earTwitchProgress >= 0) {
            earTwitchProgress += dt * 5.5;
            if (earTwitchProgress >= 1.0) {
                earTwitchProgress = -1;
            } else {
                twitch = Math.sin(earTwitchProgress * Math.PI);
            }
        }
        earPivots.forEach((ep, idx) => {
            const active = idx === earTwitchSide ? twitch : 0;
            ep.node.rotation.z = ep.baseRotZ - ep.side * active * 0.24;
            ep.node.rotation.y = ep.baseRotY - ep.side * active * 0.18;
        });

        // 5. 尻尾の先のゆったりした揺れ
        tailTipPivot.rotation.y = Math.sin(elapsed * 1.15) * 0.18 + Math.sin(elapsed * 0.52) * 0.08;
        tailTipPivot.rotation.x = Math.sin(elapsed * 1.15 + 0.8) * 0.05;

        // 6. 湯のみから立ち上る柔らかな湯気
        steamPuffs.forEach((sp) => {
            const p = (elapsed * 0.22 + sp.phase) % 1.0;
            sp.mesh.position.y = 0.155 + p * 0.26;
            sp.mesh.position.x = Math.sin(elapsed * 1.4 + sp.phase * 10.0) * 0.022 * p;
            sp.mesh.scaling.setAll(0.65 + p * 0.95);
            sp.mat.alpha = Math.sin(p * Math.PI) * 0.55;
        });

        // 7. 奥の庭木のそよぎ
        swayingCanopies.forEach((c) => {
            c.node.rotation.z = Math.sin(elapsed * 0.95 + c.offset) * 0.025;
            c.node.rotation.x = Math.cos(elapsed * 0.72 + c.offset) * 0.018;
        });
    });

    return scene;
};
