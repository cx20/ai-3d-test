// ⛄ Claude Opus 5.6 + Babylon.js  No.05「夕暮れの親子」
// 耳あての親と、とんがり帽子の子が、1本の長いマフラーを分け合う。足もとには南天の目の雪うさぎ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#F6B48FFF");
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = Color3.FromHexString("#E9A596");
    scene.fogDensity = 0.026;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.12, 1.4, 12.4, new Vector3(0.12, 1.65, 0), scene);
    camera.fov = 0.48;
    camera.lowerRadiusLimit = 5;
    camera.upperRadiusLimit = 18;
    camera.upperBetaLimit = 1.52;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    // 縦長の画面でも左右が切れないよう、短い辺を基準に画角を決める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.5), scene);
    sky.diffuse = Color3.FromHexString("#CDBDF0");
    sky.groundColor = Color3.FromHexString("#8E7FC0");
    sky.intensity = 0.68;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(-1, -0.5, 0.75), scene);
    sun.position.set(9, 6, -7);
    sun.diffuse = Color3.FromHexString("#FFB27A");
    sun.intensity = 0.72;
    sun.autoCalcShadowZBounds = true;
    const shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.003;
    shadow.normalBias = 0.02;
    shadow.darkness = 0.1;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const snow = material("snow", "#FFFFFF", 0.04, 12);
    const coal = material("coal", "#2A2430", 0.3, 20);
    const carrot = material("carrot", "#F47B20", 0.1);
    const bark = material("bark", "#6B4438", 0.02);
    const wool = material("wool", "#FFFFFF", 0.02);
    const needles = material("needles", "#FFFFFF", 0.02);
    const LEAF = "#3A8C78", FROST = "#E4DDF5";

    // 毎回同じ景色になるよう、乱数の種を固定する。
    let seed = 1225;
    const random = (min = 0, max = 1) => {
        seed = (seed * 16807) % 2147483647;
        return min + (max - min) * seed / 2147483647;
    };
    // なめらかな凹凸。雪玉や地面の表面に使う。
    const wave = (x, y, z) => (Math.sin(x * 2.1 + 1.3 * Math.sin(z * 1.7)) + Math.sin(y * 2.7 + 1.1 * Math.sin(x * 1.9))
        + Math.sin(z * 2.3 + 1.2 * Math.sin(y * 2.2))) / 3;
    const lumps = p => 0.6 * wave(p.x, p.y, p.z) + 0.3 * wave(p.x * 2.6 + 3, p.y * 2.6, p.z * 2.6) + 0.12 * wave(p.x * 7, p.y * 7 + 5, p.z * 7);
    // 頂点の法線を少し乱し、雪の粒でざらついた明暗にする。
    function finishSnow(mesh, grain) {
        const positions = mesh.getVerticesData("position"), normals = [];
        BABYLON.VertexData.ComputeNormals(positions, mesh.getIndices(), normals);
        mesh.updateVerticesData("normal", normals.map(n => n + random(-grain, grain)));
        mesh.refreshBoundingInfo();
        mesh.material = snow;
        mesh.receiveShadows = true;
        return mesh;
    }
    // 手で丸めた雪玉。spot(左右の角度, 上下の角度) で、正面を基準に表面の位置と向きを調べられる。
    function snowball(name, center, radius, squash = 0.94, bump = 0.04) {
        const surface = d => {
            const r = radius * (1 + bump * lumps(d.scale(1.6).add(center)));
            return new Vector3(d.x * r, d.y * r * squash, d.z * r).add(center);
        };
        const mesh = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 64, updatable: true }, scene);
        mesh.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i += 3) surface(Vector3.FromArray(p, i)).toArray(p, i);
        }, false);
        finishSnow(mesh, 0.09);
        shadow.addShadowCaster(mesh);
        const spot = (yaw, pitch, lift = 0) => {
            const dir = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
            return { dir, at: surface(dir).add(dir.scale(lift)) };
        };
        return { mesh, spot };
    }
    // 部品の +y 方向を dir に向けて置く。
    function place(mesh, mat, at, dir) {
        mesh.material = mat;
        mesh.position = at;
        if (dir) mesh.rotationQuaternion = BABYLON.Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir, new BABYLON.Quaternion());
        mesh.receiveShadows = true;
        shadow.addShadowCaster(mesh);
        return mesh;
    }
    // 石炭：角ばった小石
    function stone(ball, yaw, pitch, size) {
        const { at, dir } = ball.spot(yaw, pitch, size * 0.2);
        const mesh = MeshBuilder.CreateIcoSphere("coal", { radius: size, subdivisions: 1, flat: true }, scene);
        mesh.scaling.set(1, 0.7, 0.9);
        return place(mesh, coal, at, dir);
    }
    // にんじん：浅い筋の入った回転体
    function nose(ball, yaw, pitch, length, radius, droop = 0) {
        const { at, dir } = ball.spot(yaw, pitch, -0.05);
        const aim = dir.subtract(new Vector3(0, droop, 0)).normalize();
        const shape = Array.from({ length: 31 }, (_, i) => {
            const t = i / 30;
            return new Vector3(radius * Math.max(0, 1 - t) ** 0.75 * (1 + 0.06 * Math.sin(t * 40)), t * length, 0);
        });
        return place(MeshBuilder.CreateLathe("nose", { shape, tessellation: 20 }, scene), carrot, at, aim);
    }
    // 小枝：先へ行くほど細く、少しうねるチューブ
    function twig(from, to, thick, thin, bend = 0.06) {
        const path = Array.from({ length: 13 }, (_, i) => {
            const t = i / 12;
            return Vector3.Lerp(from, to, t).add(new Vector3(0, bend * Math.sin(t * 5), bend * Math.sin(t * 7 + 1)).scale(Math.sin(Math.PI * t)));
        });
        const mesh = MeshBuilder.CreateTube("twig", {
            path, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL,
            radiusFunction: i => (thick + (thin - thick) * i / 12) * (1 + 0.12 * Math.sin(i * 2.3))
        }, scene);
        return place(mesh, bark, Vector3.Zero());
    }
    // マフラー：道のりに沿って、うね編みの断面をつなぐ。outward は帯の表が向く方向。
    function band(path, outward, width, thick, colorAt) {
        const last = path.length - 1;
        const loop = Vector3.Distance(path[0], path[last]) < 0.001;
        const colors = [];
        const pathArray = path.map((p, i) => {
            const next = path[i < last ? i + 1 : loop ? 1 : last];
            const before = path[i > 0 ? i - 1 : loop ? last - 1 : 0];
            const along = next.subtract(before).normalize();
            const side = Vector3.Cross(along, outward[i]).normalize();
            const up = Vector3.Cross(side, along);
            const size = !loop && (i === 0 || i === last) ? 0.05 : 1;
            const color = Color3.FromHexString(colorAt(i / last));
            return Array.from({ length: 41 }, (_, j) => {
                const a = 2 * Math.PI * j / 40;
                const c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7;
                const s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * (1 + 0.14 * Math.cos(c * 15.7));
                colors.push(color.r, color.g, color.b, 1);
                return p.add(side.scale(width / 2 * c)).add(up.scale(thick / 2 * s * size));
            });
        });
        const mesh = MeshBuilder.CreateRibbon("scarf", { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
        mesh.setVerticesData("color", [...colors, ...colors]);
        return place(mesh, wool, Vector3.Zero());
    }
    // 空：高さで色を変えた大きな球
    function skyDome(stops) {
        const dome = MeshBuilder.CreateSphere("sky", { diameter: 160, segments: 32, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
        const positions = dome.getVerticesData("position"), colors = [];
        for (let i = 0; i < positions.length; i += 3) {
            const h = BABYLON.Scalar.Clamp(positions[i + 1] / 80) * (stops.length - 1);
            const k = Math.min(stops.length - 2, Math.floor(h));
            const c = Color3.Lerp(Color3.FromHexString(stops[k]), Color3.FromHexString(stops[k + 1]), h - k);
            colors.push(c.r, c.g, c.b, 1);
        }
        dome.setVerticesData("color", colors);
        const mat = new BABYLON.StandardMaterial("sky", scene);
        mat.disableLighting = true;
        mat.emissiveColor = Color3.White();
        dome.material = mat;
        dome.applyFog = false;
        return dome;
    }
    // 降る雪：小さな粒を動かし、地面まで来たら上へ戻す。
    function snowfall(count, box, size) {
        const flake = MeshBuilder.CreateIcoSphere("flake", { radius: 1, subdivisions: 1 }, scene);
        flake.material = material("flake", "#FFFFFF", 0);
        flake.material.emissiveColor = Color3.FromHexString("#C9D6EA");
        flake.alwaysSelectAsActiveMesh = true;
        const flakes = Array.from({ length: count }, () => ({
            x: random(-box.x, box.x), y: random(0, box.y), z: random(-box.z, box.z),
            r: size * random(0.5, 1.2), speed: random(0.4, 0.8), phase: random(0, 6.28)
        }));
        const matrices = new Float32Array(count * 16);
        flake.thinInstanceSetBuffer("matrix", matrices, 16, false);
        let time = 0;
        scene.onBeforeRenderObservable.add(() => {
            const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
            time += dt;
            flakes.forEach((f, i) => {
                f.y = f.y > dt * f.speed ? f.y - dt * f.speed : box.y;
                const o = i * 16;
                matrices[o] = matrices[o + 5] = matrices[o + 10] = f.r;
                matrices[o + 12] = f.x + 0.25 * Math.sin(time * 0.8 + f.phase);
                matrices[o + 13] = f.y;
                matrices[o + 14] = f.z + 0.25 * Math.cos(time * 0.6 + f.phase);
                matrices[o + 15] = 1;
            });
            flake.thinInstanceBufferUpdated("matrix");
        });
    }
    skyDome(["#F9BE94", "#EE9A97", "#A97FB8", "#5E5FA6", "#3E4A8C"]);

    const SIZE = 44;
    const groundHeight = (x, z) => 0.5 * wave(x * 0.17, 2, z * 0.17) * BABYLON.Scalar.Clamp((Math.hypot(x, z) - 3) / 7)
        + 0.04 * wave(x * 0.9, 2, z * 0.9);
    // 雪原：なだらかな起伏に、足あとのくぼみをつける。
    const ground = MeshBuilder.CreateGround("ground", { width: SIZE, height: SIZE, subdivisions: 220, updatable: true }, scene);
    ground.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i += 3) p[i + 1] = groundHeight(p[i], p[i + 2]);
    }, false);
    finishSnow(ground, 0.05);
    // もみの木：ふちが波打つ円すいを重ね、枝先に雪を積もらせる。
    function fir(x, z, height) {
        const parts = [];
        for (let tier = 0; tier < 5; tier++) {
            const top = height * (1 - tier * 0.165), drop = height * (0.26 + tier * 0.02), reach = height * (0.1 + tier * 0.058);
            const colors = [];
            const pathArray = Array.from({ length: 9 }, (_, i) => Array.from({ length: 37 }, (_, j) => {
                const t = i / 8, a = 2 * Math.PI * j / 36 + tier;
                const r = reach * t * (1 + 0.16 * t * Math.cos(a * 9));
                const c = Color3.Lerp(Color3.FromHexString(LEAF), Color3.FromHexString(FROST), BABYLON.Scalar.Clamp(t * 1.5 - 0.35 + 0.4 * wave(a * 3, tier, t * 4)));
                colors.push(c.r, c.g, c.b, 1);
                return new Vector3(r * Math.sin(a), top - drop * t ** 1.25, r * Math.cos(a));
            }));
            const cone = MeshBuilder.CreateRibbon("fir", { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
            cone.setVerticesData("color", [...colors, ...colors]);
            parts.push(cone);
        }
        const tree = BABYLON.Mesh.MergeMeshes(parts, true);
        tree.rotation.y = random(0, 6.28);
        return place(tree, needles, new Vector3(x, groundHeight(x, z) - 0.05, z));
    }
    [[-7.5, 9, 5.4], [-10.5, 12, 6.4], [-4.6, 13, 5], [3, 15, 5.8], [12.5, 13, 6.4], [15, 9, 5.4], [-13, 7, 5]].forEach(t => fir(...t));

    // 奥の小屋：窓に明かりがともる。
    const cabin = new BABYLON.TransformNode("cabin", scene);
    const logs = material("logs", "#7A4A3A", 0.02);
    for (let i = 0; i < 7; i++) {
        const log = MeshBuilder.CreateCylinder("log", { height: 4.2, diameter: 0.36, tessellation: 12 }, scene);
        log.rotation.z = Math.PI / 2;
        place(log, logs, new Vector3(0, 0.18 + i * 0.32, -1.4)).parent = cabin;
    }
    place(MeshBuilder.CreateBox("room", { width: 3.8, height: 2.3, depth: 2.7 }, scene), logs, new Vector3(0, 1.15, 0)).parent = cabin;
    for (const s of [-1, 1]) {
        const slope = MeshBuilder.CreateBox("roof", { width: 4.8, height: 0.42, depth: 2.6 }, scene);
        place(slope, snow, new Vector3(0, 2.95, 0.98 * s)).parent = cabin;
        slope.rotation.x = 0.66 * s;
    }
    place(MeshBuilder.CreateBox("chimney", { width: 0.5, height: 1.5, depth: 0.5 }, scene), logs, new Vector3(1.3, 3.6, 0.5)).parent = cabin;
    const lit = material("lit", "#000000", 0);
    lit.emissiveColor = Color3.FromHexString("#FFD873");
    for (const x of [-1.05, 1.05]) {
        place(MeshBuilder.CreateBox("window", { width: 0.95, height: 0.95, depth: 0.1 }, scene), lit, new Vector3(x, 1.25, -1.58)).parent = cabin;
        place(MeshBuilder.CreateBox("frame", { width: 0.95, height: 0.08, depth: 0.14 }, scene), bark, new Vector3(x, 1.25, -1.6)).parent = cabin;
        place(MeshBuilder.CreateBox("frame", { width: 0.08, height: 0.95, depth: 0.14 }, scene), bark, new Vector3(x, 1.25, -1.6)).parent = cabin;
    }
    cabin.position.set(6.6, groundHeight(6.6, 11) - 0.1, 11);
    cabin.rotation.y = 0.35;

    // 親
    const papa = { x: -1.0, z: 0.15 };
    const papaBody = snowball("papaBody", new Vector3(papa.x, 1.0, papa.z), 1.12);
    const papaHead = snowball("papaHead", new Vector3(papa.x + 0.03, 2.5, papa.z - 0.04), 0.76);
    for (const s of [-1, 1]) stone(papaHead, 0.12 + 0.35 * s, 0.2, 0.082);
    for (let i = -3; i <= 3; i++) stone(papaHead, 0.12 + 0.145 * i, -0.42 + 0.024 * i * i, 0.043);
    nose(papaHead, 0.12, 0.02, 0.7, 0.105);
    [0.36, 0.0, -0.34].forEach(pitch => stone(papaBody, 0.06, pitch, 0.082));

    // 子：少し上を向いて親を見る。
    const kid = { x: 1.32, z: -0.1 };
    const kidBody = snowball("kidBody", new Vector3(kid.x, 0.62, kid.z), 0.72);
    const kidHead = snowball("kidHead", new Vector3(kid.x - 0.02, 1.6, kid.z - 0.03), 0.53);
    for (const s of [-1, 1]) stone(kidHead, -0.3 + 0.36 * s, 0.24, 0.066);
    for (let i = -2; i <= 2; i++) stone(kidHead, -0.3 + 0.16 * i, -0.34 + 0.04 * i * i, 0.034);
    nose(kidHead, -0.3, 0.06, 0.42, 0.075);
    [0.3, -0.1].forEach(pitch => stone(kidBody, -0.1, pitch, 0.06));

    // 腕：親子の手は真ん中でつながる。
    const joint = new Vector3(0.42, 0.86, -0.42);
    twig(papaBody.spot(1.25, 0.2, -0.15).at, joint, 0.065, 0.035);
    twig(kidBody.spot(-1.25, 0.25, -0.12).at, joint.add(new Vector3(-0.06, 0.02, -0.03)), 0.048, 0.028, 0.03);
    [[0.14, 0.12], [0.17, -0.06]].forEach(([x, y]) => twig(joint, joint.add(new Vector3(x, y, -0.03)), 0.026, 0.014, 0.01));
    const greet = new Vector3(-2.85, 2.35, -0.3);
    twig(papaBody.spot(-1.35, 0.4, -0.15).at, greet, 0.065, 0.038);
    [[-0.28, 0.1], [-0.12, 0.34], [0.1, 0.32]].forEach(([x, y]) => twig(greet, greet.add(new Vector3(x, y, 0)), 0.03, 0.016, 0.02));
    const cheer = new Vector3(2.4, 1.42, -0.3);
    twig(kidBody.spot(1.35, 0.4, -0.12).at, cheer, 0.048, 0.028);
    [[0.2, 0.06], [0.08, 0.24]].forEach(([x, y]) => twig(cheer, cheer.add(new Vector3(x, y, 0)), 0.024, 0.013, 0.02));

    // 1本のマフラー：親の首を1周し、たるみながら子の首へ渡る。
    const path = [], outward = [];
    const wrap = (center, radius, from, to) => {
        for (let i = 0; i <= 60; i++) {
            const a = from + (to - from) * i / 60, r = radius + 0.07 * (from < -1 ? i / 60 : 1 - i / 60);
            path.push(center.add(new Vector3(r * Math.sin(a), 0.03 * Math.cos(a), -r * Math.cos(a))));
            outward.push(new Vector3(Math.sin(a), 0.1, -Math.cos(a)));
        }
    };
    wrap(new Vector3(papa.x + 0.02, 1.95, papa.z - 0.02), 0.63, 0.35 - 2 * Math.PI, 0.35);
    const start = path[path.length - 1];
    const kidNeck = new Vector3(kid.x - 0.01, 1.2, kid.z - 0.02);
    const goal = kidNeck.add(new Vector3(0.49 * Math.sin(-0.45), 0.03, -0.49 * Math.cos(-0.45)));
    for (let i = 1; i < 40; i++) {
        const t = i / 40, bow = 4 * t * (1 - t);
        path.push(Vector3.Lerp(start, goal, t).add(new Vector3(0, -0.22 * bow, -0.2 * bow)));
        outward.push(Vector3.Lerp(new Vector3(0.34, 0.1, -0.94), new Vector3(-0.43, 0.1, -0.9), t));
    }
    wrap(kidNeck, 0.42, -0.45, -0.45 + 2 * Math.PI);
    band(path, outward, 0.3, 0.17, t => Math.floor(t * 44) % 2 ? "#FFF1DC" : "#D6453F");
    for (const [ball, yaw, end, width] of [[papaBody, -0.42, 0.3, 0.29], [kidBody, 0.5, 0.2, 0.22]]) {
        const tail = Array.from({ length: 24 }, (_, i) => ball.spot(yaw + 0.04 * Math.sin(i * 0.25), 1.1 - (1.1 - end) * i / 23, 0.09));
        band(tail.map(v => v.at), tail.map(v => v.dir), width, 0.09, t => Math.floor(t * 5) % 2 ? "#FFF1DC" : "#D6453F");
    }

    // 親の耳あて
    const muff = new BABYLON.TransformNode("muff", scene);
    const arch = Array.from({ length: 33 }, (_, i) => {
        const a = Math.PI * i / 32;
        return new Vector3(-0.8 * Math.cos(a), 0.82 * Math.sin(a), 0);
    });
    place(MeshBuilder.CreateTube("arch", { path: arch, radius: 0.045, tessellation: 10 }, scene), material("arch", "#4A5FA8", 0.3), Vector3.Zero()).parent = muff;
    for (const s of [-1, 1]) {
        const pad = MeshBuilder.CreateSphere("pad", { diameter: 0.56, segments: 28, updatable: true }, scene);
        pad.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i++) p[i] *= random(0.93, 1.07);
        });
        pad.scaling.x = 0.62;
        place(pad, material("pad", "#7FA2E8", 0), new Vector3(0.8 * s, -0.02, 0)).parent = muff;
    }
    muff.position.set(papa.x + 0.03, 2.52, papa.z);
    muff.rotation.set(0.1, -0.12, 0.03);

    // 子のとんがり帽子：先が少し曲がった、うね編みの円すい。
    const cone = Array.from({ length: 22 }, (_, i) => {
        const t = i / 21;
        const r = 0.47 * (1 - t) ** 0.85 + 0.02;
        return Array.from({ length: 121 }, (_, j) => {
            const a = 2 * Math.PI * j / 120, k = r * (1 + 0.04 * Math.cos(a * 20));
            return new Vector3(k * Math.sin(a) + 0.3 * t * t, 0.95 * t - 0.12 * t ** 3, k * Math.cos(a));
        });
    });
    const cap = new BABYLON.TransformNode("cap", scene);
    place(MeshBuilder.CreateRibbon("cone", { pathArray: cone, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), material("cone", "#F2B441", 0.02), Vector3.Zero()).parent = cap;
    place(MeshBuilder.CreateTorus("cuff", { diameter: 0.92, thickness: 0.17, tessellation: 48 }, scene), material("cuff", "#FFF1DC", 0), new Vector3(0, 0.02, 0)).parent = cap;
    const bobble = MeshBuilder.CreateSphere("bobble", { diameter: 0.24, segments: 18, updatable: true }, scene);
    bobble.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i++) p[i] *= random(0.88, 1.12);
    });
    place(bobble, scene.getMaterialByName("cuff"), new Vector3(0.32, 0.84, 0)).parent = cap;
    cap.position.set(kid.x + 0.03, 1.88, kid.z);
    cap.rotation.set(0.05, 0, -0.14);

    // 雪うさぎ：半球の雪に、葉の耳と南天の実の目。
    const berry = material("berry", "#D3202C", 0.6, 60);
    const green = material("green", "#3F7D45", 0.25);
    green.backFaceCulling = false;
    [[0.05, -1.75, 0.36, 0.5], [2.35, -1.2, 0.28, -0.35]].forEach(([x, z, size, turn]) => {
        const rabbit = new BABYLON.TransformNode("rabbit", scene);
        const lump = MeshBuilder.CreateSphere("rabbit", { diameter: 2, segments: 32, updatable: true }, scene);
        lump.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i += 3) {
                const k = 1 + 0.03 * lumps(new Vector3(p[i] * 2, p[i + 1] * 2, p[i + 2] * 2));
                p[i] *= 0.82 * k; p[i + 1] *= p[i + 1] < 0 ? 0.2 : 0.85 * k; p[i + 2] *= 1.2 * k;
            }
        }, false);
        finishSnow(lump, 0.09);
        shadow.addShadowCaster(lump);
        lump.parent = rabbit;
        for (const s of [-1, 1]) {
            place(MeshBuilder.CreateSphere("eye", { diameter: 0.2, segments: 14 }, scene), berry, new Vector3(0.38 * s, 0.42, -0.86)).parent = rabbit;
            const leafPath = Array.from({ length: 13 }, (_, i) => {
                const t = i / 12, w = 0.2 * Math.sin(Math.PI * t ** 0.8);
                return [-1, -0.5, 0, 0.5, 1].map(k => new Vector3(k * w, 0.05 * Math.abs(k) * w * 8 + 0.12 * Math.sin(t * 2), t * 0.85));
            });
            const ear = place(MeshBuilder.CreateRibbon("ear", { pathArray: leafPath }, scene), green, new Vector3(0.26 * s, 0.76, -0.4));
            ear.rotation.set(-0.42, 0.28 * s, 0);
            ear.parent = rabbit;
        }
        rabbit.scaling.setAll(size);
        rabbit.position.set(x, groundHeight(x, z), z);
        rabbit.rotation.y = turn;
    });

    snowfall(300, new Vector3(8, 9, 8), 0.03);
    return scene;
};

export default createScene;
