const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1);

    // 正面から耳とひげの先まで画面いっぱいに大きく収めるカメラ設定
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2, 4.3, new BABYLON.Vector3(0, 0.15, 0), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.0;
    camera.upperRadiusLimit = 10.0;

    // ライティング設定（立体感と毛並みの陰影を強調）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0.5), scene);
    hemiLight.intensity = 0.85;
    hemiLight.groundColor = new BABYLON.Color3(0.55, 0.45, 0.25);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.3, -0.7, 0.8), scene);
    dirLight.intensity = 0.65;

    // 共通マテリアル作成ヘルパー
    const createMat = (name, hex, roughness = 0.7) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);
        mat.specularPower = 32;
        return mat;
    };

    const yellowMainMat = createMat("yellowMain", "#FFD54F"); // ベースの黄色
    const yellowFurMat  = createMat("yellowFur",  "#FFCA28"); // 毛並み用の少し濃い黄色
    const yellowLightMat= createMat("yellowLight","#FFE082"); // 明るい毛並みハイライト
    const stripeMat     = createMat("stripe",     "#C67C00"); // 額・頬の茶オレンジ縞
    const earInnerMat   = createMat("earInner",   "#FF8A80"); // 耳の内側のピンク
    const blackMat      = createMat("black",      "#1E1E1E"); // 目・口・ひげの黒
    const noseMat       = createMat("nose",       "#FF6E7F"); // 鼻のピンク
    const eyeShineMat   = new BABYLON.StandardMaterial("eyeShine", scene);
    eyeShineMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    eyeShineMat.emissiveColor = new BABYLON.Color3(0.8, 0.8, 0.8);

    const catRoot = new BABYLON.TransformNode("catRoot", scene);

    // 1. 黄色い丸顔の土台（少し横長でふっくらした楕円球）
    const headRx = 1.28, headRy = 1.12, headRz = 0.98;
    const head = BABYLON.MeshBuilder.CreateSphere("head", {
        diameterX: headRx * 2,
        diameterY: headRy * 2,
        diameterZ: headRz * 2,
        segments: 36
    }, scene);
    head.material = yellowMainMat;
    head.parent = catRoot;

    // 2. 顔の短いふわふわした毛並み（ThinInstance + 円錐メッシュで毛の流れを表現）
    const furBaseMesh = BABYLON.MeshBuilder.CreateCylinder("furTuft", {
        height: 0.16,
        diameterTop: 0,
        diameterBottom: 0.065,
        tessellation: 6
    }, scene);
    // ピボットを根元（底面）に移動
    furBaseMesh.setPivotMatrix(BABYLON.Matrix.Translation(0, 0.08, 0), false);
    furBaseMesh.material = yellowFurMat;
    furBaseMesh.parent = catRoot;

    const furLightMesh = furBaseMesh.clone("furLightTuft");
    furLightMesh.material = yellowLightMat;
    furLightMesh.parent = catRoot;

    const matricesMain = [];
    const matricesLight = [];
    const dummy = new BABYLON.TransformNode("dummy", scene);

    // 黄金角を用いたフィボナッチ球面分布で顔全体に均一かつ自然な毛流れを生成
    const totalFurs = 1350;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < totalFurs; i++) {
        const yNorm = 1 - (i / (totalFurs - 1)) * 2; // 1 (頭頂) ～ -1 (顎)
        const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = goldenAngle * i;

        const nx = Math.cos(theta) * radiusAtY;
        const ny = yNorm;
        const nz = Math.sin(theta) * radiusAtY;

        // 楕円球表面の座標
        const px = nx * headRx;
        const py = ny * headRy;
        const pz = nz * headRz;

        // 目の周り・鼻口周辺（正面中央のパーツ配置エリア）は毛を短く控えめにする
        const isFront = nz < 0; // カメラは -Z 側に配置（正面が -Z）
        const distEyeL = Math.hypot(px + 0.46, py - 0.14);
        const distEyeR = Math.hypot(px - 0.46, py - 0.14);
        const distMuzzle = Math.hypot(px, py + 0.28);

        if (isFront && (distEyeL < 0.24 || distEyeR < 0.24 || distMuzzle < 0.34)) {
            continue;
        }

        // 法線ベクトル（楕円体の勾配）
        const normal = new BABYLON.Vector3(px / (headRx * headRx), py / (headRy * headRy), pz / (headRz * headRz)).normalize();

        // 毛の流れ（Flow）ベクトル：顔の中心（鼻付近）から外側・放射状・やや後ろへ流れる方向
        const flowOut = new BABYLON.Vector3(px * 0.8, py * 0.65 + 0.15, 0.45).normalize();
        // 法線と毛流れをブレンドして寝かせた毛の向きを作る（輪郭部分は外へツンツン立たせる）
        const edgeFactor = Math.abs(nz) < 0.35 ? 0.65 : 0.38;
        const furDir = BABYLON.Vector3.Lerp(flowOut, normal, edgeFactor).normalize();

        // 疑似ランダムな揺らぎ
        const hash = Math.sin(i * 12.9898) * 43758.5453;
        const rand = hash - Math.floor(hash);

        dummy.position.set(px - normal.x * 0.02, py - normal.y * 0.02, pz - normal.z * 0.02);
        const up = new BABYLON.Vector3(0, 1, 0);
        const rotAxis = BABYLON.Vector3.Cross(up, furDir);
        const dot = BABYLON.Vector3.Dot(up, furDir);
        if (rotAxis.lengthSquared() > 0.0001) {
            dummy.rotationQuaternion = BABYLON.Quaternion.RotationAxis(rotAxis.normalize(), Math.acos(Math.max(-1, Math.min(1, dot))));
        }

        const scaleLen = (isFront ? 0.65 : 1.05) * (0.85 + rand * 0.4);
        const scaleWid = 0.85 + rand * 0.35;
        dummy.scaling.set(scaleWid, scaleLen, scaleWid);
        dummy.computeWorldMatrix(true);

        if (i % 3 === 0) {
            matricesLight.push(dummy.getWorldMatrix().clone());
        } else {
            matricesMain.push(dummy.getWorldMatrix().clone());
        }
    }

    // ThinInstance 用バッファ適用
    const applyThinInstances = (mesh, matrices) => {
        if (matrices.length === 0) return;
        const buffer = new Float32Array(matrices.length * 16);
        for (let i = 0; i < matrices.length; i++) {
            matrices[i].copyToArray(buffer, i * 16);
        }
        mesh.thinInstanceSetBuffer("matrix", buffer, 16, true);
    };
    applyThinInstances(furBaseMesh, matricesMain);
    applyThinInstances(furLightMesh, matricesLight);

    // 3. 三角の耳（左右）＋耳のふわふわ毛並み
    const createEar = (side) => { // side: -1 (左), +1 (右)
        const earRoot = new BABYLON.TransformNode("earRoot_" + side, scene);
        earRoot.parent = catRoot;
        earRoot.position.set(side * 0.78, 0.92, -0.05);
        earRoot.rotation.z = -side * 0.36;
        earRoot.rotation.x = 0.12;

        // 外耳（円錐を少し扁平にした丸みのある三角形）
        const outerEar = BABYLON.MeshBuilder.CreateCylinder("outerEar_" + side, {
            height: 0.92,
            diameterTop: 0,
            diameterBottom: 0.86,
            tessellation: 24
        }, scene);
        outerEar.scaling.z = 0.52;
        outerEar.material = yellowMainMat;
        outerEar.parent = earRoot;

        // 内耳（ピンクの三角形を前面に配置して埋まらないようにオフセット）
        const innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar_" + side, {
            height: 0.64,
            diameterTop: 0,
            diameterBottom: 0.56,
            tessellation: 20
        }, scene);
        innerEar.scaling.z = 0.35;
        innerEar.position.set(0, -0.05, -0.11);
        innerEar.rotation.x = -0.06;
        innerEar.material = earInnerMat;
        innerEar.parent = earRoot;

        // 耳の輪郭と表面の細かい毛並み
        const earFurCount = 95;
        for (let i = 0; i < earFurCount; i++) {
            const t = (i / earFurCount);
            const hNorm = Math.pow(t, 0.85); // 0 (根元) ～ 1 (耳先)
            const yLocal = (hNorm - 0.5) * 0.86;
            const currentR = (1 - hNorm) * 0.42;
            const angle = i * 2.39996;

            const ex = Math.cos(angle) * currentR;
            const ez = Math.sin(angle) * currentR * 0.52;

            // ピンクの内耳エリア（正面中央）は避ける
            if (ez < -0.05 && Math.abs(ex) < currentR * 0.62 && hNorm < 0.82) continue;

            const tuft = BABYLON.MeshBuilder.CreateCylinder("earTuft", {
                height: 0.13,
                diameterTop: 0,
                diameterBottom: 0.055,
                tessellation: 5
            }, scene);
            tuft.material = (i % 2 === 0) ? yellowFurMat : yellowLightMat;
            tuft.parent = earRoot;
            tuft.position.set(ex, yLocal, ez);

            // 耳先に向かって上向きに流れる毛並み角度
            const outDir = new BABYLON.Vector3(ex * 1.4, 0.85, ez * 1.4).normalize();
            const q = BABYLON.Quaternion.FromUnitVectorsToRef(new BABYLON.Vector3(0, 1, 0), outDir, new BABYLON.Quaternion());
            tuft.rotationQuaternion = q;
        }
    };
    createEar(-1);
    createEar(1);

    // 4. 額の縞（3本の茶オレンジの縦縞を表面に沿って配置）
    const createForeheadStripe = (offsetX, heightLen, widthScale) => {
        const stripe = BABYLON.MeshBuilder.CreateSphere("stripe", {
            diameterX: 0.13 * widthScale,
            diameterY: heightLen,
            diameterZ: 0.09,
            segments: 16
        }, scene);
        stripe.material = stripeMat;
        stripe.parent = catRoot;

        // 楕円球表面の座標を算出して少し浮かせる
        const py = 0.72;
        const px = offsetX;
        const normFactor = Math.max(0.05, 1 - (px * px) / (headRx * headRx) - (py * py) / (headRy * headRy));
        const pz = -headRz * Math.sqrt(normFactor) - 0.025;

        stripe.position.set(px, py, pz);
        // 額のカーブに合わせて傾ける
        stripe.rotation.x = -0.68;
        stripe.rotation.z = -offsetX * 0.25;
    };
    createForeheadStripe(0, 0.36, 1.15);      // 中央の縞（少し長め）
    createForeheadStripe(-0.23, 0.29, 0.95);  // 左の縞
    createForeheadStripe(0.23, 0.29, 0.95);   // 右の縞

    // 頬のアクセント縞（絵文字の輪郭にある左右2本ずつの縞）
    const createCheekStripe = (side, offsetY, lenScale) => {
        const cStripe = BABYLON.MeshBuilder.CreateSphere("cheekStripe", {
            diameterX: 0.28 * lenScale,
            diameterY: 0.095,
            diameterZ: 0.09,
            segments: 14
        }, scene);
        cStripe.material = stripeMat;
        cStripe.parent = catRoot;

        const py = offsetY;
        const pz = -0.36;
        const normFactor = Math.max(0.05, 1 - (py * py) / (headRy * headRy) - (pz * pz) / (headRz * headRz));
        const px = side * (headRx * Math.sqrt(normFactor) + 0.015);

        cStripe.position.set(px, py, pz);
        cStripe.rotation.y = side * 1.18;
        cStripe.rotation.z = -side * 0.12;
    };
    createCheekStripe(-1, -0.05, 1.0);
    createCheekStripe(-1, -0.24, 0.9);
    createCheekStripe(1, -0.05, 1.0);
    createCheekStripe(1, -0.24, 0.9);

    // 5. 黒い目（表面の曲面に沿って立体的に配置＋小さなキャッチライト）
    const createEye = (side) => {
        const px = side * 0.46;
        const py = 0.14;
        const normFactor = Math.max(0.05, 1 - (px * px) / (headRx * headRx) - (py * py) / (headRy * headRy));
        const pz = -headRz * Math.sqrt(normFactor) - 0.035;

        const eye = BABYLON.MeshBuilder.CreateSphere("eye_" + side, {
            diameterX: 0.23,
            diameterY: 0.30,
            diameterZ: 0.14,
            segments: 24
        }, scene);
        eye.material = blackMat;
        eye.parent = catRoot;
        eye.position.set(px, py, pz);
        eye.rotation.y = -side * 0.34;
        eye.rotation.x = -0.12;

        // 生き生きとした表情を作る小さな白いハイライト
        const shine = BABYLON.MeshBuilder.CreateSphere("eyeShine_" + side, {
            diameter: 0.055,
            segments: 12
        }, scene);
        shine.material = eyeShineMat;
        shine.parent = eye;
        shine.position.set(-0.045, 0.065, -0.058);
    };
    createEye(-1);
    createEye(1);

    // 6. 小さなピンクの鼻（丸みのある逆三角形を楕円球で表現し表面手前に配置）
    const nosePy = -0.13;
    const nosePz = -headRz * Math.sqrt(1 - (nosePy * nosePy) / (headRy * headRy)) - 0.045;

    const nose = BABYLON.MeshBuilder.CreateSphere("nose", {
        diameterX: 0.20,
        diameterY: 0.14,
        diameterZ: 0.12,
        segments: 20
    }, scene);
    nose.material = noseMat;
    nose.parent = catRoot;
    nose.position.set(0, nosePy, nosePz);
    nose.rotation.x = 0.15;

    // 7. ω形の口（Tube メッシュで顔表面のカーブに沿って立体的に浮かせて描画）
    const buildMouthCurve = (side) => { // side: -1 (左のUカーブ), +1 (右のUカーブ)
        const points = [];
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps; // 0 (鼻の下中央) -> 1 (口角外側)
            const x = side * t * 0.25;
            // 鼻の下(-0.18)から下がって(-0.33)、口角(-0.24)へ上がるω曲線
            const y = -0.19 - Math.sin(t * Math.PI * 0.84) * 0.145;
            const normFactor = Math.max(0.05, 1 - (x * x) / (headRx * headRx) - (y * y) / (headRy * headRy));
            const z = -headRz * Math.sqrt(normFactor) - 0.032;
            points.push(new BABYLON.Vector3(x, y, z));
        }
        const tube = BABYLON.MeshBuilder.CreateTube("mouth_" + side, {
            path: points,
            radius: 0.026,
            tessellation: 12,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        tube.material = blackMat;
        tube.parent = catRoot;
    };
    buildMouthCurve(-1);
    buildMouthCurve(1);

    // 鼻と口をつなぐ短い縦線
    const philtrumPoints = [
        new BABYLON.Vector3(0, -0.15, -headRz * Math.sqrt(1 - (0.15 * 0.15) / (headRy * headRy)) - 0.035),
        new BABYLON.Vector3(0, -0.20, -headRz * Math.sqrt(1 - (0.20 * 0.20) / (headRy * headRy)) - 0.035)
    ];
    const philtrum = BABYLON.MeshBuilder.CreateTube("philtrum", {
        path: philtrumPoints,
        radius: 0.024,
        tessellation: 10,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    philtrum.material = blackMat;
    philtrum.parent = catRoot;

    // 8. 左右のひげ（顔の外側まで大きく伸びる3本×左右の立体チューブ）
    const createWhisker = (side, index) => { // index: 0 (上), 1 (中), 2 (下)
        const baseY = -0.14 - index * 0.11;
        const startX = side * 0.82;
        const startNorm = Math.max(0.05, 1 - (startX * startX) / (headRx * headRx) - (baseY * baseY) / (headRy * headRy));
        const startZ = -headRz * Math.sqrt(startNorm) - 0.03;

        const endX = side * (1.72 - index * 0.05);
        const endY = baseY + (0.12 - index * 0.11);
        const endZ = startZ + 0.18;

        const midX = (startX + endX) * 0.5;
        const midY = (startY = baseY + endY) * 0.5 + 0.03;
        const midZ = (startZ + endZ) * 0.5 - 0.04;

        const path = [
            new BABYLON.Vector3(startX, baseY, startZ),
            new BABYLON.Vector3(midX, midY, midZ),
            new BABYLON.Vector3(endX, endY, endZ)
        ];

        const curve = BABYLON.Curve3.CreateQuadraticBezier(path[0], path[1], path[2], 14);
        const whisker = BABYLON.MeshBuilder.CreateTube("whisker_" + side + "_" + index, {
            path: curve.getPoints(),
            radiusFunction: (i, distance) => 0.024 * (1 - distance * 0.35), // 先端に向けて少し細くなる
            tessellation: 10,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        whisker.material = blackMat;
        whisker.parent = catRoot;
    };

    for (let i = 0; i < 3; i++) {
        createWhisker(-1, i);
        createWhisker(1, i);
    }

    dummy.dispose();
    return scene;
};
