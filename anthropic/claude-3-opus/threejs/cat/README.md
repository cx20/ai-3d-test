## Claude 3 Opus + three.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Claude 3 Opus Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

胴体はカプセル、頭は球、耳は円錐、脚としっぽは円柱で組み立てています。外部のモデルや画像は使っていません。目、鼻、口は生成されませんでした。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
外部のモデルファイルや画像、テクスチャは一切読み込まず、three.js の基本形状を組み合わせて猫の全身をコードだけで生成してください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ斜め横から全身を拡大し、しっぽが見えるようにしました。

生成コードがキャンバスを作ってページに追加するため、HTML 側には空のキャンバスを置いていません。
