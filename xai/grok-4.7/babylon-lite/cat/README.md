## Grok 4.7 + Babylon Lite（medium）

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [PlayCanvas 版](../../playcanvas/cat/README.md) · [WebGL 2 版](../../webgl/cat/README.md) · [WebGPU 版](../../webgpu/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

緑の目の茶トラが、ピンクの毛糸玉を足元に置いてお座りしています。白い胸元には赤い首輪と金色の鈴があり、右側にしっぽが伸びています。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 14.8244 AI クレジットです。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、WebGPU で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

頭や体の内側に隠れていた縞と、毛糸玉の巻き目が見えるように、位置と大きさを調整しました。ひげの根元を頬に合わせ、前足と接地影の位置を調整し、しっぽの先が胴体に入らないように曲線を修正しました。幅の狭い画面ではカメラの画角を広げています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
短いプログラムの課題です。Babylon Lite 1.48.0（WebGPU）の3Dデモの index.js を作成。以下の最小例を土台に球の箇所をこの作品に置き換えてください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
ふっくらと可愛く、色と光と陰影を工夫。顔は -Z 側、上は +Y。正方形と縦長で全体が大きく収まるように。ドラッグ回転、ホイールズーム、リサイズ対応。外部素材・文字なし。canvas id=app、import map で @babylonjs/lite 用意済み。createCylinder(engine,{height,diameterTop,diameterBottom,tessellation:24}), createTorus(engine,{diameter,thickness,tessellation:32}), createTube(engine,{path:[{x,y,z},...],radius,tessellation:8,cap:3}) も使用可能。各形状に material と addToScene。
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
簡単な方法を一つだけ選び、すぐに書いてください。繰り返しは関数でまとめ、追加部分は60行程度を目安に。ツール・ファイル調査・説明・計画は不要です。完成した index.js 全文を1つの javascript コードブロックで返してください。
~~~
