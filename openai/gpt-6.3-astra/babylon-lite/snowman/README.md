## GPT-6.3 Astra + Babylon Lite

### Snowman No.01 · 雪だるまとモミの木

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/babylon-lite/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="雪だるまとモミの木" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/babylon-lite/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/snowman/README.md) · [three.js 版](../../threejs/snowman/README.md) · [PlayCanvas 版](../../playcanvas/snowman/README.md) · [WebGL 2 版](../../webgl/snowman/README.md) · [WebGPU 版](../../webgpu/snowman/README.md) · [ほかの作品](../../../../tag/model/snowman/README.md)

WebGPU 対応のブラウザで開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

初期表示では帽子とにんじんの鼻が本来の位置に見えず、枝の一部も離れています。生成結果を比較できるように、コードと実行画像をそのまま掲載しています。

### 生成と撮影

GitHub Copilot CLI で GPT-6.3 Astra（`gpt-6.3-astra`、推論量 `medium`）を指定しました。両モデルに同じテーマの依頼文を渡し、各作品を別のセッションで生成しました。

[Babylon Lite 1.48.0 の共通モジュール](../../../../lib/babylon-lite/1.48.0/) を読み込み、形状や質感はすべてコードで作成しています。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
Babylon Lite で次の3Dシーンを作ってください。
雪原に立つ3段の雪だるま。黒いシルクハット、赤いマフラー、石の目と笑った口、にんじんの鼻、枝の両腕、ボタン。近くに雪の積もったモミの木と小さなランタン。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML に画面いっぱいの <canvas id="app"></canvas> があります。公式の @babylonjs/lite 1.48.0 のネイティブ API だけを使い、WebGPU で動かしてください。ツールを使わず、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ES モジュールをこちらでバンドルします。次の実在する API の範囲で実装してください。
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
~~~
