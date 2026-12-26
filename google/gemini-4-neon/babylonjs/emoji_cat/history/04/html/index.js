const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.87, 0.91, 0.96, 1.0);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2 - 0.04,
        6.2,
        new BABYLON.Vector3(0, 0.22, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 3.5;
    camera.upperRadiusLimit = 18;
    camera.wheelDeltaPercentage = 0.01;

    const aspect = engine.getAspectRatio(camera) || 1;
    const tanHalfFov = Math.tan(camera.fov / 2);
    const distH = 1.98 / tanHalfFov;
    const distW = 2.68 / (tanHalfFov * aspect);
    camera.radius = Math.max(distH, distW) + 0.85;

    // ローポリの三角形ファセットと陰影を際立たせるライティング
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, -0.3), scene);
    hemiLight.intensity = 0.55;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.99, 0.96);
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.48, 0.58);

    const keyLight = new BABYLON.DirectionalLight("keyLight", new BABYLON.Vector3(0.55, -0.75, 0.65), scene);
    keyLight.intensity = 0.95;
    keyLight.diffuse = new BABYLON.Color3(1.0, 0.98, 0.92);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(-0.7, 0.3, -0.5), scene);
    rimLight.intensity = 0.32;
    rimLight.diffuse = new BABYLON.Color3(0.85, 0.92, 1.0);

    // マテリアル定義（🐱 絵文字の配色）
    const makeMat = (name, hex, specular = 0.18, power = 24) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(specular, specular, specular);
        mat.specularPower = power;
        return mat;
    };

    const yellowMat = makeMat("yellowMat", "#FFC83D", 0.18, 20);
    const earOuterMat = makeMat("earOuterMat", "#F5B82E", 0.16, 20);
    const pinkMat = makeMat("pinkMat", "#F48FB1", 0.15, 24);
    const noseMat = makeMat("noseMat", "#F06292", 0.22, 32);
    const stripeMat = makeMat("stripeMat", "#B06514", 0.14, 18);
    const eyeMat = makeMat("eyeMat", "#1A181D", 0.45, 48);
    const whiteMat = makeMat("whiteMat", "#FFFFFF", 0.2, 16);
    const darkBrownMat = makeMat("darkBrownMat", "#3D2616", 0.14, 20);

    const root = new BABYLON.TransformNode("catFaceRoot", scene);

    // 楕円体の顔サイズ
    const rx = 1.65;
    const ry = 1.42;
    const rz = 1.25;

    // 顔表面（前面 -Z 側）の座標と外側法線を求めるヘルパー
    const getSurfaceInfo = (x, y, offset = 0) => {
        const s = Math.max(0.001, 1 - (x * x) / (rx * rx) - (y * y) / (ry * ry));
        const z = -rz * Math.sqrt(s);
        const normal = new BABYLON.Vector3(
            x / (rx * rx),
            y / (ry * ry),
            z / (rz * rz)
        ).normalize();
        const point = new BABYLON.Vector3(x, y, z).add(normal.scale(offset));
        return { point, normal };
    };

    // 2点間をローポリ多面体円柱でつなぐヘルパー
    const createSegment = (name, p1, p2, rBottom, rTop, tessellation, mat) => {
        const dir = p2.subtract(p1);
        const len = dir.length();
        const mesh = BABYLON.MeshBuilder.CreateCylinder(
            name,
            {
                height: len,
                diameterBottom: rBottom * 2,
                diameterTop: rTop * 2,
                tessellation: tessellation
            },
            scene
        );
        mesh.convertToFlatShadedMesh();
        mesh.material = mat;
        mesh.parent = root;
        mesh.position = BABYLON.Vector3.Center(p1, p2);

        const up = BABYLON.Vector3.Up();
        const nDir = dir.normalize();
        const dot = BABYLON.Scalar.Clamp(BABYLON.Vector3.Dot(up, nDir), -1, 1);
        if (Math.abs(dot) > 0.9999) {
            if (dot < 0) {
                mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(BABYLON.Vector3.Right(), Math.PI);
            }
        } else {
            const axis = BABYLON.Vector3.Cross(up, nDir).normalize();
            mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis, Math.acos(dot));
        }
        return mesh;
    };

    // 1. 黄色い丸顔（大きな三角形の面が見えるローポリ二十面体ベース）
    const head = BABYLON.MeshBuilder.CreateIcoSphere(
        "head",
        { radius: 1, subdivisions: 2, flat: true },
        scene
    );
    head.scaling.set(rx, ry, rz);
    head.material = yellowMat;
    head.parent = root;

    // 2. 三角の耳（左右・円錐は CreateCylinder の diameterTop: 0 で生成）
    [-1, 1].forEach((side) => {
        const suffix = side < 0 ? "L" : "R";
        const ear = BABYLON.MeshBuilder.CreateCylinder(
            "ear_" + suffix,
            {
                diameterTop: 0,
                diameterBottom: 1.18,
                height: 1.38,
                tessellation: 4
            },
            scene
        );
        ear.convertToFlatShadedMesh();
        ear.material = earOuterMat;
        ear.parent = root;
        ear.scaling.set(1.0, 1.0, 0.54);
        ear.position.set(side * 1.04, 1.32, -0.06);
        ear.rotation.set(-0.08, side * 0.16, -side * 0.34);

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(
            "innerEar_" + suffix,
            {
                diameterTop: 0,
                diameterBottom: 0.72,
                height: 0.86,
                tessellation: 4
            },
            scene
        );
        innerEar.convertToFlatShadedMesh();
        innerEar.material = pinkMat;
        innerEar.parent = ear;
        innerEar.scaling.set(0.95, 0.95, 0.58);
        innerEar.position.set(0, -0.08, -0.24);
    });

    // 3. 額の縞（3本・表面に沿って2セグメント折れ線でフィット）
    const stripePaths = [
        [
            [0.0, 0.74],
            [0.0, 1.02],
            [0.0, 1.26]
        ],
        [
            [-0.27, 0.80],
            [-0.33, 1.02],
            [-0.37, 1.20]
        ],
        [
            [0.27, 0.80],
            [0.33, 1.02],
            [0.37, 1.20]
        ]
    ];
    stripePaths.forEach((pts, idx) => {
        for (let i = 0; i < pts.length - 1; i++) {
            const a = getSurfaceInfo(pts[i][0], pts[i][1], 0.045).point;
            const b = getSurfaceInfo(pts[i + 1][0], pts[i + 1][1], 0.045).point;
            const r0 = i === 0 ? 0.072 : 0.062;
            const r1 = i === 0 ? 0.062 : 0.048;
            createSegment(`stripe_${idx}_${i}`, a, b, r0, r1, 4, stripeMat);
        }
    });

    // 4. 黒い目（左右）
    [-1, 1].forEach((side) => {
        const suffix = side < 0 ? "L" : "R";
        const info = getSurfaceInfo(side * 0.56, 0.14, 0.055);
        const eye = BABYLON.MeshBuilder.CreateIcoSphere(
            "eye_" + suffix,
            { radius: 1, subdivisions: 1, flat: true },
            scene
        );
        eye.scaling.set(0.18, 0.23, 0.11);
        eye.position = info.point;
        eye.lookAt(info.point.add(info.normal));
        eye.material = eyeMat;
        eye.parent = root;

        const highlight = BABYLON.MeshBuilder.CreateIcoSphere(
            "eyeHighlight_" + suffix,
            { radius: 0.26, subdivisions: 1, flat: true },
            scene
        );
        highlight.material = whiteMat;
        highlight.parent = eye;
        highlight.position.set(0.28, 0.34, 0.85);
    });

    // 5. 小さな鼻（逆三角形のローポリ円錐）
    const noseInfo = getSurfaceInfo(0, -0.17, 0.065);
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        {
            diameterTop: 0,
            diameterBottom: 0.28,
            height: 0.22,
            tessellation: 4
        },
        scene
    );
    nose.convertToFlatShadedMesh();
    nose.material = noseMat;
    nose.parent = root;
    nose.scaling.set(1.05, 0.88, 0.55);
    nose.position = noseInfo.point;
    nose.rotation.set(0.08, 0, Math.PI);

    // 6. ω形の口（鼻下から左右に広がる猫口を表面に沿って配置）
    const addMouthChain = (namePrefix, coords) => {
        const points = coords.map(([x, y]) => getSurfaceInfo(x, y, 0.055).point);
        for (let i = 0; i < points.length - 1; i++) {
            createSegment(`${namePrefix}_seg_${i}`, points[i], points[i + 1], 0.042, 0.042, 5, darkBrownMat);
        }
        points.forEach((pt, i) => {
            const joint = BABYLON.MeshBuilder.CreateIcoSphere(
                `${namePrefix}_j_${i}`,
                { radius: 0.044, subdivisions: 1, flat: true },
                scene
            );
            joint.position = pt;
            joint.material = darkBrownMat;
            joint.parent = root;
        });
    };

    const noseBottom = getSurfaceInfo(0, -0.23, 0.055).point;
    const mouthCenter = getSurfaceInfo(0, -0.43, 0.055).point;
    createSegment("mouthStem", noseBottom, mouthCenter, 0.04, 0.04, 5, darkBrownMat);

    const rightMouthCoords = [
        [0.0, -0.43],
        [0.14, -0.53],
        [0.31, -0.51],
        [0.45, -0.39]
    ];
    addMouthChain("mouthR", rightMouthCoords);
    addMouthChain("mouthL", rightMouthCoords.map(([x, y]) => [-x, y]));

    // 7. 左右のひげ（各3本・頬の表面から外側に伸びる先細り多面体）
    const whiskerSpecs = [
        { base: [1.22, -0.02], tip: [2.36, 0.14, -0.66] },
        { base: [1.26, -0.22], tip: [2.48, -0.22, -0.60] },
        { base: [1.18, -0.42], tip: [2.30, -0.58, -0.60] }
    ];
    [-1, 1].forEach((side) => {
        const suffix = side < 0 ? "L" : "R";
        whiskerSpecs.forEach((w, idx) => {
            const pStart = getSurfaceInfo(side * w.base[0], w.base[1], 0.02).point;
            const pEnd = new BABYLON.Vector3(side * w.tip[0], w.tip[1], w.tip[2]);
            createSegment(`whisker_${suffix}_${idx}`, pStart, pEnd, 0.042, 0.022, 4, darkBrownMat);
        });
    });

    return scene;
};
