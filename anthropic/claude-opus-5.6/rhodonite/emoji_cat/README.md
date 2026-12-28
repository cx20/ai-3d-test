## Claude Opus 5.6 + Rhodonite

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/rhodonite/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/rhodonite/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [three.js 版](../../threejs/emoji_cat/README.md) · [Babylon Lite 版](../../babylon-lite/emoji_cat/README.md) · [PlayCanvas 版](../../playcanvas/emoji_cat/README.md) · [WebGL 2 版](../../webgl/emoji_cat/README.md) · [WebGPU 版](../../webgpu/emoji_cat/README.md) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

WebGL 2 対応のブラウザで開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI で Claude Opus 5.6（`claude-opus-5.6`、推論量 `medium`）を指定しました。両モデルに同じテーマの依頼文と WebGL 2 の最小例を渡し、各作品を別のセッションで生成しました。

[Rhodonite 0.30.0](https://github.com/actnwit/RhodoniteTS) を esm.sh から読み込み、形状や質感はすべてコードで作成しています。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
Rhodonite を使って次の3Dシーンを作ってください。
絵文字「🐱」を立体化した猫の顔。体は付けず、正面から見て黄色い丸顔、三角の耳とピンクの内耳、額のオレンジの縞3本、光が映る黒い目、ピンクの鼻、笑った口、左右各3本のひげ。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML に画面いっぱいの <canvas id="app"></canvas> と import map があります。Rhodonite 0.30.0 の WebGL 2 版の API のみを使ってください。ツールを使わず、単独で動く読みやすい ES モジュール index.js の完成コードのみを1つの javascript コードブロックで出力してください。以下は動作確認済みの最小例です。球の部分は作品に置き換えてください。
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
右手系で上が +Y、正面が +Z。camera.localPosition と cam.direction（単位方向ベクトル）でターゲットを周回、ポインター操作は自分で実装する。localPosition, localScale, localEulerAngles（ラジアン）には v(x,y,z) を代入できる。色は0〜1。陰影は上記の Lambert、光らせたい部分は Rn.ShadingModel.Constant.index も可。マテリアルは色ごとに共有、オブジェクト数は数百個以内にすること。
他の利用可能な形状は Rn.MeshHelper.createCylinder(engine,{radiusBottom:0.3,radiusTop:0.2,height:1,radialSegments:24,includeCaps:true,material})（中心原点、Y軸方向）、Rn.MeshHelper.createCube(engine,{widthVector:v(1,1,1),material})。必要なら下記の方法で独自の三角形メッシュを作成可能（頂点は外から見て反時計回り、法線は正規化）。
const prim = new Rn.Primitive(engine);
prim.copyVertexData({attributes:[new Float32Array(positions),new Float32Array(normals)],attributeSemantics:[Rn.VertexAttribute.Position.XYZ,Rn.VertexAttribute.Normal.XYZ],primitiveMode:Rn.PrimitiveMode.Triangles,indices:new Uint32Array(indices),material});
const mesh = new Rn.Mesh(engine);
mesh.addPrimitive(prim);
const entity = Rn.createMeshEntity(engine);
entity.getMesh().setMesh(mesh);
未確認のメソッドは避け、上記の範囲で工夫してください。
~~~
