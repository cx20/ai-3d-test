// 🐈 Claude Opus 5.6 + Babylon.js  No.01「お座りするキジトラ」
// 骨格に沿って太さの変わる管と楕円体をなめらかにつなぎ、その表面に毛を1本ずつ植える。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, Scalar } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#D8CDBEFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.42, 1.4, 8.8, new Vector3(-0.05, 1.32, 0), scene);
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
    sky.groundColor = Color3.FromHexString("#A58D7C");
    sky.intensity = 0.72;
    const sun = new BABYLON.DirectionalLight("sun", new Vector3(0.9, -1, 0.7), scene);
    sun.position.set(-7, 8, -6);
    sun.diffuse = Color3.FromHexString("#FFE9C9");
    sun.intensity = 0.68;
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
    const head = frameAt(new Vector3(0, 2.12, -0.36), 0.12, 0.05, 0);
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
    // 背骨：首から腰へ。胴は下へ行くほど太くなる。
    chain("neck", [v(0, 1.95, -0.22), v(0, 1.5, -0.12)], [0.31, 0.36], 0.2);
    chain("body", [v(0, 1.5, -0.06), v(0, 1.05, 0.14), v(0, 0.58, 0.42)], [0.36, 0.45, 0.52], 0.2);
    blob("chest", WORLD, [0, 1.2, -0.24], [0.33, 0.46, 0.27], 0.18, v(0, -1, -0.1));
    for (const s of [-1, 1]) {
        chain("foreleg", [v(0.24 * s, 1.2, -0.2), v(0.24 * s, 0.72, -0.24), v(0.19 * s, 0.24, -0.42), v(0.19 * s, 0.1, -0.5)], [0.2, 0.15, 0.105, 0.11], 0.09);
        blob("paw", WORLD, [0.19 * s, 0.085, -0.6], [0.125, 0.088, 0.15], 0.05, v(0, -0.1, -1));
        blob("thigh", WORLD, [0.43 * s, 0.46, 0.22], [0.23, 0.4, 0.42], 0.14, v(0, -0.7, -0.6));
        blob("paw", WORLD, [0.43 * s, 0.09, -0.24], [0.135, 0.092, 0.3], 0.06, v(0, -0.1, -1));
        for (const k of [-1.5, -0.5, 0.5, 1.5]) {
            blob("toe", WORLD, [0.19 * s + 0.055 * k, 0.07, -0.71 + 0.012 * k * k], [0.036, 0.055, 0.055], 0.02, v(0, 0, -1));
            blob("toe", WORLD, [0.43 * s + 0.058 * k, 0.07, -0.5 + 0.012 * k * k], [0.038, 0.055, 0.055], 0.02, v(0, 0, -1));
        }
    }
    // しっぽ：腰から回して前足にそえる。
    const tail = BABYLON.Curve3.CreateCatmullRomSpline([v(0.1, 0.3, 0.85), v(0.5, 0.13, 1.02), v(0.88, 0.12, 0.7), v(0.98, 0.12, 0.15), v(0.82, 0.12, -0.36), v(0.45, 0.12, -0.72)], 4).getPoints();
    chain("tail", tail, tail.map((_, i) => 0.125 - 0.03 * i / tail.length), 0.05);
    buildHead();

    const cat = skin("cat", v(-1.1, -0.04, -1), v(1.2, 2.75, 1.25), 0.026);
    cat.material = material("skin", "#FFFFFF", 0);
    shadow.addShadowCaster(cat);
    cat.receiveShadows = true;

    // キジトラ：灰茶の地に、こげ茶の縞。額の M、目尻の線、足としっぽの輪、口もとと胸の淡い毛。
    const [BASE, DARK, PALE, WARM] = ["#A98C69", "#352820", "#E9DAC0", "#BE9A6E"].map(hex => Color3.FromHexString(hex));
    const tuft = Color3.FromHexString("#EADBC6");
    const stripe = (value, width) => smooth(1 - width, 1.02 - width * 0.4, Math.sin(value));
    function coat({ tag, u }, h, p) {
        const jitter = 0.5 * wave(p.x * 9, p.y * 9, p.z * 9);
        let dark = 0, pale = 0;
        if (tag === "head" || tag === "ear") {
            const x = Math.abs(h.x);
            if (h.y > 0.13) dark = stripe(x * 52 + 1.5 + jitter, 0.55) * smooth(0.13, 0.2, h.y) * smooth(0.36, 0.26, x);
            if (x > 0.27) dark = Math.max(dark, stripe((h.y - 0.25 * (h.z + 0.3)) * 42 + 2.2 + jitter, 0.5) * smooth(0.27, 0.33, x) * smooth(0.12, 0.02, h.y));
            if (tag === "ear") dark = 0.35 + 0.5 * smooth(0.6, 1, u);
            pale = smooth(-0.1, -0.16, h.y) * smooth(-0.12, -0.24, h.z);
            pale = Math.max(pale, 0.8 * smooth(0.055, 0.02, Math.abs(Math.hypot((x - EYE.x) / 1.15, h.y - EYE.y) - 0.125)) * smooth(-0.1, -0.2, h.z));
        } else if (tag === "tail") {
            dark = Math.max(stripe(u * 52 + jitter, 0.7), smooth(0.86, 0.92, u));
        } else if (tag === "foreleg") {
            dark = stripe(p.y * 24 + jitter, 0.6) * smooth(0.12, 0.3, p.y);
            pale = smooth(0, 0.12, (0.2 - Math.abs(p.x)) * 2) * 0.6;
        } else if (tag === "paw" || tag === "toe") {
            pale = 0.35;
        } else {
            const ridge = smooth(0.13, 0.05, Math.abs(p.x)) * smooth(0.1, 0.4, p.z);
            dark = Math.max(ridge, stripe((p.y + 0.35 * p.z) * 27 + 2.2 * wave(p.x * 2, p.y * 1.5, p.z * 2) + jitter, 0.55) * smooth(-0.75, -0.2, wave(p.x * 6, p.y * 3 + 2, p.z * 6)));
        }
        // のどから胸は淡い色へなだらかに変える。
        if (tag === "chest" || tag === "neck" || tag === "body") {
            pale = smooth(0.3, 0.06, Math.abs(p.x) + 0.05 * jitter) * smooth(0.02, -0.3, p.z) * smooth(1.95, 1.45, p.y) * 0.95;
            dark *= 1 - 0.6 * pale;
        }
        const ground = Color3.Lerp(BASE, WARM, 0.5 + 0.5 * wave(p.x * 5, p.y * 5, p.z * 5));
        return Color3.Lerp(Color3.Lerp(ground, DARK, dark * 0.92), PALE, pale);
    }
    const furLength = ({ tag }, h) => {
        if (tag === "head") return 0.04 + 0.09 * smooth(-0.3, 0.15, h.z);
        return { neck: 0.17, body: 0.16, chest: 0.19, thigh: 0.15, tail: 0.12, foreleg: 0.08, paw: 0.05, toe: 0.04, ear: 0.07 }[tag];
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
    buildEars("#7A6048", "#D9A394");
    buildEyes({ iris: ["#C9C24A", "#7E9A3A"], rim: ["#1E1511", "#8D7458"], pupil: 0.38 });
    buildNoseAndWhiskers("#B9705F");

    // ---- 部屋 ----
    // 床板：長さと色の違う板を、thin instance で並べる。
    const plank = MeshBuilder.CreateBox("plank", { size: 1 }, scene);
    plank.material = material("plank", "#FFFFFF", 0.12, 40);
    plank.receiveShadows = true;
    const boards = [], woods = [];
    for (let row = 0; row < 26; row++) {
        for (let x = -11 - random(0, 3); x < 11;) {
            const long = random(2.4, 4.6);
            boards.push(BABYLON.Matrix.Compose(new Vector3(long - 0.012, 0.1, 0.608), BABYLON.Quaternion.Identity(), v(x + long / 2, -0.05, -12 + row * 0.62)));
            const c = Color3.Lerp(Color3.FromHexString("#A87850"), Color3.FromHexString("#C79A6C"), random());
            woods.push(c.r, c.g, c.b, 1);
            x += long;
        }
    }
    plank.thinInstanceAdd(boards);
    plank.thinInstanceSetBuffer("color", new Float32Array(woods), 4, true);
    const under = MeshBuilder.CreateGround("under", { width: 24, height: 18 }, scene);
    under.position.set(0, -0.02, -4);
    under.material = material("under", "#5E4330", 0);
    const wall = MeshBuilder.CreateBox("wall", { width: 24, height: 9, depth: 0.2 }, scene);
    wall.position.set(0, 4.5, 4.1);
    wall.material = material("wall", "#D5DDD6", 0);
    wall.receiveShadows = true;
    const skirting = MeshBuilder.CreateBox("skirting", { width: 24, height: 0.34, depth: 0.12 }, scene);
    skirting.position.set(0, 0.17, 3.95);
    skirting.material = material("skirting", "#F3EEE4", 0.1);
    skirting.receiveShadows = true;

    // 猫草の鉢
    const pot = MeshBuilder.CreateLathe("pot", {
        shape: [[0, 0.02], [0.36, 0.02], [0.48, 0.62], [0.53, 0.62], [0.54, 0.74], [0.48, 0.74], [0.46, 0.66], [0, 0.66]].map(([x, y]) => v(x, y, 0)),
        tessellation: 48, sideOrientation: BABYLON.Mesh.DOUBLESIDE
    }, scene);
    pot.convertToFlatShadedMesh();
    pot.material = material("pot", "#C96F4A", 0.05);
    pot.position.set(-2.0, 0, 1.5);
    pot.receiveShadows = true;
    shadow.addShadowCaster(pot);
    const green = material("grass", "#7FB24C", 0.05);
    green.backFaceCulling = false;
    const grass = [];
    for (let i = 0; i < 120; i++) {
        const a = random(0, 6.28), r = 0.42 * Math.sqrt(random()), lean = random(0.1, 0.5), tall = random(0.7, 1.25);
        const root = v(r * Math.cos(a), 0.64, r * Math.sin(a));
        const pathArray = [[], []];
        for (let k = 0; k <= 6; k++) {
            const t = k / 6, w = 0.028 * (1 - t) ** 0.6 + 0.001, out = r + lean * t * t * tall;
            const c = v(out * Math.cos(a), root.y + tall * (t - 0.18 * t * t), out * Math.sin(a));
            pathArray[0].push(c.add(v(-w * Math.sin(a), 0, w * Math.cos(a))));
            pathArray[1].push(c.add(v(w * Math.sin(a), 0, -w * Math.cos(a))));
        }
        grass.push(MeshBuilder.CreateRibbon("blade", { pathArray }, scene));
    }
    const clump = BABYLON.Mesh.MergeMeshes(grass, true);
    clump.material = green;
    clump.parent = pot;
    shadow.addShadowCaster(clump);
    return scene;
};

export default createScene;
