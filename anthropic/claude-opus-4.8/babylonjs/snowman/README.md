## Claude Opus 4.8 + Babylon.js

### ⛄ 同じプロンプトを5回実行した結果（実行結果の揺れ）

同じプロンプトを続けて5回実行し、毎回ゼロから作り直してもらった結果です。プロンプトの自由度が高いぶん、emoji_cat よりも揺れが大きく、段数・帽子・情景（時間帯）・小物・同伴者まで毎回変わりました。画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/snowman/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/snowman/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/snowman/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/snowman/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/babylonjs/snowman/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。モデルデータや画像は使わず、すべてコードで形と色を作っています。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。

### Claude Prompt

```
ja : Babylon.jsで雪だるまを作るサンプルを教えてください。

en : Please give me a sample to make a snowman with Babylon.js.
```

### 実行ごとの揺れ

石炭の目・にんじんの鼻・枝の腕・マフラーという定番の構成は毎回ほぼ共通で、揺れは段数・帽子の種類・情景・小物に出ました。

| No. | 情景 | 段数 | 帽子 | 主な違い・小物 |
| --- | --- | --- | --- | --- |
| 01 | 朝の雪原 | 2段 | 黒いシルクハット | 赤いマフラー、枝の腕、降る雪 |
| 02 | 夕方の野原 | 3段 | 赤いニット帽（ぼんぼり付き） | 緑のマフラー、かたわらにモミの木 |
| 03 | 昼の雪原 | 2段 | 赤いバケツの帽子 | 水色のマフラー、青いイヤーマフ |
| 04 | 星空の夜 | 2段 | 紺のシルクハット | オレンジのマフラー、灯るランタン、星 |
| 05 | 朝の雪原（親子） | 大小2体 | なし | 1本の赤いマフラーを分け合う、足もとに雪うさぎ |

降る雪は thin instance で描き、地面は球をなだらかに変形させています。
