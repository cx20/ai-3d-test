function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.91, 0.85, 1.0);

    // 正方形画面で編みかご内の猫が大きく映える斜め俯瞰カメラ
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI * 0.36, Math.PI * 0.31, 4.1, new BABYLON.Vector3(0, 0.42, 0), scene);
    camera.attachControl(canvas, true);
    camera.wheelDeltaPercentage = 0.02;
    camera.lowerRadiusLimit = 2.2;
    camera.upperRadiusLimit = 8.5;
    camera.upperBetaLimit = Math.PI * 0.48;
    camera.fov = 0.68;

    // 温かい室内光と環境光
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.2, 1, 0.1), scene);
    hemiLight.intensity = 0.65;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.90);
    hemiLight.groundColor = new BABYLON.Color3(0.55, 0.45, 0.38);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.6, -1.0, -0.5), scene);
    dirLight.position = new BABYLON.Vector3(4, 7, 3.5);
    dirLight.intensity = 1.15;
    dirLight.diffuse = new BABYLON.Color3(1.0, 0.93, 0.82);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.8, -0.4, 0.7), scene);
    rimLight.intensity = 0.35;
    rimLight.diffuse = new BABYLON.Color3(0.85, 0.92, 1.0);

    // ソフトシャドウ
    const shadowGenerator = new BABYLON.ShadowGenerator(1024, dirLight);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 24;
    shadowGenerator.setDarkness(0.38);

    // プロシージャルテクスチャ生成ユーティリティ
    function createNoiseTexture(name, size, baseRGB, noiseAmp, streakX, streakY) {
        const tex = new BABYLON.DynamicTexture(name, { width: size, height: size }, scene, false);
        const ctx = tex.getContext();
        const imgData = ctx.createImageData(size, size);
        const d = imgData.data;
        let seed = name.split("").reduce((a, c) => a + c.charCodeAt(0), 137);
        const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const idx = (y * size + x) * 4;
                const fine = (rand() - 0.5) * noiseAmp;
                const wave = Math.sin(x * streakX + Math.sin(y * 0.15) * 2.0) * (noiseAmp * 0.45)
                           + Math.cos(y * streakY + Math.cos(x * 0.12) * 2.0) * (noiseAmp * 0.45);
                d[idx] = Math.min(255, Math.max(0, baseRGB[0] + fine + wave));
                d[idx + 1] = Math.min(255, Math.max(0, baseRGB[1] + fine + wave));
                d[idx + 2] = Math.min(255, Math.max(0, baseRGB[2] + fine + wave));
                d[idx + 3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        tex.update();
        return tex;
    }

    // 三毛猫（白・茶トラ・黒/焦げ茶）用の毛並み付きプロシージャルテクスチャ
    function createCalicoFurTexture(size) {
        const tex = new BABYLON.DynamicTexture("calicoTex", { width: size, height: size }, scene, false);
        const ctx = tex.getContext();

        // ベース：温かみのあるクリームホワイト
        ctx.fillStyle = "#f6efe6";
        ctx.fillRect(0, 0, size, size);

        // 三毛の斑点（茶色パッチと黒色パッチ）を滑らかに配置
        const patches = [
            // 茶トラ斑点
            { x: 0.25, y: 0.28, rx: 0.18, ry: 0.14, rot: 0.4, color: "#c96d32" },
            { x: 0.62, y: 0.22, rx: 0.16, ry: 0.13, rot: -0.3, color: "#d4793b" },
            { x: 0.45, y: 0.62, rx: 0.20, ry: 0.15, rot: 0.2, color: "#c4652b" },
            { x: 0.80, y: 0.58, rx: 0.15, ry: 0.14, rot: -0.5, color: "#cf7438" },
            { x: 0.16, y: 0.72, rx: 0.15, ry: 0.12, rot: 0.6, color: "#c86b30" },
            // 黒・濃焦げ茶斑点
            { x: 0.42, y: 0.24, rx: 0.14, ry: 0.12, rot: -0.2, color: "#282321" },
            { x: 0.75, y: 0.35, rx: 0.15, ry: 0.13, rot: 0.5, color: "#231e1c" },
            { x: 0.28, y: 0.50, rx: 0.16, ry: 0.13, rot: -0.4, color: "#2b2523" },
            { x: 0.63, y: 0.74, rx: 0.17, ry: 0.12, rot: 0.3, color: "#241f1d" },
            { x: 0.88, y: 0.82, rx: 0.14, ry: 0.13, rot: -0.2, color: "#282321" }
        ];

        patches.forEach(p => {
            ctx.save();
            ctx.translate(p.x * size, p.y * size);
            ctx.rotate(p.rot);
            const grad = ctx.createRadialGradient(0, 0, size * p.rx * 0.2, 0, 0, size * p.rx);
            grad.addColorStop(0, p.color);
            grad.addColorStop(0.78, p.color);
            grad.addColorStop(1, "rgba(246,239,230,0)");
            ctx.fillStyle = grad;
            ctx.scale(1, p.ry / p.rx);
            ctx.beginPath();
            ctx.arc(0, 0, size * p.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 細かい毛流れのストロークを重ねて質感を表現
        let s = 42;
        const rand = () => {
            s = (s * 16807) % 2147483647;
            return (s - 1) / 2147483646;
        };
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 6500; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const angle = Math.sin(y * 0.015) * 0.35 + (rand() - 0.5) * 0.3;
            const len = 6 + rand() * 8;
            ctx.strokeStyle = rand() > 0.5 ? "rgba(255,252,247,0.14)" : "rgba(45,35,28,0.11)";
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
            ctx.stroke();
        }

        tex.update();
        return tex;
    }

    // 編みかご用の籐編みプロシージャルテクスチャ
    function createWickerTexture(size) {
        const tex = new BABYLON.DynamicTexture("wickerTex", { width: size, height: size }, scene, false);
        const ctx = tex.getContext();
        ctx.fillStyle = "#b58351";
        ctx.fillRect(0, 0, size, size);

        const rows = 24;
        const cols = 12;
        const rh = size / rows;
        const cw = size / cols;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = c * cw + (r % 2 === 0 ? 0 : cw * 0.5);
                const y = r * rh;
                const grad = ctx.createLinearGradient(x, y, x, y + rh);
                grad.addColorStop(0, "#7c5128");
                grad.addColorStop(0.25, "#cfa06e");
                grad.addColorStop(0.55, "#dfb482");
                grad.addColorStop(0.85, "#9c6b3b");
                grad.addColorStop(1, "#633e1c");
                ctx.fillStyle = grad;
                ctx.fillRect(x % size, y, cw * 0.92, rh * 0.94);

                // 縦の編み目影
                ctx.fillStyle = "rgba(55, 32, 12, 0.25)";
                ctx.fillRect((x + cw * 0.88) % size, y, cw * 0.12, rh);
            }
        }
        tex.update();
        return tex;
    }

    // 1. 床面と接地影用のソフトシャドウマット
    const floor = BABYLON.MeshBuilder.CreateGround("floor", { width: 14, height: 14 }, scene);
    const floorMat = new BABYLON.StandardMaterial("floorMat", scene);
    floorMat.diffuseTexture = createNoiseTexture("woodFloor", 256, [226, 212, 194], 14, 0.04, 0.45);
    floorMat.specularColor = new BABYLON.Color3(0.08, 0.07, 0.06);
    floor.material = floorMat;
    floor.receiveShadows = true;

    // 接地影を強調するアンビエントオクルージョン用グラデーション円盤
    function createContactShadow(name, radius, alpha, yPos, parent) {
        const disc = BABYLON.MeshBuilder.CreateDisc(name, { radius: radius, tessellation: 48 }, scene);
        disc.rotation.x = Math.PI / 2;
        disc.position.y = yPos;
        if (parent) disc.parent = parent;

        const tex = new BABYLON.DynamicTexture(name + "Tex", 256, scene, false);
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
        grad.addColorStop(0, `rgba(38, 25, 16, ${alpha})`);
        grad.addColorStop(0.6, `rgba(38, 25, 16, ${alpha * 0.48})`);
        grad.addColorStop(1, "rgba(38, 25, 16, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.update();

        const mat = new BABYLON.StandardMaterial(name + "Mat", scene);
        mat.diffuseTexture = tex;
        mat.opacityTexture = tex;
        mat.specularColor = BABYLON.Color3.Black();
        mat.emissiveColor = new BABYLON.Color3(0.12, 0.08, 0.05);
        disc.material = mat;
        return disc;
    }

    createContactShadow("basketContactShadow", 1.85, 0.65, 0.004, null);

    // 2. 編みかご（バスケット）の構築
    const basketRoot = new BABYLON.TransformNode("basketRoot", scene);
    const wickerTex = createWickerTexture(512);
    wickerTex.uScale = 3;
    wickerTex.vScale = 2;

    const wickerMat = new BABYLON.StandardMaterial("wickerMat", scene);
    wickerMat.diffuseTexture = wickerTex;
    wickerMat.bumpTexture = wickerTex;
    wickerMat.bumpTexture.level = 0.45;
    wickerMat.specularColor = new BABYLON.Color3(0.18, 0.14, 0.10);

    // かごの底板
    const basketBase = BABYLON.MeshBuilder.CreateCylinder("basketBase", {
        height: 0.08,
        diameterTop: 2.55,
        diameterBottom: 2.35,
        tessellation: 48
    }, scene);
    basketBase.position.y = 0.04;
    basketBase.parent = basketRoot;
    basketBase.material = wickerMat;
    basketBase.receiveShadows = true;
    shadowGenerator.addShadowCaster(basketBase);

    // かごの側面（少し外側に広がる丸みのある輪を積み重ねて立体感を演出）
    const ringCount = 9;
    for (let i = 0; i < ringCount; i++) {
        const t = i / (ringCount - 1);
        const radius = 1.22 + Math.sin(t * Math.PI * 0.65) * 0.28;
        const ring = BABYLON.MeshBuilder.CreateTorus("basketRing_" + i, {
            diameter: radius * 2,
            thickness: 0.085,
            tessellation: 48
        }, scene);
        ring.position.y = 0.09 + i * 0.068;
        ring.parent = basketRoot;
        ring.material = wickerMat;
        ring.receiveShadows = true;
        shadowGenerator.addShadowCaster(ring);
    }

    // かご上部の太い編み込み縁取り（三つ編み風のねじり表現）
    const rimRadius = 1.48;
    const rimY = 0.68;
    const rimCore = BABYLON.MeshBuilder.CreateTorus("basketRimCore", {
        diameter: rimRadius * 2,
        thickness: 0.13,
        tessellation: 56
    }, scene);
    rimCore.position.y = rimY;
    rimCore.parent = basketRoot;
    rimCore.material = wickerMat;
    rimCore.receiveShadows = true;
    shadowGenerator.addShadowCaster(rimCore);

    // 縁に巻き付く籐の編み紐ディテール
    const braidPts1 = [];
    const braidPts2 = [];
    const braidSteps = 120;
    for (let i = 0; i <= braidSteps; i++) {
        const a = (i / braidSteps) * Math.PI * 2;
        const twist = a * 18;
        const r1 = rimRadius + Math.cos(twist) * 0.052;
        const y1 = rimY + Math.sin(twist) * 0.052;
        braidPts1.push(new BABYLON.Vector3(Math.cos(a) * r1, y1, Math.sin(a) * r1));

        const r2 = rimRadius + Math.cos(twist + Math.PI) * 0.052;
        const y2 = rimY + Math.sin(twist + Math.PI) * 0.052;
        braidPts2.push(new BABYLON.Vector3(Math.cos(a) * r2, y2, Math.sin(a) * r2));
    }
    const braid1 = BABYLON.MeshBuilder.CreateTube("braid1", { path: braidPts1, radius: 0.026, tessellation: 10 }, scene);
    const braid2 = BABYLON.MeshBuilder.CreateTube("braid2", { path: braidPts2, radius: 0.026, tessellation: 10 }, scene);
    braid1.parent = basketRoot;
    braid2.parent = basketRoot;
    braid1.material = wickerMat;
    braid2.material = wickerMat;
    shadowGenerator.addShadowCaster(braid1);
    shadowGenerator.addShadowCaster(braid2);

    // かごの中のふかふかクッション
    const cushion = BABYLON.MeshBuilder.CreateSphere("cushion", {
        diameterX: 2.52,
        diameterY: 0.44,
        diameterZ: 2.46,
        segments: 36
    }, scene);
    cushion.position.y = 0.22;
    cushion.parent = basketRoot;

    const cushionMat = new BABYLON.StandardMaterial("cushionMat", scene);
    cushionMat.diffuseTexture = createNoiseTexture("fabricTex", 256, [236, 224, 206], 18, 0.35, 0.35);
    cushionMat.bumpTexture = cushionMat.diffuseTexture;
    cushionMat.bumpTexture.level = 0.25;
    cushionMat.specularColor = new BABYLON.Color3(0.06, 0.05, 0.04);
    cushion.material = cushionMat;
    cushion.receiveShadows = true;

    // クッション上の猫の接地影
    createContactShadow("catContactShadow", 1.15, 0.55, 0.435, basketRoot);

    // 3. 丸くなって眠る三毛猫の構築
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.position = new BABYLON.Vector3(0.02, 0.38, -0.02);
    catRoot.rotation.y = 0.25;

    // 三毛猫の毛並みマテリアル
    const calicoTex = createCalicoFurTexture(512);
    const furMat = new BABYLON.StandardMaterial("furMat", scene);
    furMat.diffuseTexture = calicoTex;
    furMat.bumpTexture = calicoTex;
    furMat.bumpTexture.level = 0.22;
    furMat.specularColor = new BABYLON.Color3(0.14, 0.12, 0.10);
    furMat.specularPower = 24;

    // 白毛用マテリアル（顔周り・お腹・足先など）
    const whiteFurMat = new BABYLON.StandardMaterial("whiteFurMat", scene);
    whiteFurMat.diffuseTexture = createNoiseTexture("whiteFur", 256, [247, 241, 232], 12, 0.2, 0.6);
    whiteFurMat.specularColor = new BABYLON.Color3(0.12, 0.11, 0.10);

    // 茶トラ柄マテリアル（右耳・額の右斑点など）
    const gingerFurMat = new BABYLON.StandardMaterial("gingerFurMat", scene);
    gingerFurMat.diffuseTexture = createNoiseTexture("gingerFur", 256, [206, 110, 48], 18, 0.25, 0.65);
    gingerFurMat.specularColor = new BABYLON.Color3(0.14, 0.11, 0.09);

    // 黒毛マテリアル（左耳・額の左斑点など）
    const blackFurMat = new BABYLON.StandardMaterial("blackFurMat", scene);
    blackFurMat.diffuseTexture = createNoiseTexture("blackFur", 256, [40, 35, 33], 14, 0.25, 0.65);
    blackFurMat.specularColor = new BABYLON.Color3(0.18, 0.16, 0.15);

    // 胴体（C字型に丸まった猫の背骨カーブをカスタム径のTubeでなめらかに造形）
    const spinePoints = [];
    const spineRadii = [];
    const spineSteps = 44;
    for (let i = 0; i <= spineSteps; i++) {
        const t = i / spineSteps;
        // 首元(t=0)から背中を通りお尻(t=1)まで約255度丸まるカーブ
        const angle = -0.35 + t * Math.PI * 1.42;
        const r = 0.56 - Math.sin(t * Math.PI) * 0.05;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        // 背中の中央がふっくら高く、首とお尻に向かって自然に下がる高さ
        const y = 0.24 + Math.sin(t * Math.PI) * 0.14 - t * 0.04;
        spinePoints.push(new BABYLON.Vector3(x, y, z));

        // 肩〜腰がふくよかで、首元と骨盤端が丸く収束する半径プロファイル
        const envelope = Math.sin(Math.pow(t, 0.78) * Math.PI);
        const radius = 0.16 + Math.pow(Math.max(0, envelope), 0.65) * 0.26;
        spineRadii.push(radius);
    }

    const torso = BABYLON.MeshBuilder.CreateTube("catTorso", {
        path: spinePoints,
        radiusFunction: (i) => spineRadii[i],
        tessellation: 32,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    // 地面に接地する底面が自然につぶれるよう少し扁平化
    torso.scaling = new BABYLON.Vector3(1.04, 0.88, 1.04);
    torso.parent = catRoot;
    torso.material = furMat;
    torso.receiveShadows = true;
    shadowGenerator.addShadowCaster(torso);

    // 肩甲骨〜背中中央の呼吸で膨らむ柔らかなボリュームノード
    const chestBreathingNode = new BABYLON.TransformNode("chestBreathingNode", scene);
    chestBreathingNode.position = new BABYLON.Vector3(0.08, 0.30, 0.44);
    chestBreathingNode.parent = catRoot;

    const backFluff = BABYLON.MeshBuilder.CreateSphere("backFluff", {
        diameterX: 0.76,
        diameterY: 0.56,
        diameterZ: 0.64,
        segments: 28
    }, scene);
    backFluff.rotation.y = -0.35;
    backFluff.parent = chestBreathingNode;
    backFluff.material = furMat;
    backFluff.receiveShadows = true;
    shadowGenerator.addShadowCaster(backFluff);

    // 丸めた後ろ足（太もも）
    const thigh = BABYLON.MeshBuilder.CreateSphere("catThigh", {
        diameterX: 0.54,
        diameterY: 0.42,
        diameterZ: 0.48,
        segments: 24
    }, scene);
    thigh.position = new BABYLON.Vector3(-0.34, 0.21, -0.44);
    thigh.rotation.y = 0.5;
    thigh.parent = catRoot;
    thigh.material = furMat;
    thigh.receiveShadows = true;
    shadowGenerator.addShadowCaster(thigh);

    // 顔の下にそっと添えた前足（白いおてて）
    const frontPawLeft = BABYLON.MeshBuilder.CreateSphere("frontPawLeft", {
        diameterX: 0.24,
        diameterY: 0.13,
        diameterZ: 0.19,
        segments: 18
    }, scene);
    frontPawLeft.position = new BABYLON.Vector3(0.56, 0.11, -0.02);
    frontPawLeft.rotation.y = 0.4;
    frontPawLeft.parent = catRoot;
    frontPawLeft.material = whiteFurMat;
    shadowGenerator.addShadowCaster(frontPawLeft);

    const frontPawRight = BABYLON.MeshBuilder.CreateSphere("frontPawRight", {
        diameterX: 0.22,
        diameterY: 0.12,
        diameterZ: 0.18,
        segments: 18
    }, scene);
    frontPawRight.position = new BABYLON.Vector3(0.44, 0.10, -0.18);
    frontPawRight.rotation.y = -0.2;
    frontPawRight.parent = catRoot;
    frontPawRight.material = whiteFurMat;
    shadowGenerator.addShadowCaster(frontPawRight);

    // 体の外周に沿って丸く巻き付くしっぽ（根元から先まで細くなるカーブ）
    const tailAnchor = new BABYLON.TransformNode("tailAnchor", scene);
    tailAnchor.position = new BABYLON.Vector3(-0.52, 0.15, -0.24);
    tailAnchor.parent = catRoot;

    const tailPoints = [];
    const tailRadii = [];
    const tailSteps = 38;
    for (let i = 0; i <= tailSteps; i++) {
        const t = i / tailSteps;
        // お尻から前方（顔・前足側）へ体の輪郭に沿って弧を描く
        const a = Math.PI * 1.12 - t * Math.PI * 0.96;
        const r = 0.78 - t * 0.06;
        const x = Math.cos(a) * r + 0.52;
        const z = Math.sin(a) * r + 0.24;
        const y = -0.03 + Math.sin(t * Math.PI) * 0.025;
        tailPoints.push(new BABYLON.Vector3(x, y, z));

        const rTail = 0.088 * (1 - t * 0.48) + Math.sin(t * Math.PI) * 0.015;
        tailRadii.push(rTail);
    }

    const tail = BABYLON.MeshBuilder.CreateTube("catTail", {
        path: tailPoints,
        radiusFunction: (i) => tailRadii[i],
        tessellation: 20,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    tail.parent = tailAnchor;
    tail.material = furMat;
    tail.receiveShadows = true;
    shadowGenerator.addShadowCaster(tail);

    // 4. 猫の頭部（前足の上に顎を乗せて気持ちよさそうに眠るポーズ）
    const headPivot = new BABYLON.TransformNode("headPivot", scene);
    headPivot.position = new BABYLON.Vector3(0.46, 0.26, -0.14);
    // 少し首を傾け、顔がカメラ側からもよく見える角度に調整
    headPivot.rotation = new BABYLON.Vector3(0.16, -0.78, -0.14);
    headPivot.parent = catRoot;

    // 頭蓋ベース（白毛をベースに三毛のハチワレ模様を配置）
    const headMain = BABYLON.MeshBuilder.CreateSphere("headMain", {
        diameterX: 0.56,
        diameterY: 0.47,
        diameterZ: 0.52,
        segments: 32
    }, scene);
    headMain.parent = headPivot;
    headMain.material = whiteFurMat;
    headMain.receiveShadows = true;
    shadowGenerator.addShadowCaster(headMain);

    // ふっくらした左右の頬（ウィスカーパッド）
    const cheekL = BABYLON.MeshBuilder.CreateSphere("cheekL", { diameterX: 0.24, diameterY: 0.19, diameterZ: 0.22, segments: 20 }, scene);
    cheekL.position = new BABYLON.Vector3(-0.10, -0.07, 0.20);
    cheekL.parent = headPivot;
    cheekL.material = whiteFurMat;

    const cheekR = BABYLON.MeshBuilder.CreateSphere("cheekR", { diameterX: 0.24, diameterY: 0.19, diameterZ: 0.22, segments: 20 }, scene);
    cheekR.position = new BABYLON.Vector3(0.10, -0.07, 0.20);
    cheekR.parent = headPivot;
    cheekR.material = whiteFurMat;

    // マズル（鼻筋〜口元）
    const muzzle = BABYLON.MeshBuilder.CreateSphere("muzzle", { diameterX: 0.23, diameterY: 0.17, diameterZ: 0.22, segments: 20 }, scene);
    muzzle.position = new BABYLON.Vector3(0, -0.06, 0.23);
    muzzle.parent = headPivot;
    muzzle.material = whiteFurMat;

    // 三毛猫らしい頭部のハチワレ斑点（右に茶トラ斑、左に黒斑）
    const patchRight = BABYLON.MeshBuilder.CreateSphere("headPatchRight", {
        diameterX: 0.36,
        diameterY: 0.34,
        diameterZ: 0.36,
        segments: 24
    }, scene);
    patchRight.position = new BABYLON.Vector3(0.12, 0.08, -0.02);
    patchRight.parent = headPivot;
    patchRight.material = gingerFurMat;

    const patchLeft = BABYLON.MeshBuilder.CreateSphere("headPatchLeft", {
        diameterX: 0.35,
        diameterY: 0.33,
        diameterZ: 0.35,
        segments: 24
    }, scene);
    patchLeft.position = new BABYLON.Vector3(-0.12, 0.08, -0.03);
    patchLeft.parent = headPivot;
    patchLeft.material = blackFurMat;

    // ピンと立った三角形の猫耳（円錐は CreateCylinder の diameterTop: 0 で生成）
    const innerEarMat = new BABYLON.StandardMaterial("innerEarMat", scene);
    innerEarMat.diffuseColor = new BABYLON.Color3(0.92, 0.68, 0.68);
    innerEarMat.specularColor = new BABYLON.Color3(0.08, 0.06, 0.06);

    function createCatEar(name, isLeft, outerMat) {
        const earGroup = new BABYLON.TransformNode(name, scene);
        const sign = isLeft ? -1 : 1;
        earGroup.position = new BABYLON.Vector3(sign * 0.18, 0.21, -0.01);
        earGroup.rotation = new BABYLON.Vector3(0.18, sign * -0.18, sign * -0.34);
        earGroup.parent = headPivot;

        // 外耳（指定通りの CreateCylinder + diameterTop: 0）
        const outerEar = BABYLON.MeshBuilder.CreateCylinder(name + "_outer", {
            height: 0.24,
            diameterTop: 0,
            diameterBottom: 0.21,
            tessellation: 24
        }, scene);
        outerEar.scaling = new BABYLON.Vector3(1.05, 1.0, 0.62);
        outerEar.parent = earGroup;
        outerEar.material = outerMat;
        shadowGenerator.addShadowCaster(outerEar);

        // 内耳のピンク部分（同じく CreateCylinder + diameterTop: 0）
        const innerEar = BABYLON.MeshBuilder.CreateCylinder(name + "_inner", {
            height: 0.18,
            diameterTop: 0,
            diameterBottom: 0.14,
            tessellation: 20
        }, scene);
        innerEar.scaling = new BABYLON.Vector3(0.95, 1.0, 0.48);
        innerEar.position = new BABYLON.Vector3(0, -0.015, 0.024);
        innerEar.parent = earGroup;
        innerEar.material = innerEarMat;

        return earGroup;
    }

    const leftEar = createCatEar("leftEar", true, blackFurMat);
    const rightEar = createCatEar("rightEar", false, gingerFurMat);

    // 閉じた目（穏やかにカーブしたまぶたのライン）
    const darkLineMat = new BABYLON.StandardMaterial("darkLineMat", scene);
    darkLineMat.diffuseColor = new BABYLON.Color3(0.18, 0.13, 0.11);
    darkLineMat.specularColor = BABYLON.Color3.Black();

    function createClosedEye(name, isLeft) {
        const sign = isLeft ? -1 : 1;
        const eyePts = [];
        for (let i = 0; i <= 14; i++) {
            const t = (i / 14) * 2 - 1; // -1 .. 1
            const x = sign * 0.115 + t * 0.055;
            // 眠っているときの優しい下向きカーブ
            const y = 0.022 - (1 - t * t) * 0.016;
            const z = 0.238 - Math.abs(t) * 0.018;
            eyePts.push(new BABYLON.Vector3(x, y, z));
        }
        const lid = BABYLON.MeshBuilder.CreateTube(name, {
            path: eyePts,
            radius: 0.0075,
            tessellation: 8,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        lid.parent = headPivot;
        lid.material = darkLineMat;
        return lid;
    }

    createClosedEye("closedEyeL", true);
    createClosedEye("closedEyeR", false);

    // ピンク色の小さな逆三角形の鼻
    const noseMat = new BABYLON.StandardMaterial("noseMat", scene);
    noseMat.diffuseColor = new BABYLON.Color3(0.91, 0.56, 0.58);
    noseMat.specularColor = new BABYLON.Color3(0.35, 0.25, 0.25);

    const nose = BABYLON.MeshBuilder.CreateCylinder("catNose", {
        height: 0.036,
        diameterTop: 0,
        diameterBottom: 0.054,
        tessellation: 16
    }, scene);
    // 逆三角形になるように上下反転し、鼻先を前に向ける
    nose.rotation = new BABYLON.Vector3(Math.PI * 0.58, 0, Math.PI);
    nose.scaling = new BABYLON.Vector3(1.15, 1.0, 0.65);
    nose.position = new BABYLON.Vector3(0, -0.038, 0.332);
    nose.parent = headPivot;
    nose.material = noseMat;

    // ω型の可愛い口元（人中と左右の口角カーブ）
    const philtrum = BABYLON.MeshBuilder.CreateTube("philtrum", {
        path: [
            new BABYLON.Vector3(0, -0.052, 0.332),
            new BABYLON.Vector3(0, -0.075, 0.326)
        ],
        radius: 0.0045,
        tessellation: 8
    }, scene);
    philtrum.parent = headPivot;
    philtrum.material = darkLineMat;

    [-1, 1].forEach(side => {
        const mouthPts = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const x = side * t * 0.048;
            const y = -0.075 - Math.sin(t * Math.PI) * 0.012 + t * 0.008;
            const z = 0.326 - t * 0.018;
            mouthPts.push(new BABYLON.Vector3(x, y, z));
        }
        const mouthHalf = BABYLON.MeshBuilder.CreateTube("mouth_" + side, {
            path: mouthPts,
            radius: 0.0045,
            tessellation: 8,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        mouthHalf.parent = headPivot;
        mouthHalf.material = darkLineMat;
    });

    // 白くしなやかなひげ（左右4本ずつ + 眉ひげ）
    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.98, 0.97, 0.95);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.25, 0.24, 0.23);

    [-1, 1].forEach(side => {
        for (let w = 0; w < 4; w++) {
            const wPts = [];
            const baseY = -0.052 - w * 0.014;
            const baseZ = 0.285 - w * 0.010;
            const len = 0.23 + (w % 2) * 0.03;
            for (let s = 0; s <= 8; s++) {
                const t = s / 8;
                const x = side * (0.095 + t * len);
                const y = baseY + (1 - w * 0.35) * t * 0.025 - t * t * 0.038;
                const z = baseZ + Math.sin(t * Math.PI * 0.7) * 0.025 - t * 0.04;
                wPts.push(new BABYLON.Vector3(x, y, z));
            }
            const whisker = BABYLON.MeshBuilder.CreateTube(`whisker_${side}_${w}`, {
                path: wPts,
                radius: 0.0024 * (1 - 0.35),
                radiusFunction: (idx) => 0.0026 * (1 - (idx / 8) * 0.55),
                tessellation: 6
            }, scene);
            whisker.parent = headPivot;
            whisker.material = whiskerMat;
        }

        // 目の上の長い触毛（眉ひげ）
        const browPts = [];
        for (let s = 0; s <= 6; s++) {
            const t = s / 6;
            browPts.push(new BABYLON.Vector3(
                side * (0.09 + t * 0.08),
                0.08 + t * 0.13,
                0.20 - t * 0.05
            ));
        }
        const browWhisker = BABYLON.MeshBuilder.CreateTube(`brow_${side}`, {
            path: browPts,
            radiusFunction: (idx) => 0.0022 * (1 - (idx / 6) * 0.6),
            tessellation: 6
        }, scene);
        browWhisker.parent = headPivot;
        browWhisker.material = whiskerMat;
    });

    // 5. 全身の毛並み感を引き立てる立体ファー房（背筋・頬・耳の飾り毛）
    const tuftConfigs = [
        { pos: [0.02, 0.54, 0.48], rot: [0.3, 0.2, -0.4], scale: [0.18, 0.10, 0.22], mat: furMat },
        { pos: [-0.28, 0.48, 0.32], rot: [0.2, 0.8, -0.3], scale: [0.20, 0.10, 0.22], mat: furMat },
        { pos: [-0.46, 0.40, 0.04], rot: [0.1, 1.4, -0.2], scale: [0.18, 0.10, 0.20], mat: furMat },
        { pos: [0.32, 0.44, 0.34], rot: [0.2, -0.5, 0.3], scale: [0.18, 0.10, 0.20], mat: furMat }
    ];
    tuftConfigs.forEach((cfg, idx) => {
        const tuft = BABYLON.MeshBuilder.CreateSphere("furTuft_" + idx, { diameter: 1, segments: 12 }, scene);
        tuft.position = new BABYLON.Vector3(...cfg.pos);
        tuft.rotation = new BABYLON.Vector3(...cfg.rot);
        tuft.scaling = new BABYLON.Vector3(...cfg.scale);
        tuft.parent = catRoot;
        tuft.material = cfg.mat;
    });

    // 6. 静かな寝息と眠りの微細なアニメーション
    let time = 0;
    const baseHeadRotX = headPivot.rotation.x;
    const baseHeadPosY = headPivot.position.y;
    const baseLeftEarRotZ = leftEar.rotation.z;
    const baseRightEarRotZ = rightEar.rotation.z;

    scene.onBeforeRenderObservable.add(() => {
        const dt = engine.getDeltaTime() * 0.001;
        time += dt;

        // ゆっくりとした深い寝息のサイクル（約4.2秒周期）
        const breathPhase = time * 1.5;
        // 吸うときに少し速く膨らみ、吐くときにゆっくり沈む自然な呼吸波形
        const breathWave = Math.sin(breathPhase - 0.25 * Math.sin(breathPhase));

        // 胸・背中の膨らみ
        chestBreathingNode.scaling.x = 1.0 + breathWave * 0.032;
        chestBreathingNode.scaling.y = 1.0 + breathWave * 0.048;
        chestBreathingNode.scaling.z = 1.0 + breathWave * 0.036;
        chestBreathingNode.position.y = 0.30 + breathWave * 0.012;

        // 胴体全体のわずかな連動
        torso.scaling.y = 0.88 + breathWave * 0.022;

        // 呼吸に合わせて頭がごくわずかに上下に揺れる
        headPivot.position.y = baseHeadPosY + breathWave * 0.007;
        headPivot.rotation.x = baseHeadRotX - breathWave * 0.018;

        // 夢を見ているような耳のピクッとした微動（約7秒に1回）
        const earCycle = time % 7.2;
        let earTwitch = 0;
        if (earCycle > 5.8 && earCycle < 6.25) {
            earTwitch = Math.sin(((earCycle - 5.8) / 0.45) * Math.PI * 2) * 0.09;
        }
        leftEar.rotation.z = baseLeftEarRotZ + earTwitch;
        rightEar.rotation.z = baseRightEarRotZ - earTwitch * 0.35;

        // しっぽの先端の穏やかな揺らぎ
        tailAnchor.rotation.y = Math.sin(time * 0.85) * 0.028;
        tailAnchor.position.y = 0.15 + breathWave * 0.004;
    });

    return scene;
}
