## Claude Opus 4.8 + three.js

### Snowman No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude Opus 4.8 Snowman No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

大小2つの雪玉を重ね、にんじんの鼻と黒いボタンを3つ付けた雪だるまです。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

Claude Code で Claude Opus 4.8（`claude-opus-4-8`）を指定して生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。
