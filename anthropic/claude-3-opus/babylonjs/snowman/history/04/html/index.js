const createScene = (engine, canvas) => {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 3, new BABYLON.Vector3(0, 0, 0));
    camera.attachControl(canvas, true);
    camera.upperBetaLimit = Math.PI / 2.2;

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(1, 1, 0));

    scene.clearColor = new BABYLON.Color3(0, 0.05, 0.1);

    const groundMat = new BABYLON.StandardMaterial("groundMat");
    groundMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    const ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 10, height: 10}, scene);
    ground.material = groundMat;


    const snowMat = new BABYLON.StandardMaterial("snowMat");
    snowMat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 1);

    const bottom = BABYLON.MeshBuilder.CreateSphere("bottom", {diameter: 1}, scene);
    bottom.position.y = 0.5;
    bottom.material = snowMat;

    const middle = BABYLON.MeshBuilder.CreateSphere("middle", {diameter: 0.7}, scene);
    middle.position.y = 1.2;
    middle.material = snowMat;

    const head = BABYLON.MeshBuilder.CreateSphere("head", {diameter: 0.5}, scene);
    head.position.y = 1.7;
    head.material = snowMat;

    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", {height: 0.3, diameterTop: 0, diameterBottom: 0.07, tessellation: 4}, scene);

    nose.position.y = 1.8;
    nose.position.z = 0.2;
    nose.rotation.x = Math.PI / 2;
    nose.material = new BABYLON.StandardMaterial("carrotMat");
    nose.material.diffuseColor = new BABYLON.Color3(1, 0.5, 0);

    const eye1 = BABYLON.MeshBuilder.CreateSphere("eye1", {diameter: 0.05, segments: 8}, scene);
    eye1.position.y = 1.8;
    eye1.position.x = 0.1;
    eye1.position.z = 0.22;
    eye1.material = new BABYLON.StandardMaterial("eyeMat");
    eye1.material.diffuseColor = new BABYLON.Color3(0, 0, 0);

    const eye2 = eye1.clone("eye2");
    eye2.position.x = -0.1;


    const hat = BABYLON.MeshBuilder.CreateCylinder("hat", {height: 0.4, diameterTop: 0.3, diameterBottom: 0.45, tessellation: 36}, scene);
    hat.position.y = 2.05;
    hat.material = new BABYLON.StandardMaterial("hatMat");
    hat.material.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.4);

    const arm1 = BABYLON.MeshBuilder.CreateCylinder("arm1", {height: 0.75, diameterTop: 0.025, diameterBottom: 0.015, tessellation: 8}, scene);
    arm1.position.y = 1.2;
    arm1.position.x = -0.5;
    arm1.material = new BABYLON.StandardMaterial("armMat");
    arm1.material.diffuseColor = new BABYLON.Color3(0.4, 0.3, 0.2);
    arm1.rotation.z = Math.PI / 4;

    const arm2 = arm1.clone("arm2");
    arm2.position.x = 0.5;
    arm2.rotation.z = -Math.PI / 4;


    const lantern = BABYLON.MeshBuilder.CreateSphere("lantern", {diameterX: 0.25, diameterY: 0.3, diameterZ: 0.25}, scene);
    lantern.position.y = 0.25;
    lantern.position.x = 0.5;
    lantern.material = new BABYLON.StandardMaterial("lanternMat");
    lantern.material.diffuseColor = new BABYLON.Color3(1, 0.8, 0);
    lantern.material.emissiveColor = new BABYLON.Color3(1, 0.5, 0);

    const scarf = BABYLON.MeshBuilder.CreateTorus("scarf", {thickness: 0.05, tessellation: 24, diameter: 0.8}, scene);
    scarf.position.y = 1.2;
    scarf.rotation.x = Math.PI / 2;
    scarf.material = new BABYLON.StandardMaterial("scarfMat");
    scarf.material.diffuseColor = new BABYLON.Color3(1, 0.5, 0);

    const stars = createStarfield(scene);

    return scene;

};

const createStarfield = (scene) => {
    const stars = [];
    const count = 1000;

    const starMaterial = new BABYLON.StandardMaterial("starMaterial", scene);
    starMaterial.emissiveColor = new BABYLON.Color3(1, 1, 1);

    for (let i = 0; i < count; i++) {
        const star = BABYLON.MeshBuilder.CreateSphere("star", {diameter: 0.05}, scene);
        star.position.x = Math.random() * 100 - 50;
        star.position.y = Math.random() * 100 - 50;
        star.position.z = Math.random() * 100 - 50;
        star.material = starMaterial;
        stars.push(star);
    }


    return stars;
};


export default createScene;
