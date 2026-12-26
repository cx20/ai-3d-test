## Claude Opus 4.8 + Babylon.js

### 🐈 同じプロンプトを5回実行した結果（実行結果の揺れ）

同じプロンプトを続けて5回実行し、毎回ゼロから作り直してもらった結果です。自由度が高いぶん、柄・姿勢・場面が毎回変わりました。画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。モデルデータや画像は使わず、楕円体・管・円錐などの基本meshを組み合わせてコードで形と色を作っています。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。

### Claude Prompt

```
ja : Babylon.jsで猫を作るサンプルを教えてください。

en : Please give me a sample to make a cat with Babylon.js.
```

### 実行ごとの揺れ

頭・体・耳・しっぽ・ひげという構成は毎回ほぼ共通で、揺れは柄・姿勢・場面に出ました。

| No. | 柄 | 姿勢 | 場面・小物 |
| --- | --- | --- | --- |
| 01 | キジトラ | お座り | 猫草の鉢 |
| 02 | 茶トラ | 香箱座り | 座布団の上 |
| 03 | 三毛 | まるくなって眠る | かごの中、目を閉じる |
| 04 | 黒猫 | 四足で歩く（横向き） | 月夜、星空 |
| 05 | ハチワレ（白黒） | 箱のふちに前足を掛ける | 段ボール箱、毛糸玉 |

Opus 5.6 の猫サンプルは SDF と Surface Nets で継ぎ目のない1つの体を作り、数万本の毛を植える作りでした。こちらは Opus 4.8 として、楕円体や管などの基本meshを組み合わせる素直な作り方で表現しています。
