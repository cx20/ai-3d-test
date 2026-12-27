## Grok 4.7 + WebGPU

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/cat/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [WebGL 2 版](../../webgl/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

緑の目と鈴に光沢があり、足元に縞模様の毛糸玉があります。横から見ると、しっぽの先で球が離れているのが分かります。

[初回のコード](history/01/original/index.js) は光の方向を求める際に `hypot` を初期化前に参照して停止しました。Grok の修正回答に従い、`const hypot = Math.hypot;` を光の方向の計算より前に移しました。

### 生成と撮影

GitHub Copilot CLI で Grok 4.7（`grok-4.7`、推論量 `low`）を指定しました。各作品は別々のセッションで生成しました。接続切れを避けるため、プロンプトの末尾で簡潔な実装を依頼しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と WGSL で描画します。修正後の `index.js` を共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

接続が途中で切れるため、検討は短くし、すぐにコード出力を開始してください。短時間で出力を完了できるコンパクトな実装にしてください。
~~~
