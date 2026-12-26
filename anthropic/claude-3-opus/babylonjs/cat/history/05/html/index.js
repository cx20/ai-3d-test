function createScene(engine, canvas) {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 3, new BABYLON.Vector3(0, 0.5, 0), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);

    // 床
    const floor = BABYLON.MeshBuilder.CreateGround("floor", {width: 5, height: 5}, scene);
    floor.material = new BABYLON.StandardMaterial("floorMat", scene);
    floor.material.diffuseColor = new BABYLON.Color3(0.8, 0.8, 0.9);

    // 段ボール箱
    const box = BABYLON.MeshBuilder.CreateBox("box", {size: 1}, scene);
    box.material = new BABYLON.StandardMaterial("boxMat", scene);

    box.material.diffuseColor = new BABYLON.Color3(0.8, 0.6, 0.4);
    box.rotation.y = Math.PI/5;

    // 猫
    const cat = new BABYLON.TransformNode("cat", scene);
    cat.position.set(0, 0, 0);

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

    const catLegFL = BABYLON.MeshBuilder.CreateCylinder("catLegFL", {height: 0.4, diameterTop: 0.06, diameterBottom: 0.06, tessellation: 8}, scene);
    catLegFL.rotation.x = -Math.PI/4;
    catLegFL.position.set(-0.2, 0.2, 0.5);
    catLegFL.parent = cat;

    const catLegFR = catLegFL.clone("catLegFR");
    catLegFR.position.x = 0.2;

    const catLegBL = catLegFL.clone("catLegBL");
    catLegBL.position.set(-0.25, 0.2, -0.3);


    const catLegBR = catLegBL.clone("catLegBR");
    catLegBR.position.x = 0.25;

    const whiteMat = new BABYLON.StandardMaterial("whiteMat", scene);
    whiteMat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9);

    const blackMat = new BABYLON.StandardMaterial("blackMat", scene);
    blackMat.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.1);

    [catBody, catHead, catLegBL, catLegBR].forEach(mesh => {mesh.material = whiteMat;});
    [catEarL, catEarR, catNose, catEyeL, catEyeR, catLegFL, catLegFR].forEach(mesh => {mesh.material = blackMat;});

    // 毛糸玉
    const yarn = BABYLON.MeshBuilder.CreateSphere("yarn", {diameter: 0.25}, scene);
    yarn.material = new BABYLON.StandardMaterial("yarnMat", scene);

    yarn.material.diffuseColor = new BABYLON.Color3(0.8, 0.1, 0.1);
    yarn.position.set(0.5, 0.125, 0.3);

    // 前足のアニメーション
    const legAnim = new BABYLON.Animation("legAnim", "rotation.x", 30, BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE);

    const legKeys = [];
    legKeys.push({frame: 0, value: -Math.PI/4});
    legKeys.push({frame: 30, value: -Math.PI/2});
    legKeys.push({frame: 60, value: -Math.PI/4});
    legAnim.setKeys(legKeys);

    catLegFL.animations = [];
    catLegFL.animations.push(legAnim);
    catLegFR.animations = [];
    catLegFR.animations.push(legAnim);


    scene.beginAnimation(catLegFL, 0, 60, true);
    scene.beginAnimation(catLegFR, 0, 60, true);

    return scene;
}
