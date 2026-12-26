## Claude Opus 4.8 + three.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude Opus 4.8 Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

丸い胴体と上向きに曲がったしっぽが特徴の茶色い猫です。床の上でゆっくりと回転します。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

Claude Code で Claude Opus 4.8（`claude-opus-4-8`）を指定して生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ視点を少し正面に回し、両目としっぽが見える位置で撮影しました。
