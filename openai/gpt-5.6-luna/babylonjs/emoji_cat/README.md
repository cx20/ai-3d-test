## ChatGPT GPT-5.6 Luna + Babylon.js

### 🐱 同じプロンプトで生成した5例

提示されたプロンプトを共通条件にして、同じ絵文字（🐱）を5回 3D 表現した例です。画像をクリックすると各回の Babylon.js サンプルを開けます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/emoji_cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/emoji_cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/emoji_cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/emoji_cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

### 共通プロンプト

```
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
```

### 5例の違い

| No. | 顔・耳 | 表情・ディテール |
| --- | --- | --- |
| 01 | 丸い顔と標準的な三角耳 | 正面の黒目、ピンクの鼻、左右3本のひげ |
| 02 | 頬を強調した横長の顔 | 大きなハイライトと太めの額縞 |
| 03 | 耳を外側へ傾けた顔 | 眠そうな目と短い口、淡い頬の赤み |
| 04 | 少し縦長の顔 | 片目を細めた表情と長いひげ |
| 05 | 耳を大きくした顔 | 大きな目、細い額縞、丸い口元 |

どの回もテクスチャを使わず、Babylon.js の基本 mesh とマテリアルの色だけで構成しています。Babylon.js Playground では、各 `index.js` の全文を JavaScript エディターに置き換えて実行してください。
