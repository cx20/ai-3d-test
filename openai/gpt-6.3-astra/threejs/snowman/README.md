## GPT-6.3 Astra + three.js

### ⛄ 雪だるまのサンプル5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックすると最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![小鳥のお客さま](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/01/html/index.html) | [![オーロラの灯り](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/02/html/index.html) | [![梅咲く雪の日](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/03/html/index.html) | [![パウダースノー](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/04/html/index.html) | [![雪のパティシエ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [小鳥のお客さま](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/01/html/index.html) | ヒイラギを飾ったシルクハットの雪だるま。枝の腕にコマドリがとまっています。 |
| 02 | [オーロラの灯り](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/02/html/index.html) | 黄色いニット帽とミトンを着け、月明かりの下でランタンを掲げています。 |
| 03 | [梅咲く雪の日](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/03/html/index.html) | 赤と青のバケツをかぶった親子の足元に、小さな雪うさぎがいます。 |
| 04 | [パウダースノー](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/04/html/index.html) | ゴーグルを着けたスキーヤー。ターンの後ろに雪が舞い、マフラーがなびいています。 |
| 05 | [雪のパティシエ](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/snowman/history/05/html/index.html) | クッキーの台に立ち、ジンジャーブレッドとキャンディーを手にウインクしています。 |

### 依頼文

```
GPT-6.3 Astra + three.js のサンプルも追加してもらえますか？
https://github.com/cx20/ai-3d-test/tree/main/tag/model/snowman
```

### 制作と比較の条件

GPT-6.3 Astra に、場面や表情が異なる雪だるま5例をまとめて依頼しました。5例は同じ制作過程で作られ、[雪だるまや背景を作る関数](snow-kit.js) と [カメラ操作と描画の処理](viewer.js) を共用しています。各作品の形や配置は、個別の `index.js` で指定しています。

three.js r180 と OrbitControls を使用しています。Chrome で描画を確認し、No.02・03・05 の画角、No.03 の夕日と No.05 の注視点を調整してから、初期表示を 640 × 640 px で撮影しました。

[同じモデルの Babylon.js 版](../../babylonjs/snowman/README.md) · [雪だるまの一覧](../../../../tag/model/snowman/README.md)
