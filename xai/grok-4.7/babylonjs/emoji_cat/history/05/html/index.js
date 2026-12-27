const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.96, 0.94, 0.90, 1);
    scene.ambientColor = new BABYLON.Color3(0.38, 0.32, 0.24);

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        -Math.PI / 2,
        Math.PI / 2,
        7.3,
        new BABYLON.Vector3(0, 0.22, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.78;
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 18;
    camera.wheelPrecision = 40;
    camera.minZ = 0.05;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0.35), scene);
    hemi.intensity = 0.78;
    hemi.diffuse = new BABYLON.Color3(1, 0.98, 0.94);
    hemi.groundColor = new BABYLON.Color3(0.48, 0.34, 0.22);
    const key = new BABYLON.DirectionalLight("key", new BABYLON.Vector3(0.12, -0.4, -1), scene);
    key.intensity = 0.62;

    const mat = function (name, hex, spec) {
        const m = new BABYLON.StandardMaterial(name, scene);
        const c = BABYLON.Color3.FromHexString(hex);
        m.diffuseColor = c;
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        m.specularPower = 28;
        m.emissiveColor = c.scale(0.08);
        return m;
    };
    const yarn = mat("yarn", "#FFCC4D", 0.06);
    const yarnDeep = mat("yarnDeep", "#F0B429", 0.05);
    const innerEarMat = mat("innerEar", "#F0997B", 0.05);
    const stripeMat = mat("stripe", "#C47A32", 0.04);
    const eyeMat = mat("eye", "#1A1A1A", 0.55);
    eyeMat.specularPower = 48;
    const noseMat = mat("nose", "#E8884A", 0.08);
    const ink = mat("ink", "#6A4A32", 0.04);
    const glintMat = mat("glint", "#FFF8EC", 0.2);
    glintMat.emissiveColor = new BABYLON.Color3(0.35, 0.33, 0.28);

    const FACE_R = 1.46;
    const face = BABYLON.MeshBuilder.CreateSphere("face", { diameter: FACE_R * 2, segments: 24 }, scene);
    face.material = yarn;

    const alignY = function (normal) {
        const q = new BABYLON.Quaternion();
        if (BABYLON.Vector3.Dot(BABYLON.Axis.Y, normal) < -0.999) {
            BABYLON.Quaternion.RotationAxisToRef(BABYLON.Axis.X, Math.PI, q);
            return q;
        }
        BABYLON.Quaternion.FromUnitVectorsToRef(BABYLON.Axis.Y, normal, q);
        return q;
    };

    const bump = BABYLON.MeshBuilder.CreateSphere("bump", { diameter: 0.24, segments: 6 }, scene);
    bump.material = yarn;
    bump.isVisible = false;
    const bumpDeep = bump.clone("bumpDeep");
    bumpDeep.material = yarnDeep;
    bumpDeep.isVisible = false;

    const lat0 = -1.08;
    const lat1 = 1.22;
    const dLat = 0.135;
    let row = 0;
    for (let lat = lat0; lat <= lat1; lat += dLat) {
        const ring = Math.cos(lat) * FACE_R;
        const y = Math.sin(lat) * FACE_R;
        const count = Math.max(7, Math.round((Math.PI * 2 * Math.max(ring, 0.18)) / 0.195));
        const phase = (row % 2) * Math.PI / count;
        const proto = row % 2 === 0 ? bump : bumpDeep;
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + phase;
            const n = new BABYLON.Vector3(Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat));
            n.normalize();
            const inst = proto.createInstance("st" + row + "_" + i);
            const lift = 0.105 + 0.012 * Math.sin(row * 9.1 + i * 3.7);
            inst.position = n.scale(FACE_R + lift);
            inst.rotationQuaternion = alignY(n);
            const s = 0.94 + ((row + i) % 4) * 0.035;
            inst.scaling = new BABYLON.Vector3(s, 0.58 * s, s);
        }
        row++;
    }

    const frontOf = function (dir) {
        const ref = Math.abs(dir.y) > 0.92 ? BABYLON.Axis.Z : BABYLON.Axis.Y;
        const side = BABYLON.Vector3.Cross(ref, dir).normalize();
        const front = BABYLON.Vector3.Cross(dir, side).normalize();
        if (front.z < 0) {
            front.scaleInPlace(-1);
        }
        return front;
    };

    const addEar = function (side) {
        const dir = new BABYLON.Vector3(side * 0.58, 1.02, 0.02).normalize();
        const ear = BABYLON.MeshBuilder.CreateCylinder("ear" + side, {
            height: 1.02,
            diameterTop: 0,
            diameterBottom: 0.78,
            tessellation: 3
        }, scene);
        ear.material = yarn;
        ear.position = dir.scale(FACE_R + 0.46);
        const spin = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.Y, side > 0 ? 0.55 : 2.6);
        ear.rotationQuaternion = alignY(dir).multiply(spin);

        const inner = BABYLON.MeshBuilder.CreateCylinder("innerEar" + side, {
            height: 0.58,
            diameterTop: 0,
            diameterBottom: 0.40,
            tessellation: 3
        }, scene);
        inner.material = innerEarMat;
        inner.rotationQuaternion = ear.rotationQuaternion.clone();
        inner.position = ear.position.add(dir.scale(-0.06)).add(frontOf(dir).scale(0.16));
    };
    addEar(-1);
    addEar(1);

    const onFace = function (x, y, lift) {
        const v = new BABYLON.Vector3(x, y, 1.25);
        return v.normalize().scale(1.78 + (lift || 0));
    };

    const stripe = function (name, x, y0, y1) {
        const path = [];
        for (let i = 0; i <= 7; i++) {
            const t = i / 7;
            path.push(onFace(x, y0 + (y1 - y0) * t, 0.02));
        }
        const tube = BABYLON.MeshBuilder.CreateTube(name, {
            path: path,
            radius: 0.048,
            tessellation: 6,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        tube.material = stripeMat;
    };
    stripe("stripeL", -0.24, 0.42, 0.78);
    stripe("stripeC", 0, 0.36, 0.92);
    stripe("stripeR", 0.24, 0.42, 0.78);

    const addEye = function (side) {
        const eye = BABYLON.MeshBuilder.CreateSphere("eye" + side, { diameter: 0.40, segments: 12 }, scene);
        eye.material = eyeMat;
        eye.position = onFace(side * 0.40, 0.12, 0.06);
        const g = BABYLON.MeshBuilder.CreateSphere("glint" + side, { diameter: 0.09, segments: 6 }, scene);
        g.material = glintMat;
        g.position = eye.position.add(new BABYLON.Vector3(side * -0.07, 0.09, 0.14));
    };
    addEye(-1);
    addEye(1);

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.16,
        diameterTop: 0,
        diameterBottom: 0.30,
        tessellation: 3
    }, scene);
    nose.material = noseMat;
    nose.position = onFace(0, -0.08, 0.08);
    const noseSpin = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.Y, Math.PI);
    const noseFlip = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.X, Math.PI);
    nose.rotationQuaternion = alignY(nose.position.normalize()).multiply(noseFlip).multiply(noseSpin);

    const mouthPath = [];
    for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const x = (t - 0.5) * 0.62;
        const wave = Math.cos(t * Math.PI * 4);
        const y = -0.40 + wave * 0.075 - 0.02 * Math.sin(t * Math.PI);
        mouthPath.push(onFace(x, y, 0.05));
    }
    const mouth = BABYLON.MeshBuilder.CreateTube("mouth", {
        path: mouthPath,
        radius: 0.032,
        tessellation: 6,
        cap: BABYLON.Mesh.CAP_ALL
    }, scene);
    mouth.material = ink;

    const whisker = function (name, side, y, tilt) {
        const root = onFace(side * 0.62, y, 0.08);
        const mid = new BABYLON.Vector3(side * 1.35, y + tilt * 0.12, 1.48);
        const tip = new BABYLON.Vector3(side * 2.22, y + tilt * 0.38, 1.28);
        const w = BABYLON.MeshBuilder.CreateTube(name, {
            path: [root, mid, tip],
            radius: 0.022,
            tessellation: 5,
            cap: BABYLON.Mesh.CAP_ALL
        }, scene);
        w.material = ink;
        const knot = BABYLON.MeshBuilder.CreateSphere(name + "k", { diameter: 0.07, segments: 5 }, scene);
        knot.material = ink;
        knot.position = root;
    };
    whisker("wL0", -1, -0.02, 1);
    whisker("wL1", -1, -0.16, 0);
    whisker("wL2", -1, -0.30, -1);
    whisker("wR0", 1, -0.02, 1);
    whisker("wR1", 1, -0.16, 0);
    whisker("wR2", 1, -0.30, -1);

    return scene;
};
