## Gemini 4 Neon + WebGL 2

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgl/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgl/cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

赤い首輪と鈴を付けた茶トラの子猫です。額やしっぽの縞をシェーダーで描き、足元には水色の毛糸玉を置いています。猫と光源の位置が変わらないため、影を描くシャドウマップは最初に一度だけ作成します。

#### 初回の実行結果と修正

[初回のコード](history/01/original/index.js) は、胸の白い部分の幅を計算する式で未定義の関数 `lerp` を使っており、フラグメントシェーダーがコンパイルできませんでした。Gemini 4 Neon に該当する1行の修正を依頼し、実行版ではその関数名だけを GLSL の `mix` に変更しました。サムネイルは修正後の実行画面です。

### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定しました。推論量は `medium` です。テーマごとに両モデルへ同じプロンプトを渡し、各作品を別のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。修正後の `index.js` を共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
