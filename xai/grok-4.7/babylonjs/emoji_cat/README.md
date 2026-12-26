## Grok 4.7 + Babylon.js

### 🐱 Emoji Cat No.01

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="Grok 4.7 が生成した猫の顔の絵文字"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

ドラッグで視点を回し、ホイールやピンチで拡大・縮小できます。

### 顔の形と色

Grok 4.7 は 🐱（U+1F431 Cat Face）を正面から見た猫の顔と捉え、Twemoji の配色を参考に次のように分解しました。テクスチャは使わず、各部品の色を `StandardMaterial.diffuseColor` に指定しています。

| 部品 | 形状 | 色 |
| --- | --- | --- |
| 顔 | 横に少し広い楕円体 | `#FFCC4D` |
| 耳の外側 | 左右の三角錐 | `#F18F26` |
| 耳の内側 | 一回り小さい三角錐 | `#FFCC4D` |
| 額の縞 | 縦に細い帯 | `#F18F26` |
| 目 | 左右の球 | `#292F33` |
| 鼻 | 小さな楕円体 | `#E75A70` |
| 口 | リングの一部を顔に埋めた弧 | `#67757F` |
| ほっぺの毛 | 左右に広がる短い帯 | `#FEE7B8` |

### 実行方法

[Babylon.js Playground](https://playground.babylonjs.com/) の JavaScript エディターに `index.js` の全文を貼り付けて実行できます。Grok のコードを `createScene` 関数で囲み、最後に `return scene` を加えました。形状、配色、照明は元のままです。デモページでは縦長画面で顔全体が収まるように画角を調整しています。
