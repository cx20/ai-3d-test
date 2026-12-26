const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 15, new BABYLON.Vector3(0, 0, 0));
    camera.attachControl(canvas, true);
    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    // 地面
    const ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 20, height: 20}, scene);
    ground.material = new BABYLON.StandardMaterial("groundMat", scene);
    ground.material.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9);

    // 親雪だるま
    const parentBody = BABYLON.MeshBuilder.CreateSphere("parentBody", {diameter: 2}, scene);
    parentBody.position.y = 1;
    const parentHead = BABYLON.MeshBuilder.CreateSphere("parentHead", {diameter: 1.4}, scene);

    parentHead.position.y = 2.3;

    // 子雪だるま
    const childBody = BABYLON.MeshBuilder.CreateSphere("childBody", {diameter: 1}, scene);
    childBody.position.y = 0.5;
    childBody.position.x = 1.2;
    const childHead = BABYLON.MeshBuilder.CreateSphere("childHead", {diameter: 0.7}, scene);
    childHead.position.y = 1.35;
    childHead.position.x = 1.2;

    // 雪だるまの目（親）
    const parentEyeL = BABYLON.MeshBuilder.CreateSphere("parentEyeL", {diameter: 0.2}, scene);
    parentEyeL.position.y = 2.4;
    parentEyeL.position.x = -0.3;
    parentEyeL.position.z = 0.6;
    parentEyeL.material = new BABYLON.StandardMaterial("blackMat", scene);

    parentEyeL.material.diffuseColor = new BABYLON.Color3(0, 0, 0);

    const parentEyeR = parentEyeL.clone("parentEyeR");
    parentEyeR.position.x = 0.3;

    // 雪だるまの目（子）
    const childEyeL = BABYLON.MeshBuilder.CreateSphere("childEyeL", {diameter: 0.1}, scene);
    childEyeL.position.y = 1.4;
    childEyeL.position.x = 0.9;
    childEyeL.position.z = 0.3;
    childEyeL.material = parentEyeL.material;

    const childEyeR = childEyeL.clone("childEyeR");
    childEyeR.position.x = 1.5;

    // にんじんの鼻（親）

    const parentNose = BABYLON.MeshBuilder.CreateCylinder("parentNose", {diameterTop: 0, diameter: 0.2, height: 0.5}, scene);
    parentNose.position.y = 2.3;
    parentNose.position.z = 0.8;
    parentNose.rotation.x = -Math.PI / 4;
    parentNose.material = new BABYLON.StandardMaterial("orangeMat", scene);
    parentNose.material.diffuseColor = new BABYLON.Color3(1, 0.4, 0);

    // にんじんの鼻（子）
    const childNose = parentNose.clone("childNose");
    childNose.scaling = new BABYLON.Vector3(0.5, 0.5, 0.5);
    childNose.position.y = 1.3;
    childNose.position.x = 1.2;
    childNose.position.z = 0.45;

    // 枝の腕（親）
    const parentArmL = BABYLON.MeshBuilder.CreateCylinder("parentArmL", {diameter: 0.07, height: 2}, scene);

    parentArmL.position.y = 2;
    parentArmL.position.x = -1.2;
    parentArmL.rotation.z = Math.PI / 3;
    parentArmL.material = new BABYLON.StandardMaterial("brownMat", scene);
    parentArmL.material.diffuseColor = new BABYLON.Color3(0.4, 0.3, 0.1);

    const parentArmR = parentArmL.clone("parentArmR");
    parentArmR.position.x = 1.2;
    parentArmR.rotation.z = -Math.PI / 3;

    // 枝の腕（子）
    const childArm = parentArmL.clone("childArm");
    childArm.scaling = new BABYLON.Vector3(0.5, 0.5, 0.5);
    childArm.position.y = 1.2;
    childArm.position.x = 1.8;
    childArm.rotation.z = Math.PI / 4;


    // 雪うさぎ
    const rabbitBody = BABYLON.MeshBuilder.CreateSphere("rabbitBody", {diameter: 0.8}, scene);
    rabbitBody.position.y = 0.4;
    rabbitBody.position.x = -0.8;

    const rabbitHead = BABYLON.MeshBuilder.CreateSphere("rabbitHead", {diameter: 0.5}, scene);
    rabbitHead.position.y = 0.75;
    rabbitHead.position.x = -1.1;

    const rabbitEar = BABYLON.MeshBuilder.CreateCylinder("rabbitEar", {diameterTop: 0, diameter: 0.3, height: 0.8}, scene);
    rabbitEar.position.y = 1.2;
    rabbitEar.position.x = -1.2;
    rabbitEar.rotation.z = -Math.PI / 6;
    rabbitEar.rotation.x = -Math.PI / 12;


    const rabbitEarR = rabbitEar.clone("rabbitEarR");
    rabbitEarR.position.x = -1;
    rabbitEarR.rotation.z = Math.PI / 6;

    const rabbitEyeL = BABYLON.MeshBuilder.CreateSphere("rabbitEyeL", {diameter: 0.1}, scene);
    rabbitEyeL.position.y = 0.8;
    rabbitEyeL.position.x = -1.2;
    rabbitEyeL.position.z = 0.22;
    rabbitEyeL.material = new BABYLON.StandardMaterial("redMat", scene);
    rabbitEyeL.material.diffuseColor = new BABYLON.Color3(1, 0, 0);

    const rabbitEyeR = rabbitEyeL.clone("rabbitEyeR");
    rabbitEyeR.position.x = -1;

    return scene;
}


export default createScene;
