const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.92, 0.87, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.015;
    scene.fogColor = new BABYLON.Color3(0.95, 0.92, 0.87);

    // 1. カメラ設定（正方形画面で猫が大きく立体的に見える構図）
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2.25, Math.PI / 2.65, 6.2, new BABYLON.Vector3(-0.1, 1.45, 0.15), scene);
    camera.attachControl(canvas, true);
    camera.wheelPrecision = 40;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 12.0;
    camera.upperBetaLimit = Math.PI / 2.02;
    camera.fov = 0.62;

    // 2. ライティングと接地影（ソフトシャドウ＋環境光）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.72;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.98, 0.94);
    hemiLight.groundColor = new BABYLON.Color3(0.48, 0.43, 0.39);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.55, -0.85, 0.65), scene);
    dirLight.position = new BABYLON.Vector3(5, 8, -5);
    dirLight.intensity = 0.95;
    dirLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.89);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.6, -0.4, -0.7), scene);
    rimLight.intensity = 0.38;
    rimLight.diffuse = new BABYLON.Color3(0.88, 0.93, 1.0);

    const shadowGenerator = new BABYLON.ShadowGenerator(2048, dirLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 28;
    shadowGenerator.darkness = 0.38;

    // 3. プロシージャルテクスチャ生成（画像未使用・Canvasで質感作成）
    // 段ボールのクラフト紙質感
    const createCardboardTex = () => {
        const dt = new BABYLON.DynamicTexture("cardboardTex", 512, scene, true);
        const ctx = dt.getContext();
        ctx.fillStyle = "#c79e6b";
        ctx.fillRect(0, 0, 512, 512);
        // 繊維と波形の微細模様
        for (let y = 0; y < 512; y += 4) {
            ctx.fillStyle = (y % 8 === 0) ? "rgba(155, 115, 65, 0.14)" : "rgba(225, 190, 140, 0.12)";
            ctx.fillRect(0, y, 512, 2);
        }
        for (let i = 0; i < 4500; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.fillStyle = Math.random() > 0.5 ? "rgba(110, 75, 40, 0.12)" : "rgba(240, 215, 175, 0.12)";
            ctx.fillRect(x, y, Math.random() * 3 + 1, 1);
        }
        dt.update();
        return dt;
    };

    // 猫の毛並みバンプマップ
    const createFurBumpTex = () => {
        const dt = new BABYLON.DynamicTexture("furBump", 512, scene, true);
        const ctx = dt.getContext();
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 14000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const len = 4 + Math.random() * 7;
            const shade = Math.floor(105 + Math.random() * 50);
            ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (Math.random() - 0.5) * 1.5, y + len);
            ctx.stroke();
        }
        dt.update();
        return dt;
    };

    // 白黒ハチワレ模様テクスチャ（UVマッピング用）
    const createHachiwareTex = () => {
        const dt = new BABYLON.DynamicTexture("hachiwareTex", 1024, scene, true);
        const ctx = dt.getContext();
        // ベースは温かみのあるオフホワイト
        ctx.fillStyle = "#f7f5f0";
        ctx.fillRect(0, 0, 1024, 1024);

        // 球体UVにおいて前面(+Z)が中央に来るようにハチワレ模様を描画
        ctx.fillStyle = "#1d1e22";
        ctx.beginPath();
        // 後頭部〜頭頂部全体
        ctx.moveTo(0, 0);
        ctx.lineTo(1024, 0);
        ctx.lineTo(1024, 620);
        // 右側頬から鼻筋への斜めライン（ハの字）
        ctx.bezierCurveTo(860, 620, 670, 520, 550, 390);
        // 眉間の頂点（白が食い込む）
        ctx.quadraticCurveTo(512, 355, 474, 390);
        // 左側鼻筋から頬への斜めライン（ハの字）
        ctx.bezierCurveTo(354, 520, 164, 620, 0, 620);
        ctx.closePath();
        ctx.fill();

        // 毛並みの細かなグラデーション（白と黒の境界を自然になじませる）
        for (let i = 0; i < 6000; i++) {
            const x = Math.random() * 1024;
            const y = 320 + Math.random() * 340;
            ctx.strokeStyle = Math.random() > 0.5 ? "rgba(29,30,34,0.35)" : "rgba(247,245,240,0.35)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (Math.random() - 0.5) * 4, y + 6);
            ctx.stroke();
        }
        dt.update();
        return dt;
    };

    const furBump = createFurBumpTex();

    // 4. マテリアル定義
    // 床（温かみのある木目調フローリング）
    const floorMat = new BABYLON.StandardMaterial("floorMat", scene);
    const floorTex = new BABYLON.DynamicTexture("floorTex", 512, scene, true);
    const fCtx = floorTex.getContext();
    fCtx.fillStyle = "#e6d8c3";
    fCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
        fCtx.fillStyle = i % 2 === 0 ? "rgba(195,170,138,0.22)" : "rgba(215,192,162,0.18)";
        fCtx.fillRect(0, i * 64, 512, 62);
        fCtx.fillStyle = "rgba(140,115,85,0.25)";
        fCtx.fillRect(0, i * 64 + 62, 512, 2);
    }
    floorTex.update();
    floorMat.diffuseTexture = floorTex;
    floorMat.specularColor = new BABYLON.Color3(0.08, 0.08, 0.08);

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 30, height: 30 }, scene);
    ground.material = floorMat;
    ground.receiveShadows = true;

    // 接地アンビエントオクルージョン（柔らかな接地影を強調）
    const createContactShadow = (name, w, d, alpha) => {
        const dt = new BABYLON.DynamicTexture(name + "Tex", 256, scene, true);
        const ctx = dt.getContext();
        const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
        grad.addColorStop(0, `rgba(45, 32, 20, ${alpha})`);
        grad.addColorStop(0.65, `rgba(45, 32, 20, ${alpha * 0.45})`);
        grad.addColorStop(1, "rgba(45, 32, 20, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        dt.update();
        const mat = new BABYLON.StandardMaterial(name + "Mat", scene);
        mat.diffuseTexture = dt;
        mat.opacityTexture = dt;
        mat.specularColor = BABYLON.Color3.Black();
        const plane = BABYLON.MeshBuilder.CreateGround(name, { width: w, height: d }, scene);
        plane.material = mat;
        plane.position.y = 0.003;
        return plane;
    };

    // 段ボール箱マテリアル
    const boxMat = new BABYLON.StandardMaterial("boxMat", scene);
    boxMat.diffuseTexture = createCardboardTex();
    boxMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);

    const boxInnerMat = new BABYLON.StandardMaterial("boxInnerMat", scene);
    boxInnerMat.diffuseTexture = boxMat.diffuseTexture;
    boxInnerMat.diffuseColor = new BABYLON.Color3(0.72, 0.65, 0.58);
    boxInnerMat.specularColor = BABYLON.Color3.Black();

    const tapeMat = new BABYLON.StandardMaterial("tapeMat", scene);
    tapeMat.diffuseColor = new BABYLON.Color3(0.84, 0.72, 0.50);
    tapeMat.alpha = 0.92;

    // 猫マテリアル
    const hachiwareMat = new BABYLON.StandardMaterial("hachiwareMat", scene);
    hachiwareMat.diffuseTexture = createHachiwareTex();
    hachiwareMat.bumpTexture = furBump;
    hachiwareMat.bumpTexture.level = 0.28;
    hachiwareMat.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);

    const whiteFurMat = new BABYLON.StandardMaterial("whiteFurMat", scene);
    whiteFurMat.diffuseColor = new BABYLON.Color3(0.97, 0.96, 0.94);
    whiteFurMat.bumpTexture = furBump;
    whiteFurMat.bumpTexture.level = 0.25;
    whiteFurMat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    const blackFurMat = new BABYLON.StandardMaterial("blackFurMat", scene);
    blackFurMat.diffuseColor = new BABYLON.Color3(0.12, 0.12, 0.14);
    blackFurMat.bumpTexture = furBump;
    blackFurMat.bumpTexture.level = 0.28;
    blackFurMat.specularColor = new BABYLON.Color3(0.18, 0.18, 0.2);

    const pinkMat = new BABYLON.StandardMaterial("pinkMat", scene);
    pinkMat.diffuseColor = new BABYLON.Color3(0.94, 0.62, 0.66);
    pinkMat.specularColor = new BABYLON.Color3(0.25, 0.2, 0.2);

    // 5. 段ボール箱の構築（厚みのある壁＋4枚の折り返しフラップ）
    const boxRoot = new BABYLON.TransformNode("boxRoot", scene);
    boxRoot.position = new BABYLON.Vector3(-0.35, 0, 0.25);
    boxRoot.rotation.y = 0.24;

    createContactShadow("boxContactShadow", 3.5, 3.0, 0.48).parent = boxRoot;

    const bw = 2.55, bh = 1.48, bd = 2.15, thick = 0.055;

    // 底板
    const bottom = BABYLON.MeshBuilder.CreateBox("boxBottom", { width: bw, height: thick, depth: bd }, scene);
    bottom.position.y = thick / 2;
    bottom.material = boxInnerMat;
    bottom.parent = boxRoot;
    bottom.receiveShadows = true;

    // 4面の壁（前面は猫の腕が乗るように少し低め・内側に少し膨らむ自然な造形）
    const makeWall = (name, w, h, d, x, y, z, rx = 0) => {
        const wall = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
        wall.position.set(x, y, z);
        wall.rotation.x = rx;
        wall.material = boxMat;
        wall.parent = boxRoot;
        wall.castShadow = true;
        wall.receiveShadows = true;
        shadowGenerator.addShadowCaster(wall);
        return wall;
    };

    const frontH = 1.38;
    makeWall("frontWall", bw, frontH, thick, 0, frontH / 2, -bd / 2 + thick / 2, -0.02);
    makeWall("backWall", bw, bh, thick, 0, bh / 2, bd / 2 - thick / 2, 0.015);
    makeWall("leftWall", thick, bh, bd - thick * 2, -bw / 2 + thick / 2, bh / 2, 0);
    makeWall("rightWall", thick, bh, bd - thick * 2, bw / 2 - thick / 2, bh / 2, 0);

    // 段ボールの蓋（フラップ）
    const makeFlap = (name, w, d, px, py, pz, axis, angle) => {
        const pivot = new BABYLON.TransformNode(name + "Pivot", scene);
        pivot.position.set(px, py, pz);
        pivot.parent = boxRoot;
        const flap = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: 0.035, depth: d }, scene);
        if (axis === "x") {
            flap.position.z = d / 2 * Math.sign(angle);
            pivot.rotation.x = angle;
        } else {
            flap.position.x = w / 2 * Math.sign(angle);
            pivot.rotation.z = -angle;
        }
        flap.material = boxMat;
        flap.parent = pivot;
        flap.castShadow = true;
        flap.receiveShadows = true;
        shadowGenerator.addShadowCaster(flap);
        return pivot;
    };

    // 前フラップは下に折れ曲がり、左右・後ろフラップは自然に開いている
    makeFlap("frontFlap", bw - 0.04, 0.62, 0, frontH, -bd / 2, "x", -2.35);
    makeFlap("backFlap", bw - 0.04, 0.65, 0, bh, bd / 2, "x", 0.55);
    makeFlap("leftFlap", 0.65, bd - 0.04, -bw / 2, bh, 0, "z", -0.68);
    makeFlap("rightFlap", 0.65, bd - 0.04, bw / 2, bh, 0, "z", 0.72);

    // 前面のクラフトテープ跡
    const tape = BABYLON.MeshBuilder.CreateBox("tape", { width: 0.22, height: 0.55, depth: 0.062 }, scene);
    tape.position.set(0, frontH - 0.27, -bd / 2 + thick / 2);
    tape.material = tapeMat;
    tape.parent = boxRoot;

    // 6. 白黒ハチワレ猫の構築（箱の縁に前足を乗せて顔を出すポーズ）
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.parent = boxRoot;
    catRoot.position = new BABYLON.Vector3(0.02, 0.72, -0.52);

    // 体（箱の縁に寄りかかる丸みのある胴体・胸の白い毛並み）
    const body = BABYLON.MeshBuilder.CreateSphere("catBody", { diameterX: 1.18, diameterY: 1.32, diameterZ: 1.12, segments: 32 }, scene);
    body.position.set(0, 0.12, 0.15);
    body.rotation.x = 0.28;
    body.material = blackFurMat;
    body.parent = catRoot;
    body.receiveShadows = true;
    shadowGenerator.addShadowCaster(body);

    // 胸のふっくらした白い被毛
    const chest = BABYLON.MeshBuilder.CreateSphere("catChest", { diameterX: 0.88, diameterY: 0.96, diameterZ: 0.72, segments: 24 }, scene);
    chest.position.set(0, 0.28, -0.24);
    chest.rotation.x = -0.18;
    chest.material = whiteFurMat;
    chest.parent = catRoot;
    chest.receiveShadows = true;

    // 首のふさふさした襟巻き毛（タフト）
    for (let i = 0; i < 7; i++) {
        const angle = (i - 3) * 0.26;
        const tuft = BABYLON.MeshBuilder.CreateCylinder("neckTuft" + i, {
            diameterTop: 0,
            diameterBottom: 0.24,
            height: 0.34,
            tessellation: 12
        }, scene);
        tuft.position.set(Math.sin(angle) * 0.38, 0.56, -0.35 - Math.cos(angle) * 0.16);
        tuft.rotation.x = Math.PI - 0.35;
        tuft.rotation.z = -angle * 0.6;
        tuft.material = whiteFurMat;
        tuft.parent = catRoot;
    }

    // 頭部の基準ノード（アニメーションで首をかしげる）
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position = new BABYLON.Vector3(0, 0.88, -0.32);
    headPivot.parent = catRoot;

    // 頭蓋（丸みのある猫らしいフォルム）
    const head = BABYLON.MeshBuilder.CreateSphere("catHead", { diameterX: 1.08, diameterY: 0.94, diameterZ: 0.98, segments: 36 }, scene);
    head.position.set(0, 0.22, -0.05);
    // テクスチャのハチワレ模様が正面(-Z)に来るようにY軸回転
    head.rotation.y = Math.PI / 2;
    head.material = hachiwareMat;
    head.parent = headPivot;
    head.castShadow = true;
    head.receiveShadows = true;
    shadowGenerator.addShadowCaster(head);

    // ふっくらした頬の毛（チークタフト：左右2段ずつ）
    [-1, 1].forEach((side) => {
        const cheek = BABYLON.MeshBuilder.CreateSphere("cheek" + side, { diameterX: 0.48, diameterY: 0.40, diameterZ: 0.42, segments: 20 }, scene);
        cheek.position.set(side * 0.34, 0.08, -0.22);
        cheek.material = whiteFurMat;
        cheek.parent = headPivot;

        const cheekFur = BABYLON.MeshBuilder.CreateCylinder("cheekFur" + side, {
            diameterTop: 0,
            diameterBottom: 0.16,
            height: 0.26,
            tessellation: 10
        }, scene);
        cheekFur.position.set(side * 0.50, 0.08, -0.14);
        cheekFur.rotation.z = -side * 1.35;
        cheekFur.rotation.y = side * 0.2;
        cheekFur.material = whiteFurMat;
        cheekFur.parent = headPivot;
    });

    // マズル（ω型のぷっくりした口元）
    [-1, 1].forEach((side) => {
        const muzzle = BABYLON.MeshBuilder.CreateSphere("muzzle" + side, { diameterX: 0.25, diameterY: 0.21, diameterZ: 0.24, segments: 20 }, scene);
        muzzle.position.set(side * 0.105, 0.06, -0.49);
        muzzle.material = whiteFurMat;
        muzzle.parent = headPivot;
    });

    // 下顎
    const chin = BABYLON.MeshBuilder.CreateSphere("chin", { diameterX: 0.24, diameterY: 0.15, diameterZ: 0.22, segments: 16 }, scene);
    chin.position.set(0, -0.02, -0.45);
    chin.material = whiteFurMat;
    chin.parent = headPivot;

    // ピンクの鼻（逆三角形に近い丸みのある立体）
    const nose = BABYLON.MeshBuilder.CreateSphere("nose", { diameterX: 0.115, diameterY: 0.085, diameterZ: 0.08, segments: 16 }, scene);
    nose.position.set(0, 0.125, -0.575);
    nose.material = pinkMat;
    nose.parent = headPivot;

    // 口のライン（チューブで可愛らしいω口を形成）
    const mouthPointsL = [
        new BABYLON.Vector3(0, 0.09, -0.57),
        new BABYLON.Vector3(0, 0.055, -0.575),
        new BABYLON.Vector3(-0.045, 0.035, -0.56),
        new BABYLON.Vector3(-0.09, 0.05, -0.53)
    ];
    const mouthPointsR = [
        new BABYLON.Vector3(0, 0.055, -0.575),
        new BABYLON.Vector3(0.045, 0.035, -0.56),
        new BABYLON.Vector3(0.09, 0.05, -0.53)
    ];
    const mouthLineL = BABYLON.MeshBuilder.CreateTube("mouthL", { path: mouthPointsL, radius: 0.008, tessellation: 8 }, scene);
    const mouthLineR = BABYLON.MeshBuilder.CreateTube("mouthR", { path: mouthPointsR, radius: 0.008, tessellation: 8 }, scene);
    const darkMouthMat = new BABYLON.StandardMaterial("darkMouthMat", scene);
    darkMouthMat.diffuseColor = new BABYLON.Color3(0.28, 0.16, 0.18);
    mouthLineL.material = darkMouthMat;
    mouthLineR.material = darkMouthMat;
    mouthLineL.parent = headPivot;
    mouthLineR.parent = headPivot;

    // 耳（指定通り diameterTop: 0 の CreateCylinder を活用した立体的な三角耳＋内側のピンク＋耳毛）
    const earPivots = [];
    [-1, 1].forEach((side) => {
        const earPivot = new BABYLON.TransformNode("earPivot" + side, scene);
        earPivot.position.set(side * 0.31, 0.52, -0.02);
        earPivot.rotation.z = -side * 0.34;
        earPivot.rotation.x = -0.14;
        earPivot.rotation.y = side * 0.18;
        earPivot.parent = headPivot;
        earPivots.push(earPivot);

        // 外耳（黒い毛並みの円錐）
        const outerEar = BABYLON.MeshBuilder.CreateCylinder("outerEar" + side, {
            diameterTop: 0,
            diameterBottom: 0.36,
            height: 0.44,
            tessellation: 24
        }, scene);
        outerEar.position.y = 0.20;
        outerEar.scaling.z = 0.62;
        outerEar.material = blackFurMat;
        outerEar.parent = earPivot;
        outerEar.castShadow = true;
        shadowGenerator.addShadowCaster(outerEar);

        // 内耳（ピンクの皮膚）
        const innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar" + side, {
            diameterTop: 0,
            diameterBottom: 0.24,
            height: 0.33,
            tessellation: 20
        }, scene);
        innerEar.position.set(0, 0.16, -0.048);
        innerEar.scaling.z = 0.45;
        innerEar.material = pinkMat;
        innerEar.parent = earPivot;

        // 耳の中の白い飾り毛
        const earTuft = BABYLON.MeshBuilder.CreateCylinder("earTuft" + side, {
            diameterTop: 0,
            diameterBottom: 0.11,
            height: 0.20,
            tessellation: 10
        }, scene);
        earTuft.position.set(-side * 0.03, 0.09, -0.075);
        earTuft.rotation.z = side * 0.2;
        earTuft.material = whiteFurMat;
        earTuft.parent = earPivot;
    });

    // 目（ガラス玉のような透明感のあるグリーン〜ゴールドの瞳＋縦長瞳孔＋ハイライト）
    const irisMat = new BABYLON.StandardMaterial("irisMat", scene);
    irisMat.diffuseColor = new BABYLON.Color3(0.42, 0.68, 0.24);
    irisMat.emissiveColor = new BABYLON.Color3(0.08, 0.14, 0.04);
    irisMat.specularColor = new BABYLON.Color3(1, 1, 1);
    irisMat.specularPower = 128;

    const pupilMat = new BABYLON.StandardMaterial("pupilMat", scene);
    pupilMat.diffuseColor = new BABYLON.Color3(0.02, 0.02, 0.03);
    pupilMat.specularColor = new BABYLON.Color3(0.9, 0.9, 0.9);
    pupilMat.specularPower = 256;

    const highlightMat = new BABYLON.StandardMaterial("highlightMat", scene);
    highlightMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    highlightMat.disableLighting = true;

    const eyePivots = [];
    [-1, 1].forEach((side) => {
        const eyePivot = new BABYLON.TransformNode("eyePivot" + side, scene);
        eyePivot.position.set(side * 0.205, 0.23, -0.455);
        eyePivot.rotation.y = side * 0.24;
        eyePivot.rotation.x = 0.06;
        eyePivot.parent = headPivot;
        eyePivots.push(eyePivot);

        // 虹彩
        const eyeball = BABYLON.MeshBuilder.CreateSphere("eyeball" + side, { diameter: 0.21, segments: 24 }, scene);
        eyeball.scaling.z = 0.72;
        eyeball.material = irisMat;
        eyeball.parent = eyePivot;

        // 縦長の黒目（瞳孔）
        const pupil = BABYLON.MeshBuilder.CreateSphere("pupil" + side, { diameterX: 0.068, diameterY: 0.145, diameterZ: 0.05, segments: 18 }, scene);
        pupil.position.z = -0.062;
        pupil.material = pupilMat;
        pupil.parent = eyePivot;

        // キャッチライト（大小2つの光の反射）
        const hl1 = BABYLON.MeshBuilder.CreateSphere("hl1_" + side, { diameter: 0.034, segments: 10 }, scene);
        hl1.position.set(-0.032, 0.038, -0.082);
        hl1.material = highlightMat;
        hl1.parent = eyePivot;

        const hl2 = BABYLON.MeshBuilder.CreateSphere("hl2_" + side, { diameter: 0.016, segments: 8 }, scene);
        hl2.position.set(0.028, -0.028, -0.082);
        hl2.material = highlightMat;
        hl2.parent = eyePivot;

        // アイライン（上まぶたの黒い縁取り）
        const eyelid = BABYLON.MeshBuilder.CreateTorus("eyelid" + side, { diameter: 0.205, thickness: 0.022, tessellation: 24 }, scene);
        eyelid.rotation.x = Math.PI / 2;
        eyelid.scaling.y = 0.72;
        eyelid.position.z = -0.015;
        eyelid.material = blackFurMat;
        eyelid.parent = eyePivot;
    });

    // ひげ（左右4本ずつ＋眉ひげ2本ずつのしなやかな曲線チューブ）
    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.98, 0.98, 0.98);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.25, 0.25, 0.25);

    [-1, 1].forEach((side) => {
        for (let i = 0; i < 4; i++) {
            const dy = (i - 1.5) * 0.024;
            const dz = -0.51 + Math.abs(i - 1.5) * 0.012;
            const path = [
                new BABYLON.Vector3(side * 0.13, 0.065 + dy, dz),
                new BABYLON.Vector3(side * 0.36, 0.055 + dy * 1.4, dz + 0.03),
                new BABYLON.Vector3(side * 0.62, 0.015 + dy * 1.9, dz + 0.11)
            ];
            const whisker = BABYLON.MeshBuilder.CreateTube(`whisker_${side}_${i}`, {
                path: path,
                radius: 0.0042,
                tessellation: 6
            }, scene);
            whisker.material = whiskerMat;
            whisker.parent = headPivot;
        }
        // 目の上の長い触毛
        const browPath = [
            new BABYLON.Vector3(side * 0.18, 0.36, -0.43),
            new BABYLON.Vector3(side * 0.28, 0.48, -0.41),
            new BABYLON.Vector3(side * 0.39, 0.59, -0.35)
        ];
        const browWhisker = BABYLON.MeshBuilder.CreateTube(`browWhisker_${side}`, {
            path: browPath,
            radius: 0.0038,
            tessellation: 6
        }, scene);
        browWhisker.material = whiskerMat;
        browWhisker.parent = headPivot;
    });

    // 白い前足（段ボール箱の前の縁にちょこんと乗せた左右の前足＋指の分かれ目）
    const pawPivots = [];
    [-1, 1].forEach((side) => {
        const pawPivot = new BABYLON.TransformNode("pawPivot" + side, scene);
        // 段ボールの前面上端(y=1.38, z=-1.07)付近に前足を配置
        pawPivot.position.set(side * 0.34, 0.66, -0.36);
        pawPivot.parent = catRoot;
        pawPivots.push(pawPivot);

        // 前腕（箱の内側から縁へ伸びる腕）
        const arm = BABYLON.MeshBuilder.CreateCapsule("arm" + side, {
            radius: 0.155,
            height: 0.62,
            tessellation: 18,
            subdivisions: 6
        }, scene);
        arm.rotation.x = Math.PI / 2 - 0.18;
        arm.position.set(0, 0.02, -0.14);
        arm.material = whiteFurMat;
        arm.parent = pawPivot;
        arm.castShadow = true;
        arm.receiveShadows = true;
        shadowGenerator.addShadowCaster(arm);

        // 手先（ふっくらしたクリームパンのような白い猫の手）
        const paw = BABYLON.MeshBuilder.CreateSphere("paw" + side, {
            diameterX: 0.34,
            diameterY: 0.22,
            diameterZ: 0.38,
            segments: 20
        }, scene);
        paw.position.set(side * 0.02, -0.02, -0.38);
        paw.rotation.x = 0.15;
        paw.material = whiteFurMat;
        paw.parent = pawPivot;
        paw.castShadow = true;
        paw.receiveShadows = true;
        shadowGenerator.addShadowCaster(paw);

        // 4本の指の膨らみ
        for (let t = 0; t < 4; t++) {
            const tx = (t - 1.5) * 0.068;
            const tz = -0.52 + Math.abs(t - 1.5) * 0.018;
            const toe = BABYLON.MeshBuilder.CreateSphere(`toe_${side}_${t}`, {
                diameterX: 0.088,
                diameterY: 0.11,
                diameterZ: 0.13,
                segments: 12
            }, scene);
            toe.position.set(side * 0.02 + tx, -0.035, tz);
            toe.material = whiteFurMat;
            toe.parent = pawPivot;
        }
    });

    // 7. そばに転がる赤い毛糸玉（幾何学的に巻き重なった立体糸束＋床を這う毛糸）
    const yarnRoot = new BABYLON.TransformNode("yarnRoot", scene);
    yarnRoot.position = new BABYLON.Vector3(1.18, 0.34, -0.78);

    createContactShadow("yarnContactShadow", 0.95, 0.95, 0.50).position.set(1.18, 0.003, -0.78);

    const yarnMat = new BABYLON.StandardMaterial("yarnMat", scene);
    yarnMat.diffuseColor = new BABYLON.Color3(0.84, 0.13, 0.16);
    yarnMat.bumpTexture = furBump;
    yarnMat.bumpTexture.level = 0.35;
    yarnMat.specularColor = new BABYLON.Color3(0.18, 0.08, 0.08);

    const yarnDarkMat = new BABYLON.StandardMaterial("yarnDarkMat", scene);
    yarnDarkMat.diffuseColor = new BABYLON.Color3(0.66, 0.08, 0.10);
    yarnDarkMat.specularColor = new BABYLON.Color3(0.12, 0.05, 0.05);

    // 芯球
    const yarnCore = BABYLON.MeshBuilder.CreateSphere("yarnCore", { diameter: 0.62, segments: 24 }, scene);
    yarnCore.material = yarnDarkMat;
    yarnCore.parent = yarnRoot;
    yarnCore.castShadow = true;
    shadowGenerator.addShadowCaster(yarnCore);

    // 多方向に巻き付いた毛糸の束（トーラスを角度を変えて重ねてリアルな毛糸玉に）
    const numStrands = 26;
    for (let i = 0; i < numStrands; i++) {
        const strand = BABYLON.MeshBuilder.CreateTorus("yarnStrand" + i, {
            diameter: 0.63 + (i % 4) * 0.012,
            thickness: 0.044,
            tessellation: 32
        }, scene);
        strand.rotation.x = (i * 1.15) % Math.PI;
        strand.rotation.y = (i * 0.78) % Math.PI;
        strand.rotation.z = (i * 0.52) % Math.PI;
        strand.material = (i % 3 === 0) ? yarnDarkMat : yarnMat;
        strand.parent = yarnRoot;
        strand.castShadow = true;
        strand.receiveShadows = true;
        shadowGenerator.addShadowCaster(strand);
    }

    // 毛糸玉から床へ伸びてくるんと丸まった糸端
    const looseYarnPoints = [
        new BABYLON.Vector3(1.12, 0.06, -0.52),
        new BABYLON.Vector3(0.85, 0.018, -0.78),
        new BABYLON.Vector3(0.55, 0.018, -1.05),
        new BABYLON.Vector3(0.28, 0.018, -0.96),
        new BABYLON.Vector3(0.12, 0.018, -1.16),
        new BABYLON.Vector3(0.24, 0.018, -1.34),
        new BABYLON.Vector3(0.05, 0.018, -1.42)
    ];
    const looseYarn = BABYLON.MeshBuilder.CreateTube("looseYarn", {
        path: looseYarnPoints,
        radius: 0.017,
        tessellation: 10
    }, scene);
    looseYarn.material = yarnMat;
    looseYarn.castShadow = true;
    shadowGenerator.addShadowCaster(looseYarn);

    // 8. ポーズに合う自然なアニメーション（呼吸・首かしげ・耳ピク・まばたき・前足トントン・毛糸の微揺れ）
    let t = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = engine.getDeltaTime() * 0.001;
        t += dt;

        // ゆったりした呼吸（体と頭の上下）
        const breath = Math.sin(t * 2.1);
        body.scaling.x = 1.0 + breath * 0.018;
        body.scaling.z = 1.0 + breath * 0.018;
        headPivot.position.y = 0.88 + breath * 0.015;

        // 好奇心旺盛に首をかしげる動き
        const headTiltZ = Math.sin(t * 0.85) * 0.13 + Math.sin(t * 0.35) * 0.06;
        const headTurnY = Math.sin(t * 0.65) * 0.16 + 0.08;
        const headNodX = Math.cos(t * 1.05) * 0.05 + 0.04;
        headPivot.rotation.z = headTiltZ;
        headPivot.rotation.y = headTurnY;
        headPivot.rotation.x = headNodX;

        // 耳が音に反応してピクッと動く動作
        const earTwitchL = Math.pow(Math.max(0, Math.sin(t * 1.7)), 18) * 0.22;
        const earTwitchR = Math.pow(Math.max(0, Math.sin(t * 1.3 + 2.1)), 22) * 0.20;
        earPivots[0].rotation.z = 0.34 + earTwitchL;
        earPivots[0].rotation.x = -0.14 - earTwitchL * 0.5;
        earPivots[1].rotation.z = -0.34 - earTwitchR;
        earPivots[1].rotation.x = -0.14 - earTwitchR * 0.5;

        // 自然なまばたき（約4秒に1回スッと目を細める）
        const blinkCycle = (t * 0.26) % 1.0;
        let eyeScaleY = 1.0;
        if (blinkCycle > 0.92 && blinkCycle < 0.98) {
            const p = (blinkCycle - 0.92) / 0.06;
            eyeScaleY = 1.0 - Math.sin(p * Math.PI) * 0.88;
        }
        eyePivots[0].scaling.y = eyeScaleY;
        eyePivots[1].scaling.y = eyeScaleY;

        // 箱の縁に置いた前足がわずかにリズムをとる（ふみふみ風）
        pawPivots[0].rotation.x = Math.sin(t * 1.9) * 0.035;
        pawPivots[1].rotation.x = Math.sin(t * 1.9 + Math.PI) * 0.035;

        // 毛糸玉が転がった余韻でわずかに揺れる
        yarnRoot.rotation.z = Math.sin(t * 1.4) * 0.035;
        yarnRoot.position.x = 1.18 - Math.sin(t * 1.4) * 0.012;
    });

    return scene;
};
