const createScene = function() {
    const scene = new BABYLON.Scene(engine);
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 15, new BABYLON.Vector3(0, 0, 0));
    camera.attachControl(canvas, true);
    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0));

    // 胴体
    const body = BABYLON.MeshBuilder.CreateSphere("body", {diameter: 2.4, segments: 32}, scene);
    body.position.y = 1.6;

    // 頭
    const head = BABYLON.MeshBuilder.CreateSphere("head", {diameter: 1.4, segments: 32}, scene);
    head.position.y = 2.8;
    head.position.z = 1.1;

    // 耳
    const earSize = 0.6;
    const leftEar = BABYLON.CylinderBuilder.CreateCylinder("leftEar", {height: earSize, diameterTop: 0, diameterBottom: earSize * 0.7, tessellation: 16}, scene);
    leftEar.position.y = 3.4;
    leftEar.position.z = 1.1;
    leftEar.position.x = -0.4;
    leftEar.rotation.z = -Math.PI / 3;

    const rightEar = leftEar.clone("rightEar");
    rightEar.position.x = 0.4;
    rightEar.rotation.z = Math.PI / 3;

    // 目
    const eyeSize = 0.15;
    const eyeHeight = 0.18;
    const leftEye = BABYLON.MeshBuilder.CreateSphere("leftEye", {diameter: eyeSize, segments: 16}, scene);
    leftEye.position.y = 3.1;
    leftEye.position.z = 1.4;
    leftEye.position.x = -0.3;
    const rightEye = leftEye.clone("rightEye");
    rightEye.position.x = 0.3;

    // 鼻
    const nose = BABYLON.MeshBuilder.CreateSphere("nose", {diameter: 0.2, segments: 16}, scene);
    nose.position.y = 2.9;
    nose.position.z = 1.6;

    // 尻尾
    const tail = BABYLON.MeshBuilder.CreateCylinder("tail", {height: 2.5, diameterTop: 0.1, diameterBottom: 0.2, tessellation: 16}, scene);
    tail.position.y = 1.5;
    tail.position.z = -1.4;
    tail.rotation.x = -Math.PI / 3;

    // 前脚
    const frontLegHeight = 1.1;
    const frontLegSize = 0.25;
    const leftFrontLeg = BABYLON.MeshBuilder.CreateCylinder("leftFrontLeg", {height: frontLegHeight, diameter: frontLegSize}, scene);
    leftFrontLeg.position.y = frontLegHeight / 2;
    leftFrontLeg.position.z = 0.7;
    leftFrontLeg.position.x = -0.5;

    const rightFrontLeg = leftFrontLeg.clone("rightFrontLeg");
    rightFrontLeg.position.x = 0.5;

    // 後脚
    const backLegHeight = 1.2;
    const backLegSize = 0.3;
    const leftBackLeg = BABYLON.MeshBuilder.CreateCylinder("leftBackLeg", {height: backLegHeight, diameter: backLegSize}, scene);
    leftBackLeg.position.y = backLegHeight / 2;
    leftBackLeg.position.z = -1;
    leftBackLeg.position.x = -0.5;

    const rightBackLeg = leftBackLeg.clone("rightBackLeg");
    rightBackLeg.position.x = 0.5;

    // マテリアル
    const catMaterial = new BABYLON.StandardMaterial("catMaterial", scene);
    catMaterial.diffuseColor = new BABYLON.Color3(1, 0.7, 0);
    body.material = catMaterial;
    head.material = catMaterial;
    leftEar.material = catMaterial;
    rightEar.material = catMaterial;
    tail.material = catMaterial;
    leftFrontLeg.material = catMaterial;
    rightFrontLeg.material = catMaterial;
    leftBackLeg.material = catMaterial;
    rightBackLeg.material = catMaterial;

    const eyeMaterial = new BABYLON.StandardMaterial("eyeMaterial", scene);
    eyeMaterial.diffuseColor = new BABYLON.Color3(0, 0.5, 0);
    eyeMaterial.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    leftEye.material = eyeMaterial;
    rightEye.material = eyeMaterial;

    const noseMaterial = new BABYLON.StandardMaterial("noseMaterial", scene);
    noseMaterial.diffuseColor = new BABYLON.Color3(0.7, 0.4, 0.4);
    nose.material = noseMaterial;

    return scene;
}
