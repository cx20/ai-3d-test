// 🐱 Claude Opus 5.6 + Babylon.js  No.03「ブロックで組んだ絵文字」
// 🐱 をドット絵として読み取り、各ドットに顔の丸みに合わせた奥行きをつけて積み上げる。
const createScene = function (engine, canvas) {
    const { Vector3, Color3, Color4, MeshBuilder } = BABYLON;
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = Color4.FromHexString("#F6D9D5FF");

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2 - 0.36, 1.33, 6.6, new Vector3(0, 0.2, 0), scene);
    camera.fov = 0.55;
    camera.lowerRadiusLimit = 3;
    camera.upperRadiusLimit = 14;
    camera.wheelDeltaPercentage = 0.02;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.attachControl(canvas, true);
    // 縦長の画面でもひげが切れないよう、短い辺を基準に画角を決める。
    scene.onBeforeRenderObservable.add(() => {
        camera.fovMode = engine.getAspectRatio(camera) < 1
            ? BABYLON.Camera.FOVMODE_HORIZONTAL_FIXED : BABYLON.Camera.FOVMODE_VERTICAL_FIXED;
    });

    const sky = new BABYLON.HemisphericLight("sky", new Vector3(0, 1, -0.3), scene);
    sky.intensity = 0.72;
    sky.groundColor = Color3.FromHexString("#C99A8C");
    const key = new BABYLON.DirectionalLight("key", new Vector3(0.75, -0.9, 1), scene);
    key.position.set(-4, 5, -6);
    key.intensity = 0.55;
    // 影の奥行きの範囲をモデルの周辺に絞る。初期値のままでは広すぎて影が出ない。
    key.shadowMinZ = 1;
    key.shadowMaxZ = 16;
    const back = new BABYLON.DirectionalLight("back", new Vector3(-0.4, -0.3, -1), scene);
    back.intensity = 0.3;

    // 右半分のドット絵。左端の列が顔の中心で、左側は左右反転して作る。
    // y:黄 o:オレンジ p:ピンク k:黒 g:灰（ひげ） a/b:目の光（右目は a、左目は b が白）
    const DOTS = [
        ".........yyy.....",
        "........yyyyy....",
        ".......yypyyy....",
        ".......yyppyy....",
        "......yypppyy....",
        "yoooyyyppppyy....",
        "yoooyyyppppyy....",
        "yoooyyyypppyy....",
        "yooyyyyyyppyy....",
        "yooyyyyyyyyyy....",
        "yyyyyyyyyyyy.....",
        "yyyyyyyyyyyy.....",
        "yyyyyakbyyyyy....",
        "yyyyykkkyyyyy....",
        "yyyyykkkyyyyy....",
        "yyyyykkkyyyyggg..",
        "kkkyyyyyyygggy...",
        "kkyyyyyyyyyyy....",
        "kyyyyyyyyyggggg..",
        "kyyykyyyyyyyy....",
        "ykkkyyyyyygggy...",
        "yyyyyyyyyyyyggg..",
        "yyyyyyyyyyyy.....",
        "yyyyyyyyyyyy.....",
        "yyyyyyyyyyy......",
        "yyyyyyyyy........",
        "yyyyyy..........."
    ];
    const PALETTE = { y: "#FFC022", o: "#FF9426", p: "#FFC9CC", k: "#17100E", g: "#9B9B9B", w: "#FFFFFF" };
    const CELL = 0.1, TOP = 16;

    // 顔の輪郭（超楕円体）から、その位置の奥行きをブロック数で求める。輪郭の外は -1。
    // 目・鼻・口が段差で割れないよう、正面の中央は平らにそろえる。
    const depth = (x, y) => {
        const v = 1 - Math.abs(x / 12.6) ** 2.4 - Math.abs((y + 0.2) / 10.8) ** 2.4;
        return v > 0 ? Math.min(8, Math.round(9.6 * v ** (1 / 2.4))) : -1;
    };

    const blocks = new Map();
    const put = (x, y, z, color) => blocks.set(`${x},${y},${z}`, { x, y, z, color });
    DOTS.forEach((row, r) => {
        const y = TOP - 1 - r;
        [...row].forEach((dot, column) => {
            for (const s of column ? [-1, 1] : [1]) {
                const x = column * s;
                const d = depth(x, y);
                if (dot === "." || (d < 0 && y <= 3 && dot !== "g")) continue;
                if (dot === "g") {
                    // ひげは頬の表面に付け、外側へ伸ばす。
                    if (d >= 0) for (let z = -d; z <= d; z++) put(x, y, z, "y");
                    put(x, y, -depth(10, y) - (column < 12 ? 1 : 0), "g");
                    continue;
                }
                const color = dot === "a" ? (s > 0 ? "w" : "k") : dot === "b" ? (s < 0 ? "w" : "k") : dot;
                // 耳は前後3ブロックの板。内耳は1ブロックくぼませる。
                const half = Math.max(d, 1);
                const isEar = d < 1 && y > 3;
                for (let z = -half; z <= half; z++) {
                    if (isEar && color === "p" && z === -half) continue;
                    const isFront = color === "p" ? isEar && z === -half + 1 : z === -half;
                    put(x, y, z, isFront || color === "o" ? color : "y");
                }
            }
        });
    });

    // 角を面取りした立方体。隣り合うブロックの境目に溝が見える。
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i & 2, i & 4].map(bit => bit ? 1 : -1));
    const vertex = [], face = [];
    corners.forEach(c => [0, 1, 2].forEach(axis => vertex.push(c.map((v, i) => v * (i === axis ? 0.5 : 0.435)))));
    const addFace = indices => {
        const [a, b, c] = indices.map(i => Vector3.FromArray(vertex[i]));
        const outward = Vector3.Dot(Vector3.Cross(b.subtract(a), c.subtract(a)), a) > 0;
        face.push(outward ? indices : indices.reverse());
    };
    [1, 2, 4].forEach((bit, axis) => {
        const [u, v] = [1, 2, 4].filter(other => other !== bit);
        const [i, j] = [0, 1, 2].filter(other => other !== axis);
        for (const side of [0, bit]) addFace([0, u, u + v, v].map(c => (c + side) * 3 + axis));
        for (const c of [0, u, v, u + v]) addFace([c * 3 + i, c * 3 + j, (c + bit) * 3 + j, (c + bit) * 3 + i]);
    });
    corners.forEach((_, c) => addFace([c * 3, c * 3 + 1, c * 3 + 2]));
    const block = MeshBuilder.CreatePolyhedron("block", { custom: { vertex, face }, size: 1 }, scene);

    const mat = new BABYLON.StandardMaterial("block", scene);
    mat.specularColor = new Color3(0.09, 0.09, 0.09);
    mat.specularPower = 24;
    block.material = mat;

    const AROUND = Array.from({ length: 27 }, (_, i) => [i % 3 - 1, Math.floor(i / 3) % 3 - 1, Math.floor(i / 9) - 1]);
    const matrices = [], colors = [];
    const filled = (x, y, z) => blocks.has(`${x},${y},${z}`);
    for (const { x, y, z, color } of blocks.values()) {
        // 斜めも含めた周囲26個がそろっているブロックは見えないので省く。
        if (AROUND.every(([i, j, k]) => filled(x + i, y + j, z + k))) continue;
        matrices.push(CELL, 0, 0, 0, 0, CELL, 0, 0, 0, 0, CELL, 0, x * CELL, y * CELL, z * CELL, 1);
        const tone = 0.97 + 0.05 * Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7));
        const c = Color3.FromHexString(PALETTE[color]).scale(tone);
        colors.push(c.r, c.g, c.b, 1);
    }
    block.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
    block.thinInstanceSetBuffer("color", new Float32Array(colors), 4, true);

    const shadow = new BABYLON.ShadowGenerator(1024, key);
    shadow.usePercentageCloserFiltering = true;
    shadow.bias = 0.004;
    shadow.normalBias = 0.01;
    shadow.darkness = 0.35;
    shadow.addShadowCaster(block);
    block.receiveShadows = true;

    return scene;
};

export default createScene;
