## Grok 4.7 + Babylon Lite（medium）

### Car No.01 · 青いボディと帯状の窓

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="青いボディと帯状の窓" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

青い車体の上に水色の窓が帯のように続く、背の低い乗用車です。前には淡い黄色のヘッドライト、後ろには赤いテールランプがあります。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の依頼は通信が途中で切れ、CLI の自動再試行でも完了しなかったため、同じモデルと推論量で依頼文を短くして再実行しました。CLI が報告した掲載版の使用量は 3.8264 AI クレジットです。中断したセッションの使用量は未確定のため含めていません。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、WebGPU で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

初期視点を斜め後ろから斜め前に移し、車体の内側に隠れていた窓の寸法と位置を調整しました。タイヤが地面に埋まらないように地面と接地影の高さを合わせ、画面の縦横比に応じてカメラの画角を調整しています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
短いプログラムの課題です。小さな乗用車1台の3Dデモの index.js を書いてください。Babylon Lite 1.48.0（WebGPU）。import map の @babylonjs/lite を使います。以下の最小例をそのまま土台にして球の箇所を車と地面に置き換えてください。createBox(engine,{width,height,depth}) と createCylinder(engine,{height,diameterTop,diameterBottom,tessellation:24}) も使用可能。物体ごとに material を割り当て、個別に addToScene。回転はラジアン。canvas は id=app。
ボディ、窓、タイヤ4本とホイール、前後ライト、接地影をコードで作る。外部素材・文字なし。最初は斜め前から、正方形・縦長でも全体が収まるように。ドラッグで回転、ホイールでズーム、リサイズ対応。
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
簡単な方法を一つだけ選び、すぐに書いてください。ツールやファイル調査や説明は不要。追加の計画は不要。追加部分は40行程度を目安に。完成した index.js 全文を1つの javascript コードブロックで返してください。
~~~
