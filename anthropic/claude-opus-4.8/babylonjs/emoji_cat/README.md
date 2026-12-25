## Claude Opus 4.8 + Babylon.js

### 🐱 同じプロンプトを5回実行した結果（実行結果の揺れ）

同じプロンプトを続けて5回実行し、作り方を指定せずに毎回ゼロから作り直してもらった結果です。どれくらい揺れるかを見るためのもので、技法を割り当てて変えてはいません。画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/emoji_cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/emoji_cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/emoji_cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/emoji_cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。

### Claude Prompt

```
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
```

### 🐱 の特徴

形と配色は Noto Color Emoji の 🐱 を参考にしました。5回とも同じ部品構成・同じ配色から出発しています。

| 部位 | 形 | 色 |
| --- | --- | --- |
| 顔 | 角の丸い、少し下ぶくれの丸顔 | 黄色 `#FFC022` |
| 耳 | 外側がほぼまっすぐ立つ、先の丸い三角形 | 外は顔と同じ黄色、内側は淡いピンク `#FFD0D2` |
| 額の縞 | 頭のてっぺんから下りる2本の帯 | オレンジ `#FF9A30` |
| 目 | 縦長の楕円（小さな白いハイライトつき） | 黒 |
| 鼻と口 | 角の丸い逆三角形の鼻から、ω 形の口が続く | 黒 |
| ひげ | 左右に3本ずつ、短く外へ広がる | 灰色 `#9B9B9B` |

### 実行ごとの揺れ

部品構成と配色は毎回ほぼ同じで、揺れは主に顔の比率・耳の作り方・目や口の大きさ・質感・背景色に出ました。

| No. | 顔の比率 | 耳 | 目 | その他 |
| --- | --- | --- | --- | --- |
| 01 | やや下ぶくれ | 円錐を薄くつぶす | 縦長・中くらい | 背景ミント／標準的な光沢 |
| 02 | 丸みが強い | 三角柱（3角形の面を正面へ） | 大きめの縦長 | 鼻の下に短い縦線を追加／背景ブルー |
| 03 | わずかに縦長 | 大きめの円錐・ほぼ立てる | まん丸に近い大きめ | 背景グリーン／ハイライト大 |
| 04 | 横広でぷっくり | 小さめの円錐 | 小さめ | ひげが長め／背景ラベンダー |
| 05 | 標準的な丸顔 | 三角柱 | 縦長・中くらい | つや消し寄りの質感／背景クリーム |
