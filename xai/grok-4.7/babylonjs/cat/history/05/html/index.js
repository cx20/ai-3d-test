function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.87, 0.91, 0.94, 1);
    scene.ambientColor = new BABYLON.Color3(0.22, 0.2, 0.19);

    const camera = new BABYLON.ArcRotateCamera(
        "cam", -Math.PI / 2 - 0.4, 1.15, 3.4,
        new BABYLON.Vector3(0.02, 1.2, 0.35), scene);
    camera.attachControl(canvas, true);
    camera.fov = 0.64;
    camera.minZ = 0.04;
    camera.lowerRadiusLimit = 2.1;
    camera.upperRadiusLimit = 12;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.4;
    camera.wheelPrecision = 55;
    camera.panningSensibility = 70;

    const fill = new BABYLON.HemisphericLight("fill", new BABYLON.Vector3(0.2, 1, 0.15), scene);
    fill.intensity = 0.42;
    fill.groundColor = new BABYLON.Color3(0.3, 0.26, 0.23);
    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.4, -1, 0.3), scene);
    sun.position.set(3.5, 7, -2);
    sun.intensity = 1.05;
    sun.orthoLeft = -5; sun.orthoRight = 5; sun.orthoTop = 5; sun.orthoBottom = -5;
    sun.shadowMinZ = -2; sun.shadowMaxZ = 18;

    const shadow = new BABYLON.ShadowGenerator(1024, sun);
    shadow.useBlurExponentialShadowMap = true;
    shadow.blurKernel = 18;
    shadow.darkness = 0.4;

    const mat = (n, r, g, b, spec = 0.04) => {
        const m = new BABYLON.StandardMaterial(n, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        return m;
    };
    const furW = mat("furW", 0.97, 0.96, 0.93, 0.05);
    const furB = mat("furB", 0.06, 0.055, 0.06, 0.09);
    const pink = mat("pink", 0.95, 0.58, 0.62, 0.07);
    const irisM = mat("iris", 0.16, 0.55, 0.3, 0.35);
    const pupilM = mat("pupil", 0.02, 0.02, 0.02, 0.5);
    const sclera = mat("sclera", 0.96, 0.96, 0.94, 0.18);
    const noseM = mat("nose", 0.86, 0.4, 0.46, 0.16);
    const card = mat("card", 0.74, 0.53, 0.3, 0.025);
    const cardDark = mat("cardDark", 0.5, 0.34, 0.19, 0.02);
    const floorM = mat("floor", 0.73, 0.68, 0.62, 0.015);
    const yarnM = mat("yarn", 0.78, 0.1, 0.12, 0.1);
    const whiskM = mat("whisk", 0.93, 0.92, 0.9, 0.02);

    const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 16, height: 16 }, scene);
    ground.material = floorM;
    ground.receiveShadows = true;

    const cast = (mesh, parent) => {
        if (parent) mesh.parent = parent;
        shadow.addShadowCaster(mesh);
        mesh.receiveShadows = true;
        return mesh;
    };
    const cyl = (n, h, top, bot, tess = 8) => BABYLON.MeshBuilder.CreateCylinder(
        n, { height: h, diameterTop: top, diameterBottom: bot, tessellation: tess }, scene);

    const box = new BABYLON.TransformNode("box", scene);
    const wall = (n, w, h, d, x, y, z, dark) => {
        const m = cast(BABYLON.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, scene), box);
        m.position.set(x, y, z);
        m.material = dark ? cardDark : card;
        return m;
    };
    wall("bottom", 1.75, 0.07, 1.4, 0, 0.035, 0);
    wall("front", 1.75, 0.9, 0.07, 0, 0.49, 0.665);
    wall("back", 1.75, 0.9, 0.07, 0, 0.49, -0.665);
    wall("left", 0.07, 0.9, 1.26, -0.84, 0.49, 0, true);
    wall("right", 0.07, 0.9, 1.26, 0.84, 0.49, 0, true);

    const cat = new BABYLON.TransformNode("cat", scene);
    const head = new BABYLON.TransformNode("head", scene);
    head.parent = cat;
    head.position.set(0, 1.36, 0.4);

    const skull = cast(BABYLON.MeshBuilder.CreateSphere("skull", { diameter: 0.8, segments: 16 }, scene), head);
    skull.material = furW;
    skull.scaling.set(1, 0.96, 0.9);
    [-1, 1].forEach((s, i) => {
        const patch = cast(BABYLON.MeshBuilder.CreateSphere("patch" + i, { diameter: 0.48, segments: 12 }, scene), head);
        patch.material = furB;
        patch.position.set(0.22 * s, 0.06, -0.04);
        patch.scaling.set(0.9, 1, 0.82);
    });
    const cap = cast(BABYLON.MeshBuilder.CreateSphere("cap", { diameter: 0.66, segments: 12 }, scene), head);
    cap.material = furB;
    cap.position.set(0, 0.18, -0.08);
    cap.scaling.set(1.05, 0.5, 0.82);
    const muzzle = cast(BABYLON.MeshBuilder.CreateSphere("muzzle", { diameter: 0.4, segments: 12 }, scene), head);
    muzzle.material = furW;
    muzzle.position.set(0, -0.14, 0.28);
    muzzle.scaling.set(1.2, 0.72, 0.72);

    const ears = [-1, 1].map((s, i) => {
        const ear = new BABYLON.TransformNode("ear" + i, scene);
        ear.parent = head;
        ear.position.set(0.26 * s, 0.3, -0.04);
        ear.rotation.z = -0.32 * s;
        const outer = cast(cyl("earO" + i, 0.4, 0, 0.28, 10), ear);
        outer.material = furB;
        outer.position.y = 0.16;
        const inner = cyl("earI" + i, 0.26, 0, 0.14, 8);
        inner.parent = ear;
        inner.material = pink;
        inner.position.set(0, 0.13, 0.045);
        return ear;
    });
    for (let i = 0; i < 5; i++) {
        const tuft = cyl("tuft" + i, 0.09, 0, 0.035, 5);
        tuft.parent = head;
        tuft.material = i % 2 ? furB : furW;
        tuft.position.set(-0.18 + i * 0.09, 0.28, 0.1);
        tuft.rotation.set(0.7, 0, (i - 2) * 0.18);
    }

    const eyes = [-1, 1].map((s, i) => {
        const eye = new BABYLON.TransformNode("eye" + i, scene);
        eye.parent = head;
        eye.position.set(0.16 * s, 0.03, 0.34);
        const scl = BABYLON.MeshBuilder.CreateSphere("scl" + i, { diameter: 0.145, segments: 10 }, scene);
        scl.parent = eye; scl.material = sclera;
        const iris = BABYLON.MeshBuilder.CreateSphere("iris" + i, { diameter: 0.095, segments: 8 }, scene);
        iris.parent = eye; iris.material = irisM; iris.position.z = 0.032;
        const pup = BABYLON.MeshBuilder.CreateSphere("pup" + i, { diameter: 0.04, segments: 6 }, scene);
        pup.parent = eye; pup.material = pupilM; pup.position.z = 0.055; pup.scaling.set(0.7, 1.45, 1);
        return eye;
    });
    const nose = cast(cyl("nose", 0.08, 0, 0.075, 6), head);
    nose.material = noseM;
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.07, 0.44);
    [-1, 1].forEach((s) => {
        for (let k = 0; k < 3; k++) {
            const w = cyl("wsk" + s + k, 0.48, 0.003, 0.008, 4);
            w.parent = head;
            w.material = whiskM;
            w.rotation.set(0.3, 0, s * (1.02 + k * 0.22));
            w.position.set(0.14 * s, -0.09 - k * 0.03, 0.38);
        }
    });

    const ruff = cast(BABYLON.MeshBuilder.CreateSphere("ruff", { diameter: 0.58, segments: 10 }, scene), cat);
    ruff.material = furW;
    ruff.position.set(0, 0.98, 0.46);
    ruff.scaling.set(1.25, 0.48, 0.62);
    const paws = [-1, 1].map((s, i) => {
        const paw = new BABYLON.TransformNode("paw" + i, scene);
        paw.parent = cat;
        paw.position.set(0.3 * s, 1.0, 0.8);
        const leg = cast(cyl("leg" + i, 0.32, 0.12, 0.16, 10), paw);
        leg.material = furW;
        leg.rotation.x = 1.2;
        leg.position.set(0, -0.04, 0.06);
        const foot = cast(BABYLON.MeshBuilder.CreateSphere("foot" + i, { diameter: 0.22, segments: 10 }, scene), paw);
        foot.material = furW;
        foot.position.set(0, -0.1, 0.2);
        foot.scaling.set(1.05, 0.58, 1.3);
        for (let t = 0; t < 3; t++) {
            const bean = BABYLON.MeshBuilder.CreateSphere("bean" + i + t, { diameter: 0.036, segments: 5 }, scene);
            bean.parent = paw; bean.material = pink;
            bean.position.set((t - 1) * 0.05, -0.15, 0.3);
        }
        return paw;
    });
    const body = cast(BABYLON.MeshBuilder.CreateSphere("body", { diameter: 0.95, segments: 12 }, scene), cat);
    body.material = furB;
    body.position.set(0, 0.48, -0.02);
    body.scaling.set(1.2, 0.7, 1.25);
    const tail = new BABYLON.TransformNode("tail", scene);
    tail.parent = cat;
    tail.position.set(0.4, 0.92, -0.55);
    for (let i = 0; i < 4; i++) {
        const seg = cast(BABYLON.MeshBuilder.CreateSphere("tail" + i, { diameter: 0.16 - i * 0.02, segments: 8 }, scene), tail);
        seg.material = i === 3 ? furW : furB;
        seg.position.set(0.07 * i, 0.1 * i, -0.07 * i);
    }

    const yarn = cast(BABYLON.MeshBuilder.CreateSphere("yarn", { diameter: 0.38, segments: 14 }, scene));
    yarn.material = yarnM;
    yarn.position.set(1.28, 0.19, 0.8);
    for (let i = 0; i < 4; i++) {
        const loop = BABYLON.MeshBuilder.CreateTorus("loop" + i, { diameter: 0.34, thickness: 0.028, tessellation: 12 }, scene);
        loop.parent = yarn;
        loop.material = yarnM;
        loop.rotation.set(i * 0.7, i * 0.9, 0.4 + i * 0.3);
    }

    let time = 0;
    scene.registerBeforeRender(() => {
        time += scene.getEngine().getDeltaTime() * 0.001;
        head.rotation.y = Math.sin(time * 0.6) * 0.2;
        head.rotation.x = Math.sin(time * 0.45) * 0.05;
        head.position.y = 1.36 + Math.sin(time * 1.35) * 0.012;
        const phase = time % 4.8;
        const blink = phase < 0.14 ? Math.sin((phase / 0.14) * Math.PI) : 0;
        eyes.forEach((e) => { e.scaling.y = 1 - blink * 0.9; });
        ears[0].rotation.z = -0.32 + Math.sin(time * 1.6) * 0.05;
        ears[1].rotation.z = 0.32 + Math.sin(time * 1.25 + 0.8) * 0.05;
        paws[0].rotation.x = Math.sin(time * 1.7) * 0.07;
        paws[1].rotation.x = Math.sin(time * 1.7 + Math.PI) * 0.07;
        body.scaling.y = 0.7 + Math.sin(time * 1.35) * 0.018;
        tail.rotation.z = Math.sin(time * 1.1) * 0.12;
        yarn.rotation.y = time * 0.35;
        yarn.position.y = 0.19 + Math.abs(Math.sin(time * 0.85)) * 0.01;
    });
    return scene;
}
