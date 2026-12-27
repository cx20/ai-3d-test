const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.91, 0.87, 0.80, 1);
    scene.ambientColor = new BABYLON.Color3(0.42, 0.38, 0.34);

    const camera = new BABYLON.ArcRotateCamera(
        "camera", 2.15, 1.08, 2.85,
        new BABYLON.Vector3(0.02, 0.40, 0.02), scene
    );
    camera.attachControl(canvas, true);
    camera.fov = 0.72;
    camera.minZ = 0.04;
    camera.lowerRadiusLimit = 1.8;
    camera.upperRadiusLimit = 8;
    camera.wheelPrecision = 50;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.45;

    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.15, 1, 0.2), scene);
    hemi.intensity = 0.55;
    hemi.diffuse = new BABYLON.Color3(1, 0.96, 0.90);
    hemi.groundColor = new BABYLON.Color3(0.45, 0.36, 0.28);

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.35, -1, 0.42), scene);
    sun.position = new BABYLON.Vector3(2.4, 5.5, -2.2);
    sun.intensity = 0.85;
    sun.diffuse = new BABYLON.Color3(1, 0.93, 0.82);

    const fill = new BABYLON.DirectionalLight("fill", new BABYLON.Vector3(0.5, -0.3, -0.6), scene);
    fill.intensity = 0.22;
    fill.diffuse = new BABYLON.Color3(0.75, 0.82, 0.95);

    const shadows = new BABYLON.ShadowGenerator(1024, sun);
    shadows.usePercentageCloserFiltering = true;
    shadows.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
    shadows.bias = 0.0015;
    shadows.normalBias = 0.018;
    sun.shadowMinZ = 0.2;
    sun.shadowMaxZ = 12;

    const rnd = (function (a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    })(20261226);

    function mat(name, hex, spec) {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.diffuseColor = BABYLON.Color3.FromHexString(hex);
        m.specularColor = new BABYLON.Color3(spec, spec, spec);
        m.ambientColor = m.diffuseColor.scale(0.62);
        return m;
    }

    const cream = mat("cream", "#F3E6D6", 0.03);
    const white = mat("white", "#F7F1EA", 0.04);
    const orange = mat("orange", "#E08A3A", 0.03);
    const black = mat("black", "#2C2623", 0.05);
    const pink = mat("pink", "#E7A3AB", 0.06);
    const innerEar = mat("innerEar", "#F0B7AE", 0.04);
    const whiskerMat = mat("whisker", "#E7E0D8", 0.02);
    const eyeLine = mat("eyeLine", "#1A1614", 0.02);
    const basketMat = mat("basket", "#C4A36A", 0.04);
    const basketDark = mat("basketDark", "#A67C49", 0.03);
    const liner = mat("liner", "#E7D3B0", 0.02);
    const floorMat = mat("floor", "#D8C7AE", 0.02);
    const cloth = mat("cloth", "#8C6A62", 0.02);

    function cast(mesh) {
        shadows.addShadowCaster(mesh, true);
        return mesh;
    }

    const floor = BABYLON.MeshBuilder.CreateCylinder("floor", {
        height: 0.04, diameterTop: 6.2, diameterBottom: 6.2, tessellation: 48
    }, scene);
    floor.position.y = -0.02;
    floor.material = floorMat;
    floor.receiveShadows = true;

    const contact = BABYLON.MeshBuilder.CreateCylinder("contact", {
        height: 0.008, diameterTop: 1.55, diameterBottom: 1.55, tessellation: 32
    }, scene);
    contact.position.y = 0.004;
    contact.material = mat("contact", "#B7A48C", 0.01);

    const cat = new BABYLON.TransformNode("cat", scene);
    const torsoPivot = new BABYLON.TransformNode("torsoPivot", scene);
    torsoPivot.parent = cat;
    torsoPivot.position.set(0.02, 0.34, 0.0);

    function sphere(name, d, parent, x, y, z, sx, sy, sz, material) {
        const mesh = cast(BABYLON.MeshBuilder.CreateSphere(name, { diameter: d, segments: 16 }, scene));
        mesh.parent = parent;
        mesh.position.set(x, y, z);
        mesh.scaling.set(sx, sy, sz);
        mesh.material = material;
        return mesh;
    }

    sphere("haunch", 0.62, torsoPivot, -0.28, -0.02, -0.02, 1.05, 0.82, 0.92, orange);
    sphere("torso", 0.70, torsoPivot, 0.02, 0.0, 0.02, 1.15, 0.72, 0.95, cream);
    sphere("chest", 0.42, torsoPivot, 0.30, -0.02, 0.10, 1.05, 0.78, 0.92, white);
    sphere("backPatch", 0.34, torsoPivot, -0.08, 0.10, -0.08, 1.1, 0.55, 0.85, orange);
    sphere("blackPatch", 0.26, torsoPivot, -0.22, 0.06, 0.10, 1.0, 0.6, 0.8, black);

    function furCoat(parent, cx, cy, cz, sx, sy, sz, rotY, count, len) {
        const c = Math.cos(rotY), s = Math.sin(rotY);
        for (let i = 0; i < count; i++) {
            const theta = rnd() * Math.PI * 2;
            const phi = Math.acos(1 - rnd() * 1.35);
            const dir = new BABYLON.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            );
            if (dir.y < -0.05) continue;
            const lx = dir.x * sx, ly = dir.y * sy, lz = dir.z * sz;
            const wx = c * lx + s * lz;
            const wz = -s * lx + c * lz;
            const h = len * (0.65 + rnd() * 0.7);
            const fur = cast(BABYLON.MeshBuilder.CreateCylinder("fur" + i, {
                height: h, diameterTop: 0, diameterBottom: 0.010 + rnd() * 0.008, tessellation: 4
            }, scene));
            fur.parent = parent;
            const n = Math.sin(wx * 8.2 + wz * 5.1) * Math.cos(wz * 6.4 - ly * 3.2);
            fur.material = n > 0.28 ? orange : n < -0.32 ? black : (ly < 0.02 ? white : cream);
            const outward = new BABYLON.Vector3(wx, ly, wz);
            const nl = outward.length() || 1;
            outward.scaleInPlace(1 / nl);
            fur.position.set(cx + wx + outward.x * h * 0.45, cy + ly + outward.y * h * 0.45, cz + wz + outward.z * h * 0.45);
            const axis = BABYLON.Vector3.Cross(BABYLON.Axis.Y, outward);
            const al = axis.length();
            if (al < 1e-4) {
                fur.rotation.x = outward.y < 0 ? Math.PI : 0;
            } else {
                axis.scaleInPlace(1 / al);
                const ang = Math.acos(Math.max(-1, Math.min(1, outward.y)));
                fur.rotationQuaternion = BABYLON.Quaternion.RotationAxis(axis, ang);
            }
        }
    }
    furCoat(torsoPivot, 0.0, 0.02, 0.0, 0.40, 0.24, 0.32, 0.15, 90, 0.055);
    furCoat(torsoPivot, -0.26, 0.02, -0.02, 0.30, 0.22, 0.26, 0.1, 40, 0.05);

    const head = new BABYLON.TransformNode("head", scene);
    head.parent = cat;
    head.position.set(0.40, 0.40, 0.20);
    head.rotation.set(0.42, 0.55, 0.22);

    sphere("skull", 0.34, head, 0, 0, 0, 1.05, 0.96, 1.02, cream);
    sphere("cheekL", 0.16, head, -0.08, -0.04, 0.08, 1, 0.85, 1, white);
    sphere("cheekR", 0.16, head, 0.08, -0.04, 0.08, 1, 0.85, 1, white);
    sphere("muzzle", 0.14, head, 0, -0.05, 0.13, 1.15, 0.72, 0.85, white);
    sphere("browPatch", 0.12, head, -0.07, 0.06, 0.08, 1, 0.7, 0.8, orange);
    sphere("earPatch", 0.08, head, 0.09, 0.08, 0.0, 1, 0.8, 0.8, black);

    function ear(name, x, color) {
        const e = cast(BABYLON.MeshBuilder.CreateCylinder(name, {
            height: 0.16, diameterTop: 0, diameterBottom: 0.11, tessellation: 10
        }, scene));
        e.parent = head;
        e.position.set(x, 0.14, -0.02);
        e.rotation.set(-0.25, 0, x > 0 ? -0.35 : 0.35);
        e.material = color;
        const inn = cast(BABYLON.MeshBuilder.CreateCylinder(name + "In", {
            height: 0.09, diameterTop: 0, diameterBottom: 0.055, tessellation: 8
        }, scene));
        inn.parent = e;
        inn.position.y = -0.02;
        inn.material = innerEar;
    }
    ear("earL", -0.09, orange);
    ear("earR", 0.09, black);

    function closedEye(name, x) {
        const lid = cast(BABYLON.MeshBuilder.CreateSphere(name, { diameter: 0.055, segments: 8 }, scene));
        lid.parent = head;
        lid.position.set(x, 0.025, 0.145);
        lid.scaling.set(1.35, 0.28, 0.45);
        lid.rotation.z = x > 0 ? -0.3 : 0.3;
        lid.material = cream;
        const line = cast(BABYLON.MeshBuilder.CreateCylinder(name + "Line", {
            height: 0.07, diameterTop: 0.006, diameterBottom: 0.006, tessellation: 6
        }, scene));
        line.parent = head;
        line.position.set(x, 0.02, 0.162);
        line.rotation.z = Math.PI / 2 + (x > 0 ? -0.25 : 0.25);
        line.material = eyeLine;
    }
    closedEye("eyeL", -0.055);
    closedEye("eyeR", 0.055);

    const nose = cast(BABYLON.MeshBuilder.CreateCylinder("nose", {
        height: 0.032, diameterTop: 0, diameterBottom: 0.04, tessellation: 8
    }, scene));
    nose.parent = head;
    nose.position.set(0, -0.03, 0.175);
    nose.rotation.x = Math.PI / 2;
    nose.material = pink;

    const whiskers = [];
    [-1, 1].forEach(function (side) {
        [-0.22, 0, 0.18].forEach(function (pitch, k) {
            const w = cast(BABYLON.MeshBuilder.CreateCylinder("w" + side + k, {
                height: 0.28, diameterTop: 0.003, diameterBottom: 0.004, tessellation: 4
            }, scene));
            w.parent = head;
            w.position.set(side * 0.07, -0.045, 0.15);
            w.rotation.z = side * (Math.PI / 2 - 0.15);
            w.rotation.y = side * (0.35 + k * 0.18);
            w.rotation.x = pitch;
            w.material = whiskerMat;
            whiskers.push(w);
        });
    });

    sphere("pawL", 0.16, cat, 0.30, 0.16, 0.34, 1.15, 0.55, 0.85, white);
    sphere("pawR", 0.15, cat, 0.46, 0.15, 0.30, 1.1, 0.5, 0.8, white);
    sphere("hind", 0.18, cat, -0.42, 0.16, 0.12, 1.0, 0.5, 0.85, orange);

    const tail = new BABYLON.TransformNode("tail", scene);
    tail.parent = cat;
    const tailSeg = [];
    for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const ang = -0.6 + t * 2.55;
        const rad = 0.50 - t * 0.06;
        const seg = sphere(
            "tail" + i, 0.20 - t * 0.012, tail,
            Math.cos(ang) * rad - 0.05,
            0.22 + Math.sin(t * Math.PI) * 0.07,
            Math.sin(ang) * rad * 0.72 + 0.02,
            1, 0.82, 1,
            t > 0.72 ? black : (i % 3 === 0 ? orange : cream)
        );
        tailSeg.push(seg);
    }

    const basket = new BABYLON.TransformNode("basket", scene);
    const base = cast(BABYLON.MeshBuilder.CreateCylinder("base", {
        height: 0.06, diameterTop: 1.28, diameterBottom: 1.18, tessellation: 28
    }, scene));
    base.parent = basket;
    base.position.y = 0.04;
    base.material = basketDark;
    base.receiveShadows = true;

    const pad = BABYLON.MeshBuilder.CreateCylinder("pad", {
        height: 0.05, diameterTop: 1.12, diameterBottom: 1.12, tessellation: 24
    }, scene);
    pad.parent = basket;
    pad.position.y = 0.09;
    pad.material = liner;

    const stakes = 26;
    for (let i = 0; i < stakes; i++) {
        const a = (i / stakes) * Math.PI * 2;
        const stake = cast(BABYLON.MeshBuilder.CreateBox("stake" + i, {
            width: 0.035, height: 0.40, depth: 0.018
        }, scene));
        stake.parent = basket;
        const rad = 0.60 + (i % 2) * 0.012;
        stake.position.set(Math.cos(a) * rad, 0.24, Math.sin(a) * rad);
        stake.rotation.y = -a;
        stake.material = i % 2 ? basketMat : basketDark;
    }
    for (let r = 0; r < 6; r++) {
        const ring = cast(BABYLON.MeshBuilder.CreateTorus("ring" + r, {
            diameter: 1.24 + (r % 2) * 0.015, thickness: 0.022, tessellation: 40
        }, scene));
        ring.parent = basket;
        ring.position.y = 0.12 + r * 0.048;
        ring.material = r % 2 ? basketDark : basketMat;
        ring.receiveShadows = true;
    }
    const rim = cast(BABYLON.MeshBuilder.CreateTorus("rim", {
        diameter: 1.30, thickness: 0.038, tessellation: 36
    }, scene));
    rim.parent = basket;
    rim.position.y = 0.42;
    rim.material = basketDark;

    const fold = cast(BABYLON.MeshBuilder.CreateBox("fold", {
        width: 0.55, height: 0.012, depth: 0.22
    }, scene));
    fold.parent = basket;
    fold.position.set(-0.15, 0.12, -0.28);
    fold.rotation.y = 0.4;
    fold.material = cloth;

    let time = 0;
    scene.registerBeforeRender(function () {
        const dt = scene.getEngine().getDeltaTime() * 0.001;
        time += dt;
        const breath = Math.sin(time * Math.PI * 2 * 0.27);
        torsoPivot.scaling.y = 1 + breath * 0.028;
        torsoPivot.scaling.x = 1 + breath * 0.012;
        torsoPivot.position.y = 0.34 + breath * 0.006;
        head.position.y = 0.40 + breath * 0.004;
        const sway = Math.sin(time * 0.7) * 0.015;
        for (let i = 0; i < whiskers.length; i++) {
            whiskers[i].rotation.x += 0;
            whiskers[i].addRotation = undefined;
        }
        whiskers.forEach(function (w, i) {
            const base = [-0.22, 0, 0.18][i % 3];
            w.rotation.x = base + sway * (i % 2 ? 1 : -1);
        });
    });

    return scene;
};
