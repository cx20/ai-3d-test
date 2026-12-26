## Claude 3 Opus + Babylon.js

### Snowman No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude 3 Opus Snowman No.01"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

大小2つの球に黒い目とオレンジ色の鼻、茶色い腕を付けた雪だるまです。マフラーの赤い輪は縦向きです。初期表示では頭が画面外にあるため、ズームアウトして反対側に回すと顔が見えます。

### プロンプト

~~~text
Babylon.jsで雪だるまを作るサンプルを教えてください。
条件は以下とします。
・外部のモデルファイルや画像、テクスチャは一切読み込まず、Babylon.js の基本形状を組み合わせて雪だるまをコードだけで生成してください。
・CreateScene関数の部分のみ提示ください。
~~~

### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけカメラを正面側に回し、頭から足元まで収まるように注視点を上げました。
