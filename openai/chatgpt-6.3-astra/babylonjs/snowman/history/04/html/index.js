// Snowman No.4 — 灯りをともす雪だるま
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 1.294, 1.407, 10, new V(0, 1.305, 0), scene);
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
    wash.addColorStop(0, "#111639");
    wash.addColorStop(1, "#5664a2");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 667;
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
    ambient.diffuse = rgb("89acf7");
    ambient.groundColor = rgb("545284");
    ambient.intensity = 0.87;
    function sun(name, direction, hex, intensity) {
        const lamp = new B.DirectionalLight(name, new V(...direction), scene);
        lamp.diffuse = rgb(hex);
        lamp.intensity = intensity;
    }
    sun("Key", [0.66, -0.98, -0.65], "f4f3ff", 0.31);
    sun("Edge", [-0.83, -0.4, 0.77], "77dfff", 0.62);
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

    const snow = "e0efff",
        wood = "763f36",
        midnight = "241c39",
        berry = "ae1746",
        brass = "ffab3d";
    // Night sky with a scattering of four-point stars
    for (let i = 0; i < 26; i++) {
        const x = random() * 1024,
            y = random() * 890,
            r = 4 + random() * 12;
        ctx.fillStyle = "#fff2c4";
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
            const a = (j * Math.PI) / 4;
            ctx.lineTo(x + r * (j % 2 ? 0.23 : 0.73) * Math.cos(a), y + r * (j % 2 ? 0.23 : 1) * Math.sin(a));
        }
        ctx.closePath();
        ctx.fill();
    }
    texture.update();
    // Snow on a frozen pond
    drum("Ice", [0, -0.066, 0], 1.71, 1.584, 0.232, "4966b0");
    drum("Ice line", [0, -0.097, 0], 1.656, 1.643, 0.033, "86ccff");
    drum("Snow", [0, 0.048, 0], 1.646, 1.716, 0.108, snow);
    shadow(0.25, 0.107, 0, 2.61, 2.13);
    for (let j = 0; j < 40; j++) {
        let a = (2 * Math.PI * j) / 40,
            r = 1.578;
        ball(
            "Drift",
            [r * Math.sin(a), 0.058, r * Math.cos(a)],
            [0.18, 0.073 + random() * 0.103, 0.16],
            snow
        );
    }
    const body = group("Snowman", [0.253, 0.102, 0]);
    ball("Snowball", [0, 0.852, 0], [0.935, 0.974, 0.939], snow, body);
    ball("Snowball", [0, 2.186, 0], [0.739, 0.704, 0.728], snow, body);
    const face = group("Looking at the lantern", [0, 2.196, 0], 0.046);
    face.parent = body;
    face.rotation.y = -0.244;
    face.rotation.x = 0.084;
    const orange = "ff6f12";
    for (let s of [-1, 1]) {
        const x = s * 0.264;
        ball("Eye", [x, 0.064, 0.678], [0.07, 0.087, 0.043], midnight, face);
        ball("Spark", [x - 0.014, 0.085, 0.718], 0.016, "fff4cb", face);
        ball("Blush", [s * 0.402, -0.108, 0.597], [0.098, 0.045, 0.029], "ef7791", face).rotation.y =
            s * 0.57;
    }
    stick("Nose", [0, -0.034, 0.678], [0, 0.021, 1.126], 0.104, 0.015, orange, face);
    line(
        "Smile",
        [
            [-0.21, -0.177, 0.676],
            [-0.125, -0.248, 0.669],
            [0, -0.273, 0.666],
            [0.125, -0.248, 0.669],
            [0.21, -0.177, 0.676],
        ],
        0.021,
        midnight,
        face
    );
    // Plush earmuffs
    const arc = [];
    for (let k = 0; k <= 24; k++) {
        const a = (Math.PI * k) / 24;
        arc.push([0.78 * Math.cos(a), 0.021 + 0.838 * Math.sin(a), 0]);
    }
    line("Headband", arc, 0.054, berry, face);
    for (let s of [-1, 1]) {
        ball("Earmuff", [0.748 * s, 0, 0], [0.159, 0.291, 0.287], berry, face);
        ball("Padding", [0.844 * s, 0, 0], [0.108, 0.213, 0.215], "dd2857", face);
        ball("Gold disc", [0.939 * s, 0, 0], [0.026, 0.094, 0.094], brass, face);
    }
    const scarf = group("Striped scarf", [0, 1.58, 0], 0.05);
    scarf.parent = body;
    const blue = "2558ac",
        aqua = "45c4dc";
    ring("Wool", [0, 0, 0], 0.638, 0.302, blue, scarf);
    for (let j of [-1, 1]) ring("Piping", [0, j * 0.073, 0], 0.773, 0.033, aqua, scarf);
    const tail = group("Tail", [0.376, 1.589, 0.602], 0.24);
    tail.parent = body;
    tail.rotation.x = -0.314;
    for (let i = 0; i < 10; i++) {
        const m = drum("Stripe", [0, -i * 0.084, 0], 0.156, 0.156, 0.088, i % 3 === 1 ? aqua : blue, tail);
        m.scaling.z = 0.41;
    }
    for (let i = -3; i <= 3; i++)
        stick("Fringe", [i * 0.04, -0.796, 0], [i * 0.042, -0.884, 0.016], 0.016, 0.014, aqua, tail);
    ball("Fold", [0.356, 1.562, 0.659], [0.203, 0.186, 0.141], blue, body);
    for (let y of [0.464, 0.821, 1.172]) {
        const z = 0.939 * Math.sqrt(1 - ((y - 0.852) / 0.974) ** 2);
        ball("Button", [-0.05, y, z], [0.078, 0.078, 0.045], brass, body);
    }
    function twig(a, b, r) {
        stick("Wood", a, b, r, r * 0.76, wood);
        ball("Bark", b, r * 0.76, wood);
    }
    twig([0.94, 1.358, 0], [1.368, 1.65, 0.012], 0.071);
    twig([1.368, 1.65, 0.012], [1.615, 1.98, 0.051], 0.054);
    twig([1.368, 1.65, 0.012], [1.725, 1.772, 0.078], 0.046);
    twig([1.525, 1.86, 0.034], [1.48, 2.056, 0.032], 0.034);
    twig([-0.457, 1.354, 0.023], [-0.892, 1.757, 0.177], 0.076);
    twig([-0.892, 1.757, 0.177], [-1.391, 1.976, 0.301], 0.057);
    twig([-1.078, 1.84, 0.213], [-1.209, 2.128, 0.272], 0.046);
    // A candle behind the four rails of the lantern
    const lantern = group("Lantern", [-1.179, 1.215, 0.303], -0.052);
    const frame = "392337";
    line(
        "Handle",
        [
            [-0.2, 0.268, 0],
            [-0.22, 0.523, 0],
            [0, 0.695, 0],
            [0.22, 0.523, 0],
            [0.2, 0.268, 0],
        ],
        0.022,
        frame,
        lantern
    );
    drum("Roof", [0, 0.286, 0], 0.086, 0.332, 0.159, frame, lantern);
    drum("Finial", [0, 0.389, 0], 0.061, 0.065, 0.057, brass, lantern);
    drum("Foot", [0, -0.267, 0], 0.244, 0.271, 0.092, frame, lantern);
    drum("Trim", [0, -0.204, 0], 0.244, 0.242, 0.041, brass, lantern);
    for (let j = 0; j < 4; j++) {
        const a = ((j + 0.5) * Math.PI) / 2;
        drum("Rail", [0.218 * Math.sin(a), 0, 0.218 * Math.cos(a)], 0.016, 0.016, 0.444, frame, lantern);
    }
    const glass = drum("Glow", [0, 0, 0], 0.181, 0.181, 0.428, "ffed91", lantern);
    glass.material.disableLighting = true;
    glass.material.emissiveColor = rgb("ffe587");
    const glow = new B.GlowLayer("Candlelight", scene, { blurKernelSize: 52 });
    glow.intensity = 0.95;
    glow.addIncludedOnlyMesh(glass);
    const light = new B.PointLight("Lantern", new V(-1.152, 1.36, 0.743), scene);
    light.diffuse = rgb("ff8936");
    light.intensity = 2.55;
    light.range = 2.95;
    // Pools of light on the snow
    for (let i = 0; i < 16; i++) {
        let t = random() * Math.PI * 2,
            r = 1.14 + random() * 0.26;
        ball("Snow", [r * Math.cos(t), 0.116, r * Math.sin(t)], 0.037 + random() * 0.062, snow);
    }
    return scene;
};
