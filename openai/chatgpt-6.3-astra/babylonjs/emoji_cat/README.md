## ChatGPT GPT-6.3 Astra + Babylon.js

### 🐱 同じプロンプトで生成した5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

No.01 は初回に耳や額の形を調整した作品です。No.02〜05 は同じ会話内で共通のプロンプトに沿って個別に生成し、縦長画面の画角とズーム操作を調整しました。各画像は Chrome で初期表示を 256 × 256 px で撮影しています。

額を見ると、No.01 は頂点カラーで縞を描き、No.03 は縞がほぼ顔に埋まり、No.05 はチューブで縞が盛り上がっています。No.02 と No.04 はひげが直線か曲線かで表情が変わります。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。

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

### No.01 の特徴と3Dでの表現

| 部位 | 形と色 | Babylon.js での表現 |
| --- | --- | --- |
| 顔 | 頬がふっくらした黄色い丸顔。額にオレンジのしま模様、頬に淡い赤み | 球の下半分を広げ、頂点カラーで模様と赤みを表現 |
| 耳 | 先が少し丸い三角形。内側はピンク | 球を上に向かって細くし、左右に傾けて大小の耳を重ねる |
| 目 | 白い光を映す黒いつぶらな目 | 縦長の楕円体に大小の白い球を配置 |
| 鼻と口 | ピンクの逆三角の鼻と、クリーム色の口元にある左右の弧 | 下に向かって細くした球と、ベジェ曲線に沿ったチューブ |
| ひげ | 左右に3本ずつ広がるこげ茶色の線 | 細いチューブの両端を小さな球で丸める |
