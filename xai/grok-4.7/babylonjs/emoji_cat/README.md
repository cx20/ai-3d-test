## Grok 4.7 + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### 🐱 Emoji Cat No.01

#### 顔の形と色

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

#### 実行方法

[Babylon.js Playground](https://playground.babylonjs.com/) の JavaScript エディターに `index.js` の全文を貼り付けて実行できます。Grok のコードを `createScene` 関数で囲み、最後に `return scene` を加えました。形状、配色、照明は元のままです。デモページでは縦長画面で顔全体が収まるように画角を調整しています。

### Emoji Cat No.02〜05

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定し、推論量を `low` に設定しました。表現方法ごとに新しいセッションで生成しました。

生成した JavaScript は行末の空白を除いてそのまま使いました。外部のモデルや画像は読み込みません。

サムネイルは GPU を使って Chrome で実行した画面です。No.02〜05 はすべて、デモを開くと猫の顔の裏側が映ります。左右にドラッグして半周すると顔が見えます。撮影時だけカメラを正面に回し、耳とひげの先が収まるように構図を調整しました。

#### プロンプト

Claude 版や Gemini 版の絵文字の猫と比較できるように、次の4種類の表現方法を指定しました。各回のプロンプトでは、下の `{表現方法}` に対応する文を入れています。

- No.02　毛並み。短いふわふわした毛を顔や耳に生やし、毛の流れを細かいメッシュで表現。
- No.03　ブロック。小さな立方体を積んだ立体的なボクセルアート。顔のパーツも角ばった形。
- No.04　多面体。大きな三角形の面と陰影が見えるローポリの立体。
- No.05　あみぐるみ。太い毛糸で編んだぬいぐるみのように、立体的な編み目を顔一面に並べる。

~~~text
Babylon.js の基本メッシュで絵文字 🐱 の顔だけを3Dで表現してください。
表現方法は「{表現方法}」
黄色い丸顔、三角の耳、額の縞、黒い目、小さな鼻、ω形の口と左右のひげを、元の絵文字の配色で作ってください。顔の部品は表面に沿って埋まらないように置き、正面から耳とひげの先まで大きく収めてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~
