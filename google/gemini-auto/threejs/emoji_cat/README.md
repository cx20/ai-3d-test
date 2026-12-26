## Gemini (Auto) + three.js

### Emoji Cat No.01

<a href="https://cx20.github.io/ai-3d-test/google/gemini-auto/threejs/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Gemini (Auto) Emoji Cat No.01 (three.js)"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-auto/threejs/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

🐱 の顔を球や円錐、円柱などで表現しています。ひげの先が見切れる場合は、少しズームアウトしてください。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

### プロンプト

~~~text
three.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。

3D表現してほしい{絵文字}は🐱です。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

### 生成と撮影

Gemini のウェブ版で「自動モード」を選びました。使用されたモデルのバージョンは画面上で確認できませんでした。

Gemini が生成した `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけズームアウトし、左右のひげが収まるようにしました。
