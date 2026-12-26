## Claude 3 Opus + three.js

### Snowman No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude 3 Opus Snowman No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

灰色の背景に、大小3つの白い球を積み重ねた雪だるまです。顔や腕などのパーツはありません。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

生成コードが `#myCanvas` を参照するため、HTML のキャンバスに `id="myCanvas"` を指定しています。
