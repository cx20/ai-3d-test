// 🐱 Claude Opus 5.6 + Babylon.js  No.05「あみぐるみの絵文字」
// 黄色い毛糸で丸く編んだ顔に、オレンジの編み込みの縞、ピンクの内耳、ボタンの黒い目、
// 刺しゅうの鼻と ω 形の口、灰色の糸のひげ。編み目は楕円体2つを V 字に並べて1目とする。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#E9DFF3FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.45, 6.4, new Vector3(0, 0.22, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 2.5;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.6), scene);
    sky.intensity = 0.8;
    sky.groundColor = Color3.FromHexString("#C08A86");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.6, -0.8, 1), scene);
    key.intensity = 0.36;
    const back = new BABYLON.DirectionalLight("back", new Vector3(-0.4, -0.3, -1), scene);
    back.intensity = 0.3;

    function material(name, hex, gloss = 0.03, power = 16) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const gapMat = material("gap", "#CC8614");
    const pinkGap = material("pinkGap", "#D98E95");
    const tipMat = material("tip", "#FFC022");
    const button = material("button", "#0C0806", 0.9, 120);
    const thread = material("thread", "#1A1210", 0.12);
    const gray = material("gray", "#9B9B9B", 0.1);
    const YELLOW = Color3.FromHexString("#FFC022");
    const ORANGE = Color3.FromHexString("#FF8A22");
    const PINK = Color3.FromHexString("#FFC3C8");

    const loop = MeshBuilder.CreateSphere("loop", { diameter: 1, segments: 3 }, scene);
    loop.material = material("yarn", "#FFFFFF");
    const matrices = [], colors = [];

    // surface(u, v) に沿って編み目を並べる。u は周方向 0〜1、v は段の方向 0〜1。
    function knit(surface, rows, gauge, color) {
        const FINE = 240;
        for (let r = 0; r < rows; r++) {
            const v = (r + 0.5) / rows;
            // 段に沿った長さを測り、目数を決めて等間隔に割りふる。
            const arc = [];
            let sum = 0, last = surface(0, v);
            for (let i = 0; i <= FINE; i++) {
                const p = surface(i / FINE, v);
                sum += Vector3.Distance(p, last);
                arc.push(sum);
                last = p;
            }
            const count = Math.max(4, Math.round(sum / gauge));
            let cursor = 0;
            for (let c = 0; c < count; c++) {
                const target = (c + 0.5) / count * sum;
                while (arc[cursor + 1] < target) cursor++;
                const part = (target - arc[cursor]) / (arc[cursor + 1] - arc[cursor] || 1);
                const u = (cursor + part) / FINE;
                const p = surface(u, v);
                const along = surface(u + 0.002, v).subtract(surface(u - 0.002, v)).normalize();
                const rise = surface(u, Math.min(1, v + 0.004)).subtract(surface(u, Math.max(0, v - 0.004)));
                const height = rise.length() / (Math.min(1, v + 0.004) - Math.max(0, v - 0.004)) / rows;
                const up = rise.subtract(along.scale(Vector3.Dot(rise, along))).normalize();
                const normal = Vector3.Cross(along, up);
                const step = sum / count;
                const tone = color(p, u, v);
                for (const s of [-1, 1]) {
                    // V 字の片側。上へ行くほど外へ開く。
                    const long = up.scale(0.86).add(along.scale(0.5 * s)).normalize();
                    const wide = Vector3.Cross(long, normal).normalize();
                    const q = p.add(along.scale(0.25 * step * s));
                    matrices.push(...wide.scale(step * 0.66).asArray(), 0, ...long.scale(height * 1.5).asArray(), 0,
                        ...normal.scale(gauge * 0.62).asArray(), 0, ...q.asArray(), 1);
                    colors.push(tone.r, tone.g, tone.b, 1);
                }
            }
        }
    }

    // 顔：下ぶくれの丸い袋。v = 0 が底、1 が頭のてっぺん。
    const POWER = 2.35;
    const bend = v => Math.sign(v) * Math.abs(v) ** (2 / POWER);
    const face = (u, v, scale = 1) => {
        const tilt = Math.PI * (v - 0.5), turn = 2 * Math.PI * u;
        const y = bend(Math.sin(tilt)), r = bend(Math.cos(tilt)) * scale;
        return new Vector3(r * bend(Math.sin(turn)) * (1.15 - 0.1 * y), y * 1.03 * scale, r * bend(Math.cos(turn)) * 0.95);
    };
    // 段の幅がそろうよう、底からてっぺんまでの距離で v を割りふり直す。
    const climb = [0];
    for (let i = 1; i <= 400; i++) climb.push(climb[i - 1] + Vector3.Distance(face(0.12, (i - 1) / 400), face(0.12, i / 400)));
    const evenFace = (u, v) => {
        const target = v * climb[400];
        let i = Math.min(399, climb.findIndex(length => length > target) - 1);
        if (i < 0) i = 399;
        return face(u, (i + (target - climb[i]) / (climb[i + 1] - climb[i])) / 400);
    };
    const front = (x, y) => {
        const v = y / 1.03;
        return -0.95 * Math.max(0, 1 - Math.abs(x / (1.15 - 0.1 * v)) ** POWER - Math.abs(v) ** POWER) ** (1 / POWER);
    };
    const lining = (name, mat, surface) => {
        const pathArray = Array.from({ length: 33 }, (_, i) => Array.from({ length: 65 }, (_, j) => surface(j / 64, i / 32)));
        MeshBuilder.CreateRibbon(name, { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene).material = mat;
    };
    lining("lining", gapMat, (u, v) => face(u, v, 0.985));
    knit(evenFace, 38, 0.088, p => {
        const x = Math.abs(p.x);
        return p.y > (p.z < 0 ? 0.58 : 0.45) && x > 0.07 && x < 0.34 ? ORANGE : YELLOW;
    });

    for (const s of [-1, 1]) {
        const at = (x, y, z) => new Vector3(x * s, y, z);

        // 耳：先を丸めた平たい袋。手前にピンクの編み地を重ねる。
        const ear = (u, v, scale = 1, lift = 0) => {
            const turn = 2 * Math.PI * u * s;
            const r = (1 - v ** 1.7) ** 0.75 * scale;
            return at(
                Scalar.Lerp(0.7, 0.98, v) + 0.47 * r * Math.sin(turn) * s,
                Scalar.Lerp(0.42, 1.55, v) - 0.16 * Math.sin(turn) * s * (1 - v),
                0.05 + 0.17 * r * Math.cos(turn) - lift);
        };
        lining("earLining", gapMat, (u, v) => ear(u, v, 0.96));
        knit((u, v) => ear(u, v * 0.95), 14, 0.088, () => YELLOW);
        const cap = MeshBuilder.CreateSphere("earTip", { diameter: 0.13, segments: 12 }, scene);
        cap.position = ear(0, 0.94);
        cap.position.z = 0.05;
        cap.material = tipMat;
        const inner = (u, v) => ear(0.5 + (u - 0.5) * 0.6 * (1 - 0.7 * v ** 3), 0.05 + v * 0.76, 0.86, 0.075);
        lining("innerLining", pinkGap, inner);
        knit(inner, 11, 0.08, () => PINK);

        // ボタンの目
        const eye = MeshBuilder.CreateSphere("eye", { diameter: 2, segments: 32 }, scene);
        eye.scaling.set(0.165, 0.2, 0.11);
        eye.position = at(0.55, 0.1, front(0.55, 0.1) - 0.035);
        eye.rotation.y = -0.2 * s;
        eye.material = button;

        // ω 形の口：2本の糸をより合わせる。
        const lip = (x, y) => at(x, y, front(x, y) - 0.05);
        const curve = BABYLON.Curve3.CreateCubicBezier(lip(0, -0.27), lip(0.03, -0.6), lip(0.42, -0.6), lip(0.42, -0.34), 60).getPoints();
        for (const phase of [0, Math.PI]) {
            const path = curve.map((p, i) => {
                const a = i * 0.55 + phase;
                return p.add(new Vector3(0.018 * Math.cos(a), 0.018 * Math.cos(a), 0.022 * Math.sin(a)));
            });
            MeshBuilder.CreateTube("mouth", { path, radius: 0.028, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL }, scene).material = thread;
        }

        [[-0.13, 0.02], [-0.28, -0.27], [-0.43, -0.56]].forEach(([y0, y1], i) => {
            const z = front(0.86, y0) - 0.03;
            const path = BABYLON.Curve3.CreateQuadraticBezier(
                at(0.86, y0, z), at(1.15, y1 + 0.05, z - 0.16), at(i === 1 ? 1.5 : 1.42, y1, z - 0.06), 20).getPoints();
            MeshBuilder.CreateTube("whisker", { path, radius: 0.024, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL }, scene).material = gray;
        });
    }

    // 鼻：横糸を何本も渡したサテンステッチ。
    const STITCHES = 9;
    for (let i = 0; i < STITCHES; i++) {
        const t = i / (STITCHES - 1);
        const y = Scalar.Lerp(-0.06, -0.28, t);
        const half = 0.21 * (1 - t ** 1.6) + 0.03;
        const path = Array.from({ length: 13 }, (_, j) => {
            const x = half * (j / 6 - 1);
            return new Vector3(x, y, front(x, y) - 0.045 - 0.05 * Math.sqrt(1 - (x / half) ** 2 * 0.98) * (1 - 0.5 * t));
        });
        MeshBuilder.CreateTube("nose", { path, radius: 0.02, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL }, scene).material = thread;
    }

    loop.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
    loop.thinInstanceSetBuffer("color", new Float32Array(colors), 4, true);

    return scene;
};

export default createScene;
