// ⛄ Claude Opus 5.6 + Babylon.js  No.03「スノードーム」
// ガラス球の中に小さな雪だるまともみの木。雪は球の中をゆっくり舞い、木の台座に収まる。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#A93F45FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 + 0.18, 1.36, 13.6, new Vector3(0, -0.2, 0), scene);
    camera.fov = 0.52;
    camera.lowerRadiusLimit = 7;
    camera.upperRadiusLimit = 20;
    camera.upperBetaLimit = 1.55;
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
    sky.diffuse = Color3.FromHexString("#FFF3E2");
    sky.groundColor = Color3.FromHexString("#A98BA6");
    sky.intensity = 0.66;
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.6, -1, 0.75), scene);
    key.position.set(-6, 10, -8);
    key.diffuse = Color3.FromHexString("#FFE8C8");
    key.intensity = 0.55;
    key.autoCalcShadowZBounds = true;
    const shadow = new BABYLON.ShadowGenerator(2048, key);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.003;
    shadow.normalBias = 0.02;
    shadow.darkness = 0.2;

    function material(name, hex, gloss = 0.04, power = 24) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(gloss);
        mat.specularPower = power;
        return mat;
    }
    const snow = material("snow", "#FFFFFF", 0.04, 12);
    const coal = material("coal", "#26242B", 0.3, 20);
    const carrot = material("carrot", "#F47B20", 0.1);
    const bark = material("bark", "#6B4630", 0.02);
    const wool = material("wool", "#FFFFFF", 0.02);
    const needles = material("needles", "#FFFFFF", 0.03);
    const wood = material("wood", "#FFFFFF", 0.35, 40);
    const brass = material("brass", "#D9A441", 0.9, 50);
    const LEAF = "#2F7D55", FROST = "#EFF7F5";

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
    const RADIUS = 2.7;

    // 球の中の雪原：ふちはガラスにぴったり合わせる。
    const FLOOR = -1.35;
    const groundHeight = (x, z) => FLOOR + 0.12 * wave(x * 1.1, 3, z * 1.1) + 0.12 * Math.exp(-(x * x + z * z) / 1.2);
    const field = MeshBuilder.CreateRibbon("field", {
        updatable: true,
        pathArray: Array.from({ length: 41 }, (_, i) => Array.from({ length: 97 }, (_, j) => {
            const r = i / 40 * 2.31, a = -2 * Math.PI * j / 96;
            const x = r * Math.sin(a), z = r * Math.cos(a);
            return new Vector3(x, BABYLON.Scalar.Lerp(groundHeight(x, z), FLOOR, (i / 40) ** 6), z);
        }))
    }, scene);
    finishSnow(field, 0.04);

    // 雪だるま
    const body = snowball("body", new Vector3(0.1, -0.62, -0.25), 0.78);
    const head = snowball("head", new Vector3(0.12, 0.43, -0.28), 0.54);
    for (const s of [-1, 1]) stone(head, 0.36 * s, 0.22, 0.065);
    for (let i = -2; i <= 2; i++) stone(head, 0.18 * i, -0.4 + 0.035 * i * i, 0.034);
    [0.5, 0.1].forEach(pitch => stone(body, 0, pitch, 0.062));
    nose(head, 0, 0.02, 0.46, 0.075);
    for (const [s, lift] of [[-1, 0.62], [1, 0.42]]) {
        const { at } = body.spot(1.35 * s, 0.35, -0.12);
        const hand = at.add(new Vector3(0.72 * s, lift, -0.15));
        twig(at, hand, 0.045, 0.026, 0.03);
        [-0.08, 0.2].forEach(y => twig(hand, hand.add(new Vector3((0.2 - y * 0.4) * s, y, 0)), 0.022, 0.012, 0.01));
    }

    // 毛糸の帽子：うねのある回転体に、折り返しとボンボン。
    const hat = new BABYLON.TransformNode("hat", scene);
    const knit = (name, points, hex) => {
        const pathArray = points.map(([r, y]) => Array.from({ length: 145 }, (_, j) => {
            const a = 2 * Math.PI * j / 144;
            const k = r * (1 + 0.035 * Math.cos(a * 24));
            return new Vector3(k * Math.sin(a), y, k * Math.cos(a));
        }));
        place(MeshBuilder.CreateRibbon(name, { pathArray, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), material(name, hex, 0.02), Vector3.Zero()).parent = hat;
    };
    knit("cap", Array.from({ length: 15 }, (_, i) => [0.5 * Math.cos(i / 14 * 1.5), 0.5 * Math.sin(i / 14 * 1.5)]), "#2C6E9E");
    knit("cuff", Array.from({ length: 13 }, (_, i) => {
        const a = 2 * Math.PI * i / 12;
        return [0.52 + 0.05 * Math.cos(a), 0.02 + 0.12 * Math.sin(a)];
    }), "#F4EFE2");
    const pompom = MeshBuilder.CreateSphere("pompom", { diameter: 0.3, segments: 20, updatable: true }, scene);
    pompom.updateMeshPositions(p => {
        for (let i = 0; i < p.length; i++) p[i] *= random(0.88, 1.12);
    });
    place(pompom, material("pompom", "#F4EFE2", 0), new Vector3(0, 0.56, 0)).parent = hat;
    hat.position.set(0.14, 0.68, -0.25);
    hat.rotation.set(0.12, 0, -0.14);

    const stripes = t => Math.floor(t) % 2 ? "#F4EFE2" : "#D8443C";
    const neck = Array.from({ length: 73 }, (_, i) => {
        const a = 2 * Math.PI * i / 72;
        return { p: new Vector3(0.11 + 0.45 * Math.sin(a), 0.02 + 0.03 * Math.cos(a), -0.27 - 0.45 * Math.cos(a)), n: new Vector3(Math.sin(a), 0.12, -Math.cos(a)) };
    });
    band(neck.map(v => v.p), neck.map(v => v.n), 0.25, 0.16, t => stripes(t * 14));
    const tail = Array.from({ length: 26 }, (_, i) => body.spot(0.5 + 0.04 * Math.sin(i * 0.25), 1.1 - 0.95 * i / 25, 0.06));
    band(tail.map(v => v.at), tail.map(v => v.dir), 0.21, 0.08, t => stripes(t * 5 + 0.5));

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
    [[-1.25, 0.75, 1.9], [1.25, 0.95, 2.2], [0.15, 1.5, 1.7], [-1.75, -0.35, 0.95], [1.75, -0.2, 1.1]].forEach(t => fir(...t));

    // 台座：段のある木の回転体に木目をつけ、真ちゅうの帯と銘板をはめる。
    const profile = [[0, -1.5], [2.3, -1.5], [2.38, -1.56], [2.4, -1.68], [2.3, -1.78], [2.3, -1.84], [2.62, -2.3], [2.78, -2.5], [2.86, -2.56], [2.88, -2.76], [2.8, -2.84], [0, -2.84]];
    const smooth = profile.flatMap(([x, y], i) => {
        const [nx, ny] = profile[Math.min(i + 1, profile.length - 1)];
        return [0, 0.2, 0.4, 0.6, 0.8].map(t => new Vector3(x + (nx - x) * t, y + (ny - y) * t, 0));
    });
    const base = place(MeshBuilder.CreateLathe("base", { shape: smooth, tessellation: 128, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene), wood, Vector3.Zero());
    const grain = [];
    const positions = base.getVerticesData("position");
    for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = positions.slice(i, i + 3);
        const t = 0.5 + 0.5 * Math.sin(y * 26 + 2.4 * wave(x * 0.9, y * 2, z * 0.9));
        const c = Color3.Lerp(Color3.FromHexString("#6E3B22"), Color3.FromHexString("#8E5230"), t);
        grain.push(c.r, c.g, c.b, 1);
    }
    base.setVerticesData("color", grain);
    place(MeshBuilder.CreateTorus("brass", { diameter: 4.62, thickness: 0.13, tessellation: 96 }, scene), brass, new Vector3(0, -1.46, 0));
    // 銘板には、小さな雪の結晶を浮き彫りにする。
    const plate = new BABYLON.TransformNode("plate", scene);
    place(MeshBuilder.CreateCylinder("plate", { height: 0.06, diameter: 0.62, tessellation: 48 }, scene), brass, Vector3.Zero()).parent = plate;
    const relief = material("relief", "#8A5E1C", 0.4);
    for (let i = 0; i < 6; i++) {
        const spoke = new BABYLON.TransformNode("spoke", scene);
        spoke.parent = plate;
        spoke.rotation.y = Math.PI * i / 3;
        [[0, 0.115, 0.2, 0], [0.032, 0.17, 0.08, 0.8], [-0.032, 0.17, 0.08, -0.8]].forEach(([x, z, depth, turn]) => {
            const bar = place(MeshBuilder.CreateBox("bar", { width: 0.022, height: 0.03, depth }, scene), relief, new Vector3(x, 0.035, z));
            bar.rotation.y = turn;
            bar.parent = spoke;
        });
    }
    plate.position.set(0, -2.1, -2.5);
    plate.rotation.x = -Math.PI / 2 + 0.6;

    // テーブル
    const table = MeshBuilder.CreateGround("table", { width: 90, height: 90 }, scene);
    table.position.y = -2.85;
    table.material = material("table", "#B9484C", 0.05);
    table.receiveShadows = true;
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString("#A93F45");
    scene.fogStart = 14;
    scene.fogEnd = 34;

    // 舞う雪：円を描きながら沈み、底に着いたら上から降り直す。
    const flake = MeshBuilder.CreateIcoSphere("flake", { radius: 1, subdivisions: 1 }, scene);
    flake.material = material("flake", "#FFFFFF", 0);
    flake.material.emissiveColor = Color3.FromHexString("#BFC8D6");
    flake.alwaysSelectAsActiveMesh = true;
    const flakes = Array.from({ length: 300 }, () => ({
        r: Math.sqrt(random()), a: random(0, 6.28), h: random(), size: random(0.016, 0.036), speed: random(0.03, 0.07)
    }));
    const matrices = new Float32Array(flakes.length * 16);
    flake.thinInstanceSetBuffer("matrix", matrices, 16, false);
    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
        time += dt;
        flakes.forEach((f, i) => {
            f.h = f.h > dt * f.speed ? f.h - dt * f.speed : 1;
            f.a += dt * 0.25 * (1.2 - f.r);
            const y = FLOOR + 0.08 + f.h * (RADIUS * 0.94 - FLOOR);
            const reach = Math.sqrt(Math.max(0, (RADIUS * 0.95) ** 2 - y * y)) * f.r;
            const o = i * 16;
            matrices[o] = matrices[o + 5] = matrices[o + 10] = f.size;
            matrices[o + 12] = reach * Math.cos(f.a) + 0.05 * Math.sin(time + i);
            matrices[o + 13] = y;
            matrices[o + 14] = reach * Math.sin(f.a);
            matrices[o + 15] = 1;
        });
        flake.thinInstanceBufferUpdated("matrix");
    });

    // ガラス球：ふちほど白く見えるフレネル反射と、窓の映り込み。
    const glass = MeshBuilder.CreateSphere("glass", { diameter: RADIUS * 2, segments: 64 }, scene);
    const clear = material("glass", "#DFF1FF", 1, 200);
    clear.alpha = 0.07;
    clear.emissiveColor = Color3.FromHexString("#BFD9EE");
    clear.opacityFresnelParameters = new BABYLON.FresnelParameters();
    clear.opacityFresnelParameters.power = 2.6;
    clear.opacityFresnelParameters.leftColor = Color3.White().scale(0.52);
    clear.opacityFresnelParameters.rightColor = Color3.Black();
    glass.material = clear;
    const shine = material("shine", "#000000", 0);
    shine.emissiveColor = Color3.White();
    shine.alpha = 0.42;
    shine.backFaceCulling = false;
    const pane = (yaw0, yaw1, pitch0, pitch1) => {
        const pathArray = Array.from({ length: 13 }, (_, i) => Array.from({ length: 13 }, (_, j) => {
            const yaw = yaw0 + (yaw1 - yaw0) * i / 12, pitch = pitch0 + (pitch1 - pitch0) * j / 12;
            return new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).scale(RADIUS * 1.003);
        }));
        const mesh = MeshBuilder.CreateRibbon("shine", { pathArray }, scene);
        mesh.material = shine;
        mesh.alphaIndex = 10;
    };
    pane(-0.92, -0.72, 0.52, 0.78);
    pane(-0.68, -0.48, 0.55, 0.81);
    pane(-0.92, -0.72, 0.2, 0.47);
    pane(-0.68, -0.48, 0.23, 0.5);

    return scene;
};

export default createScene;
