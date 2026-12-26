function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.96, 0.94, 0.89, 1.0);

    // 正面から耳とひげの先まで大きく収めるカメラ設定
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2.08,
        5.1,
        new BABYLON.Vector3(0, 0.12, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.8;
    camera.upperRadiusLimit = 10.0;
    camera.wheelDeltaPercentage = 0.02;

    // 柔らかいスタジオライティング（毛糸の凹凸陰影を際立たせる）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0.4), scene);
    hemiLight.intensity = 0.85;
    hemiLight.groundColor = new BABYLON.Color3(0.45, 0.35, 0.25);

    const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-0.4, -0.7, 0.8), scene);
    dirLight.position = new BABYLON.Vector3(2, 4, -4);
    dirLight.intensity = 0.75;

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.5, 0.4, -0.7), scene);
    rimLight.intensity = 0.35;

    // あみぐるみ用マテリアル群（光沢を抑えたマットな毛糸の質感）
    function createYarnMaterial(name, hexColor) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hexColor);
        mat.specularColor = new BABYLON.Color3(0.08, 0.07, 0.06);
        mat.specularPower = 8;
        return mat;
    }

    const yellowYarnMat = createYarnMaterial("yellowYarn", "#FFCC4D");
    const orangeStripeMat = createYarnMaterial("orangeStripe", "#E8871E");
    const innerEarMat = createYarnMaterial("innerEar", "#F49080");
    const blackYarnMat = createYarnMaterial("blackYarn", "#292F33");
    const nosePinkMat = createYarnMaterial("nosePink", "#EA596E");
    const cheekMat = createYarnMaterial("cheekYarn", "#FFB347");

    // 全体のルートノード
    const catRoot = new BABYLON.TransformNode("catRoot", scene);

    // 顔の楕円体パラメータ（少し横長の丸顔）
    const rx = 1.25;
    const ry = 1.12;
    const rz = 1.02;

    // 1. 芯となるベース頭部（編み目の隙間から背景が透けないようにする）
    const coreHead = BABYLON.MeshBuilder.CreateSphere("coreHead", {
        diameterX: rx * 1.94,
        diameterY: ry * 1.94,
        diameterZ: rz * 1.94,
        segments: 24
    }, scene);
    coreHead.material = yellowYarnMat;
    coreHead.parent = catRoot;

    // 2. 顔一面に立体的な毛糸の編み目（V字型のこま編み粒）を規則的に並べる
    const stitchRoot = new BABYLON.TransformNode("stitchRoot", scene);
    stitchRoot.parent = catRoot;

    // 編み目1粒のマスターメッシュ（V字の左脚・右脚を合体させたカプセル粒）
    const leftLeg = BABYLON.MeshBuilder.CreateCapsule("leftLeg", {
        radius: 0.036,
        height: 0.115,
        tessellation: 8,
        subdivisions: 2
    }, scene);
    leftLeg.position.set(-0.022, 0, 0);
    leftLeg.rotation.z = 0.24;

    const rightLeg = BABYLON.MeshBuilder.CreateCapsule("rightLeg", {
        radius: 0.036,
        height: 0.115,
        tessellation: 8,
        subdivisions: 2
    }, scene);
    rightLeg.position.set(0.022, 0, 0);
    rightLeg.rotation.z = -0.24;

    const masterStitch = BABYLON.Mesh.MergeMeshes([leftLeg, rightLeg], true, true, undefined, false, false);
    masterStitch.name = "masterStitch";
    masterStitch.material = yellowYarnMat;
    masterStitch.isVisible = false;

    // 額の縞模様のマスターメッシュ（同じ編み目形状で色違い）
    const masterOrangeStitch = masterStitch.clone("masterOrangeStitch");
    masterOrangeStitch.material = orangeStripeMat;
    masterOrangeStitch.isVisible = false;

    // 緯度・経度に沿って編み目をびっしり配置（あみぐるみの段編み表現）
    const numRows = 26;
    let stitchCount = 0;

    for (let r = 1; r < numRows; r++) {
        const v = r / numRows;
        const phi = v * Math.PI; // 0 (頭頂) ～ PI (あご底)
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);

        // 緯度に応じた円周長から編み目数を決定
        const ringRadius = Math.sqrt((rx * sinPhi) * (rx * sinPhi) + (rz * sinPhi) * (rz * sinPhi)) * 0.72;
        const circumference = 2 * Math.PI * ringRadius;
        const numCols = Math.max(8, Math.round(circumference / 0.115));
        const rowOffset = (r % 2) * (Math.PI / numCols); // 段ごとに半目ずらす

        for (let c = 0; c < numCols; c++) {
            const theta = (c / numCols) * Math.PI * 2 + rowOffset;
            const nx = sinPhi * Math.cos(theta);
            const ny = cosPhi;
            const nz = sinPhi * Math.sin(theta);

            // 楕円体表面の座標
            const px = rx * nx;
            const py = ry * ny;
            const pz = rz * nz;

            // 外向き法線ベクトル
            const normal = new BABYLON.Vector3(nx / rx, ny / ry, nz / rz).normalize();

            // 額の3本縞（トラ柄）の領域判定（正面側 nz < -0.35 かつ 額の高さ）
            let isForeheadStripe = false;
            if (nz < -0.35 && py > 0.42 && py < 0.96) {
                const absX = Math.abs(px);
                // 中央の縞（短め）と左右の縞（少し長め）
                if (absX < 0.085 && py > 0.52 && py < 0.94) {
                    isForeheadStripe = true;
                } else if (absX > 0.18 && absX < 0.34 && py > 0.46 && py < 0.90) {
                    isForeheadStripe = true;
                }
            }

            const inst = (isForeheadStripe ? masterOrangeStitch : masterStitch).createInstance("st_" + stitchCount++);
            inst.position.set(px, py, pz);

            // 編み目が表面に沿って上向き（頭頂方向）に揃うよう姿勢を計算
            const upRef = Math.abs(normal.y) > 0.95 ? new BABYLON.Vector3(0, 0, -1) : BABYLON.Axis.Y;
            const tangentX = BABYLON.Vector3.Cross(upRef, normal).normalize();
            const tangentY = BABYLON.Vector3.Cross(normal, tangentX).normalize();

            const rotMatrix = BABYLON.Matrix.Identity();
            BABYLON.Matrix.FromXYZAxesToRef(tangentX, tangentY, normal, rotMatrix);
            inst.rotationQuaternion = BABYLON.Quaternion.FromRotationMatrix(rotMatrix);

            // 微妙なサイズのゆらぎで手編み感を演出
            const jitter = 0.96 + ((stitchCount * 7) % 9) * 0.01;
            inst.scaling.set(jitter, jitter, jitter);
            inst.parent = stitchRoot;
        }
    }

    // 頭頂とあご底の絞り目（輪の作り目・絞り止め）
    [-1, 1].forEach((dir, idx) => {
        const cap = BABYLON.MeshBuilder.CreateTorus("poleCap_" + idx, {
            diameter: 0.12,
            thickness: 0.055,
            tessellation: 16
        }, scene);
        cap.position.set(0, dir * ry, 0);
        cap.material = yellowYarnMat;
        cap.parent = stitchRoot;
    });

    // 表面座標＋法線オフセットを計算するヘルパー（パーツが埋まらないように配置）
    function getSurfacePlacement(uX, uY, surfaceOffset) {
        const zSq = Math.max(0.01, 1 - (uX * uX) / (rx * rx) - (uY * uY) / (ry * ry));
        const z = -rz * Math.sqrt(zSq); // カメラが -Z 側なので正面は -Z
        const normal = new BABYLON.Vector3(uX / (rx * rx), uY / (ry * ry), z / (rz * rz)).normalize();
        const pos = new BABYLON.Vector3(uX, uY, z).add(normal.scale(surfaceOffset));
        return { pos, normal };
    }

    // 3. 三角の耳（MeshBuilder.CreateCylinder の diameterTop: 0 で円錐を作成＋毛糸の段リング）
    [-1, 1].forEach((side) => {
        const earGroup = new BABYLON.TransformNode("earGroup_" + side, scene);
        earGroup.parent = catRoot;
        earGroup.position.set(side * 0.78, 0.94, -0.04);
        earGroup.rotation.z = -side * 0.42;
        earGroup.rotation.x = -0.08;

        // 外耳（黄色の毛糸円錐・少し扁平にして猫耳らしい三角形に）
        const outerEar = BABYLON.MeshBuilder.CreateCylinder("outerEar_" + side, {
            height: 0.86,
            diameterTop: 0,
            diameterBottom: 0.82,
            tessellation: 24
        }, scene);
        outerEar.scaling.set(1.0, 1.0, 0.56);
        outerEar.material = yellowYarnMat;
        outerEar.parent = earGroup;

        // 耳の編み目段（トーラスを積み重ねてあみぐるみの段を表現）
        const earRings = 6;
        for (let i = 0; i < earRings; i++) {
            const t = (i + 0.5) / earRings;
            const yPos = -0.38 + t * 0.74;
            const ringDiam = 0.80 * (1 - t * 0.86);
            const ring = BABYLON.MeshBuilder.CreateTorus("earRing_" + side + "_" + i, {
                diameter: ringDiam,
                thickness: 0.068,
                tessellation: 24
            }, scene);
            ring.position.set(0, yPos, 0);
            ring.scaling.set(1.0, 1.15, 0.58);
            ring.material = yellowYarnMat;
            ring.parent = earGroup;
        }

        // 耳先端の丸み（編み終わり）
        const earTip = BABYLON.MeshBuilder.CreateSphere("earTip_" + side, {
            diameter: 0.12,
            segments: 12
        }, scene);
        earTip.position.set(0, 0.41, 0);
        earTip.material = yellowYarnMat;
        earTip.parent = earGroup;

        // 内耳（ピンクのフェルト/毛糸パーツを前面に配置）
        const innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar_" + side, {
            height: 0.56,
            diameterTop: 0,
            diameterBottom: 0.50,
            tessellation: 20
        }, scene);
        innerEar.position.set(0, -0.05, -0.14);
        innerEar.rotation.x = 0.16;
        innerEar.scaling.set(1.0, 1.0, 0.35);
        innerEar.material = innerEarMat;
        innerEar.parent = earGroup;

        // 内耳の縁取り毛糸コード
        const innerRim = BABYLON.MeshBuilder.CreateTorus("innerRim_" + side, {
            diameter: 0.36,
            thickness: 0.042,
            tessellation: 20
        }, scene);
        innerRim.position.set(0, -0.14, -0.16);
        innerRim.rotation.x = Math.PI / 2 + 0.16;
        innerRim.scaling.set(1.0, 1.35, 0.45);
        innerRim.material = innerEarMat;
        innerRim.parent = earGroup;
    });

    // 4. 黒い目（絵文字らしい縦長の丸いボタン・毛糸刺繍風）
    [-1, 1].forEach((side) => {
        const eyePlacement = getSurfacePlacement(side * 0.44, 0.14, 0.055);
        const eye = BABYLON.MeshBuilder.CreateSphere("eye_" + side, {
            diameterX: 0.21,
            diameterY: 0.31,
            diameterZ: 0.14,
            segments: 20
        }, scene);
        eye.position = eyePlacement.pos;
        eye.lookAt(eyePlacement.pos.add(eyePlacement.normal));
        eye.material = blackYarnMat;
        eye.parent = catRoot;
    });

    // 5. 小さな鼻（丸みのある逆三角形・ピンク色の毛糸刺繍）
    const nosePlacement = getSurfacePlacement(0, -0.13, 0.062);
    const noseGroup = new BABYLON.TransformNode("noseGroup", scene);
    noseGroup.position = nosePlacement.pos;
    noseGroup.lookAt(nosePlacement.pos.add(nosePlacement.normal));
    noseGroup.parent = catRoot;

    // 逆向きの円錐ベース（diameterTop: 0）＋丸みカプセルでふっくらした猫鼻を表現
    const noseCone = BABYLON.MeshBuilder.CreateCylinder("noseCone", {
        height: 0.13,
        diameterTop: 0,
        diameterBottom: 0.17,
        tessellation: 18
    }, scene);
    noseCone.rotation.z = Math.PI; // 頂点を下向きに
    noseCone.scaling.set(1.0, 1.0, 0.65);
    noseCone.material = nosePinkMat;
    noseCone.parent = noseGroup;

    const noseTopBar = BABYLON.MeshBuilder.CreateCapsule("noseTopBar", {
        radius: 0.042,
        height: 0.17,
        tessellation: 12
    }, scene);
    noseTopBar.rotation.z = Math.PI / 2;
    noseTopBar.position.set(0, 0.045, 0.01);
    noseTopBar.material = nosePinkMat;
    noseTopBar.parent = noseGroup;

    // 6. ω形の口（黒毛糸のコードで左右のカーブを立体的に表現）
    [-1, 1].forEach((side) => {
        const mouthPoints = [];
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps; // 0 (鼻の下中央) -> 1 (口角の外側)
            const x = side * (t * 0.25);
            // ωの丸いU字カーブ（中央から下がり、底を通って外へ跳ねる）
            const y = -0.20 - Math.sin(t * Math.PI * 0.85) * 0.14;
            const placement = getSurfacePlacement(x, y, 0.052);
            mouthPoints.push(placement.pos);
        }

        const mouthTube = BABYLON.MeshBuilder.CreateTube("mouthTube_" + side, {
            path: mouthPoints,
            radius: 0.032,
            tessellation: 12,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        mouthTube.material = blackYarnMat;
        mouthTube.parent = catRoot;
    });

    // 鼻と口をつなぐ縦の短い糸
    const philtrumPoints = [
        getSurfacePlacement(0, -0.17, 0.052).pos,
        getSurfacePlacement(0, -0.22, 0.052).pos
    ];
    const philtrum = BABYLON.MeshBuilder.CreateTube("philtrum", {
        path: philtrumPoints,
        radius: 0.028,
        tessellation: 10,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    philtrum.material = blackYarnMat;
    philtrum.parent = catRoot;

    // 7. 左右のひげ（上下2本ずつ、頬の表面から外側へピンと伸びる太めの黒毛糸）
    [-1, 1].forEach((side) => {
        const whiskerConfigs = [
            { startX: 0.82, startY: -0.08, endX: 1.56, endY: 0.05, endZ: -0.34 },
            { startX: 0.80, startY: -0.26, endX: 1.52, endY: -0.31, endZ: -0.32 }
        ];

        whiskerConfigs.forEach((cfg, idx) => {
            const p0 = getSurfacePlacement(side * cfg.startX, cfg.startY, 0.048).pos;
            const p2 = new BABYLON.Vector3(side * cfg.endX, cfg.endY, cfg.endZ);
            // 中間点に少しカーブと前面への膨らみを持たせる
            const p1 = BABYLON.Vector3.Lerp(p0, p2, 0.5);
            p1.y += 0.025;
            p1.z -= 0.05;

            const whiskerCurve = BABYLON.Curve3.CreateQuadraticBezier(p0, p1, p2, 14);
            const whisker = BABYLON.MeshBuilder.CreateTube("whisker_" + side + "_" + idx, {
                path: whiskerCurve.getPoints(),
                radius: 0.028,
                tessellation: 10,
                cap: BABYLON.Mesh.CAP_ALL
            }, scene);
            whisker.material = blackYarnMat;
            whisker.parent = catRoot;

            // ひげの付け根の結び目（表面から自然に生えている表現）
            const knot = BABYLON.MeshBuilder.CreateSphere("whiskerKnot_" + side + "_" + idx, {
                diameter: 0.075,
                segments: 10
            }, scene);
            knot.position = p0;
            knot.material = blackYarnMat;
            knot.parent = catRoot;
        });
    });

    return scene;
}
