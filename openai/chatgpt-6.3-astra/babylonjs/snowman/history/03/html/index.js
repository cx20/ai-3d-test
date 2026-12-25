// Snowman No.3 — 雪だるまと雪うさぎ
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 1.39, 1.355, 10, new V(0, 1.34, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.07;
    camera.pinchDeltaPercentage = 0.006;
    camera.fov = 0.405;
    camera.minZ = 0.05;
    camera.lowerBetaLimit = 0.14;
    camera.upperBetaLimit = 2.32;
    let distance = camera.radius;
    function fit() {
        const zoom = camera.radius / distance;
        distance =
            (4.57 / (2 * Math.tan(camera.fov / 2))) *
            Math.max(1, (0.93 * engine.getRenderHeight()) / engine.getRenderWidth());
        camera.lowerRadiusLimit = distance * 0.28;
        camera.upperRadiusLimit = distance * 2;
        camera.radius = distance * zoom;
    }
    fit();
    const resize = engine.onResizeObservable.add(fit);
    scene.onDisposeObservable.add(() => engine.onResizeObservable.remove(resize));
    const sky = new B.Layer("Sky", null, scene, true);
    const texture = (sky.texture = new B.DynamicTexture("Dusk", { width: 1024, height: 1024 }, scene, false));
    const ctx = texture.getContext(),
        wash = ctx.createLinearGradient(0, 0, 0, 1024);
    wash.addColorStop(0, "#ef95a0");
    wash.addColorStop(1, "#ffe4b8");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 588;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 148; i++) {
        const x = random() * 1024,
            y = random() * 1024,
            r = 1 + random() ** 3 * 6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(255,255,255," + (0.16 + random() * 0.63) + ")";
        ctx.fill();
    }
    texture.update();
    const ambient = new B.HemisphericLight("Skylight", new V(0, 1, 0), scene);
    ambient.diffuse = rgb("f1dfeb");
    ambient.groundColor = rgb("858aba");
    ambient.intensity = 0.87;
    function sun(name, direction, hex, intensity) {
        const lamp = new B.DirectionalLight(name, new V(...direction), scene);
        lamp.diffuse = rgb(hex);
        lamp.intensity = intensity;
    }
    sun("Key", [0.66, -0.98, -0.65], "ffe0bd", 0.58);
    sun("Edge", [-0.83, -0.4, 0.77], "cbefff", 0.5);
    const materials = new Map();
    function place(m, p, color, parent = null) {
        m.position.set(...p);
        m.parent = parent;
        if (!materials.has(color)) {
            const mat = new B.StandardMaterial(color, scene);
            mat.diffuseColor = rgb(color);
            mat.specularColor = new B.Color3(0.055, 0.055, 0.055);
            mat.specularPower = 45;
            materials.set(color, mat);
        }
        m.material = materials.get(color);
        return m;
    }
    function group(name, p, roll = 0) {
        const node = new B.TransformNode(name, scene);
        node.position.set(...p);
        node.rotation.z = roll;
        return node;
    }
    function ball(name, p, r, color, parent) {
        const m = M.CreateSphere(name, { diameter: 2, segments: 24 }, scene);
        m.scaling.set(...(typeof r === "number" ? [r, r, r] : r));
        return place(m, p, color, parent);
    }
    function drum(name, p, top, bottom, h, color, parent) {
        return place(
            M.CreateCylinder(
                name,
                { height: h, diameterTop: 2 * top, diameterBottom: 2 * bottom, tessellation: 64 },
                scene
            ),
            p,
            color,
            parent
        );
    }
    function stick(name, a, b, r, s, color, parent) {
        const A = new V(...a),
            D = new V(...b).subtract(A);
        const m = drum(name, A.add(D.scale(0.5)).asArray(), s, r, D.length(), color, parent);
        m.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(V.Up(), D.normalize(), new B.Quaternion());
        return m;
    }
    function ring(name, p, r, thickness, color, parent) {
        return place(
            M.CreateTorus(name, { diameter: 2 * r, thickness, tessellation: 72 }, scene),
            p,
            color,
            parent
        );
    }
    function line(name, points, r, color, parent) {
        const path = B.Curve3.CreateCatmullRomSpline(
            points.map((p) => new V(...p)),
            9,
            false
        ).getPoints();
        return place(
            M.CreateTube(name, { path, radius: r, tessellation: 16, cap: B.Mesh.CAP_ALL }, scene),
            [0, 0, 0],
            color,
            parent
        );
    }
    function shadow(x, y, z, w, d) {
        const spot = M.CreateGround("Soft contact shadow", { width: w, height: d }, scene);
        spot.position.set(x, y, z);
        const mat = (spot.material = new B.StandardMaterial("Shadow", scene));
        mat.disableLighting = true;
        mat.emissiveColor = rgb("365581");
        const tex = (mat.opacityTexture = new B.DynamicTexture("Contact", 128, scene, false));
        const c = tex.getContext(),
            g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "#000c");
        g.addColorStop(0.52, "#0006");
        g.addColorStop(1, "#0000");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
        tex.hasAlpha = true;
        tex.update();
    }

    const snow = "fefbff",
        ink = "302434",
        plum = "c52232",
        orange = "ffac17",
        cocoa = "69422e";
    // 手のひらサイズの雪景色
    drum("木の台", [0, -0.139, 0], 1.569, 1.472, 0.17, "85462b");
    drum("木の縁", [0, -0.061, 0], 1.594, 1.596, 0.058, "d27840");
    ball("積もった雪", [0, -0.048, 0], [1.63, 0.169, 1.63], snow);
    drum("雪面", [0, 0.068, 0], 1.407, 1.55, 0.108, snow);
    shadow(0, 0.124, 0, 2.28, 2.03);
    ball("胴", [0, 0.827, 0], [0.932, 0.813, 0.873], snow);
    // 頭と顔を少し傾ける
    const face = group("顔", [0, 2.027, 0], 0.084);
    ball("頭", [0, 0, 0], [0.817, 0.751, 0.801], snow, face);
    for (let s of [-1, 1]) {
        ball("つぶらな瞳", [0.293 * s, 0.044, 0.746], [0.067, 0.093, 0.045], ink, face).rotation.y = 0.37 * s;
        ball("光", [0.293 * s - 0.008, 0.075, 0.787], 0.016, "ffffff", face);
        ball("ほっぺ", [0.448 * s, -0.083, 0.657], [0.112, 0.055, 0.024], "ff8890", face).rotation.y =
            0.59 * s;
    }
    line(
        "笑顔",
        [
            [-0.123, -0.094, 0.789],
            [-0.073, -0.14, 0.79],
            [0, -0.154, 0.786],
            [0.073, -0.14, 0.79],
            [0.123, -0.094, 0.789],
        ],
        0.018,
        ink,
        face
    );
    for (const side of [-1, 1]) ball("口角", [side * 0.123, -0.094, 0.789], 0.018, ink, face);
    // バケツの持ち手と留め金
    const hat = group("赤いバケツ", [-0.15, 2.568, 0], 0.227);
    drum("バケツ", [0, 0.333, 0], 0.44, 0.56, 0.663, plum, hat);
    ring("ふち", [0, 0.032, 0], 0.554, 0.083, "f13a36", hat);
    ring("底", [0, 0.65, 0], 0.441, 0.025, "ef372e", hat);
    ball("雪", [0, 0.67, 0], [0.43, 0.057, 0.43], snow, hat);
    const handle = [];
    for (let i = 0; i <= 20; i++) {
        let t = (i * Math.PI) / 20;
        handle.push([0.555 * Math.cos(t), 0.219 - 0.144 * Math.sin(t), 0.565 * Math.sin(t)]);
    }
    line("持ち手", handle, 0.018, "512338", hat);
    for (const side of [-1, 1]) ball("金具", [0.549 * side, 0.22, 0], [0.045, 0.073, 0.073], orange, hat);
    // 梅の花
    function flower(parent, p, r) {
        for (let i = 0; i < 5; i++) {
            let a = (2 * Math.PI * i) / 5;
            ball(
                "花びら",
                [p[0] + r * Math.sin(a), p[1] + r * Math.cos(a), p[2]],
                [r * 0.83, r * 0.82, r * 0.41],
                "fff0d7",
                parent
            );
        }
        ball("花芯", [p[0], p[1], p[2] + r * 0.3], r * 0.612, orange, parent);
    }
    flower(hat, [0.184, 0.39, 0.469], 0.079);
    // 毛糸のえりと鈴
    const collar = group("えりまき", [0, 1.391, 0], -0.043);
    for (let i = 0; i < 34; i++) {
        let a = (i * Math.PI) / 17;
        ball(
            "編み目",
            [0.638 * Math.sin(a), 0, 0.638 * Math.cos(a)],
            [0.102, 0.155, 0.105],
            orange,
            collar
        ).rotation.y = a;
    }
    ring("えりまき", [0, 0, 0], 0.624, 0.274, orange, collar);
    ball("鈴", [0, -0.175, 0.788], 0.131, "ffa918", collar);
    ring("鈴のふち", [0, -0.173, 0.789], 0.126, 0.021, "fff08a", collar);
    ball("鈴の穴", [0, -0.225, 0.907], 0.027, cocoa, collar);
    for (let i = 0; i < 2; i++) ball("南天の実", [0, 0.866 - i * 0.282, 0.876 - i * 0.037], 0.073, plum);
    for (let s of [-1, 1]) {
        const hand = group("手袋", [1.148 * s, s === -1 ? 1.546 : 1.29, 0.04], s === -1 ? 0.75 : -1.02);
        stick("枝", [0.746 * s, 1.001, 0], [1.155 * s, s === -1 ? 1.55 : 1.29, 0.038], 0.051, 0.045, cocoa);
        ball("手袋", [0, 0.072, 0], [0.176, 0.225, 0.15], plum, hand);
        ball("親指", [-s * 0.149, 0.025, 0.051], [0.086, 0.122, 0.089], plum, hand);
        drum("手首", [0, -0.118, 0], 0.162, 0.155, 0.102, "ffefe3", hand);
        flower(hand, [0, 0.092, 0.149], 0.041);
    }
    // 南天の実と葉で作った雪うさぎ
    const bunny = group("雪うさぎ", [1.053, 0.145, 0.621], 0);
    bunny.rotation.y = -0.558;
    ball("うさぎ", [0, 0.144, 0], [0.285, 0.269, 0.392], snow, bunny);
    shadow(1.053, 0.125, 0.621, 0.794, 0.8);
    for (let s of [-1, 1]) {
        const ear = ball("葉っぱ", [0.123 * s, 0.465, -0.057], [0.072, 0.238, 0.038], "318454", bunny);
        ear.rotation.z = -s * 0.27;
        ear.rotation.x = -0.57;
        ball("赤い目", [s * 0.121, 0.209, 0.337], 0.037, plum, bunny);
    }
    for (const [x, z, r] of [
        [-0.84, 1, 0.137],
        [-1.04, 0.835, 0.227],
        [-1.255, 0.719, 0.105],
        [0.55, 1.108, 0.063],
    ]) {
        ball("雪玉", [x, 0.11 + r * 0.52, z], r, snow);
        shadow(x, 0.126, z, r * 3, r * 3);
    }
    return scene;
};
