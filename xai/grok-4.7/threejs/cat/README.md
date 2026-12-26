## Grok 4.7 + three.js

### Cat No.01

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Grok 4.7 Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

まるい体の茶色い猫です。しっぽを振り、耳と頭を少しずつ動かしながら、時々まばたきします。縦長の画面でひげが見切れるときは、少しズームアウトしてください。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

grok.com の Build Beta で生成しました。モデル名は、生成時にモード選択画面に表示された「Grok 4.7」に基づいています。

Grok が生成した `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。
