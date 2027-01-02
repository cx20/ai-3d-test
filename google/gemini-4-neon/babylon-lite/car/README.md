## Gemini 4 Neon + Babylon Lite

### Car No.01 · 青いボディとツインスポークのクーペ

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylon-lite/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="青いボディとツインスポークのクーペ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylon-lite/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

光沢のある青いボディに黒い窓と銀色のホイールを組み合わせたクーペです。横からはスポークの奥の赤いブレーキキャリパーが見え、後ろに回ると横長のテールランプと4本のマフラーが見えます。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Gemini 4 Neon（`gemini-4-neon`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 37.791 AI クレジットです。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、WebGPU で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

車輪の部品が車体中央に残るため、すべての部品を親ノードに取り付けてから車輪を移動するようにしました。スポークを覆っていた円柱の奥行きと、ライトの位置を調整し、床側を向いていた接地影の面を反転しました。初期のカメラを少し遠ざけ、回転時にも車全体が収まるようにしています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
Babylon Lite で次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
HTML に画面いっぱいの <canvas id="app"></canvas> があります。公式の @babylonjs/lite 1.48.0 のネイティブ API だけを使い、WebGPU で動かしてください。ツールを使わず、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。HTML の import map で @babylonjs/lite を用意済みです。次の実在する API の範囲で実装してください。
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
座標は左手系、上が +Y、カメラが -Z 側なら正面は -Z 側。position, scaling, rotation は読み取り専用のため x,y,z 成分を個別に変更すること。createTransformNode(name) と setParent(child,parent) が可能。全メッシュに material を割り当て、各メッシュは個別に addToScene する。createBox(engine,{width,height,depth}), createCylinder(engine,{height,diameterTop,diameterBottom,tessellation}), createTorus(engine,{diameter,thickness,tessellation}), createTube(engine,{path:[{x,y,z},...],radius,tessellation,cap:3}), createMeshFromData(engine,name,positionsFloat32Array,normalsFloat32Array,indicesUint32Array) も使用可能。ライトは合計3つ以内、陰影は接地影の工夫も可。
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
