const createScene = function() {
    const scene = new BABYLON.Scene(engine);
    const camera = new BABYLON.ArcRotateCamera("Camera", -Math.PI / 2, Math.PI / 2, 5, BABYLON.Vector3.Zero(), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;

    // 雪だるまの胴体（球）
    const body = BABYLON.MeshBuilder.CreateSphere("body", {diameter: 2, segments: 32}, scene);
    body.position.y = 1;

    // 雪だるまの頭（球）
    const head = BABYLON.MeshBuilder.CreateSphere("head", {diameter: 1.2, segments: 32}, scene);
    head.position.y = 2.5;

    // 雪だるまのマフラー（トーラス）
    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", {diameter: 1.5, thickness: 0.2}, scene);
    scarf.position.y = 1.8;
    scarf.rotation.x = Math.PI / 2;

    // 雪だるまの目（球）
    const eyeLeft = BABYLON.MeshBuilder.CreateSphere("eyeLeft", {diameter: 0.1, segments: 16}, scene);
    eyeLeft.position.y = 2.7;
    eyeLeft.position.x = -0.2;
    eyeLeft.position.z = 0.6;

    const eyeRight = BABYLON.MeshBuilder.CreateSphere("eyeRight", {diameter: 0.1, segments: 16}, scene);
    eyeRight.position.y = 2.7;
    eyeRight.position.x = 0.2;
    eyeRight.position.z = 0.6;

    // 雪だるまの鼻（円錐）
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {diameterTop: 0, diameterBottom: 0.2, height: 0.5, tessellation: 12}, scene);
    nose.position.y = 2.5;
    nose.position.z = 0.8;
    nose.rotation.x = Math.PI / 2;

    // 雪だるまの腕（円柱）
    const armLeft = BABYLON.MeshBuilder.CreateCylinder("armLeft", {diameter: 0.1, height: 1, tessellation: 12}, scene);
    armLeft.position.y = 1.8;
    armLeft.position.x = -1;
    armLeft.rotation.z = Math.PI / 3;

    const armRight = BABYLON.MeshBuilder.CreateCylinder("armRight", {diameter: 0.1, height: 1, tessellation: 12}, scene);
    armRight.position.y = 1.8;
    armRight.position.x = 1;
    armRight.rotation.z = -Math.PI / 3;

    // マテリアル
    const bodyMaterial = new BABYLON.StandardMaterial("bodyMaterial", scene);
    bodyMaterial.diffuseColor = new BABYLON.Color3(1, 1, 1);
    body.material = bodyMaterial;
    head.material = bodyMaterial;

    const scarfMaterial = new BABYLON.StandardMaterial("scarfMaterial", scene);
    scarfMaterial.diffuseColor = new BABYLON.Color3(1, 0, 0);
    scarf.material = scarfMaterial;

    const eyeMaterial = new BABYLON.StandardMaterial("eyeMaterial", scene);
    eyeMaterial.diffuseColor = new BABYLON.Color3(0, 0, 0);
    eyeLeft.material = eyeMaterial;
    eyeRight.material = eyeMaterial;

    const noseMaterial = new BABYLON.StandardMaterial("noseMaterial", scene);
    noseMaterial.diffuseColor = new BABYLON.Color3(1, 0.5, 0);
    nose.material = noseMaterial;

    const armMaterial = new BABYLON.StandardMaterial("armMaterial", scene);
    armMaterial.diffuseColor = new BABYLON.Color3(0.6, 0.3, 0);
    armLeft.material = armMaterial;
    armRight.material = armMaterial;

    return scene;
}
