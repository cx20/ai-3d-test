## GPT-6.3 Astra + PlayCanvas

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/playcanvas/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/playcanvas/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [WebGL 2 版](../../webgl/cat/README.md) · [WebGPU 版](../../webgpu/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

赤い首輪に金色の鈴を付けた茶トラの子猫です。毛糸玉には、向きを変えながら何本もの糸を巻き重ねています。横に回すと、白い足先や体の脇で曲がるしっぽも見えます。

### 生成と撮影

GitHub Copilot CLI で GPT-6.3 Astra（`gpt-6.3-astra`、推論量 `medium`）を指定しました。両モデルに同じテーマの依頼文を渡し、各作品を別のセッションで生成しました。

PlayCanvas Engine 2.25.0 を CDN から読み込み、形状や質感はすべてコードで作成しています。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
PlayCanvas Engine 2.25.0 のスタンドアロン版で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="app"></canvas> と、PlayCanvas Engine 2.25.0 の通常版スクリプト（グローバル変数 pc）があり、続けて <script src="index.js"></script> を読み込みます。pc.Application を使い、WebGL 2 で動くようにしてください。PlayCanvas 以外のライブラリやエディタには依存しないでください。単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
