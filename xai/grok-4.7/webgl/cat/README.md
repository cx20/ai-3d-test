## Grok 4.7 + WebGL 2

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

距離関数を使って猫と毛糸玉を定義し、フラグメントシェーダー内でレイマーチングして描いています。額の上に内耳のピンクの部分が見えるなど、生成時の形を残しています。

正方形の画面では初期視点が近いため、耳や足元が画面の外に出ます。ホイールを下に回すと、しっぽや足元の毛糸玉まで見られます。

### 生成と撮影

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定しました。推論量は `low` です。テーマごとに両モデルへ同じプロンプトを渡し、各作品を別のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。生成した `index.js` は行末の空白を除いてそのまま使い、共通の HTML に組み込みました。サムネイルは Chrome でホイール操作だけで視点を引き、640 × 640 px で撮影しました。初期視点のコードは変更していません。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
