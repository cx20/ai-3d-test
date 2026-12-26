function createScene(engine, canvas) {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 3, new BABYLON.Vector3(0, 0.5, 0), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);

    // 床
    const floor = BABYLON.MeshBuilder.CreateGround("floor", {width: 5, height: 5}, scene);
    floor.material = new BABYLON.StandardMaterial("floorMat", scene);
    floor.material.diffuseColor = new BABYLON.Color3(0.8, 0.6, 0.4);

    // 座布団
    const cushion = BABYLON.MeshBuilder.CreateBox("cushion", {width: 1, height: 0.2, depth: 1}, scene);
    cushion.material = new BABYLON.StandardMaterial("cushionMat", scene);

    cushion.material.diffuseColor = new BABYLON.Color3(0, 0, 0.6);
    cushion.position.y = 0.1;

    // 湯のみ
    const cup = BABYLON.MeshBuilder.CreateCylinder("cup", {height: 0.3, diameter: 0.25, tessellation: 12}, scene);
    cup.position.set(0.6, 0.15, 0);
    cup.material = new BABYLON.StandardMaterial("cupMat", scene);
    cup.material.diffuseColor = new BABYLON.Color3(1, 1, 1);

    // 庭木
    const tree = new BABYLON.TransformNode("tree", scene);
    const trunk = BABYLON.MeshBuilder.CreateCylinder("trunk", {height: 1, diameterTop: 0.3, diameterBottom: 0.4, tessellation: 8}, scene);
    trunk.material = new BABYLON.StandardMaterial("trunkMat", scene);
    trunk.material.diffuseColor = new BABYLON.Color3(0.4, 0.3, 0.2);
    trunk.position.set(0, 0.5, 0);
    trunk.parent = tree;

    const foliage = BABYLON.MeshBuilder.CreateSphere("foliage", {diameter: 1.5, segments: 8}, scene);
    foliage.position.set(0, 1.25, 0);
    foliage.material = new BABYLON.StandardMaterial("foliageMat", scene);
    foliage.material.diffuseColor = new BABYLON.Color3(0, 0.6, 0);
    foliage.parent = tree;
    tree.position.set(-2, 0, -1.5);

    // 猫
    const cat = new BABYLON.TransformNode("cat", scene);
    cat.rotation.y = -Math.PI/3;
    cat.position.set(0, 0.1, 0);

    const catBody = BABYLON.MeshBuilder.CreateSphere("catBody", {diameter: 0.7, segments: 16}, scene);
    catBody.scaling.y = 0.8;
    catBody.position.set(0, 0.35, 0);
    catBody.parent = cat;


    const catHead = BABYLON.MeshBuilder.CreateSphere("catHead", {diameter: 0.4, segments: 16}, scene);
    catHead.position.set(0, 0.5, 0.3);
    catHead.parent = cat;

    const catEarL = BABYLON.MeshBuilder.CreateCylinder("catEarL", {height: 0.25, diameterTop: 0, diameterBottom: 0.1, tessellation: 4}, scene);
    catEarL.rotation.z = Math.PI/6;
    catEarL.position.set(-0.13, 0.65, 0.2);
    catEarL.parent = cat;

    const catEarR = catEarL.clone("catEarR");
    catEarR.rotation.z = -Math.PI/6;
    catEarR.position.x = 0.13;

    const catNose = BABYLON.MeshBuilder.CreateSphere("catNose", {diameter: 0.06}, scene);
    catNose.position.set(0, 0.43, 0.38);

    catNose.parent = cat;

    const catEyeL = BABYLON.MeshBuilder.CreateSphere("catEyeL", {diameter: 0.04}, scene);
    catEyeL.position.set(-0.1, 0.5, 0.35);
    catEyeL.parent = cat;

    const catEyeR = catEyeL.clone("catEyeR");
    catEyeR.position.x = 0.1;

    const catMouth = BABYLON.MeshBuilder.CreateBox("catMouth", {width: 0.04, height: 0.005, depth: 0.02}, scene);
    catMouth.position.set(0, 0.4, 0.38);
    catMouth.parent = cat;

    const catTail = BABYLON.MeshBuilder.CreateCylinder("catTail", {height: 0.6, diameterTop: 0.03, diameterBottom: 0.1, tessellation: 8}, scene);
    catTail.rotation.x = Math.PI/2;
    catTail.rotation.z = -Math.PI/4;

    catTail.position.set(0, 0.25, -0.4);
    catTail.parent = cat;

    const catMat = new BABYLON.StandardMaterial("catMat", scene);
    catMat.diffuseColor = new BABYLON.Color3(0.8, 0.5, 0.2);
    catMat.specularColor = new BABYLON.Color3(0,0,0);
    cat.getChildMeshes().forEach(mesh => {mesh.material = catMat;});

    // 尾のアニメーション
    const tailAnim = new BABYLON.Animation("tailAnim", "rotation.z", 30, BABYLON.Animation.ANIMATIONTYPE_FLOAT, BABYLON.Animation.ANIMATIONLOOPMODE_CYCLE);
    const tailKeys = [];
    tailKeys.push({frame: 0, value: -Math.PI/4});
    tailKeys.push({frame: 30, value: Math.PI/4});
    tailKeys.push({frame: 60, value: -Math.PI/4});
    tailAnim.setKeys(tailKeys);
    catTail.animations = [];

    catTail.animations.push(tailAnim);
    scene.beginAnimation(catTail, 0, 60, true);

    return scene;
}
