function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.78, 0.89, 0.96, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.018;
    scene.fogColor = new BABYLON.Color3(0.82, 0.91, 0.95);

    // 正方形画面で茶トラが大きく美しく見えるカメラ設定
    const camera = new BABYLON.ArcRotateCamera("camera", -1.18, 1.24, 3.35, new BABYLON.Vector3(0.05, 0.56, 0.05), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 1.6;
    camera.upperRadiusLimit = 8.5;
    camera.lowerBetaLimit = 0.25;
    camera.upperBetaLimit = 1.48;
    camera.wheelPrecision = 40;
    camera.minZ = 0.05;

    // 太陽と空のライティング（暖かい日なたの表現）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.62;
    hemiLight.diffuse = new BABYLON.Color3(0.95, 0.97, 1.0);
    hemiLight.groundColor = new BABYLON.Color3(0.55, 0.44, 0.34);

    const sunLight = new BABYLON.DirectionalLight("sunLight", new BABYLON.Vector3(-0.65, -0.82, -0.52), scene);
    sunLight.position = new BABYLON.Vector3(5.5, 7.0, 4.5);
    sunLight.intensity = 1.85;
    sunLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.82);
    sunLight.specular = new BABYLON.Color3(1.0, 0.96, 0.88);

    // ソフトシャドウ（接地影と立体感）
    const shadowGenerator = new BABYLON.ShadowGenerator(2048, sunLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.015;

    // --- 動的テクスチャ生成ユーティリティ（外部画像不使用） ---
    function createTabbyTexture() {
        const dt = new BABYLON.DynamicTexture("tabbyTex", { width: 512, height: 512 }, scene, true);
        const ctx = dt.getContext();
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, "#df8233");
        grad.addColorStop(0.55, "#e68e3e");
        grad.addColorStop(1, "#f2b068");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);

        // 茶トラの縞模様
        ctx.strokeStyle = "rgba(155, 62, 12, 0.55)";
        ctx.lineCap = "round";
        for (let i = 0; i < 18; i++) {
            const y = 24 + i * 27;
            ctx.lineWidth = 6 + (i % 3) * 3;
            ctx.beginPath();
            for (let x = 0; x <= 512; x += 32) {
                const wave = Math.sin((x / 512) * Math.PI * 4 + i) * 9;
                if (x === 0) ctx.moveTo(x, y + wave);
                else ctx.lineTo(x, y + wave);
            }
            ctx.stroke();
        }

        // 毛並みの細かなタッチ
        for (let i = 0; i < 5500; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.strokeStyle = Math.random() > 0.45 ? "rgba(255, 220, 175, 0.22)" : "rgba(140, 55, 10, 0.18)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (Math.random() - 0.5) * 4, y + 7 + Math.random() * 6);
            ctx.stroke();
        }
        dt.update();
        return dt;
    }

    function createWoodTexture() {
        const dt = new BABYLON.DynamicTexture("woodTex", { width: 512, height: 512 }, scene, true);
        const ctx = dt.getContext();
        ctx.fillStyle = "#b88454";
        ctx.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 2) {
            const tone = Math.sin(y * 0.09) * 14 + (Math.random() - 0.5) * 10;
            ctx.fillStyle = `rgb(${182 + tone}, ${130 + tone * 0.8}, ${82 + tone * 0.6})`;
            ctx.fillRect(0, y, 512, 2);
        }
        dt.update();
        return dt;
    }

    function createZabutonTexture() {
        const dt = new BABYLON.DynamicTexture("zabutonTex", { width: 512, height: 512 }, scene, true);
        const ctx = dt.getContext();
        ctx.fillStyle = "#26466d";
        ctx.fillRect(0, 0, 512, 512);

        // 紬（つむぎ）風の織目
        for (let i = 0; i < 4000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.fillStyle = Math.random() > 0.5 ? "rgba(75, 120, 175, 0.25)" : "rgba(20, 38, 62, 0.28)";
            if (Math.random() > 0.5) ctx.fillRect(x, y, 10, 1.5);
            else ctx.fillRect(x, y, 1.5, 10);
        }

        // 和柄の麻の葉風アクセント枠
        ctx.strokeStyle = "rgba(185, 210, 238, 0.28)";
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 24, 464, 464);
        dt.update();
        return dt;
    }

    // --- マテリアル定義 ---
    const tabbyMat = new BABYLON.StandardMaterial("tabbyMat", scene);
    tabbyMat.diffuseTexture = createTabbyTexture();
    tabbyMat.specularColor = new BABYLON.Color3(0.18, 0.14, 0.1);
    tabbyMat.roughness = 0.85;

    const whiteFurMat = new BABYLON.StandardMaterial("whiteFurMat", scene);
    whiteFurMat.diffuseColor = new BABYLON.Color3(0.98, 0.95, 0.9);
    whiteFurMat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);

    const pinkSkinMat = new BABYLON.StandardMaterial("pinkSkinMat", scene);
    pinkSkinMat.diffuseColor = new BABYLON.Color3(0.95, 0.64, 0.66);
    pinkSkinMat.specularColor = new BABYLON.Color3(0.25, 0.2, 0.2);

    const eyeIrisMat = new BABYLON.StandardMaterial("eyeIrisMat", scene);
    eyeIrisMat.diffuseColor = new BABYLON.Color3(0.76, 0.62, 0.14);
    eyeIrisMat.emissiveColor = new BABYLON.Color3(0.15, 0.12, 0.02);
    eyeIrisMat.specularColor = new BABYLON.Color3(0.9, 0.9, 0.9);

    const pupilMat = new BABYLON.StandardMaterial("pupilMat", scene);
    pupilMat.diffuseColor = new BABYLON.Color3(0.04, 0.04, 0.05);
    pupilMat.specularColor = new BABYLON.Color3(0.95, 0.95, 0.95);

    const eyeHighlightMat = new BABYLON.StandardMaterial("eyeHighlightMat", scene);
    eyeHighlightMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    eyeHighlightMat.emissiveColor = new BABYLON.Color3(1, 1, 1);

    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.97, 0.96, 0.93);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.15, 0.15, 0.15);

    // --- 縁側と和室の建築 ---
    const woodMat = new BABYLON.StandardMaterial("woodMat", scene);
    woodMat.diffuseTexture = createWoodTexture();
    woodMat.specularColor = new BABYLON.Color3(0.24, 0.18, 0.12);

    const darkWoodMat = new BABYLON.StandardMaterial("darkWoodMat", scene);
    darkWoodMat.diffuseColor = new BABYLON.Color3(0.32, 0.2, 0.12);

    const engawaGroup = new BABYLON.TransformNode("engawaGroup", scene);

    // 縁側の板張り（1枚ずつ微妙に隙間と色味を変えて立体感を出す）
    for (let i = 0; i < 11; i++) {
        const plank = BABYLON.MeshBuilder.CreateBox("plank_" + i, { width: 6.4, height: 0.08, depth: 0.21 }, scene);
        plank.position = new BABYLON.Vector3(0, -0.04, -1.05 + i * 0.215);
        plank.material = woodMat;
        plank.receiveShadows = true;
        plank.parent = engawaGroup;
    }

    // 縁側の框（かまち）と束柱
    const kamachi = BABYLON.MeshBuilder.CreateBox("kamachi", { width: 6.4, height: 0.14, depth: 0.12 }, scene);
    kamachi.position = new BABYLON.Vector3(0, -0.06, 1.24);
    kamachi.material = darkWoodMat;
    kamachi.receiveShadows = true;
    kamachi.parent = engawaGroup;

    // 障子戸と敷居（背景の左側〜奥）
    const shikii = BABYLON.MeshBuilder.CreateBox("shikii", { width: 6.4, height: 0.05, depth: 0.14 }, scene);
    shikii.position = new BABYLON.Vector3(0, 0.02, -1.12);
    shikii.material = darkWoodMat;
    shikii.receiveShadows = true;

    const shojiPaperMat = new BABYLON.StandardMaterial("shojiPaperMat", scene);
    shojiPaperMat.diffuseColor = new BABYLON.Color3(0.96, 0.94, 0.88);
    shojiPaperMat.emissiveColor = new BABYLON.Color3(0.28, 0.26, 0.22);

    for (let s = 0; s < 2; s++) {
        const shojiRoot = new BABYLON.TransformNode("shoji_" + s, scene);
        shojiRoot.position = new BABYLON.Vector3(-1.7 + s * 1.45, 0, -1.12 - s * 0.04);

        const paper = BABYLON.MeshBuilder.CreateBox("paper_" + s, { width: 1.5, height: 2.3, depth: 0.015 }, scene);
        paper.position.y = 1.15;
        paper.material = shojiPaperMat;
        paper.parent = shojiRoot;

        // 外枠と組子（格子）
        const frameTop = BABYLON.MeshBuilder.CreateBox("ft", { width: 1.54, height: 0.06, depth: 0.04 }, scene);
        frameTop.position.y = 2.3;
        frameTop.material = darkWoodMat;
        frameTop.parent = shojiRoot;

        const frameBottom = BABYLON.MeshBuilder.CreateBox("fb", { width: 1.54, height: 0.22, depth: 0.04 }, scene);
        frameBottom.position.y = 0.11;
        frameBottom.material = darkWoodMat;
        frameBottom.parent = shojiRoot;

        for (let k = 0; k <= 3; k++) {
            const vBar = BABYLON.MeshBuilder.CreateBox("vb", { width: 0.022, height: 2.3, depth: 0.032 }, scene);
            vBar.position = new BABYLON.Vector3(-0.75 + k * 0.5, 1.15, 0);
            vBar.material = darkWoodMat;
            vBar.parent = shojiRoot;
        }
        for (let r = 1; r <= 5; r++) {
            const hBar = BABYLON.MeshBuilder.CreateBox("hb", { width: 1.5, height: 0.018, depth: 0.028 }, scene);
            hBar.position = new BABYLON.Vector3(0, 0.22 + r * 0.34, 0);
            hBar.material = darkWoodMat;
            hBar.parent = shojiRoot;
        }
    }

    // 縁側の柱
    const pillar = BABYLON.MeshBuilder.CreateBox("pillar", { width: 0.18, height: 2.8, depth: 0.18 }, scene);
    pillar.position = new BABYLON.Vector3(-1.35, 1.2, 1.15);
    pillar.material = darkWoodMat;
    pillar.receiveShadows = true;
    shadowGenerator.addShadowCaster(pillar);

    // --- 奥の緑の庭 ---
    const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.32, 0.44, 0.22);
    groundMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);

    const gardenGround = BABYLON.MeshBuilder.CreateGround("gardenGround", { width: 28, height: 28 }, scene);
    gardenGround.position = new BABYLON.Vector3(0, -0.45, 5.5);
    gardenGround.material = groundMat;
    gardenGround.receiveShadows = true;

    // 踏み石（沓脱石）
    const stoneMat = new BABYLON.StandardMaterial("stoneMat", scene);
    stoneMat.diffuseColor = new BABYLON.Color3(0.56, 0.55, 0.52);
    const stepStone = BABYLON.MeshBuilder.CreateCylinder("stepStone", { diameter: 0.95, height: 0.26, tessellation: 14 }, scene);
    stepStone.scaling = new BABYLON.Vector3(1.25, 1.0, 0.72);
    stepStone.position = new BABYLON.Vector3(0.55, -0.34, 1.62);
    stepStone.material = stoneMat;
    stepStone.receiveShadows = true;

    // 庭木・低木・竹・草むら
    const leafDarkMat = new BABYLON.StandardMaterial("leafDarkMat", scene);
    leafDarkMat.diffuseColor = new BABYLON.Color3(0.16, 0.36, 0.14);
    const leafBrightMat = new BABYLON.StandardMaterial("leafBrightMat", scene);
    leafBrightMat.diffuseColor = new BABYLON.Color3(0.28, 0.54, 0.2);
    const bambooMat = new BABYLON.StandardMaterial("bambooMat", scene);
    bambooMat.diffuseColor = new BABYLON.Color3(0.32, 0.52, 0.22);

    const bushCoords = [
        [-1.8, -0.15, 2.3, 1.1], [-0.9, -0.2, 2.7, 0.95], [1.9, -0.1, 2.2, 1.25],
        [2.8, 0.05, 3.1, 1.5], [-2.7, 0.1, 3.5, 1.6], [0.4, -0.15, 3.8, 1.2],
        [1.5, 0.2, 4.8, 1.9], [-1.4, 0.25, 5.1, 2.0], [3.5, 0.3, 5.5, 2.1]
    ];
    bushCoords.forEach((b, idx) => {
        const bush = BABYLON.MeshBuilder.CreateSphere("bush_" + idx, { diameter: b[3], segments: 12 }, scene);
        bush.scaling = new BABYLON.Vector3(1.25, 0.85, 1.1);
        bush.position = new BABYLON.Vector3(b[0], b[1], b[2]);
        bush.material = idx % 2 === 0 ? leafDarkMat : leafBrightMat;
    });

    // 青竹（奥の庭のアクセント）
    for (let t = 0; t < 7; t++) {
        const bx = 1.6 + t * 0.38 + (t % 2) * 0.12;
        const bz = 2.6 + (t % 3) * 0.55;
        const bamboo = BABYLON.MeshBuilder.CreateCylinder("bamboo_" + t, { diameter: 0.08, height: 3.8, tessellation: 10 }, scene);
        bamboo.position = new BABYLON.Vector3(bx, 1.4, bz);
        bamboo.rotation.z = (t - 3) * 0.025;
        bamboo.material = bambooMat;
    }

    // --- 青い座布団（ふっくらした立体と四隅の房） ---
    const zabutonMat = new BABYLON.StandardMaterial("zabutonMat", scene);
    zabutonMat.diffuseTexture = createZabutonTexture();
    zabutonMat.specularColor = new BABYLON.Color3(0.08, 0.1, 0.14);

    const zabutonGroup = new BABYLON.TransformNode("zabutonGroup", scene);
    zabutonGroup.position = new BABYLON.Vector3(-0.06, 0.0, 0.06);
    zabutonGroup.rotation.y = 0.14;

    // ふっくらクッション本体（SuperEllipsoid風プロファイル）
    const zabutonBody = BABYLON.MeshBuilder.CreateSphere("zabutonBody", { diameter: 1.24, segments: 24 }, scene);
    zabutonBody.scaling = new BABYLON.Vector3(1.04, 0.17, 1.04);
    zabutonBody.position.y = 0.095;
    zabutonBody.material = zabutonMat;
    zabutonBody.receiveShadows = true;
    shadowGenerator.addShadowCaster(zabutonBody);
    zabutonBody.parent = zabutonGroup;

    // 中央の綴じ糸（へこみ表現）
    const tuft = BABYLON.MeshBuilder.CreateSphere("tuft", { diameter: 0.07, segments: 8 }, scene);
    tuft.scaling.y = 0.4;
    tuft.position.y = 0.19;
    tuft.material = whiteFurMat;
    tuft.parent = zabutonGroup;

    // 四隅の房（タッセル）
    const cornerOffsets = [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]];
    cornerOffsets.forEach((c, idx) => {
        const tassel = BABYLON.MeshBuilder.CreateCylinder("tassel_" + idx, { diameterTop: 0.015, diameterBottom: 0.05, height: 0.11, tessellation: 10 }, scene);
        tassel.position = new BABYLON.Vector3(c[0], 0.055, c[1]);
        tassel.rotation.z = c[0] > 0 ? -0.45 : 0.45;
        tassel.rotation.x = c[1] > 0 ? 0.45 : -0.45;
        tassel.material = whiteFurMat;
        tassel.parent = zabutonGroup;
    });

    // --- 隣の湯のみ（緑茶入り） ---
    const yunomiGroup = new BABYLON.TransformNode("yunomiGroup", scene);
    yunomiGroup.position = new BABYLON.Vector3(0.76, 0.0, 0.34);

    const ceramicMat = new BABYLON.StandardMaterial("ceramicMat", scene);
    ceramicMat.diffuseColor = new BABYLON.Color3(0.92, 0.9, 0.84);
    ceramicMat.specularColor = new BABYLON.Color3(0.45, 0.45, 0.42);

    const teaMat = new BABYLON.StandardMaterial("teaMat", scene);
    teaMat.diffuseColor = new BABYLON.Color3(0.28, 0.46, 0.16);
    teaMat.specularColor = new BABYLON.Color3(0.8, 0.85, 0.75);

    const coaster = BABYLON.MeshBuilder.CreateCylinder("coaster", { diameter: 0.24, height: 0.016, tessellation: 24 }, scene);
    coaster.position.y = 0.008;
    coaster.material = darkWoodMat;
    coaster.receiveShadows = true;
    shadowGenerator.addShadowCaster(coaster);
    coaster.parent = yunomiGroup;

    // 湯のみ本体（Latheで厚みのある器を作る）
    const cupProfile = [
        new BABYLON.Vector3(0.0, 0.016, 0),
        new BABYLON.Vector3(0.048, 0.016, 0),
        new BABYLON.Vector3(0.048, 0.032, 0),
        new BABYLON.Vector3(0.068, 0.065, 0),
        new BABYLON.Vector3(0.074, 0.155, 0),
        new BABYLON.Vector3(0.066, 0.155, 0),
        new BABYLON.Vector3(0.06, 0.042, 0),
        new BABYLON.Vector3(0.0, 0.042, 0)
    ];
    const cup = BABYLON.MeshBuilder.CreateLathe("yunomiCup", { shape: cupProfile, tessellation: 28, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    cup.material = ceramicMat;
    cup.receiveShadows = true;
    shadowGenerator.addShadowCaster(cup);
    cup.parent = yunomiGroup;

    const teaSurface = BABYLON.MeshBuilder.CreateDisc("teaSurface", { radius: 0.064, tessellation: 24 }, scene);
    teaSurface.rotation.x = Math.PI / 2;
    teaSurface.position.y = 0.132;
    teaSurface.material = teaMat;
    teaSurface.parent = yunomiGroup;

    // --- 香箱座りをする茶トラ猫（プロシージャル立体造形） ---
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.position = new BABYLON.Vector3(-0.06, 0.185, 0.06);
    catRoot.rotation.y = -0.32; // カメラに向かって少し斜め前を向く自然な角度

    // 接地影（座布団への柔らかい接触影）
    const contactShadowMat = new BABYLON.StandardMaterial("contactShadowMat", scene);
    contactShadowMat.diffuseColor = new BABYLON.Color3(0.05, 0.08, 0.14);
    contactShadowMat.alpha = 0.42;
    const contactShadow = BABYLON.MeshBuilder.CreateDisc("catContactShadow", { radius: 0.44, tessellation: 24 }, scene);
    contactShadow.rotation.x = Math.PI / 2;
    contactShadow.scaling = new BABYLON.Vector3(0.95, 1.25, 1.0);
    contactShadow.position = new BABYLON.Vector3(0, 0.006, -0.04);
    contactShadow.material = contactShadowMat;
    contactShadow.parent = catRoot;

    // 胴体グループ（呼吸アニメーション用）
    const bodyGroup = new BABYLON.TransformNode("bodyGroup", scene);
    bodyGroup.parent = catRoot;

    // 香箱座りの丸みのある胴体（肩・背中・お尻・お腹のボリューム結合）
    const torsoMain = BABYLON.MeshBuilder.CreateSphere("torsoMain", { diameter: 0.56, segments: 24 }, scene);
    torsoMain.scaling = new BABYLON.Vector3(0.88, 0.78, 1.38);
    torsoMain.position = new BABYLON.Vector3(0, 0.21, -0.04);
    torsoMain.material = tabbyMat;
    torsoMain.receiveShadows = true;
    shadowGenerator.addShadowCaster(torsoMain);
    torsoMain.parent = bodyGroup;

    const haunch = BABYLON.MeshBuilder.CreateSphere("haunch", { diameter: 0.54, segments: 20 }, scene);
    haunch.scaling = new BABYLON.Vector3(0.94, 0.82, 0.96);
    haunch.position = new BABYLON.Vector3(0, 0.21, -0.24);
    haunch.material = tabbyMat;
    shadowGenerator.addShadowCaster(haunch);
    haunch.parent = bodyGroup;

    // 胸元の白いふわふわ毛（エプロン）
    const chestFluff = BABYLON.MeshBuilder.CreateSphere("chestFluff", { diameter: 0.34, segments: 18 }, scene);
    chestFluff.scaling = new BABYLON.Vector3(0.86, 0.95, 0.78);
    chestFluff.position = new BABYLON.Vector3(0, 0.23, 0.25);
    chestFluff.material = whiteFurMat;
    shadowGenerator.addShadowCaster(chestFluff);
    chestFluff.parent = bodyGroup;

    // 毛並みの立体感を作る微細なタフト（背中・首周り）
    for (let f = 0; f < 26; f++) {
        const angle = (f / 26) * Math.PI * 2;
        const zOff = -0.35 + (f % 7) * 0.1;
        const tuftCone = BABYLON.MeshBuilder.CreateCylinder("furTuft_" + f, {
            diameterTop: 0,
            diameterBottom: 0.055,
            height: 0.085,
            tessellation: 6
        }, scene);
        tuftCone.position = new BABYLON.Vector3(Math.sin(angle) * 0.2, 0.36 + Math.cos(angle) * 0.04, zOff);
        tuftCone.rotation.x = -0.9;
        tuftCone.rotation.z = -Math.sin(angle) * 0.4;
        tuftCone.material = tabbyMat;
        tuftCone.parent = bodyGroup;
    }

    // 香箱座りで内側に折り畳まれた前足（左右）
    [-1, 1].forEach((side, idx) => {
        const shoulder = BABYLON.MeshBuilder.CreateSphere("shoulder_" + idx, { diameter: 0.25, segments: 14 }, scene);
        shoulder.scaling = new BABYLON.Vector3(0.75, 0.95, 1.05);
        shoulder.position = new BABYLON.Vector3(side * 0.17, 0.19, 0.18);
        shoulder.material = tabbyMat;
        shadowGenerator.addShadowCaster(shoulder);
        shoulder.parent = bodyGroup;

        // 折り畳まれた前腕と白い靴下（手先）
        const foldedArm = BABYLON.MeshBuilder.CreateSphere("foldedArm_" + idx, { diameter: 0.16, segments: 14 }, scene);
        foldedArm.scaling = new BABYLON.Vector3(1.15, 0.62, 1.35);
        foldedArm.position = new BABYLON.Vector3(side * 0.11, 0.055, 0.28);
        foldedArm.rotation.y = -side * 0.42;
        foldedArm.material = tabbyMat;
        shadowGenerator.addShadowCaster(foldedArm);
        foldedArm.parent = bodyGroup;

        const whitePaw = BABYLON.MeshBuilder.CreateSphere("whitePaw_" + idx, { diameter: 0.125, segments: 12 }, scene);
        whitePaw.scaling = new BABYLON.Vector3(1.1, 0.65, 1.15);
        whitePaw.position = new BABYLON.Vector3(side * 0.045, 0.048, 0.31);
        whitePaw.material = whiteFurMat;
        whitePaw.parent = bodyGroup;

        // 後ろ足の太もも（香箱座りで体の横に丸く収まる）
        const backThigh = BABYLON.MeshBuilder.CreateSphere("backThigh_" + idx, { diameter: 0.3, segments: 16 }, scene);
        backThigh.scaling = new BABYLON.Vector3(0.68, 0.85, 1.25);
        backThigh.position = new BABYLON.Vector3(side * 0.21, 0.14, -0.18);
        backThigh.material = tabbyMat;
        shadowGenerator.addShadowCaster(backThigh);
        backThigh.parent = bodyGroup;
    });

    // --- 頭部グループ（首振り・まばたき・耳の動き用） ---
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position = new BABYLON.Vector3(0, 0.36, 0.28);
    headPivot.parent = bodyGroup;

    // 頭蓋骨（丸みと頬のふっくら感）
    const cranium = BABYLON.MeshBuilder.CreateSphere("cranium", { diameter: 0.37, segments: 24 }, scene);
    cranium.scaling = new BABYLON.Vector3(1.06, 0.94, 0.98);
    cranium.position = new BABYLON.Vector3(0, 0.11, 0.05);
    cranium.material = tabbyMat;
    shadowGenerator.addShadowCaster(cranium);
    cranium.parent = headPivot;

    // ふっくらした頬（左右）
    [-1, 1].forEach((side, idx) => {
        const cheek = BABYLON.MeshBuilder.CreateSphere("cheek_" + idx, { diameter: 0.2, segments: 16 }, scene);
        cheek.scaling = new BABYLON.Vector3(1.05, 0.88, 0.95);
        cheek.position = new BABYLON.Vector3(side * 0.095, 0.065, 0.11);
        cheek.material = tabbyMat;
        cheek.parent = headPivot;
    });

    // マズル（口元の白いωパーツ）とアゴ
    [-1, 1].forEach((side, idx) => {
        const muzzlePad = BABYLON.MeshBuilder.CreateSphere("muzzlePad_" + idx, { diameter: 0.115, segments: 16 }, scene);
        muzzlePad.scaling = new BABYLON.Vector3(1.05, 0.86, 1.05);
        muzzlePad.position = new BABYLON.Vector3(side * 0.042, 0.052, 0.195);
        muzzlePad.material = whiteFurMat;
        muzzlePad.parent = headPivot;
    });

    const chin = BABYLON.MeshBuilder.CreateSphere("chin", { diameter: 0.095, segments: 12 }, scene);
    chin.scaling = new BABYLON.Vector3(0.95, 0.65, 0.95);
    chin.position = new BABYLON.Vector3(0, 0.022, 0.175);
    chin.material = whiteFurMat;
    chin.parent = headPivot;

    // ピンクの小さな鼻（CreateCylinder diameterTop: 0 で三角形の鼻造形）
    const nose = BABYLON.MeshBuilder.CreateCylinder("catNose", {
        diameterTop: 0,
        diameterBottom: 0.044,
        height: 0.032,
        tessellation: 3
    }, scene);
    nose.position = new BABYLON.Vector3(0, 0.082, 0.232);
    nose.rotation.x = Math.PI * 0.62;
    nose.rotation.y = Math.PI;
    nose.material = pinkSkinMat;
    nose.parent = headPivot;

    // 左右の目（虹彩・縦長の猫目瞳孔・キャッチライト・まぶた）
    const eyelids = [];
    [-1, 1].forEach((side, idx) => {
        const eyeGroup = new BABYLON.TransformNode("eyeGroup_" + idx, scene);
        eyeGroup.position = new BABYLON.Vector3(side * 0.082, 0.128, 0.185);
        eyeGroup.rotation.y = side * 0.22;
        eyeGroup.rotation.x = -0.08;
        eyeGroup.parent = headPivot;

        const eyeball = BABYLON.MeshBuilder.CreateSphere("eyeball_" + idx, { diameter: 0.072, segments: 18 }, scene);
        eyeball.scaling = new BABYLON.Vector3(1.05, 0.96, 0.85);
        eyeball.material = eyeIrisMat;
        eyeball.parent = eyeGroup;

        // 猫特有のアーモンド形・やや細めの瞳孔
        const pupil = BABYLON.MeshBuilder.CreateSphere("pupil_" + idx, { diameter: 0.044, segments: 14 }, scene);
        pupil.scaling = new BABYLON.Vector3(0.46, 0.95, 0.45);
        pupil.position = new BABYLON.Vector3(0, 0, 0.022);
        pupil.material = pupilMat;
        pupil.parent = eyeGroup;

        // 太陽を映す白いハイライト
        const highlight = BABYLON.MeshBuilder.CreateSphere("highlight_" + idx, { diameter: 0.015, segments: 8 }, scene);
        highlight.position = new BABYLON.Vector3(side * 0.011, 0.013, 0.032);
        highlight.material = eyeHighlightMat;
        highlight.parent = eyeGroup;

        // まばたき用の上まぶた
        const eyelid = BABYLON.MeshBuilder.CreateSphere("eyelid_" + idx, { diameter: 0.077, segments: 16 }, scene);
        eyelid.scaling = new BABYLON.Vector3(1.08, 0.25, 0.92);
        eyelid.position = new BABYLON.Vector3(0, 0.026, 0.005);
        eyelid.material = tabbyMat;
        eyelid.parent = eyeGroup;
        eyelids.push(eyelid);
    });

    // 左右のピンと立った耳（円錐 CreateCylinder diameterTop: 0 + 内耳）
    const earPivots = [];
    [-1, 1].forEach((side, idx) => {
        const earPivot = new BABYLON.TransformNode("earPivot_" + idx, scene);
        earPivot.position = new BABYLON.Vector3(side * 0.115, 0.235, 0.03);
        earPivot.rotation.z = -side * 0.26;
        earPivot.rotation.x = 0.14;
        earPivot.rotation.y = side * 0.18;
        earPivot.parent = headPivot;

        const outerEar = BABYLON.MeshBuilder.CreateCylinder("outerEar_" + idx, {
            diameterTop: 0,
            diameterBottom: 0.145,
            height: 0.175,
            tessellation: 16
        }, scene);
        outerEar.scaling = new BABYLON.Vector3(1.05, 1.0, 0.62);
        outerEar.position.y = 0.075;
        outerEar.material = tabbyMat;
        shadowGenerator.addShadowCaster(outerEar);
        outerEar.parent = earPivot;

        const innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar_" + idx, {
            diameterTop: 0,
            diameterBottom: 0.095,
            height: 0.13,
            tessellation: 14
        }, scene);
        innerEar.scaling = new BABYLON.Vector3(1.0, 1.0, 0.55);
        innerEar.position = new BABYLON.Vector3(0, 0.062, 0.016);
        innerEar.material = pinkSkinMat;
        innerEar.parent = earPivot;

        earPivots.push(earPivot);
    });

    // ひげ（左右3本ずつ + 眉ひげ、CreateTubeで自然なカーブを描く）
    [-1, 1].forEach((side, sIdx) => {
        for (let w = 0; w < 3; w++) {
            const yOff = 0.064 - w * 0.014;
            const zOff = 0.205 - w * 0.008;
            const path = [
                new BABYLON.Vector3(side * 0.055, yOff, zOff),
                new BABYLON.Vector3(side * 0.16, yOff - 0.006 * w, zOff + 0.012),
                new BABYLON.Vector3(side * 0.275, yOff - 0.022 - w * 0.012, zOff - 0.018)
            ];
            const whisker = BABYLON.MeshBuilder.CreateTube("whisker_" + sIdx + "_" + w, {
                path: path,
                radius: 0.0022,
                tessellation: 6
            }, scene);
            whisker.material = whiskerMat;
            whisker.parent = headPivot;
        }

        // 目の上の長い触毛（眉ひげ）
        const browPath = [
            new BABYLON.Vector3(side * 0.068, 0.175, 0.165),
            new BABYLON.Vector3(side * 0.11, 0.225, 0.155),
            new BABYLON.Vector3(side * 0.155, 0.265, 0.125)
        ];
        const browWhisker = BABYLON.MeshBuilder.CreateTube("browWhisker_" + sIdx, {
            path: browPath,
            radius: 0.0018,
            tessellation: 6
        }, scene);
        browWhisker.material = whiskerMat;
        browWhisker.parent = headPivot;
    });

    // --- しっぽ（体の横にくるんと巻き付く多関節ボーン構造） ---
    const tailSegments = [];
    const tailCount = 10;
    let parentTailNode = bodyGroup;
    for (let t = 0; t < tailCount; t++) {
        const segPivot = new BABYLON.TransformNode("tailPivot_" + t, scene);
        if (t === 0) {
            segPivot.position = new BABYLON.Vector3(0.04, 0.1, -0.39);
            segPivot.rotation.y = 0.65;
            segPivot.rotation.x = -0.15;
        } else {
            segPivot.position = new BABYLON.Vector3(0, 0, -0.072);
            segPivot.rotation.y = 0.26;
            segPivot.rotation.x = 0.025;
        }
        segPivot.parent = parentTailNode;

        const radius = 0.046 * (1 - (t / tailCount) * 0.42);
        const segMesh = BABYLON.MeshBuilder.CreateSphere("tailSeg_" + t, { diameter: radius * 2, segments: 12 }, scene);
        segMesh.scaling = new BABYLON.Vector3(1.0, 0.95, 1.45);
        segMesh.position = new BABYLON.Vector3(0, 0, -0.036);
        segMesh.material = t >= tailCount - 2 ? whiteFurMat : tabbyMat;
        shadowGenerator.addShadowCaster(segMesh);
        segMesh.parent = segPivot;

        tailSegments.push(segPivot);
        parentTailNode = segPivot;
    }

    // --- 湯のみから立ち上るかすかな湯気パーティクル ---
    const steamSystem = new BABYLON.ParticleSystem("steam", 24, scene);
    const steamTex = new BABYLON.DynamicTexture("steamTex", { width: 64, height: 64 }, scene, true);
    const sCtx = steamTex.getContext();
    const sGrad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sGrad.addColorStop(0, "rgba(255, 255, 255, 0.35)");
    sGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 64);
    steamTex.update();

    steamSystem.particleTexture = steamTex;
    steamSystem.emitter = new BABYLON.Vector3(0.76, 0.145, 0.34);
    steamSystem.minEmitBox = new BABYLON.Vector3(-0.025, 0, -0.025);
    steamSystem.maxEmitBox = new BABYLON.Vector3(0.025, 0, 0.025);
    steamSystem.color1 = new BABYLON.Color4(1, 1, 1, 0.25);
    steamSystem.color2 = new BABYLON.Color4(1, 1, 1, 0.0);
    steamSystem.minSize = 0.03;
    steamSystem.maxSize = 0.08;
    steamSystem.minLifeTime = 1.6;
    steamSystem.maxLifeTime = 2.6;
    steamSystem.emitRate = 6;
    steamSystem.direction1 = new BABYLON.Vector3(-0.015, 0.09, -0.015);
    steamSystem.direction2 = new BABYLON.Vector3(0.015, 0.14, 0.015);
    steamSystem.start();

    // --- 香箱座りに合うゆったりした自然なアニメーション ---
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = engine.getDeltaTime() * 0.001;
        time += dt;

        // 1. 穏やかな腹式呼吸（胴体のわずかな膨張と上下動）
        const breath = Math.sin(time * 2.1);
        bodyGroup.scaling.y = 1.0 + breath * 0.018;
        bodyGroup.scaling.x = 1.0 + breath * 0.012;
        bodyGroup.position.y = breath * 0.003;

        // 2. 日なたでまどろみながら周囲を眺める首の動き
        headPivot.rotation.y = Math.sin(time * 0.55) * 0.14 + Math.sin(time * 0.23) * 0.06;
        headPivot.rotation.x = 0.04 + Math.sin(time * 0.85) * 0.045;
        headPivot.rotation.z = Math.sin(time * 0.42) * 0.05;

        // 3. 心地よさそうなゆっくりとしたまばたき（細め目〜閉じ）
        const blinkCycle = time % 5.2;
        let eyeClosure = 0.28; // 日なたで少し目を細めたリラックス表情
        if (blinkCycle > 4.65 && blinkCycle < 5.05) {
            const p = (blinkCycle - 4.65) / 0.4;
            eyeClosure = 0.28 + Math.sin(p * Math.PI) * 0.72;
        }
        eyelids.forEach((lid) => {
            lid.scaling.y = 0.22 + eyeClosure * 0.82;
            lid.position.y = 0.028 - eyeClosure * 0.026;
        });

        // 4. 物音に反応して時々ピクッと動く耳
        const earTwitch = Math.max(0, Math.sin(time * 1.7) * Math.sin(time * 6.3));
        earPivots[0].rotation.z = 0.26 + earTwitch * 0.14;
        earPivots[1].rotation.z = -0.26 - Math.max(0, Math.cos(time * 1.3) * Math.sin(time * 5.7)) * 0.12;

        // 5. しっぽの先がゆったりと機嫌よく揺れる動き
        tailSegments.forEach((seg, idx) => {
            if (idx > 2) {
                const wave = Math.sin(time * 1.4 - idx * 0.35) * (0.018 + idx * 0.006);
                seg.rotation.y = 0.26 + wave;
                seg.rotation.x = 0.025 + Math.cos(time * 1.1 - idx * 0.3) * 0.012;
            }
        });
    });

    return scene;
}
