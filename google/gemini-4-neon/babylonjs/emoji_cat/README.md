## Gemini 4 Neon + Babylon.js

### Emoji Cat No.01

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Gemini 4 Neon Emoji Cat No.01"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

🐱 の黄色い顔に、額と両頬の縞模様、ピンクの鼻、左右3本ずつのひげを付けています。

### プロンプト

~~~text
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
~~~

### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定して生成しました。

生成された `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

### 実行時の注意

生成コードは `new BABYLON.Scene(sceneEngine || engine)` を呼び出します。`engine` だけを定義した HTML で実行すると、`sceneEngine is not defined` というエラーで停止しました。デモでは HTML 側で `const sceneEngine = engine;` を追加し、同じエンジンを両方の名前で参照できるようにしています。
