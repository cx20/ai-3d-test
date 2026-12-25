// ⛄ Claude Opus 5.6 + Babylon.js  No.02「夜の灯り」
// 3段の雪だるまにシルクハット。体に巻いた電球の光を、近くの雪の色に焼き込んでいる。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#141B3AFF");
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = Color3.FromHexString("#27315F");
    scene.fogDensity = 0.03;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.25, 1.44, 13, new Vector3(0, 2.6, 0), scene);
    camera.fov = 0.5;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.4), scene);
    sky.groundColor = Color3.FromHexString("#7F86B8");
    sky.intensity = 0.72;
    const moon = new BABYLON.DirectionalLight("moon", new Vector3(-0.8, -0.8, 0.45), scene);
    moon.position.set(8, 9, -6);
    moon.intensity = 0.45;
    moon.autoCalcShadowZBounds = true;
    const shadow = new BABYLON.ShadowGenerator(2048, moon);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.003;
    shadow.normalBias = 0.02;
    shadow.darkness = 0.25;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const snow = material("snow", "#FFFFFF", 0.03, 12);
    const coal = material("coal", "#1B1A24", 0.4, 20);
    const carrot = material("carrot", "#EF7A2A", 0.1);
    const bark = material("bark", "#5A4038", 0.02);
    const felt = material("felt", "#23263D", 0.12, 12);
    const ribbon = material("ribbon", "#C8324A", 0.2);
    const cord = material("cord", "#1D3B33", 0.1);
    const iron = material("iron", "#2B2E3E", 0.4, 40);
    const needles = material("needles", "#FFFFFF", 0.02);
    const LEAF = "#16263F", FROST = "#7F92C9";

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
    const dome = skyDome(["#3A3F78", "#222A5C", "#141B40", "#0C1230"]);
    // 星と月
    const star = MeshBuilder.CreateIcoSphere("star", { radius: 1, subdivisions: 1 }, scene);
    star.material = material("star", "#000000", 0);
    star.material.emissiveColor = Color3.FromHexString("#FFF6DC");
    star.applyFog = false;
    star.thinInstanceAdd(Array.from({ length: 260 }, () => {
        const a = random(0, 6.28), h = random(0.06, 1);
        const p = new Vector3(Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h)).scale(75);
        return BABYLON.Matrix.Compose(Vector3.One().scale(random(0.06, 0.2)), BABYLON.Quaternion.Identity(), p);
    }));
    const disc = MeshBuilder.CreateSphere("moonDisc", { diameter: 6.4, segments: 24 }, scene);
    disc.position.set(9, 25, 60);
    disc.material = star.material;
    disc.applyFog = false;

    const SIZE = 40;
    const groundHeight = (x, z) => 0.45 * wave(x * 0.19, 4, z * 0.19) * Math.min(1, Math.hypot(x, z) / 8)
        + 0.05 * wave(x * 0.9, 2, z * 0.9) + 0.25 * Math.exp(-((Math.hypot(x, z) / 1.6) ** 4));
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
    [[-5.5, 7, 5], [-8.5, 10, 6.4], [6, 9, 5.6], [9.5, 11, 6.6], [2, 14, 5.4], [-2.4, 15, 6], [13, 7, 5.4]].forEach(t => fir(...t));

    const base = snowball("base", new Vector3(0, 1.1, 0), 1.25, 0.9);
    const chest = snowball("chest", new Vector3(0.02, 2.62, 0), 0.92, 0.92);
    const head = snowball("head", new Vector3(0, 3.86, -0.03), 0.66, 0.95);

    for (const s of [-1, 1]) stone(head, 0.36 * s, 0.26, 0.085);
    for (let i = -2; i <= 2; i++) stone(head, 0.17 * i, -0.36 + 0.035 * i * i, 0.045);
    [0.42, 0.02].forEach(pitch => stone(chest, 0, pitch, 0.085));
    nose(head, 0, 0.02, 0.7, 0.1);

    const lamps = [];
    const lamp = (at, hex, power) => lamps.push({ at, color: Color3.FromHexString(hex), power });

    // 腕：左手にランタンを下げる。
    const [left, right] = [-1, 1].map(s => chest.spot(1.35 * s, 0.25, -0.15).at);
    const hold = new Vector3(-2.05, 2.75, -0.75), wave1 = new Vector3(1.95, 3.55, -0.3);
    twig(left, hold, 0.065, 0.04);
    twig(right, wave1, 0.065, 0.04);
    [[0.3, 0.28], [0.05, 0.42], [-0.2, 0.34]].forEach(([x, y]) => twig(wave1, wave1.add(new Vector3(x, y, -0.05)), 0.032, 0.016, 0.02));
    twig(hold, hold.add(new Vector3(-0.3, 0.2, 0)), 0.032, 0.016, 0.02);

    const lantern = hold.add(new Vector3(0.06, -0.85, 0));
    const part = (height, top, bottom, y, mat) =>
        place(MeshBuilder.CreateCylinder("lantern", { height, diameterTop: top, diameterBottom: bottom, tessellation: 6 }, scene), mat, lantern.add(new Vector3(0, y, 0)));
    part(0.08, 0.5, 0.56, -0.3, iron);
    part(0.2, 0.1, 0.56, 0.36, iron);
    const flame = material("flame", "#000000", 0);
    flame.emissiveColor = Color3.FromHexString("#FFC765");
    const core = part(0.5, 0.34, 0.34, 0, flame);
    shadow.removeShadowCaster(core);
    for (let i = 0; i < 6; i++) {
        const a = Math.PI * i / 3;
        place(MeshBuilder.CreateCylinder("bar", { height: 0.56, diameter: 0.035, tessellation: 6 }, scene), iron,
            lantern.add(new Vector3(0.23 * Math.cos(a), 0, 0.23 * Math.sin(a))));
    }
    const ring = MeshBuilder.CreateTorus("ring", { diameter: 0.3, thickness: 0.03, tessellation: 24 }, scene);
    place(ring, iron, lantern.add(new Vector3(0, 0.58, 0))).rotation.x = Math.PI / 2;
    twig(lantern.add(new Vector3(0, 0.72, 0)), hold, 0.012, 0.012, 0);
    lamp(lantern, "#FFB347", 1.1);

    // シルクハット
    const hat = new BABYLON.TransformNode("hat", scene);
    const profile = [[0, 0.95], [0.5, 0.97], [0.53, 0.94], [0.47, 0.5], [0.47, 0.06], [0.5, 0.03], [0.86, 0.07], [0.88, 0.04], [0.86, 0], [0, -0.03]]
        .map(([x, y]) => new Vector3(x, y, 0));
    place(MeshBuilder.CreateLathe("brim", { shape: profile, tessellation: 48, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), felt, Vector3.Zero()).parent = hat;
    place(MeshBuilder.CreateCylinder("ribbon", { height: 0.17, diameter: 0.97, tessellation: 48 }, scene), ribbon, new Vector3(0, 0.15, 0)).parent = hat;
    hat.position.set(-0.05, 4.33, 0);
    hat.rotation.set(-0.08, 0, 0.12);

    // 電球のコード：腹から胸へらせん状に巻く。
    const COLORS = ["#FF5147", "#FFC93C", "#4BE37A", "#4AA8FF", "#FF7AD9"];
    const bulbs = [];
    [[base, 3.1, 0.62, -0.12, 0], [chest, 2.2, 0.3, -0.42, 1.3]].forEach(([ball, turns, high, low, offset]) => {
        const count = Math.round(turns * 60);
        const spots = Array.from({ length: count + 1 }, (_, i) => {
            const t = i / count;
            return ball.spot(offset + turns * 2 * Math.PI * t, low + (high - low) * t + 0.05 * Math.sin(i * 0.75), 0.02);
        });
        place(MeshBuilder.CreateTube("cord", { path: spots.map(v => v.at), radius: 0.018, tessellation: 6 }, scene), cord, Vector3.Zero());
        for (let i = 4; i < count; i += 9) {
            const hex = COLORS[bulbs.length % COLORS.length];
            const at = spots[i].at.add(spots[i].dir.scale(0.07));
            bulbs.push({ at, hex, dir: spots[i].dir });
            lamp(at, hex, 0.05);
        }
    });
    // 色ごとに1つの mesh にまとめる。
    const lights = COLORS.map(hex => {
        const bulb = MeshBuilder.CreateSphere("bulb", { diameter: 1, segments: 10 }, scene);
        bulb.material = material("bulb", "#000000", 0);
        bulb.thinInstanceAdd(bulbs.filter(b => b.hex === hex).map(({ at, dir }) => BABYLON.Matrix.Compose(
            new Vector3(0.11, 0.17, 0.11), BABYLON.Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir, new BABYLON.Quaternion()), at)));
        return { material: bulb.material, color: Color3.FromHexString(hex) };
    });

    // 光の焼き込み：雪の頂点ごとに、近くの灯りの色を距離に応じて足す。
    [ground, base.mesh, chest.mesh, head.mesh].forEach(mesh => {
        const positions = mesh.getVerticesData("position"), normals = mesh.getVerticesData("normal"), colors = [];
        const night = Color3.FromHexString("#6F80C4");
        for (let i = 0; i < positions.length; i += 3) {
            const p = Vector3.FromArray(positions, i), n = Vector3.FromArray(normals, i);
            const c = night.clone();
            for (const { at, color, power } of lamps) {
                const dx = at.x - p.x, dy = at.y - p.y, dz = at.z - p.z;
                const d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > 16) continue;
                const facing = Math.max(0, (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(d2) + 0.25);
                const k = power * facing / (d2 + 0.06) * (1 - d2 / 16);
                c.r += color.r * k; c.g += color.g * k; c.b += color.b * k;
            }
            colors.push(Math.min(1.5, c.r), Math.min(1.5, c.g), Math.min(1.5, c.b), 1);
        }
        mesh.setVerticesData("color", colors);
    });

    snowfall(360, new Vector3(8, 9, 8), 0.03);

    const halo = new BABYLON.GlowLayer("halo", scene, { mainTextureRatio: 0.5, blurKernelSize: 40 });
    halo.intensity = 0.7;
    halo.addExcludedMesh(dome);
    halo.addExcludedMesh(scene.getMeshByName("flake"));

    // 電球は色ごとに少しずつずれて明滅する。
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        time += engine.getDeltaTime() / 1000;
        lights.forEach((light, i) => light.color.scaleToRef(0.85 + 0.25 * Math.sin(time * 2 + i * 1.3), light.material.emissiveColor));
    });

    return scene;
};

export default createScene;
