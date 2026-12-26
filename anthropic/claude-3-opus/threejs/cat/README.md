## Claude 3 Opus + three.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude 3 Opus Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

**実行結果は黒い画面です。** 生成コードは `GLTFLoader` で `path/to/cat.glb` を読み込みますが、回答にはモデルファイルが含まれていません。ローカルでの実行時には読み込みが 404 で失敗し、猫は表示されませんでした。比較のため、別のモデルファイルは補っていません。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。
