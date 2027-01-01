function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.9, 0.95, 0.98, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2,
        3.3,
        new BABYLON.Vector3(0, 0.18, 0),
        scene
    );
    camera.fov = 0.8;
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2;
    camera.upperRadiusLimit = 14;
    camera.wheelPrecision = 40;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.1, 0.55, -1), scene);
    hemi.intensity = 0.85;
    hemi.groundColor = new BABYLON.Color3(0.82, 0.78, 0.72);
    hemi.specular = new BABYLON.Color3(0.04, 0.04, 0.04);

    const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.15, 0.4, 1), scene);
    key.intensity = 0.5;

    function makeMat(name, hex) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = BABYLON.Color3.FromHexString(hex);
        mat.specularColor = new BABYLON.Color3(0.05, 0.04, 0.04);
        mat.specularPower = 32;
        return mat;
    }

    const faceMat = makeMat("faceMat", "#FFCC4D");
    const orangeMat = makeMat("orangeMat", "#F18F26");
    const eyeMat = makeMat("eyeMat", "#292F33");
    const noseMat = makeMat("noseMat", "#E75A70");
    const mouthMat = makeMat("mouthMat", "#67757F");
    const cheekMat = makeMat("cheekMat", "#FEE7B8");

    const face = BABYLON.MeshBuilder.CreateSphere("face", { diameter: 2, segments: 32 }, scene);
    face.scaling = new BABYLON.Vector3(1.16, 1.02, 0.9);
    face.material = faceMat;

    function makeEar(side) {
        const outer = BABYLON.MeshBuilder.CreateCylinder("earOuter" + side, {
            height: 1.02,
            diameterTop: 0,
            diameterBottom: 0.82,
            tessellation: 3
        }, scene);
        outer.material = orangeMat;
        outer.position = new BABYLON.Vector3(side * 0.62, 0.76, 0.06);
        outer.rotation = new BABYLON.Vector3(0.22, side * 0.2, side * -0.5);

        const inner = BABYLON.MeshBuilder.CreateCylinder("earInner" + side, {
            height: 0.56,
            diameterTop: 0,
            diameterBottom: 0.44,
            tessellation: 3
        }, scene);
        inner.material = faceMat;
        inner.position = new BABYLON.Vector3(side * 0.55, 0.9, -0.16);
        inner.rotation = outer.rotation.clone();
    }
    makeEar(-1);
    makeEar(1);

    function makeStripe(name, x, y, z, rotZ, height) {
        const stripe = BABYLON.MeshBuilder.CreateCylinder(name, {
            height: height,
            diameter: 0.14,
            tessellation: 12
        }, scene);
        stripe.material = orangeMat;
        stripe.position = new BABYLON.Vector3(x, y, z);
        stripe.rotation = new BABYLON.Vector3(0.35, 0, rotZ);
    }
    makeStripe("stripeC", 0, 0.52, -0.8, 0, 0.4);
    makeStripe("stripeL", -0.28, 0.6, -0.74, 0.58, 0.32);
    makeStripe("stripeR", 0.28, 0.6, -0.74, -0.58, 0.32);

    function makeEye(side) {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + side, { diameter: 0.4, segments: 16 }, scene);
        eye.scaling = new BABYLON.Vector3(1.02, 1.14, 0.48);
        eye.position = new BABYLON.Vector3(side * 0.38, 0.07, -0.9);
        eye.material = eyeMat;
    }
    makeEye(-1);
    makeEye(1);

    const nose = BABYLON.MeshBuilder.CreateSphere("nose", { diameter: 0.22, segments: 12 }, scene);
    nose.scaling = new BABYLON.Vector3(1.15, 0.78, 0.7);
    nose.position = new BABYLON.Vector3(0, -0.18, -0.98);
    nose.material = noseMat;

    const mouthPath = [];
    for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const a = Math.PI * (1.22 + 0.56 * t);
        mouthPath.push(new BABYLON.Vector3(
            Math.cos(a) * 0.32,
            -0.24 + Math.sin(a) * 0.12,
            -0.9 - Math.sin(t * Math.PI) * 0.03
        ));
    }
    const mouth = BABYLON.MeshBuilder.CreateTube("mouth", {
        path: mouthPath,
        radius: 0.038,
        tessellation: 10,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    mouth.material = mouthMat;

    function pointAlongY(mesh, direction) {
        const d = direction.normalizeToNew();
        const axis = BABYLON.Vector3.Cross(BABYLON.Vector3.Up(), d);
        const axisLen = axis.length();
        if (axisLen < 1e-6) {
            mesh.rotationQuaternion = d.y > 0
                ? BABYLON.Quaternion.Identity()
                : BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI);
            return;
        }
        const dot = Math.min(1, Math.max(-1, BABYLON.Vector3.Dot(BABYLON.Vector3.Up(), d)));
        mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis.scaleInPlace(1 / axisLen), Math.acos(dot));
    }

    function makeCheek(side) {
        const anchor = new BABYLON.Vector3(side * 0.7, -0.14, -0.78);
        const puff = BABYLON.MeshBuilder.CreateSphere("cheek" + side, { diameter: 0.34, segments: 12 }, scene);
        puff.scaling = new BABYLON.Vector3(1.05, 0.72, 0.5);
        puff.position = anchor.clone();
        puff.material = cheekMat;

        const dirs = [
            new BABYLON.Vector3(side * 1, 0.32, -0.42),
            new BABYLON.Vector3(side * 1, 0.02, -0.32),
            new BABYLON.Vector3(side * 1, -0.3, -0.4)
        ];
        dirs.forEach((dir, i) => {
            const height = 0.34;
            const fur = BABYLON.MeshBuilder.CreateCylinder("fur" + side + i, {
                height: height,
                diameterTop: 0,
                diameterBottom: 0.06,
                tessellation: 6
            }, scene);
            fur.material = cheekMat;
            const d = dir.normalizeToNew();
            fur.position = anchor.add(d.scale(height * 0.45));
            pointAlongY(fur, d);
        });
    }
    makeCheek(-1);
    makeCheek(1);

    return scene;
}
