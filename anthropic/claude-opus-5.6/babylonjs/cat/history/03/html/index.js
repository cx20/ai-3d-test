// 🐈 Claude Opus 5.6 + Babylon.js  No.03「まるくなって眠る三毛」
// 背骨を輪に曲げ、しっぽで鼻先を隠したアンモナイト。寝息に合わせて体がゆっくり上下する。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#C9B7C9FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.12, 0.8, 8.1, new Vector3(0, 0.45, -0.05), scene);
    camera.fov = 0.46;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 13;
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

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.4), scene);
    sky.groundColor = Color3.FromHexString("#B09AA6");
    sky.intensity = 0.7;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.7, -1.2, 0.6), scene);
    sun.position.set(-6, 10, -5);
    sun.diffuse = Color3.FromHexString("#FFEBD2");
    sun.intensity = 0.6;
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
    const v = (x, y, z) => new Vector3(x, y + 0.34, z);
    const head = frameAt(v(-0.42, 0.54, -0.54), -0.62, -0.16, 0.22);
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
    EYE.open = false;
    // 背骨：首から左、奥、右へと輪を描き、腰で手前に戻る。
    const spine = [[-58, 0.66, 0.44], [-95, 0.7, 0.42], [-135, 0.68, 0.42], [-180, 0.66, 0.42], [-222, 0.68, 0.42], [-262, 0.66, 0.4]]
        .map(([deg, r, y]) => { const a = deg * Math.PI / 180; return v(r * Math.sin(a), y, -r * Math.cos(a)); });
    chain("body", spine, [0.36, 0.42, 0.46, 0.47, 0.48, 0.46], 0.2);
    blob("body", WORLD, [0, 0.62, 0.05], [0.5, 0.26, 0.5], 0.25, new Vector3(0.3, 0, -1));
    blob("thigh", WORLD, [0.6, 0.72, -0.22], [0.34, 0.36, 0.42], 0.16, new Vector3(-0.5, -0.2, -1));
    chain("foreleg", [v(-0.35, 0.22, -0.4), v(-0.05, 0.14, -0.62), v(0.16, 0.13, -0.5)], [0.17, 0.11, 0.1], 0.08);
    chain("paw", [v(0.62, 0.16, -0.55), v(0.28, 0.12, -0.74), v(0.02, 0.12, -0.78)], [0.14, 0.11, 0.115], 0.07);
    const tail = BABYLON.Curve3.CreateCatmullRomSpline([v(0.86, 0.26, 0.1), v(1.02, 0.17, -0.35), v(0.76, 0.14, -0.86), v(0.3, 0.14, -1.08), v(-0.2, 0.15, -1.08), v(-0.5, 0.17, -0.98)], 4).getPoints();
    chain("tail", tail, tail.map((_, i) => 0.15 - 0.025 * i / tail.length), 0.05);
    buildHead();

    const cat = skin("cat", new Vector3(-1.4, 0.2, -1.45), new Vector3(1.45, 1.75, 1.4), 0.025);
    cat.material = material("skin", "#FFFFFF", 0);
    shadow.addShadowCaster(cat);
    cat.receiveShadows = true;

    // 三毛：白地に、オレンジと黒のまだら。大きなゆらぎのしきい値で斑を分ける。
    const [WHITE, ORANGE, BLACK] = ["#FFFAF0", "#E08A3A", "#2E2825"].map(hex => Color3.FromHexString(hex));
    const tuft = Color3.FromHexString("#FFF4EA");
    function coat({ tag, u }, h, p) {
        const jitter = 0.06 * wave(p.x * 14, p.y * 14, p.z * 14);
        if (tag === "head" || tag === "ear") {
            // 額の中央と口もとは白く残し、左右で色を分ける。
            const edge = 0.07 + 0.16 * smooth(0.25, -0.12, h.y) + jitter;
            const cap = smooth(0, 0.03, Math.abs(h.x) - edge) * smooth(-0.13, -0.07, h.y + jitter);
            return Color3.Lerp(WHITE, h.x > 0 ? ORANGE : BLACK, tag === "ear" ? 1 : cap);
        }
        if (tag === "paw" || tag === "foreleg") return WHITE;
        if (tag === "tail") return Color3.Lerp(Color3.Lerp(ORANGE, BLACK, smooth(-0.1, 0.1, Math.sin(u * 13 + 0.6) + jitter * 4)), WHITE, smooth(0.93, 0.97, u));
        const a = wave(p.x * 1.7 + 0.8, p.y * 1.4, p.z * 1.7 + 0.4) + jitter, b = wave(p.x * 1.5 + 4.1, p.y * 1.3 + 2, p.z * 1.6 + 1.3) + jitter;
        const top = smooth(0.62, 0.76, p.y + jitter);
        return Color3.Lerp(Color3.Lerp(WHITE, ORANGE, top * smooth(0.06, 0.12, a)), BLACK, top * smooth(0.12, 0.18, b));
    }
    const furLength = ({ tag }, h) => {
        if (tag === "head") return 0.045 + 0.09 * smooth(-0.3, 0.15, h.z);
        return { body: 0.17, thigh: 0.16, tail: 0.15, foreleg: 0.09, paw: 0.07, ear: 0.07 }[tag];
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
    growFur(cat, 90000, coat, furLength);
    showFur();
    buildEars("#8A7466", "#F2BDB2");
    closeEyes();
    buildNoseAndWhiskers("#EBA097");
    const cats = scene.meshes.slice();

    // ---- かご ----
    // つるを縦芯に交互にくぐらせた編み目を、短い棒の thin instance で並べる。
    const cane = MeshBuilder.CreateCapsule("cane", { height: 1, radius: 0.16, tessellation: 8, capSubdivisions: 3 }, scene);
    cane.material = material("cane", "#FFFFFF", 0.15, 30);
    cane.receiveShadows = true;
    const canes = [], browns = [];
    const ROWS = 9, STAKES = 56;
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < STAKES; i++) {
        const a = 2 * Math.PI * (i + 0.5) / STAKES, y = 0.07 + r * 0.088, R = 1.52 + 0.2 * Math.sin(r / ROWS * 1.9);
        const out = R + ((i + r) % 2 ? 0.045 : -0.035);
        const span = 2 * Math.PI * R / STAKES * 1.45;
        canes.push(BABYLON.Matrix.Compose(new Vector3(0.36, span, 0.42), BABYLON.Quaternion.RotationYawPitchRoll(-a, 0, Math.PI / 2), new Vector3(out * Math.sin(a), y, -out * Math.cos(a))));
        const c = Color3.Lerp(Color3.FromHexString("#9A6B3E"), Color3.FromHexString("#C2935E"), random());
        browns.push(c.r, c.g, c.b, 1);
    }
    cane.thinInstanceAdd(canes);
    cane.thinInstanceSetBuffer("color", new Float32Array(browns), 4, true);
    shadow.addShadowCaster(cane);
    // ふち：2本のつるをより合わせる。
    for (const phase of [0, Math.PI]) {
        const path = Array.from({ length: 241 }, (_, i) => {
            const a = 2 * Math.PI * i / 240, t = a * 26 + phase;
            return new Vector3((1.71 + 0.05 * Math.cos(t)) * Math.sin(a), 0.88 + 0.05 * Math.sin(t), -(1.71 + 0.05 * Math.cos(t)) * Math.cos(a));
        });
        const rim = MeshBuilder.CreateTube("rim", { path, radius: 0.062, tessellation: 8 }, scene);
        rim.material = material("rim", phase ? "#B98A55" : "#A67645", 0.15, 30);
        rim.receiveShadows = true;
        shadow.addShadowCaster(rim);
    }
    const liner = MeshBuilder.CreateLathe("liner", {
        shape: [[0, 0.3], [0.9, 0.31], [1.2, 0.36], [1.42, 0.52], [1.55, 0.78], [1.62, 0.84], [1.6, 0.6], [1.5, 0.05]].map(([x, y]) => new Vector3(x, y, 0)),
        tessellation: 72, sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene);
    liner.material = material("liner", "#F3E4D3", 0);
    liner.receiveShadows = true;

    // ラグ：色の輪を重ねた丸い敷物。
    ["#7D8FA9", "#EFE3D2", "#D98C7A", "#EFE3D2", "#7D8FA9"].forEach((hex, i) => {
        const ring = MeshBuilder.CreateCylinder("rug", { height: 0.05, diameter: 6.6 - i * 0.62, tessellation: 96 }, scene);
        ring.position.y = -0.03 + i * 0.004;
        ring.material = material("rug", hex, 0);
        ring.receiveShadows = true;
    });
    const floor = MeshBuilder.CreateGround("floor", { width: 60, height: 60 }, scene);
    floor.position.y = -0.05;
    floor.material = material("floor", "#C3A184", 0.02);
    floor.receiveShadows = true;

    // 寝息
    const breath = new BABYLON.TransformNode("breath", scene);
    cats.forEach(mesh => { if (!mesh.parent) mesh.parent = breath; });
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        time += engine.getDeltaTime() / 1000;
        const swell = 0.5 - 0.5 * Math.cos(time * 1.5);
        breath.scaling.set(1 + 0.006 * swell, 1 + 0.022 * swell, 1 + 0.006 * swell);
    });

    return scene;
};

export default createScene;
