function createScene() {
    var scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.73, 0.88, 0.97, 1);

    var camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI / 2,
        1.42,
        10,
        new BABYLON.Vector3(0, 3.3, 0),
        scene
    );
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 7.2;
    camera.upperRadiusLimit = 15;
    camera.wheelPrecision = 35;
    camera.panningSensibility = 0;
    camera.minZ = 0.1;

    var skyLight = new BABYLON.HemisphericLight(
        "skyLight",
        new BABYLON.Vector3(0, 1, 0),
        scene
    );
    skyLight.intensity = 0.9;
    skyLight.groundColor = new BABYLON.Color3(0.48, 0.60, 0.72);

    var keyLight = new BABYLON.DirectionalLight(
        "keyLight",
        new BABYLON.Vector3(-0.7, -1.3, 0.6),
        scene
    );
    keyLight.position = new BABYLON.Vector3(6, 10, -5);
    keyLight.intensity = 1.8;

    var fillLight = new BABYLON.PointLight(
        "fillLight",
        new BABYLON.Vector3(3, 5, 6),
        scene
    );
    fillLight.diffuse = new BABYLON.Color3(0.75, 0.86, 1);
    fillLight.intensity = 12;
    fillLight.range = 18;

    var shadows = new BABYLON.ShadowGenerator(1024, keyLight);
    shadows.useBlurExponentialShadowMap = true;
    shadows.blurKernel = 32;
    shadows.bias = 0.0004;

    function material(name, color, specular) {
        var mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = color;
        mat.specularColor = specular || new BABYLON.Color3(0.15, 0.15, 0.15);
        mat.specularPower = 36;
        return mat;
    }

    var snow = material(
        "snow",
        new BABYLON.Color3(0.96, 0.985, 1),
        new BABYLON.Color3(0.35, 0.4, 0.45)
    );
    var shadedSnow = material(
        "shadedSnow",
        new BABYLON.Color3(0.82, 0.91, 0.97),
        new BABYLON.Color3(0.28, 0.32, 0.36)
    );
    var coal = material(
        "coal",
        new BABYLON.Color3(0.035, 0.045, 0.055),
        new BABYLON.Color3(0.35, 0.4, 0.45)
    );
    var carrot = material(
        "carrot",
        new BABYLON.Color3(0.95, 0.34, 0.045),
        new BABYLON.Color3(0.35, 0.18, 0.06)
    );
    var wood = material(
        "wood",
        new BABYLON.Color3(0.28, 0.12, 0.045),
        new BABYLON.Color3(0.12, 0.08, 0.04)
    );
    var red = material(
        "scarf",
        new BABYLON.Color3(0.72, 0.035, 0.065),
        new BABYLON.Color3(0.45, 0.18, 0.2)
    );
    var cream = material(
        "cream",
        new BABYLON.Color3(0.93, 0.79, 0.46),
        new BABYLON.Color3(0.35, 0.28, 0.15)
    );
    var hatMat = material(
        "hat",
        new BABYLON.Color3(0.055, 0.12, 0.16),
        new BABYLON.Color3(0.3, 0.38, 0.45)
    );

    var ground = BABYLON.MeshBuilder.CreateGround(
        "ground",
        { width: 200, height: 200 },
        scene
    );
    ground.material = shadedSnow;
    ground.receiveShadows = true;

    function sphere(name, diameter, position, scaling, mat) {
        var mesh = BABYLON.MeshBuilder.CreateSphere(
            name,
            { diameter: diameter, segments: 36 },
            scene
        );
        mesh.position.copyFrom(position);
        if (scaling) {
            mesh.scaling.copyFrom(scaling);
        }
        mesh.material = mat || snow;
        shadows.addShadowCaster(mesh);
        mesh.receiveShadows = true;
        return mesh;
    }

    function cylinderBetween(name, start, end, radius, mat) {
        var direction = end.subtract(start);
        var length = direction.length();
        var mesh = BABYLON.MeshBuilder.CreateCylinder(
            name,
            {
                height: length,
                diameter: radius * 2,
                tessellation: 16
            },
            scene
        );
        mesh.position = start.add(end).scale(0.5);
        mesh.material = mat;

        var normalized = direction.normalize();
        var axis = BABYLON.Vector3.Cross(BABYLON.Vector3.Up(), normalized);
        var axisLength = axis.length();
        if (axisLength > 0.0001) {
            axis.scaleInPlace(1 / axisLength);
            mesh.rotationQuaternion = BABYLON.Quaternion.RotationAxis(
                axis,
                Math.acos(BABYLON.Vector3.Dot(BABYLON.Vector3.Up(), normalized))
            );
        }

        shadows.addShadowCaster(mesh);
        mesh.receiveShadows = true;
        return mesh;
    }

    sphere(
        "bottomSnowball",
        3.05,
        new BABYLON.Vector3(0, 1.48, 0),
        new BABYLON.Vector3(1.08, 0.98, 1),
        snow
    );
    sphere(
        "middleSnowball",
        2.38,
        new BABYLON.Vector3(0, 3.5, 0),
        new BABYLON.Vector3(1, 1.05, 0.96),
        snow
    );
    sphere(
        "head",
        1.78,
        new BABYLON.Vector3(0, 5.14, 0),
        new BABYLON.Vector3(1, 1.04, 0.98),
        snow
    );

    var scarf = BABYLON.MeshBuilder.CreateTorus(
        "scarf",
        {
            diameter: 1.64,
            thickness: 0.29,
            tessellation: 48
        },
        scene
    );
    scarf.position.set(-0.02, 4.34, 0.02);
    scarf.scaling.set(1, 0.9, 1);
    scarf.material = red;
    shadows.addShadowCaster(scarf);
    scarf.receiveShadows = true;

    var scarfTail = BABYLON.MeshBuilder.CreateBox(
        "scarfTail",
        { width: 0.34, height: 1.3, depth: 0.15 },
        scene
    );
    scarfTail.position.set(0.55, 3.76, 0.93);
    scarfTail.rotation.z = -0.27;
    scarfTail.rotation.y = -0.13;
    scarfTail.material = red;
    shadows.addShadowCaster(scarfTail);

    for (var fringe = 0; fringe < 3; fringe++) {
        var thread = BABYLON.MeshBuilder.CreateCylinder(
            "scarfFringe" + fringe,
            { height: 0.23, diameter: 0.045, tessellation: 8 },
            scene
        );
        thread.position.set(0.68 + (fringe - 1) * 0.13, 3.06, 0.99);
        thread.rotation.z = 0.22;
        thread.material = red;
        shadows.addShadowCaster(thread);
    }

    var buttonPositions = [3.78, 3.2, 2.58];
    for (var i = 0; i < buttonPositions.length; i++) {
        sphere(
            "button" + i,
            0.22,
            new BABYLON.Vector3(0, buttonPositions[i], 1.12),
            new BABYLON.Vector3(1, 1, 0.48),
            coal
        );
    }

    sphere(
        "leftEye",
        0.16,
        new BABYLON.Vector3(-0.31, 5.34, 0.825),
        new BABYLON.Vector3(1, 1, 0.55),
        coal
    );
    sphere(
        "rightEye",
        0.16,
        new BABYLON.Vector3(0.31, 5.34, 0.825),
        new BABYLON.Vector3(1, 1, 0.55),
        coal
    );

    sphere(
        "leftEyeHighlight",
        0.042,
        new BABYLON.Vector3(-0.285, 5.375, 0.905),
        null,
        new BABYLON.StandardMaterial("eyeHighlight", scene)
    ).material.diffuseColor = new BABYLON.Color3(0.95, 0.98, 1);
    sphere(
        "rightEyeHighlight",
        0.042,
        new BABYLON.Vector3(0.335, 5.375, 0.905),
        null,
        new BABYLON.StandardMaterial("eyeHighlight2", scene)
    ).material.diffuseColor = new BABYLON.Color3(0.95, 0.98, 1);

    var nose = BABYLON.MeshBuilder.CreateCylinder(
        "carrotNose",
        {
            height: 0.92,
            diameterBottom: 0.3,
            diameterTop: 0,
            tessellation: 24
        },
        scene
    );
    nose.position.set(0, 5.15, 1.2);
    nose.rotation.x = Math.PI / 2;
    nose.rotation.y = -0.04;
    nose.material = carrot;
    shadows.addShadowCaster(nose);

    var smilePoints = [
        [-0.43, 5.02],
        [-0.28, 4.92],
        [-0.1, 4.87],
        [0.1, 4.87],
        [0.28, 4.92],
        [0.43, 5.02]
    ];
    for (var m = 0; m < smilePoints.length; m++) {
        sphere(
            "smileCoal" + m,
            0.075,
            new BABYLON.Vector3(smilePoints[m][0], smilePoints[m][1], 0.835),
            new BABYLON.Vector3(1, 1, 0.62),
            coal
        );
    }

    var leftCheek = sphere(
        "leftCheek",
        0.22,
        new BABYLON.Vector3(-0.56, 5.12, 0.7),
        new BABYLON.Vector3(1, 0.58, 0.35),
        material(
            "cheekLeftMaterial",
            new BABYLON.Color3(0.95, 0.56, 0.58),
            new BABYLON.Color3(0.12, 0.08, 0.08)
        )
    );
    var rightCheek = sphere(
        "rightCheek",
        0.22,
        new BABYLON.Vector3(0.56, 5.12, 0.7),
        new BABYLON.Vector3(1, 0.58, 0.35),
        leftCheek.material
    );

    cylinderBetween(
        "leftArm",
        new BABYLON.Vector3(-1.02, 3.85, -0.12),
        new BABYLON.Vector3(-2.35, 4.55, 0.04),
        0.075,
        wood
    );
    cylinderBetween(
        "leftTwigUp",
        new BABYLON.Vector3(-2.05, 4.39, 0),
        new BABYLON.Vector3(-2.3, 5.02, 0.02),
        0.045,
        wood
    );
    cylinderBetween(
        "leftTwigSide",
        new BABYLON.Vector3(-2.08, 4.42, 0),
        new BABYLON.Vector3(-2.72, 4.68, 0.05),
        0.045,
        wood
    );

    cylinderBetween(
        "rightArm",
        new BABYLON.Vector3(1.02, 3.85, -0.12),
        new BABYLON.Vector3(2.35, 4.55, 0.04),
        0.075,
        wood
    );
    cylinderBetween(
        "rightTwigUp",
        new BABYLON.Vector3(2.05, 4.39, 0),
        new BABYLON.Vector3(2.3, 5.02, 0.02),
        0.045,
        wood
    );
    cylinderBetween(
        "rightTwigSide",
        new BABYLON.Vector3(2.08, 4.42, 0),
        new BABYLON.Vector3(2.72, 4.68, 0.05),
        0.045,
        wood
    );

    var hatBrim = BABYLON.MeshBuilder.CreateCylinder(
        "hatBrim",
        {
            height: 0.18,
            diameter: 2.05,
            tessellation: 48
        },
        scene
    );
    hatBrim.position.set(0, 5.98, 0);
    hatBrim.rotation.z = -0.035;
    hatBrim.material = hatMat;
    shadows.addShadowCaster(hatBrim);

    var hatCrown = BABYLON.MeshBuilder.CreateCylinder(
        "hatCrown",
        {
            height: 0.95,
            diameterBottom: 1.35,
            diameterTop: 1.48,
            tessellation: 48
        },
        scene
    );
    hatCrown.position.set(0.02, 6.46, 0);
    hatCrown.rotation.z = -0.035;
    hatCrown.material = hatMat;
    shadows.addShadowCaster(hatCrown);

    var hatBand = BABYLON.MeshBuilder.CreateCylinder(
        "hatBand",
        {
            height: 0.25,
            diameterBottom: 1.385,
            diameterTop: 1.42,
            tessellation: 48
        },
        scene
    );
    hatBand.position.set(0.01, 6.09, 0);
    hatBand.rotation.z = -0.035;
    hatBand.material = cream;
    shadows.addShadowCaster(hatBand);

    for (var g = 0; g < 7; g++) {
        var angle = g * 0.82;
        var snowMound = sphere(
            "groundSnow" + g,
            0.55 + (g % 3) * 0.12,
            new BABYLON.Vector3(
                Math.cos(angle) * (2.05 + g * 0.08),
                0.08,
                Math.sin(angle) * (1.8 + g * 0.05)
            ),
            new BABYLON.Vector3(1.2, 0.32, 0.8),
            snow
        );
        snowMound.rotation.y = angle;
    }

    return scene;
}
