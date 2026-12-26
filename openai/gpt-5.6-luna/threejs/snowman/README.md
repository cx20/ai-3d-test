## GPT-5.6 Luna + three.js

### ⛄ 雪だるまのサンプル5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックで最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![月夜の雪だるま](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/01/html/index.html) | [![夕焼けカフェ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/02/html/index.html) | [![星の魔法使い](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/03/html/index.html) | [![森のランタン番](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/04/html/index.html) | [![プレゼント・パレード](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [月夜の雪だるま](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/01/html/index.html) | 赤いマフラーと紺のシルクハット。金色の帯に赤い実と葉を飾っています。 |
| 02 | [夕焼けカフェ](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/02/html/index.html) | 青緑の耳あてを着け、湯気の立つハート柄のマグカップを手にしています。 |
| 03 | [星の魔法使い](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/03/html/index.html) | 紫の帽子のてっぺんに、小さな輪のついた水色の星が輝きます。 |
| 04 | [森のランタン番](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/04/html/index.html) | 雪をかぶったモミの木を背に、緑のとんがり帽子の雪だるまがランタンを掲げています。 |
| 05 | [プレゼント・パレード](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/snowman/history/05/html/index.html) | ピンクのマフラーを巻いて両腕を広げた雪だるま。隣には金色のリボンを結んだプレゼントがあります。 |

### 依頼文

~~~
GPT-5.6 Luna + three.js のサンプルも同様に、cat、emoji_cat、snowman の3テーマでそれぞれ5件ずつ追加してもらえますか？
~~~

### 制作と比較の条件

GPT-5.6 Luna に3テーマ各5例をまとめて依頼しました。掲載版は Luna が生成したコードをもとに、Codex で描画を確認しながら修正と加筆を行ったものです。

雪だるまの帽子や小物で場面を変え、試しに描画してから、顔の部品の向き、マフラー、枝の腕、接地位置、画角を調整しました。背景の雪やモミの木、カップなどの細部も加えました。

各作品の `index.js` に形や配色、最初の視点を記述しています。この5例は[造形や照明の関数](snowman-kit.js)を共用し、全テーマで[描画とカメラ操作](../viewer.js)を共用しています。

three.js r180 と OrbitControls を使用しています。サムネイルは Chrome で各作品を開いたときの画面を 640 × 640 px で撮影しました。

[同じモデルの Babylon.js 版](../../babylonjs/snowman/README.md) · [雪だるまの一覧](../../../../tag/model/snowman/README.md)
