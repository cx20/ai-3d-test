// 🐱 Claude Opus 5.6 + Babylon.js  No.01「絵文字をそのまま立体に」
// 下ぶくれの黄色い顔、外側がまっすぐ立つ耳と淡いピンクの内耳、額に2本のオレンジの縞、
// 縦長の黒い目、黒い逆三角の鼻、ω 形の口、左右3本ずつの灰色のひげ。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#BFE6DDFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.5, 6.4, new Vector3(0, 0.25, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 14;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    // 縦長の画面でもひげが切れないよう、短い辺を基準に画角を決める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.25), scene);
    sky.intensity = 0.8;
    sky.groundColor = Color3.FromHexString("#E3A98C");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.5, -0.7, 1), scene);
    key.intensity = 0.3;
    const back = new BABYLON.DirectionalLight("back", new Vector3(-0.4, -0.3, -1), scene);
    back.intensity = 0.22;

    function material(name, hex, gloss = 0.06, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const yellow = material("yellow", "#FFC022");
    const orange = material("orange", "#FF9A30");
    const pink = material("pink", "#FFD0D2");
    const black = material("black", "#0C0806", 0.75, 90);
    const gray = material("gray", "#9B9B9B");

    // 顔は角の丸い立体（超楕円体）。下へ行くほど横幅を広げて頬をふくらませる。
    const POWER = 2.45, HEIGHT = 1.05, DEPTH = 0.96;
    const width = y => 1.17 - 0.1 * y;
    const pow = v => Math.abs(v) ** POWER;
    const skin = (x, y, z) => new Vector3(x * width(y), y * HEIGHT, z * DEPTH);
    // 正面から見た (x, y) での顔の表面の奥行き。
    const front = (x, y) => {
        const v = y / HEIGHT;
        return -DEPTH * Math.max(0, 1 - pow(x / width(v)) - pow(v)) ** (1 / POWER);
    };

    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 64, updatable: true }, scene);
    const position = head.getVerticesData("position");
    const normal = [];
    for (let i = 0; i < position.length; i += 3) {
        const [x, y, z] = position.slice(i, i + 3);
        const k = (pow(x) + pow(y) + pow(z)) ** (-1 / POWER);
        const p = skin(x * k, y * k, z * k);
        p.toArray(position, i);
        // 表面の式を微分して、継ぎ目のない法線を求める。
        const slope = (v, size) => Math.sign(v) * Math.abs(v) ** (POWER - 1) / size;
        const w = width(y * k);
        const n = new Vector3(slope(x * k, w), slope(y * k, HEIGHT) + 0.1 * pow(x * k) / w, slope(z * k, DEPTH));
        normal.push(...n.normalize().asArray());
    }
    head.updateVerticesData("position", position);
    head.updateVerticesData("normal", normal);
    head.refreshBoundingInfo();
    head.material = yellow;

    // 角を丸めた多角形の輪郭。
    function outline(corners, round) {
        const points = [];
        corners.forEach((corner, i) => {
            const prev = corners[(i + corners.length - 1) % corners.length];
            const next = corners[(i + 1) % corners.length];
            const a = Vector3.Lerp(corner, prev, round);
            const b = Vector3.Lerp(corner, next, round);
            points.push(...BABYLON.Curve3.CreateQuadraticBezier(a, corner, b, 14).getPoints());
        });
        return points;
    }
    // 輪郭を中心から外へ広げながら、奥行きの関数 z(r) でふくらみやくぼみをつける。
    function puff(name, mat, edge, center, profile) {
        const pathArray = profile.map(([r, z]) => edge.map(p => {
            const q = Vector3.Lerp(center, p, r);
            q.z = center.z + z;
            return q;
        }));
        const mesh = MeshBuilder.CreateRibbon(name, { pathArray, closePath: true, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
        mesh.material = mat;
        return mesh;
    }
    const steps = (from, to, count, fn) =>
        Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count).map(r => [r, fn(r)]);

    // 両端が丸いチューブ。
    function stroke(name, mat, points, radius) {
        const curve = BABYLON.Curve3.CreateCubicBezier(...points, 40).getPoints();
        const last = curve.length - 1;
        const total = curve.slice(1).reduce((sum, p, i) => sum + Vector3.Distance(p, curve[i]), 0);
        const mesh = MeshBuilder.CreateTube(name, {
            path: curve, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL,
            radiusFunction: i => {
                const d = Math.min(1, Math.min(i, last - i) / last * total / radius);
                return radius * Math.sqrt(Math.max(0.02, 1 - (1 - d) ** 2));
            }
        }, scene);
        mesh.material = mat;
        return mesh;
    }

    for (const s of [-1, 1]) {
        const at = (x, y, z = 0) => new Vector3(x * s, y, z);

        // 耳：縁を残して手前をくぼませ、くぼみの中に内耳を敷く。
        const ear = outline([at(1.2, 0.05), at(1.12, 1.78), at(0.16, 0.86)], 0.36);
        const hollow = r => -0.2 * Math.sqrt(Math.max(0, 1 - r ** 8)) + 0.13 * (1 - r * r) ** 1.5;
        const middle = at(0.87, 0.95, 0.02);
        puff("ear", yellow, ear, middle, [
            ...steps(0, 1, 28, hollow),
            ...steps(1, 0, 12, r => 0.17 * Math.sqrt(Math.max(0, 1 - r * r)))
        ]);
        puff("innerEar", pink, ear, middle, steps(0, 0.6, 14, r => hollow(r) - 0.012));

        // 額の縞：顔の表面に沿って、額から後頭部まで貼る。
        const stripe = [];
        for (let i = 0; i <= 48; i++) {
            const t = (1 - Math.cos(Math.PI * i / 48)) / 2;
            const angle = 1.02 - 1.95 * t;
            const tip = Math.sqrt(1 - (1 - Math.min(1, t / 0.06, (1 - t) / 0.06)) ** 2);
            const spread = Math.min(1, t * 2.4);
            const row = [];
            for (let j = -6; j <= 6; j++) {
                const x = s * (0.165 + 0.035 * spread + (0.085 + 0.045 * spread) * tip * j / 6);
                const k = ((1 - pow(x)) / (pow(Math.cos(angle)) + pow(Math.sin(angle)))) ** (1 / POWER);
                row.push(skin(x, k * Math.cos(angle), -k * Math.sin(angle)).scale(1.004 + 0.008 * (1 - (j / 6) ** 2) * tip));
            }
            stripe.push(row);
        }
        MeshBuilder.CreateRibbon("stripe", { pathArray: stripe, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene).material = orange;

        const eye = MeshBuilder.CreateSphere("eye", { diameter: 2, segments: 32 }, scene);
        eye.scaling.set(0.17, 0.205, 0.09);
        eye.position = at(0.585, 0.1, front(0.585, 0.1) + 0.015);
        eye.rotation.y = -0.2 * s;
        eye.material = black;

        const lip = (x, y) => at(x, y, front(x, y) - 0.012);
        stroke("mouth", black, [lip(0, -0.27), lip(0.03, -0.62), lip(0.44, -0.62), lip(0.44, -0.35)], 0.052);

        [[-0.13, 0.03, 0.05], [-0.29, -0.26, 0.04], [-0.45, -0.52, -0.02]].forEach(([y0, y1, bend], i) => {
            const x1 = i === 1 ? 1.5 : 1.4;
            stroke("whisker", gray, [
                at(0.98, y0, front(0.98, y0) - 0.01),
                at(1.12, y0 + bend, front(0.98, y0) - 0.09),
                at(1.28, y1, front(0.98, y0) - 0.1),
                at(x1, y1, front(0.98, y0) - 0.04)
            ], 0.032);
        });
    }

    const nose = outline([-1, 1].map(s => new Vector3(0.27 * s, -0.04, 0)).concat(new Vector3(0, -0.37, 0)), 0.42);
    puff("nose", black, nose, new Vector3(0, -0.155, front(0, -0.155) + 0.03),
        steps(0, 1, 16, r => -0.11 * Math.sqrt(Math.max(0, 1 - r ** 2.6))));

    return scene;
};

export default createScene;
