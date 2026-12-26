## GPT-6.3 Astra + three.js

### 🐱 猫の絵文字を3Dで表現した5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックすると最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![ハニーグロス](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/01/html/index.html) | [![ぷっくりバッジ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/02/html/index.html) | [![琥珀のカット](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/03/html/index.html) | [![ピクセルブロック](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/04/html/index.html) | [![ふわまる](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [ハニーグロス](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/01/html/index.html) | 丸くふくらんだ頬に沿ってオレンジ色の縞が続きます。角度を変えると、額や耳の光沢が際立ちます。 |
| 02 | [ぷっくりバッジ](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/02/html/index.html) | こげ茶色で縁取った顔に、目や鼻、縞を重ねました。横から見ると、それぞれの厚みがわかります。 |
| 03 | [琥珀のカット](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/03/html/index.html) | 三角形の面ごとに色を変え、耳の折れ目や頬の丸みを表現したローポリの猫です。 |
| 04 | [ピクセルブロック](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/04/html/index.html) | 小さな立方体を積み重ねて、ひげの先までドット絵のように仕上げました。横から見ると後頭部にも丸みがあります。 |
| 05 | [ふわまる](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/emoji_cat/history/05/html/index.html) | ふっくらした頬はつやを抑え、大きな瞳には白と金色の光を入れました。 |

### 依頼文

```
GPT-6.3 Astra + three.js の絵文字版の猫（emoji_cat）のサンプルも同様に追加してもらえますか？
```

### 🐱（U+1F431）の特徴

5例とも正面から見た猫の顔だけを作りました。制作前に GPT-6.3 Astra が挙げた特徴は次のとおりです。

| 部位 | 形と色 |
| --- | --- |
| 顔 | 頬が丸く張った、やや横長の黄金色の顔 |
| 耳 | 上に突き出た三角形。内側はサーモンピンク |
| 縞 | 額に短い縦縞、頬に横縞。どちらも濃いオレンジ色 |
| 目 | こげ茶色の丸い目 |
| 鼻と口 | 小さなピンクの逆三角形の鼻と、左右に弧を描く口。口元はクリーム色 |
| ひげ | 頬から左右に広がる細いこげ茶色の線 |

### 制作と比較の条件

Babylon.js 版と同じく、テクスチャを使わずにメッシュの形と色で 🐱 を再現する課題です。今回は GPT-6.3 Astra に、同じ絵文字を異なる造形で表す5例をまとめて依頼しました。

各作品の `index.js` で形や配色を決め、[メッシュと照明を作る関数](emoji-kit.js) と [カメラ操作と描画の処理](viewer.js) を共用しています。描画には three.js r180 と OrbitControls を使用しています。

正面と斜めから形を確認し、No.01 と No.03 の縞の形や陰影を調整しました。サムネイルは Chrome で各作品を開いたときの画面を 640 × 640 px で撮影したものです。

[同じモデルの Babylon.js 版](../../babylonjs/emoji_cat/README.md) · [絵文字版の猫の一覧](../../../../tag/model/emoji_cat/README.md)
