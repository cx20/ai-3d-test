function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.56, 0.74, 0.91, 1);
    scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
    scene.fogStart = 16;
    scene.fogEnd = 44;
    scene.fogColor = new BABYLON.Color3(0.7, 0.82, 0.93);

    const side = Math.min(canvas.width, canvas.height) || 720;
    canvas.width = canvas.height = side;
    engine.resize();

    const camera = new BABYLON.ArcRotateCamera(
        "camera", -Math.PI / 2, 1.26, 6.3,
        new BABYLON.Vector3(0.02, 1.48, -0.15), scene
    );
    camera.fov = 0.66;
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.6;
    camera.upperRadiusLimit = 24;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.48;
    camera.wheelPrecision = 55;

    const fill = new BABYLON.HemisphericLight("fill", new BABYLON.Vector3(0, 1, 0), scene);
    fill.intensity = 0.58;
    fill.diffuse = new BABYLON.Color3(0.78, 0.87, 1);
    fill.groundColor = new BABYLON.Color3(0.52, 0.56, 0.62);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.32, -0.46, 0.82), scene);
    sun.intensity = 0.95;
    sun.diffuse = new BABYLON.Color3(1, 0.9, 0.7);

    let id = 0;
    const paint = (r, g, b, spec = 0.05) => {
        const m = new BABYLON.StandardMaterial("m" + id++, scene);
        m.diffuseColor = new BABYLON.Color3(r, g, b);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        return m;
    };
    const snowMat = paint(0.97, 0.98, 1, 0.16);
    const groundMat = paint(0.9, 0.94, 0.98, 0.06);
    const coalMat = paint(0.06, 0.06, 0.07, 0.02);
    const carrotMat = paint(0.96, 0.45, 0.06, 0.08);
    const branchMat = paint(0.4, 0.24, 0.11, 0.03);
    const redMat = paint(0.86, 0.06, 0.07, 0.05);

    const ground = BABYLON.MeshBuilder.CreateBox("ground", { width: 50, height: 0.6, depth: 50 }, scene);
    ground.position.y = -0.3;
    ground.material = groundMat;

    [[-4.5, 2.1, 2.8], [3.8, 1.6, -2.6], [-2.2, 1.3, -4.5], [5.5, 2.3, 1.4]].forEach((p, i) => {
        const drift = BABYLON.MeshBuilder.CreateSphere("drift" + i, { diameter: p[1], segments: 10 }, scene);
        drift.material = snowMat;
        drift.position.set(p[0], 0.06, p[2]);
        drift.scaling.y = 0.28;
    });

    const sphere = (name, d, mat) => {
        const mesh = BABYLON.MeshBuilder.CreateSphere(name, { diameter: d, segments: 16 }, scene);
        mesh.material = mat;
        return mesh;
    };

    const buildSnowman = (name, x, z, scale, lean) => {
        const root = new BABYLON.TransformNode(name, scene);
        root.position.set(x, 0, z);
        root.rotation.z = lean;
        const rb = 0.82 * scale;
        const rm = 0.58 * scale;
        const rh = 0.4 * scale;

        const bottom = sphere(name + "B", rb * 2, snowMat);
        bottom.parent = root;
        bottom.position.y = rb;
        const mid = sphere(name + "M", rm * 2, snowMat);
        mid.parent = root;
        mid.position.y = rb * 2 + rm - 0.14 * scale;
        const head = sphere(name + "H", rh * 2, snowMat);
        head.parent = root;
        head.position.y = mid.position.y + rm + rh - 0.12 * scale;

        [-1, 1].forEach((s) => {
            const eye = sphere(name + "E" + s, rh * 0.24, coalMat);
            eye.parent = head;
            eye.position.set(s * rh * 0.34, rh * 0.15, -rh * 0.9);
        });
        const noseH = rh * 1.05;
        const nose = BABYLON.MeshBuilder.CreateCylinder(name + "N", {
            height: noseH, diameterTop: 0, diameterBottom: rh * 0.3, tessellation: 10
        }, scene);
        nose.material = carrotMat;
        nose.parent = head;
        nose.rotation.x = -Math.PI / 2;
        nose.position.set(0, -rh * 0.06, -rh * 0.7 - noseH / 2);

        [-1, 1].forEach((s) => {
            const len = 1.3 * scale;
            const arm = BABYLON.MeshBuilder.CreateCylinder(name + "A" + s, {
                height: len, diameter: 0.065 * scale, tessellation: 6
            }, scene);
            arm.material = branchMat;
            arm.parent = mid;
            arm.position.set(s * (rm + 0.4 * scale), 0.08 * scale, -0.04 * scale);
            arm.rotation.z = -s * 1.02;
            arm.rotation.x = -0.4;
            const twig = BABYLON.MeshBuilder.CreateCylinder(name + "T" + s, {
                height: 0.36 * scale, diameter: 0.038 * scale, tessellation: 5
            }, scene);
            twig.material = branchMat;
            twig.parent = arm;
            twig.position.y = 0.2 * scale;
            twig.rotation.x = s * 0.85;
        });

        const buttons = scale > 0.7 ? 3 : 2;
        for (let i = 0; i < buttons; i++) {
            const btn = sphere(name + "C" + i, 0.1 * scale, coalMat);
            btn.parent = mid;
            btn.position.set(0, rm * 0.32 - i * rm * 0.36, -rm * 0.9);
        }
    };

    buildSnowman("parent", -0.58, 0.12, 1, -0.05);
    buildSnowman("child", 0.6, -0.1, 0.56, 0.1);

    const rabbit = new BABYLON.TransformNode("rabbit", scene);
    rabbit.position.set(0.08, 0, -1.25);
    const body = sphere("rBody", 0.52, snowMat);
    body.parent = rabbit;
    body.scaling.set(1.2, 0.68, 0.88);
    body.position.y = 0.18;
    const rHead = sphere("rHead", 0.34, snowMat);
    rHead.parent = rabbit;
    rHead.position.set(0, 0.36, -0.26);
    [-1, 1].forEach((s) => {
        const ear = BABYLON.MeshBuilder.CreateCylinder("ear" + s, {
            height: 0.4, diameterTop: 0, diameterBottom: 0.09, tessellation: 8
        }, scene);
        ear.material = snowMat;
        ear.parent = rHead;
        ear.position.set(s * 0.09, 0.26, 0.02);
        ear.rotation.z = -s * 0.3;
        const eye = sphere("rEye" + s, 0.055, redMat);
        eye.parent = rHead;
        eye.position.set(s * 0.075, 0.03, -0.15);
    });
    const tail = sphere("rTail", 0.12, snowMat);
    tail.parent = body;
    tail.position.set(0, 0.08, 0.42);

    return scene;
}
