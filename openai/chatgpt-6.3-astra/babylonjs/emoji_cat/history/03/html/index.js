// 🐱 ねこの顔
// 黄橙色の丸い顔に、橙色の縞が額に3本。
// 耳はピンク色の内側を持つ三角形。目はこげ茶色の丸。
// 鼻は小さな逆三角形で、白い口元に左右対称の曲線とひげがある。
const createScene = () => {
    const { MeshBuilder, Vector3, Color3 } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.91, 0.95, 1, 1);
    const camera = new BABYLON.ArcRotateCamera("camera",
        -Math.PI / 2, Math.PI / 2, 4.7, new Vector3(0, 0.1, 0), scene);
    camera.attachControl(canvas, true);
    camera.wheelDeltaPercentage = 0.04;
    camera.lowerRadiusLimit = 2;
    camera.upperRadiusLimit = 9;
    camera.panningSensibility = 0;
    camera.fov = 0.7;
    // 縦長の画面でも左右のひげまで収める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED
            : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const light = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.6), scene);
    light.groundColor = new Color3(0.88, 0.66, 0.48);
    light.intensity = 0.92;
    const key = new BABYLON.DirectionalLight("sun", new Vector3(0.6, -1, 0.7), scene);
    key.intensity = 0.33;

    function color(hex) {
        const mat = new BABYLON.StandardMaterial(hex, scene);
        mat.diffuseColor = Color3.FromHexString(hex);
        mat.specularColor = Color3.White().scale(0.06);
        return mat;
    }
    const fur = color("#FFB62B");
    const orange = color("#E67919");
    const pink = color("#FF8E91");
    const dark = color("#382117");
    const milk = color("#FFF6DC");

    function ball(name, mat, x, y, z, w, h, d) {
        const mesh = MeshBuilder.CreateSphere(name, {
            diameterX: w, diameterY: h, diameterZ: d, segments: 48
        }, scene);
        mesh.position.set(x, y, z);
        mesh.material = mat;
        return mesh;
    }

    // 三角柱の底面を正面に向け、耳と鼻を作る。
    function triangle(name, mat, x, y, z, size, depth, angle) {
        const mesh = MeshBuilder.CreateCylinder(name, {
            diameter: size, height: depth, tessellation: 3
        }, scene);
        mesh.bakeTransformIntoVertices(BABYLON.Matrix.RotationX(Math.PI / 2));
        mesh.rotation.z = Math.PI / 2 + angle;
        mesh.position.set(x, y, z);
        mesh.material = mat;
    }

    ball("head", fur, 0, 0, 0, 2.1, 1.84, 1.65);
    for (const i of [-1, 0, 1]) {
        const stripe = ball("stripe", orange, 0.24 * i, 0.732, -0.348, 0.135,
            i === 0 ? 0.6 : 0.47, 0.125);
        stripe.rotation.x = 0.96;
        stripe.rotation.z = 0.12 * i;
    }

    for (const s of [-1, 1]) {
        triangle("ear", fur, 0.666 * s, 0.742, 0, 1.06, 0.31, -s * 0.36);
        triangle("inner", pink, 0.68 * s, 0.737, -0.163, 0.68, 0.04, -s * 0.36);

        ball("eye", dark, 0.395 * s, 0.069, -0.759, 0.245, 0.26, 0.135);
        ball("muzzle", milk, 0.142 * s, -0.232, -0.779, 0.42, 0.319, 0.163);

        const path = [];
        for (let i = 0; i <= 24; i++) {
            const a = Math.PI * i / 24;
            path.push(new Vector3(s * 0.121 * (1 - Math.cos(a)),
                -0.208 - 0.099 * Math.sin(a), -0.852));
        }
        const smile = MeshBuilder.CreateTube("smile", { path, radius: 0.018, cap: BABYLON.Mesh.CAP_ALL }, scene);
        smile.material = dark;

        for (let i = -1; i <= 1; i++) {
            const whisker = MeshBuilder.CreateCylinder("whisker", {
                diameter: 0.029, height: 0.72, tessellation: 16
            }, scene);
            whisker.position.set(s * 0.975, -0.211 + i * 0.157, -0.642);
            whisker.rotation.z = Math.PI / 2 + s * i * 0.21;
            whisker.material = dark;
        }
    }
    triangle("nose", pink, 0, -0.155, -0.883, 0.219, 0.096, Math.PI);
    return scene;
};
