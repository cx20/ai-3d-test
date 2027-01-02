## Gemini 4 Neon + Rhodonite

### Car No.01 · 黒いルーフの赤いクーペ

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/rhodonite/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="黒いルーフの赤いクーペ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/rhodonite/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

赤い車体に黒いルーフと濃い色の窓を組み合わせたクーペです。横からはドアミラーのオレンジ色のランプと銀色のホイール、後ろからは左右に2本ずつ並んだマフラーが見えます。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。タッチ操作ではピンチでも拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Gemini 4 Neon（`gemini-4-neon`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 42.9381 AI クレジットです。

Rhodonite 0.30.0 を esm.sh から読み込み、WebGL 2 で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

車の周囲を回ると画面が傾いていくため、カメラの向きを変更するたびに `cam.up` を計算し直すようにしました。車体の端が画面に収まるように、カメラの初期距離も調整しました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
Rhodonite を使って次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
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
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
