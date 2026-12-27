## Gemini 4 Neon + WebGPU

### Snowman No.01 · 雪だるまとモミの木

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgpu/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="雪だるまとモミの木" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgpu/snowman/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/snowman/README.md) · [three.js 版](../../threejs/snowman/README.md) · [WebGL 2 版](../../webgl/snowman/README.md) · [ほかの作品](../../../../tag/model/snowman/README.md)

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

雪の積もったモミの木と、縞模様のマフラーを巻いた雪だるまをメッシュで作っています。シャドウマップで地面に影を落とし、手前と奥に雪を降らせています。

### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`、推論量 `medium`）を指定しました。各作品は別々のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と WGSL で描画します。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
雪原に立つ3段の雪だるま。黒いシルクハット、赤いマフラー、石の目と笑った口、にんじんの鼻、枝の両腕、ボタン。近くに雪の積もったモミの木と小さなランタン。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
