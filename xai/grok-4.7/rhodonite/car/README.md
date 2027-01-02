## Grok 4.7 + Rhodonite（medium）

### Car No.01 · 濃紺の窓と赤い車体

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/rhodonite/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="濃紺の窓と赤い車体" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/rhodonite/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

角張った赤い車体に濃い色の窓と銀色のホイールを合わせた車です。横に回ると、車体の下に楕円形の接地影が見えます。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の依頼は通信が途中で切れ、CLI の自動再試行でも完了しなかったため、同じモデルと推論量で依頼文を短くして再実行しました。CLI が報告した掲載版の使用量は 6.465 AI クレジットです。中断したセッションの使用量は未確定のため含めていません。

Rhodonite 0.30.0 を esm.sh から読み込み、WebGL 2 で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

正方形の画面で車を大きく見せるため、初期のカメラ距離を 13.5 から 7.6 に変更しました。縦長の画面では、車全体が収まるように縦の画角を広げています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
短いプログラムの課題です。小さな乗用車1台の3Dデモの index.js を書いてください。Rhodonite 0.30.0（WebGL 2）。以下の最小例を土台にして球の箇所を車と地面に置き換えてください。Rn.MeshHelper.createCube(engine,{widthVector:v(1,1,1),material})、Rn.MeshHelper.createCylinder(engine,{radiusBottom:0.35,radiusTop:0.35,height:0.23,radialSegments:24,includeCaps:true,material})も使用可能。localEulerAngles はラジアン。カメラ移動のたびに cam.up=v(0,1,0) も指定。正面は +Z。canvas は id=app。
ボディ、窓、タイヤ4本とホイール、前後ライト、接地影をコードで作る。外部素材・文字なし。最初は斜め前から、正方形・縦長でも全体が収まるように。ドラッグで回転、ホイールでズーム、リサイズ対応。
import Rn from "rhodonite";
async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({backend: Rn.RenderBackend.WebGL2, canvas});
  const v = (x,y,z) => Rn.Vector3.fromCopy3(x,y,z);
  const camera = Rn.createCameraEntity(engine,true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(40);
  cam.zNear = 0.05; cam.zFar = 100;
  camera.localPosition = v(0,0,6);
  cam.direction = v(0,0,-1);
  const light = Rn.createLightEntity(engine);
  light.getLight().type = Rn.LightType.Directional;
  light.getLight().intensity = 1;
  light.localEulerAngles = v(-0.6,-0.4,0);
  const fill = Rn.createLightEntity(engine);
  fill.getLight().type = Rn.LightType.Ambient;
  fill.getLight().intensity = 0.35;
  const material = Rn.MaterialHelper.createClassicUberMaterial(engine,{isLighting:true,isSkinning:false});
  material.params.shadingModel = Rn.ShadingModel.Lambert.index;
  material.params.diffuseColorFactor = Rn.Vector4.fromCopy4(1,0.35,0.03,1);
  const obj = Rn.MeshHelper.createSphere(engine,{radius:1,widthSegments:32,heightSegments:24,material});
  obj.localPosition = v(0,0,0);
  obj.localScale = v(1,1.2,1);
  function resize(){
    engine.resizeCanvas(canvas.clientWidth,canvas.clientHeight);
    cam.aspect=canvas.width/canvas.height;
  }
  resize(); window.addEventListener("resize",resize);
  const bg = Rn.Vector4.fromCopy4(0.45,0.72,0.8,1);
  engine.startRenderLoop(()=>engine.processAuto(bg));
}
main().catch(console.error);
簡単な方法を一つだけ選び、すぐに書いてください。ツールやファイル調査や説明は不要。追加の計画は不要。追加部分は40行程度を目安に。完成した index.js 全文を1つの javascript コードブロックで返してください。
~~~
