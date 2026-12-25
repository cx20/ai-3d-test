// 月面で星を抱えるうさぎ。Babylon.js Playground でも createScene() 単体で実行できます。
var createScene = function () {
    const B = BABYLON, V = B.Vector3, M = B.MeshBuilder;
    const scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = new B.Color4(0, 0, 0, 0);

    const camera = new B.ArcRotateCamera("Orbit", -1.18, 1.28, 8.6, new V(0, 1.45, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.08;
    camera.pinchDeltaPercentage = 0.006;
    camera.lowerRadiusLimit = 4.8;
    camera.upperRadiusLimit = 13;
    camera.lowerBetaLimit = 0.55;
    camera.upperBetaLimit = 1.8;
    camera.fov = 0.58;

    const moonLight = new B.HemisphericLight("Moon light", new V(-0.4, 1, -0.7), scene);
    moonLight.intensity = 0.9;
    moonLight.diffuse = new B.Color3(0.72, 0.78, 1);
    moonLight.groundColor = new B.Color3(0.12, 0.1, 0.25);
    const rim = new B.PointLight("Warm star", new V(1.5, 3.1, -2.4), scene);
    rim.diffuse = new B.Color3(1, 0.72, 0.32);
    rim.intensity = 18;
    rim.range = 8;

    const mat = (name, color, emissive = null) => {
        const m = new B.StandardMaterial(name, scene);
        m.diffuseColor = B.Color3.FromHexString(color);
        m.specularColor = new B.Color3(0.12, 0.12, 0.18);
        if (emissive) { m.emissiveColor = B.Color3.FromHexString(emissive); }
        return m;
    };
    const moon = mat("Moon dust", "#a69cca"), crater = mat("Crater", "#77729e");
    const fur = mat("Silver fur", "#e9e4f4"), innerEar = mat("Ear inner", "#e9a6c5");
    const dark = mat("Eyes", "#241b4d", "#352b70"), gold = mat("Star glow", "#ffd76b", "#ffb52d");
    const skyStar = mat("Distant stars", "#fff2b2", "#ffe07a");

    const sphere = (name, p, d, material, parent = null, scale = null) => {
        const mesh = M.CreateSphere(name, { diameter: d, segments: 24 }, scene);
        mesh.position = new V(...p); mesh.material = material;
        if (parent) mesh.parent = parent;
        if (scale) mesh.scaling = new V(...scale);
        return mesh;
    };
    const cylinder = (name, p, h, diameter, material, parent = null) => {
        const mesh = M.CreateCylinder(name, { height: h, diameter, tessellation: 32 }, scene);
        mesh.position = new V(...p); mesh.material = material;
        if (parent) mesh.parent = parent;
        return mesh;
    };
    const torus = (name, p, diameter, thickness, material, parent = null) => {
        const mesh = M.CreateTorus(name, { diameter, thickness, tessellation: 40 }, scene);
        mesh.position = new V(...p); mesh.material = material;
        if (parent) mesh.parent = parent;
        return mesh;
    };
    const star = (name, p, size, material, parent = null) => {
        const pts = [];
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? size * 0.42 : size;
            pts.push(new V(Math.cos(a) * r, Math.sin(a) * r, 0));
        }
        const mesh = M.ExtrudePolygon(name, { shape: pts, depth: size * 0.24 }, scene);
        mesh.rotation.x = Math.PI / 2; mesh.position = new V(...p); mesh.material = material;
        if (parent) mesh.parent = parent;
        return mesh;
    };

    // A low, slightly tilted moon surface with shallow craters.
    const ground = M.CreateCylinder("Moon surface", { height: 0.22, diameter: 5.7, tessellation: 64 }, scene);
    ground.position.y = -0.15; ground.material = moon;
    [[-1.5, 0.01, 0.3, 0.62], [-0.55, 0.03, -0.82, 0.42], [1.3, 0.02, 0.55, 0.78], [0.7, 0.03, -1.05, 0.3]].forEach(([x, y, z, d], i) => {
        const c = torus(`Crater rim ${i}`, [x, y, z], d, 0.08, crater);
        c.rotation.x = Math.PI / 2;
        cylinder(`Crater floor ${i}`, [x, y - 0.005, z], 0.025, d * 0.78, crater);
    });

    const bunny = new B.TransformNode("Moon rabbit", scene);
    bunny.position.y = 0.02;
    sphere("Body", [0, 1.02, 0], 1.55, fur, bunny, [0.58, 0.78, 0.48]);
    sphere("Head", [0, 1.95, -0.02], 1.25, fur, bunny, [0.76, 0.68, 0.68]);
    sphere("Left cheek", [-0.34, 1.78, -0.55], 0.31, fur, bunny, [1, 0.82, 0.56]);
    sphere("Right cheek", [0.34, 1.78, -0.55], 0.31, fur, bunny, [1, 0.82, 0.56]);
    for (const s of [-1, 1]) {
        const ear = sphere("Long ear", [s * 0.31, 2.75, 0.01], 1.42, fur, bunny, [0.3, 1.08, 0.34]);
        ear.rotation.z = s * 0.14;
        const pink = sphere("Ear center", [s * 0.31, 2.75, -0.34], 1.05, innerEar, bunny, [0.18, 0.92, 0.18]);
        pink.rotation.z = s * 0.14;
        sphere("Eye", [s * 0.255, 2.02, -0.63], 0.13, dark, bunny, [1, 1, 0.55]);
        sphere("Paw", [s * 0.37, 1.22, -0.53], 0.48, fur, bunny, [0.68, 1, 0.55]);
    }
    sphere("Nose", [0, 1.82, -0.71], 0.11, innerEar, bunny, [1.2, 0.78, 0.8]);
    torus("Smile", [0, 1.72, -0.68], 0.26, 0.028, dark, bunny).rotation.x = Math.PI / 2;
    sphere("Tail", [0, 0.78, 0.51], 0.42, fur, bunny);

    const heldStar = star("Held star", [0, 1.37, -0.78], 0.42, gold, bunny);
    heldStar.rotation.z = 0.15;
    torus("Star halo", [0, 1.37, -0.79], 1.04, 0.018, gold, bunny).rotation.x = Math.PI / 2;

    [[-2.15, 2.65, 0.3], [2.05, 2.9, 0.1], [-1.95, 1.1, 0.5], [1.92, 1.55, 0.25], [0.15, 3.55, 0.2]].forEach((p, i) => {
        const s = star(`Distant star ${i}`, p, 0.11 + (i % 2) * 0.05, skyStar);
        s.rotation.z = i * 0.45;
    });
    const ring = torus("Orbit ring", [0, 1.2, 0], 4.7, 0.012, skyStar);
    ring.rotation.x = 0.98; ring.rotation.z = -0.28; ring.material.alpha = 0.45;

    let spinning = false;
    document.querySelector("#spin")?.addEventListener("click", (event) => {
        spinning = !spinning;
        event.currentTarget.setAttribute("aria-pressed", String(spinning));
    });
    document.querySelector("#reset")?.addEventListener("click", () => {
        camera.alpha = -1.18; camera.beta = 1.28; camera.radius = 8.6;
    });
    scene.onBeforeRenderObservable.add(() => {
        if (spinning) bunny.rotation.y += 0.004;
        heldStar.rotation.y += 0.012;
        heldStar.scaling.setAll(1 + 0.045 * Math.sin(performance.now() * 0.003));
    });
    return scene;
};
