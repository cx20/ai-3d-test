## Gemini 4 Neon + three.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Gemini 4 Neon Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

鈴の付いた赤い首輪をした茶トラの猫です。座ったまましっぽを揺らし、ゆっくりと首をかしげます。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定して生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。
