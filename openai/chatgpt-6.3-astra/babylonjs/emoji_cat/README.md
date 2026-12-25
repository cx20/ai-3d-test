## ChatGPT GPT-6.3 Astra + Babylon.js

[![🐱 Emoji Cat](screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/html/index.html)

[サンプルを開く](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/html/index.html) · [ソースコード](html/index.js)

ドラッグで回転し、ホイールやピンチで拡大・縮小できます。
[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を [index.js](html/index.js) の全文に置き換えて実行してください。

### ChatGPT Prompt

```
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
```

### 🐱 の特徴と3Dでの表現

| 部位 | 形と色 | Babylon.js での表現 |
| --- | --- | --- |
| 顔 | 頬がふっくらした黄色い丸顔。額にオレンジのしま模様、頬に淡い赤み | 球の下半分を広げ、頂点カラーで模様と赤みを表現 |
| 耳 | 先が少し丸い三角形。内側はピンク | 球を上に向かって細くし、左右に傾けて大小の耳を重ねる |
| 目 | 白い光を映す黒いつぶらな目 | 縦長の楕円体に大小の白い球を配置 |
| 鼻と口 | ピンクの逆三角の鼻と、クリーム色の口元にある左右の弧 | 下に向かって細くした球と、ベジェ曲線に沿ったチューブ |
| ひげ | 左右に3本ずつ広がるこげ茶色の線 | 細いチューブの両端を小さな球で丸める |
