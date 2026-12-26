// 🐈 Claude Opus 4.8 + Babylon.js  No.01（「猫を作る」1回目）
// お座りするキジトラ。基本mesh（楕円体・管・円錐）を組み合わせ、背と足としっぽに
// 縞を入れる。隣に猫草の鉢。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder, StandardMaterial, Curve3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#E7EBEFFF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.55, 1.28, 6.6, new Vector3(0, 1.0, 0), scene);
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 16;
    camera.wheelDeltaPercentage = 0.02;
    camera.attachControl(canvas, true);

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0.3, 1, -0.2), scene);
    sky.intensity = 0.9; sky.groundColor = Color3.FromHexString("#B9BDC4");
    const key = new BABYLON.DirectionalLight("key", new Vector3(-0.5, -0.8, 0.5), scene);
    key.intensity = 0.5;

    function mat(name, hex, gloss = 0.08, power = 24) {
        const m = new StandardMaterial(name, scene);
        m.diffuseColor = Color3.FromHexString(hex);
        m.specularColor = Color3.White().scale(gloss);
        m.specularPower = power;
        return m;
    }
    const fur = mat("fur", "#9A8C6E");      // キジトラの地色
    const dark = mat("dark", "#5C513C");    // 縞
    const cream = mat("cream", "#D9CFB6");  // 口まわり・腹
    const pink = mat("pink", "#E8A0A0");
    const black = mat("black", "#17140F", 0.3, 60);
    const green = mat("green", "#3E7D3A", 0.05);
    const gray = mat("gray", "#9B9B9B");
    const pot = mat("pot", "#B5651D", 0.1);

    // 床。
    const floor = MeshBuilder.CreateGround("floor", { width: 20, height: 20 }, scene);
    floor.material = mat("floor", "#D7D2C8", 0.04);

    function ellipsoid(name, x, y, z, sx, sy, sz, m) {
        const e = MeshBuilder.CreateSphere(name, { diameter: 2, segments: 32 }, scene);
        e.position.set(x, y, z); e.scaling.set(sx, sy, sz); e.material = m; return e;
    }

    // 体：お座りのしずく形（下が広く、上は胸へ細まる）。
    ellipsoid("rump", 0, 0.78, 0.2, 0.78, 0.8, 0.9, fur);
    ellipsoid("chest", 0, 1.15, -0.45, 0.6, 0.66, 0.6, fur);

    // 頭。
    const headY = 1.95, headZ = -0.6;
    const head = ellipsoid("head", 0, headY, headZ, 0.56, 0.5, 0.52, fur);
    // 口まわり（マズル）。
    ellipsoid("muzzle", 0, headY - 0.14, headZ - 0.38, 0.3, 0.22, 0.22, cream);

    // 耳：円錐＋内耳。
    for (const s of [-1, 1]) {
        const ear = MeshBuilder.CreateCylinder("ear", { diameterTop: 0.03, diameterBottom: 0.42, height: 0.5, tessellation: 24 }, scene);
        ear.material = fur; ear.position.set(s * 0.32, headY + 0.5, headZ + 0.05); ear.rotation.z = -s * 0.2; ear.scaling.z = 0.6;
        const inner = MeshBuilder.CreateCylinder("inner", { diameterTop: 0.02, diameterBottom: 0.24, height: 0.34, tessellation: 18 }, scene);
        inner.material = pink; inner.position.set(s * 0.32, headY + 0.45, headZ - 0.05); inner.rotation.z = -s * 0.2; inner.scaling.z = 0.6;
    }

    // 目：アーモンド形（緑）＋黒目。
    for (const s of [-1, 1]) {
        const eye = ellipsoid("eye", s * 0.23, headY + 0.05, headZ - 0.42, 0.12, 0.15, 0.08, mat("eyeg", "#B7C24A", 0.3, 60));
        const pupil = ellipsoid("pupil", s * 0.23, headY + 0.05, headZ - 0.47, 0.04, 0.13, 0.05, black);
    }
    // 鼻。
    const nose = ellipsoid("nose", 0, headY - 0.08, headZ - 0.58, 0.07, 0.05, 0.05, pink);

    // 前足：胸の下から床へ。
    for (const s of [-1, 1]) {
        const leg = MeshBuilder.CreateCylinder("leg", { diameterTop: 0.26, diameterBottom: 0.24, height: 0.95, tessellation: 16 }, scene);
        leg.material = fur; leg.position.set(s * 0.26, 0.5, -0.7);
        const paw = ellipsoid("paw", s * 0.26, 0.1, -0.86, 0.17, 0.12, 0.22, fur);
    }

    // しっぽ：右うしろから前へ巻く。
    const tailPts = [new Vector3(0.55, 0.5, 0.7), new Vector3(0.85, 0.35, 0.1), new Vector3(0.8, 0.18, -0.6), new Vector3(0.3, 0.12, -0.95), new Vector3(-0.2, 0.12, -1.0)];
    const tail = MeshBuilder.CreateTube("tail", { path: Curve3.CreateCatmullRomSpline(tailPts, 16, false).getPoints(), radius: 0.17, tessellation: 16, cap: BABYLON.Mesh.CAP_ALL }, scene);
    tail.material = fur;

    // 縞：背中・頭・しっぽ・前足にダークのリング／帯。
    function stripeRing(x, y, z, r, rot, m) {
        const t = MeshBuilder.CreateTorus("stripe", { diameter: r * 2, thickness: 0.07, tessellation: 20 }, scene);
        t.material = m; t.position.set(x, y, z); if (rot) { t.rotation.x = rot.x || 0; t.rotation.z = rot.z || 0; } return t;
    }
    // 背の帯。
    for (let i = 0; i < 4; i++) stripeRing(0, 1.0 - i * 0.02, 0.5 - i * 0.28, 0.8 - i * 0.04, { x: 1.3 }, dark);
    // 頭の M 字っぽい帯。
    for (let i = 0; i < 2; i++) stripeRing(0, headY + 0.35, headZ + 0.08 + i * 0.06, 0.42 - i * 0.06, { x: 0.3 }, dark);
    // 前足のリング。
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stripeRing(s * 0.26, 0.75 - i * 0.22, -0.7, 0.14, { x: 0.1 }, dark);
    // しっぽのリング。
    [[0.82, 0.3, -0.1], [0.6, 0.15, -0.8], [0.0, 0.12, -0.98]].forEach(([x, y, z]) => stripeRing(x, y, z, 0.19, { z: 1.4 }, dark));

    // ひげ。
    for (const s of [-1, 1]) for (const dy of [0.04, -0.02, -0.08]) {
        const w = MeshBuilder.CreateCylinder("whisker", { diameter: 0.012, height: 0.7, tessellation: 5 }, scene);
        w.material = gray; w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3; w.position.set(s * 0.5, headY - 0.12 + dy, headZ - 0.5);
    }

    // 猫草の鉢（右手前）。
    const potMesh = MeshBuilder.CreateCylinder("pot", { diameterTop: 0.7, diameterBottom: 0.5, height: 0.6, tessellation: 24 }, scene);
    potMesh.material = pot; potMesh.position.set(1.9, 0.3, -0.6);
    const blade = MeshBuilder.CreateCylinder("blade", { diameterTop: 0.0, diameterBottom: 0.05, height: 0.8, tessellation: 5 }, scene);
    blade.material = green;
    const B = [];
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.25; const m = BABYLON.Matrix.RotationZ((Math.random() - 0.5) * 0.5).multiply(BABYLON.Matrix.Translation(1.9 + Math.cos(a) * r, 0.95, -0.6 + Math.sin(a) * r)); B.push(...m.m); }
    blade.thinInstanceSetBuffer("matrix", new Float32Array(B), 16);

    return scene;
};

export default createScene;
