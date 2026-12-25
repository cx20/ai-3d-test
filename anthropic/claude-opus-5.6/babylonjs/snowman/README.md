## Claude Opus 5.6 + Babylon.js

### ⛄ 同じプロンプトから、場面を変えた5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 朝の雪原 | No.02 夜の灯り | No.03 スノードーム | No.04 春、溶けかけ | No.05 夕暮れの親子 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/snowman/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/snowman/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/snowman/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/snowman/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/snowman/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。プロンプトの自由度が高いため、場面を毎回変えています。描画結果を見ながら、陰影や部品の位置を数回調整しました。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。

### Claude Prompt

```
ja : Babylon.jsで雪だるまを作るサンプルを教えてください。

en : Please give me a sample to make a snowman with Babylon.js.
```

### 各サンプルの内容

モデルデータや画像は使わず、すべてコードで形と色を作っています。

| No. | 場面 | 見どころ |
| --- | --- | --- |
| 01 | 朝の雪原 | 手で丸めたような凹凸のある雪玉に、バケツの帽子と、うね編みのマフラー。雪原には足あとが続く |
| 02 | 夜の灯り | 体に巻いた電球とランタンの光を、距離に応じて雪の頂点カラーに焼き込み、色とりどりに照らす。電球は明滅する |
| 03 | スノードーム | ふちが白く光るガラス球の中を雪が舞う。木目の台座に、真ちゅうの帯と雪の結晶の銘板 |
| 04 | 春、溶けかけ | すそが広がった体に、ずり落ちた麦わら帽子と垂れた鼻。しずく、波紋、ちょうちょの羽が動く |
| 05 | 夕暮れの親子 | 1本のマフラーを親子で分け合う。足もとには、葉の耳と南天の実の目の雪うさぎ |

どの作品も、雪は球や地面の頂点を滑らかなノイズで動かし、法線を少し乱して粒の質感を出しています。降る雪・草・花は thin instance で描いています。
