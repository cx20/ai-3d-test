function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.86, 0.88, 0.91, 1.0);

    // ===== Camera (Front 3/4 view, fits square & portrait viewports) =====
    const camera = new BABYLON.ArcRotateCamera(
        "carCamera",
        0.95,
        1.25,
        8.8,
        new BABYLON.Vector3(0, 0.58, 0),
        scene
    );
    camera.fov = 0.62;
    camera.minZ = 0.1;
    camera.maxZ = 120;
    camera.attachControl(canvas, true);
    camera.wheelPrecision = 28;
    camera.pinchPrecision = 45;
    camera.lowerRadiusLimit = 4.2;
    camera.upperRadiusLimit = 18.0;
    camera.lowerBetaLimit = 0.12;
    camera.upperBetaLimit = Math.PI / 2 - 0.04;
    camera.panningSensibility = 0;
    camera.inertia = 0.86;

    const updateCameraFovMode = () => {
        const w = engine.getRenderWidth();
        const h = Math.max(1, engine.getRenderHeight());
        camera.fovMode = (w / h) < 1.0
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
            : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    };
    updateCameraFovMode();
    scene.onBeforeRenderObservable.add(updateCameraFovMode);

    // ===== Lighting & Shadow Generator =====
    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemi.intensity = 0.95;
    hemi.diffuse = new BABYLON.Color3(0.96, 0.98, 1.0);
    hemi.groundColor = new BABYLON.Color3(0.36, 0.39, 0.44);

    const keyLight = new BABYLON.DirectionalLight("keyLight", new BABYLON.Vector3(-0.55, -0.85, -0.45), scene);
    keyLight.position = new BABYLON.Vector3(7, 11, 6);
    keyLight.intensity = 2.1;
    keyLight.diffuse = new BABYLON.Color3(1.0, 0.99, 0.97);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(0.65, -0.5, 0.6), scene);
    rimLight.intensity = 0.85;
    rimLight.diffuse = new BABYLON.Color3(0.86, 0.92, 1.0);

    const shadowGen = new BABYLON.ShadowGenerator(2048, keyLight);
    shadowGen.usePercentageCloserFiltering = true;
    shadowGen.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
    shadowGen.bias = 0.0005;
    shadowGen.normalBias = 0.02;
    shadowGen.darkness = 0.38;

    // ===== Studio Environment & Reflection Probe (No External Textures) =====
    const studioDome = BABYLON.MeshBuilder.CreateSphere(
        "studioDome",
        { diameter: 60, segments: 24, sideOrientation: BABYLON.Mesh.BACKSIDE },
        scene
    );
    const domePos = studioDome.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const domeColors = new Float32Array((domePos.length / 3) * 4);
    for (let i = 0; i < domePos.length; i += 3) {
        const t = Math.max(0, Math.min(1, (domePos[i + 1] + 5) / 35));
        const r = 0.88 - 0.14 * t;
        const g = 0.90 - 0.11 * t;
        const b = 0.93 - 0.06 * t;
        const cIdx = (i / 3) * 4;
        domeColors[cIdx] = r;
        domeColors[cIdx + 1] = g;
        domeColors[cIdx + 2] = b;
        domeColors[cIdx + 3] = 1.0;
    }
    studioDome.setVerticesData(BABYLON.VertexBuffer.ColorKind, domeColors);
    const domeMat = new BABYLON.StandardMaterial("domeMat", scene);
    domeMat.disableLighting = true;
    domeMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    studioDome.material = domeMat;

    const softboxMat = new BABYLON.StandardMaterial("softboxMat", scene);
    softboxMat.disableLighting = true;
    softboxMat.emissiveColor = new BABYLON.Color3(2.2, 2.25, 2.35);

    const softboxes = [];
    const sbConfigs = [
        { pos: [0, 9.5, 0.5], rot: [Math.PI / 2, 0, 0], w: 5.5, h: 11.0 },
        { pos: [11.5, 4.8, 2.5], rot: [0, Math.PI / 2, 0], w: 10.0, h: 2.2 },
        { pos: [-11.5, 4.8, -1.5], rot: [0, -Math.PI / 2, 0], w: 10.0, h: 2.2 },
        { pos: [0, 4.2, 13.0], rot: [0, Math.PI, 0], w: 8.0, h: 1.8 }
    ];
    sbConfigs.forEach((cfg, idx) => {
        const sb = BABYLON.MeshBuilder.CreatePlane("softbox_" + idx, { width: cfg.w, height: cfg.h }, scene);
        sb.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        sb.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
        sb.material = softboxMat;
        softboxes.push(sb);
    });

    const ground = BABYLON.MeshBuilder.CreateDisc("ground", { radius: 28, tessellation: 64 }, scene);
    ground.rotation.x = Math.PI / 2;
    ground.receiveShadows = true;
    const groundMat = new BABYLON.PBRMaterial("groundMat", scene);
    groundMat.albedoColor = new BABYLON.Color3(0.84, 0.86, 0.89);
    groundMat.metallic = 0.02;
    groundMat.roughness = 0.68;
    ground.material = groundMat;

    const probe = new BABYLON.ReflectionProbe("studioProbe", 256, scene, true);
    probe.position = new BABYLON.Vector3(0, 1.0, 0);
    probe.renderList.push(studioDome, ground, ...softboxes);
    probe.refreshRate = BABYLON.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    probe.cubeTexture.level = 0.9;

    // ===== Materials =====
    const paintMat = new BABYLON.PBRMaterial("paintMat", scene);
    paintMat.albedoColor = new BABYLON.Color3(0.03, 0.14, 0.36);
    paintMat.metallic = 0.72;
    paintMat.roughness = 0.22;
    paintMat.clearCoat.isEnabled = true;
    paintMat.clearCoat.intensity = 1.0;
    paintMat.clearCoat.roughness = 0.04;
    paintMat.reflectionTexture = probe.cubeTexture;

    const glassMat = new BABYLON.PBRMaterial("glassMat", scene);
    glassMat.albedoColor = new BABYLON.Color3(0.02, 0.03, 0.05);
    glassMat.metallic = 0.1;
    glassMat.roughness = 0.04;
    glassMat.alpha = 0.78;
    glassMat.clearCoat.isEnabled = true;
    glassMat.clearCoat.intensity = 1.0;
    glassMat.clearCoat.roughness = 0.02;
    glassMat.reflectionTexture = probe.cubeTexture;

    const glossBlackMat = new BABYLON.PBRMaterial("glossBlackMat", scene);
    glossBlackMat.albedoColor = new BABYLON.Color3(0.02, 0.02, 0.025);
    glossBlackMat.metallic = 0.2;
    glossBlackMat.roughness = 0.1;
    glossBlackMat.clearCoat.isEnabled = true;
    glossBlackMat.clearCoat.intensity = 0.9;
    glossBlackMat.clearCoat.roughness = 0.06;
    glossBlackMat.reflectionTexture = probe.cubeTexture;

    const matteBlackMat = new BABYLON.PBRMaterial("matteBlackMat", scene);
    matteBlackMat.albedoColor = new BABYLON.Color3(0.035, 0.035, 0.04);
    matteBlackMat.metallic = 0.05;
    matteBlackMat.roughness = 0.78;

    const interiorMat = new BABYLON.PBRMaterial("interiorMat", scene);
    interiorMat.albedoColor = new BABYLON.Color3(0.06, 0.065, 0.075);
    interiorMat.metallic = 0.0;
    interiorMat.roughness = 0.85;

    const tireMat = new BABYLON.PBRMaterial("tireMat", scene);
    tireMat.albedoColor = new BABYLON.Color3(0.035, 0.035, 0.04);
    tireMat.metallic = 0.02;
    tireMat.roughness = 0.8;

    const chromeMat = new BABYLON.PBRMaterial("chromeMat", scene);
    chromeMat.albedoColor = new BABYLON.Color3(0.92, 0.94, 0.97);
    chromeMat.metallic = 1.0;
    chromeMat.roughness = 0.08;
    chromeMat.reflectionTexture = probe.cubeTexture;

    const alloyMat = new BABYLON.PBRMaterial("alloyMat", scene);
    alloyMat.albedoColor = new BABYLON.Color3(0.84, 0.86, 0.89);
    alloyMat.metallic = 0.92;
    alloyMat.roughness = 0.16;
    alloyMat.reflectionTexture = probe.cubeTexture;

    const rotorMat = new BABYLON.PBRMaterial("rotorMat", scene);
    rotorMat.albedoColor = new BABYLON.Color3(0.55, 0.57, 0.6);
    rotorMat.metallic = 0.88;
    rotorMat.roughness = 0.34;

    const caliperMat = new BABYLON.PBRMaterial("caliperMat", scene);
    caliperMat.albedoColor = new BABYLON.Color3(0.75, 0.06, 0.08);
    caliperMat.metallic = 0.35;
    caliperMat.roughness = 0.28;

    const drlMat = new BABYLON.StandardMaterial("drlMat", scene);
    drlMat.disableLighting = true;
    drlMat.emissiveColor = new BABYLON.Color3(1.0, 0.99, 0.95);

    const tailLedMat = new BABYLON.StandardMaterial("tailLedMat", scene);
    tailLedMat.disableLighting = true;
    tailLedMat.emissiveColor = new BABYLON.Color3(1.0, 0.08, 0.06);

    const tailHousingMat = new BABYLON.PBRMaterial("tailHousingMat", scene);
    tailHousingMat.albedoColor = new BABYLON.Color3(0.18, 0.015, 0.02);
    tailHousingMat.metallic = 0.15;
    tailHousingMat.roughness = 0.08;
    tailHousingMat.reflectionTexture = probe.cubeTexture;

    // ===== Math & Geometry Helpers =====
    const evalCurve = (pts, z) => {
        if (z <= pts[0][0]) return pts[0][1];
        const last = pts.length - 1;
        if (z >= pts[last][0]) return pts[last][1];
        let i = 0;
        while (i < last - 1 && z > pts[i + 1][0]) i++;
        const z0 = pts[i][0], y0 = pts[i][1];
        const z1 = pts[i + 1][0], y1 = pts[i + 1][1];
        const t = (z - z0) / (z1 - z0);
        const s = t * t * (3 - 2 * t);
        return y0 + (y1 - y0) * s;
    };

    const buildLoftedMesh = (name, rings, parent, material, castShadow) => {
        const ringCount = rings.length;
        const ptsPerRing = rings[0].length;
        const positions = [];
        const indices = [];

        for (let i = 0; i < ringCount; i++) {
            for (let j = 0; j < ptsPerRing; j++) {
                const p = rings[i][j];
                positions.push(p.x, p.y, p.z);
            }
        }
        for (let i = 0; i < ringCount - 1; i++) {
            for (let j = 0; j < ptsPerRing - 1; j++) {
                const p00 = i * ptsPerRing + j;
                const p10 = (i + 1) * ptsPerRing + j;
                const p01 = p00 + 1;
                const p11 = p10 + 1;
                indices.push(p00, p11, p10, p00, p01, p11);
            }
        }

        const normals = [];
        BABYLON.VertexData.ComputeNormals(positions, indices, normals);
        const vd = new BABYLON.VertexData();
        vd.positions = positions;
        vd.indices = indices;
        vd.normals = normals;

        const mesh = new BABYLON.Mesh(name, scene);
        vd.applyToMesh(mesh);
        mesh.material = material;
        mesh.parent = parent;
        if (castShadow) shadowGen.addShadowCaster(mesh);
        return mesh;
    };

    const addShadow = (mesh) => {
        shadowGen.addShadowCaster(mesh);
        return mesh;
    };

    // ===== Car Root & Dimensions =====
    const carRoot = new BABYLON.TransformNode("carRoot", scene);
    const WHEEL_R = 0.34;
    const TIRE_W = 0.24;
    const FRONT_Z = 1.38;
    const REAR_Z = -1.36;
    const WHEEL_X = 0.79;
    const ARCH_R = 0.39;

    // ===== 1. Sculpted Main Body Shell =====
    const zSet = [];
    for (let z = -2.24; z <= 2.26; z += 0.08) zSet.push(z);
    [-2.24, -2.22, -2.18, -2.10, -2.00, 1.98, 2.08, 2.16, 2.22, 2.26].forEach(z => zSet.push(z));
    [REAR_Z, FRONT_Z].forEach(cz => {
        const steps = 18;
        for (let k = 0; k <= steps; k++) {
            const ang = (k / steps) * Math.PI;
            zSet.push(cz - Math.cos(ang) * ARCH_R);
        }
        zSet.push(cz - ARCH_R - 0.02, cz + ARCH_R + 0.02);
    });
    zSet.sort((a, b) => a - b);
    const zSamples = [];
    for (let i = 0; i < zSet.length; i++) {
        if (zSamples.length === 0 || zSet[i] - zSamples[zSamples.length - 1] > 0.005) {
            zSamples.push(zSet[i]);
        }
    }

    const beltPts = [
        [-2.24, 0.76], [-2.12, 0.88], [-1.70, 0.94], [-1.36, 0.94],
        [-0.40, 0.90], [0.40, 0.87], [0.85, 0.85], [1.38, 0.80],
        [1.88, 0.72], [2.14, 0.62], [2.26, 0.48]
    ];
    const topPts = [
        [-2.24, 0.78], [-2.12, 0.92], [-1.75, 0.95], [-1.36, 0.96],
        [0.00, 0.91], [0.82, 0.88], [1.38, 0.84], [1.86, 0.76],
        [2.14, 0.64], [2.26, 0.48]
    ];
    const halfWPts = [
        [-2.24, 0.56], [-2.16, 0.76], [-1.96, 0.88], [-1.36, 0.95],
        [-0.55, 0.91], [0.45, 0.90], [1.38, 0.94], [1.92, 0.88],
        [2.14, 0.76], [2.26, 0.52]
    ];
    const rockerPts = [
        [-2.24, 0.30], [-2.02, 0.22], [-1.75, 0.18], [1.80, 0.18],
        [2.08, 0.20], [2.26, 0.27]
    ];

    const archHeight = (z) => {
        let h = 0;
        [REAR_Z, FRONT_Z].forEach(cz => {
            const dz = Math.abs(z - cz);
            if (dz < ARCH_R) {
                const ah = WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - dz * dz);
                if (ah > h) h = ah;
            }
        });
        return h;
    };

    const makeBodyRing = (z, scale = 1.0, zOverride = null) => {
        const zz = zOverride !== null ? zOverride : z;
        const w = evalCurve(halfWPts, z) * scale;
        const yb = Math.max(evalCurve(rockerPts, z), archHeight(z));
        const yBelt = evalCurve(beltPts, z);
        const yTop = evalCurve(topPts, z);
        const yMid = 0.5 * (yb + yBelt);
        const dy = Math.max(0.03, yBelt - yb);

        const rightHalf = [
            new BABYLON.Vector3(w * 0.84, yb, zz),
            new BABYLON.Vector3(w * 0.95, yb + dy * 0.14, zz),
            new BABYLON.Vector3(w * 1.00, yb + dy * 0.36, zz),
            new BABYLON.Vector3(w * 0.99, yb + dy * 0.62, zz),
            new BABYLON.Vector3(w * 0.95, yb + dy * 0.84, zz),
            new BABYLON.Vector3(w * 0.88, yBelt, zz),
            new BABYLON.Vector3(w * 0.72, yBelt + (yTop - yBelt) * 0.48, zz),
            new BABYLON.Vector3(w * 0.44, yBelt + (yTop - yBelt) * 0.84, zz),
            new BABYLON.Vector3(0, yTop, zz)
        ];

        if (scale < 1.0) {
            for (let k = 0; k < rightHalf.length; k++) {
                rightHalf[k].y = yMid + (rightHalf[k].y - yMid) * scale;
            }
        }

        const fullRing = [];
        for (let k = 0; k < rightHalf.length; k++) {
            const p = rightHalf[k];
            fullRing.push(new BABYLON.Vector3(-p.x, p.y, p.z));
        }
        for (let k = rightHalf.length - 2; k >= 0; k--) {
            fullRing.push(rightHalf[k]);
        }
        return fullRing;
    };

    const bodyRings = [];
    bodyRings.push(makeBodyRing(-2.24, 0.02, -2.26));
    bodyRings.push(makeBodyRing(-2.24, 0.72, -2.25));
    zSamples.forEach(z => bodyRings.push(makeBodyRing(z, 1.0)));
    bodyRings.push(makeBodyRing(2.26, 0.72, 2.27));
    bodyRings.push(makeBodyRing(2.26, 0.02, 2.28));
    buildLoftedMesh("carBody", bodyRings, carRoot, paintMat, true);

    // ===== 2. Underbody Chassis Pan & Wheel Wells =====
    const underbody = addShadow(BABYLON.MeshBuilder.CreateBox("underbody", { width: 1.24, height: 0.22, depth: 3.92 }, scene));
    underbody.position.set(0, 0.28, 0.0);
    underbody.material = matteBlackMat;
    underbody.parent = carRoot;

    // Front & rear lower bumper under-panels
    const frontUnder = BABYLON.MeshBuilder.CreateBox("frontUnder", { width: 1.32, height: 0.16, depth: 0.56 }, scene);
    frontUnder.position.set(0, 0.28, 1.92);
    frontUnder.material = matteBlackMat;
    frontUnder.parent = carRoot;

    const rearUnder = BABYLON.MeshBuilder.CreateBox("rearUnder", { width: 1.34, height: 0.18, depth: 0.54 }, scene);
    rearUnder.position.set(0, 0.30, -1.92);
    rearUnder.material = matteBlackMat;
    rearUnder.parent = carRoot;

    // Wheel-well inner liners & subtle fender arch lips
    [REAR_Z, FRONT_Z].forEach((cz, aIdx) => {
        [-1, 1].forEach((side, sIdx) => {
            const linerPath = [];
            for (let k = 0; k <= 16; k++) {
                const ang = (k / 16) * Math.PI;
                linerPath.push(new BABYLON.Vector3(
                    side * 0.75,
                    WHEEL_R + Math.sin(ang) * (ARCH_R - 0.01),
                    cz - Math.cos(ang) * (ARCH_R - 0.01)
                ));
            }
            const wellLiner = BABYLON.MeshBuilder.CreateRibbon("wellLiner_" + aIdx + "_" + sIdx, {
                pathArray: [
                    linerPath.map(p => new BABYLON.Vector3(p.x - side * 0.16, p.y, p.z)),
                    linerPath.map(p => new BABYLON.Vector3(p.x + side * 0.13, p.y, p.z))
                ],
                sideOrientation: BABYLON.Mesh.DOUBLESIDE
            }, scene);
            wellLiner.material = matteBlackMat;
            wellLiner.parent = carRoot;

            const archLipPath = [];
            const archW = evalCurve(halfWPts, cz) - 0.015;
            for (let k = 0; k <= 20; k++) {
                const ang = 0.06 + (k / 20) * (Math.PI - 0.12);
                archLipPath.push(new BABYLON.Vector3(
                    side * archW,
                    WHEEL_R + Math.sin(ang) * (ARCH_R + 0.004),
                    cz - Math.cos(ang) * (ARCH_R + 0.004)
                ));
            }
            const archLip = BABYLON.MeshBuilder.CreateTube("archLip_" + aIdx + "_" + sIdx, {
                path: archLipPath,
                radius: 0.016,
                tessellation: 10
            }, scene);
            archLip.material = glossBlackMat;
            archLip.parent = carRoot;
        });
    });

    // Side skirts (aerodynamic rocker extensions)
    [-1, 1].forEach((side, idx) => {
        const skirt = addShadow(BABYLON.MeshBuilder.CreateBox("sideSkirt_" + idx, { width: 0.08, height: 0.045, depth: 1.94 }, scene));
        skirt.position.set(side * 0.87, 0.185, 0.01);
        skirt.material = glossBlackMat;
        skirt.parent = carRoot;
    });

    // ===== 3. Greenhouse / Cabin, Glass Canopy, Roof & Pillars =====
    const cabinTopYPts = [
        [-1.68, 0.89], [-1.35, 1.04], [-0.90, 1.24], [-0.60, 1.295],
        [-0.18, 1.31], [0.24, 1.275], [0.56, 1.08], [0.88, 0.84]
    ];
    const cabinBaseWPts = [
        [-1.68, 0.72], [-1.25, 0.79], [-0.40, 0.81], [0.40, 0.80], [0.88, 0.74]
    ];
    const cabinTopWPts = [
        [-1.68, 0.62], [-1.25, 0.60], [-0.85, 0.59], [-0.20, 0.62],
        [0.24, 0.61], [0.60, 0.65], [0.88, 0.68]
    ];

    const cabinRings = [];
    for (let i = 0; i <= 28; i++) {
        const z = -1.68 + (i / 28) * (0.88 - (-1.68));
        const yBot = evalCurve(beltPts, z) - 0.04;
        const yTop = evalCurve(cabinTopYPts, z);
        const wBot = evalCurve(cabinBaseWPts, z);
        const wTop = evalCurve(cabinTopWPts, z);
        const dy = Math.max(0.01, yTop - yBot);

        const right = [
            new BABYLON.Vector3(wBot, yBot, z),
            new BABYLON.Vector3(wBot - (wBot - wTop) * 0.35, yBot + dy * 0.38, z),
            new BABYLON.Vector3(wBot - (wBot - wTop) * 0.74, yBot + dy * 0.76, z),
            new BABYLON.Vector3(wTop, yTop - 0.018, z),
            new BABYLON.Vector3(wTop * 0.55, yTop - 0.004, z),
            new BABYLON.Vector3(0, yTop, z)
        ];
        const ring = [];
        for (let k = 0; k < right.length; k++) {
            ring.push(new BABYLON.Vector3(-right[k].x, right[k].y, right[k].z));
        }
        for (let k = right.length - 2; k >= 0; k--) {
            ring.push(right[k]);
        }
        cabinRings.push(ring);
    }
    buildLoftedMesh("glassCanopy", cabinRings, carRoot, glassMat, true);

    // Panoramic gloss-black roof panel sitting flush atop the cabin
    const roofRings = [];
    for (let i = 0; i <= 14; i++) {
        const z = -0.84 + (i / 14) * (0.24 - (-0.84));
        const yTop = evalCurve(cabinTopYPts, z) + 0.008;
        const wTop = evalCurve(cabinTopWPts, z) - 0.03;
        roofRings.push([
            new BABYLON.Vector3(-wTop, yTop - 0.018, z),
            new BABYLON.Vector3(-wTop * 0.5, yTop - 0.004, z),
            new BABYLON.Vector3(0, yTop, z),
            new BABYLON.Vector3(wTop * 0.5, yTop - 0.004, z),
            new BABYLON.Vector3(wTop, yTop - 0.018, z)
        ]);
    }
    buildLoftedMesh("roofPanel", roofRings, carRoot, glossBlackMat, false);

    // Painted A-pillars, roof rails, C-pillars & gloss-black B-pillars
    [-1, 1].forEach((side, idx) => {
        const railPath = [];
        for (let i = 0; i <= 24; i++) {
            const z = -1.60 + (i / 24) * (0.86 - (-1.60));
            const yTop = evalCurve(cabinTopYPts, z) - 0.008;
            const wTop = evalCurve(cabinTopWPts, z) + 0.005;
            railPath.push(new BABYLON.Vector3(side * wTop, yTop, z));
        }
        const pillarArch = addShadow(BABYLON.MeshBuilder.CreateTube("pillarArch_" + idx, {
            path: railPath,
            radius: 0.034,
            tessellation: 12
        }, scene));
        pillarArch.material = paintMat;
        pillarArch.parent = carRoot;

        // Wide sculpted C-pillar sails
        const cPillarPath = [
            new BABYLON.Vector3(side * 0.60, 1.24, -0.88),
            new BABYLON.Vector3(side * 0.66, 1.12, -1.16),
            new BABYLON.Vector3(side * 0.74, 0.96, -1.52)
        ];
        const cPillar = BABYLON.MeshBuilder.CreateTube("cPillar_" + idx, {
            path: cPillarPath,
            radius: 0.045,
            tessellation: 10
        }, scene);
        cPillar.scaling.z = 1.1;
        cPillar.material = paintMat;
        cPillar.parent = carRoot;

        // B-pillar
        const bPillar = BABYLON.MeshBuilder.CreateTube("bPillar_" + idx, {
            path: [
                new BABYLON.Vector3(side * 0.80, 0.88, -0.16),
                new BABYLON.Vector3(side * 0.63, 1.28, -0.18)
            ],
            radius: 0.022,
            tessellation: 8
        }, scene);
        bPillar.material = glossBlackMat;
        bPillar.parent = carRoot;

        // Chrome lower window beltline molding
        const trimPath = [];
        for (let i = 0; i <= 14; i++) {
            const z = -1.42 + (i / 14) * (0.76 - (-1.42));
            trimPath.push(new BABYLON.Vector3(
                side * (evalCurve(cabinBaseWPts, z) + 0.015),
                evalCurve(beltPts, z) + 0.005,
                z
            ));
        }
        const beltTrim = BABYLON.MeshBuilder.CreateTube("beltTrim_" + idx, {
            path: trimPath,
            radius: 0.009,
            tessellation: 8
        }, scene);
        beltTrim.material = chromeMat;
        beltTrim.parent = carRoot;
    });

    // Subtle interior (dashboard, steering wheel, seats visible through tinted glass)
    const dash = BABYLON.MeshBuilder.CreateBox("dash", { width: 1.38, height: 0.24, depth: 0.36 }, scene);
    dash.position.set(0, 0.86, 0.56);
    dash.material = interiorMat;
    dash.parent = carRoot;

    const steering = BABYLON.MeshBuilder.CreateTorus("steeringWheel", { diameter: 0.30, thickness: 0.026, tessellation: 18 }, scene);
    steering.position.set(0.36, 0.93, 0.34);
    steering.rotation.x = 1.22;
    steering.material = interiorMat;
    steering.parent = carRoot;

    [-0.36, 0.36].forEach((sx, idx) => {
        const seatBack = BABYLON.MeshBuilder.CreateBox("seatBack_" + idx, { width: 0.44, height: 0.48, depth: 0.12 }, scene);
        seatBack.position.set(sx, 0.88, -0.26);
        seatBack.rotation.x = -0.22;
        seatBack.material = interiorMat;
        seatBack.parent = carRoot;

        const headrest = BABYLON.MeshBuilder.CreateBox("headrest_" + idx, { width: 0.22, height: 0.16, depth: 0.09 }, scene);
        headrest.position.set(sx, 1.15, -0.32);
        headrest.material = interiorMat;
        headrest.parent = carRoot;
    });

    const rearBench = BABYLON.MeshBuilder.CreateBox("rearBench", { width: 1.24, height: 0.34, depth: 0.16 }, scene);
    rearBench.position.set(0, 0.88, -0.94);
    rearBench.rotation.x = -0.24;
    rearBench.material = interiorMat;
    rearBench.parent = carRoot;

    // ===== 4. Front Fascia: Grille, Splitter & Headlights =====
    const grilleBack = BABYLON.MeshBuilder.CreateBox("grilleBack", { width: 1.02, height: 0.24, depth: 0.08 }, scene);
    grilleBack.position.set(0, 0.42, 2.21);
    grilleBack.material = matteBlackMat;
    grilleBack.parent = carRoot;

    for (let s = 0; s < 4; s++) {
        const slat = BABYLON.MeshBuilder.CreateBox("grilleSlat_" + s, { width: 0.98, height: 0.014, depth: 0.06 }, scene);
        slat.position.set(0, 0.34 + s * 0.052, 2.235);
        slat.material = glossBlackMat;
        slat.parent = carRoot;
    }

    // Chrome grille surround frame
    const grilleFramePath = [
        new BABYLON.Vector3(-0.52, 0.54, 2.23),
        new BABYLON.Vector3(0.52, 0.54, 2.23),
        new BABYLON.Vector3(0.46, 0.30, 2.25),
        new BABYLON.Vector3(-0.46, 0.30, 2.25),
        new BABYLON.Vector3(-0.52, 0.54, 2.23)
    ];
    const grilleFrame = BABYLON.MeshBuilder.CreateTube("grilleFrame", {
        path: grilleFramePath,
        radius: 0.012,
        tessellation: 8
    }, scene);
    grilleFrame.material = chromeMat;
    grilleFrame.parent = carRoot;

    // Front aerodynamic splitter & side air intakes
    const splitter = addShadow(BABYLON.MeshBuilder.CreateBox("frontSplitter", { width: 1.54, height: 0.036, depth: 0.24 }, scene));
    splitter.position.set(0, 0.21, 2.15);
    splitter.material = glossBlackMat;
    splitter.parent = carRoot;

    [-1, 1].forEach((side, idx) => {
        const intake = BABYLON.MeshBuilder.CreateBox("frontIntake_" + idx, { width: 0.30, height: 0.14, depth: 0.08 }, scene);
        intake.position.set(side * 0.66, 0.35, 2.13);
        intake.rotation.y = side * 0.36;
        intake.material = matteBlackMat;
        intake.parent = carRoot;

        // Swept-back Headlight cluster
        const hlRoot = new BABYLON.TransformNode("headlight_" + idx, scene);
        hlRoot.position.set(side * 0.64, 0.60, 2.07);
        hlRoot.rotation.y = side * 0.36;
        hlRoot.rotation.x = 0.16;
        hlRoot.parent = carRoot;

        const hlHousing = BABYLON.MeshBuilder.CreateBox("hlHousing_" + idx, { width: 0.36, height: 0.095, depth: 0.12 }, scene);
        hlHousing.material = glossBlackMat;
        hlHousing.parent = hlRoot;

        // Twin LED projector lenses
        [-0.07, 0.06].forEach((ox, pIdx) => {
            const proj = BABYLON.MeshBuilder.CreateCylinder("hlProj_" + idx + "_" + pIdx, {
                diameter: 0.056,
                height: 0.04,
                tessellation: 16
            }, scene);
            proj.rotation.x = Math.PI / 2;
            proj.position.set(side * ox, 0.005, 0.052);
            proj.material = drlMat;
            proj.parent = hlRoot;
        });

        // Signature L-shaped LED DRL light strip
        const drlPath = [
            new BABYLON.Vector3(-side * 0.17, -0.035, 0.064),
            new BABYLON.Vector3(side * 0.15, -0.032, 0.064),
            new BABYLON.Vector3(side * 0.18, 0.035, 0.045)
        ];
        const drlStrip = BABYLON.MeshBuilder.CreateTube("drl_" + idx, {
            path: drlPath,
            radius: 0.011,
            tessellation: 8
        }, scene);
        drlStrip.material = drlMat;
        drlStrip.parent = hlRoot;
    });

    // ===== 5. Rear Fascia: Taillights, Spoiler, Diffuser & Quad Exhausts =====
    const tailBarHousing = BABYLON.MeshBuilder.CreateBox("tailHousing", { width: 1.48, height: 0.095, depth: 0.08 }, scene);
    tailBarHousing.position.set(0, 0.74, -2.21);
    tailBarHousing.material = tailHousingMat;
    tailBarHousing.parent = carRoot;

    // Full-width glowing red LED light bar
    const rearLedPath = [
        new BABYLON.Vector3(-0.74, 0.74, -2.18),
        new BABYLON.Vector3(-0.62, 0.74, -2.248),
        new BABYLON.Vector3(0, 0.74, -2.256),
        new BABYLON.Vector3(0.62, 0.74, -2.248),
        new BABYLON.Vector3(0.74, 0.74, -2.18)
    ];
    const rearLedBar = BABYLON.MeshBuilder.CreateTube("rearLedBar", {
        path: rearLedPath,
        radius: 0.013,
        tessellation: 8
    }, scene);
    rearLedBar.material = tailLedMat;
    rearLedBar.parent = carRoot;

    [-1, 1].forEach((side, idx) => {
        const tailLamp = BABYLON.MeshBuilder.CreateBox("tailLamp_" + idx, { width: 0.34, height: 0.055, depth: 0.04 }, scene);
        tailLamp.position.set(side * 0.56, 0.75, -2.238);
        tailLamp.rotation.y = -side * 0.16;
        tailLamp.material = tailLedMat;
        tailLamp.parent = carRoot;
    });

    // Subtle ducktail rear lip spoiler
    const spoiler = addShadow(BABYLON.MeshBuilder.CreateBox("rearSpoiler", { width: 1.40, height: 0.032, depth: 0.11 }, scene));
    spoiler.position.set(0, 0.915, -2.13);
    spoiler.rotation.x = 0.22;
    spoiler.material = glossBlackMat;
    spoiler.parent = carRoot;

    // Rear diffuser with aerodynamic fins
    const diffuser = BABYLON.MeshBuilder.CreateBox("rearDiffuser", { width: 1.32, height: 0.15, depth: 0.14 }, scene);
    diffuser.position.set(0, 0.31, -2.17);
    diffuser.material = matteBlackMat;
    diffuser.parent = carRoot;

    [-0.24, -0.08, 0.08, 0.24].forEach((fx, idx) => {
        const fin = BABYLON.MeshBuilder.CreateBox("diffuserFin_" + idx, { width: 0.018, height: 0.12, depth: 0.14 }, scene);
        fin.position.set(fx, 0.29, -2.20);
        fin.material = glossBlackMat;
        fin.parent = carRoot;
    });

    // Quad chrome exhaust tips
    [-0.55, -0.43, 0.43, 0.55].forEach((ex, idx) => {
        const tip = BABYLON.MeshBuilder.CreateCylinder("exhaust_" + idx, {
            diameter: 0.076,
            height: 0.14,
            tessellation: 18
        }, scene);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(ex, 0.28, -2.21);
        tip.material = chromeMat;
        tip.parent = carRoot;

        const bore = BABYLON.MeshBuilder.CreateCylinder("exhaustBore_" + idx, {
            diameter: 0.058,
            height: 0.04,
            tessellation: 16
        }, scene);
        bore.rotation.x = Math.PI / 2;
        bore.position.set(ex, 0.28, -2.265);
        bore.material = matteBlackMat;
        bore.parent = carRoot;
    });

    // ===== 6. Side Mirrors & Flush Door Handles =====
    [-1, 1].forEach((side, idx) => {
        const stalk = BABYLON.MeshBuilder.CreateBox("mirrorStalk_" + idx, { width: 0.11, height: 0.032, depth: 0.06 }, scene);
        stalk.position.set(side * 0.87, 0.88, 0.56);
        stalk.rotation.z = side * 0.28;
        stalk.material = glossBlackMat;
        stalk.parent = carRoot;

        const cap = addShadow(BABYLON.MeshBuilder.CreateSphere("mirrorCap_" + idx, {
            diameterX: 0.17,
            diameterY: 0.10,
            diameterZ: 0.11,
            segments: 14
        }, scene));
        cap.position.set(side * 0.96, 0.92, 0.55);
        cap.rotation.y = side * 0.18;
        cap.material = paintMat;
        cap.parent = carRoot;

        const mirrorFace = BABYLON.MeshBuilder.CreateBox("mirrorGlass_" + idx, { width: 0.13, height: 0.072, depth: 0.01 }, scene);
        mirrorFace.position.set(side * 0.96, 0.92, 0.495);
        mirrorFace.rotation.y = side * 0.18;
        mirrorFace.material = chromeMat;
        mirrorFace.parent = carRoot;

        // Flush door handles (front & rear doors)
        [0.08, -0.70].forEach((hz, hIdx) => {
            const handle = BABYLON.MeshBuilder.CreateBox("handle_" + idx + "_" + hIdx, { width: 0.022, height: 0.026, depth: 0.14 }, scene);
            handle.position.set(side * 0.905, 0.77, hz);
            handle.material = chromeMat;
            handle.parent = carRoot;
        });
    });

    // ===== 7. Detailed Wheels, Tires, Alloy Spokes & Brakes (4x, Grounded at Y = 0) =====
    const buildWheel = (name, xPos, zPos, isRight) => {
        const wRoot = new BABYLON.TransformNode(name, scene);
        wRoot.position.set(xPos, WHEEL_R, zPos);
        wRoot.rotation.y = isRight ? 0 : Math.PI;
        wRoot.parent = carRoot;

        // Lathe profile for realistic rounded tire sidewall & flat tread
        const hw = TIRE_W * 0.5;
        const rimR = 0.228;
        const tireProfile = [
            new BABYLON.Vector3(rimR, -hw + 0.012, 0),
            new BABYLON.Vector3(0.285, -hw - 0.004, 0),
            new BABYLON.Vector3(0.326, -hw + 0.010, 0),
            new BABYLON.Vector3(WHEEL_R, -hw + 0.032, 0),
            new BABYLON.Vector3(WHEEL_R, hw - 0.032, 0),
            new BABYLON.Vector3(0.326, hw - 0.010, 0),
            new BABYLON.Vector3(0.285, hw + 0.004, 0),
            new BABYLON.Vector3(rimR, hw - 0.012, 0),
            new BABYLON.Vector3(rimR, -hw + 0.012, 0)
        ];
        const tire = addShadow(BABYLON.MeshBuilder.CreateLathe(name + "_tire", {
            shape: tireProfile,
            tessellation: 36
        }, scene));
        tire.rotation.z = -Math.PI / 2;
        tire.material = tireMat;
        tire.parent = wRoot;

        // Concave alloy rim barrel & machined outer lip
        const rimProfile = [
            new BABYLON.Vector3(0.205, -hw + 0.018, 0),
            new BABYLON.Vector3(rimR + 0.004, -hw + 0.018, 0),
            new BABYLON.Vector3(rimR + 0.004, hw - 0.010, 0),
            new BABYLON.Vector3(0.214, hw - 0.008, 0),
            new BABYLON.Vector3(0.205, hw - 0.038, 0),
            new BABYLON.Vector3(0.205, -hw + 0.018, 0)
        ];
        const rim = BABYLON.MeshBuilder.CreateLathe(name + "_rim", {
            shape: rimProfile,
            tessellation: 32
        }, scene);
        rim.rotation.z = -Math.PI / 2;
        rim.material = alloyMat;
        rim.parent = wRoot;

        // Dark inner wheel drum
        const innerDrum = BABYLON.MeshBuilder.CreateCylinder(name + "_drum", {
            diameter: 0.40,
            height: 0.02,
            tessellation: 24
        }, scene);
        innerDrum.rotation.z = Math.PI / 2;
        innerDrum.position.x = -0.05;
        innerDrum.material = matteBlackMat;
        innerDrum.parent = wRoot;

        // Brake rotor & painted caliper behind the spokes
        const rotor = BABYLON.MeshBuilder.CreateCylinder(name + "_rotor", {
            diameter: 0.33,
            height: 0.022,
            tessellation: 28
        }, scene);
        rotor.rotation.z = Math.PI / 2;
        rotor.position.x = 0.015;
        rotor.material = rotorMat;
        rotor.parent = wRoot;

        const caliper = BABYLON.MeshBuilder.CreateBox(name + "_caliper", { width: 0.055, height: 0.13, depth: 0.075 }, scene);
        caliper.position.set(0.025, 0.04, zPos > 0 ? -0.125 : 0.125);
        caliper.material = caliperMat;
        caliper.parent = wRoot;

        // Center hub cap & 5 lug nuts
        const hub = BABYLON.MeshBuilder.CreateCylinder(name + "_hub", {
            diameter: 0.11,
            height: 0.05,
            tessellation: 20
        }, scene);
        hub.rotation.z = Math.PI / 2;
        hub.position.x = 0.078;
        hub.material = alloyMat;
        hub.parent = wRoot;

        const capBadge = BABYLON.MeshBuilder.CreateCylinder(name + "_cap", {
            diameter: 0.054,
            height: 0.012,
            tessellation: 18
        }, scene);
        capBadge.rotation.z = Math.PI / 2;
        capBadge.position.x = 0.102;
        capBadge.material = glossBlackMat;
        capBadge.parent = wRoot;

        // 5 twin-spoke (10-spoke) sporty alloy design
        for (let i = 0; i < 5; i++) {
            const baseAng = (i / 5) * Math.PI * 2;

            // Lug nut
            const lug = BABYLON.MeshBuilder.CreateCylinder(name + "_lug_" + i, {
                diameter: 0.016,
                height: 0.02,
                tessellation: 8
            }, scene);
            lug.rotation.z = Math.PI / 2;
            lug.position.set(0.095, Math.sin(baseAng) * 0.038, Math.cos(baseAng) * 0.038);
            lug.material = chromeMat;
            lug.parent = wRoot;

            // Twin V-spokes
            [-0.17, 0.17].forEach((offset, pairIdx) => {
                const ang = baseAng + offset;
                const spoke = BABYLON.MeshBuilder.CreateBox(name + "_spoke_" + i + "_" + pairIdx, {
                    width: 0.022,
                    height: 0.175,
                    depth: 0.024
                }, scene);
                const midR = 0.132;
                spoke.position.set(0.088, Math.sin(ang) * midR, Math.cos(ang) * midR);
                spoke.rotation.x = Math.PI / 2 - ang;
                spoke.rotation.z = -0.14;
                spoke.material = alloyMat;
                spoke.parent = wRoot;
            });
        }
    };

    buildWheel("wheel_FR", WHEEL_X, FRONT_Z, true);
    buildWheel("wheel_FL", -WHEEL_X, FRONT_Z, false);
    buildWheel("wheel_RR", WHEEL_X, REAR_Z, true);
    buildWheel("wheel_RL", -WHEEL_X, REAR_Z, false);

    // ===== 8. Soft Vertex-Alpha Contact Shadows (No External Textures) =====
    const createContactShadow = (name, rx, rz, yPos, cx, cz, centerAlpha) => {
        const segs = 36;
        const rings = [
            { s: 0.0, a: centerAlpha },
            { s: 0.52, a: centerAlpha * 0.85 },
            { s: 0.78, a: centerAlpha * 0.42 },
            { s: 1.0, a: 0.0 }
        ];
        const positions = [];
        const colors = [];
        const indices = [];

        positions.push(cx, yPos, cz);
        colors.push(0, 0, 0, rings[0].a);

        for (let r = 1; r < rings.length; r++) {
            for (let s = 0; s < segs; s++) {
                const ang = (s / segs) * Math.PI * 2;
                positions.push(cx + Math.cos(ang) * rx * rings[r].s, yPos, cz + Math.sin(ang) * rz * rings[r].s);
                colors.push(0, 0, 0, rings[r].a);
            }
        }
        for (let s = 0; s < segs; s++) {
            const next = (s + 1) % segs;
            indices.push(0, 1 + next, 1 + s);
        }
        for (let r = 1; r < rings.length - 1; r++) {
            const startA = 1 + (r - 1) * segs;
            const startB = 1 + r * segs;
            for (let s = 0; s < segs; s++) {
                const next = (s + 1) % segs;
                indices.push(startA + s, startA + next, startB + next);
                indices.push(startA + s, startB + next, startB + s);
            }
        }

        const vd = new BABYLON.VertexData();
        vd.positions = positions;
        vd.indices = indices;
        vd.colors = colors;
        const mesh = new BABYLON.Mesh(name, scene);
        vd.applyToMesh(mesh);
        mesh.hasVertexAlpha = true;

        const mat = new BABYLON.StandardMaterial(name + "_mat", scene);
        mat.disableLighting = true;
        mat.diffuseColor = BABYLON.Color3.Black();
        mat.emissiveColor = BABYLON.Color3.Black();
        mat.disableDepthWrite = true;
        mat.backFaceCulling = false;
        mesh.material = mat;
        mesh.isPickable = false;
        return mesh;
    };

    // Main under-car ambient occlusion shadow + 4 tire contact patches
    createContactShadow("aoBodyShadow", 1.24, 2.52, 0.003, 0, 0.01, 0.50);
    createContactShadow("aoTireFR", 0.24, 0.42, 0.005, WHEEL_X, FRONT_Z, 0.62);
    createContactShadow("aoTireFL", 0.24, 0.42, 0.005, -WHEEL_X, FRONT_Z, 0.62);
    createContactShadow("aoTireRR", 0.24, 0.42, 0.005, WHEEL_X, REAR_Z, 0.62);
    createContactShadow("aoTireRL", 0.24, 0.42, 0.005, -WHEEL_X, REAR_Z, 0.62);

    return scene;
}
