function createScene(engine, canvas) {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 3, new BABYLON.Vector3(0, 0.7, 0), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);

    // 地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 10, height: 10}, scene);
    ground.material = new BABYLON.StandardMaterial("groundMat", scene);
    ground.material.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    // 塀
    const wall = BABYLON.MeshBuilder.CreateBox("wall", {width: 4, height: 1, depth: 0.2}, scene);
    wall.material = new BABYLON.StandardMaterial("wallMat", scene);

    wall.material.diffuseColor = new BABYLON.Color3(0.7, 0.7, 0.6);
    wall.position.y = 0.5;

    // 屋根
    const roof = BABYLON.MeshBuilder.CreateCylinder("roof", {height: 1.2, diameterTop: 0, diameterBottom: 1.5, tessellation: 3}, scene);
    roof.material = new BABYLON.StandardMaterial("roofMat", scene);
    roof.material.diffuseColor = new BABYLON.Color3(0.4, 0.2, 0.2);
    roof.rotation.x = Math.PI;
    roof.position.set(0, 1.5, -1);

    // 月
    const moon = BABYLON.MeshBuilder.CreateSphere("moon", {diameter: 1}, scene);
    moon.material = new BABYLON.StandardMaterial("moonMat", scene);
    moon.material.emissiveColor = new BABYLON.Color3(1, 1, 0.8);

    moon.position.set(1.5, 1.8, -1);

    // 猫
    const cat = new BABYLON.TransformNode("cat", scene);
    cat.position.set(0, 0.6, 0);

    const catBody = BABYLON.MeshBuilder.CreateSphere("catBody", {diameter: 0.7, segments: 16}, scene);
    catBody.scaling.y = 1.1;
    catBody.position.set(0, 0.35, 0);
    catBody.parent = cat;

    const catHead = BABYLON.MeshBuilder.CreateSphere("catHead", {diameter: 0.4, segments: 16}, scene);
    catHead.position.set(0, 0.7, 0.35);
    catHead.parent = cat;

    const catEarL = BABYLON.MeshBuilder.CreateCylinder("catEarL", {height: 0.25, diameterTop: 0, diameterBottom: 0.1, tessellation: 4}, scene);

    catEarL.rotation.z = Math.PI/4;
    catEarL.position.set(-0.15, 0.85, 0.3);
    catEarL.parent = cat;

    const catEarR = catEarL.clone("catEarR");
    catEarR.rotation.z = -Math.PI/4;
    catEarR.position.x = 0.15;

    const catNose = BABYLON.MeshBuilder.CreateSphere("catNose", {diameter: 0.06}, scene);
    catNose.position.set(0, 0.65, 0.48);
    catNose.parent = cat;

    const catEyeL = BABYLON.MeshBuilder.CreateSphere("catEyeL", {diameter: 0.08}, scene);
    catEyeL.position.set(-0.12, 0.7, 0.45);
    catEyeL.parent = cat;


    const catEyeR = catEyeL.clone("catEyeR");
    catEyeR.position.x = 0.12;

    const catTail = BABYLON.MeshBuilder.CreateCylinder("catTail", {height: 0.6, diameterTop: 0.02, diameterBottom: 0.08, tessellation: 8}, scene);
    catTail.rotation.x = Math.PI/4;
    catTail.position.set(0, 0.5, -0.5);
    catTail.parent = cat;

    const catMat = new BABYLON.StandardMaterial("catMat", scene);
    catMat.diffuseColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    catMat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    const eyeMat = new BABYLON.StandardMaterial("eyeMat", scene);
    eyeMat.emissiveColor = new BABYLON.Color3(1, 0.8, 0.2);

    cat.getChildMeshes().forEach(mesh => {mesh.material = catMat;});

    [catEyeL, catEyeR].forEach(mesh => {mesh.material = eyeMat;});

    // 歩行アニメーション
    const catAnim = new BABYLON.Animation("catAnim", "position.x", 30, BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE);

    const catKeys = [];
    catKeys.push({frame: 0, value: -1.5});
    catKeys.push({frame: 30, value: 1.5});
    catKeys.push({frame: 60, value: -1.5});
    catAnim.setKeys(catKeys);

    cat.animations = [];
    cat.animations.push(catAnim);

    scene.beginAnimation(cat, 0, 60, true);


    return scene;
}
