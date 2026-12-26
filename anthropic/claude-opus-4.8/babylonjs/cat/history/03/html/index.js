// 🐈 Claude Opus 4.8 + Babylon.js  No.03（「猫を作る」3回目）
// まるくなって眠る三毛猫。背を丸めた塊に頭をうずめ、しっぽで体をくるむ。かごの中。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#EAE4DAFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.4, 1.05, 5.4, new Vector3(0, 0.6, 0), scene);
    camera.lowerRadiusLimit = 3; camera.upperRadiusLimit = 16; camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.2, 1, -0.2), scene);
    sky.intensity = 0.95; sky.groundColor = Color3.FromHexString("#C2B49C");
    const key = new BABYLON.DirectionalLight("key", new Vector3(-0.4, -0.8, 0.5), scene);
    key.intensity = 0.4;

    function mat(name, hex, gloss = 0.07, power = 22) {
        const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss); m.specularPower = power; return m;
    }
    const white = mat("white", "#F3EFE8");
    const orange = mat("orange", "#D98E3E");
    const black = mat("black", "#2A2622");
    const pink = mat("pink", "#E8A0A0");
    const eyeline = mat("eyeline", "#241F1A", 0.2, 50);
    const gray = mat("gray", "#9B9B9B");
    const basket = mat("basket", "#B98A4E", 0.05);

    const floor = MeshBuilder.CreateGround("floor", { width: 20, height: 20 }, scene);
    floor.material = mat("floor", "#D8D1C4", 0.03);

    function ell(name, x, y, z, sx, sy, sz, m) {
        const e = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        e.position.set(x, y, z); e.scaling.set(sx, sy, sz); e.material = m; return e;
    }

    // かご（浅い器）。
    const bowl = MeshBuilder.CreateCylinder("basket", { diameterTop: 2.5, diameterBottom: 1.9, height: 0.6, tessellation: 40 }, scene);
    bowl.material = basket; bowl.position.set(0, 0.32, 0);
    const bowlIn = MeshBuilder.CreateCylinder("in", { diameterTop: 2.2, diameterBottom: 1.7, height: 0.56, tessellation: 40 }, scene);
    bowlIn.material = mat("pad", "#E8DFCF", 0.02); bowlIn.position.set(0, 0.37, 0);

    // 丸まった体（低く平たい塊）。白地。
    ell("body", 0, 0.72, 0, 1.05, 0.5, 0.95, white);
    // 三毛の斑（オレンジ・黒）を体の上に重ねる。
    ell("patchO", -0.35, 0.95, 0.25, 0.55, 0.3, 0.5, orange);
    ell("patchB", 0.45, 0.92, -0.15, 0.45, 0.28, 0.45, black);
    ell("patchO2", 0.2, 0.9, 0.55, 0.4, 0.25, 0.35, orange);

    // 頭：体に寄せてうずめる。顔は手前。
    const hy = 0.78, hz = -0.75;
    ell("head", 0, hy, hz, 0.5, 0.45, 0.48, white);
    ell("earpatchO", -0.28, hy + 0.35, hz + 0.05, 0.3, 0.3, 0.3, orange); // 片耳まわりオレンジ
    ell("headpatchB", 0.26, hy + 0.3, hz + 0.1, 0.26, 0.26, 0.28, black);
    ell("muzzle", 0, hy - 0.12, hz - 0.32, 0.26, 0.18, 0.2, white);

    for (const s of [-1, 1]) {
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.03, diameterBottom: 0.38, height: 0.42, tessellation: 24 }, scene);
        ear.material = (s < 0) ? orange : black; ear.position.set(s * 0.28, hy + 0.42, hz + 0.05); ear.rotation.z = -s * 0.2; ear.scaling.z = 0.6;
        // 閉じた目（弧）。
        const e = MeshBuilder.CreateTorus("eye", { diameter: 0.2, thickness: 0.025, tessellation: 16, arc: 0.5 }, scene);
        e.material = eyeline; e.position.set(s * 0.2, hy + 0.02, hz - 0.37); e.rotation.z = Math.PI; e.rotation.x = -0.3;
    }
    ell("nose", 0, hy - 0.06, hz - 0.46, 0.06, 0.045, 0.045, pink);

    // しっぽ：体のまわりをくるむ（前へ回り込む）。
    const tp = [new Vector3(0.9, 0.7, 0.4), new Vector3(0.6, 0.62, -0.7), new Vector3(-0.3, 0.6, -0.95), new Vector3(-0.9, 0.62, -0.3)];
    const tail = MeshBuilder.CreateTube("tail", { path: Curve3.CreateCatmullRomSpline(tp, 18, false).getPoints(), radius: 0.17, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL }, scene);
    tail.material = white;
    const tipO = MeshBuilder.CreateSphere("tipO", { diameter: 0.4, segments: 16 }, scene); tipO.material = orange; tipO.position.set(-0.9, 0.62, -0.3);

    for (const s of [-1, 1]) for (const dy of [0.02, -0.04]) {
        const w = MeshBuilder.CreateCylinder("whisker", { diameter: 0.011, height: 0.6, tessellation: 5 }, scene);
        w.material = gray; w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3; w.position.set(s * 0.42, hy - 0.1 + dy, hz - 0.4);
    }

    return scene;
};

export default createScene;
