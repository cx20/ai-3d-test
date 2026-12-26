function createScene(engine, canvas) {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 3, new BABYLON.Vector3(0, 0.5, 0), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);

    // 床
    const floor = BABYLON.MeshBuilder.CreateGround("floor", {width: 5, height: 5}, scene);
    floor.material = new BABYLON.StandardMaterial("floorMat", scene);
    floor.material.diffuseColor = new BABYLON.Color3(0.8, 0.7, 0.7);

    // かご
    const basket = BABYLON.MeshBuilder.CreateCylinder("basket", {height: 0.2, diameterTop: 1.1, diameterBottom: 1, tessellation: 32}, scene);
    basket.material = new BABYLON.StandardMaterial("basketMat", scene);

    basket.material.diffuseColor = new BABYLON.Color3(0.8, 0.7, 0.6);
    basket.position.y = 0.1;

    // 猫
    const cat = new BABYLON.TransformNode("cat", scene);
    cat.rotation.y = Math.PI/4;

    const catBody = BABYLON.MeshBuilder.CreateSphere("catBody", {diameter: 0.7, segments: 16}, scene);
    catBody.scaling.y = 0.8;
    catBody.position.set(0, 0.35, 0);
    catBody.parent = cat;

    const catHead = BABYLON.MeshBuilder.CreateSphere("catHead", {diameter: 0.4, segments: 16}, scene);
    catHead.position.set(0, 0.5, 0.3);
    catHead.parent = cat;


    const catEarL = BABYLON.MeshBuilder.CreateCylinder("catEarL", {height: 0.15, diameterTop: 0, diameterBottom: 0.07, tessellation: 4}, scene);
    catEarL.rotation.z = Math.PI/8;
    catEarL.position.set(-0.13, 0.62, 0.23);
    catEarL.parent = cat;

    const catEarR = catEarL.clone("catEarR");
    catEarR.rotation.z = -Math.PI/8;
    catEarR.position.x = 0.13;

    const catNose = BABYLON.MeshBuilder.CreateSphere("catNose", {diameter: 0.04}, scene);
    catNose.position.set(0, 0.46, 0.38);
    catNose.parent = cat;

    const catEyeL = BABYLON.MeshBuilder.CreateSphere("catEyeL", {diameter: 0.025, arc: 0.5}, scene);
    catEyeL.position.set(-0.1, 0.5, 0.36);
    catEyeL.rotation.x = -Math.PI/2;

    catEyeL.parent = cat;

    const catEyeR = catEyeL.clone("catEyeR");
    catEyeR.position.x = 0.1;

    const catTail = BABYLON.MeshBuilder.CreateTube("catTail", {path: [new BABYLON.Vector3(0,0,0), new BABYLON.Vector3(0,0.03,-0.3), new BABYLON.Vector3(0,0.4,-0.2)], radius: 0.04, tessellation: 8, cap: BABYLON.Mesh.CAP_END}, scene);
    catTail.rotation.x = Math.PI/2;
    catTail.rotation.y = Math.PI;
    catTail.position.set(0, 0.35, -0.3);
    catTail.parent = cat;

    const orangeMat = new BABYLON.StandardMaterial("orangeMat", scene);
    orangeMat.diffuseColor = new BABYLON.Color3(0.9, 0.5, 0.1);
    orangeMat.specularColor = new BABYLON.Color3(0,0,0);

    const whiteMat = new BABYLON.StandardMaterial("whiteMat", scene);

    whiteMat.diffuseColor = new BABYLON.Color3(0.95, 0.95, 0.95);

    const blackMat = new BABYLON.StandardMaterial("blackMat", scene);
    blackMat.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    [catBody, catHead, catEarL, catEarR].forEach(mesh => {mesh.material = orangeMat;});
    [catTail, catNose].forEach(mesh => {mesh.material = whiteMat;});
    [catEyeL, catEyeR].forEach(mesh => {mesh.material = blackMat;});

    // 呼吸のアニメーション
    const breatheAnim = new BABYLON.Animation("breatheAnim", "scaling", 30, BABYLON.Animation.ANIMATIONTYPE_VECTOR3, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE);
    const breatheKeys = [];
    breatheKeys.push({frame: 0, value: new BABYLON.Vector3(1, 1, 1)});
    breatheKeys.push({frame: 30, value: new BABYLON.Vector3(1, 1.05, 1.02)});
    breatheKeys.push({frame: 60, value: new BABYLON.Vector3(1, 1, 1)});
    breatheAnim.setKeys(breatheKeys);

    catBody.animations = [];
    catBody.animations.push(breatheAnim);
    scene.beginAnimation(catBody, 0, 60, true);

    return scene;
}
