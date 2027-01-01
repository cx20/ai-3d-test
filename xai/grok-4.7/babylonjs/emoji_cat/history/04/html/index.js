function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.46, 0.58, 0.66, 1);

    const camera = new BABYLON.ArcRotateCamera(
        "cam", Math.PI / 2, 1.42, 5,
        new BABYLON.Vector3(0, 0.32, 0), scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 2.8;
    camera.upperRadiusLimit = 12;
    camera.wheelPrecision = 45;
    camera.panningSensibility = 70;
    camera.minZ = 0.05;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, 0.25), scene);
    hemi.intensity = 0.4;
    hemi.groundColor = new BABYLON.Color3(0.28, 0.22, 0.18);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(0.35, -0.75, -1), scene);
    sun.intensity = 0.9;
    sun.position = new BABYLON.Vector3(-1.5, 3.5, 4);

    const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(-0.6, -0.25, -0.35), scene);
    fill.intensity = 0.28;
    fill.diffuse = new BABYLON.Color3(0.75, 0.82, 0.95);

    const mat = (hex, emit = 0.1) => {
        const m = new BABYLON.StandardMaterial(hex, scene);
        const c = BABYLON.Color3.FromHexString(hex);
        m.diffuseColor = c;
        m.emissiveColor = c.scale(emit);
        m.specularColor = new BABYLON.Color3(0.05, 0.045, 0.04);
        m.specularPower = 24;
        return m;
    };

    const fur = mat("#FFCC4D");
    const stripeMat = mat("#CC7424", 0.06);
    const earInMat = mat("#F4B4C0");
    const eyeMat = mat("#1A120E", 0.02);
    const noseMat = mat("#E8897A", 0.08);
    const mouthMat = mat("#5C3B28", 0.04);
    const whiskerMat = mat("#C4A06A", 0.05);

    const face = BABYLON.MeshBuilder.CreateIcoSphere("face", {
        radius: 1, subdivisions: 1, flat: true
    }, scene);
    face.material = fur;
    face.convertToFlatShadedMesh();

    const cone = (name, height, bottom) => {
        const mesh = BABYLON.MeshBuilder.CreateCylinder(name, {
            height, diameterTop: 0, diameterBottom: bottom, tessellation: 3
        }, scene);
        mesh.convertToFlatShadedMesh();
        return mesh;
    };

    const pointUp = (mesh, from, to) => {
        const dir = to.subtract(from).normalize();
        const axis = BABYLON.Vector3.Cross(BABYLON.Vector3.Up(), dir);
        if (axis.lengthSquared() < 1e-8) {
            mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(
                BABYLON.Axis.X, dir.y > 0 ? 0 : Math.PI
            );
            return;
        }
        axis.normalize();
        const dot = Math.min(1, Math.max(-1, BABYLON.Vector3.Dot(BABYLON.Vector3.Up(), dir)));
        mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis, Math.acos(dot));
    };

    // 三角の耳
    [-1, 1].forEach((side) => {
        const ear = cone("ear" + side, 0.9, 0.76);
        ear.material = fur;
        ear.position.set(side * 0.6, 0.96, 0.06);
        ear.rotation.set(-0.18, Math.PI / 6, side * -0.48);

        const inner = cone("in" + side, 0.5, 0.4);
        inner.material = earInMat;
        inner.parent = ear;
        inner.position.set(0, -0.05, 0.22);
        inner.scaling.set(0.7, 0.6, 0.7);
    });

    // 額の縞
    [
        [-0.2, 0.44, 0.94, 0.5, -0.4],
        [0, 0.55, 0.9, 0, -0.25],
        [0.2, 0.44, 0.94, -0.5, -0.4]
    ].forEach((s, i) => {
        const mark = cone("stripe" + i, 0.34, 0.18);
        mark.material = stripeMat;
        mark.position.set(s[0], s[1], s[2]);
        mark.rotation.set(s[4], Math.PI / 6, s[3]);
    });

    // 黒い目
    [-1, 1].forEach((side) => {
        const eye = BABYLON.MeshBuilder.CreateIcoSphere("eye" + side, {
            radius: 0.15, subdivisions: 1, flat: true
        }, scene);
        eye.convertToFlatShadedMesh();
        eye.material = eyeMat;
        eye.position.set(side * 0.33, 0.1, 1.02);
        eye.scaling.set(0.92, 1.18, 0.72);
        eye.rotation.z = side * -0.12;
    });

    // 小さな鼻
    const nose = cone("nose", 0.16, 0.22);
    nose.material = noseMat;
    nose.position.set(0, -0.08, 1.02);
    nose.rotation.set(-1.05, Math.PI / 6, 0);

    // ω形の口
    const mouthPts = [
        new BABYLON.Vector3(-0.3, -0.16, 1),
        new BABYLON.Vector3(-0.17, -0.38, 1),
        new BABYLON.Vector3(0, -0.18, 1.05),
        new BABYLON.Vector3(0.17, -0.38, 1),
        new BABYLON.Vector3(0.3, -0.16, 1)
    ];
    for (let i = 0; i < mouthPts.length - 1; i++) {
        const a = mouthPts[i];
        const b = mouthPts[i + 1];
        const seg = BABYLON.MeshBuilder.CreateCylinder("mouth" + i, {
            height: BABYLON.Vector3.Distance(a, b),
            diameterTop: 0.065,
            diameterBottom: 0.065,
            tessellation: 3
        }, scene);
        seg.material = mouthMat;
        seg.convertToFlatShadedMesh();
        seg.position = a.add(b).scale(0.5);
        pointUp(seg, a, b);
    }

    // 左右のひげ
    const whisk = [
        { y: 0.06, tipY: 0.28, tipZ: 0.62 },
        { y: -0.06, tipY: -0.04, tipZ: 0.7 },
        { y: -0.18, tipY: -0.38, tipZ: 0.58 }
    ];
    [-1, 1].forEach((side) => {
        whisk.forEach((w, i) => {
            const root = new BABYLON.Vector3(side * 0.72, w.y, 0.74);
            const tip = new BABYLON.Vector3(side * 1.68, w.tipY, w.tipZ);
            const hair = cone("whisk" + side + i, BABYLON.Vector3.Distance(root, tip), 0.04);
            hair.material = whiskerMat;
            hair.position = root.add(tip).scale(0.5);
            pointUp(hair, root, tip);
        });
    });

    return scene;
}
