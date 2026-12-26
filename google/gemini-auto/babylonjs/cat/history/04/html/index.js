const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.015, 0.022, 0.048, 1.0);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.02, 0.03, 0.065);
    scene.fogDensity = 0.018;

    // 1. カメラ（正方形画面で横向きに歩く黒猫が大きく映える構図）
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI * 0.455,
        4.35,
        new BABYLON.Vector3(-0.08, 1.08, 0),
        scene
    );
    camera.fov = 0.62;
    camera.lowerRadiusLimit = 2.4;
    camera.upperRadiusLimit = 10.5;
    camera.upperBetaLimit = Math.PI * 0.49;
    camera.attachControl(canvas, true);

    // 2. マテリアル定義（すべてコード生成）
    // 黒猫の毛皮（PBRで艶とリムの反射を表現）
    const furMat = new BABYLON.PBRMaterial("furMat", scene);
    furMat.albedoColor = new BABYLON.Color3(0.022, 0.024, 0.034);
    furMat.metallic = 0.08;
    furMat.roughness = 0.46;
    furMat.sheen.isEnabled = true;
    furMat.sheen.intensity = 0.85;
    furMat.sheen.color = new BABYLON.Color3(0.32, 0.44, 0.68);
    furMat.sheen.roughness = 0.35;

    // 耳の内側・鼻・肉球
    const innerEarMat = new BABYLON.PBRMaterial("innerEarMat", scene);
    innerEarMat.albedoColor = new BABYLON.Color3(0.16, 0.11, 0.14);
    innerEarMat.roughness = 0.7;

    const noseMat = new BABYLON.PBRMaterial("noseMat", scene);
    noseMat.albedoColor = new BABYLON.Color3(0.09, 0.07, 0.08);
    noseMat.roughness = 0.25;

    // 金色の目（自己発光＋艶）
    const eyeMat = new BABYLON.PBRMaterial("eyeMat", scene);
    eyeMat.albedoColor = new BABYLON.Color3(0.95, 0.68, 0.08);
    eyeMat.emissiveColor = new BABYLON.Color3(0.92, 0.62, 0.05);
    eyeMat.emissiveIntensity = 1.45;
    eyeMat.roughness = 0.08;
    eyeMat.metallic = 0.1;

    const pupilMat = new BABYLON.StandardMaterial("pupilMat", scene);
    pupilMat.diffuseColor = new BABYLON.Color3(0.01, 0.01, 0.01);
    pupilMat.specularColor = new BABYLON.Color3(0, 0, 0);

    const eyeHighlightMat = new BABYLON.StandardMaterial("eyeHighlightMat", scene);
    eyeHighlightMat.emissiveColor = new BABYLON.Color3(1, 0.98, 0.9);
    eyeHighlightMat.disableLighting = true;

    // ひげ
    const whiskerMat = new BABYLON.StandardMaterial("whiskerMat", scene);
    whiskerMat.diffuseColor = new BABYLON.Color3(0.55, 0.6, 0.7);
    whiskerMat.emissiveColor = new BABYLON.Color3(0.18, 0.22, 0.3);

    // 塀・瓦・背景の屋根
    const wallPlasterMat = new BABYLON.PBRMaterial("wallPlasterMat", scene);
    wallPlasterMat.albedoColor = new BABYLON.Color3(0.18, 0.19, 0.23);
    wallPlasterMat.roughness = 0.88;

    const tileMat = new BABYLON.PBRMaterial("tileMat", scene);
    tileMat.albedoColor = new BABYLON.Color3(0.07, 0.08, 0.11);
    tileMat.metallic = 0.12;
    tileMat.roughness = 0.42;

    const roofBgMat = new BABYLON.PBRMaterial("roofBgMat", scene);
    roofBgMat.albedoColor = new BABYLON.Color3(0.04, 0.05, 0.08);
    roofBgMat.roughness = 0.78;

    const moonMat = new BABYLON.StandardMaterial("moonMat", scene);
    moonMat.emissiveColor = new BABYLON.Color3(1.0, 0.96, 0.84);
    moonMat.disableLighting = true;

    // 3. 照明設計（満月の逆光リムライト＋夜空の環境光＋接地影）
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0, 1, 0), scene);
    hemiLight.intensity = 0.38;
    hemiLight.diffuse = new BABYLON.Color3(0.32, 0.44, 0.72);
    hemiLight.groundColor = new BABYLON.Color3(0.06, 0.07, 0.11);

    // 月からのメイン逆光（輪郭を銀青色に縁取り、接地影を落とす）
    const moonDirLight = new BABYLON.DirectionalLight("moonDirLight", new BABYLON.Vector3(0.35, -0.78, -0.52), scene);
    moonDirLight.position = new BABYLON.Vector3(-4, 9, 6);
    moonDirLight.intensity = 2.6;
    moonDirLight.diffuse = new BABYLON.Color3(0.78, 0.86, 1.0);
    moonDirLight.specular = new BABYLON.Color3(0.95, 0.98, 1.0);

    // カメラ側からごく弱い補助光（黒潰れ防止・顔の表情確認用）
    const fillLight = new BABYLON.PointLight("fillLight", new BABYLON.Vector3(-2.2, 1.6, -2.8), scene);
    fillLight.intensity = 1.3;
    fillLight.diffuse = new BABYLON.Color3(0.35, 0.45, 0.68);

    const shadowGenerator = new BABYLON.ShadowGenerator(1024, moonDirLight);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
    shadowGenerator.bias = 0.002;
    shadowGenerator.normalBias = 0.02;

    // 4. 背景（満月・夜空の星・瓦屋根）
    const moon = BABYLON.MeshBuilder.CreateSphere("moon", { diameter: 3.4, segments: 32 }, scene);
    moon.position = new BABYLON.Vector3(-2.5, 4.4, 14.5);
    moon.material = moonMat;

    // 満月のハロー（半透明の球を2層重ねて空気感を表現）
    const haloMat1 = new BABYLON.StandardMaterial("halo1", scene);
    haloMat1.emissiveColor = new BABYLON.Color3(0.45, 0.55, 0.8);
    haloMat1.alpha = 0.14;
    haloMat1.disableLighting = true;
    const moonHalo1 = BABYLON.MeshBuilder.CreateSphere("moonHalo1", { diameter: 4.5, segments: 24 }, scene);
    moonHalo1.position = moon.position.clone();
    moonHalo1.material = haloMat1;

    const haloMat2 = new BABYLON.StandardMaterial("halo2", scene);
    haloMat2.emissiveColor = new BABYLON.Color3(0.25, 0.35, 0.6);
    haloMat2.alpha = 0.07;
    haloMat2.disableLighting = true;
    const moonHalo2 = BABYLON.MeshBuilder.CreateSphere("moonHalo2", { diameter: 6.2, segments: 24 }, scene);
    moonHalo2.position = moon.position.clone();
    moonHalo2.material = haloMat2;

    // 星空（コード生成の小さな発光球）
    const starMat = new BABYLON.StandardMaterial("starMat", scene);
    starMat.emissiveColor = new BABYLON.Color3(0.85, 0.9, 1.0);
    starMat.disableLighting = true;
    for (let i = 0; i < 65; i++) {
        const star = BABYLON.MeshBuilder.CreateSphere("star" + i, { diameter: 0.05 + (i % 3) * 0.025, segments: 6 }, scene);
        const angle = (i * 1.37) % Math.PI;
        const dist = 16 + (i % 7) * 1.5;
        star.position = new BABYLON.Vector3(
            Math.cos(angle) * dist * 1.3,
            1.5 + Math.abs(Math.sin(i * 0.73)) * 9.5,
            8 + Math.sin(angle) * dist * 0.7
        );
        star.material = starMat;
    }

    // 奥に見える日本家屋の屋根シルエット
    const createRoof = (x, y, z, width, depth, height) => {
        const roofGroup = new BABYLON.TransformNode("roofGroup", scene);
        roofGroup.position = new BABYLON.Vector3(x, y, z);

        // 屋根の三角柱（CreateCylinder の diameterTop: 0 で三角形断面を作り横倒し）
        const roofBody = BABYLON.MeshBuilder.CreateCylinder("roofBody", {
            height: width,
            diameterTop: 0,
            diameterBottom: depth,
            tessellation: 4
        }, scene);
        roofBody.rotation.z = Math.PI / 2;
        roofBody.rotation.y = Math.PI / 4;
        roofBody.scaling = new BABYLON.Vector3(height / (depth * 0.5), 1, 1);
        roofBody.material = roofBgMat;
        roofBody.parent = roofGroup;

        // 棟瓦
        const ridge = BABYLON.MeshBuilder.CreateBox("ridge", { width: width * 1.02, height: 0.14, depth: 0.22 }, scene);
        ridge.position.y = height * 0.48;
        ridge.material = tileMat;
        ridge.parent = roofGroup;

        // 瓦の畝（うね）
        const ribCount = Math.floor(width / 0.35);
        for (let i = 0; i <= ribCount; i++) {
            const rx = -width / 2 + i * (width / ribCount);
            const rib = BABYLON.MeshBuilder.CreateBox("rib" + i, { width: 0.06, height: 0.06, depth: depth * 0.76 }, scene);
            rib.position = new BABYLON.Vector3(rx, height * 0.22, -depth * 0.16);
            rib.rotation.x = Math.atan2(height, depth * 0.5);
            rib.material = tileMat;
            rib.parent = roofGroup;
        }
        return roofGroup;
    };

    createRoof(-3.8, -0.4, 7.5, 6.8, 3.8, 1.5);
    createRoof(3.4, -0.8, 8.8, 7.5, 4.2, 1.7);
    createRoof(0.2, -1.3, 11.2, 9.0, 4.5, 1.8);

    // 5. 手前の塀（猫が歩く瓦葺きの塀）
    const wallGroup = new BABYLON.TransformNode("wallGroup", scene);
    const wallBase = BABYLON.MeshBuilder.CreateBox("wallBase", { width: 14, height: 1.4, depth: 0.72 }, scene);
    wallBase.position = new BABYLON.Vector3(0, -0.7, 0);
    wallBase.material = wallPlasterMat;
    wallBase.receiveShadows = true;
    wallBase.parent = wallGroup;

    // 塀の笠木（瓦屋根状のトップ）
    const copingBase = BABYLON.MeshBuilder.CreateBox("copingBase", { width: 14.2, height: 0.1, depth: 0.92 }, scene);
    copingBase.position = new BABYLON.Vector3(0, 0.04, 0);
    copingBase.material = tileMat;
    copingBase.receiveShadows = true;
    copingBase.parent = wallGroup;

    // 塀の上の丸瓦（並んだ瓦の凹凸）
    for (let i = -24; i <= 24; i++) {
        const tile = BABYLON.MeshBuilder.CreateCylinder("wallTile" + i, {
            height: 0.94,
            diameter: 0.16,
            tessellation: 12
        }, scene);
        tile.rotation.x = Math.PI / 2;
        tile.position = new BABYLON.Vector3(i * 0.28, 0.08, 0);
        tile.material = tileMat;
        tile.receiveShadows = true;
        tile.parent = wallGroup;
    }

    // 塀の表面の控えめな横桟（建築的ディテール）
    const beam = BABYLON.MeshBuilder.CreateBox("wallBeam", { width: 14.04, height: 0.08, depth: 0.76 }, scene);
    beam.position = new BABYLON.Vector3(0, -0.25, 0);
    beam.material = tileMat;
    beam.parent = wallGroup;

    // 6. 黒猫の構築（-X方向：左向きに歩く姿勢）
    const catRoot = new BABYLON.TransformNode("catRoot", scene);
    catRoot.position = new BABYLON.Vector3(0.05, 0.15, 0);

    const registerCatMesh = (mesh) => {
        mesh.material = furMat;
        shadowGenerator.addShadowCaster(mesh);
        return mesh;
    };

    // 接地影を強調するソフトな接地コンタクトシャドウ（塀の上面 y=0.16 付近）
    const contactShadowMat = new BABYLON.StandardMaterial("contactShadowMat", scene);
    contactShadowMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    contactShadowMat.specularColor = new BABYLON.Color3(0, 0, 0);
    contactShadowMat.alpha = 0.42;

    const createContactShadow = (name, rx, rz) => {
        const disc = BABYLON.MeshBuilder.CreateDisc(name, { radius: 1, tessellation: 20 }, scene);
        disc.rotation.x = Math.PI / 2;
        disc.scaling = new BABYLON.Vector3(rx, rz, 1);
        disc.position.y = 0.162;
        disc.material = contactShadowMat;
        return disc;
    };
    const bodyShadow = createContactShadow("bodyShadow", 0.72, 0.24);
    const pawShadows = [
        createContactShadow("pawShadowFL", 0.11, 0.08),
        createContactShadow("pawShadowFR", 0.11, 0.08),
        createContactShadow("pawShadowBL", 0.12, 0.08),
        createContactShadow("pawShadowBR", 0.12, 0.08)
    ];

    // 胴体（胸・腹部・腰を滑らかに繋いで猫らしい流線形に）
    const spineNode = new BABYLON.TransformNode("spineNode", scene);
    spineNode.position = new BABYLON.Vector3(0, 0.68, 0);
    spineNode.parent = catRoot;

    // 胸部（少し厚みがありしなやか）
    const chest = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("chest", { diameter: 0.56, segments: 24 }, scene));
    chest.scaling = new BABYLON.Vector3(1.15, 0.96, 0.82);
    chest.position = new BABYLON.Vector3(-0.34, -0.02, 0);
    chest.parent = spineNode;

    // 胴中央（やや引き締まったウエストライン）
    const torsoMid = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("torsoMid", {
        height: 0.76,
        diameterTop: 0.48,
        diameterBottom: 0.52,
        tessellation: 24
    }, scene));
    torsoMid.rotation.z = Math.PI / 2;
    torsoMid.scaling = new BABYLON.Vector3(0.95, 1, 0.8);
    torsoMid.position = new BABYLON.Vector3(0.02, 0.02, 0);
    torsoMid.parent = spineNode;

    // 腰・骨盤（歩くときに少し高く丸みを帯びる）
    const pelvis = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("pelvis", { diameter: 0.54, segments: 24 }, scene));
    pelvis.scaling = new BABYLON.Vector3(1.12, 1.02, 0.84);
    pelvis.position = new BABYLON.Vector3(0.42, 0.04, 0);
    pelvis.parent = spineNode;

    // 毛並みの立体感（背中・胸・頬・尾の付け根に繊細な毛束の房を配置）
    const addFurTufts = (parent, count, radiusX, radiusY, radiusZ, scaleBase, dirSignX) => {
        for (let i = 0; i < count; i++) {
            const t = i / Math.max(1, count - 1);
            const tuft = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("tuft_" + parent.name + "_" + i, {
                height: 0.11 * scaleBase,
                diameterTop: 0,
                diameterBottom: 0.045 * scaleBase,
                tessellation: 6
            }, scene));
            const angle = (t - 0.5) * 1.4;
            tuft.position = new BABYLON.Vector3(
                Math.sin(angle) * radiusX,
                Math.cos(angle) * radiusY,
                ((i % 2 === 0 ? 1 : -1) * 0.35 + Math.sin(i * 2.1) * 0.4) * radiusZ
            );
            tuft.rotation.z = -Math.PI * 0.38 * dirSignX - angle * 0.35;
            tuft.rotation.x = ((i % 2 === 0) ? 0.18 : -0.18);
            tuft.parent = parent;
        }
    };
    addFurTufts(torsoMid, 12, 0.02, 0.24, 0.16, 1.0, 1);
    addFurTufts(chest, 7, 0.24, 0.12, 0.16, 0.9, -1);

    // 首と頭部（横向きで歩きつつ、顔は少しカメラ側へ傾けて金色の両目が見える角度に）
    const neckNode = new BABYLON.TransformNode("neckNode", scene);
    neckNode.position = new BABYLON.Vector3(-0.52, 0.14, 0);
    neckNode.parent = spineNode;

    const neck = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("neck", {
        height: 0.36,
        diameterTop: 0.31,
        diameterBottom: 0.42,
        tessellation: 20
    }, scene));
    neck.rotation.z = 0.48;
    neck.position = new BABYLON.Vector3(-0.08, 0.12, 0);
    neck.parent = neckNode;

    const headNode = new BABYLON.TransformNode("headNode", scene);
    headNode.position = new BABYLON.Vector3(-0.18, 0.28, 0);
    // カメラ側（-Z）へ少し顔を向け、表情と両目がしっかり見えるようにする
    headNode.rotation.y = -0.46;
    headNode.rotation.z = -0.06;
    headNode.parent = neckNode;

    // 頭蓋（丸みのある猫の頭）
    const cranium = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("cranium", { diameter: 0.44, segments: 24 }, scene));
    cranium.scaling = new BABYLON.Vector3(1.04, 0.94, 1.02);
    cranium.parent = headNode;

    // 頬のふくらみ（左右）
    [-1, 1].forEach((side) => {
        const cheek = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("cheek_" + side, { diameter: 0.22, segments: 16 }, scene));
        cheek.scaling = new BABYLON.Vector3(0.95, 0.85, 1.05);
        cheek.position = new BABYLON.Vector3(-0.1, -0.055, side * 0.115);
        cheek.parent = headNode;

        // 頬の飾り毛（円錐: diameterTop: 0）
        const cheekTuft = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("cheekTuft_" + side, {
            height: 0.12,
            diameterTop: 0,
            diameterBottom: 0.055,
            tessellation: 6
        }, scene));
        cheekTuft.position = new BABYLON.Vector3(-0.02, -0.06, side * 0.21);
        cheekTuft.rotation.x = side * 1.15;
        cheekTuft.rotation.z = -0.35;
        cheekTuft.parent = headNode;
    });

    // マズル（鼻口部）と顎
    const muzzle = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.2, segments: 18 }, scene));
    muzzle.scaling = new BABYLON.Vector3(1.15, 0.78, 0.96);
    muzzle.position = new BABYLON.Vector3(-0.19, -0.045, 0);
    muzzle.parent = headNode;

    const chin = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("chin", { diameter: 0.13, segments: 14 }, scene));
    chin.scaling = new BABYLON.Vector3(1.0, 0.65, 0.85);
    chin.position = new BABYLON.Vector3(-0.17, -0.1, 0);
    chin.parent = headNode;

    // 鼻（逆三角形に近い立体：diameterTop: 0 を上下反転）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.042,
        diameterTop: 0,
        diameterBottom: 0.055,
        tessellation: 3
    }, scene);
    nose.material = noseMat;
    nose.rotation.z = Math.PI;
    nose.rotation.y = Math.PI / 2;
    nose.position = new BABYLON.Vector3(-0.285, -0.02, 0);
    nose.parent = headNode;

    // 耳（左右：円錐 diameterTop: 0 でピンと立った猫耳＋内耳）
    [-1, 1].forEach((side) => {
        const earPivot = new BABYLON.TransformNode("earPivot_" + side, scene);
        earPivot.position = new BABYLON.Vector3(-0.01, 0.16, side * 0.125);
        earPivot.rotation.x = side * 0.26;
        earPivot.rotation.z = 0.12;
        earPivot.rotation.y = side * -0.15;
        earPivot.parent = headNode;

        const outerEar = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("outerEar_" + side, {
            height: 0.25,
            diameterTop: 0,
            diameterBottom: 0.17,
            tessellation: 4
        }, scene));
        outerEar.scaling = new BABYLON.Vector3(0.68, 1, 1.05);
        outerEar.position.y = 0.11;
        outerEar.parent = earPivot;

        const innerEar = BABYLON.MeshBuilder.CreateCylinder("innerEar_" + side, {
            height: 0.19,
            diameterTop: 0,
            diameterBottom: 0.11,
            tessellation: 4
        }, scene);
        innerEar.material = innerEarMat;
        innerEar.scaling = new BABYLON.Vector3(0.55, 1, 0.9);
        innerEar.position = new BABYLON.Vector3(-0.018, 0.095, 0);
        innerEar.parent = earPivot;
    });

    // 金色の目（眼球・縦長の猫の瞳孔・キャッチライト・まぶたの縁）
    const eyeNodes = [];
    [-1, 1].forEach((side) => {
        const eyeGroup = new BABYLON.TransformNode("eyeGroup_" + side, scene);
        eyeGroup.position = new BABYLON.Vector3(-0.175, 0.032, side * 0.092);
        eyeGroup.rotation.y = side * -0.32;
        eyeGroup.rotation.z = -0.08;
        eyeGroup.parent = headNode;

        // 金色の虹彩
        const eyeball = BABYLON.MeshBuilder.CreateSphere("eyeball_" + side, { diameter: 0.096, segments: 20 }, scene);
        eyeball.material = eyeMat;
        eyeball.scaling = new BABYLON.Vector3(0.75, 0.96, 1.05);
        eyeball.parent = eyeGroup;

        // 猫特有の縦長アーモンド瞳孔
        const pupil = BABYLON.MeshBuilder.CreateSphere("pupil_" + side, { diameter: 0.082, segments: 16 }, scene);
        pupil.material = pupilMat;
        pupil.scaling = new BABYLON.Vector3(0.65, 0.92, 0.26);
        pupil.position = new BABYLON.Vector3(-0.022, 0, 0);
        pupil.parent = eyeGroup;

        // 月光を映すキャッチライト
        const glint = BABYLON.MeshBuilder.CreateSphere("glint_" + side, { diameter: 0.018, segments: 10 }, scene);
        glint.material = eyeHighlightMat;
        glint.position = new BABYLON.Vector3(-0.034, 0.018, side * 0.016);
        glint.parent = eyeGroup;

        // 上まぶたのライン（精悍な目つき）
        const eyelid = registerCatMesh(BABYLON.MeshBuilder.CreateTorus("eyelid_" + side, {
            diameter: 0.098,
            thickness: 0.016,
            tessellation: 18
        }, scene));
        eyelid.rotation.y = Math.PI / 2;
        eyelid.position = new BABYLON.Vector3(-0.008, 0.008, 0);
        eyelid.parent = eyeGroup;

        eyeNodes.push(eyeGroup);
    });

    // ひげ（左右3本ずつ＋眉ひげ2本ずつ：細長い円錐 diameterTop: 0 で先端まで繊細に）
    [-1, 1].forEach((side) => {
        for (let w = 0; w < 3; w++) {
            const whisker = BABYLON.MeshBuilder.CreateCylinder("whisker_" + side + "_" + w, {
                height: 0.34,
                diameterTop: 0,
                diameterBottom: 0.0065,
                tessellation: 6
            }, scene);
            whisker.material = whiskerMat;
            whisker.position = new BABYLON.Vector3(-0.22, -0.045 - w * 0.014, side * 0.19);
            whisker.rotation.x = side * (Math.PI / 2 - 0.14);
            whisker.rotation.z = (w - 1) * 0.13;
            whisker.rotation.y = side * -0.18;
            whisker.parent = headNode;
        }
        // 眉ひげ
        const browWhisker = BABYLON.MeshBuilder.CreateCylinder("browWhisker_" + side, {
            height: 0.16,
            diameterTop: 0,
            diameterBottom: 0.005,
            tessellation: 6
        }, scene);
        browWhisker.material = whiskerMat;
        browWhisker.position = new BABYLON.Vector3(-0.15, 0.13, side * 0.09);
        browWhisker.rotation.z = -0.55;
        browWhisker.rotation.x = side * 0.35;
        browWhisker.parent = headNode;
    });

    // 7. 上向きのしっぽ（多関節チェーンでS字に優雅に立ち上がる構造）
    const tailSegments = [];
    const tailCount = 9;
    let currentTailParent = pelvis;
    for (let i = 0; i < tailCount; i++) {
        const t = i / (tailCount - 1);
        const pivot = new BABYLON.TransformNode("tailPivot_" + i, scene);
        if (i === 0) {
            pivot.position = new BABYLON.Vector3(0.24, 0.12, 0);
        } else {
            pivot.position = new BABYLON.Vector3(0, 0.135, 0);
        }
        pivot.parent = currentTailParent;

        const segLen = 0.155;
        const rBottom = 0.088 * (1 - t * 0.58);
        const rTop = i === tailCount - 1 ? 0 : 0.088 * (1 - (t + 1 / tailCount) * 0.58);

        const seg = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder("tailSeg_" + i, {
            height: segLen,
            diameterTop: rTop,
            diameterBottom: rBottom,
            tessellation: 14
        }, scene));
        seg.position.y = segLen * 0.5;
        seg.parent = pivot;

        // 関節の継ぎ目を滑らかにする球
        if (i < tailCount - 1) {
            const joint = registerCatMesh(BABYLON.MeshBuilder.CreateSphere("tailJoint_" + i, {
                diameter: rTop * 1.02,
                segments: 12
            }, scene));
            joint.position.y = segLen;
            joint.parent = pivot;
        }

        tailSegments.push(pivot);
        currentTailParent = pivot;
    }

    // 8. 四肢（肩/股関節 → 膝/肘 → 足首 → 肉球付き足先）
    const createLeg = (name, isFront, sideZ, hipPos) => {
        const hipPivot = new BABYLON.TransformNode(name + "_hip", scene);
        hipPivot.position = hipPos;
        hipPivot.parent = spineNode;

        const upperLen = isFront ? 0.30 : 0.33;
        const lowerLen = isFront ? 0.28 : 0.31;

        // 太もも / 上腕
        const upperMesh = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder(name + "_upper", {
            height: upperLen,
            diameterTop: isFront ? 0.165 : 0.21,
            diameterBottom: 0.115,
            tessellation: 16
        }, scene));
        upperMesh.position.y = -upperLen * 0.5;
        upperMesh.parent = hipPivot;

        const shoulderCap = registerCatMesh(BABYLON.MeshBuilder.CreateSphere(name + "_cap", {
            diameter: isFront ? 0.18 : 0.23,
            segments: 16
        }, scene));
        shoulderCap.parent = hipPivot;

        // 膝 / 肘関節
        const kneePivot = new BABYLON.TransformNode(name + "_knee", scene);
        kneePivot.position = new BABYLON.Vector3(0, -upperLen, 0);
        kneePivot.parent = hipPivot;

        const kneeSphere = registerCatMesh(BABYLON.MeshBuilder.CreateSphere(name + "_kneeSphere", {
            diameter: 0.115,
            segments: 14
        }, scene));
        kneeSphere.parent = kneePivot;

        const lowerMesh = registerCatMesh(BABYLON.MeshBuilder.CreateCylinder(name + "_lower", {
            height: lowerLen,
            diameterTop: 0.11,
            diameterBottom: 0.082,
            tessellation: 16
        }, scene));
        lowerMesh.position.y = -lowerLen * 0.5;
        lowerMesh.parent = kneePivot;

        // 足首・足先（猫の丸い前足・後ろ足）
        const anklePivot = new BABYLON.TransformNode(name + "_ankle", scene);
        anklePivot.position = new BABYLON.Vector3(0, -lowerLen, 0);
        anklePivot.parent = kneePivot;

        const paw = registerCatMesh(BABYLON.MeshBuilder.CreateSphere(name + "_paw", {
            diameter: 0.115,
            segments: 16
        }, scene));
        paw.scaling = new BABYLON.Vector3(1.35, 0.68, 1.0);
        paw.position = new BABYLON.Vector3(-0.025, -0.02, 0);
        paw.parent = anklePivot;

        // 3本の指の膨らみ
        for (let toe = -1; toe <= 1; toe++) {
            const toeMesh = registerCatMesh(BABYLON.MeshBuilder.CreateSphere(name + "_toe_" + toe, {
                diameter: 0.048,
                segments: 10
            }, scene));
            toeMesh.scaling = new BABYLON.Vector3(1.25, 0.75, 0.85);
            toeMesh.position = new BABYLON.Vector3(-0.072, -0.028, toe * 0.026);
            toeMesh.parent = anklePivot;
        }

        return { hipPivot, kneePivot, anklePivot, paw };
    };

    // 手前側(sideZ = -1)と奥側(sideZ = +1)の4本の脚
    const legFL = createLeg("legFL", true, -1, new BABYLON.Vector3(-0.36, -0.06, -0.14));
    const legFR = createLeg("legFR", true, 1, new BABYLON.Vector3(-0.36, -0.06, 0.14));
    const legBL = createLeg("legBL", false, -1, new BABYLON.Vector3(0.42, -0.02, -0.15));
    const legBR = createLeg("legBR", false, 1, new BABYLON.Vector3(0.42, -0.02, 0.15));

    // 9. ポーズに合う自然な歩行アニメーション（優雅なキャットウォーク＋しっぽの揺れ＋まばたき）
    let time = 0;
    const walkSpeed = 2.6;

    // 初期フレームでも美しい歩行ポーズになるようオフセットを設定
    const initialPhase = 0.65;

    scene.onBeforeRenderObservable.add(() => {
        const dt = engine.getDeltaTime() * 0.001;
        time += dt * walkSpeed;
        const phase = time + initialPhase;

        // 猫特有のなめらかな歩行サイクル（対角線より少しずれた4拍子の側対歩寄りウォーク）
        const pFL = phase;
        const pBR = phase + 0.45;
        const pFR = phase + Math.PI;
        const pBL = phase + Math.PI + 0.45;

        const animateFrontLeg = (leg, p) => {
            const swing = Math.sin(p);
            const lift = Math.max(0, Math.cos(p));
            leg.hipPivot.rotation.z = swing * 0.44 - 0.06;
            leg.kneePivot.rotation.z = -lift * 0.68 - 0.08;
            leg.anklePivot.rotation.z = -leg.hipPivot.rotation.z - leg.kneePivot.rotation.z + lift * 0.25;
        };

        const animateBackLeg = (leg, p) => {
            const swing = Math.sin(p);
            const lift = Math.max(0, Math.cos(p));
            // 後ろ脚は「くの字」の基本姿勢を保ちつつしなやかに蹴り出す
            leg.hipPivot.rotation.z = swing * 0.42 + 0.22;
            leg.kneePivot.rotation.z = -0.48 - lift * 0.52;
            leg.anklePivot.rotation.z = 0.32 + lift * 0.35 - swing * 0.15;
        };

        animateFrontLeg(legFL, pFL);
        animateFrontLeg(legFR, pFR);
        animateBackLeg(legBL, pBL);
        animateBackLeg(legBR, pBR);

        // 胴体のわずかな上下動とロール（歩く重心移動）
        const doubleStep = Math.sin(phase * 2);
        spineNode.position.y = 0.68 + doubleStep * 0.016;
        spineNode.rotation.x = Math.sin(phase) * 0.035;
        spineNode.rotation.z = Math.cos(phase * 2) * 0.018;

        // 頭部の安定化（猫は歩いても頭の高さを一定に保とうとする）とわずかな視線の動き
        neckNode.rotation.z = -spineNode.rotation.z * 0.8 + Math.sin(phase * 2) * 0.025;
        headNode.rotation.y = -0.46 + Math.sin(time * 0.45) * 0.07;
        headNode.rotation.x = Math.cos(time * 0.6) * 0.03;

        // 上向きしっぽの優雅なS字ウェーブ（ご機嫌に立てた尻尾の先がしなやかに揺れる）
        for (let i = 0; i < tailCount; i++) {
            const t = i / (tailCount - 1);
            // 基本角度：根元から上へ立ち上がり、先端がわずかに前へカールするS字カーブ
            const baseZ = i === 0 ? -0.95 : (0.14 - t * 0.22);
            const waveZ = Math.sin(time * 1.15 - i * 0.42) * (0.04 + t * 0.06);
            const waveX = Math.cos(time * 0.9 - i * 0.35) * (0.03 + t * 0.07);
            tailSegments[i].rotation.z = baseZ + waveZ;
            tailSegments[i].rotation.x = waveX;
        }

        // 時折ゆっくりまばたきするアニメーション
        const blinkCycle = (time * 0.32) % 1;
        const blinkScaleY = blinkCycle > 0.96 ? Math.abs(Math.cos(((blinkCycle - 0.96) / 0.04) * Math.PI)) * 0.88 + 0.12 : 1.0;
        eyeNodes.forEach((eg) => {
            eg.scaling.y = blinkScaleY;
        });

        // 接地影を各足先の真下に追従させる
        const legs = [legFL, legFR, legBL, legBR];
        legs.forEach((leg, idx) => {
            leg.paw.computeWorldMatrix(true);
            const pawWorldPos = leg.paw.getAbsolutePosition();
            pawShadows[idx].position.x = pawWorldPos.x;
            pawShadows[idx].position.z = pawWorldPos.z;
            const heightAboveWall = Math.max(0, pawWorldPos.y - 0.16);
            const fade = Math.max(0.15, 1.0 - heightAboveWall * 3.2);
            pawShadows[idx].scaling.x = 0.11 * fade;
            pawShadows[idx].scaling.y = 0.08 * fade;
        });
        bodyShadow.position.x = catRoot.position.x;
    });

    return scene;
};
