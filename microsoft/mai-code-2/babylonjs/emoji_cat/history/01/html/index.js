function createScene() {
    /*
      🐱を認識した特徴:
      ・顔全体：丸みのある黄金色の猫顔。左右対称で、ほおと顎をややふくらませる。
      ・耳：頭上にある三角形の2枚の耳。外側は黄金色、内側は薄い桃色。
      ・目：黒い縦長の楕円形。小さな白いハイライトで柔らかな表情を出す。
      ・鼻：顔の中央下方にある小さな桃色の逆三角形。
      ・口：鼻から左右へ分かれ、下向きの丸い「ω」型に近い線。
      ・ほお：左右の淡いクリーム色の丸い口元。輪郭は顔より明るい。
      ・ひげ：左右3本ずつの暗褐色の細い線。耳の先とひげを含めて画面内に収める。
      ・質感：完全な平面ではなく、球や円錐を組み合わせた滑らかで立体的な造形。
    */

    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.88, 0.94, 0.98, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        0,
        0,
        9.4,
        new BABYLON.Vector3(0, 0.15, 0),
        scene
    );
    camera.fov = 0.72;
    camera.lowerRadiusLimit = 6.5;
    camera.upperRadiusLimit = 14;
    camera.minBeta = 0.15;
    camera.maxBeta = Math.PI - 0.15;
    camera.panningSensibility = 0;
    camera.wheelPrecision = 45;
    camera.attachControl(canvas, true);

    const hemisphere = new BABYLON.HemisphericLight(
        "softSky",
        new BABYLON.Vector3(0, 1, 0),
        scene
    );
    hemisphere.intensity = 1.15;
    hemisphere.groundColor = new BABYLON.Color3(0.38, 0.20, 0.10);
    hemisphere.diffuse = new BABYLON.Color3(1.0, 0.91, 0.78);

    const key = new BABYLON.DirectionalLight(
        "key",
        new BABYLON.Vector3(-0.45, -0.7, -1),
        scene
    );
    key.intensity = 1.35;
    key.diffuse = new BABYLON.Color3(1.0, 0.88, 0.68);

    const fill = new BABYLON.DirectionalLight(
        "fill",
        new BABYLON.Vector3(0.7, -0.2, -1),
        scene
    );
    fill.intensity = 0.45;
    fill.diffuse = new BABYLON.Color3(0.75, 0.85, 1.0);

    const material = (name, color, specular) => {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = color;
        mat.specularColor = specular || new BABYLON.Color3(0.25, 0.18, 0.10);
        mat.specularPower = 36;
        mat.emissiveColor = color.scale(0.035);
        mat.backFaceCulling = false;
        return mat;
    };

    const gold = material(
        "gold fur",
        new BABYLON.Color3(1.0, 0.66, 0.18)
    );
    const goldLight = material(
        "light gold",
        new BABYLON.Color3(1.0, 0.76, 0.31)
    );
    const earPink = material(
        "ear pink",
        new BABYLON.Color3(1.0, 0.43, 0.53),
        new BABYLON.Color3(0.18, 0.10, 0.12)
    );
    const cream = material(
        "cream muzzle",
        new BABYLON.Color3(1.0, 0.83, 0.58)
    );
    const dark = material(
        "dark eyes and whiskers",
        new BABYLON.Color3(0.075, 0.045, 0.025),
        new BABYLON.Color3(0.12, 0.10, 0.08)
    );
    const nosePink = material(
        "pink nose",
        new BABYLON.Color3(0.93, 0.31, 0.38),
        new BABYLON.Color3(0.35, 0.18, 0.18)
    );
    const white = material(
        "eye highlights",
        new BABYLON.Color3(1.0, 1.0, 1.0),
        new BABYLON.Color3(0.8, 0.8, 0.8)
    );

    const sphere = (name, position, scale, mat, segments) => {
        const mesh = BABYLON.MeshBuilder.CreateSphere(
            name,
            { diameter: 2, segments: segments || 40 },
            scene
        );
        mesh.position.copyFrom(position);
        mesh.scaling.copyFrom(scale);
        mesh.material = mat;
        return mesh;
    };

    const line = (name, start, end, radius, mat) => {
        const direction = end.subtract(start);
        const mesh = BABYLON.MeshBuilder.CreateCylinder(
            name,
            {
                height: direction.length(),
                diameter: radius * 2,
                tessellation: 16
            },
            scene
        );
        mesh.position = start.add(end).scale(0.5);
        mesh.rotationQuaternion = new BABYLON.Quaternion();
        BABYLON.Quaternion.FromUnitVectorsToRef(
            BABYLON.Axis.Y,
            direction.normalize(),
            mesh.rotationQuaternion
        );
        mesh.material = mat;
        return mesh;
    };

    const tube = (name, points, radius, mat) => {
        const mesh = BABYLON.MeshBuilder.CreateTube(
            name,
            {
                path: points,
                radius,
                tessellation: 20,
                cap: BABYLON.Mesh.CAP_ALL
            },
            scene
        );
        mesh.material = mat;
        return mesh;
    };

    // 柔らかな顔の土台。
    sphere(
        "head",
        new BABYLON.Vector3(0, -0.12, 0),
        new BABYLON.Vector3(2.08, 1.83, 1.16),
        gold
    );

    // 額と輪郭にわずかな量感を足す。
    sphere(
        "left brow volume",
        new BABYLON.Vector3(-0.72, 0.94, 0.77),
        new BABYLON.Vector3(0.72, 0.48, 0.30),
        goldLight
    );
    sphere(
        "right brow volume",
        new BABYLON.Vector3(0.72, 0.94, 0.77),
        new BABYLON.Vector3(0.72, 0.48, 0.30),
        goldLight
    );

    // 三角錐の輪郭が猫の耳に見えるよう、底面を三角形にする。
    const createEar = (side) => {
        const lean = -side * 0.20;

        const outer = BABYLON.MeshBuilder.CreateCylinder(
            side < 0 ? "left ear" : "right ear",
            {
                diameterTop: 0,
                diameterBottom: 1.82,
                height: 2.15,
                tessellation: 3,
                subdivisions: 1
            },
            scene
        );
        outer.position = new BABYLON.Vector3(side * 1.34, 1.73, -0.23);
        outer.rotation.z = lean;
        outer.rotation.y = side * 0.18;
        outer.material = gold;

        const inner = BABYLON.MeshBuilder.CreateCylinder(
            side < 0 ? "left inner ear" : "right inner ear",
            {
                diameterTop: 0,
                diameterBottom: 1.12,
                height: 1.43,
                tessellation: 3,
                subdivisions: 1
            },
            scene
        );
        inner.position = new BABYLON.Vector3(
            side * 1.40,
            1.75,
            0.58
        );
        inner.rotation.z = lean;
        inner.rotation.y = side * 0.18;
        inner.material = earPink;
    };

    createEar(-1);
    createEar(1);

    // 左右の目。黒い楕円に白い反射を一粒ずつ置く。
    for (const side of [-1, 1]) {
        sphere(
            side < 0 ? "left eye" : "right eye",
            new BABYLON.Vector3(side * 0.72, 0.27, 1.08),
            new BABYLON.Vector3(0.235, 0.36, 0.18),
            dark
        );
        sphere(
            side < 0 ? "left eye glint" : "right eye glint",
            new BABYLON.Vector3(side * 0.66, 0.43, 1.235),
            new BABYLON.Vector3(0.070, 0.090, 0.040),
            white,
            20
        );
    }

    // ふっくらしたクリーム色の口元。
    sphere(
        "left muzzle",
        new BABYLON.Vector3(-0.43, -0.62, 1.04),
        new BABYLON.Vector3(0.64, 0.45, 0.25),
        cream
    );
    sphere(
        "right muzzle",
        new BABYLON.Vector3(0.43, -0.62, 1.04),
        new BABYLON.Vector3(0.64, 0.45, 0.25),
        cream
    );

    // 小さな下向きの三角形の鼻。
    const nose = BABYLON.MeshBuilder.CreateCylinder(
        "nose",
        {
            diameterTop: 0,
            diameterBottom: 0.53,
            height: 0.42,
            tessellation: 3,
            subdivisions: 1
        },
        scene
    );
    nose.position = new BABYLON.Vector3(0, -0.45, 1.37);
    nose.rotation.z = Math.PI;
    nose.rotation.y = Math.PI / 6;
    nose.material = nosePink;

    // 鼻から左右に広がる、絵文字らしい丸い口。
    line(
        "nose bridge",
        new BABYLON.Vector3(0, -0.53, 1.40),
        new BABYLON.Vector3(0, -0.75, 1.39),
        0.035,
        dark
    );

    for (const side of [-1, 1]) {
        const points = [
            new BABYLON.Vector3(0, -0.73, 1.39),
            new BABYLON.Vector3(side * 0.10, -0.86, 1.41),
            new BABYLON.Vector3(side * 0.23, -0.91, 1.39),
            new BABYLON.Vector3(side * 0.38, -0.88, 1.35),
            new BABYLON.Vector3(side * 0.50, -0.78, 1.31)
        ];
        tube(
            side < 0 ? "left smile" : "right smile",
            points,
            0.035,
            dark
        );
    }

    // 左右3本ずつ、少し外へ開くひげ。
    const whiskers = [
        [-1, 1.35, 2.18, -0.10],
        [-1, 1.27, 2.35, 0.00],
        [-1, 1.17, 2.12, 0.10],
        [1, 1.35, 2.18, -0.10],
        [1, 1.27, 2.35, 0.00],
        [1, 1.17, 2.12, 0.10]
    ];

    for (const item of whiskers) {
        const side = item[0];
        const startX = item[1] * 0.72 * side;
        const startY = item[2] === 2.18 ? -0.35 :
                      item[2] === 2.35 ? -0.61 : -0.87;
        const endY = startY + item[3] * 3.0;
        line(
            "whisker",
            new BABYLON.Vector3(startX, startY, 0.98),
            new BABYLON.Vector3(side * 3.05, endY, 0.42),
            0.031,
            dark
        );
    }

    return scene;
}
