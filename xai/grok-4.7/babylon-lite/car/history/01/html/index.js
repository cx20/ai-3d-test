import { createEngine, createSceneContext, createArcRotateCamera, attachControl, setCameraLimits, createHemisphericLight, createDirectionalLight, createStandardMaterial, createSphere, createBox, createCylinder, createTorus, createTube, createMeshFromData, createTransformNode, setParent, addToScene, registerScene, startEngine, resizeEngine } from "@babylonjs/lite";
async function main() {
 const canvas=document.getElementById("app");
 const engine=await createEngine(canvas);
 const scene=createSceneContext(engine);
 scene.clearColor={r:0.6,g:0.8,b:0.9,a:1};
 const camera=createArcRotateCamera(2.35,1.15,6.9,{x:0,y:0.55,z:0});
 function frameCar(){
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  camera.fov=2*Math.atan(Math.tan(0.35)/Math.max(0.01,Math.min(1,aspect)));
 }
 frameCar();
 addToScene(scene,camera);
 attachControl(camera,canvas,scene);
 setCameraLimits(camera,{lowerRadiusLimit:5,upperRadiusLimit:22},scene);
 addToScene(scene,createHemisphericLight([0,1,0],0.75));
 addToScene(scene,createDirectionalLight([0.35,-1,0.45],0.7));
 const mat=(c,s=[0.12,0.12,0.12],e=[0,0,0])=>{const m=createStandardMaterial();m.diffuseColor=c;m.specularColor=s;m.specularPower=32;m.emissiveColor=e;return m;};
 const put=(mesh,material,x,y,z,rx=0,ry=0,rz=0)=>{mesh.material=material;mesh.position.x=x;mesh.position.y=y;mesh.position.z=z;mesh.rotation.x=rx;mesh.rotation.y=ry;mesh.rotation.z=rz;addToScene(scene,mesh);return mesh;};
 const body=mat([0.12,0.32,0.72],[0.28,0.28,0.32]);
 const glass=mat([0.55,0.78,0.88],[0.45,0.45,0.5]);
 const rubber=mat([0.07,0.07,0.08],[0.04,0.04,0.04]);
 const rim=mat([0.78,0.78,0.8],[0.55,0.55,0.55]);
 const lampF=mat([1,0.95,0.7],[0.2,0.2,0.15],[0.55,0.5,0.15]);
 const lampR=mat([0.75,0.05,0.05],[0.15,0.05,0.05],[0.4,0.02,0.02]);
 const ground=mat([0.42,0.48,0.4],[0.04,0.04,0.04]);
 const shade=mat([0.12,0.12,0.13],[0,0,0]);
 put(createBox(engine,{width:16,height:0.08,depth:16}),ground,0,-0.04,0);
 const shadow=put(createCylinder(engine,{height:0.002,diameterTop:1.7,diameterBottom:1.7,tessellation:24}),shade,0,0.001,0);
 shadow.scaling.x=1.05; shadow.scaling.z=2.15;
 put(createBox(engine,{width:1.55,height:0.4,depth:3.55}),body,0,0.48,0);
 put(createBox(engine,{width:1.38,height:0.36,depth:1.5}),body,0,0.82,-0.18);
 put(createBox(engine,{width:1.39,height:0.26,depth:1.51}),glass,0,0.83,-0.18);
 put(createBox(engine,{width:0.3,height:0.1,depth:0.06}),lampF,-0.48,0.5,1.78);
 put(createBox(engine,{width:0.3,height:0.1,depth:0.06}),lampF,0.48,0.5,1.78);
 put(createBox(engine,{width:0.24,height:0.09,depth:0.05}),lampR,-0.5,0.5,-1.78);
 put(createBox(engine,{width:0.24,height:0.09,depth:0.05}),lampR,0.5,0.5,-1.78);
 for (const [x,z] of [[-0.82,1.1],[0.82,1.1],[-0.82,-1.15],[0.82,-1.15]]) {
  put(createCylinder(engine,{height:0.22,diameterTop:0.64,diameterBottom:0.64,tessellation:24}),rubber,x,0.32,z,0,0,Math.PI/2);
  put(createCylinder(engine,{height:0.24,diameterTop:0.32,diameterBottom:0.32,tessellation:24}),rim,x,0.32,z,0,0,Math.PI/2);
 }
 await registerScene(scene);
 await startEngine(engine);
 window.addEventListener("resize",()=>{resizeEngine(engine);frameCar();});
}
main().catch(console.error);
