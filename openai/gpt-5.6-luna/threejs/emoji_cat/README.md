## GPT-5.6 Luna + three.js

### 🐱 猫の絵文字のサンプル5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックで最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![まんまるの瞳](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/01/html/index.html) | [![おやすみ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/02/html/index.html) | [![ウインク](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/03/html/index.html) | [![ぱっと開いた口](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/04/html/index.html) | [![紫の丸眼鏡](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [まんまるの瞳](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/01/html/index.html) | 水色を背景に、額の3本の縞と白い光を映したこげ茶色の目を合わせました。 |
| 02 | [おやすみ](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/02/html/index.html) | 紺色の夜空を背景に、両目を閉じて眠っています。耳の間に金色の輪が浮かびます。 |
| 03 | [ウインク](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/03/html/index.html) | 片方の目を弧にして、ウインクする猫を作りました。 |
| 04 | [ぱっと開いた口](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/04/html/index.html) | 大きな口の中にピンク色の舌がのぞく、驚いた表情です。 |
| 05 | [紫の丸眼鏡](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/threejs/emoji_cat/history/05/html/index.html) | 左右の丸いフレームを鼻の上でつなぎ、顔の側面までつるを伸ばしました。 |

### 🐱（U+1F431）の特徴

黄色い丸顔の上に三角の耳があり、耳の内側と鼻はピンク色です。額にオレンジ色の縞が3本あり、目には白い光が映っています。口は鼻の下で左右に分かれ、ひげは両頬から3本ずつ伸びています。

### 依頼文

~~~
GPT-5.6 Luna + three.js のサンプルも同様に、cat、emoji_cat、snowman の3テーマでそれぞれ5件ずつ追加してもらえますか？
~~~

### 制作と比較の条件

GPT-5.6 Luna に3テーマ各5例をまとめて依頼しました。掲載版は Luna が生成したコードをもとに、Codex で描画を確認しながら修正と加筆を行ったものです。

元の絵文字の色を手がかりに、テクスチャを使わず、メッシュと色指定で5つの表情を作りました。試しに描画してから、カメラの向きと画角、顔と各部品の間隔、額の縞、ひげ、眼鏡の形を調整しました。

各作品の `index.js` に形や配色、最初の視点を記述しています。この5例は[造形や照明の関数](emoji-kit.js)を共用し、全テーマで[描画とカメラ操作](../viewer.js)を共用しています。

three.js r180 と OrbitControls を使用しています。サムネイルは Chrome で各作品を開いたときの画面を 640 × 640 px で撮影しました。

[同じモデルの Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [猫の絵文字の一覧](../../../../tag/model/emoji_cat/README.md)
