## Grok 4.7 + Babylon.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、Babylon.js 9.40.0 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 初回 | 19.45 | 描画確認済み |
| No.02 | 再依頼 | 21.22 | 描画確認済み |
| No.03 | 初回 | 15.12 | 描画確認済み |
| No.04 | 初回 | 21.40 | 描画確認済み |
| No.05 | 初回 | 16.41 | 描画確認済み |

#### No.01

黄色い顔に黒い目とピンクの鼻があり、額にはオレンジ色の縞が3本並びます。撮影時だけカメラを少し引き、ひげの先まで画面に収めました。

#### No.02

頬や耳に短い毛を並べた猫です。初期視点ではひげの先が画面からはみ出すため、撮影時だけ視点を引きました。

#### No.03

耳からひげまで小さな立方体で組んだ猫です。撮影時に視点を少し斜めにし、ひげの先が収まるようにカメラを引きました。

#### No.04

耳やひげの先まで角張った形の猫です。額の縞も三角形でできています。

#### No.05

六角形の輪を並べて顔の編み目を表現しています。初期視点は真横で、目と口が顔から離れて見えます。撮影時だけカメラを正面に回して少し引きました。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/emoji_cat)では、No.01 は推論量の記録がありません。No.02〜05 の推論量は `low` です。

### プロンプト

#### No.01

以前の No.01 は元の依頼文が残っていないため、作品の形と配色をもとに依頼文を作成しました。

~~~text
Babylon.js の基本メッシュで絵文字 🐱 の顔だけを3Dで表現してください。
横に少し広い丸顔（#FFCC4D）、三角の耳の外側と額の縞（#F18F26）、耳の内側（#FFCC4D）、黒い目（#292F33）、小さな鼻（#E75A70）、弧を描く口（#67757F）、左右のほっぺの毛（#FEE7B8）を立体的に作ってください。元の絵文字の配色を StandardMaterial.diffuseColor で指定し、外部モデル・画像・テクスチャ・文字描画を使わず、正面から耳の先まで大きく収めてください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{表現方法}` を同じ番号の文に置き換えました。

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

No.02 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~

No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
