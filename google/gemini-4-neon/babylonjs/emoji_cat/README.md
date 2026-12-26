## Gemini 4 Neon + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Emoji Cat No.01

🐱 の黄色い顔に、額と両頬の縞模様、ピンクの鼻、左右3本ずつのひげを付けています。

#### プロンプト

~~~text
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
~~~

#### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定して生成しました。

生成された `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

#### 実行時の注意

生成コードは `new BABYLON.Scene(sceneEngine || engine)` を呼び出します。`engine` だけを定義した HTML で実行すると、`sceneEngine is not defined` というエラーで停止しました。デモでは HTML 側で `const sceneEngine = engine;` を追加し、同じエンジンを両方の名前で参照できるようにしています。

### Emoji Cat No.02〜05

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定し、表現方法ごとに新しいセッションで生成しました。

生成した JavaScript は行末の空白を除いてそのまま使いました。毛並みや編み目もメッシュと色で表現しており、外部のモデルや画像は読み込みません。

サムネイルは GPU を使って Chrome で実行した画面です。No.02 はひげの先まで入るよう、撮影時だけ少し離れて注視点を調整しました。No.03〜05 は初期視点で撮影しました。

#### プロンプト

Claude 版の絵文字の猫と比較できるように、次の4種類の表現方法を指定しました。各回のプロンプトでは、下の `{表現方法}` に対応する文を入れています。

- No.02　毛並み。短いふわふわした毛を顔や耳に生やし、毛の流れを細かいメッシュで表現。
- No.03　ブロック。小さな立方体を積んだ立体的なボクセルアート。顔のパーツも角ばった形。
- No.04　多面体。大きな三角形の面と陰影が見えるローポリの立体。
- No.05　あみぐるみ。太い毛糸で編んだぬいぐるみのように、立体的な編み目を顔一面に並べる。

~~~text
Babylon.js の基本メッシュで絵文字 🐱 の顔だけを3Dで表現してください。
表現方法は「{表現方法}」
黄色い丸顔、三角の耳、額の縞、黒い目、小さな鼻、ω形の口と左右のひげを、元の絵文字の配色で作ってください。顔の部品は表面に沿って埋まらないように置き、正面から耳とひげの先まで大きく収めてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~
