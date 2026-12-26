## Gemini (Auto) + three.js

### Snowman No.01

<a href="https://cx20.github.io/ai-3d-test/google/gemini-auto/threejs/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Gemini (Auto) Snowman No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-auto/threejs/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

赤いマフラーと黒いシルクハットを身に着けた雪だるまの周りに雪が降ります。初期表示では帽子が画面の上に隠れるため、ズームアウトすると全体が見えます。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

Gemini のウェブ版で「自動モード」を選びました。使用されたモデルのバージョンは画面上で確認できませんでした。

Gemini が生成した `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけズームと表示位置を調整し、帽子から足元まで収めました。
