// ⛄ Claude Opus 5.6 + Babylon.js  No.01「朝の雪原」
// 手で丸めた2段の雪玉に、赤いバケツの帽子、石炭の目と口、にんじんの鼻、小枝の腕、しま模様のマフラー。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#DCEBF7FF");
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = Color3.FromHexString("#DCEBF7");
    scene.fogDensity = 0.022;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.32, 1.42, 11, new Vector3(0, 1.95, 0), scene);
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.1, 1, -0.2), scene);
    sky.diffuse = Color3.FromHexString("#DDE9FF");
    sky.groundColor = Color3.FromHexString("#8FA9D6");
    sky.intensity = 0.62;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.75, -0.75, 0.8), scene);
    sun.position.set(-8, 9, -9);
    sun.diffuse = Color3.FromHexString("#FFE6C4");
    sun.intensity = 0.62;
    sun.autoCalcShadowZBounds = true;
    const shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.003;
    shadow.normalBias = 0.02;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const snow = material("snow", "#FFFFFF", 0.05, 12);
    const coal = material("coal", "#26242B", 0.25, 20);
    const carrot = material("carrot", "#F47B20", 0.1);
    const bark = material("bark", "#6B4630", 0.02);
    const tin = material("tin", "#D9382E", 0.5, 60);
    const steel = material("steel", "#A9B2BC", 0.8, 60);
    const wool = material("wool", "#FFFFFF", 0.02);
    const needles = material("needles", "#FFFFFF", 0.02);
    const LEAF = "#3E6F5C", FROST = "#F2F8FF";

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
    skyDome(["#DCEBF7", "#A9CDEB", "#6FA6D8", "#5B93CC"]);

    const SIZE = 44;
    // 雪だるまの足もとは盛り上げ、奥から続く足あとはへこませる。
    const steps = Array.from({ length: 22 }, (_, i) => {
        const t = i / 21;
        return { x: 1.9 + 3.6 * t + 0.6 * Math.sin(t * 5) + (i % 2 ? 0.2 : -0.2), z: -1.4 + 13 * t };
    });
    function groundHeight(x, z) {
        const far = Math.hypot(x, z);
        const hills = 0.5 * wave(x * 0.17, 1, z * 0.17) * Math.min(1, far / 9) + 0.05 * wave(x * 0.9, 2, z * 0.9);
        const mound = 0.28 * Math.exp(-((far / 1.7) ** 4));
        const dent = steps.reduce((sum, s) => sum + Math.exp(-((Math.hypot((x - s.x) / 0.15, (z - s.z) / 0.25)) ** 4)), 0);
        return hills + mound - 0.16 * Math.min(1, dent);
    }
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
    [[-6.5, 9, 4.6], [-9.5, 12, 6], [-3.8, 14, 5.4], [9, 15, 6.2], [2.2, 17, 5], [13, 10, 5.2], [-14, 8, 5.6]].forEach(t => fir(...t));

    const body = snowball("body", new Vector3(0, 1.2, 0), 1.3);
    const head = snowball("head", new Vector3(0.03, 2.95, -0.04), 0.88);

    for (const s of [-1, 1]) stone(head, 0.36 * s, 0.24, 0.1);
    for (let i = -3; i <= 3; i++) stone(head, 0.155 * i, -0.42 + 0.022 * i * i, 0.052);
    [0.62, 0.25, -0.12].forEach(pitch => stone(body, 0.02, pitch, 0.1));
    nose(head, 0.03, 0.02, 0.85, 0.125);

    // 腕：左は高く上げてあいさつ、右は少し下げる。
    for (const [s, hand] of [[-1, new Vector3(-2.35, 2.75, -0.35)], [1, new Vector3(2.3, 1.75, -0.6)]]) {
        const { at } = body.spot(1.35 * s, 0.38, -0.2);
        twig(at, hand, 0.075, 0.045);
        const reach = hand.subtract(at).normalize();
        const joint = Vector3.Lerp(at, hand, 0.82);
        for (const lift of [-0.38, 0.1, 0.5]) {
            twig(lift > 0.3 ? joint : hand.subtract(reach.scale(0.05)), hand.add(new Vector3(0.24 * s, lift, -0.05)), 0.035, 0.018, 0.02);
        }
    }

    // バケツの帽子
    const hat = new BABYLON.TransformNode("hat", scene);
    const pail = [[0, 0.88], [0.4, 0.88], [0.44, 0.85], [0.6, 0.1], [0.61, 0.08], [0.67, 0.07], [0.68, 0.02], [0.66, -0.03], [0.6, -0.03], [0.57, 0.05]]
        .map(([x, y]) => new Vector3(x, y, 0));
    place(MeshBuilder.CreateLathe("pail", { shape: pail, tessellation: 48, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), tin, Vector3.Zero()).parent = hat;
    const handle = Array.from({ length: 25 }, (_, i) => {
        const a = Math.PI * i / 24;
        return new Vector3(-0.67 * Math.cos(a), 0.12 - 0.3 * Math.sin(a), 0.62 * Math.sin(a));
    });
    place(MeshBuilder.CreateTube("handle", { path: handle, radius: 0.022, tessellation: 8 }, scene), steel, Vector3.Zero()).parent = hat;
    for (const s of [-1, 1]) {
        const rivet = MeshBuilder.CreateSphere("rivet", { diameter: 0.11, segments: 12 }, scene);
        place(rivet, steel, new Vector3(0.63 * s, 0.13, 0)).parent = hat;
    }
    hat.position.set(0.12, 3.52, -0.02);
    hat.rotation.set(-0.1, 0.2, -0.16);

    // マフラー
    const stripes = t => Math.floor(t) % 2 ? "#F6F1E4" : "#1F7A8C";
    const neck = Array.from({ length: 73 }, (_, i) => {
        const a = 2 * Math.PI * i / 72;
        return { p: new Vector3(0.72 * Math.sin(a), 2.26 + 0.04 * Math.cos(a), -0.72 * Math.cos(a)), n: new Vector3(Math.sin(a), 0.12, -Math.cos(a)) };
    });
    band(neck.map(v => v.p), neck.map(v => v.n), 0.4, 0.26, t => stripes(t * 14));
    for (const [yaw, end, lift] of [[0.42, 0.1, 0.11], [0.68, 0.36, 0.1]]) {
        const tail = Array.from({ length: 30 }, (_, i) => body.spot(yaw + 0.05 * Math.sin(i * 0.2), 1.12 + (end - 1.12) * i / 29, lift));
        band(tail.map(v => v.at), tail.map(v => v.dir), 0.34, 0.12, t => stripes(t * 5 + 0.5));
        for (let k = -3; k <= 3; k++) {
            const top = body.spot(yaw + 0.045 * k, end + 0.02, lift), tip = body.spot(yaw + 0.05 * k, end - 0.12, lift - 0.03);
            const fringe = MeshBuilder.CreateTube("fringe", { path: [top.at, tip.at], radius: 0.022, tessellation: 6, cap: BABYLON.Mesh.CAP_ALL }, scene);
            place(fringe, material("fringe", "#F6F1E4"), Vector3.Zero());
        }
    }

    snowfall(420, new Vector3(8, 9, 8), 0.035);
    return scene;
};

export default createScene;
