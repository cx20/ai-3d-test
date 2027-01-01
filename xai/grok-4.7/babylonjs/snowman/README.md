## Grok 4.7 + Babylon.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

No.01 では「手を振る」と「手を下ろす」で雪だるまの右腕の動きを切り替えられます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、Babylon.js 9.40.0 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 初回 | 14.86 | 描画確認済み |
| No.02 | 自動再試行 | 17.62 | 描画確認済み |
| No.03 | 初回 | 8.52 | 描画確認済み |
| No.04 | 初回 | 11.04 | 描画確認済み |
| No.05 | 初回 | 11.52 | 描画確認済み |

#### No.01

マフラーの部品は雪玉の内側にあり、外からは赤い部分がほとんど見えません。撮影時は操作パネルを隠し、手を振るところが見えるようにカメラを近づけました。

#### No.02

夕暮れの雪原に立つ3段の雪だるまとモミの木です。帽子は赤いバケツのような形になりました。

#### No.03

赤いバケツの雪だるまと、透明なドームの中を舞う雪です。木の台座まで見えるように撮影時だけカメラを引きました。

#### No.04

初期表示では雪だるまの背中が見えるため、撮影時だけカメラを正面に回しました。

#### No.05

親子の雪だるまが寄り添い、足元に赤い目の雪うさぎがいます。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/snowman)では、No.01 は grok.com の Build Beta で作成されました。No.02〜05 の推論量は `low` です。以前の No.01 の [描画処理](https://github.com/cx20/ai-3d-test/blob/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/snowman/history/01/original/src/components/snowman-scene.tsx) と [操作画面](https://github.com/cx20/ai-3d-test/blob/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/snowman/history/01/original/src/routes/index.tsx) も参照できます。

### プロンプト

#### No.01

以前の No.01 は元の依頼文が残っていないため、作品の見た目と操作パネルの仕様をもとに依頼文を作成しました。

~~~text
Babylon.jsで雪だるまを作るサンプルを教えてください。
青空の下の雪面に、大きさの異なる白い球を3つ重ねた雪だるま。黒い目とボタン、にんじんの鼻、紺のシルクハット、赤いマフラー、円柱で作った両腕。顔がよく見える斜め前から、縦長画面でも全身が収まるようにしてください。外部のモデル・画像・テクスチャは使わないでください。
「手を振る」ボタンは既存の HTML 側にあります。scene.metadata = { waving: false } を設定し、ボタンが書き換える scene.metadata.waving が true の間は右腕を大きく振り、false の間はゆっくり小さく揺らしてください。
Babylon.js 9.40.0 で engine と canvas は定義済みです。ArcRotateCamera で回転・ズームできる createScene 関数のみを1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{場面}` を同じ番号の文に置き換えました。

- No.02　夕方の野原。赤いニット帽と緑のマフラーの3段の雪だるま、隣に雪をかぶったモミの木。
- No.03　スノードーム。木の台座と透明なガラス球の中に、赤いバケツをかぶった雪だるまと舞う雪。
- No.04　星空の夜。紺のシルクハットとオレンジのマフラーの雪だるま、足元に暖かく光るランタン。
- No.05　朝の雪原。背の高い親と小さな子の雪だるまが寄り添い、足元には赤い目の雪うさぎ。

~~~text
Babylon.jsで雪だるまを作るサンプルを教えてください。
場面は「{場面}」
黒い目、にんじんの鼻、枝の腕を付けてください。正方形の画面で顔がよく見え、全体が大きく収まる初期視点にしてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
Babylon.js 9.40.0 で engine と canvas は定義済みです。ArcRotateCamera で回転・ズームできる createScene 関数のみを1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~

No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
