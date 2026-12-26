// 🐈 GPT-5.6 Luna + Babylon.js — Babylon.jsで猫を作るサンプル
// 同じプロンプトを5回実行したときの比較用。各 HTML / Playground 用コードが CAT_VARIANT を変える。
window.CAT_VARIANT = 4;
var createScene = function () {
    const B = BABYLON, V = B.Vector3, M = B.MeshBuilder;
    const variant = window.CAT_VARIANT || 1;
    const scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = variant === 3 ? new B.Color4(0.08, 0.12, 0.22, 1) : new B.Color4(0.34, 0.53, 0.64, 1);
    const camera = new B.ArcRotateCamera("Orbit", 1.18, 1.34, 8.5, new V(0, 1.35, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.07;
    camera.pinchDeltaPercentage = 0.006;
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 13;
    camera.fov = 0.55;

    const ambient = new B.HemisphericLight("soft sky", new V(0, 1, 0), scene);
    ambient.intensity = variant === 3 ? 0.55 : 0.85;
    ambient.diffuse = B.Color3.FromHexString(variant === 3 ? "#a9bbef" : "#fff0d6");
    ambient.groundColor = B.Color3.FromHexString("#394867");
    const key = new B.DirectionalLight("key light", new V(-0.5, -1, -0.8), scene);
    key.intensity = 0.5;

    function material(name, hex, gloss = 0.1) {
        const mat = new B.StandardMaterial(name, scene);
        mat.diffuseColor = B.Color3.FromHexString(hex);
        mat.specularColor = B.Color3.White().scale(gloss);
        mat.specularPower = 28;
        return mat;
    }
    const fur = material("fur", variant === 2 ? "#20242c" : variant === 3 ? "#7a808d" : variant === 4 ? "#c87542" : variant === 5 ? "#f1d3a1" : "#c87535");
    const furLight = material("fur light", variant === 2 ? "#f4f1e8" : variant === 4 ? "#f2eee2" : "#e8d4b3");
    const innerEar = material("inner ear", "#eaa4ad");
    const eye = material("eyes", variant === 5 ? "#4c9fd0" : "#3e5b3b", 0.32);
    const dark = material("nose and whiskers", "#32232b", 0.02);
    const collar = material("collar", variant === 4 ? "#d44e4e" : "#5e8ec5");
    const prop = material("toy", variant === 1 ? "#e73b66" : "#f0b83d", 0.18);

    function mesh(name, builder, position, scale, mat, parent = null) {
        const item = builder();
        item.name = name;
        if (parent) item.parent = parent;
        item.position.set(...position);
        if (scale) item.scaling.set(...scale);
        item.material = mat;
        return item;
    }
    function ball(name, p, s, mat, parent) {
        return mesh(name, () => M.CreateSphere(name, { diameter: 2, segments: 24 }, scene), p, s, mat, parent);
    }
    function cylinder(name, p, h, d, mat, parent, rotation = null) {
        const item = mesh(name, () => M.CreateCylinder(name, { height: h, diameter: d, tessellation: 24 }, scene), p, null, mat, parent);
        if (rotation) item.rotation.set(...rotation);
        return item;
    }
    function cone(name, p, h, d, mat, parent, rotation = null) {
        const item = mesh(name, () => M.CreateCylinder(name, { height: h, diameterTop: 0.02, diameterBottom: d, tessellation: 24 }, scene), p, null, mat, parent);
        if (rotation) item.rotation.set(...rotation);
        return item;
    }
    function tube(name, points, radius, mat, parent = null) {
        const item = M.CreateTube(name, { path: points.map(p => new V(...p)), radius, tessellation: 12 }, scene);
        if (parent) item.parent = parent;
        item.material = mat;
        return item;
    }
    function paw(s, p, parent) {
        ball("paw", p, [0.24, 0.32, 0.3], furLight, parent);
        for (let i = -1; i <= 1; i++) ball("toe", [p[0] + i * 0.07, p[1] - 0.21, p[2] - 0.08], [0.045, 0.07, 0.05], dark, parent);
    }

    const cat = new B.TransformNode("cat", scene);
    cat.position.y = variant === 3 ? 0.08 : 0;
    const body = ball("body", [0, 1.2, 0], variant === 2 ? [0.78, 0.9, 0.62] : [0.78, 1.05, 0.62], fur, cat);
    if (variant === 2) body.rotation.z = -0.25;
    const head = ball("head", [0, 2.25, -0.12], variant === 5 ? [0.82, 0.76, 0.72] : [0.84, 0.72, 0.7], fur, cat);
    if (variant === 4) head.rotation.z = -0.12;
    for (const s of [-1, 1]) {
        const ear = cone("ear", [s * 0.43, 2.96, -0.08], 0.82, 0.7, fur, cat, [0, 0, s * (variant === 2 ? 0.12 : 0.04)]);
        cone("inner ear", [s * 0.43, 2.96, -0.39], 0.53, 0.42, innerEar, cat, [0, 0, s * (variant === 2 ? 0.12 : 0.04)]);
        ball("eye", [s * 0.31, 2.34, -0.76], [0.105, variant === 3 ? 0.025 : 0.14, 0.055], eye, cat);
        ball("eye highlight", [s * 0.28, 2.39, -0.812], [0.027, 0.035, 0.014], furLight, cat);
        ball("cheek", [s * 0.22, 2.08, -0.69], [0.24, 0.18, 0.12], furLight, cat);
    }
    ball("nose", [0, 2.11, -0.82], [0.08, 0.055, 0.05], innerEar, cat);
    tube("mouth left", [[0, 2.06, -0.86], [-0.05, 1.98, -0.87], [-0.17, 1.98, -0.84]], 0.018, dark, cat);
    tube("mouth right", [[0, 2.06, -0.86], [0.05, 1.98, -0.87], [0.17, 1.98, -0.84]], 0.018, dark, cat);
    for (const s of [-1, 1]) {
        const legX = s * 0.39;
        if (variant !== 2) cylinder("front leg", [legX, 0.65, -0.4], 0.92, 0.34, fur, cat, [0, 0, variant === 4 && s === 1 ? -0.45 : 0]);
        paw(s, [legX + (variant === 4 && s === 1 ? 0.25 : 0), 0.2, -0.5], cat);
    }
    ball("haunch left", [-0.52, 0.7, 0.14], [0.43, 0.52, 0.5], fur, cat);
    ball("haunch right", [0.52, 0.7, 0.14], [0.43, 0.52, 0.5], fur, cat);
    paw(-1, [-0.51, 0.18, -0.02], cat); paw(1, [0.51, 0.18, -0.02], cat);

    const tailPoints = variant === 3
        ? [[0.6, 0.72, 0.35], [0.95, 0.78, 0.35], [0.84, 1.18, 0.33], [0.45, 1.35, 0.3]]
        : variant === 2
          ? [[0.55, 0.8, 0.25], [1.1, 0.95, 0.2], [1.42, 1.55, 0.16], [1.15, 2.0, 0.1]]
          : [[0.57, 0.7, 0.22], [1.15, 0.72, 0.18], [1.45, 1.25, 0.15], [1.18, 1.9, 0.12]];
    tube("tail", tailPoints, 0.17, fur, cat);
    for (const s of [-1, 1]) {
        const base = variant === 2 ? 0.8 : 0.76;
        for (const n of [-1, 0, 1]) tube("whisker", [[s * base, 2.08 + n * 0.09, -0.71], [s * 1.18, 2.08 + n * 0.12, -0.68], [s * (1.55 + (variant === 4 ? 0.18 : 0)), 2.1 + n * 0.17, -0.56]], 0.012, dark, cat);
    }
    if (variant === 1) {
        const yarn = ball("yarn ball", [-1.05, 0.28, -0.62], [0.3, 0.3, 0.3], prop);
        for (let i = 0; i < 3; i++) { const loop = M.CreateTorus("yarn loop", { diameter: 0.62 + i * 0.02, thickness: 0.018, tessellation: 32 }, scene); loop.position = yarn.position.clone(); loop.rotation.set(i * 0.6, i * 0.8, i * 0.4); loop.material = prop; }
    } else if (variant === 2) {
        const butterfly = ball("butterfly body", [1.22, 2.35, -0.5], [0.045, 0.18, 0.04], dark);
        for (const s of [-1, 1]) ball("butterfly wing", [1.22 + s * 0.12, 2.42, -0.5], [0.16, 0.22, 0.035], prop);
    } else if (variant === 3) {
        const moon = M.CreateTorus("moon", { diameter: 0.72, thickness: 0.13, tessellation: 32 }, scene); moon.position.set(-1.65, 2.9, 0.25); moon.rotation.x = Math.PI / 2; moon.material = prop;
    } else if (variant === 4) {
        cylinder("collar", [0, 1.88, -0.02], 0.1, 1.2, collar, cat, [Math.PI / 2, 0, 0]);
        ball("bell", [0, 1.78, -0.62], [0.09, 0.09, 0.09], prop, cat);
    } else {
        cylinder("kitten scarf", [0, 1.78, -0.03], 0.12, 1.22, collar, cat, [Math.PI / 2, 0, 0]);
        tube("scarf tail", [[0.44, 1.77, -0.02], [0.7, 1.5, -0.04], [0.55, 1.24, -0.03]], 0.08, collar, cat);
    }
    scene.onBeforeRenderObservable.add(() => {
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const t = performance.now() * 0.001;
            cat.rotation.y = variant === 4 ? 0.04 * Math.sin(t * 1.1) : 0.03 * Math.sin(t * 0.8);
        }
    });
    return scene;
};

