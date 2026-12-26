## Claude 3 Opus + Babylon.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude 3 Opus Cat No.01"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

球で作った頭と胴体に、円錐の耳と円柱の脚、しっぽを付けた猫です。初期表示は後ろ姿です。ドラッグして正面に回ると、目と鼻は頭の内側に隠れています。

### プロンプト

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
条件は以下とします。
・外部のモデルファイルや画像、テクスチャは一切読み込まず、Babylon.js の基本形状を組み合わせて猫の全身をコードだけで生成してください。
・createScene関数の部分のみ提示ください。
~~~

### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

耳の生成行を同じモデルの追加回答で差し替え、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ視点を斜め前に移し、全身が収まるように拡大しました。

### 初回の実行結果と追加プロンプト

初回は耳を作る行で `BABYLON.MeshBuilder.CreateCone is not a function` というエラーが発生し、描画が止まりました。同じチャットで次のように依頼しました。

~~~text
Babylon.js 9.40.0 で「BABYLON.MeshBuilder.CreateCone is not a function」というエラーになりました。ほかの部分はそのままで動くように、leftEar を作成する行だけを修正し、差し替え用の1行だけをコードブロックで提示してください。
~~~

初回のコードと追加回答の差分です。

~~~diff
- const leftEar = BABYLON.MeshBuilder.CreateCone("leftEar", {height: earSize, diameter: earSize * 0.7}, scene);
+ const leftEar = BABYLON.CylinderBuilder.CreateCylinder("leftEar", {height: earSize, diameterTop: 0, diameterBottom: earSize * 0.7, tessellation: 16}, scene);
~~~
