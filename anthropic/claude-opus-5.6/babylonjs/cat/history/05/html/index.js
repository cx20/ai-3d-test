// 🐈 Claude Opus 5.6 + Babylon.js  No.05「箱に入ったハチワレ」
// 届いた段ボール箱を占領した白黒の猫。まん丸の瞳で首をかしげ、前足をふちに掛ける。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#BFD6DEFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.32, 1.27, 9.6, new Vector3(-0.05, 1.3, 0), scene);
    camera.fov = 0.46;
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
    sky.groundColor = Color3.FromHexString("#A79C92");
    sky.intensity = 0.76;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.8, -1, 0.8), scene);
    sun.position.set(-7, 9, -7);
    sun.diffuse = Color3.FromHexString("#FFF0DA");
    sun.intensity = 0.62;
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
    const plain = material("plain", "#FFFFFF", 0);
    const eyeMat = material("eyeball", "#FFFFFF", 0.9, 160);
    const white = material("glint", "#FFFFFF", 0);
    white.emissiveColor = Color3.White();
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
    const v = (x, y, z) => new Vector3(x, y, z);
    const head = frameAt(v(0.02, 2.0, -0.62), 0.04, 0.02, 0.2);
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
    // 目の開き具合を、視線まわりの角度ごとの広がりで表す。目尻は少し上がる。
    const lidAt = a => {
        const t = a - 0.2;
        return 1 / Math.hypot(Math.cos(t) / 1.02, Math.sin(t) / 0.84);
    };
    function buildEyes({ iris, rim, pupil = 0.3 }) {
        for (const s of [-1, 1]) {
            const z = faceDepth(EYE.x * s, EYE.y) + EYE.r * 0.5;
            const socket = frameAt(head.point(EYE.x * s, EYE.y, z));
            const node = new BABYLON.TransformNode("eye", scene);
            node.position = socket.origin;
            node.rotationQuaternion = head.rotation.multiply(BABYLON.Quaternion.RotationYawPitchRoll(-0.2 * s, 0.06, 0));
            // 眼球：視線の向きからの角度で、瞳・虹彩・ふちを塗り分ける。
            const ball = MeshBuilder.CreateSphere("eyeball", { diameter: EYE.r * 2, segments: 64 }, scene);
            const positions = ball.getVerticesData("position"), colors = [];
            const [inner, outer] = iris.map(hex => Color3.FromHexString(hex));
            for (let i = 0; i < positions.length; i += 3) {
                const x = positions[i] / EYE.r + 0.05 * s, y = positions[i + 1] / EYE.r, front = positions[i + 2] < 0;
                const r = Math.hypot(x, y);
                const slit = Math.hypot(x / pupil, y / Math.max(pupil, 0.62));
                const streak = 0.9 + 0.1 * Math.sin(Math.atan2(y, x) * 40);
                let c = Color3.Lerp(inner, outer, smooth(0.25, 0.85, r)).scale(streak);
                c = Color3.Lerp(Color3.FromHexString("#070605"), c, front ? smooth(0.93, 1.07, slit) : 0);
                c = Color3.Lerp(c, Color3.FromHexString("#1A120E"), smooth(0.84, 0.92, r));
                colors.push(c.r, c.g, c.b, 1);
            }
            ball.setVerticesData("color", colors);
            ball.material = eyeMat;
            ball.parent = node;
            const glint = MeshBuilder.CreateSphere("glint", { diameter: 0.042, segments: 10 }, scene);
            glint.material = white;
            glint.position.set(-0.036, 0.05, -EYE.r * 0.9);
            glint.scaling.z = 0.35;
            glint.parent = node;
            // まぶた：眼球より少し大きい球面を、アーモンド形にくり抜く。
            const lidColors = [];
            const [dark, fur] = rim.map(hex => Color3.FromHexString(hex));
            const pathArray = Array.from({ length: 12 }, (_, i) => Array.from({ length: 73 }, (_, j) => {
                const a = 2 * Math.PI * j / 72, t = i / 11;
                const wide = Scalar.Lerp(lidAt(s > 0 ? a : Math.PI - a), 1.6, t);
                const c = Color3.Lerp(dark, fur, smooth(0.2, 0.5, t));
                lidColors.push(c.r, c.g, c.b, 1);
                return new Vector3(Math.cos(a) * Math.sin(wide), Math.sin(a) * Math.sin(wide), -Math.cos(wide)).scale(EYE.r * (1.02 + 0.07 * smooth(0, 0.2, t)));
            }));
            const lid = MeshBuilder.CreateRibbon("lid", { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
            lid.setVerticesData("color", [...lidColors, ...lidColors]);
            lid.material = plain;
            lid.parent = node;
        }
    }
    chain("neck", [v(0.01, 1.82, -0.5), v(0, 1.45, -0.38)], [0.31, 0.36], 0.2);
    chain("body", [v(0, 1.45, -0.34), v(0, 1.0, 0.02), v(0, 0.55, 0.25)], [0.37, 0.46, 0.5], 0.2);
    blob("chest", WORLD, [0, 1.35, -0.55], [0.32, 0.38, 0.2], 0.18, v(0, -1, -0.1));
    for (const s of [-1, 1]) {
        // 前足：箱のふちをまたいで、手先を外へ垂らす。
        chain("foreleg", [v(0.32 * s, 1.35, -0.42), v(0.37 * s, 1.31, -0.8), v(0.37 * s, 1.2, -1.02)], [0.18, 0.12, 0.115], 0.09);
        blob("paw", WORLD, [0.37 * s, 1.1, -1.07], [0.125, 0.15, 0.1], 0.05, v(0, -1, -0.2));
        for (const k of [-1.5, -0.5, 0.5, 1.5]) blob("toe", WORLD, [0.37 * s + 0.055 * k, 0.985 + 0.012 * k * k, -1.09], [0.036, 0.055, 0.055], 0.02, v(0, -1, 0));
    }
    const tail = BABYLON.Curve3.CreateCatmullRomSpline([v(0.5, 0.9, 0.55), v(0.82, 1.45, 0.62), v(0.88, 2.05, 0.6), v(0.72, 2.5, 0.52), v(0.98, 2.82, 0.42)], 5).getPoints();
    chain("tail", tail, tail.map((_, i) => 0.115 - 0.02 * i / tail.length), 0.05);
    buildHead();

    const cat = skin("cat", v(-1, 0.4, -1.35), v(1.25, 3.05, 0.95), 0.025);
    cat.material = material("skin", "#FFFFFF", 0);
    shadow.addShadowCaster(cat);
    cat.receiveShadows = true;

    // ハチワレ：額から八の字に分かれる黒と白。胸と足先は白い。
    const [BLACK, SHEEN, WHITE] = ["#26252B", "#3B3A44", "#FFFBF3"].map(hex => Color3.FromHexString(hex));
    const tuft = Color3.FromHexString("#D9D3D3");
    function coat({ tag, u }, h, p) {
        const jitter = 0.05 * wave(p.x * 14, p.y * 14, p.z * 14);
        let pale = 0;
        if (tag === "head") {
            // 鼻筋を頂点に、下へ行くほど白が広がる。
            const edge = 0.3 * smooth(0.24, -0.2, h.y) ** 1.25 - 0.005 + jitter * 0.4;
            pale = smooth(0.012, -0.012, Math.abs(h.x) - edge) * smooth(0.1, -0.02, h.z);
        } else if (tag === "paw" || tag === "toe") {
            pale = 1;
        } else if (tag === "foreleg") {
            pale = smooth(0.62, 0.7, u + jitter);
        } else if (tag === "chest" || tag === "neck" || tag === "body") {
            pale = smooth(0.02, -0.04, Math.abs(p.x) - 0.3 + jitter) * smooth(-0.3, -0.42, p.z);
        } else if (tag === "tail") {
            pale = smooth(0.9, 0.94, u);
        }
        return Color3.Lerp(Color3.Lerp(BLACK, SHEEN, 0.5 + 0.5 * wave(p.x * 5, p.y * 5, p.z * 5)), WHITE, pale);
    }
    const furLength = ({ tag }, h) => {
        if (tag === "head") return 0.04 + 0.09 * smooth(-0.3, 0.15, h.z);
        return { neck: 0.17, body: 0.16, chest: 0.18, tail: 0.13, foreleg: 0.08, paw: 0.05, toe: 0.04, ear: 0.07 }[tag];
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
    buildEars("#2A292E", "#E3A79F");
    buildEyes({ iris: ["#D9D65A", "#86A83E"], rim: ["#0E0D0F", "#2A292E"], pupil: 0.66 });
    buildNoseAndWhiskers("#E79B95");

    // ---- 段ボール箱 ----
    const card = material("card", "#C99B66", 0.02);
    const inner = material("inner", "#B3854F", 0.02);
    const flute = material("flute", "#8F6638", 0);
    const W = 2.5, H = 1.2, D = 1.86, T = 0.06;
    function panel(width, height, parent, position, rotation) {
        const node = new BABYLON.TransformNode("panel", scene);
        node.parent = parent;
        node.position = position;
        node.rotation = rotation;
        // 表・裏の紙と、あいだの波形の芯。
        for (const [z, mat] of [[-T / 2, card], [T / 2, inner]]) {
            const sheet = MeshBuilder.CreateBox("sheet", { width, height, depth: 0.012 }, scene);
            sheet.position.set(0, height / 2, z);
            sheet.material = mat;
            sheet.parent = node;
            sheet.receiveShadows = true;
            shadow.addShadowCaster(sheet);
        }
        const steps = Math.round(width * 90);
        const wavePath = Array.from({ length: steps + 1 }, (_, i) => new Vector3(-width / 2 + width * i / steps, 0, (T / 2 - 0.008) * Math.sin(i * 0.9)));
        const core = MeshBuilder.CreateRibbon("core", { pathArray: [wavePath, wavePath.map(p => p.add(v(0, height - 0.004, 0)))], sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
        core.material = flute;
        core.parent = node;
        return node;
    }
    const box = new BABYLON.TransformNode("box", scene);
    // 四方の壁と、外へ開いたふた。
    [[W, 0, -D / 2, 0, 2.2], [W, 0, D / 2, Math.PI, 1.9], [D, -W / 2, 0, Math.PI / 2, 2.35], [D, W / 2, 0, -Math.PI / 2, 2.05]].forEach(([width, x, z, turn, fold]) => {
        const side = panel(width - 0.02, H, box, v(x, 0.02, z), v(0, turn, 0));
        panel(width - 0.05, 0.62, side, v(0, H, -0.01), v(-fold, 0, 0));
    });
    const bottom = MeshBuilder.CreateBox("bottom", { width: W, height: 0.04, depth: D }, scene);
    bottom.position.y = 0.03;
    bottom.material = inner;
    // 透明テープと、足あとの印刷
    const print = material("print", "#7A4E27", 0);
    const mark = (x, y, w, h, roll = 0) => {
        const dot = MeshBuilder.CreateDisc("mark", { radius: 1, tessellation: 32 }, scene);
        dot.scaling.set(w, h, 1);
        dot.position.set(x, y, -D / 2 - 0.0385);
        dot.rotation.z = roll;
        dot.material = print;
        dot.receiveShadows = true;
        dot.parent = box;
    };
    mark(0.86, 0.33, 0.115, 0.095);
    [[-0.145, 0.12, 0.35], [-0.055, 0.19, 0.1], [0.055, 0.19, -0.1], [0.145, 0.12, -0.35]].forEach(([x, y, roll]) => mark(0.86 + x, 0.33 + y, 0.04, 0.056, roll));
    const label = MeshBuilder.CreatePlane("label", { width: 0.72, height: 0.44 }, scene);
    label.position.set(-0.76, 0.42, -D / 2 - 0.039);
    label.material = material("label", "#F7F4EC", 0.05);
    label.receiveShadows = true;
    for (let i = 0; i < 24; i++) {
        const bar = MeshBuilder.CreatePlane("bar", { width: random(0.006, 0.018), height: 0.15 }, scene);
        bar.position.set(-1.04 + i * 0.0245, 0.33, -D / 2 - 0.041);
        bar.material = lipMat;
    }
    [0.54, 0.48].forEach((y, i) => {
        const text = MeshBuilder.CreatePlane("text", { width: 0.5 - i * 0.16, height: 0.022 }, scene);
        text.position.set(-0.8 - i * 0.08, y, -D / 2 - 0.041);
        text.material = lipMat;
    });

    // ---- 部屋 ----
    const floor = MeshBuilder.CreateGround("floor", { width: 40, height: 40 }, scene);
    floor.material = material("floor", "#D9C3A5", 0.04);
    floor.receiveShadows = true;
    const wall = MeshBuilder.CreateBox("wall", { width: 40, height: 14, depth: 0.2 }, scene);
    wall.position.set(0, 7, 5.2);
    wall.material = material("wall", "#A9C7D1", 0);
    wall.receiveShadows = true;
    const skirting = MeshBuilder.CreateBox("skirting", { width: 40, height: 0.42, depth: 0.14 }, scene);
    skirting.position.set(0, 0.21, 5.05);
    skirting.material = material("skirting", "#F4F1EA", 0.05);
    // 毛糸玉：1本の糸を、少しずつ向きを変えながら球に巻く。
    const yarn = Array.from({ length: 1500 }, (_, i) => {
        const a = i * 0.21, tilt = i * 0.0137, r = 0.33;
        const p = v(Math.cos(a), Math.sin(a), 0);
        const q = v(p.x, p.y * Math.cos(tilt * 3), p.y * Math.sin(tilt * 3));
        return v(q.x * Math.cos(tilt) - q.z * Math.sin(tilt), q.y, q.x * Math.sin(tilt) + q.z * Math.cos(tilt)).scale(r + 0.02 * Math.sin(i * 0.05)).add(v(-1.5, 0.36, -1.75));
    });
    const end = yarn[yarn.length - 1];
    const loose = BABYLON.Curve3.CreateCatmullRomSpline([end, v(-1.05, 0.03, -1.8), v(-0.6, 0.03, -1.5), v(-0.1, 0.03, -1.75), v(0.5, 0.03, -1.5), v(1.0, 0.03, -1.8)], 14).getPoints();
    const ball = MeshBuilder.CreateTube("yarn", { path: [...yarn, ...loose], radius: 0.026, tessellation: 6 }, scene);
    ball.material = material("yarn", "#D9604F", 0.03);
    ball.receiveShadows = true;
    shadow.addShadowCaster(ball);

    return scene;
};

export default createScene;
