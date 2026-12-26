const createScene = () => {
    const scene = new BABYLON.Scene(engine);
    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, 20, new BABYLON.Vector3(0, 2, 0));
    camera.attachControl(canvas, true);
    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0));

    // Ground
    const ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 20, height: 20});
    ground.material = new BABYLON.StandardMaterial("groundMat");
    ground.material.diffuseColor = new BABYLON.Color3(0.8, 0.8, 0.8);

    // Fir tree
    const tree = new BABYLON.TransformNode("tree");
    const treeTrunk = BABYLON.MeshBuilder.CreateCylinder("treeTrunk", {height: 5, diameter: 0.5});
    treeTrunk.material = new BABYLON.StandardMaterial("trunkMat");
    treeTrunk.material.diffuseColor = new BABYLON.Color3(0.6, 0.4, 0.3);

    treeTrunk.parent = tree;
    const leaves = BABYLON.MeshBuilder.CreateCylinder("leaves", {height: 4, diameterBottom: 2.5, diameterTop: 0}, scene);
    leaves.position.y = 4;
    leaves.material = new BABYLON.StandardMaterial("leaveMat");
    leaves.material.diffuseColor = new BABYLON.Color3(0, 0.5, 0);
    leaves.parent = tree;
    tree.position.x = 3;

    // Snowman
    const snowman = new BABYLON.TransformNode("snowman");
    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", {diameter: 3});
    bottom.position.y = 1.5;
    bottom.material = new BABYLON.StandardMaterial("snowMat");
    bottom.material.diffuseColor = new BABYLON.Color3(1, 1, 1);
    bottom.parent = snowman;
    const middle = BABYLON.MeshBuilder.CreateSphere("middle", {diameter: 2});

    middle.position.y = 3.5;
    middle.material = bottom.material;
    middle.parent = snowman;
    const head = BABYLON.MeshBuilder.CreateSphere("head", {diameter: 1.5});
    head.position.y = 5;
    head.material = bottom.material;
    head.parent = snowman;

    // Hat
    const hat = new BABYLON.TransformNode("hat");
    const hatBottom = BABYLON.MeshBuilder.CreateCylinder("hatBottom", {height: 0.5, diameter: 1.7});
    hatBottom.position.y = 0.25;
    hatBottom.material = new BABYLON.StandardMaterial("hatMat");
    hatBottom.material.diffuseColor = new BABYLON.Color3(1, 0, 0);
    hatBottom.parent = hat;
    const hatTop = BABYLON.MeshBuilder.CreateCylinder("hatTop", {height: 1.5, diameter: 1.2});

    hatTop.position.y = 1.25;
    hatTop.material = hatBottom.material;
    hatTop.parent = hat;
    hat.position.y = 5.7;
    hat.parent = snowman;

    // Scarf
    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", {diameter: 2.5, thickness: 0.4}, scene);
    scarf.material = new BABYLON.StandardMaterial("scarfMat");
    scarf.material.diffuseColor = new BABYLON.Color3(0, 1, 0);
    scarf.rotation.z = Math.PI / 6;
    scarf.position.y = 3.5;
    scarf.parent = snowman;

    // Features
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {height: 1, diameter: 0.2});

    nose.rotation.x = Math.PI / 2;
    nose.position = new BABYLON.Vector3(0, 4.7, 1.1);
    nose.material = new BABYLON.StandardMaterial("noseMat");
    nose.material.diffuseColor = new BABYLON.Color3(1, 0.5, 0);
    nose.parent = snowman;

    const leftEye = BABYLON.MeshBuilder.CreateSphere("leftEye", {diameter: 0.3});
    leftEye.position = new BABYLON.Vector3(-0.4, 5.1, 0.8);
    leftEye.material = new BABYLON.StandardMaterial("eyeMat");
    leftEye.material.diffuseColor = new BABYLON.Color3(0, 0, 0);
    leftEye.parent = snowman;
    const rightEye = leftEye.clone("rightEye");
    rightEye.position.x *= -1;
    rightEye.parent = snowman;

    // Stick arms

    const leftArm = BABYLON.MeshBuilder.CreateCylinder("leftArm", {height: 2.5, diameter: 0.1});
    leftArm.rotation.z = Math.PI / 3;
    leftArm.position = new BABYLON.Vector3(-1.5, 3.3, 0);
    leftArm.material = new BABYLON.StandardMaterial("stickMat");
    leftArm.material.diffuseColor = new BABYLON.Color3(0.6, 0.4, 0.3);
    leftArm.parent = snowman;
    const rightArm = leftArm.clone("rightArm");
    rightArm.rotation.z = -Math.PI / 3;
    rightArm.position.x *= -1;
    rightArm.parent = snowman;

    return scene;
}
export default createScene;
