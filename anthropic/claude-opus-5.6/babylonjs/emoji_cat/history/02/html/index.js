// 🐱 Claude Opus 5.6 + Babylon.js  No.02「毛並みのある絵文字」
// 黄色い丸顔、額のオレンジの縞、淡いピンクの内耳、黒い目・鼻・ω 形の口、灰色のひげ。
// 顔と耳には、先の細い毛を1本ずつ植えている（同じ形の mesh を thin instance で複製）。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, Matrix, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#8FB8DEFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, 1.5, 6.4, new Vector3(0, 0.2, 0), scene);
    camera.fov = 0.57;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(-0.2, 1, -0.5), scene);
    sky.intensity = 0.92;
    sky.groundColor = Color3.FromHexString("#DDA08E");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.6, -0.8, 0.9), scene);
    key.intensity = 0.42;
    const back = new BABYLON.DirectionalLight("back", new Vector3(-0.5, -0.2, -1), scene);
    back.intensity = 0.3;

    function material(name, hex, gloss = 0, power = 64) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const skinMat = material("skin", "#D98E16");
    const pink = material("pink", "#FFC4C8");
    const black = material("black", "#0C0806", 0.8, 110);
    const gray = material("gray", "#B4B1B0", 0.2);
    const white = material("white", "#FFFFFF");
    white.emissiveColor = Color3.White();
    const YELLOW = Color3.FromHexString("#FFC022");
    const ORANGE = Color3.FromHexString("#F5811C");
    const BLUSH = Color3.FromHexString("#FFE9D6");

    // 毎回同じ毛並みになるよう、乱数の種を固定する。
    let seed = 56;
    const random = (min = 0, max = 1) => {
        seed = (seed * 16807) % 2147483647;
        return min + (max - min) * seed / 2147483647;
    };

    // 顔の土台。(x, y, z) は単位球の向きで、頬に近い下側ほど横へ広げる。
    const headPoint = d => {
        const k = (Math.abs(d.x) ** 2.3 + Math.abs(d.y) ** 2.3 + Math.abs(d.z) ** 2.3) ** (-1 / 2.3);
        return new Vector3(d.x * k * (1.07 - 0.12 * d.y * k), d.y * k * 0.93, d.z * k * 0.88);
    };
    const front = (x, y) => {
        const v = y / 0.93;
        return -0.88 * Math.max(0, 1 - Math.abs(x / (1.07 - 0.12 * v)) ** 2.3 - Math.abs(v) ** 2.3) ** (1 / 2.3);
    };
    const head = MeshBuilder.CreateSphere("head", { diameter: 2, segments: 48, updatable: true }, scene);
    head.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i += 3) headPoint(Vector3.FromArray(p, i)).toArray(p, i);
    });
    head.material = skinMat;

    // 毛1本：根元は暗く、先は明るく。流れる向き（+z）へ曲がりながら細くなる。
    const hair = new BABYLON.Mesh("hair", scene);
    const shape = new BABYLON.VertexData();
    shape.positions = []; shape.normals = []; shape.colors = []; shape.indices = [];
    const RINGS = 3;
    for (let i = 0; i <= RINGS; i++) {
        const t = i / RINGS;
        const r = 0.5 * (1 - t) ** 0.75;
        const tone = 0.8 + 0.4 * t;
        for (let j = 0; j < 3; j++) {
            const a = Math.PI * (2 * j / 3 + 0.5);
            shape.positions.push(r * Math.cos(a) * 0.12, t * (1 - 0.3 * t), 0.75 * t * t + r * Math.sin(a) * 0.12);
            shape.normals.push(0.45 * Math.cos(a), 0.88, 0.15);
            shape.colors.push(tone, tone * (0.9 + 0.1 * t), tone * (0.75 + 0.25 * t), 1);
            if (i < RINGS) {
                const a0 = i * 3 + j, b0 = i * 3 + (j + 1) % 3;
                shape.indices.push(a0, b0, a0 + 3, b0, b0 + 3, a0 + 3);
            }
        }
    }
    shape.applyToMesh(hair);
    hair.material = material("fur", "#FFFFFF", 0.05, 20);
    hair.material.backFaceCulling = false;
    hair.hasVertexAlpha = false;

    const matrices = [], colors = [];
    // 位置・表面の向き・毛の流れ・長さ・色を決めて1本植える。
    function plant(position, normal, flow, length, color) {
        const jitter = new Vector3(random(-0.3, 0.3), random(-0.3, 0.3), random(-0.3, 0.3));
        const up = normal.add(flow.scale(0.55)).add(jitter).normalize();
        const side = Vector3.Cross(up, flow).normalize();
        const ahead = Vector3.Cross(side, up);
        const l = length * random(0.75, 1.2);
        const w = Scalar.Lerp(0.2, l, 0.5);
        matrices.push(...side.scale(w).asArray(), 0, ...up.scale(l).asArray(), 0, ...ahead.scale(l).asArray(), 0,
            ...position.asArray(), 1);
        const shade = random(0.88, 1.06);
        colors.push(color.r * shade, color.g * shade, color.b * shade, 1);
    }

    const inside = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    const muzzle = new Vector3(0, -0.18, -0.9);
    const COUNT = 23000;
    for (let i = 0; i < COUNT; i++) {
        // フィボナッチ格子で球面へ均等に並べる。
        const y = 1 - 2 * (i + 0.5) / COUNT;
        const a = i * Math.PI * (3 - Math.sqrt(5));
        const d = new Vector3(Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a));
        const p = headPoint(d);
        const x = Math.abs(p.x);
        const face = p.z < -0.3;
        if (face && (inside(x, p.y, 0.53, 0.1, 0.17, 0.205) < 1 || inside(x, p.y, 0, -0.16, 0.17, 0.1) < 1)) continue;

        const n = new Vector3(p.x / 1.14, p.y / 0.86, p.z / 0.77).normalize();
        const away = p.subtract(muzzle);
        const reach = Scalar.Clamp(away.length() / 1.25);
        const flow = away.normalize().add(new Vector3(0, -0.9 * Scalar.Clamp(p.z + 0.5), 0));
        flow.subtractInPlace(n.scale(Vector3.Dot(flow, n))).normalize();

        const wobble = random(-0.025, 0.025);
        const stripe = p.y > 0.5 && p.z < 0.75 && Math.abs(x + wobble - 0.2) < 0.1 + 0.03 * Scalar.Clamp(p.z + 0.8)
            && !(face && p.y + wobble < 0.56 + 9 * (x - 0.19) ** 2);
        plant(p, n, flow, 0.075 + 0.17 * reach * reach, stripe ? ORANGE : YELLOW);
    }

    for (const s of [-1, 1]) {
        const at = (x, y, z) => new Vector3(x * s, y, z);

        // 耳：平たい円すい。t は根元から先、a は外周の角度（手前が 0）。
        const earPoint = (t, a, lift = 0) => {
            const taper = (1 - t) ** 0.72;
            return at(
                Scalar.Lerp(0.66, 0.92, t) + (0.45 * taper + lift) * Math.sin(a),
                Scalar.Lerp(0.5, 1.5, t) - 0.12 * Math.sin(a) * (1 - t),
                Scalar.Lerp(0.02, 0.06, t) - (0.19 * taper * (Math.cos(a) > 0 ? 0.35 : 1) + lift) * Math.cos(a));
        };
        const surface = (name, mat, t0, t1, a0, a1, lift) => {
            const pathArray = [];
            for (let i = 0; i <= 14; i++) {
                const row = [];
                for (let j = 0; j <= 32; j++) row.push(earPoint(Scalar.Lerp(t0, t1, i / 14), Scalar.Lerp(a0, a1, j / 32), lift));
                pathArray.push(row);
            }
            MeshBuilder.CreateRibbon(name, { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene).material = mat;
        };
        surface("ear", skinMat, 0, 1, -Math.PI, Math.PI, 0);
        surface("innerEar", pink, 0, 0.93, -1.05, 1.05, 0.012);

        for (let i = 0; i < 5200; i++) {
            const t = 1 - Math.sqrt(random());
            const a = random(-Math.PI, Math.PI);
            const rim = Math.abs(a);
            const p = earPoint(t, a);
            const n = at(Math.sin(a), 0.15, -Math.cos(a) * 1.6).normalize();
            const flow = earPoint(Math.min(1, t + 0.05), a).subtract(p).normalize();
            if (rim > 1.02 - 0.95 * t ** 3 || t > 0.86) {
                plant(p, n, flow, rim < 1.5 ? 0.09 : 0.13, YELLOW);
            } else if (a < -0.72 && t < 0.62 && i % 3 === 0) {
                // 内耳の内側の縁から、淡い毛をふわっと出す。
                plant(p, at(0.1, 0.5, -1).normalize(), at(0.75, 0.65, 0).normalize(), 0.24, BLUSH);
            }
        }

        const eye = MeshBuilder.CreateSphere("eye", { diameter: 2, segments: 32 }, scene);
        eye.scaling.set(0.185, 0.22, 0.13);
        eye.position = at(0.53, 0.1, front(0.53, 0.1) + 0.02);
        eye.rotation.y = -0.25 * s;
        eye.material = black;
        const glint = MeshBuilder.CreateSphere("glint", { diameter: 0.105, segments: 12 }, scene);
        glint.scaling.z = 0.4;
        glint.position = new Vector3(0.53 * s - 0.055, 0.19, front(0.53, 0.1) - 0.09);
        glint.material = white;

        const lip = (x, y) => at(x, y, front(x, y) - 0.055);
        const mouth = BABYLON.Curve3.CreateCubicBezier(lip(0, -0.24), lip(0.03, -0.55), lip(0.36, -0.54), lip(0.37, -0.33), 32).getPoints();
        MeshBuilder.CreateTube("mouth", {
            path: mouth, tessellation: 12, cap: BABYLON.Mesh.CAP_ALL,
            radiusFunction: i => 0.036 * Math.min(1, 0.35 + Math.min(i, mouth.length - 1 - i) * 0.25)
        }, scene).material = black;

        [[-0.16, 0.06], [-0.29, -0.24], [-0.42, -0.52]].forEach(([y0, y1], i) => {
            const x1 = i === 1 ? 1.55 : 1.45;
            const z = front(0.72, y0);
            const path = BABYLON.Curve3.CreateQuadraticBezier(
                at(0.72, y0, z), at(1.12, y1 + 0.06, z - 0.3), at(x1, y1 - 0.03, z - 0.1), 24).getPoints();
            MeshBuilder.CreateTube("whisker", { path, tessellation: 8, radiusFunction: j => 0.021 * (1 - 0.75 * j / 24) }, scene).material = gray;
        });
    }

    // 逆三角の鼻：球の下側をすぼめる。
    const nose = MeshBuilder.CreateSphere("nose", { diameter: 2, segments: 24, updatable: true }, scene);
    nose.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i += 3) p[i] *= 1 + 0.5 * p[i + 1];
    });
    nose.scaling.set(0.15, 0.105, 0.1);
    nose.position.set(0, -0.16, front(0, -0.16) - 0.03);
    nose.material = black;

    hair.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
    hair.thinInstanceSetBuffer("color", new Float32Array(colors), 4, true);

    return scene;
};

export default createScene;
