// ⛄ Claude Opus 5.6 + Babylon.js  No.04「春、溶けかけ」
// すそが広がった雪玉、ずり落ちた麦わら帽子、垂れたにんじん、水たまりに落ちたボタン。
// 体を伝うしずくと、水たまりに広がる波紋が動く。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, Matrix, Quaternion, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#D9F0FBFF");
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = Color3.FromHexString("#D3EEF6");
    scene.fogDensity = 0.016;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.2, 1.37, 10.6, new Vector3(0, 1.25, 0), scene);
    camera.fov = 0.48;
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 16;
    camera.upperBetaLimit = 1.5;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    // 縦長の画面でも左右が切れないよう、短い辺を基準に画角を決める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.3), scene);
    sky.groundColor = Color3.FromHexString("#C2CDC6");
    sky.intensity = 0.72;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.7, -1, 0.6), scene);
    sun.position.set(-7, 10, -6);
    sun.diffuse = Color3.FromHexString("#FFF0CC");
    sun.intensity = 0.55;
    sun.autoCalcShadowZBounds = true;
    const shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.003;
    shadow.normalBias = 0.02;
    shadow.darkness = 0.2;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const snow = material("snow", "#FFFFFF", 0.35, 60);
    const coal = material("coal", "#26242B", 0.3, 20);
    const carrot = material("carrot", "#F47B20", 0.15);
    const bark = material("bark", "#7A5238", 0.02);
    const wool = material("wool", "#FFFFFF", 0.02);
    const straw = material("straw", "#E6C372", 0.08);
    const grassMat = material("grass", "#FFFFFF", 0.03);
    grassMat.backFaceCulling = false;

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
    skyDome(["#D3EEF6", "#9ED6F5", "#62B4EC", "#3F97DC"]);

    // 野原：水たまりのまわりは平らにし、遠くはなだらかな丘にする。
    const flat = (x, z) => BABYLON.Scalar.Clamp((Math.hypot(x, z) - 2.6) / 5);
    const groundHeight = (x, z) => flat(x, z) * (0.12 * wave(x * 0.8, 1, z * 0.8) + 0.035 * Math.hypot(x, z) * (0.5 + 0.5 * wave(x * 0.14, 5, z * 0.14)));
    const ground = MeshBuilder.CreateGround("ground", { width: 70, height: 70, subdivisions: 140, updatable: true }, scene);
    ground.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i += 3) p[i + 1] = groundHeight(p[i], p[i + 2]) - 0.01;
    }, true);
    ground.material = material("meadow", "#7DB845", 0);
    ground.receiveShadows = true;

    // 水たまりと溶け残りの雪。ふちの半径を角度ごとに変えて、いびつな形にする。
    const puddleEdge = a => 2.15 + 0.22 * Math.sin(a * 3 + 1) + 0.14 * Math.sin(a * 5 + 2.2) + 0.07 * Math.sin(a * 9);
    const slushEdge = a => 1.62 + 0.13 * Math.sin(a * 4 + 0.4) + 0.08 * Math.sin(a * 7 + 1.5);
    function pool(name, edge, height, mat) {
        const pathArray = Array.from({ length: 13 }, (_, i) => Array.from({ length: 121 }, (_, j) => {
            const a = -2 * Math.PI * j / 120, t = i / 12;
            return new Vector3(edge(a) * t * Math.sin(a), height * (1 - t ** 6), edge(a) * t * Math.cos(a));
        }));
        const mesh = MeshBuilder.CreateRibbon(name, { pathArray }, scene);
        mesh.material = mat;
        mesh.receiveShadows = true;
        return mesh;
    }
    const water = material("water", "#5B9FD0", 0.6, 160);
    water.emissiveColor = Color3.FromHexString("#0E2438");
    water.alpha = 0.86;
    pool("puddle", puddleEdge, 0.035, water);
    pool("slush", slushEdge, 0.09, snow);

    // 溶けかけの雪玉：下へ行くほど広がり、しずくの筋で表面が波打つ。
    function meltingBall(name, center, radius, squash, sag) {
        const surface = d => {
            const low = Math.max(0, 0.45 - d.y);
            const a = Math.atan2(d.x, d.z);
            const drip = 0.05 * low * (Math.sin(a * 9 + 2 * Math.sin(a * 2)) + 0.6 * Math.sin(a * 17 + 1));
            const r = radius * (1 + 0.05 * lumps(d.scale(1.3).add(center)) + drip);
            const wide = 1 + sag * low * low;
            return new Vector3(center.x + d.x * r * wide, Math.max(0.03, center.y + d.y * r * squash), center.z + d.z * r * wide);
        };
        const mesh = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 72, updatable: true }, scene);
        mesh.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i += 3) surface(Vector3.FromArray(p, i)).toArray(p, i);
        }, true);
        place(mesh, snow, Vector3.Zero());
        const spot = (yaw, pitch, lift = 0) => {
            const dir = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
            return { dir, at: surface(dir).add(dir.scale(lift)) };
        };
        return { mesh, spot };
    }
    const body = meltingBall("body", new Vector3(0, 0.78, 0), 1.16, 0.8, 0.22);
    const head = meltingBall("head", new Vector3(0.16, 1.98, -0.12), 0.76, 0.84, 0.12);

    // 困り顔：片目が下がり、口は波形、鼻は垂れている。
    stone(head, -0.36, 0.24, 0.092);
    stone(head, 0.38, 0.13, 0.092);
    for (let i = -3; i <= 3; i++) stone(head, 0.02 + 0.13 * i, -0.36 + 0.06 * Math.sin(i * 1.7), 0.044);
    nose(head, 0, 0.04, 0.72, 0.11, 0.42);
    stone(body, 0.02, 0.5, 0.095);
    stone(body, 0.05, 0.02, 0.095);
    place(MeshBuilder.CreateIcoSphere("lost", { radius: 0.095, subdivisions: 1, flat: true }, scene), coal, new Vector3(0.42, 0.09, -1.78)).scaling.y = 0.7;

    // 左腕はだらりと下がり、右腕は草の上に落ちている。
    const shoulder = body.spot(-1.3, 0.35, -0.15).at, hand = new Vector3(-1.95, 0.42, -0.75);
    twig(shoulder, hand, 0.07, 0.04, 0.1);
    [[-0.22, -0.12], [-0.05, -0.27], [-0.3, 0.1]].forEach(([x, y]) => twig(hand, hand.add(new Vector3(x, y, -0.08)), 0.032, 0.016, 0.02));
    const drop = new Vector3(1.45, 0.13, -1.55), end = new Vector3(2.75, 0.2, -0.95);
    twig(drop, end, 0.07, 0.04, 0.04);
    [[0.3, 0.05, 0.22], [0.36, 0.02, -0.08], [0.1, 0.05, -0.3]].forEach(([x, y, z]) => twig(end, end.add(new Vector3(x, y, z)), 0.032, 0.016, 0.02));

    // 麦わら帽子：編み目の段をつけた回転体。
    const hat = new BABYLON.TransformNode("hat", scene);
    const outline = [[0, 0.46], [0.24, 0.45], [0.4, 0.36], [0.46, 0.2], [0.48, 0.02], [0.7, -0.03], [0.95, -0.02], [1.02, 0.02]];
    const profile = BABYLON.Curve3.CreateCatmullRomSpline(outline.map(([x, y]) => new Vector3(x, y, 0)), 9).getPoints()
        .map((p, i) => new Vector3(Math.max(0, p.x), p.y + (i % 2 ? 0.012 : -0.012), 0));
    place(MeshBuilder.CreateLathe("straw", { shape: profile, tessellation: 64, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), straw, Vector3.Zero()).parent = hat;
    place(MeshBuilder.CreateCylinder("ribbon", { height: 0.13, diameterTop: 0.97, diameterBottom: 1.01, tessellation: 48 }, scene), material("ribbon", "#D94F5C", 0.1), new Vector3(0, 0.09, 0)).parent = hat;
    hat.position.set(0.35, 2.62, -0.08);
    hat.rotation.set(-0.16, 0, -0.3);

    // ゆるんだマフラー
    const stripes = t => Math.floor(t) % 2 ? "#FFF4DC" : "#3E9C8F";
    const neck = Array.from({ length: 73 }, (_, i) => {
        const a = 2 * Math.PI * i / 72;
        return { p: new Vector3(0.1 + 0.75 * Math.sin(a), 1.4 - 0.1 * Math.cos(a), -0.08 - 0.72 * Math.cos(a)), n: new Vector3(Math.sin(a), 0.35, -Math.cos(a)) };
    });
    band(neck.map(v => v.p), neck.map(v => v.n), 0.34, 0.2, t => stripes(t * 14));
    const tail = Array.from({ length: 34 }, (_, i) => body.spot(0.58 + 0.06 * Math.sin(i * 0.2), 1 - 1.35 * i / 33, 0.08));
    band(tail.map(v => v.at), tail.map(v => v.dir), 0.31, 0.1, t => stripes(t * 6 + 0.5));

    // 草：1本の葉を thin instance で複製する。
    const blade = new BABYLON.Mesh("blade", scene);
    const leaf = new BABYLON.VertexData();
    leaf.positions = [-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.5, 0.1, 0.36, 0.5, 0.1, 0, 1, 0.4];
    leaf.normals = Array(5).fill([0, 1, -0.2]).flat();
    leaf.colors = [0.62, 0.62, 0.62, 1, 0.62, 0.62, 0.62, 1, 0.9, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 1, 1.15, 1.15, 1.05, 1];
    leaf.indices = [0, 1, 2, 1, 3, 2, 2, 3, 4];
    leaf.applyToMesh(blade);
    blade.material = grassMat;
    blade.receiveShadows = true;
    const matrices = [], colors = [];
    const GREENS = ["#6FAE3A", "#86C24A", "#9CCF57", "#5E9E3C"].map(hex => Color3.FromHexString(hex));
    for (let i = 0; i < 26000; i++) {
        const a = random(0, 2 * Math.PI), r = 1.9 + 11 * random() ** 1.5;
        const x = r * Math.sin(a), z = r * Math.cos(a);
        if (r < puddleEdge(a) + random(-0.08, 0.1)) continue;
        const tall = random(0.14, 0.3) * (1 + 0.04 * r);
        Matrix.Compose(new Vector3(random(0.03, 0.05), tall, tall), Quaternion.RotationYawPitchRoll(random(0, 6.28), random(-0.2, 0.2), 0),
            new Vector3(x, groundHeight(x, z) - 0.02, z)).asArray().forEach(v => matrices.push(v));
        const c = GREENS[Math.floor(random(0, 3.99))];
        colors.push(c.r, c.g, c.b, 1);
    }
    blade.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
    blade.thinInstanceSetBuffer("color", new Float32Array(colors), 4, true);

    // 花：花びら・芯・茎を複製して咲かせる。
    const petals = BABYLON.Mesh.MergeMeshes(Array.from({ length: 6 }, (_, i) => {
        const petal = MeshBuilder.CreateSphere("petal", { diameter: 1, segments: 6 }, scene);
        petal.scaling.set(0.085, 0.025, 0.14);
        petal.position.set(0.085 * Math.sin(i * Math.PI / 3), 0.02, 0.085 * Math.cos(i * Math.PI / 3));
        petal.rotation.set(-0.35, i * Math.PI / 3, 0);
        return petal;
    }), true);
    const heart = MeshBuilder.CreateSphere("heart", { diameter: 0.085, segments: 6 }, scene);
    const stalk = MeshBuilder.CreateCylinder("stalk", { height: 1, diameter: 0.02, tessellation: 5 }, scene);
    petals.material = material("petals", "#FFFFFF", 0.02);
    heart.material = material("heart", "#F7B733", 0.02);
    stalk.material = material("stalk", "#5E9E3C", 0);
    const HUES = ["#FFFFFF", "#F7A8C4", "#C79BEA", "#FFE27A"].map(hex => Color3.FromHexString(hex));
    const tint = [];
    const blooms = Array.from({ length: 90 }, () => {
        const a = random(0, 2 * Math.PI), r = puddleEdge(a) + 0.25 + 7 * random() ** 1.6;
        const x = r * Math.sin(a), z = r * Math.cos(a), h = random(0.24, 0.42);
        const c = HUES[Math.floor(random(0, 3.99))];
        tint.push(c.r, c.g, c.b, 1);
        return { at: new Vector3(x, groundHeight(x, z), z), h, lean: Quaternion.RotationYawPitchRoll(random(0, 6.28), random(-0.5, -0.1), 0) };
    });
    const up = new Vector3(0, 1, 0);
    petals.thinInstanceAdd(blooms.map(b => Matrix.Compose(Vector3.One(), b.lean, b.at.add(up.scale(b.h)))));
    petals.thinInstanceSetBuffer("color", new Float32Array(tint), 4, true);
    heart.thinInstanceAdd(blooms.map(b => Matrix.Compose(Vector3.One(), b.lean, b.at.add(up.scale(b.h + 0.025)))));
    stalk.thinInstanceAdd(blooms.map(b => Matrix.Compose(new Vector3(1, b.h, 1), Quaternion.Identity(), b.at.add(up.scale(b.h / 2)))));

    // 雲
    const puff = material("cloud", "#FFFFFF", 0);
    puff.emissiveColor = Color3.FromHexString("#8FA3B0");
    puff.fogEnabled = false;
    [[-15, 15, 38, 1.5], [13, 19, 44, 1.9], [30, 12, 36, 1.4], [-34, 20, 30, 1.8]].forEach(([x, y, z, size]) => {
        for (const [dx, dy, r] of [[-2.3, 0, 1.1], [-1, 0.6, 1.6], [0.7, 0.8, 1.8], [2.2, 0.1, 1.3], [0, -0.1, 1.5]]) {
            const ball = MeshBuilder.CreateSphere("cloud", { diameter: 2 * r * size, segments: 16 }, scene);
            ball.scaling.y = 0.72;
            ball.position.set(x + dx * size, y + dy * size, z);
            ball.material = puff;
        }
    });

    // ちょうちょ：帽子のつばで羽を休める。
    const butterfly = new BABYLON.TransformNode("butterfly", scene);
    const wingMat = material("wing", "#FFD84D", 0.05);
    wingMat.emissiveColor = Color3.FromHexString("#4A3A00");
    const wings = [-1, 1].map(s => {
        const pivot = new BABYLON.TransformNode("wing", scene);
        pivot.parent = butterfly;
        [[0.13, 0.07, 0.24, 0.19], [0.1, -0.08, 0.17, 0.15]].forEach(([x, z, w, h]) => {
            const wing = MeshBuilder.CreateSphere("wing", { diameter: 1, segments: 12 }, scene);
            wing.scaling.set(w, 0.01, h);
            wing.position.set(x * s, 0, z);
            place(wing, wingMat, wing.position).parent = pivot;
        });
        return { pivot, s };
    });
    const bug = MeshBuilder.CreateCapsule("bug", { height: 0.22, radius: 0.018, orientation: Vector3.Forward() }, scene);
    place(bug, coal, Vector3.Zero()).parent = butterfly;
    butterfly.parent = hat;
    butterfly.position.set(-0.62, 0.05, -0.42);
    butterfly.rotation.set(-0.35, 0.7, 0);

    // しずくと波紋
    const bead = MeshBuilder.CreateSphere("bead", { diameter: 1, segments: 8 }, scene);
    bead.material = material("bead", "#BFE3F7", 1, 120);
    bead.material.emissiveColor = Color3.FromHexString("#20404F");
    bead.alwaysSelectAsActiveMesh = true;
    const beads = Array.from({ length: 16 }, (_, i) => ({ ball: i % 3 ? body : head, yaw: random(-1.4, 1.4), t: random(), speed: random(0.1, 0.22) }));
    const beadMatrices = new Float32Array(beads.length * 16);
    bead.thinInstanceSetBuffer("matrix", beadMatrices, 16, false);
    const ripples = Array.from({ length: 4 }, (_, i) => {
        const ring = MeshBuilder.CreateTorus("ripple", { diameter: 1, thickness: 0.035, tessellation: 40 }, scene);
        ring.material = material("ripple", "#FFFFFF", 0.5);
        const a = [2.75, 3.5, 2.2, 4.1][i];
        ring.position.set(1.85 * Math.sin(a), 0.035, 1.85 * Math.cos(a));
        return ring;
    });
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
        time += dt;
        beads.forEach((b, i) => {
            b.t = (b.t + dt * b.speed) % 1;
            const { at } = b.ball.spot(b.yaw, 0.6 - 1.3 * b.t * b.t, 0.012);
            const size = 0.055 * Math.min(1, b.t * 5, (1 - b.t) * 8);
            Matrix.Compose(new Vector3(size, size * 1.6, size), Quaternion.Identity(), at).copyToArray(beadMatrices, i * 16);
        });
        bead.thinInstanceBufferUpdated("matrix");
        ripples.forEach((ring, i) => {
            const t = (time * 0.45 + i * 0.27) % 1;
            ring.scaling.set(0.08 + 0.5 * t, 0.12, 0.08 + 0.5 * t);
            ring.material.alpha = 0.75 * (1 - t);
        });
        wings.forEach(({ pivot, s }) => { pivot.rotation.z = s * (0.75 + 0.45 * Math.sin(time * 3)); });
    });

    return scene;
};

export default createScene;
