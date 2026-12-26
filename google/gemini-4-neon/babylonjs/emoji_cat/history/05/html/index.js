const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.94, 0.90, 1.0);

    // 正面(-Z側)から耳とひげの先まで大きく収まるカメラ設定
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2 - 0.05,
        7.0,
        new BABYLON.Vector3(0, 0.25, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.6;
    camera.upperRadiusLimit = 14.0;
    camera.wheelPrecision = 30;
    camera.minZ = 0.1;

    // あみぐるみの凹凸がくっきり出るライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, -0.3), scene);
    hemiLight.intensity = 0.72;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.99, 0.96);
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.38, 0.30);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(0.45, -0.75, 0.65), scene);
    dirLight.intensity = 0.85;
    dirLight.diffuse = new BABYLON.Color3(1.0, 0.97, 0.90);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(-0.6, -0.3, -0.8), scene);
    rimLight.intensity = 0.35;
    rimLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.88);

    // 決定的な擬似乱数（毛糸の自然な明暗ムラ用）
    let seed = 42;
    const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };

    // マテリアル生成ヘルパー
    const makeYarnMat = (name, r, g, b) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = new BABYLON.Color3(r, g, b);
        mat.specularColor = new BABYLON.Color3(0.08, 0.07, 0.05);
        mat.specularPower = 8;
        return mat;
    };

    // 配色（絵文字 🐱 ベース）
    const COL_YELLOW = new BABYLON.Color3(0.97, 0.77, 0.21);
    const COL_STRIPE = new BABYLON.Color3(0.68, 0.37, 0.09);
    const COL_EAR_PINK = new BABYLON.Color3(0.95, 0.56, 0.64);
    const COL_NOSE_PINK = new BABYLON.Color3(0.93, 0.42, 0.53);
    const COL_DARK = new BABYLON.Color3(0.15, 0.11, 0.09);

    const headRoot = new BABYLON.TransformNode("catHeadRoot", scene);

    // 頭の基本楕円体サイズ
    const RX = 1.65;
    const RY = 1.48;
    const RZ = 1.38;

    // 楕円体表面の点と法線を求める関数
    const getHeadSurface = (x, y, offset = 0) => {
        const nx2 = (x * x) / (RX * RX);
        const ny2 = (y * y) / (RY * RY);
        const rem = Math.max(0.0001, 1.0 - nx2 - ny2);
        const z = -RZ * Math.sqrt(rem);
        const normal = new BABYLON.Vector3(x / (RX * RX), y / (RY * RY), z / (RZ * RZ)).normalize();
        const pos = new BABYLON.Vector3(x, y, z).add(normal.scale(offset));
        return { pos, normal };
    };

    // 編み目の隙間から見える内側の芯（やや濃い黄色で陰影を強調）
    const headCore = BABYLON.MeshBuilder.CreateSphere(
        "headCore",
        { diameterX: RX * 1.94, diameterY: RY * 1.94, diameterZ: RZ * 1.94, segments: 24 },
        scene
    );
    headCore.material = makeYarnMat("headCoreMat", 0.80, 0.58, 0.11);
    headCore.parent = headRoot;

    // ThinInstance 用データ配列（すべての毛糸ステッチをまとめて高速描画）
    const matrices = [];
    const colors = [];

    const pushStitch = (pos, axisX, axisY, axisZ, sx, sy, sz, baseCol, jitter = 0.05) => {
        const j = 1.0 + (rand() - 0.5) * jitter;
        const m = BABYLON.Matrix.FromValues(
            axisX.x * sx, axisX.y * sx, axisX.z * sx, 0,
            axisY.x * sy, axisY.y * sy, axisY.z * sy, 0,
            axisZ.x * sz, axisZ.y * sz, axisZ.z * sz, 0,
            pos.x, pos.y, pos.z, 1
        );
        matrices.push(...m.m);
        colors.push(
            Math.min(1, baseCol.r * j),
            Math.min(1, baseCol.g * j),
            Math.min(1, baseCol.b * j),
            1.0
        );
    };

    // V字細編み（左ループ＋右ループ）を1目配置する関数
    const addVStitch = (pos, tangent, bitangent, normal, scale, baseCol) => {
        // det = +1 を保つ正規直交基底 (axisX = -tangent, axisY = bitangent, axisZ = normal)
        const ax = tangent.scale(-1);
        const ay = bitangent;
        const az = normal;
        const tilt = 0.42;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        const sep = 0.048 * scale;

        // 左ループ
        const pL = pos.add(tangent.scale(-sep)).add(normal.scale(0.015 * scale));
        const rxL = ax.scale(c).add(ay.scale(s));
        const ryL = ax.scale(-s).add(ay.scale(c));
        pushStitch(pL, rxL, ryL, az, 0.95 * scale, 1.05 * scale, 0.92 * scale, baseCol, 0.06);

        // 右ループ
        const pR = pos.add(tangent.scale(sep)).add(normal.scale(0.015 * scale));
        const rxR = ax.scale(c).add(ay.scale(-s));
        const ryR = ax.scale(s).add(ay.scale(c));
        pushStitch(pR, rxR, ryR, az, 0.95 * scale, 1.05 * scale, 0.92 * scale, baseCol, 0.06);
    };

    // 顔表面の縞模様判定（額の3本縞＋頬の左右2本縞）
    const isStripeArea = (x, y, z) => {
        // 額の縦縞 3本（前面上部）
        if (z < -0.15 && y > 0.62 && y < 1.38) {
            if (Math.abs(x) < 0.105) return true;
            if (y > 0.68 && y < 1.30 && Math.abs(Math.abs(x) - 0.39) < 0.095) return true;
        }
        // 頬の横縞 左右各2本
        if (Math.abs(x) > 1.15 && z < 0.35 && z > -1.05) {
            if (Math.abs(y + 0.04) < 0.085) return true;
            if (Math.abs(y + 0.34) < 0.085) return true;
        }
        return false;
    };

    // 1. 頭一面のあみぐるみ編み目を緯線リング状に敷き詰める
    const rows = 20;
    for (let r = 1; r < rows; r++) {
        const phi = -Math.PI / 2 + (r / rows) * Math.PI;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        const count = Math.max(8, Math.round(34 * cosP));
        const phaseOffset = (r % 2) * (Math.PI / count);

        for (let i = 0; i < count; i++) {
            const theta = (i / count) * Math.PI * 2 + phaseOffset;
            const cosT = Math.cos(theta);
            const sinT = Math.sin(theta);

            const x = RX * cosP * cosT;
            const y = RY * sinP;
            const z = RZ * cosP * sinT;

            const normal = new BABYLON.Vector3(x / (RX * RX), y / (RY * RY), z / (RZ * RZ)).normalize();
            const rawT = new BABYLON.Vector3(-RX * sinT, 0, RZ * cosT).normalize();
            const bitangent = BABYLON.Vector3.Cross(rawT, normal).normalize();
            const tangent = BABYLON.Vector3.Cross(normal, bitangent).normalize();

            const stripe = isStripeArea(x, y, z);
            const outOffset = stripe ? 0.045 : 0.02;
            const pos = new BABYLON.Vector3(x, y, z).add(normal.scale(outOffset));
            addVStitch(pos, tangent, bitangent, normal, stripe ? 1.06 : 1.02, stripe ? COL_STRIPE : COL_YELLOW);
        }
    }

    // 頭頂部・顎下のマジックリング（中心の丸い編み目）
    for (const sign of [1, -1]) {
        const capCount = 6;
        for (let i = 0; i < capCount; i++) {
            const a = (i / capCount) * Math.PI * 2;
            const rad = 0.14;
            const x = Math.cos(a) * rad;
            const z = Math.sin(a) * rad;
            const y = sign * (RY + 0.02);
            const normal = new BABYLON.Vector3(0, sign, 0);
            const tangent = new BABYLON.Vector3(-Math.sin(a), 0, Math.cos(a));
            const bitangent = BABYLON.Vector3.Cross(tangent, normal).normalize();
            addVStitch(new BABYLON.Vector3(x, y, z), tangent, bitangent, normal, 0.92, COL_YELLOW);
        }
    }

    // 2. 三角の耳（円錐は CreateCylinder の diameterTop: 0 で構築＋表面にあみぐるみ編み目）
    const earCoreMat = makeYarnMat("earCoreMat", 0.80, 0.58, 0.11);
    const earInnerMat = makeYarnMat("earInnerMat", 0.86, 0.45, 0.54);

    for (const side of [-1, 1]) {
        const earNode = new BABYLON.TransformNode(`ear_${side}`, scene);
        earNode.parent = headRoot;
        earNode.position = new BABYLON.Vector3(side * 1.04, 1.32, 0.02);
        earNode.rotation = new BABYLON.Vector3(0.06, side * 0.14, -side * 0.34);

        const earHeight = 1.28;
        const earBaseR = 0.60;
        const earFlatZ = 0.62;

        // 外側の三角耳の芯（diameterTop: 0 の円錐）
        const earCone = BABYLON.MeshBuilder.CreateCylinder(
            `earCone_${side}`,
            { height: earHeight, diameterTop: 0, diameterBottom: earBaseR * 2, tessellation: 20 },
            scene
        );
        earCone.scaling = new BABYLON.Vector3(1.0, 1.0, earFlatZ);
        earCone.material = earCoreMat;
        earCone.parent = earNode;

        // 耳の先端を丸くする毛糸ポンポン
        const earTip = BABYLON.MeshBuilder.CreateSphere(`earTip_${side}`, { diameter: 0.20, segments: 10 }, scene);
        earTip.position = new BABYLON.Vector3(0, earHeight * 0.48, 0);
        earTip.material = makeYarnMat(`earTipMat_${side}`, COL_YELLOW.r, COL_YELLOW.g, COL_YELLOW.b);
        earTip.parent = earNode;

        // 内側のピンク三角（diameterTop: 0 の円錐を薄くして前面に配置）
        const innerCone = BABYLON.MeshBuilder.CreateCylinder(
            `earInner_${side}`,
            { height: earHeight * 0.72, diameterTop: 0, diameterBottom: earBaseR * 1.25, tessellation: 18 },
            scene
        );
        innerCone.position = new BABYLON.Vector3(0, -0.06, -0.17);
        innerCone.scaling = new BABYLON.Vector3(1.0, 1.0, 0.36);
        innerCone.material = earInnerMat;
        innerCone.parent = earNode;

        // 耳のワールド行列を計算して編み目をぐるぐる巻く
        earNode.computeWorldMatrix(true);
        const earWorld = earNode.getWorldMatrix();

        const earRows = 7;
        for (let er = 0; er < earRows; er++) {
            const t = (er + 0.45) / earRows;
            const ly = -earHeight * 0.48 + t * earHeight * 0.92;
            const rad = earBaseR * (1.0 - t * 0.88);
            const stCount = Math.max(5, Math.round(18 * (1.0 - t * 0.75)));

            for (let j = 0; j < stCount; j++) {
                const ang = (j / stCount) * Math.PI * 2 + (er % 2) * (Math.PI / stCount);
                const lx = Math.cos(ang) * rad;
                const lz = Math.sin(ang) * rad * earFlatZ;

                // 内側ピンク領域の判定（前面かつ中央寄り）
                const isInnerPink = lz < -rad * earFlatZ * 0.35 && Math.abs(lx) < rad * 0.68 && t < 0.78;
                const outPush = isInnerPink ? 0.045 : 0.025;

                const localPos = new BABYLON.Vector3(lx, ly, lz);
                const localNorm = new BABYLON.Vector3(
                    Math.cos(ang),
                    earBaseR / earHeight,
                    Math.sin(ang) / earFlatZ
                ).normalize();
                const localTan = new BABYLON.Vector3(-Math.sin(ang), 0, Math.cos(ang) * earFlatZ).normalize();
                const localBitan = BABYLON.Vector3.Cross(localTan, localNorm).normalize();

                const wPos = BABYLON.Vector3.TransformCoordinates(localPos.add(localNorm.scale(outPush)), earWorld);
                const wNorm = BABYLON.Vector3.TransformNormal(localNorm, earWorld).normalize();
                const wTan = BABYLON.Vector3.TransformNormal(localTan, earWorld).normalize();
                const wBitan = BABYLON.Vector3.TransformNormal(localBitan, earWorld).normalize();

                addVStitch(wPos, wTan, wBitan, wNorm, 0.84, isInnerPink ? COL_EAR_PINK : COL_YELLOW);
            }
        }
    }

    // 編み目ベースメッシュを作成し ThinInstance で一括描画
    const stitchProto = BABYLON.MeshBuilder.CreateSphere(
        "yarnStitchProto",
        { diameterX: 0.145, diameterY: 0.235, diameterZ: 0.125, segments: 6 },
        scene
    );
    stitchProto.material = makeYarnMat("stitchMat", 1, 1, 1);
    stitchProto.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
    stitchProto.thinInstanceSetBuffer("color", new Float32Array(colors), 4, true);
    stitchProto.parent = headRoot;

    // 3. 額の縞をさらにくっきり立体的に（表面に沿う太い毛糸コード）
    const stripeMat = makeYarnMat("stripeTubeMat", COL_STRIPE.r, COL_STRIPE.g, COL_STRIPE.b);
    const addSurfaceStripe = (name, pts2D, radius) => {
        const path = pts2D.map(([x, y]) => getHeadSurface(x, y, 0.105).pos);
        const tube = BABYLON.MeshBuilder.CreateTube(name, { path, radius, tessellation: 10, cap: BABYLON.Mesh.CAP_ALL }, scene);
        tube.material = stripeMat;
        tube.parent = headRoot;
    };

    // 額の3本縞
    addSurfaceStripe("foreheadCenter", [[0, 0.68], [0, 0.90], [0, 1.12], [0, 1.30]], 0.068);
    addSurfaceStripe("foreheadLeft", [[-0.36, 0.72], [-0.38, 0.92], [-0.41, 1.12], [-0.43, 1.24]], 0.058);
    addSurfaceStripe("foreheadRight", [[0.36, 0.72], [0.38, 0.92], [0.41, 1.12], [0.43, 1.24]], 0.058);

    // 4. 黒い目（ツヤのあるさし目風＋立体ハイライト）
    const eyeMat = new BABYLON.StandardMaterial("eyeMat", scene);
    eyeMat.diffuseColor = new BABYLON.Color3(0.06, 0.06, 0.08);
    eyeMat.specularColor = new BABYLON.Color3(0.95, 0.95, 0.95);
    eyeMat.specularPower = 72;

    const highlightMat = new BABYLON.StandardMaterial("highlightMat", scene);
    highlightMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    highlightMat.emissiveColor = new BABYLON.Color3(0.65, 0.65, 0.65);

    for (const side of [-1, 1]) {
        const { pos, normal } = getHeadSurface(side * 0.56, 0.18, 0.085);
        const eyeNode = new BABYLON.TransformNode(`eyeNode_${side}`, scene);
        eyeNode.position = pos;
        eyeNode.lookAt(pos.add(normal));
        eyeNode.parent = headRoot;

        const eye = BABYLON.MeshBuilder.CreateSphere(
            `eye_${side}`,
            { diameterX: 0.34, diameterY: 0.39, diameterZ: 0.24, segments: 18 },
            scene
        );
        eye.material = eyeMat;
        eye.parent = eyeNode;

        // 立体ハイライト（大・小）
        const hl1 = BABYLON.MeshBuilder.CreateSphere(`hl1_${side}`, { diameter: 0.085, segments: 10 }, scene);
        hl1.position = new BABYLON.Vector3(0.055, 0.075, 0.095);
        hl1.material = highlightMat;
        hl1.parent = eyeNode;

        const hl2 = BABYLON.MeshBuilder.CreateSphere(`hl2_${side}`, { diameter: 0.042, segments: 8 }, scene);
        hl2.position = new BABYLON.Vector3(-0.045, -0.065, 0.102);
        hl2.material = highlightMat;
        hl2.parent = eyeNode;
    }

    // 5. 小さな鼻（丸みのあるピンクの逆三角形）
    const noseMat = makeYarnMat("noseMat", COL_NOSE_PINK.r, COL_NOSE_PINK.g, COL_NOSE_PINK.b);
    const noseSurface = getHeadSurface(0, -0.14, 0.125);
    const noseNode = new BABYLON.TransformNode("noseNode", scene);
    noseNode.position = noseSurface.pos;
    noseNode.lookAt(noseSurface.pos.add(noseSurface.normal));
    noseNode.parent = headRoot;

    // 逆向きの円錐（diameterTop: 0）と丸みのある上辺で可愛い逆三角鼻を構成
    const noseCone = BABYLON.MeshBuilder.CreateCylinder(
        "noseCone",
        { height: 0.18, diameterTop: 0, diameterBottom: 0.24, tessellation: 16 },
        scene
    );
    noseCone.rotation.z = Math.PI;
    noseCone.scaling = new BABYLON.Vector3(1.15, 0.9, 0.58);
    noseCone.material = noseMat;
    noseCone.parent = noseNode;

    const noseTop = BABYLON.MeshBuilder.CreateSphere(
        "noseTop",
        { diameterX: 0.27, diameterY: 0.13, diameterZ: 0.15, segments: 14 },
        scene
    );
    noseTop.position = new BABYLON.Vector3(0, 0.055, 0.005);
    noseTop.material = noseMat;
    noseTop.parent = noseNode;

    // 6. ω形の口（表面に沿って浮かぶ太い毛糸ステッチ）
    const darkYarnMat = makeYarnMat("darkYarnMat", COL_DARK.r, COL_DARK.g, COL_DARK.b);

    // 鼻の下の短い縦線
    const philtrumPath = [0, 0.33, 0.66, 1.0].map((t) =>
        getHeadSurface(0, -0.21 - t * 0.16, 0.125).pos
    );
    const philtrum = BABYLON.MeshBuilder.CreateTube(
        "philtrum",
        { path: philtrumPath, radius: 0.044, tessellation: 10, cap: BABYLON.Mesh.CAP_ALL },
        scene
    );
    philtrum.material = darkYarnMat;
    philtrum.parent = headRoot;

    // ωの左右の弧
    for (const side of [-1, 1]) {
        const arcPath = [];
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const ang = Math.PI * t;
            const x = side * (0.0 + t * 0.44);
            const y = -0.37 - Math.sin(ang) * 0.16 + t * 0.04;
            arcPath.push(getHeadSurface(x, y, 0.125).pos);
        }
        const mouthArc = BABYLON.MeshBuilder.CreateTube(
            `mouthArc_${side}`,
            { path: arcPath, radius: 0.045, tessellation: 10, cap: BABYLON.Mesh.CAP_ALL },
            scene
        );
        mouthArc.material = darkYarnMat;
        mouthArc.parent = headRoot;
    }

    // 7. 左右のひげ（各2本、頬の表面から外側へ伸びる太い毛糸風）
    const whiskerConfigs = [
        { yStart: -0.14, yEnd: -0.05, zEndOffset: -0.12, lengthX: 2.38 },
        { yStart: -0.36, yEnd: -0.46, zEndOffset: -0.08, lengthX: 2.34 }
    ];

    for (const side of [-1, 1]) {
        whiskerConfigs.forEach((cfg, idx) => {
            const start = getHeadSurface(side * 1.18, cfg.yStart, 0.09).pos;
            const mid = new BABYLON.Vector3(
                side * ((1.18 + cfg.lengthX) * 0.52),
                (cfg.yStart + cfg.yEnd) * 0.5 + 0.02,
                start.z + cfg.zEndOffset * 0.45
            );
            const end = new BABYLON.Vector3(
                side * cfg.lengthX,
                cfg.yEnd,
                start.z + cfg.zEndOffset
            );

            const curve = BABYLON.Curve3.CreateQuadraticBezier(start, mid, end, 12);
            const whisker = BABYLON.MeshBuilder.CreateTube(
                `whisker_${side}_${idx}`,
                { path: curve.getPoints(), radius: 0.036, tessellation: 10, cap: BABYLON.Mesh.CAP_ALL },
                scene
            );
            whisker.material = darkYarnMat;
            whisker.parent = headRoot;
        });
    }

    return scene;
};
