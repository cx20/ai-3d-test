// 🐈 Claude Opus 5.6 + Babylon.js  No.02「縁側の茶トラ」
// 香箱座りで日なたぼっこ。前足を胸の下にしまい、気持ちよさそうに目を閉じている。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#CFE6D4FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.5, 1.3, 8.3, new Vector3(0.05, 0.86, 0.05), scene);
    camera.fov = 0.44;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 13;
    camera.upperBetaLimit = 1.54;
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
    sky.groundColor = Color3.FromHexString("#B59A7E");
    sky.intensity = 0.74;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(-0.9, -1, 0.75), scene);
    sun.position.set(7, 8, -6.5);
    sun.diffuse = Color3.FromHexString("#FFE7BE");
    sun.intensity = 0.72;
    sun.shadowMinZ = 1;
    sun.shadowMaxZ = 26;
    const shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.006;
    shadow.normalBias = 0.03;
    shadow.darkness = 0.25;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const lipMat = material("lip", "#3A2620", 0);
    const whisker = material("whisker", "#FFFFFF", 0.1);
    whisker.emissiveColor = Color3.FromHexString("#6A665F");

    // 毎回同じ景色になるよう、乱数の種を固定する。
    let seed = 1225;
    const random = (min = 0, max = 1) => {
        seed = (seed * 16807) % 2147483647;
        return min + (max - min) * seed / 2147483647;
    };
    // なめらかなゆらぎ。模様や毛並みの乱れに使う。
    const wave = (x, y, z) => (Math.sin(x * 2.1 + 1.3 * Math.sin(z * 1.7)) + Math.sin(y * 2.7 + 1.1 * Math.sin(x * 1.9))
        + Math.sin(z * 2.3 + 1.2 * Math.sin(y * 2.2))) / 3;
    const smooth = (a, b, v) => { const t = Scalar.Clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    // ---- 体の形 ----
    // 太さの変わる管と楕円体を距離関数で表し、なめらかに溶け合わせて1つの体にする。
    const shapes = [];
    function chain(tag, points, radii, soft = 0.12) {
        const parts = points.length - 1;
        for (let i = 0; i < parts; i++) {
            const a = points[i], d = points[i + 1].subtract(a), size = d.lengthSquared();
            shapes.push({
                tag, soft, flow: tag === "head" ? null : d.normalizeToNew(), u: 0,
                at(x, y, z) {
                    const px = x - a.x, py = y - a.y, pz = z - a.z;
                    const t = Scalar.Clamp((px * d.x + py * d.y + pz * d.z) / size);
                    this.u = (i + t) / parts;
                    return Math.hypot(px - d.x * t, py - d.y * t, pz - d.z * t) - radii[i] - (radii[i + 1] - radii[i]) * t;
                }
            });
        }
    }
    function blob(tag, frame, center, radius, soft = 0.12, flow = null) {
        const c = frame.point(...center), [rx, ry, rz] = radius, { x: ax, y: ay, z: az } = frame;
        shapes.push({
            tag, soft, flow, u: 0,
            at(x, y, z) {
                const px = x - c.x, py = y - c.y, pz = z - c.z;
                const u = (px * ax.x + py * ax.y + pz * ax.z) / rx, v = (px * ay.x + py * ay.y + pz * ay.z) / ry, w = (px * az.x + py * az.y + pz * az.z) / rz;
                const k = Math.hypot(u, v, w);
                return k * (k - 1) / (Math.hypot(u / rx, v / ry, w / rz) || 1e-6);
            }
        });
    }
    // 位置と向きを持つ座標系。頭のように傾く部位を、正面(-z)を向いた状態で設計できる。
    function frameAt(origin, yaw = 0, pitch = 0, roll = 0) {
        const m = BABYLON.Matrix.RotationYawPitchRoll(yaw, pitch, roll);
        const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => Vector3.TransformNormal(new Vector3(...v), m));
        return {
            x, y, z, origin,
            rotation: BABYLON.Quaternion.FromRotationMatrix(m),
            point: (a, b, c) => origin.add(x.scale(a)).add(y.scale(b)).add(z.scale(c)),
            turn: (a, b, c) => x.scale(a).add(y.scale(b)).add(z.scale(c)),
            local: p => { const d = p.subtract(origin); return new Vector3(Vector3.Dot(d, x), Vector3.Dot(d, y), Vector3.Dot(d, z)); }
        };
    }
    const WORLD = frameAt(Vector3.Zero());
    function field(x, y, z) {
        let d = 9;
        for (const s of shapes) {
            const e = s.at(x, y, z), h = Math.max(s.soft - Math.abs(d - e), 0) / s.soft;
            d = Math.min(d, e) - h * h * s.soft / 4;
        }
        return d;
    }
    const slope = (x, y, z, e = 0.006) => new Vector3(
        field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();

    // 距離が 0 になる面を格子から拾って mesh にする（Surface Nets）。
    function skin(name, min, max, step) {
        const [nx, ny, nz] = ["x", "y", "z"].map(k => Math.ceil((max[k] - min[k]) / step) + 1);
        const id = (i, j, k) => i + nx * (j + ny * k);
        const grid = new Float32Array(nx * ny * nz).fill(1);
        const BLOCK = 6, reach = BLOCK * step * 1.1;
        for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) {
            // 表面から遠いかたまりは計算を省く。
            const half = BLOCK / 2;
            const d = field(min.x + (i + half) * step, min.y + (j + half) * step, min.z + (k + half) * step);
            if (d > reach) continue;
            for (let c = k; c < Math.min(nz, k + BLOCK); c++) for (let b = j; b < Math.min(ny, j + BLOCK); b++) for (let a = i; a < Math.min(nx, i + BLOCK); a++) {
                grid[id(a, b, c)] = d < -reach ? -1 : field(min.x + a * step, min.y + b * step, min.z + c * step);
            }
        }
        const vertexAt = new Int32Array(nx * ny * nz).fill(-1);
        const positions = [], normals = [], indices = [];
        const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
        for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
            const corner = [0, 1, 2, 3, 4, 5, 6, 7].map(c => grid[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]);
            const inside = corner.filter(v => v < 0).length;
            if (inside === 0 || inside === 8) continue;
            let x = 0, y = 0, z = 0, count = 0;
            for (const [a, b] of EDGES) {
                if ((corner[a] < 0) === (corner[b] < 0)) continue;
                const t = corner[a] / (corner[a] - corner[b]);
                x += (a & 1) + ((b & 1) - (a & 1)) * t;
                y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t;
                z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
                count++;
            }
            const p = [min.x + (i + x / count) * step, min.y + (j + y / count) * step, min.z + (k + z / count) * step];
            vertexAt[id(i, j, k)] = positions.length / 3;
            positions.push(...p);
            normals.push(...slope(...p).asArray());
        }
        const strides = [1, nx, nx * ny];
        for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
            const o = id(i, j, k);
            for (let axis = 0; axis < 3; axis++) {
                const near = grid[o] < 0;
                if (near === (grid[o + strides[axis]] < 0)) continue;
                const u = strides[(axis + 1) % 3], v = strides[(axis + 2) % 3];
                const [a, b, c, d] = [o - u - v, o - v, o, o - u].map(n => vertexAt[n]);
                indices.push(...(near ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
            }
        }
        const data = new BABYLON.VertexData();
        Object.assign(data, { positions, normals, indices });
        const mesh = new BABYLON.Mesh(name, scene);
        data.applyToMesh(mesh, true);
        return mesh;
    }
    // その場所がどの部位かと、毛の流れる向きを調べる。
    function probe(p) {
        const flow = Vector3.Zero();
        let near = null, best = 9;
        for (const s of shapes) {
            const d = s.at(p.x, p.y, p.z);
            if (d < best) { best = d; near = s; }
            const w = Math.exp(-Math.max(0, d + 0.05) * 14);
            flow.addInPlace((s.flow || p.subtract(head.point(0, -0.08, -0.42)).normalize()).scale(w));
        }
        return { tag: near.tag, u: near.u, flow };
    }
    const v = (x, y, z) => new Vector3(x, y + 0.26, z);
    const head = frameAt(v(0, 1.16, -0.62), 0.16, 0.06, 0.03);
    // ---- 頭 ----
    function buildHead() {
        blob("head", head, [0, 0.05, 0.08], [0.45, 0.4, 0.43], 0.16);
        for (const s of [-1, 1]) {
            blob("head", head, [0.23 * s, -0.1, -0.08], [0.23, 0.21, 0.25], 0.14);
            blob("head", head, [0.085 * s, -0.17, -0.375], [0.125, 0.092, 0.11], 0.07);
            chain("ear", [head.point(0.25 * s, 0.26, 0.06), head.point(0.32 * s, 0.46, 0.07)], [0.15, 0.06], 0.12);
        }
        chain("head", [head.point(0, 0.14, -0.27), head.point(0, -0.07, -0.42)], [0.13, 0.075], 0.12);
        blob("head", head, [0, -0.255, -0.31], [0.1, 0.075, 0.1], 0.07);
    }
    // 頭の正面から (x, y) を見たときの、表面の奥行き。
    function faceDepth(x, y) {
        let z = -0.9;
        for (let i = 0; i < 60; i++) {
            const p = head.point(x, y, z), d = field(p.x, p.y, p.z);
            if (d < 0.001) break;
            z += d * 0.8;
        }
        return z;
    }
    const EYE = { x: 0.178, y: 0.025, r: 0.128, open: true };
    function line(points, r0, r1, mat) {
        const path = BABYLON.Curve3.CreateCatmullRomSpline(points, 8).getPoints(), last = path.length - 1;
        const tube = MeshBuilder.CreateTube("line", { path, tessellation: 8, cap: BABYLON.Mesh.CAP_ALL, radiusFunction: i => r0 + (r1 - r0) * i / last }, scene);
        tube.material = mat;
        return tube;
    }
    function buildNoseAndWhiskers(noseHex) {
        const nose = MeshBuilder.CreateSphere("nose", { diameter: 2, segments: 24, updatable: true }, scene);
        nose.updateMeshPositions(p => {
            for (let i = 0; i < p.length; i += 3) {
                p[i] *= 0.72 + 0.5 * p[i + 1];
                p[i + 2] -= 0.25 * p[i + 1];
            }
        });
        nose.scaling.set(0.056, 0.038, 0.036);
        nose.position = head.point(0, -0.098, faceDepth(0, -0.098) - 0.004);
        nose.rotationQuaternion = head.rotation.clone();
        nose.material = material("nose", noseHex, 0.25, 40);
        for (const s of [-1, 1]) {
            const nostril = MeshBuilder.CreateSphere("nostril", { diameter: 0.022, segments: 8 }, scene);
            nostril.position = head.point(0.027 * s, -0.112, faceDepth(0.027 * s, -0.112) - 0.026);
            nostril.scaling.set(1.2, 0.7, 0.8);
            nostril.material = lipMat;
        }
        const lip = (x, y, lift = 0.03) => head.point(x, y, faceDepth(x, y) - lift);
        line([lip(0, -0.125), lip(0, -0.185)], 0.007, 0.008, lipMat);
        for (const s of [-1, 1]) {
            line([lip(0, -0.183), lip(0.045 * s, -0.222), lip(0.1 * s, -0.228), lip(0.15 * s, -0.2)], 0.0075, 0.003, lipMat);
            // ひげ：口もとの点から、弧を描いて外へ。
            for (let i = 0; i < 5; i++) {
                const y = -0.14 - 0.016 * i, x = 0.13 + 0.012 * (i % 2);
                const z = faceDepth(x * s, y);
                const long = 0.62 - 0.05 * Math.abs(i - 2), rise = 0.16 - 0.09 * i;
                line([head.point(x * s, y, z), head.point((x + long * 0.45) * s, y + rise * 0.6 + 0.03, z - 0.05), head.point((x + long) * s, y + rise - 0.03, z + 0.1)], 0.0036, 0.0009, whisker);
            }
            for (let i = 0; i < 2; i++) {
                const x = 0.19 + 0.03 * i, z = faceDepth(x * s, 0.2);
                line([head.point(x * s, 0.2, z), head.point((x + 0.07 + 0.05 * i) * s, 0.36, z - 0.07), head.point((x + 0.17 + 0.1 * i) * s, 0.47, z - 0.04)], 0.0028, 0.0008, whisker);
            }
        }
    }
    // 耳：内側へ丸まった三角の板。u は左右 -1〜1、v は根元から先。
    const earPoint = (s, u, v, lift = 0) => {
        const w = 0.2 * (1 - v ** 1.5) ** 0.8, a = u * 1.15;
        return head.point(
            (0.275 + 0.085 * v + w * Math.sin(a) * 1.05) * s, 0.24 + 0.46 * v - 0.05 * u * (1 - v),
            0.03 + 0.05 * v + (0.13 * (1 - v * 0.7) + lift) * Math.cos(a) * (0.4 + 0.6 * (1 - v)) - 0.03);
    };
    function buildEars(outerHex, innerHex) {
        for (const s of [-1, 1]) {
            for (const [name, mat, lift, k] of [["ear", material("ear", outerHex, 0), 0.012, 1], ["innerEar", material("innerEar", innerHex, 0.03), -0.012, 0.97]]) {
                const pathArray = Array.from({ length: 17 }, (_, i) => Array.from({ length: 21 }, (_, j) => earPoint(s, (j / 10 - 1) * k, i / 16 * k, lift)));
                const ear = MeshBuilder.CreateRibbon(name, { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
                ear.material = mat;
                shadow.addShadowCaster(ear);
                ear.receiveShadows = true;
            }
        }
    }
    // 閉じた目：下向きの弧だけを描く。
    function closeEyes() {
        for (const s of [-1, 1]) {
            const arc = [[-0.085, 0.012], [-0.045, -0.022], [0.005, -0.034], [0.055, -0.02], [0.1, 0.018]]
                .map(([x, y]) => { const px = (EYE.x + x) * s, py = EYE.y - 0.01 + y; return head.point(px, py, faceDepth(px, py) - 0.03); });
            line(arc, 0.011, 0.007, lipMat);
        }
    }
    chain("neck", [v(0, 1.02, -0.46), v(0, 0.72, -0.3)], [0.31, 0.42], 0.22);
    chain("body", [v(0, 0.6, -0.3), v(0, 0.64, 0.25), v(0, 0.54, 0.72)], [0.44, 0.52, 0.5], 0.2);
    blob("chest", WORLD, [0, 0.72, -0.6], [0.36, 0.38, 0.25], 0.2, new Vector3(0, -1, -0.1));
    for (const s of [-1, 1]) {
        // 前足は内側へ折りたたむ。
        chain("foreleg", [v(0.34 * s, 0.42, -0.42), v(0.31 * s, 0.14, -0.72), v(0.12 * s, 0.11, -0.82)], [0.17, 0.12, 0.11], 0.08);
        blob("thigh", WORLD, [0.44 * s, 0.6, 0.52], [0.2, 0.34, 0.42], 0.14, new Vector3(0, -0.4, -1));
        blob("paw", WORLD, [0.47 * s, 0.335, 0.12], [0.11, 0.085, 0.24], 0.05, new Vector3(0, 0, -1));
    }
    const tail = BABYLON.Curve3.CreateCatmullRomSpline([v(-0.1, 0.3, 1.1), v(-0.5, 0.15, 1.16), v(-0.82, 0.12, 0.8), v(-0.84, 0.11, 0.25), v(-0.7, 0.11, -0.25), v(-0.42, 0.11, -0.62)], 4).getPoints();
    chain("tail", tail, tail.map((_, i) => 0.125 - 0.03 * i / tail.length), 0.05);
    buildHead();
    EYE.open = false;

    const cat = skin("cat", new Vector3(-1.1, 0.2, -1.3), new Vector3(1.1, 2.1, 1.5), 0.025);
    cat.material = material("skin", "#FFFFFF", 0);
    shadow.addShadowCaster(cat);
    cat.receiveShadows = true;

    // 茶トラ：明るい茶の地に、赤茶の縞。口もと・胸・足先は白に近い。
    const [BASE, DARK, PALE, WARM] = ["#E5A45C", "#B5622A", "#FFF1DC", "#EDB570"].map(hex => Color3.FromHexString(hex));
    const tuft = Color3.FromHexString("#FFEFDC");
    const stripe = (value, width) => smooth(1 - width, 1.02 - width * 0.4, Math.sin(value));
    function coat({ tag, u }, h, p) {
        const jitter = 0.5 * wave(p.x * 9, p.y * 9, p.z * 9), x = Math.abs(h.x);
        let dark = 0, pale = 0;
        if (tag === "head" || tag === "ear") {
            if (h.y > 0.13) dark = stripe(x * 52 + 1.5 + jitter, 0.55) * smooth(0.13, 0.2, h.y) * smooth(0.36, 0.26, x);
            if (x > 0.27) dark = Math.max(dark, stripe((h.y - 0.25 * (h.z + 0.3)) * 42 + 2.2 + jitter, 0.5) * smooth(0.27, 0.33, x) * smooth(0.12, 0.02, h.y));
            if (tag === "ear") dark = 0.35;
            pale = smooth(-0.08, -0.16, h.y) * smooth(-0.1, -0.24, h.z);
            pale = Math.max(pale, 0.75 * smooth(0.06, 0.02, Math.abs(Math.hypot((x - EYE.x) / 1.15, h.y - EYE.y) - 0.115)) * smooth(-0.1, -0.2, h.z));
        } else if (tag === "tail") {
            dark = stripe(u * 48 + jitter, 0.75);
        } else if (tag === "paw" || (tag === "foreleg" && u > 0.6)) {
            pale = 0.9;
        } else {
            const ridge = smooth(0.12, 0.04, Math.abs(p.x)) * smooth(0.9, 1.1, p.y);
            dark = Math.max(ridge * 0.8, stripe(p.z * 24 - 0.8 * p.y + 2 * wave(p.x * 2, p.y * 1.5, p.z * 2) + jitter, 0.6) * smooth(-0.8, -0.2, wave(p.x * 5, p.y * 3 + 2, p.z * 5)));
            pale = smooth(0.34, 0.08, Math.abs(p.x) + 0.05 * jitter) * smooth(-0.4, -0.66, p.z) * smooth(1.5, 1.1, p.y);
        }
        const ground = Color3.Lerp(BASE, WARM, 0.5 + 0.5 * wave(p.x * 5, p.y * 5, p.z * 5));
        return Color3.Lerp(Color3.Lerp(ground, DARK, dark * 0.9), PALE, pale);
    }
    const furLength = ({ tag }, h) => {
        if (tag === "head") return 0.04 + 0.1 * smooth(-0.3, 0.15, h.z);
        return { neck: 0.18, body: 0.17, chest: 0.19, thigh: 0.16, tail: 0.13, foreleg: 0.09, paw: 0.05, ear: 0.07 }[tag];
    };
    // ---- 毛 ----
    // 毛1本は先の細い小さな葉形。根元を暗く、先を明るくして、thin instance で植える。
    const hair = new BABYLON.Mesh("hair", scene);
    const strand = new BABYLON.VertexData();
    strand.positions = []; strand.normals = []; strand.colors = []; strand.indices = [];
    for (let i = 0; i <= 3; i++) {
        const t = i / 3, w = 0.5 * (1 - t) ** 0.6, tone = 0.78 + 0.32 * t;
        for (const s of i < 3 ? [-1, 1] : [0]) {
            strand.positions.push(w * s, 0.22 * Math.sin(t * 2.6), t);
            strand.normals.push(0.35 * s, 0.94, 0.1);
            strand.colors.push(tone, tone, tone, 1);
        }
        if (i < 2) strand.indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    strand.indices.push(4, 5, 6);
    strand.applyToMesh(hair);
    hair.material = material("fur", "#FFFFFF", 0.04, 20);
    hair.material.backFaceCulling = false;
    hair.receiveShadows = true;
    const matrices = [], tints = [];
    function plant(p, normal, flow, length, width, lift, color) {
        let along = flow.subtract(normal.scale(Vector3.Dot(flow, normal)));
        along = along.normalize().add(new Vector3(random(-0.25, 0.25), random(-0.25, 0.25), random(-0.25, 0.25)));
        const ahead = along.add(normal.scale(lift)).normalize();
        const side = Vector3.Cross(normal, ahead).normalize(), up = Vector3.Cross(ahead, side);
        const l = length * random(0.75, 1.2), shade = random(0.9, 1.08);
        matrices.push(...side.scale(width).asArray(), 0, ...up.scale(l).asArray(), 0, ...ahead.scale(l).asArray(), 0, ...p.asArray(), 1);
        tints.push(color.r * shade, color.g * shade, color.b * shade, 1);
    }
    // 体の表面から面積に応じて場所を選び、部位ごとの長さと模様で毛を植える。
    function growFur(mesh, count, coat, lengthAt) {
        const p = mesh.getVerticesData("position"), normals = mesh.getVerticesData("normal"), index = mesh.getIndices();
        // 地肌も毛と同じ模様で暗めに塗り、すき間を目立たせない。
        const base = [];
        for (let i = 0; i < p.length; i += 3) {
            const q = Vector3.FromArray(p, i), h = head.local(q);
            const c = coat(probe(q), h, q).scale(0.62);
            const near = h.z < -0.15 && EYE.open ? smooth(1.15, 0.95, Math.hypot((Math.abs(h.x) - EYE.x - 0.012) / 0.094, (h.y - EYE.y) / 0.09)) : 0;
            base.push(c.r * (1 - 0.8 * near), c.g * (1 - 0.8 * near), c.b * (1 - 0.8 * near), 1);
        }
        mesh.setVerticesData("color", base);
        const at = i => Vector3.FromArray(p, index[i] * 3);
        const area = [];
        let total = 0;
        for (let i = 0; i < index.length; i += 3) {
            // 顔は細い毛を密に生やす。
            const h = head.local(at(i));
            const dense = h.length() < 0.72 && h.z < 0.05 ? 4.5 : 1;
            total += dense * Vector3.Cross(at(i + 1).subtract(at(i)), at(i + 2).subtract(at(i))).length();
            area.push(total);
        }
        let face = 0;
        for (let n = 0; n < count; n++) {
            const goal = (n + random()) / count * total;
            while (area[face] < goal) face++;
            let u = random(), v = random();
            if (u + v > 1) { u = 1 - u; v = 1 - v; }
            const [a, b, c] = [at(face * 3), at(face * 3 + 1), at(face * 3 + 2)];
            const q = a.add(b.subtract(a).scale(u)).add(c.subtract(a).scale(v));
            const h = head.local(q);
            // 目と鼻の上には生やさない。
            const ax = Math.abs(h.x) - EYE.x - 0.012;
            const onEye = EYE.open && Math.hypot(ax / 0.094, (h.y - EYE.y - 0.12 * ax) / 0.09) < 1;
            if (h.z < -0.15 && (onEye || Math.hypot(h.x / 0.05, (h.y + 0.098) / 0.034) < 1)) continue;
            const info = probe(q);
            const normal = Vector3.FromArray(normals, index[face * 3 + Math.floor(random(0, 2.99))] * 3);
            const length = lengthAt(info, h, q);
            if (length > 0) plant(q, normal, info.flow, length, info.tag === "head" && h.z < 0.1 ? 0.0095 : 0.016, 0.42, coat(info, h, q));
        }
        for (const s of [-1, 1]) for (let n = 0; n < count / 22; n++) {
            const u = random(-1, 1), v = random() ** 1.3 * 0.97, q = earPoint(s, u, v, 0.014);
            const normal = head.turn(Math.sin(u) * s, 0.2, 1).normalize(), up = head.turn(0.2 * s, 1, 0);
            plant(q, normal, up, 0.075 * (1 - 0.5 * v), 0.017, 0.2, coat({ tag: "ear", u: v, flow: up }, head.local(q), q));
            // 耳の内側のふちから、淡い毛を出す。
            if (n % 4 === 0) {
                const w = random(0, 0.65), e = earPoint(s, random(-1, -0.6), w, -0.02);
                plant(e, head.turn(0, 0.1, -1), head.turn(0.8 * s, 0.6, -0.2), 0.17 * (1 - w * 0.6), 0.014, 0.3, tuft);
            }
        }
    }
    function showFur() {
        hair.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
        hair.thinInstanceSetBuffer("color", new Float32Array(tints), 4, true);
    }
    growFur(cat, 85000, coat, furLength);
    showFur();
    buildEars("#C98A4E", "#F0B7A6");
    closeEyes();
    buildNoseAndWhiskers("#E58E80");

    // ---- 縁側 ----
    // 座布団：四隅がとがった、ふっくらした形。
    const cushion = MeshBuilder.CreateSphere("cushion", { diameter: 2, segments: 48, updatable: true }, scene);
    cushion.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i += 3) {
            const [x, y, z] = p.slice(i, i + 3);
            const k = (Math.abs(x) ** 5 + Math.abs(z) ** 5 + 1e-9) ** (-1 / 5) * Math.hypot(x, z);
            const px = x * k, pz = z * k, corner = Math.abs(px * pz);
            p[i] = px * 1.42 * (1 + 0.05 * corner);
            p[i + 2] = pz * 1.5 * (1 + 0.05 * corner);
            p[i + 1] = 0.16 + y * 0.17 * (1 - 0.35 * corner);
        }
    }, true);
    cushion.material = material("cushion", "#3A5488", 0.02);
    // 四隅の房
    const thread = material("thread", "#F1E3C4", 0.05);
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (let i = 0; i < 16; i++) {
        const a = Math.atan2(sx, sz) + random(-0.45, 0.45), r = random(0.2, 0.34);
        const from = new Vector3(1.25 * sx, 0.14, 1.32 * sz);
        line([from, from.add(new Vector3(r * 0.5 * Math.sin(a), 0.03, r * 0.5 * Math.cos(a))), from.add(new Vector3(r * Math.sin(a), -0.12, r * Math.cos(a)))], 0.012, 0.009, thread);
    }
    cushion.receiveShadows = true;
    shadow.addShadowCaster(cushion);

    for (let i = 0; i < 9; i++) {
        const board = MeshBuilder.CreateBox("board", { width: 26, height: 0.16, depth: 0.585 }, scene);
        board.position.set(0, -0.08, -2.6 + i * 0.6);
        const c = Color3.Lerp(Color3.FromHexString("#A9784A"), Color3.FromHexString("#BF8F5E"), random());
        board.material = material("board", c.toHexString(), 0.18, 40);
        board.receiveShadows = true;
    }
    // 庭：苔の地面、飛び石、丸く刈った植え込み。
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#CFE6D4");
    scene.fogStart = 9;
    scene.fogEnd = 34;
    const garden = MeshBuilder.CreateGround("garden", { width: 80, height: 60 }, scene);
    garden.position.set(0, -0.9, 28);
    garden.material = material("moss", "#93B26A", 0);
    garden.receiveShadows = true;
    [[-1.5, 5.2, 0.8], [0.3, 6.4, 0.7], [-0.7, 7.9, 0.85], [1.2, 9.2, 0.75], [0.4, 10.9, 0.8]].forEach(([x, z, r]) => {
        const stone = MeshBuilder.CreateCylinder("stone", { height: 0.16, diameterTop: r * 1.8, diameterBottom: r * 2, tessellation: 9 }, scene);
        stone.position.set(x, -0.84, z);
        stone.scaling.z = 0.75;
        stone.rotation.y = random(0, 6);
        stone.material = material("stone", "#A7ABA3", 0.03);
        stone.receiveShadows = true;
    });
    const leaf = MeshBuilder.CreateIcoSphere("leaf", { radius: 1, subdivisions: 1, flat: true }, scene);
    leaf.material = material("leaf", "#FFFFFF", 0.05);
    const leaves = [], greens = [];
    [[-6.5, 9, 1.9], [-3.6, 12.5, 1.5], [4.6, 9.5, 1.7], [7.6, 13, 2.3], [2.4, 15.5, 1.6], [-9.5, 15, 2.6], [12, 9, 2], [-1, 19, 2.4], [5.5, 21, 3], [-7, 22, 3.2]].forEach(([x, z, r]) => {
        const hue = Color3.Lerp(Color3.FromHexString("#4E8A47"), Color3.FromHexString("#7DAF56"), random());
        const core = MeshBuilder.CreateSphere("core", { diameter: r * 1.86, segments: 16 }, scene);
        core.position.set(x, -0.6 + r * 0.255, z);
        core.scaling.y = 0.85;
        core.material = material("core", hue.scale(0.6).toHexString(), 0);
        for (let i = 0; i < 760; i++) {
            const y = random(-0.35, 1), a = random(0, 6.28), k = Math.sqrt(Math.max(0, 1 - y * y));
            const size = random(0.1, 0.2) * r * 0.55;
            leaves.push(BABYLON.Matrix.Compose(new Vector3(size, size * 0.6, size), BABYLON.Quaternion.RotationYawPitchRoll(a, y * 2, 0), new Vector3(x + r * k * Math.cos(a), -0.6 + r * 0.85 * (y + 0.3), z + r * k * Math.sin(a))));
            const c = hue.scale(random(0.75, 1.15) * (0.75 + 0.25 * y));
            greens.push(c.r, c.g, c.b, 1);
        }
    });
    leaf.thinInstanceAdd(leaves);
    leaf.thinInstanceSetBuffer("color", new Float32Array(greens), 4, true);
    // 湯のみ
    const cup = MeshBuilder.CreateLathe("cup", {
        shape: [[0, 0.05], [0.17, 0.05], [0.17, 0], [0.2, 0], [0.21, 0.06], [0.25, 0.16], [0.26, 0.55], [0.235, 0.55], [0.225, 0.42], [0, 0.42]].map(([x, y]) => new Vector3(x, y, 0)),
        tessellation: 40, sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene);
    cup.position.set(1.95, 0, -0.55);
    cup.material = material("cup", "#7E9C8C", 0.4, 60);
    cup.receiveShadows = true;
    shadow.addShadowCaster(cup);
    const tea = MeshBuilder.CreateDisc("tea", { radius: 0.232, tessellation: 40 }, scene);
    tea.rotation.x = Math.PI / 2;
    tea.position.set(1.95, 0.45, -0.55);
    tea.material = material("tea", "#A9B84E", 0.5, 80);

    return scene;
};

export default createScene;
