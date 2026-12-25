// 🐈 Claude Opus 5.6 + Babylon.js  No.04「月夜の塀を歩く黒猫」
// 体と毛に骨を割り当て、足先の軌道から脚の曲がりを逆算して歩かせる。足が着いている間は塀とずれない。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#1B2550FF");
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#2C3A74");
    scene.fogStart = 14;
    scene.fogEnd = 70;

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.92, 1.6, 9.8, new Vector3(0, 1.2, 0.1), scene);
    camera.fov = 0.46;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 14;
    camera.upperBetaLimit = 1.75;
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
    sky.diffuse = Color3.FromHexString("#AEBBF0");
    sky.groundColor = Color3.FromHexString("#4A5590");
    sky.intensity = 0.8;
    // 月明かりは猫の斜め後ろから。毛先のふちが光る。
    const sun = new BABYLON.DirectionalLight("moonlight", new Vector3(0.55, -0.75, -0.75), scene);
    sun.position.set(-6, 8, 7);
    sun.diffuse = Color3.FromHexString("#E6ECFF");
    sun.intensity = 0.95;
    sun.shadowMinZ = 1;
    sun.shadowMaxZ = 28;
    const lamp = new BABYLON.DirectionalLight("lamp", new Vector3(-0.9, -0.35, 0.7), scene);
    lamp.diffuse = Color3.FromHexString("#FFC98A");
    lamp.intensity = 0.38;
    const shadow = new BABYLON.ShadowGenerator(2048, sun);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.006;
    shadow.normalBias = 0.03;
    shadow.darkness = 0.2;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const plain = material("plain", "#FFFFFF", 0);
    const eyeMat = material("eyeball", "#FFFFFF", 0.9, 160);
    eyeMat.emissiveColor = Color3.FromHexString("#5A5A5A");
    const white = material("glint", "#FFFFFF", 0);
    white.emissiveColor = Color3.White();
    const lipMat = material("lip", "#08080B", 0.1);
    const whisker = material("whisker", "#FFFFFF", 0.1);
    whisker.emissiveColor = Color3.FromHexString("#6F7690");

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
    const head = frameAt(new Vector3(0, 1.78, -1.24), 0, 0.02, 0);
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
    const v = (x, y, z) => new Vector3(x, y, z);
    // 関節の位置（足は細い塀に合わせて内側へ寄せる）
    const FORE = [v(0.2, 1.22, -0.66), v(0.2, 0.8, -0.52), v(0.15, 0.32, -0.66), v(0.14, 0.09, -0.69)];
    const HIND = [v(0.2, 1.14, 0.7), v(0.23, 0.72, 0.47), v(0.17, 0.42, 0.93), v(0.14, 0.09, 0.8)];
    const TAIL = BABYLON.Curve3.CreateCatmullRomSpline([v(0, 1.32, 1.02), v(0, 1.4, 1.42), v(0, 1.78, 1.78), v(0, 2.28, 1.82), v(0, 2.66, 1.6)], 3).getPoints();

    // 形を足すときに、その形を動かす骨の名前も控える。
    const boneOf = [];
    const bind = (name, build) => {
        const from = shapes.length;
        build();
        for (let i = from; i < shapes.length; i++) boneOf[i] = typeof name === "function" ? name(i - from) : name;
    };
    bind(i => i ? "root" : "head", () => chain("neck", [v(0, 1.66, -1.08), v(0, 1.48, -0.9), v(0, 1.28, -0.66)], [0.26, 0.28, 0.33], 0.2));
    bind("root", () => {
        chain("body", [v(0, 1.24, -0.62), v(0, 1.2, -0.1), v(0, 1.23, 0.45), v(0, 1.2, 0.8)], [0.34, 0.355, 0.33, 0.3], 0.18);
        blob("body", WORLD, [0, 1.17, -0.78], [0.25, 0.32, 0.24], 0.16, v(0, -0.6, 0.8));
    });
    for (const [side, s] of [["L", -1], ["R", 1]]) {
        const mirror = p => v(p.x * s, p.y, p.z);
        for (const [kind, joints, radii] of [["fore", FORE, [0.19, 0.125, 0.085, 0.088]], ["hind", HIND, [0.27, 0.165, 0.08, 0.088]]]) {
            for (let i = 0; i < 3; i++) bind(kind + side + i, () => chain(kind, [mirror(joints[i]), mirror(joints[i + 1])], [radii[i], radii[i + 1]], i ? 0.06 : 0.14));
            bind(kind + side + 3, () => {
                const foot = mirror(joints[3]);
                blob("paw", WORLD, [foot.x, 0.08, foot.z - 0.08], [0.1, 0.078, 0.14], 0.05, v(0, -0.1, -1));
                for (const k of [-1.5, -0.5, 0.5, 1.5]) blob("paw", WORLD, [foot.x + 0.045 * k, 0.062, foot.z - 0.185 + 0.01 * k * k], [0.03, 0.048, 0.045], 0.02, v(0, 0, -1));
            });
        }
    }
    const TAIL_BONES = 6;
    bind(i => "tail" + Math.min(TAIL_BONES - 1, Math.floor(i / 2)), () => chain("tail", TAIL, TAIL.map((_, i) => 0.105 - 0.02 * i / TAIL.length), 0.06));
    bind("head", buildHead);

    const cat = skin("cat", v(-0.75, -0.04, -2), v(0.75, 2.85, 2.05), 0.026);
    cat.material = material("skin", "#FFFFFF", 0.05);

    // 黒猫：青みのある黒に、うっすらと濃淡をつける。
    const [BLACK, SHEEN] = ["#1C1C26", "#34354A"].map(hex => Color3.FromHexString(hex));
    const tuft = Color3.FromHexString("#5C5D74");
    const coat = (info, h, p) => Color3.Lerp(BLACK, SHEEN, 0.5 + 0.5 * wave(p.x * 5, p.y * 5, p.z * 5));
    const furLength = ({ tag }, h) => {
        if (tag === "head") return 0.035 + 0.07 * smooth(-0.3, 0.15, h.z);
        return { neck: 0.12, body: 0.12, fore: 0.075, hind: 0.09, tail: 0.11, paw: 0.035, ear: 0.055 }[tag];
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
    growFur(cat, 42000, coat, furLength);

    // ---- 骨格 ----
    // 関節ごとに TransformNode を置き、同じ構造の Bone をつなぐ。
    const skeleton = new BABYLON.Skeleton("skeleton", "skeleton", scene);
    const joints = {};
    function joint(name, parent, at) {
        const node = new BABYLON.TransformNode(name, scene);
        const up = joints[parent];
        node.parent = up ? up.node : null;
        node.position = up ? at.subtract(up.at) : at.clone();
        const bone = new BABYLON.Bone(name, skeleton, up ? up.bone : null, BABYLON.Matrix.Translation(node.position.x, node.position.y, node.position.z));
        bone.linkTransformNode(node);
        joints[name] = { node, bone, at, index: skeleton.bones.length - 1 };
    }
    joint("root", null, v(0, 1.2, 0));
    joint("head", "root", v(0, 1.5, -0.95));
    for (const [side, s] of [["L", -1], ["R", 1]]) for (const [kind, points] of [["fore", FORE], ["hind", HIND]]) {
        points.forEach((p, i) => joint(kind + side + i, i ? kind + side + (i - 1) : "root", v(p.x * s, p.y, p.z)));
    }
    for (let i = 0; i < TAIL_BONES; i++) joint("tail" + i, i ? "tail" + (i - 1) : "root", TAIL[i * 2]);

    // 近い形ほど強く引っぱられるように、頂点ごとに最大4本の骨の重みを決める。
    function weigh(x, y, z) {
        const pull = {};
        shapes.forEach((shape, i) => {
            const w = Math.exp(-(shape.at(x, y, z) + 0.05) * 22);
            pull[boneOf[i]] = Math.max(pull[boneOf[i]] || 0, w);
        });
        const top = Object.entries(pull).sort((a, b) => b[1] - a[1]).slice(0, 4);
        const sum = top.reduce((total, [, w]) => total + w, 0);
        return { indices: top.map(([name]) => joints[name].index), weights: top.map(([, w]) => w / sum) };
    }
    function attach(mesh, influences) {
        mesh.setVerticesData("matricesIndices", influences.flatMap(v => v.indices));
        mesh.setVerticesData("matricesWeights", influences.flatMap(v => v.weights));
        mesh.numBoneInfluencers = 4;
        mesh.skeleton = skeleton;
        mesh.alwaysSelectAsActiveMesh = true;
        mesh.receiveShadows = true;
    }
    const spots = cat.getVerticesData("position");
    attach(cat, Array.from({ length: spots.length / 3 }, (_, i) => weigh(...spots.slice(i * 3, i * 3 + 3))));
    shadow.addShadowCaster(cat);

    // 毛は1つの mesh にまとめ、生え際の重みをそのまま毛先まで使う。
    const pelt = new BABYLON.Mesh("pelt", scene);
    {
        const count = matrices.length / 16, size = strand.positions.length / 3;
        const positions = new Float32Array(count * size * 3), normals = new Float32Array(count * size * 3), shades = new Float32Array(count * size * 4);
        const indices = new Uint32Array(count * strand.indices.length), influences = [];
        for (let n = 0; n < count; n++) {
            const m = BABYLON.Matrix.FromArray(matrices, n * 16);
            const root = weigh(m.m[12], m.m[13], m.m[14]);
            for (let k = 0; k < size; k++) {
                const o = n * size + k;
                Vector3.TransformCoordinates(Vector3.FromArray(strand.positions, k * 3), m).toArray(positions, o * 3);
                const side = Vector3.FromArray(m.m, 0).normalize(), up = Vector3.FromArray(m.m, 4).normalize();
                side.scale(strand.normals[k * 3]).add(up.scale(strand.normals[k * 3 + 1])).normalize().toArray(normals, o * 3);
                for (let c = 0; c < 3; c++) shades[o * 4 + c] = tints[n * 4 + c] * strand.colors[k * 4 + c];
                shades[o * 4 + 3] = 1;
                influences.push(root);
            }
            strand.indices.forEach((index, k) => { indices[n * strand.indices.length + k] = n * size + index; });
        }
        const data = new BABYLON.VertexData();
        Object.assign(data, { positions, normals, colors: shades, indices });
        data.applyToMesh(pelt);
        attach(pelt, influences);
        pelt.material = hair.material;
        pelt.hasVertexAlpha = false;
        hair.setEnabled(false);
    }

    // 顔の部品は頭の関節に付ける。
    const before = new Set([...scene.meshes, ...scene.transformNodes]);
    buildEars("#1E1E28", "#7A5A68");
    buildEyes({ iris: ["#FFD84A", "#D98E1F"], rim: ["#050507", "#1C1C26"], pupil: 0.5 });
    buildNoseAndWhiskers("#2B2530");
    [...scene.meshes, ...scene.transformNodes].filter(n => !before.has(n) && !n.parent).forEach(n => n.setParent(joints.head.node));

    // ---- 歩き方 ----
    const PERIOD = 1.25, STRIDE = 0.78, STANCE = 0.64;
    const SPEED = STRIDE / (STANCE * PERIOD);
    const angle = (from, to) => Math.atan2(to.z - from.z, to.y - from.y);
    function step(kind, side, points, phase, bend, lift) {
        const [hip, knee, ankle, foot] = points;
        const t = phase % 1;
        let reach, height = 0, tilt, toe = 0;
        if (t < STANCE) {
            // 着地中：足先は塀と同じ速さで後ろへ運ばれる。
            const k = t / STANCE;
            reach = STRIDE * (k - 0.5);
            tilt = Scalar.Lerp(-0.22, 0.42, k ** 1.6);
        } else {
            const k = (t - STANCE) / (1 - STANCE), ease = k * k * (3 - 2 * k);
            reach = STRIDE * (0.5 - ease);
            height = lift * Math.sin(Math.PI * k ** 0.85);
            tilt = Scalar.Lerp(0.42, -0.22, ease) + 0.75 * Math.sin(Math.PI * k);
            toe = 0.7 * Math.sin(Math.PI * k);
        }
        const sole = v(0, foot.y + height, foot.z + reach);
        const shank = v(0, ankle.y - foot.y, ankle.z - foot.z);
        const joint2 = v(0, sole.y + shank.y * Math.cos(tilt) - shank.z * Math.sin(tilt), sole.z + shank.y * Math.sin(tilt) + shank.z * Math.cos(tilt));
        // 2本の骨の長さから、ひじ・ひざの位置を余弦定理で求める。
        const top = v(0, hip.y + root.position.y - 1.2, hip.z);
        const a = Math.hypot(knee.y - hip.y, knee.z - hip.z), b = Math.hypot(ankle.y - knee.y, ankle.z - knee.z);
        const d = Math.min(a + b - 0.002, Math.hypot(joint2.y - top.y, joint2.z - top.z));
        const open = Math.acos(Scalar.Clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
        const aim = angle(top, joint2) + bend * open;
        const joint1 = v(0, top.y + a * Math.cos(aim), top.z + a * Math.sin(aim));
        const end = v(0, joint1.y, joint1.z);
        const r0 = aim - angle(hip, knee), r1 = angle(end, joint2) - angle(knee, ankle), r2 = tilt;
        const name = kind + side;
        joints[name + 0].node.rotation.x = r0;
        joints[name + 1].node.rotation.x = r1 - r0;
        joints[name + 2].node.rotation.x = r2 - r1;
        joints[name + 3].node.rotation.x = toe - r2;
    }
    const root = joints.root.node;
    let time = 0.33 * PERIOD;

    // ---- 月夜の町 ----
    const star = MeshBuilder.CreateIcoSphere("star", { radius: 1, subdivisions: 1 }, scene);
    star.material = material("star", "#000000", 0);
    star.material.emissiveColor = Color3.FromHexString("#F4F1DF");
    star.applyFog = false;
    star.thinInstanceAdd(Array.from({ length: 420 }, () => {
        const a = random(0, 6.28), h = random(0.02, 1), k = Math.sqrt(1 - h * h);
        return BABYLON.Matrix.Compose(Vector3.One().scale(random(0.07, 0.22)), BABYLON.Quaternion.Identity(), v(Math.cos(a) * k, h, Math.sin(a) * k).scale(110));
    }));
    const moon = MeshBuilder.CreateSphere("moon", { diameter: 24, segments: 64 }, scene);
    moon.position.set(-66, 12.5, 50);
    moon.material = material("moon", "#000000", 0);
    moon.material.emissiveColor = Color3.FromHexString("#FFF3C9");
    moon.applyFog = false;
    const craters = [];
    const surface = moon.getVerticesData("position");
    for (let i = 0; i < surface.length; i += 3) {
        const c = 1 - 0.14 * smooth(0.1, 0.5, wave(surface[i] * 0.22 + 1, surface[i + 1] * 0.22, surface[i + 2] * 0.22 + 2));
        craters.push(c, c, c, 1);
    }
    moon.setVerticesData("color", craters);

    // ブロック塀：同じ並びを繰り返し、1枚ぶん進むごとに戻す。
    const PITCH = 1.3, LONG = 26;
    const fence = new BABYLON.TransformNode("fence", scene);
    const brick = MeshBuilder.CreateBox("brick", { size: 1 }, scene);
    brick.material = material("brick", "#FFFFFF", 0.02);
    const bricks = [], greys = [];
    const shadeAt = Array.from({ length: 8 }, () => random(0.86, 1.05));
    const lay = (size, at, tone) => {
        bricks.push(BABYLON.Matrix.Compose(size, BABYLON.Quaternion.Identity(), at));
        greys.push(0.6 * tone, 0.62 * tone, 0.68 * tone, 1);
    };
    for (let i = -LONG; i <= LONG; i++) {
        lay(v(0.8, 0.16, PITCH - 0.02), v(0, -0.08, i * PITCH), 1.05);
        for (let row = 0; row < 5; row++) lay(v(0.6, 0.6, PITCH - 0.025), v(0, -0.47 - row * 0.625, (i + (row % 2) / 2) * PITCH), shadeAt[row]);
    }
    brick.thinInstanceAdd(bricks);
    brick.thinInstanceSetBuffer("color", new Float32Array(greys), 4, true);
    brick.receiveShadows = true;
    brick.parent = fence;

    // 家並み：屋根の形と窓明かりを変えた家を並べ、長さ TOWN で繰り返す。
    const TOWN = 72;
    const town = new BABYLON.TransformNode("town", scene);
    const roofMat = material("roof", "#28305C", 0.02), houseMat = material("house", "#3D4A80", 0);
    const windowMat = material("window", "#000000", 0);
    windowMat.emissiveColor = Color3.FromHexString("#FFCF7A");
    const houses = [];
    for (let z = 0; z < TOWN;) {
        const wide = random(4.5, 7), tall = random(2.3, 3.7), x = -random(16, 21), pitch = random(0.9, 1.4);
        const middle = z + wide / 2;
        const windows = [];
        for (let floorY = -2.4; floorY < tall - 3.6; floorY += 2.1) for (let k = 0.2; k < 0.9; k += 0.3) if (random() < 0.55) windows.push([floorY + 0.15, z + wide * k]);
        houses.push({ wide, tall, x, pitch, middle, windows });
        z += wide + random(0.4, 1.8);
    }
    for (const offset of [-TOWN, 0, TOWN]) for (const { wide, tall, x, pitch, middle, windows } of houses) {
        const z = middle + offset - TOWN / 2;
        const body = MeshBuilder.CreateBox("house", { width: 5, height: tall, depth: wide }, scene);
        body.position.set(x, tall / 2 - 3.4, z);
        body.material = houseMat;
        body.parent = town;
        const roof = MeshBuilder.CreateCylinder("roof", { height: wide + 0.7, diameter: 2, tessellation: 3 }, scene);
        roof.rotation.set(Math.PI / 2, 0, 0);
        roof.scaling.set(3.4, 1, pitch);
        roof.position.set(x, tall - 3.4 + pitch * 0.5, z);
        roof.rotation.y = 0;
        roof.material = roofMat;
        roof.parent = town;
        windows.forEach(([y, wz]) => {
            const light = MeshBuilder.CreateBox("window", { width: 0.1, height: 0.95, depth: 0.8 }, scene);
            light.position.set(x + 2.52, y, wz + offset - TOWN / 2);
            light.material = windowMat;
            light.parent = town;
        });
    }
    const street = MeshBuilder.CreateGround("street", { width: 200, height: 200 }, scene);
    street.position.y = -3.4;
    street.material = material("street", "#333E70", 0);

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
        time += dt;
        const cycle = time / PERIOD, w = 2 * Math.PI * cycle;
        root.position.y = 1.185 + 0.016 * Math.sin(2 * w + 0.6);
        // 左後ろ → 左前 → 右後ろ → 右前 の順に運ぶ。
        [["hind", "L", 0], ["fore", "L", 0.25], ["hind", "R", 0.5], ["fore", "R", 0.75]].forEach(([kind, side, delay]) => {
            const hind = kind === "hind";
            step(kind, side, hind ? HIND : FORE, cycle + 1 - delay, hind ? 1 : -1, hind ? 0.13 : 0.16);
        });
        joints.head.node.rotation.set(0.03 * Math.sin(2 * w), 0.05 * Math.sin(w * 0.5), 0);
        for (let i = 0; i < TAIL_BONES; i++) joints["tail" + i].node.rotation.set(0.05 * Math.sin(w * 0.5 - i * 0.6), 0, 0.1 * Math.sin(w * 0.5 - i * 0.7));
        fence.position.z = (time * SPEED) % PITCH;
        town.position.z = (time * SPEED) % TOWN;
    });

    return scene;
};

export default createScene;
