## MAI Code 2 + Babylon.js

### Cat No.01 · 緑の目の茶トラ

<a href="https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/babylonjs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="緑の目の茶トラ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/babylonjs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

額に3本の縞があり、しっぽをくるりと曲げた茶トラです。横から見ると、前足の先が脚から少し離れているのが分かります。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で MAI Code 2（`mai-code-2`）を指定し、推論量を `medium` に設定しました。CLI が報告した使用量は 1.50 AI クレジットです。

生成した JavaScript をそのまま使い、Babylon.js 9.40.0 を読み込む HTML を追加しました。Chrome で描画と操作を確認し、640 × 640 px で撮影しました。サムネイルは初期視点のまま撮影しました。

### プロンプト

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
条件は以下とします。
・createScene関数の部分のみ提示ください。

Babylon.js 9.40.0 の通常の script で、グローバルに定義済みの engine と canvas を使用し、function createScene() { ... return scene; } のみを提示してください。ArcRotateCamera を canvas に接続してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。
主役の全身が画面に収まるようにしてください。正方形の初期画面で正面から表情がよく見え、主役が大きく映る構図にしてください。形状のバランスと質感、柔らかい光と陰影を工夫してください。ドラッグで回転、ホイールでズームできるようにしてください。外部のモデル、画像、テクスチャ、文字描画、通信は使わず、形状と色をコードで作ってください。ツールは使用せず、実行できる JavaScript を1つの javascript コードブロックで提示してください。
~~~
