## Grok 4.7 + Babylon Lite（medium）

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylon-lite/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [three.js 版](../../threejs/emoji_cat/README.md) · [WebGL 2 版](../../webgl/emoji_cat/README.md) · [WebGPU 版](../../webgpu/emoji_cat/README.md) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

黄色い丸顔にピンクの内耳と鼻、黒い目を組み合わせた猫の顔です。額にはオレンジの縞が3本、左右の頬にはひげが3本ずつあります。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 17.6154 AI クレジットです。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、WebGPU で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

縦長画面でもひげの先まで収まるように初期視点と画角を調整しました。内耳や目と鼻のハイライトを表面に寄せ、頬に隠れたひげを前に出しました。額の縞と鼻から口へ続く線は、顔の丸みに沿うチューブに変更しました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
短いプログラムの課題です。Babylon Lite 1.48.0（WebGPU）の3Dデモの index.js を作成。以下の最小例を土台に球の箇所をこの作品に置き換えてください。
絵文字「🐱」を立体化した猫の顔。体は付けず、正面から見て黄色い丸顔、三角の耳とピンクの内耳、額のオレンジの縞3本、光が映る黒い目、ピンクの鼻、笑った口、左右各3本のひげ。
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
