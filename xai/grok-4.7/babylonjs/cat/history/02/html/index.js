const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.53, 0.74, 0.95, 1);
    scene.ambientColor = new BABYLON.Color3(0.28, 0.27, 0.24);

    const camera = new BABYLON.ArcRotateCamera("cam", -Math.PI / 2, 1.08, 3.15, new BABYLON.Vector3(0.08, 0.48, -0.1), scene);
    camera.attachControl(canvas, true);
    camera.fov = 0.6;
    camera.lowerRadiusLimit = 2.2;
    camera.upperRadiusLimit = 12;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.4;
    camera.wheelPrecision = 60;
    camera.minZ = 0.04;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(-0.2, 1, -0.3), scene);
    hemi.intensity = 0.48;
    hemi.groundColor = new BABYLON.Color3(0.3, 0.38, 0.24);
    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.4, -1.15, 0.25), scene);
    sun.position = new BABYLON.Vector3(-2.5, 6, -1.5);
    sun.intensity = 1.25;
    sun.diffuse = new BABYLON.Color3(1, 0.95, 0.82);
    sun.autoCalcShadowZBounds = true;
    const sg = new BABYLON.ShadowGenerator(1024, sun);
    sg.useBlurExponentialShadowMap = true;
    sg.blurKernel = 20;
    sg.setDarkness(0.32);
    sg.bias = 0.002;
    const cast = (m) => { sg.addShadowCaster(m, true); m.receiveShadows = true; return m; };

    const M = (n, r, g, b) => {
        const m = new BABYLON.StandardMaterial(n, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
        return m;
    };
    const fur = M("fur", 0.76, 0.46, 0.2), stripe = M("st", 0.3, 0.15, 0.06), cream = M("cr", 0.95, 0.86, 0.66);
    const pink = M("pk", 0.91, 0.52, 0.52), wood = M("wd", 0.58, 0.37, 0.19), blue = M("bl", 0.15, 0.36, 0.78);
    const grass = M("gr", 0.24, 0.56, 0.2), leaf = M("lf", 0.16, 0.46, 0.15), white = M("wh", 0.96, 0.96, 0.93);
    const dark = M("dk", 0.06, 0.06, 0.07), clay = M("cy", 0.92, 0.88, 0.8), teaC = M("tea", 0.42, 0.26, 0.1);
    dark.emissiveColor = new BABYLON.Color3(0.03, 0.03, 0.04);

    const floor = cast(BABYLON.MeshBuilder.CreateBox("floor", { width: 6.5, height: 0.12, depth: 3.2 }, scene));
    floor.position.y = -0.06; floor.material = wood;
    const lip = BABYLON.MeshBuilder.CreateBox("lip", { width: 6.5, height: 0.16, depth: 0.1 }, scene);
    lip.position.set(0, 0, 1.6); lip.material = wood; lip.receiveShadows = true;
    const garden = BABYLON.MeshBuilder.CreateGround("garden", { width: 14, height: 10 }, scene);
    garden.position.set(0, -0.12, 5.4); garden.material = grass; garden.receiveShadows = true;
    [[-2.4, 3.4, 0.75], [1.8, 4.2, 0.95], [-0.2, 5.6, 0.55], [3.1, 3.6, 0.6]].forEach((p, i) => {
        const b = BABYLON.MeshBuilder.CreateCylinder("bush" + i, { height: p[2], diameterTop: 0, diameterBottom: p[2] * 0.8, tessellation: 7 }, scene);
        b.position.set(p[0], p[2] * 0.42 - 0.12, p[1]); b.material = leaf; sg.addShadowCaster(b);
    });

    const zab = cast(BABYLON.MeshBuilder.CreateBox("zab", { width: 1.55, height: 0.08, depth: 1.35 }, scene));
    zab.position.set(0, 0.04, 0.02); zab.material = blue;

    const cat = new BABYLON.TransformNode("cat", scene);
    const body = cast(BABYLON.MeshBuilder.CreateSphere("body", { diameterX: 1.15, diameterY: 0.66, diameterZ: 1.5, segments: 12 }, scene));
    body.parent = cat; body.position.set(0, 0.42, 0.08); body.material = fur;
    const chest = cast(BABYLON.MeshBuilder.CreateSphere("chest", { diameterX: 0.62, diameterY: 0.36, diameterZ: 0.48, segments: 8 }, scene));
    chest.parent = cat; chest.position.set(0, 0.28, -0.48); chest.material = cream;
    const head = cast(BABYLON.MeshBuilder.CreateSphere("head", { diameter: 0.64, segments: 12 }, scene));
    head.parent = cat; head.position.set(0, 0.74, -0.5); head.material = fur;
    const muz = BABYLON.MeshBuilder.CreateSphere("muz", { diameterX: 0.34, diameterY: 0.24, diameterZ: 0.26, segments: 8 }, scene);
    muz.parent = cat; muz.position.set(0, 0.64, -0.72); muz.material = cream;

    const eyes = [], ears = [];
    [-1, 1].forEach((s) => {
        const ear = cast(BABYLON.MeshBuilder.CreateCylinder("ear" + s, { height: 0.24, diameterTop: 0, diameterBottom: 0.18, tessellation: 6 }, scene));
        ear.parent = cat; ear.position.set(0.15 * s, 1.04, -0.48); ear.rotation.z = -0.32 * s; ear.material = fur; ears.push(ear);
        const inn = BABYLON.MeshBuilder.CreateCylinder("inn" + s, { height: 0.13, diameterTop: 0, diameterBottom: 0.09, tessellation: 5 }, scene);
        inn.parent = ear; inn.position.set(0, 0.02, -0.04); inn.material = pink;
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + s, { diameter: 0.115, segments: 8 }, scene);
        eye.parent = cat; eye.position.set(0.12 * s, 0.76, -0.8); eye.material = white; eyes.push(eye);
        const pup = BABYLON.MeshBuilder.CreateSphere("pup" + s, { diameter: 0.055, segments: 6 }, scene);
        pup.parent = eye; pup.position.set(0, 0, -0.045); pup.material = dark;
        const paw = cast(BABYLON.MeshBuilder.CreateSphere("paw" + s, { diameterX: 0.24, diameterY: 0.11, diameterZ: 0.18, segments: 8 }, scene));
        paw.parent = cat; paw.position.set(0.13 * s, 0.15, -0.62); paw.material = fur;
        const hip = cast(BABYLON.MeshBuilder.CreateSphere("hip" + s, { diameterX: 0.36, diameterY: 0.38, diameterZ: 0.4, segments: 8 }, scene));
        hip.parent = cat; hip.position.set(0.26 * s, 0.34, 0.38); hip.material = fur;
    });
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", { height: 0.06, diameterTop: 0, diameterBottom: 0.065, tessellation: 5 }, scene);
    nose.parent = cat; nose.rotation.x = -Math.PI / 2; nose.position.set(0, 0.68, -0.86); nose.material = pink;
    for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1, k = i % 3;
        const w = BABYLON.MeshBuilder.CreateCylinder("w" + i, { height: 0.36, diameter: 0.012, tessellation: 3 }, scene);
        w.parent = cat; w.rotation = new BABYLON.Vector3((k - 1) * 0.16, 0, s * Math.PI / 2);
        w.position.set(0.18 * s, 0.66 + (k - 1) * 0.03, -0.78); w.material = dark;
    }
    [[body, 0, 0.34, 0.02, 0.2, 0.028, 0.24], [body, 0.02, 0.32, 0.26, 0.18, 0.026, 0.2], [body, -0.02, 0.3, 0.48, 0.2, 0.024, 0.18], [head, 0, 0.18, -0.2, 0.09, 0.022, 0.07]].forEach((p, i) => {
        const st = BABYLON.MeshBuilder.CreateBox("mk" + i, { width: p[4], height: p[5], depth: p[6] }, scene);
        st.parent = p[0]; st.position.set(p[1], p[2], p[3]); st.material = stripe;
    });
    const tail = cast(BABYLON.MeshBuilder.CreateTorus("tail", { diameter: 0.62, thickness: 0.1, tessellation: 14 }, scene));
    tail.parent = cat; tail.position.set(0.32, 0.24, 0.42); tail.rotation.x = Math.PI / 2; tail.scaling.set(1, 1, 0.5); tail.material = fur;

    const cup = cast(BABYLON.MeshBuilder.CreateCylinder("cup", { height: 0.18, diameterTop: 0.24, diameterBottom: 0.17, tessellation: 14 }, scene));
    cup.position.set(0.98, 0.16, 0.12); cup.material = clay;
    const liq = BABYLON.MeshBuilder.CreateCylinder("liq", { height: 0.015, diameter: 0.2, tessellation: 12 }, scene);
    liq.position.set(0.98, 0.23, 0.12); liq.material = teaC;

    let t = 0;
    scene.registerBeforeRender(() => {
        t += engine.getDeltaTime() * 0.001;
        body.scaling.y = 1 + Math.sin(t * 1.6) * 0.028;
        head.position.y = 0.74 + Math.sin(t * 1.6) * 0.01;
        const blink = Math.pow(Math.max(0, Math.sin(t * 0.45)), 48);
        eyes.forEach((e) => { e.scaling.y = 1 - blink * 0.88; });
        ears[0].rotation.x = Math.sin(t * 0.8) * 0.05;
        ears[1].rotation.x = Math.sin(t * 0.8 + 1) * 0.04;
        tail.rotation.z = Math.sin(t * 1.2) * 0.1;
    });
    return scene;
};
