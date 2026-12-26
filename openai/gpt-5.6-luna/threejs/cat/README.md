## GPT-5.6 Luna + three.js

### 🐈 猫のサンプル5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックで最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![魚のおもちゃ](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/01/html/index.html) | [![蝶ネクタイでごあいさつ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/02/html/index.html) | [![毛糸玉をぎゅっ](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/03/html/index.html) | [![ランタンと夜のお散歩](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/04/html/index.html) | [![蝶とひと休み](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [魚のおもちゃ](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/01/html/index.html) | おすわりした茶トラのそばに、水色のひれが付いた魚を置きました。 |
| 02 | [蝶ネクタイでごあいさつ](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/02/html/index.html) | 赤い蝶ネクタイをつけた黒猫が、片方の前足を上げてピンクの肉球を見せています。 |
| 03 | [毛糸玉をぎゅっ](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/03/html/index.html) | クリーム色に茶色のぶち模様の猫が、青い毛糸玉を両方の前足で抱えています。 |
| 04 | [ランタンと夜のお散歩](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/04/html/index.html) | 金色の首輪をつけた猫。前足に提げたランタンの光が体を照らします。 |
| 05 | [蝶とひと休み](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/cat/history/05/html/index.html) | 白い猫が目を閉じて、耳元に紫とピンクの蝶をとまらせています。 |

### 依頼文

~~~
GPT-5.6 Luna + three.js のサンプルも同様に、cat、emoji_cat、snowman の3テーマでそれぞれ5件ずつ追加してもらえますか？
~~~

### 制作と比較の条件

GPT-5.6 Luna に3テーマ各5例をまとめて依頼しました。掲載版は Luna が生成したコードをもとに、Codex で描画を確認しながら修正と加筆を行ったものです。

猫の毛色や小物、ポーズを変えた5例です。初稿をもとに、シーンへの部品の追加処理やカメラの向きを修正し、目と口元、前足やしっぽ、接地位置、照明、小物の形を調整しました。

各作品の `index.js` に形や配色、最初の視点を記述しています。この5例は[造形や照明の関数](cat-kit.js)を共用し、全テーマで[描画とカメラ操作](../viewer.js)を共用しています。

three.js r180 と OrbitControls を使用しています。サムネイルは Chrome で各作品を開いたときの画面を 640 × 640 px で撮影しました。

[同じモデルの Babylon.js 版](../../babylonjs/cat/README.md) · [猫の一覧](../../../../tag/model/cat/README.md)
