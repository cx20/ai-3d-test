const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1.0);

    // 正面から耳とひげの先まで大きく収まるカメラ設定
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.08,
        16.5,
        new BABYLON.Vector3(0, 0.4, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 6;
    camera.upperRadiusLimit = 40;

    // 立体感を際立たせるライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0.4), scene);
    hemiLight.intensity = 0.85;
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.42, 0.35);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.4, -0.8, 0.8), scene);
    dirLight.position = new BABYLON.Vector3(8, 14, -12);
    dirLight.intensity = 0.55;

    // マテリアル生成ヘルパー
    const createMat = (name, hex) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);
        return mat;
    };

    const mats = {
        yellow: createMat("yellow", "#FFCC4D"),     // 絵文字のメインイエロー
        yellowDark: createMat("yellowDark", "#F4B427"), // 輪郭・陰影用イエロー
        earInner: createMat("earInner", "#F4900C"),   // 耳の内側オレンジ
        stripe: createMat("stripe", "#D97706"),       // 額の縞・ひげのブラウンオレンジ
        black: createMat("black", "#292F33"),         // 目・口のダークチャコール
        eyeShine: createMat("eyeShine", "#FFFFFF"),   // 目のハイライト
        nose: createMat("nose", "#EA596E")            // ピンクの鼻
    };

    const voxelSize = 0.5;
    const catRoot = new BABYLON.TransformNode("catVoxelRoot", scene);

    // ボクセル配置関数（グリッド座標 (gx, gy, gz) に小さな立方体を積む）
    const addVoxel = (gx, gy, gz, mat) => {
        const box = BABYLON.MeshBuilder.CreateBox(
            `v_${gx}_${gy}_${gz}`,
            { size: voxelSize * 0.96 }, // わずかな隙間でブロック感を強調
            scene
        );
        box.position.set(gx * voxelSize, gy * voxelSize, gz * voxelSize);
        box.material = mat;
        box.parent = catRoot;
        return box;
    };

    // 1. 黄色い丸顔（ボリュームのある層状ボクセル構造）
    // z = -2（最前面）から z = 2（後頭部）まで厚みを変えて丸みを表現
    for (let y = -6; y <= 6; y++) {
        for (let x = -7; x <= 7; x++) {
            // 楕円方程式で丸顔の輪郭を判定（横幅7, 縦幅6）
            const normDist = (x * x) / (7.2 * 7.2) + (y * y) / (6.2 * 6.2);

            if (normDist <= 1.0) {
                // 中央層 (z = -1, 0, 1)
                addVoxel(x, y, 0, mats.yellow);
                if (normDist <= 0.88) {
                    addVoxel(x, y, -1, mats.yellow);
                    addVoxel(x, y, 1, mats.yellowDark);
                }
                // 前面と背面の膨らみ層 (z = -2, 2)
                if (normDist <= 0.68) {
                    addVoxel(x, y, -2, mats.yellow);
                    addVoxel(x, y, 2, mats.yellowDark);
                }
            }
        }
    }

    // 顔の前面表面のZ座標を取得するヘルパー（パーツが埋まらないように外側に配置するため）
    const getFrontSurfaceZ = (x, y) => {
        const normDist = (x * x) / (7.2 * 7.2) + (y * y) / (6.2 * 6.2);
        if (normDist <= 0.68) return -3; // z=-2 の手前
        if (normDist <= 0.88) return -2; // z=-1 の手前
        return -1;                       // z=0 の手前
    };

    // 2. 三角の耳（左右対称の階段状ピラミッドボクセル）
    [-1, 1].forEach((side) => {
        // 耳の土台から先端まで (y = 5 ～ 10)
        const earLayers = [
            { y: 5, xMin: 2, xMax: 6, innerMin: 3, innerMax: 5 },
            { y: 6, xMin: 2, xMax: 6, innerMin: 3, innerMax: 5 },
            { y: 7, xMin: 3, xMax: 6, innerMin: 4, innerMax: 5 },
            { y: 8, xMin: 3, xMax: 5, innerMin: 4, innerMax: 4 },
            { y: 9, xMin: 4, xMax: 5, innerMin: -1, innerMax: -1 },
            { y: 10, xMin: 4, xMax: 4, innerMin: -1, innerMax: -1 }
        ];

        earLayers.forEach((layer) => {
            for (let ix = layer.xMin; ix <= layer.xMax; ix++) {
                const gx = ix * side;
                const isInner = ix >= layer.innerMin && ix <= layer.innerMax;

                // 耳の厚み (z = -1, 0, 1)
                addVoxel(gx, layer.y, -1, isInner ? mats.earInner : mats.yellow);
                addVoxel(gx, layer.y, 0, mats.yellow);
                if (layer.y <= 8) {
                    addVoxel(gx, layer.y, 1, mats.yellowDark);
                }
            }
        });
    });

    // 3. 額の縞（3本の縦縞を表面に沿って配置）
    const stripeColumns = [-2, 0, 2];
    stripeColumns.forEach((sx) => {
        const yEnd = sx === 0 ? 5 : 4; // 中央の縞を少し長く
        for (let sy = 3; sy <= yEnd; sy++) {
            const fz = getFrontSurfaceZ(sx, sy);
            addVoxel(sx, sy, fz, mats.stripe);
        }
    });

    // 4. 黒い目（角ばったブロック表現＋白いハイライト）
    [-1, 1].forEach((side) => {
        const eyeCoords = [
            { dx: 2, dy: 1 }, { dx: 3, dy: 1 },
            { dx: 2, dy: 0 }, { dx: 3, dy: 0 },
            { dx: 2, dy: -1 }, { dx: 3, dy: -1 }
        ];
        eyeCoords.forEach((pt) => {
            const gx = pt.dx * side;
            const gy = pt.dy;
            const fz = getFrontSurfaceZ(gx, gy);
            // 内側上の1ブロックを白ハイライトにして生き生きとした表情に
            const isHighlight = (pt.dx === 2 && pt.dy === 1);
            addVoxel(gx, gy, fz, isHighlight ? mats.eyeShine : mats.black);
        });
    });

    // 5. 小さな鼻（逆三角形風のピンクブロック、さらに1段手前に突出）
    const noseCoords = [
        { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
        { x: 0, y: -2 }
    ];
    noseCoords.forEach((pt) => {
        const fz = getFrontSurfaceZ(pt.x, pt.y);
        addVoxel(pt.x, pt.y, fz, mats.nose);
    });

    // 6. ω形の口（鼻の下から左右にカーブするボクセルライン）
    const mouthCoords = [
        { x: 0, y: -3 },
        { x: -1, y: -4 }, { x: 1, y: -4 },
        { x: -2, y: -4 }, { x: 2, y: -4 },
        { x: -3, y: -3 }, { x: 3, y: -3 }
    ];
    mouthCoords.forEach((pt) => {
        const fz = getFrontSurfaceZ(pt.x, pt.y);
        addVoxel(pt.x, pt.y, fz, mats.black);
    });

    // 7. 左右のひげ（頬から外側へ大きく張り出す上下2本ずつ）
    [-1, 1].forEach((side) => {
        // 上のひげ（少し上向きに広がる）
        const upperWhisker = [
            { dx: 6, dy: -1 },
            { dx: 7, dy: -1 },
            { dx: 8, dy: 0 },
            { dx: 9, dy: 0 }
        ];
        upperWhisker.forEach((pt) => {
            const gx = pt.dx * side;
            const fz = Math.min(-2, getFrontSurfaceZ(gx, pt.dy));
            addVoxel(gx, pt.dy, fz, mats.stripe);
        });

        // 下のひげ（少し下向きに広がる）
        const lowerWhisker = [
            { dx: 6, dy: -3 },
            { dx: 7, dy: -3 },
            { dx: 8, dy: -4 },
            { dx: 9, dy: -4 }
        ];
        lowerWhisker.forEach((pt) => {
            const gx = pt.dx * side;
            const fz = Math.min(-2, getFrontSurfaceZ(gx, pt.dy));
            addVoxel(gx, pt.dy, fz, mats.stripe);
        });
    });

    return scene;
};
