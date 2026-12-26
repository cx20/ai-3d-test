// Snowman No.2 — A silk hat in the pine grove
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 1.83, 1.43, 10, new V(0, 1.89, 0), scene);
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
            (5.6 / (2 * Math.tan(camera.fov / 2))) *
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
    wash.addColorStop(0, "#408bba");
    wash.addColorStop(1, "#defaff");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 509;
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
    ambient.diffuse = rgb("b2c9f5");
    ambient.groundColor = rgb("61799e");
    ambient.intensity = 0.87;
    function sun(name, direction, hex, intensity) {
        const lamp = new B.DirectionalLight(name, new V(...direction), scene);
        lamp.diffuse = rgb(hex);
        lamp.intensity = intensity;
    }
    sun("Key", [0.66, -0.98, -0.65], "fff1dd", 0.58);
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

    const white = "f6fbff",
        coal = "242338",
        bark = "6c3827",
        red = "d91932",
        green = "147058";
    // A small patch of fresh snow
    drum("Bank", [0, -0.073, 0], 1.79, 1.56, 0.24, "d2e7fa");
    ring("Snow rim", [0, -0.044, 0], 1.706, 0.182, white);
    drum("Powder", [0, 0.019, 0], 1.72, 1.74, 0.066, white);
    shadow(0.12, 0.056, -0.04, 2.78, 2.2);
    function fir(x, z, h) {
        drum("Trunk", [x, 0.22, z], 0.05, 0.067, 0.42, bark);
        for (let i = 0; i < 3; i++) {
            const y = 0.18 + h * (0.22 * i + 0.21),
                r = h * (0.265 - i * 0.048);
            drum("Spruce", [x, y, z], 0, r, h * 0.48, green);
            drum("Snow", [x, y + 0.081, z], 0, r * 0.92, h * 0.48, white);
        }
        shadow(x, 0.055, z, 0.72, 0.72);
    }
    fir(-1.05, -0.78, 1.64);
    fir(1.11, -0.8, 1.15);
    fir(1.38, -0.4, 0.68);
    ball("Base", [0, 0.831, 0], [0.962, 0.902, 0.962], white);
    ball("Torso", [0, 1.887, 0], [0.756, 0.784, 0.756], white);
    ball("Head", [0, 2.972, 0], 0.632, white);
    // Pebbles, carrot and a dotted grin
    for (const side of [-1, 1]) {
        ball("Eye", [side * 0.237, 3.046, 0.584], [0.064, 0.077, 0.045], coal);
        ball("Glint", [side * 0.237 - 0.014, 3.068, 0.622], 0.014, white);
        ball("Button cheek", [side * 0.392, 2.911, 0.483], [0.089, 0.042, 0.028], "ff9f91").rotation.y =
            0.68 * side;
    }
    stick("Carrot", [0, 2.942, 0.591], [0.043, 2.969, 1.09], 0.104, 0.008, "fb7319");
    for (let i = -3; i <= 3; i++) {
        let x = i * 0.089,
            y = -0.27 + 0.012 * i * i;
        ball("Smile", [x, 2.972 + y, Math.sqrt(0.632 ** 2 - x * x - y * y)], 0.034, coal);
    }
    for (const y of [1.51, 1.84, 2.17]) {
        const z = 0.756 * Math.sqrt(1 - ((y - 1.887) / 0.784) ** 2);
        ball("Coal", [0, y, z], [0.079, 0.079, 0.054], coal);
    }
    for (const side of [-1, 1]) {
        const twig = (x, y, z = 0.05) => [side * x, y + (side === 1 ? 0.09 : 0), z];
        const elbow = twig(1.18, 2.17),
            wrist = twig(1.481, 2.487);
        stick("Arm", twig(0.58, 1.952), elbow, 0.067, 0.056, bark);
        ball("Joint", elbow, 0.057, bark);
        stick("Arm", elbow, wrist, 0.058, 0.044, bark);
        ball("Joint", wrist, 0.045, bark);
        for (const [x, y, z] of [
            [1.48, 2.79, 0.023],
            [1.761, 2.65, 0.09],
            [1.309, 2.653, 0.11],
        ]) {
            const tip = twig(x, y, z);
            stick("Twig", wrist, tip, 0.041, 0.024, bark);
            ball("Bud", tip, 0.025, bark);
        }
    }
    // Scarf with ivory trim
    const scarf = group("Wool scarf", [0, 2.468, 0], -0.082);
    ring("Scarf", [0, 0, 0], 0.547, 0.3, red, scarf);
    ring("Fold", [0, 0.094, 0], 0.546, 0.168, "f62b41", scarf);
    function tail(x, y, z, angle, len) {
        const end = group("Scarf end", [x, y, z], angle);
        end.rotation.x = -0.27;
        for (const [d, h, color] of [
            [0, len - 0.2, red],
            [len - 0.2, 0.044, "fff0c9"],
            [len - 0.156, 0.045, red],
            [len - 0.111, 0.046, "fff0c9"],
            [len - 0.065, 0.065, red],
        ]) {
            const m = drum("Stripe", [0, -d - h / 2, 0], 0.131, 0.131, h, color, end);
            m.scaling.z = 0.44;
        }
        for (let i = -3; i <= 3; i++)
            stick("Fringe", [i * 0.034, -len, 0], [i * 0.036, -len - 0.085, 0.025], 0.017, 0.015, red, end);
    }
    tail(0.42, 2.445, 0.463, 0.53, 0.64);
    tail(0.344, 2.43, 0.573, 0.18, 0.877);
    ball("Knot", [0.357, 2.458, 0.557], [0.189, 0.175, 0.131], red);
    // A tilted top hat with holly tucked into the ribbon
    const hat = group("Top hat", [0, 3.423, 0], -0.168);
    drum("Brim", [0, 0, 0], 0.781, 0.779, 0.083, "172137", hat);
    ring("Brim edge", [0, 0, 0], 0.773, 0.08, "172137", hat);
    drum("Crown", [0, 0.419, 0], 0.564, 0.471, 0.82, "172137", hat);
    drum("Ribbon", [0, 0.18, 0], 0.508, 0.488, 0.211, red, hat);
    ring("Top edge", [0, 0.816, 0], 0.554, 0.037, "354662", hat);
    ball("Snow cap", [0, 0.839, 0], [0.553, 0.058, 0.555], white, hat);
    for (const a of [-0.94, 0.1, 1.02]) {
        const leaf = ball(
            "Holly",
            [-0.304 + 0.144 * Math.sin(a), 0.254 + 0.144 * Math.cos(a), 0.418],
            [0.073, 0.207, 0.035],
            "1c8854",
            hat
        );
        leaf.rotation.z = -a;
    }
    for (const [x, y] of [
        [-0.306, 0.226],
        [-0.384, 0.147],
        [-0.241, 0.142],
    ])
        ball("Berry", [x, y, 0.479], 0.068, "ed2338", hat);
    for (let i = 0; i < 20; i++) {
        const t = i * 2.4,
            r = 1.11 + 0.52 * random();
        ball("Snowball", [r * Math.sin(t), 0.066, r * Math.cos(t)], 0.025 + 0.074 * random(), white);
    }
    return scene;
};
