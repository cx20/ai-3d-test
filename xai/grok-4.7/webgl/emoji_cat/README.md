## Grok 4.7 + WebGL 2

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/emoji_cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [three.js 版](../../threejs/emoji_cat/README.md) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

黄色い顔に、三角の耳と額の縞を重ねています。口は小さな球を弧状に並べた形で、正面からは口角が下がって見えます。左右のひげはそれぞれ途中で交差します。指定した笑顔とは異なりますが、出力された形を残しています。

### 生成と撮影

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定しました。推論量は `low` です。他のモデルと同じプロンプトでは接続が切れ、コードを取得できませんでした。この作品のみ末尾に実装の長さの目安を追加して再依頼しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
絵文字「🐱」を立体化した猫の顔。体は付けず、正面から見て黄色い丸顔、三角の耳とピンクの内耳、額のオレンジの縞3本、光が映る黒い目、ピンクの鼻、笑った口、左右各3本のひげ。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

接続が途中で切れるため、短時間で出力を完了できる小さなサンプルにしてください。基本的な形状と簡潔な照明で十分です。検討は短くし、すぐコードの出力を開始してください。全体の目安は JavaScript と GLSL を合わせて 150 行程度です。
~~~
