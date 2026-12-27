## GPT-6.3 Astra + WebGL 2

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/webgl/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/webgl/emoji_cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

顔、耳、ひげなどの曲面を三角形で組み立て、シェーダーで額の縞や頬の色を付けています。

#### 初回の実行結果と修正

[初回のコード](history/01/original/index.js) は GLSL の予約語 `patch` を変数名に使っており、Chrome で `Illegal use of reserved word` となり描画できませんでした。GPT-6.3 Astra に該当する2行の修正を依頼し、実行版では変数名の2か所だけを `creamPatch` に変更しました。画像は修正後の実行画面です。

### 生成と撮影

GitHub Copilot CLI で GPT-6.3 Astra（`gpt-6.3-astra`、推論量 `medium`）を指定しました。両モデルに同じテーマの依頼文を渡し、各作品を別のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。修正後の `index.js` を共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
絵文字「🐱」を立体化した猫の顔。体は付けず、正面から見て黄色い丸顔、三角の耳とピンクの内耳、額のオレンジの縞3本、光が映る黒い目、ピンクの鼻、笑った口、左右各3本のひげ。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
