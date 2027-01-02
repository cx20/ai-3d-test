## Grok 4.7 + Babylon Lite（medium）

### Snowman No.01 · 雪だるまとモミの木

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="雪だるまとモミの木" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/snowman/README.md) · [three.js 版](../../threejs/snowman/README.md) · [WebGL 2 版](../../webgl/snowman/README.md) · [WebGPU 版](../../webgpu/snowman/README.md) · [ほかの作品](../../../../tag/model/snowman/README.md)

黒いシルクハットと赤いマフラーを着けた3段の雪だるまです。左には小さなランタン、右には雪をかぶったモミの木があります。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の回答は作業予定のみだったため、同じ題材でコードの出力を英語で再依頼しました。CLI が報告した使用量は初回が 10.261、掲載版が 13.68、合計 23.941 AI クレジットです。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、WebGPU で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

雪だるまと周囲の小物が大きく収まるように視点と画角を調整し、雪面と雪だるまを見分けやすいように照明を調整しました。帽子とマフラーを雪玉に合わせ、目、口、ボタンを表面に配置しました。にんじんの鼻は先を細くし、モミの木の雪は枝の形に沿わせました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
Please answer this standalone programming question with exactly one javascript code block. There is NO repository and NO file to inspect or edit. Do not call tools. Do not give a plan.
How do I draw this 3D scene with Babylon Lite 1.48.0 on WebGPU?
A snowman with three snowballs on snowy ground, black top hat, red scarf, coal eyes and smile, orange carrot nose, branch arms and buttons. Include a snowy fir tree and small warm lantern nearby.
Use this working module as the basis, replace the sample sphere with the scene. Canvas id=app, import map set. Face toward -Z, Y up. Frame the full subject in square and portrait views. No external assets or text. Keep orbit and zoom. Make compact helper functions for colored shapes. Available: createCylinder(engine,{height,diameterTop,diameterBottom,tessellation:24}), createTube(engine,{path:[{x,y,z},...],radius,tessellation:8,cap:3}), createTorus(engine,{diameter,thickness,tessellation:32}).
import { createEngine, createSceneContext, createArcRotateCamera, attachControl, setCameraLimits, createHemisphericLight, createDirectionalLight, createStandardMaterial, createSphere, createBox, createCylinder, createTorus, createTube, createMeshFromData, createTransformNode, setParent, addToScene, registerScene, startEngine, resizeEngine } from "@babylonjs/lite";
async function main() {
 const canvas=document.getElementById("app");
 const engine=await createEngine(canvas);
 const scene=createSceneContext(engine);
 scene.clearColor={r:0.6,g:0.8,b:0.9,a:1};
 const camera=createArcRotateCamera(-Math.PI/2,1.4,7,{x:0,y:1,z:0});
 camera.fov=0.8;
 addToScene(scene,camera);
 attachControl(camera,canvas,scene);
 setCameraLimits(camera,{lowerRadiusLimit:3,upperRadiusLimit:14},scene);
 addToScene(scene,createHemisphericLight([0,1,0],0.7));
 addToScene(scene,createDirectionalLight([0.4,-1,0.6],0.8));
 const mat=createStandardMaterial();
 mat.diffuseColor=[0.9,0.4,0.1]; mat.specularColor=[0.1,0.1,0.1]; mat.specularPower=32; mat.emissiveColor=[0,0,0];
 const mesh=createSphere(engine,{diameter:1,segments:24});
 mesh.material=mat;
 mesh.position.y=1; mesh.scaling.x=1.1; mesh.rotation.z=0.2;
 addToScene(scene,mesh);
 await registerScene(scene);
 await startEngine(engine);
 window.addEventListener('resize',()=>resizeEngine(engine));
}
main().catch(console.error);
Keep it simple, around 70 lines. Output the complete JavaScript now, starting with a code fence.
~~~
