## Grok 4.7 + WebGPU

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/emoji_cat/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [three.js 版](../../threejs/emoji_cat/README.md) · [WebGL 2 版](../../webgl/emoji_cat/README.md) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

三角形をまとめて1回の描画命令で猫の顔を描きます。初期視点では顔の正面が暗く、横に回すと額の縞や口が顔の表面から少し離れていることが分かります。

### 生成と撮影

GitHub Copilot CLI で Grok 4.7（`grok-4.7`、推論量 `low`）を指定しました。各作品は別々のセッションで生成しました。接続切れを避けるため、プロンプトの末尾で簡潔な実装を依頼しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と WGSL で描画します。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
絵文字「🐱」を立体化した猫の顔。体は付けず、正面から見て黄色い丸顔、三角の耳とピンクの内耳、額のオレンジの縞3本、光が映る黒い目、ピンクの鼻、笑った口、左右各3本のひげ。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

接続が途中で切れるため、検討は短くし、すぐにコード出力を開始してください。基本的な形状と簡潔な照明で十分です。JavaScript と WGSL を合わせて 150 行程度を目安にしてください。
~~~
