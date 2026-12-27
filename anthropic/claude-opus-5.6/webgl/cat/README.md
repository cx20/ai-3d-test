## Claude Opus 5.6 + WebGL 2

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/webgl/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/webgl/cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

距離関数で定義した猫の形を Surface Nets でメッシュ化し、表面に層を重ねて毛並みを表現しています。足元の毛糸玉は、向きの異なる糸の束を巻き重ねた形です。

コードは回答の途中で分割されたため、同じセッションで出力された続きをモデルの指示どおりに連結しました。

### 生成と撮影

GitHub Copilot CLI で Claude Opus 5.6（`claude-opus-5.6`、推論量 `medium`）を指定しました。両モデルに同じテーマの依頼文を渡し、各作品を別のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
