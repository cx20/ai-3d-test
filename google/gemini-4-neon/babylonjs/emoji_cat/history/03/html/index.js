const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.95, 0.96, 0.98, 1);

    const VOXEL = 0.2;
    const BOX_SIZE = VOXEL * 0.975;

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2 - 0.04,
        7.5,
        new BABYLON.Vector3(0, 0.45, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.wheelPrecision = 40;
    camera.lowerRadiusLimit = 4.5;
    camera.upperRadiusLimit = 18;

    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.2, 1, -0.4), scene);
    hemiLight.intensity = 0.85;
    hemiLight.groundColor = new BABYLON.Color3(0.55, 0.5, 0.45);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.5, -0.7, 1.0), scene);
    dirLight.intensity = 0.65;

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.5, -0.3, -1.0), scene);
    rimLight.intensity = 0.25;

    const palette = {
        yellow: new BABYLON.Color3(1.0, 0.8, 0.2),
        earPink: new BABYLON.Color3(0.96, 0.56, 0.69),
        stripe: new BABYLON.Color3(0.72, 0.42, 0.08),
        black: new BABYLON.Color3(0.13, 0.13, 0.15),
        white: new BABYLON.Color3(0.98, 0.98, 0.98),
        nose: new BABYLON.Color3(0.91, 0.42, 0.54)
    };

    const root = new BABYLON.TransformNode("catVoxelRoot", scene);
    const grid = new Map();

    const keyOf = (x, y, z) => `${x},${y},${z}`;
    const setVoxel = (x, y, z, color) => {
        grid.set(keyOf(x, y, z), { x, y, z, color });
    };
    const hasVoxel = (x, y, z) => grid.has(keyOf(x, y, z));

    const getFrontZ = (x, y) => {
        for (let z = -10; z <= 10; z++) {
            if (hasVoxel(x, y, z)) return z;
        }
        return -5;
    };

    const getTopY = (x, z) => {
        for (let y = 12; y >= -10; y--) {
            if (hasVoxel(x, y, z)) return y;
        }
        return null;
    };

    // 1. 黄色い丸顔（ほっぺが少し膨らんだ猫顔の楕円球）
    for (let y = -8; y <= 8; y++) {
        const cheekBoost = 0.65 * Math.exp(-Math.pow((y + 1.5) / 3.2, 2));
        const rx = 9.0 + cheekBoost - (y > 2 ? (y - 2) * 0.12 : 0);
        const ry = 7.8;
        const rz = 6.5;

        for (let x = -10; x <= 10; x++) {
            for (let z = -7; z <= 7; z++) {
                const dist = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (z * z) / (rz * rz);
                if (dist <= 1.0) {
                    setVoxel(x, y, z, "yellow");
                }
            }
        }
    }

    // 2. 三角の耳（外側は黄色、内側はピンク）
    const earRows = [
        { y: 5, minX: 4, maxX: 9, minZ: -2, maxZ: 2, pinkMinX: 0, pinkMaxX: -1 },
        { y: 6, minX: 4, maxX: 9, minZ: -2, maxZ: 2, pinkMinX: 0, pinkMaxX: -1 },
        { y: 7, minX: 4, maxX: 9, minZ: -2, maxZ: 2, pinkMinX: 5, pinkMaxX: 8 },
        { y: 8, minX: 5, maxX: 9, minZ: -2, maxZ: 2, pinkMinX: 6, pinkMaxX: 8 },
        { y: 9, minX: 5, maxX: 9, minZ: -2, maxZ: 1, pinkMinX: 6, pinkMaxX: 8 },
        { y: 10, minX: 6, maxX: 9, minZ: -1, maxZ: 1, pinkMinX: 7, pinkMaxX: 8 },
        { y: 11, minX: 7, maxX: 9, minZ: -1, maxZ: 1, pinkMinX: 8, pinkMaxX: 8 },
        { y: 12, minX: 7, maxX: 8, minZ: -1, maxZ: 0, pinkMinX: 0, pinkMaxX: -1 },
        { y: 13, minX: 8, maxX: 8, minZ: -1, maxZ: 0, pinkMinX: 0, pinkMaxX: -1 }
    ];

    for (const side of [-1, 1]) {
        for (const row of earRows) {
            for (let ix = row.minX; ix <= row.maxX; ix++) {
                for (let z = row.minZ; z <= row.maxZ; z++) {
                    const isInnerPink = z === row.minZ && ix >= row.pinkMinX && ix <= row.pinkMaxX;
                    setVoxel(side * ix, row.y, z, isInnerPink ? "earPink" : "yellow");
                }
            }
        }
    }

    // 3. 額の3本縞（表面から頭頂へ沿わせる）
    const foreheadStripes = [
        { x: 0, minY: 4, maxY: 8 },
        { x: -2, minY: 5, maxY: 8 },
        { x: 2, minY: 5, maxY: 8 }
    ];
    for (const st of foreheadStripes) {
        for (let y = st.minY; y <= st.maxY; y++) {
            const z = getFrontZ(st.x, y);
            if (hasVoxel(st.x, y, z)) {
                setVoxel(st.x, y, z, "stripe");
            }
        }
        for (let z = -3; z <= 1; z++) {
            const topY = getTopY(st.x, z);
            if (topY !== null && topY >= 6) {
                setVoxel(st.x, topY, z, "stripe");
            }
        }
    }

    // 頬の左右の小さな縞（表面に沿って配置）
    for (const side of [-1, 1]) {
        for (const y of [0, -2]) {
            for (let z = -3; z <= 0; z++) {
                for (let ix = 10; ix >= 7; ix--) {
                    if (hasVoxel(side * ix, y, z)) {
                        setVoxel(side * ix, y, z, "stripe");
                        break;
                    }
                }
            }
        }
    }

    // 顔パーツの基準となる前面Zを事前に記録
    const frontZMap = new Map();
    for (let x = -10; x <= 10; x++) {
        for (let y = -8; y <= 8; y++) {
            frontZMap.set(`${x},${y}`, getFrontZ(x, y));
        }
    }
    const surfaceFront = (x, y) => frontZMap.get(`${x},${y}`) ?? -5;

    // 4. 黒い目（表面に沿って1ブロック手前に配置、白いハイライト付き）
    for (const side of [-1, 1]) {
        const eyeXs = side < 0 ? [-5, -4] : [4, 5];
        for (const x of eyeXs) {
            for (let y = 0; y <= 2; y++) {
                const isHighlight = y === 2 && x === eyeXs[1];
                setVoxel(x, y, surfaceFront(x, y) - 1, isHighlight ? "white" : "black");
            }
        }
    }

    // 5. 小さな鼻（逆三角形のピンクブロック）
    const noseCoords = [
        [-1, -1], [0, -1], [1, -1],
        [0, -2]
    ];
    for (const [x, y] of noseCoords) {
        setVoxel(x, y, surfaceFront(x, y) - 1, "nose");
    }

    // 6. ω形の口（表面に沿って配置）
    const mouthCoords = [
        [0, -3],
        [-1, -4], [-2, -4], [-3, -3],
        [1, -4], [2, -4], [3, -3]
    ];
    for (const [x, y] of mouthCoords) {
        setVoxel(x, y, surfaceFront(x, y) - 1, "black");
    }

    // 7. 左右のひげ（各3本、頬の表面から外側へ）
    const whiskerDefs = [
        [
            { ix: 9, y: 0 }, { ix: 10, y: 0 }, { ix: 11, y: 1 }, { ix: 12, y: 1 }, { ix: 13, y: 1 }
        ],
        [
            { ix: 9, y: -2 }, { ix: 10, y: -2 }, { ix: 11, y: -2 }, { ix: 12, y: -2 }, { ix: 13, y: -2 }
        ],
        [
            { ix: 9, y: -4 }, { ix: 10, y: -4 }, { ix: 11, y: -5 }, { ix: 12, y: -5 }, { ix: 13, y: -5 }
        ]
    ];
    for (const side of [-1, 1]) {
        for (const whisker of whiskerDefs) {
            const baseZ = Math.min(surfaceFront(side * 8, whisker[0].y), -2);
            for (const seg of whisker) {
                setVoxel(side * seg.ix, seg.y, baseZ, "black");
            }
        }
    }

    // 目地から背景が透けないよう内部コアを配置
    const coreMat = new BABYLON.StandardMaterial("coreMat", scene);
    coreMat.diffuseColor = palette.yellow;
    coreMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    const core = BABYLON.MeshBuilder.CreateBox("innerCore", {
        width: 10 * VOXEL,
        height: 8 * VOXEL,
        depth: 7 * VOXEL
    }, scene);
    core.material = coreMat;
    core.parent = root;

    // 色ごとの原型ボックスを作成し、可視ボクセルのみインスタンス配置
    const prototypes = {};
    for (const [name, color] of Object.entries(palette)) {
        const mat = new BABYLON.StandardMaterial(`mat_${name}`, scene);
        mat.diffuseColor = color;
        mat.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);

        const box = BABYLON.MeshBuilder.CreateBox(`proto_${name}`, { size: BOX_SIZE }, scene);
        box.material = mat;
        box.isVisible = false;
        prototypes[name] = box;
    }

    const dirs = [
        [1, 0, 0], [-1, 0, 0],
        [0, 1, 0], [0, -1, 0],
        [0, 0, 1], [0, 0, -1]
    ];

    let idx = 0;
    for (const v of grid.values()) {
        let occluded = true;
        for (const [dx, dy, dz] of dirs) {
            if (!hasVoxel(v.x + dx, v.y + dy, v.z + dz)) {
                occluded = false;
                break;
            }
        }
        if (occluded) continue;

        const inst = prototypes[v.color].createInstance(`v_${idx++}`);
        inst.position.set(v.x * VOXEL, v.y * VOXEL, v.z * VOXEL);
        inst.parent = root;
    }

    return scene;
};
