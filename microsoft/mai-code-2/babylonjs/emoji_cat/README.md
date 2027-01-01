## MAI Code 2 + Babylon.js

### Emoji Cat No.01 · 猫の顔の絵文字

<a href="https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/babylonjs/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="猫の顔の絵文字" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/babylonjs/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/emoji_cat/README.md) · [ほかの作品](../../../../tag/model/emoji_cat/README.md)

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

黄色い丸顔にピンクの耳と白い光が映る黒い目を付けた猫です。左右のひげは、それぞれ3本が先端付近で交差しています。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で MAI Code 2（`mai-code-2`）を指定し、推論量を `medium` に設定しました。CLI が報告した使用量は 1.59 AI クレジットです。

生成した JavaScript をそのまま使い、Babylon.js 9.40.0 を読み込む HTML を追加しました。Chrome で描画と操作を確認し、640 × 640 px で撮影しました。生成時のカメラは顔を真上から見下ろしていたため、HTML で初期視点を正面に設定し、その状態で撮影しました。[生成時の視点で開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/babylonjs/emoji_cat/history/01/html/index.html?view=original)

### プロンプト

~~~text
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。

Babylon.js 9.40.0 の通常の script で、グローバルに定義済みの engine と canvas を使用し、function createScene() { ... return scene; } のみを提示してください。ArcRotateCamera を canvas に接続してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。
🐱の顔だけを立体で表現してください。ひげと耳の先まで画面に収めてください。特徴の説明はコードの冒頭のコメントに書いてください。正方形の初期画面で正面から表情がよく見え、主役が大きく映る構図にしてください。形状のバランスと質感、柔らかい光と陰影を工夫してください。ドラッグで回転、ホイールでズームできるようにしてください。外部のモデル、画像、テクスチャ、文字描画、通信は使わず、形状と色をコードで作ってください。ツールは使用せず、実行できる JavaScript を1つの javascript コードブロックで提示してください。
~~~
