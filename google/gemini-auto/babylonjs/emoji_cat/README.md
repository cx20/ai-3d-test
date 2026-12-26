## Gemini (Auto) + Babylon.js

### Emoji Cat No.01

<a href="https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Gemini (Auto) Emoji Cat No.01"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

🐱 を球や円柱、トーラスで表現した猫の顔です。初期表示では後頭部が見えます。左右にドラッグして反対側に回ると、目やひげ、口が見えます。

### プロンプト

~~~text
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
~~~

### 生成と撮影

Gemini のウェブ版で「自動モード」を選びました。実際に使われたモデルのバージョンは画面上で確認できませんでした。

Gemini が生成した `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは撮影時だけカメラを正面に回し、顔全体が収まるように調整した実行画面です。
