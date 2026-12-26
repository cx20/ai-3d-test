function createScene() {
    const scene = new BABYLON.Scene(engine);

    const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 4, 3, BABYLON.Vector3.Zero(), scene);
    camera.attachControl(canvas, true);

    const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);

    // ガラス球
    const glassSphere = BABYLON.MeshBuilder.CreateSphere("glassSphere", { diameter: 2.5, segments: 32 }, scene);
    glassSphere.material = new BABYLON.PBRMaterial("glassMaterial", scene);
    glassSphere.material.albedoColor = new BABYLON.Color3(0.9, 0.9, 1);
    glassSphere.material.metallic = 0.1;
    glassSphere.material.roughness = 0;
    glassSphere.material.alpha = 0.1;


    // 木の台座
    const woodBase = BABYLON.MeshBuilder.CreateCylinder("woodBase", { diameter: 3, height: 0.5 }, scene);
    woodBase.material = new BABYLON.PBRMaterial("woodMaterial", scene);
    woodBase.material.albedoColor = new BABYLON.Color3(0.6, 0.4, 0.3);
    woodBase.material.metallic = 0;
    woodBase.material.roughness = 0.7;
    woodBase.position.y = -1.5;

    // 雪だるま
    const snowman = BABYLON.MeshBuilder.CreateSphere("snowman", { diameter: 1 }, scene);
    const snowmanMaterial = new BABYLON.PBRMaterial("snowmanMaterial", scene);
    snowmanMaterial.albedoColor = BABYLON.Color3.White();
    snowman.material = snowmanMaterial;
    snowman.position.y = 0.5;

    // 雪だるまの頭

    const snowmanHead = BABYLON.MeshBuilder.CreateSphere("snowmanHead", { diameter: 0.6 }, scene);
    snowmanHead.material = snowmanMaterial;
    snowmanHead.position.y = 1.2;

    // バケツ
    const bucket = BABYLON.MeshBuilder.CreateCylinder("bucket", { diameter: 0.7, height: 0.4 }, scene);
    bucket.material = new BABYLON.PBRMaterial("bucketMaterial", scene);
    bucket.material.albedoColor = new BABYLON.Color3(1, 0, 0);
    bucket.material.metallic = 0.2;
    bucket.material.roughness = 0.1;
    bucket.position.y = 1.4;

    // 目
    const eye = BABYLON.MeshBuilder.CreateSphere("eye", { diameter: 0.1 }, scene);
    eye.material = new BABYLON.PBRMaterial("eyeMaterial", scene);
    eye.material.albedoColor = BABYLON.Color3.Black();

    eye.position.set(0.2, 1.3, 0.5);

    const eye2 = eye.clone("eye2");
    eye2.position.set(-0.2, 1.3, 0.5);

    // にんじんの鼻
    const nose = BABYLON.MeshBuilder.CreateCylinder("nose", { diameterTop: 0, diameterBottom: 0.07, height: 0.3 }, scene);
    nose.material = new BABYLON.PBRMaterial("noseMaterial", scene);
    nose.material.albedoColor = new BABYLON.Color3(1, 0.5, 0);
    nose.rotation.z = Math.PI / 2;
    nose.position.set(0, 1.2, 0.6);

    // 腕（枝）
    const arm = BABYLON.MeshBuilder.CreateCylinder("arm", { diameter: 0.04, height: 0.8 }, scene);
    arm.material = new BABYLON.PBRMaterial("armMaterial", scene);
    arm.material.albedoColor = new BABYLON.Color3(0.4, 0.3, 0.2);

    arm.rotation.x = Math.PI / 3;
    arm.rotation.z = -Math.PI / 6;
    arm.position.set(0.6, 0.9, 0);

    const arm2 = arm.clone("arm2");
    arm2.rotation.x = -arm.rotation.x;
    arm2.rotation.z = -arm.rotation.z;
    arm2.position.x = -arm.position.x;

    // 雪パーティクル
    const snowParticles = [];
    const snowParticleCount = 200;
    const snowParticleMaterial = new BABYLON.StandardMaterial("snowParticleMaterial", scene);
    snowParticleMaterial.diffuseColor = BABYLON.Color3.White();

    for (let i = 0; i < snowParticleCount; i++) {
        const snowParticle = BABYLON.MeshBuilder.CreateSphere(`snowParticle-${i}`, { diameter: 0.05 }, scene);
        snowParticle.material = snowParticleMaterial;
        snowParticle.position.x = BABYLON.Scalar.RandomRange(-1.5, 1.5);
        snowParticle.position.y = BABYLON.Scalar.RandomRange(0, 2);
        snowParticle.position.z = BABYLON.Scalar.RandomRange(-1.5, 1.5);
        snowParticle.speed = BABYLON.Scalar.RandomRange(0.01, 0.03);
        snowParticles.push(snowParticle);
    }


    scene.registerBeforeRender(() => {
        snowParticles.forEach(snowParticle => {
            snowParticle.position.y -= snowParticle.speed;
            if (snowParticle.position.y < -1.5) {
                snowParticle.position.x = BABYLON.Scalar.RandomRange(-1.5, 1.5);
                snowParticle.position.y = 2;
                snowParticle.position.z = BABYLON.Scalar.RandomRange(-1.5, 1.5);
            }
        });
    });


    return scene;
}
