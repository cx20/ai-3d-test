## ChatGPT GPT-6.3 Astra + Babylon.js

### ⛄ 同じプロンプトで作った雪だるま5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![雪だるまと小鳥](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/snowman/history/01/html/index.html) | [![シルクハットとモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/snowman/history/02/html/index.html) | [![赤いバケツと雪うさぎ](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/snowman/history/03/html/index.html) | [![夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/snowman/history/04/html/index.html) | [![そり遊び](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/snowman/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

### ChatGPT Prompt

```
GPT-6.3 Astra で雪だるまを作ってもらえますか？
https://github.com/cx20/ai-3d-test/tree/main/tag/model/snowman
```

### 5例を比べると

| No. | 雪玉 | 顔 | 帽子・耳あて | 場面 |
| --- | --- | --- | --- | --- |
| 01 | 2段 | にんじんの鼻、石を並べた口 | 雪柄のニット帽 | 片腕に小鳥がとまっている |
| 02 | 3段 | にんじんの鼻、石を並べた口 | ヒイラギの飾りが付いたシルクハット | モミの木の間で両腕を広げている |
| 03 | 2段 | 鼻を付けず、曲線で描いた口 | 梅の花を飾った赤いバケツ | 足元に雪うさぎがいる |
| 04 | 2段 | にんじんの鼻、曲線で描いた口 | 赤い耳あて | 夜空の下でランタンを持っている |
| 05 | 2段 | にんじんの鼻、笑って閉じた目 | 緑のしま模様のニット帽 | 木のそりに座っている |

### 比較の条件

No.01 は最初の作品をそのまま残しました。初回は描画結果を見ながら形や陰影を調整しています。No.02〜05 は上の依頼文を共通の出発点に、同じ会話で続けて制作しました。カメラ操作や基本図形の処理を共用し、雪だるまや小物の形と配置は各回で個別に記述しています。描画確認後に各回のカメラを調整しました。

同じ会話の文脈と制作中の判断が含まれるため、独立した試行でのランダム性を測る実験には使えません。モデル名は依頼文での指定に基づいています。実行時のモデル名は未確認です。

各画像は Chrome で初期表示を 256 × 256 px で撮影しました。[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。No.01 の降雪と操作ボタンはサンプルページ専用です。
