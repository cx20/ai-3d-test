// Snowman No.5 — 雪だるまのそり遊び
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 0.946, 1.343, 10, new V(0, 1.322, 0), scene);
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
            (5.24 / (2 * Math.tan(camera.fov / 2))) *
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
    wash.addColorStop(0, "#4a9ea9");
    wash.addColorStop(1, "#ddfff1");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 746;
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
    ambient.diffuse = rgb("c5ddf4");
    ambient.groundColor = rgb("7882a7");
    ambient.intensity = 0.87;
    function sun(name, direction, hex, intensity) {
        const lamp = new B.DirectionalLight(name, new V(...direction), scene);
        lamp.diffuse = rgb(hex);
        lamp.intensity = intensity;
    }
    sun("Key", [0.66, -0.98, -0.65], "fff3dc", 0.58);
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

    const white = "effaff",
        walnut = "77361c",
        honey = "c36b2c",
        copper = "ffb83a",
        fir = "006653",
        mint = "73ddaa",
        red = "e8312b",
        black = "201936";
    // Wooden sled on a little island of powder
    ball("Powder", [0, -0.171, 0.1], [1.849, 0.238, 2.02], white);
    drum("Snow", [0, -0.003, 0], 1.604, 1.764, 0.157, white).scaling.z = 1.116;
    shadow(0, 0.077, 0.074, 2.928, 3.973);
    for (let side of [-1, 1]) {
        const x = side * 0.724;
        const runner = [
            [x, 0.194, -1.223],
            [x, 0.14, -0.945],
            [x, 0.133, 0.792],
            [x, 0.165, 1.27],
            [x, 0.31, 1.576],
            [x, 0.578, 1.674],
            [x, 0.682, 1.541],
        ];
        line("Curled runner", runner, 0.063, walnut);
        line(
            "Gold trim",
            runner.map(([x, y, z]) => [x + side * 0.059, y, z]),
            0.014,
            copper
        );
        for (const z of [-0.794, 0.864])
            stick("Brace", [x, 0.14, z - 0.144], [x, 0.441, z], 0.065, 0.061, walnut);
    }
    for (const z of [-0.794, 0.864])
        stick("Crossbar", [-0.829, 0.407, z], [0.829, 0.407, z], 0.065, 0.065, walnut);
    for (let i = -3; i <= 3; i++) {
        const plank = place(
            M.CreateBox("Slat", { width: 0.242, height: 0.106, depth: 2.364 }, scene),
            [i * 0.258, 0.494, 0],
            i % 2 ? honey : "ae5223"
        );
        for (let s of [-1, 1]) ball("Rivet", [i * 0.258, 0.549, s * 0.871], [0.026, 0.012, 0.026], copper);
    }
    stick("Footrest", [-0.749, 0.67, 1.524], [0.749, 0.67, 1.524], 0.051, 0.051, honey);
    for (let x of [-0.728, 0.728]) ball("End cap", [x, 0.676, 1.524], 0.067, copper);
    const rider = group("Rider", [0, 0, -0.12], -0.055);
    ball("Body", [0, 1.181, 0], [0.863, 0.846, 0.869], white, rider);
    for (let s of [-1, 1]) {
        ball("Snow boot", [s * 0.411, 0.798, 0.894], [0.261, 0.263, 0.326], white, rider);
    }
    ball("Head", [0, 2.357, 0], [0.691, 0.664, 0.683], white, rider);
    for (let s of [-1, 1]) {
        const x = s * 0.251;
        line(
            "Happy eye",
            [
                [x - 0.093, 2.378, 0.624 + s * 0.038],
                [x, 2.476, 0.632],
                [x + 0.093, 2.378, 0.624 - s * 0.038],
            ],
            0.027,
            black,
            rider
        );
        ball("Cheek", [s * 0.373, 2.267, 0.564], [0.087, 0.048, 0.023], "ff8a78", rider).rotation.y =
            0.576 * s;
    }
    stick("Carrot", [0, 2.323, 0.622], [0.04, 2.389, 1.116], 0.104, 0.008, "ff7412", rider);
    for (let i = -2; i <= 2; i++) {
        let x = i * 0.089,
            y = -0.268 + 0.019 * i * i;
        ball("Grin", [x, 2.357 + y, Math.sqrt(0.675 ** 2 - x * x - y * y)], 0.033, black, rider);
    }
    for (let y of [1.047, 1.421]) {
        ball("Button", [0, y, 0.851], 0.086, walnut, rider);
        ball("Button center", [0, y, 0.911], 0.043, copper, rider);
    }
    // A long scarf trailing behind the rider
    const shawl = group("Scarf", [0, 1.837, 0], 0.062);
    shawl.parent = rider;
    ring("Collar", [0, 0, 0], 0.59, 0.267, red, shawl);
    ring("Hem", [0, 0.077, 0], 0.692, 0.021, "ffce66", shawl);
    ball("Knot", [0.422, 0.022, -0.436], 0.164, red, shawl);
    for (const [y, reach] of [
        [0, 1],
        [-0.114, 0.777],
    ]) {
        const path = B.Curve3.CreateCatmullRomSpline(
            [
                new V(0.423, 0.015, -0.416),
                new V(0.653, 0.097 + y, -0.714),
                new V(0.814, 0.249 + y, -1.097),
                new V(0.93, 0.152 + 2 * y, -1.569 * reach),
                new V(1.073, 0.303 + 2 * y, -2.029 * reach),
            ],
            12,
            false
        ).getPoints();
        const edge = path.map((p) => p.add(new V(0.064, 0.195, 0)));
        place(
            M.CreateRibbon("Flutter", { pathArray: [path, edge], sideOrientation: B.Mesh.DOUBLESIDE }, scene),
            [0, 0, 0],
            red,
            shawl
        );
        for (const arr of [path, edge])
            place(
                M.CreateTube("Edge", { path: arr, radius: 0.021, tessellation: 8 }, scene),
                [0, 0, 0],
                copper,
                shawl
            );
        for (let j = 0; j < 7; j++) {
            const a = V.Lerp(path.at(-1), edge.at(-1), j / 6);
            stick(
                "Tassel",
                a.asArray(),
                a.add(new V(0.034, 0.044, -0.125)).asArray(),
                0.014,
                0.012,
                red,
                shawl
            );
        }
    }
    // A striped stocking cap with a soft white pompom
    const hat = group("Hat", [0.006, 2.669, 0], -0.176);
    hat.parent = rider;
    ball("Green cap", [0, 0.064, 0], [0.668, 0.591, 0.67], fir, hat);
    ring("Turned edge", [0, 0.025, 0], 0.613, 0.188, fir, hat);
    for (const y of [0.021, 0.233, 0.344, 0.493]) {
        const r = y < 0.05 ? 0.699 : 0.667 * Math.sqrt(1 - ((y - 0.064) / 0.591) ** 2);
        ring("Knitted stripe", [0, y, 0], r, 0.038, y === 0.344 ? copper : mint, hat);
    }
    ball("Pom", [0, 0.72, 0], 0.181, white, hat);
    for (let i = 0; i < 45; i++) {
        const a = i * 2.39996,
            y = (i + 0.5) / 22.5 - 1,
            r = 0.143 * Math.sqrt(1 - y * y);
        ball("Tuft", [r * Math.sin(a), 0.72 + 0.146 * y, r * Math.cos(a)], 0.056, white, hat);
    }
    // Arms stretched out to balance
    for (let s of [-1, 1]) {
        const hand = group("Mitten", [1.257 * s, 1.839, 0.124], -s * 0.91);
        hand.parent = rider;
        line(
            "Twig",
            [
                [s * 0.636, 1.36, 0],
                [s * 0.96, 1.539, 0],
                [s * 1.243, 1.816, 0.12],
            ],
            0.056,
            walnut,
            rider
        );
        ball("Mitten", [0, 0.131, 0], [0.167, 0.22, 0.14], fir, hand);
        ball("Thumb", [-0.133 * s, 0.127, 0.076], [0.09, 0.113, 0.081], fir, hand);
        drum("Cuff", [0, -0.046, 0], 0.156, 0.162, 0.104, mint, hand);
    }
    for (let i = 0; i < 33; i++) {
        const s = i % 2 ? 1 : -1;
        let x = s * (1.095 + 0.403 * random()),
            z = -1.385 + 2.336 * random();
        if (x * x + z * z < 2.913)
            ball("Snow spray", [x, 0.096 + random() ** 3 * 0.219, z], 0.026 + random() * 0.073, white);
    }
    return scene;
};
