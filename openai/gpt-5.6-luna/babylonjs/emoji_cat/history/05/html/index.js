// 🐱 GPT-5.6 Luna + Babylon.js
// 同じプロンプトを5回実行したときの比較用。各 HTML が CAT_VARIANT を変えている。
window.CAT_VARIANT = 5;
var createScene = function () {
    const B = BABYLON, V = B.Vector3, M = B.MeshBuilder;
    const variant = window.CAT_VARIANT || 1;
    const scene = new B.Scene(engine);
    scene.clearColor = new B.Color4(0.82, 0.94, 1, 1);
    const camera = new B.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2, 6.4, new V(0, 0.08, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.05;
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 11;
    camera.fov = 0.52;

    const sky = new B.HemisphericLight("sky", new V(0, 1, -0.6), scene);
    sky.intensity = 0.9;
    sky.groundColor = new B.Color3(1, 0.58, 0.48);
    const key = new B.DirectionalLight("key", new V(0.5, -0.8, 0.9), scene);
    key.intensity = 0.45;

    function material(name, hex, gloss = 0.08) {
        const m = new B.StandardMaterial(name, scene);
        m.diffuseColor = B.Color3.FromHexString(hex);
        m.specularColor = B.Color3.White().scale(gloss);
        m.specularPower = 32;
        return m;
    }
    const gold = material("emoji yellow", "#FFBA31");
    const orange = material("stripe orange", "#E87522");
    const coral = material("pink details", "#FF727B");
    const cream = material("mouth cream", "#FFE9B2");
    const dark = material("dark brown", "#422134", 0.025);
    const white = material("eye highlights", "#FFFFFF", 0);
    white.emissiveColor = B.Color3.White();

    function oval(name, mat, center, radii, options = {}) {
        const mesh = M.CreateSphere(name, { diameter: 2, segments: options.segments || 32 }, scene);
        mesh.scaling.set(...radii);
        mesh.position.set(...center);
        mesh.material = mat;
        if (options.tilt) mesh.rotation.z = options.tilt;
        return mesh;
    }
    function cone(name, mat, center, height, diameter, tilt = 0) {
        const mesh = M.CreateCylinder(name, { height, diameterTop: 0.035, diameterBottom: diameter, tessellation: 32 }, scene);
        mesh.position.set(...center);
        mesh.rotation.z = tilt;
        mesh.material = mat;
        return mesh;
    }
    function stroke(name, points, radius, mat = dark) {
        const mesh = M.CreateTube(name, { path: points.map(p => new V(...p)), radius, tessellation: 10 }, scene);
        mesh.material = mat;
        return mesh;
    }
    function stripe(x, y, angle, length = 0.38) {
        const mesh = M.CreateCylinder("forehead stripe", { height: length, diameter: 0.075, tessellation: 16 }, scene);
        mesh.position.set(x, y, -0.95);
        mesh.rotation.z = angle;
        mesh.material = orange;
    }
    function eye(x, y, scale = 1, wink = false) {
        if (wink) {
            stroke("winking eye", [[x - 0.13 * scale, y, -1.02], [x, y - 0.035 * scale, -1.04], [x + 0.13 * scale, y, -1.02]], 0.028);
            return;
        }
        oval("black eye", dark, [x, y, -1.02], [0.15 * scale, 0.19 * scale, 0.075]);
        oval("eye glint", white, [x - 0.045 * scale, y + 0.065 * scale, -1.095], [0.045 * scale, 0.055 * scale, 0.018]);
    }

    const faceScale = variant === 2 ? [1.34, 0.96, 0.98] : variant === 4 ? [1.12, 1.16, 0.98] : [1.25, 1.04, 0.98];
    oval("round cat face", gold, [0, 0, 0], faceScale, { segments: 48 });
    const earTilt = variant === 3 ? 0.18 : variant === 5 ? 0.08 : 0;
    for (const s of [-1, 1]) {
        cone("yellow ear", gold, [s * (variant === 5 ? 0.76 : 0.73), 0.78, 0], 1.18, 0.72, s * earTilt);
        cone("pink inner ear", coral, [s * (variant === 5 ? 0.76 : 0.73), 0.78, -0.18], 0.78, 0.42, s * earTilt);
    }
    const eyeScale = variant === 2 || variant === 5 ? 1.15 : 1;
    eye(-0.48, 0.05, eyeScale, variant === 4);
    eye(0.48, 0.05, eyeScale, false);
    oval("left muzzle", cream, [-0.17, -0.32, -0.91], [0.29, 0.21, 0.12]);
    oval("right muzzle", cream, [0.17, -0.32, -0.91], [0.29, 0.21, 0.12]);
    oval("pink nose", coral, [0, -0.17, -1.04], [0.11, 0.08, 0.07]);
    stroke("mouth left", [[0, -0.25, -1.05], [-0.04, -0.36, -1.06], [-0.20, -0.39, -1.04]], 0.022);
    stroke("mouth right", [[0, -0.25, -1.05], [0.04, -0.36, -1.06], [0.20, -0.39, -1.04]], 0.022);

    const stripeCount = variant === 2 ? 5 : variant === 5 ? 3 : 4;
    for (let i = 0; i < stripeCount; i++) {
        const x = (i - (stripeCount - 1) / 2) * 0.18;
        stripe(x, 0.73 + Math.abs(x) * 0.12, x * 0.32, variant === 4 ? 0.3 : 0.37);
    }
    const whiskerLength = variant === 4 ? 1.72 : variant === 2 ? 1.5 : 1.62;
    for (const s of [-1, 1]) {
        for (const n of [-1, 0, 1]) {
            const y = -0.25 + n * 0.13;
            stroke("whisker", [[s * 0.77, y, -0.82], [s * 1.08, y + n * 0.04, -0.77], [s * whiskerLength, y + n * 0.12, -0.62]], 0.016);
        }
    }
    if (variant === 3) {
        oval("left blush", coral, [-0.61, -0.25, -0.93], [0.16, 0.09, 0.035]);
        oval("right blush", coral, [0.61, -0.25, -0.93], [0.16, 0.09, 0.035]);
    }
    return scene;
};

