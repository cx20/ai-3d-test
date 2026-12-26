const createScene = function () {
    const scene = new BABYLON.Scene(sceneEngineOrDefault());
    function sceneEngineOrDefault() {
        return engine;
    }

    scene.clearColor = new BABYLON.Color4(0.97, 0.95, 0.90, 1);

    // Camera framed from the front so ears and whisker tips fit generously
    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2 - 0.04,
        6.3,
        new BABYLON.Vector3(0, 0.30, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.minZ = 0.1;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 14;
    camera.wheelDeltaPercentage = 0.01;

    // Soft three-point lighting to bring out fur flow and volume
    const hemiLight = new BABYLON.HemisphericLight("hemiLight", new BABYLON.Vector3(0.15, 1, -0.35), scene);
    hemiLight.intensity = 0.92;
    hemiLight.diffuse = new BABYLON.Color3(1.0, 0.98, 0.94);
    hemiLight.groundColor = new BABYLON.Color3(0.76, 0.60, 0.40);

    const keyLight = new BABYLON.DirectionalLight("keyLight", new BABYLON.Vector3(0.35, -0.55, 0.75), scene);
    keyLight.intensity = 0.72;
    keyLight.diffuse = new BABYLON.Color3(1.0, 0.96, 0.88);

    const rimLight = new BABYLON.DirectionalLight("rimLight", new BABYLON.Vector3(-0.5, -0.25, -0.8), scene);
    rimLight.intensity = 0.32;
    rimLight.diffuse = new BABYLON.Color3(1.0, 0.94, 0.80);

    // Deterministic PRNG for consistent fur placement
    let seed = 4219;
    const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };

    const root = new BABYLON.TransformNode("catRoot", scene);

    // Helper for simple matte/satin materials
    const makeMat = (name, r, g, b, spec = 0.08, power = 16) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        m.specularPower = power;
        return m;
    };

    // Ellipsoid dimensions for the round yellow face
    const rx = 1.60;
    const ry = 1.42;
    const rz = 1.26;

    const zSurfaceFront = (x, y) => {
        const v = 1 - (x * x) / (rx * rx) - (y * y) / (ry * ry);
        return -rz * Math.sqrt(Math.max(0, v));
    };

    const surfaceNormal = (x, y, z) => {
        return new BABYLON.Vector3(x / (rx * rx), y / (ry * ry), z / (rz * rz)).normalize();
    };

    // Base head mesh (undercoat beneath the fur)
    const headBase = BABYLON.MeshBuilder.CreateSphere("headBase", { diameter: 2, segments: 32 }, scene);
    headBase.scaling.set(rx, ry, rz);
    headBase.material = makeMat("headBaseMat", 0.95, 0.75, 0.23, 0.04, 12);
    headBase.parent = root;

    // Subtle cheek plumpness undercoat
    const cheekMat = makeMat("cheekBaseMat", 0.96, 0.77, 0.25, 0.04, 12);
    for (const side of [-1, 1]) {
        const cheek = BABYLON.MeshBuilder.CreateSphere("cheek_" + side, { diameter: 1, segments: 20 }, scene);
        cheek.scaling.set(0.92, 0.76, 0.72);
        cheek.position.set(side * 0.92, -0.34, -0.36);
        cheek.material = cheekMat;
        cheek.parent = root;
    }

    // Triangular ears (outer yellow cone + inner pink cone)
    const earOuterMat = makeMat("earOuterMat", 0.94, 0.73, 0.21, 0.05, 12);
    const earInnerMat = makeMat("earInnerMat", 0.95, 0.62, 0.66, 0.05, 16);
    const earRoots = [];

    for (const side of [-1, 1]) {
        const earRoot = new BABYLON.TransformNode("earRoot_" + side, scene);
        earRoot.parent = root;
        earRoot.position.set(side * 0.94, 1.06, -0.02);
        earRoot.rotation.set(-0.08, side * 0.10, -side * 0.42);

        const outerEar = BABYLON.MeshBuilder.CreateCylinder(
            "outerEar_" + side,
            { diameterTop: 0, diameterBottom: 1.04, height: 1.16, tessellation: 18 },
            scene
        );
        outerEar.position.set(0, 0.58, 0);
        outerEar.scaling.set(1.0, 1.0, 0.52);
        outerEar.material = earOuterMat;
        outerEar.parent = earRoot;

        const innerEar = BABYLON.MeshBuilder.CreateCylinder(
            "innerEar_" + side,
            { diameterTop: 0, diameterBottom: 0.66, height: 0.74, tessellation: 16 },
            scene
        );
        innerEar.position.set(0, 0.45, -0.18);
        innerEar.rotation.x = 0.18;
        innerEar.scaling.set(1.0, 1.0, 0.26);
        innerEar.material = earInnerMat;
        innerEar.parent = earRoot;

        earRoot.computeWorldMatrix(true);
        earRoots.push({ side, node: earRoot });
    }

    // ---- Fur system using fine cone tufts (MeshBuilder.CreateCylinder with diameterTop: 0) ----
    const furProto = BABYLON.MeshBuilder.CreateCylinder(
        "furTuft",
        { diameterTop: 0, diameterBottom: 0.34, height: 1.0, tessellation: 6 },
        scene
    );
    furProto.bakeTransformIntoVertices(BABYLON.Matrix.Translation(0, 0.5, 0));
    const furMat = makeMat("furMat", 1, 1, 1, 0.06, 10);
    furMat.backFaceCulling = true;
    furProto.material = furMat;
    furProto.alwaysSelectAsActiveMesh = true;
    furProto.parent = root;

    const upVec = new BABYLON.Vector3(0, 1, 0);
    const quatFromUpToDir = (dir) => {
        const dot = BABYLON.Vector3.Dot(upVec, dir);
        if (dot > 0.9999) return BABYLON.Quaternion.Identity();
        if (dot < -0.9999) return BABYLON.Quaternion.RotationAxis(new BABYLON.Vector3(1, 0, 0), Math.PI);
        const axis = BABYLON.Vector3.Cross(upVec, dir).normalize();
        const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
        return BABYLON.Quaternion.RotationAxis(axis, angle);
    };

    const furTransforms = [];
    const furColors = [];

    const pushFur = (pos, dir, radius, length, r, g, b) => {
        const d = dir.clone().normalize();
        const q = quatFromUpToDir(d);
        const m = BABYLON.Matrix.Compose(new BABYLON.Vector3(radius, length, radius), q, pos);
        furTransforms.push(m);
        furColors.push(r, g, b, 1);
    };

    // Determine whether a point on the forehead belongs to one of the 3 tabby stripes
    const isForeheadStripe = (x, y, z) => {
        if (z > -0.15 || y < 0.44 || y > 1.30) return false;
        const t = (y - 0.44) / 0.86;
        const halfW = 0.105 * (1 - 0.25 * t);
        if (Math.abs(x) < halfW * 1.12) return true;
        const sideCenter = 0.36 + 0.14 * t;
        if (Math.abs(Math.abs(x) - sideCenter) < halfW) return true;
        return false;
    };

    // Main face fur via jittered Fibonacci sphere distribution
    const faceTuftCount = 3000;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < faceTuftCount; i++) {
        const u = 1 - (2 * (i + 0.5)) / faceTuftCount;
        const rad = Math.sqrt(Math.max(0, 1 - u * u));
        const theta = goldenAngle * i + (rand() - 0.5) * 0.08;

        const sx = Math.cos(theta) * rad;
        const sy = u + (rand() - 0.5) * 0.02;
        const sz = Math.sin(theta) * rad;
        const lenNorm = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        const nx = sx / lenNorm;
        const ny = sy / lenNorm;
        const nz = sz / lenNorm;

        const px = nx * rx;
        const py = ny * ry;
        const pz = nz * rz;

        // Keep eyes, nose, and mouth clear so features sit cleanly on the surface
        if (pz < -0.4) {
            const distLeftEye = Math.hypot(px + 0.62, py - 0.14);
            const distRightEye = Math.hypot(px - 0.62, py - 0.14);
            if (distLeftEye < 0.23 || distRightEye < 0.23) continue;
            const distNose = Math.hypot(px, py + 0.16);
            if (distNose < 0.15) continue;
        }

        const n = surfaceNormal(px, py, pz);

        // Natural feline fur flow radiating outward from the nose bridge
        let flow;
        if (pz < 0.15) {
            const fromNose = new BABYLON.Vector3(px, py + 0.12, pz * 0.15);
            if (py < -0.42) {
                fromNose.y -= 0.45;
            } else if (Math.abs(px) > 0.55 && py < 0.35) {
                fromNose.x *= 1.35;
                fromNose.y -= 0.18;
            }
            flow = fromNose.lengthSquared() > 1e-4 ? fromNose.normalize() : new BABYLON.Vector3(0, 1, 0);
        } else {
            flow = new BABYLON.Vector3(px * 0.35, -0.85, 0.55).normalize();
        }

        // Project flow onto tangent plane
        const dotNF = BABYLON.Vector3.Dot(flow, n);
        const tangent = flow.subtract(n.scale(dotNF));
        if (tangent.lengthSquared() > 1e-5) {
            tangent.normalize();
        }

        // Blend surface normal and tangent flow for short fluffy lift
        const rimFactor = Math.max(0, 1 - Math.abs(pz / rz));
        const nearMuzzle = pz < -0.5 && Math.hypot(px, py + 0.32) < 0.62;
        const lift = nearMuzzle ? 0.30 : 0.38 + rimFactor * 0.16;
        const furDir = n.scale(lift).add(tangent.scale(1.0)).normalize();

        // Subtle jitter for organic fluffiness
        furDir.x += (rand() - 0.5) * 0.14;
        furDir.y += (rand() - 0.5) * 0.14;
        furDir.z += (rand() - 0.5) * 0.14;
        furDir.normalize();

        let tuftLen = 0.17 + rimFactor * 0.08 + rand() * 0.05;
        let tuftRad = 0.20 + rimFactor * 0.07 + rand() * 0.05;
        if (nearMuzzle) {
            tuftLen *= 0.68;
            tuftRad *= 0.80;
        }

        // Color palette matching the yellow cat emoji
        const v = (rand() - 0.5) * 0.06;
        let cr = 0.97 + v;
        let cg = 0.79 + v * 0.9;
        let cb = 0.26 + v * 0.5;

        if (isForeheadStripe(px, py, pz)) {
            cr = 0.66 + v * 0.8;
            cg = 0.34 + v * 0.6;
            cb = 0.10 + v * 0.3;
            tuftLen *= 0.95;
        } else if (nearMuzzle) {
            cr = 0.99 + v * 0.4;
            cg = 0.89 + v * 0.4;
            cb = 0.48 + v * 0.4;
        } else if (py < -0.85 || pz > 0.4) {
            cr = 0.90 + v;
            cg = 0.68 + v * 0.8;
            cb = 0.18 + v * 0.4;
        } else if (Math.abs(px) > 1.15 && py < 0.15 && py > -0.65) {
            // Fluffy cheek highlight
            cr = 0.99 + v * 0.4;
            cg = 0.84 + v * 0.4;
            cb = 0.34 + v * 0.4;
            tuftLen *= 1.16;
        }

        const basePos = new BABYLON.Vector3(px, py, pz).subtract(n.scale(0.035));
        pushFur(basePos, furDir, tuftRad, tuftLen, cr, cg, cb);
    }

    // Extra dense fur tufts along the 3 forehead stripes so they read crisply as fur
    const stripeCenters = [-1, 0, 1];
    for (const sIdx of stripeCenters) {
        for (let k = 0; k < 55; k++) {
            const t = k / 54;
            const py = 0.46 + t * 0.80 + (rand() - 0.5) * 0.02;
            const centerX = sIdx === 0 ? 0 : sIdx * (0.36 + 0.14 * t);
            const width = sIdx === 0 ? 0.10 : 0.085;
            const px = centerX + (rand() - 0.5) * width * 1.5;
            const pz = zSurfaceFront(px, py);
            const n = surfaceNormal(px, py, pz);

            const flow = new BABYLON.Vector3(sIdx * 0.22, 1.0, 0.18).normalize();
            const tangent = flow.subtract(n.scale(BABYLON.Vector3.Dot(flow, n))).normalize();
            const dir = n.scale(0.36).add(tangent).normalize();

            const v = (rand() - 0.5) * 0.06;
            const basePos = new BABYLON.Vector3(px, py, pz).subtract(n.scale(0.025));
            pushFur(
                basePos,
                dir,
                0.18 + rand() * 0.04,
                0.16 + rand() * 0.04,
                0.63 + v,
                0.31 + v * 0.6,
                0.09 + v * 0.3
            );
        }
    }

    // Fluffy fur on both ears (outer surface, edges, and soft inner ear tufts)
    for (const ear of earRoots) {
        const worldMat = ear.node.getWorldMatrix();
        const rotMat = worldMat.getRotationMatrix();

        // Outer ear fur flowing toward the ear tip
        for (let i = 0; i < 260; i++) {
            const h = Math.pow(rand(), 0.78); // 0 at base, 1 at tip
            const angle = rand() * Math.PI * 2;
            const rAtH = 0.52 * (1 - h * 0.94);

            const lx = Math.cos(angle) * rAtH;
            const ly = h * 1.14;
            const lz = Math.sin(angle) * rAtH * 0.52;

            // Leave the pink inner face mostly open for the pink triangle
            if (lz < -0.05 && Math.abs(lx) < rAtH * 0.65 && h > 0.10 && h < 0.78) continue;

            const localPos = new BABYLON.Vector3(lx, ly, lz);
            const localOut = new BABYLON.Vector3(Math.cos(angle), 0.32, Math.sin(angle) * 0.7).normalize();
            const localDir = localOut.scale(0.45).add(new BABYLON.Vector3(0, 1, 0)).normalize();

            const wPos = BABYLON.Vector3.TransformCoordinates(localPos, worldMat);
            const wDir = BABYLON.Vector3.TransformNormal(localDir, rotMat).normalize();

            const v = (rand() - 0.5) * 0.06;
            const isTip = h > 0.75;
            pushFur(
                wPos,
                wDir,
                (isTip ? 0.14 : 0.19) + rand() * 0.04,
                (isTip ? 0.15 : 0.19) + rand() * 0.05,
                0.96 + v,
                0.76 + v * 0.8,
                0.23 + v * 0.4
            );
        }

        // Soft cream ear-furnishing tufts near the inner ear opening
        for (let i = 0; i < 28; i++) {
            const t = rand();
            const lx = -ear.side * (0.24 - t * 0.12);
            const ly = 0.16 + t * 0.42;
            const lz = -0.20 + t * 0.05;
            const localPos = new BABYLON.Vector3(lx, ly, lz);
            const localDir = new BABYLON.Vector3(ear.side * 0.85, 0.45 + rand() * 0.25, -0.22).normalize();

            const wPos = BABYLON.Vector3.TransformCoordinates(localPos, worldMat);
            const wDir = BABYLON.Vector3.TransformNormal(localDir, rotMat).normalize();
            const v = (rand() - 0.5) * 0.04;
            pushFur(wPos, wDir, 0.13 + rand() * 0.03, 0.17 + rand() * 0.05, 0.99 + v, 0.92 + v, 0.70 + v);
        }
    }

    // Upload all fur instances in a single thin-instance batch
    const matrixData = new Float32Array(furTransforms.length * 16);
    for (let i = 0; i < furTransforms.length; i++) {
        furTransforms[i].copyToArray(matrixData, i * 16);
    }
    const colorData = new Float32Array(furColors);
    furProto.thinInstanceSetBuffer("matrix", matrixData, 16, true);
    furProto.thinInstanceSetBuffer("color", colorData, 4, true);

    // ---- Facial features placed cleanly along the curved front surface ----

    // Black glossy eyes with subtle 3D specular highlight beads
    const eyeMat = makeMat("eyeMat", 0.09, 0.07, 0.06, 0.75, 64);
    const highlightMat = makeMat("highlightMat", 1, 1, 1, 0.1, 16);
    highlightMat.emissiveColor = new BABYLON.Color3(0.45, 0.45, 0.45);

    for (const side of [-1, 1]) {
        const ex = side * 0.62;
        const ey = 0.14;
        const ez = zSurfaceFront(ex, ey);
        const n = surfaceNormal(ex, ey, ez);

        const eyeGroup = new BABYLON.TransformNode("eyeGroup_" + side, scene);
        eyeGroup.parent = root;
        eyeGroup.position = new BABYLON.Vector3(ex, ey, ez).add(n.scale(0.06));
        eyeGroup.lookAt(eyeGroup.position.add(n));

        const eye = BABYLON.MeshBuilder.CreateSphere("eye_" + side, { diameter: 0.36, segments: 24 }, scene);
        eye.scaling.set(0.92, 1.08, 0.56);
        eye.material = eyeMat;
        eye.parent = eyeGroup;

        const hl1 = BABYLON.MeshBuilder.CreateSphere("hl1_" + side, { diameter: 0.09, segments: 12 }, scene);
        hl1.position.set(-0.055, 0.065, 0.088);
        hl1.material = highlightMat;
        hl1.parent = eyeGroup;

        const hl2 = BABYLON.MeshBuilder.CreateSphere("hl2_" + side, { diameter: 0.042, segments: 10 }, scene);
        hl2.position.set(0.05, -0.05, 0.092);
        hl2.material = highlightMat;
        hl2.parent = eyeGroup;
    }

    // Small rounded inverted-triangle pink nose
    const noseMat = makeMat("noseMat", 0.90, 0.44, 0.52, 0.35, 32);
    const noseY = -0.16;
    const noseZ = zSurfaceFront(0, noseY);
    const noseGroup = new BABYLON.TransformNode("noseGroup", scene);
    noseGroup.parent = root;
    noseGroup.position.set(0, noseY, noseZ - 0.09);

    const noseCone = BABYLON.MeshBuilder.CreateCylinder(
        "noseCone",
        { diameterTop: 0, diameterBottom: 0.23, height: 0.17, tessellation: 18 },
        scene
    );
    noseCone.rotation.z = Math.PI;
    noseCone.scaling.set(1.05, 1.0, 0.62);
    noseCone.position.set(0, -0.01, 0);
    noseCone.material = noseMat;
    noseCone.parent = noseGroup;

    const noseTop = BABYLON.MeshBuilder.CreateSphere("noseTop", { diameter: 0.22, segments: 16 }, scene);
    noseTop.scaling.set(1.12, 0.54, 0.66);
    noseTop.position.set(0, 0.055, 0);
    noseTop.material = noseMat;
    noseTop.parent = noseGroup;

    // Subtle fluffy muzzle puffs under the nose
    const muzzleMat = makeMat("muzzleMat", 0.99, 0.89, 0.48, 0.04, 10);
    for (const side of [-1, 1]) {
        const mx = side * 0.21;
        const my = -0.34;
        const mz = zSurfaceFront(mx, my);
        const puff = BABYLON.MeshBuilder.CreateSphere("muzzle_" + side, { diameter: 0.36, segments: 16 }, scene);
        puff.scaling.set(1.15, 0.88, 0.52);
        puff.position.set(mx, my, mz - 0.02);
        puff.material = muzzleMat;
        puff.parent = root;
    }

    // ω-shaped mouth following the front curvature of the face
    const darkFeatureMat = makeMat("darkFeatureMat", 0.22, 0.13, 0.08, 0.18, 24);
    const surfacePoint = (x, y, offset) => {
        const z = zSurfaceFront(x, y);
        const n = surfaceNormal(x, y, z);
        return new BABYLON.Vector3(x, y, z).add(n.scale(offset));
    };

    // Short vertical philtrum from nose to mouth center
    const philtrumPath = [];
    for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const y = -0.22 - t * 0.16;
        philtrumPath.push(surfacePoint(0, y, 0.11));
    }
    const philtrum = BABYLON.MeshBuilder.CreateTube(
        "philtrum",
        { path: philtrumPath, radius: 0.032, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL },
        scene
    );
    philtrum.material = darkFeatureMat;
    philtrum.parent = root;

    // Left and right U-curves forming the ω mouth
    for (const side of [-1, 1]) {
        const curvePath = [];
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = side * t * 0.44;
            const y = -0.38 - Math.sin(t * Math.PI) * 0.15 + t * 0.06;
            curvePath.push(surfacePoint(x, y, 0.115));
        }
        const halfMouth = BABYLON.MeshBuilder.CreateTube(
            "mouth_" + side,
            { path: curvePath, radius: 0.034, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL },
            scene
        );
        halfMouth.material = darkFeatureMat;
        halfMouth.parent = root;
    }

    // Left and right whiskers (3 per side, gently tapered and curved outward)
    const whiskerConfigs = [
        { y0: -0.11, dy: 0.16, lenX: 1.32, bendY: 0.05 },
        { y0: -0.27, dy: -0.02, lenX: 1.40, bendY: 0.02 },
        { y0: -0.43, dy: -0.21, lenX: 1.28, bendY: -0.03 },
    ];

    for (const side of [-1, 1]) {
        whiskerConfigs.forEach((cfg, idx) => {
            const startX = side * 1.08;
            const startY = cfg.y0;
            const startZ = zSurfaceFront(startX, startY) - 0.05;
            const steps = 14;
            const path = [];

            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                const x = startX + side * cfg.lenX * t;
                const y = startY + cfg.dy * t + Math.sin(t * Math.PI) * cfg.bendY;
                const z = startZ + t * t * 0.28;
                path.push(new BABYLON.Vector3(x, y, z));
            }

            const whisker = BABYLON.MeshBuilder.CreateTube(
                "whisker_" + side + "_" + idx,
                {
                    path,
                    radiusFunction: (i) => 0.032 * (1 - 0.58 * (i / steps)),
                    tessellation: 10,
                    cap: BABYLON.Mesh.CAP_ALL,
                },
                scene
            );
            whisker.material = darkFeatureMat;
            whisker.parent = root;
        });
    }

    return scene;
};
