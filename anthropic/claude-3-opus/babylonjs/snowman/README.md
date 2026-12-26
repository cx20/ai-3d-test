## Claude 3 Opus + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 赤いマフラー | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![赤いマフラー](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Snowman No.01

大小2つの球に黒い目とオレンジ色の鼻、茶色い腕を付けた雪だるまです。マフラーの赤い輪は縦向きです。初期表示では頭が画面外にあるため、ズームアウトして反対側に回すと顔が見えます。

#### プロンプト

~~~text
Babylon.jsで雪だるまを作るサンプルを教えてください。
条件は以下とします。
・外部のモデルファイルや画像、テクスチャは一切読み込まず、Babylon.js の基本形状を組み合わせて雪だるまをコードだけで生成してください。
・CreateScene関数の部分のみ提示ください。
~~~

#### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけカメラを正面側に回し、頭から足元まで収まるように注視点を上げました。

### Snowman No.02〜05

No.02〜05 は claude.ai で「Opus 3」を選び、場面ごとに新規チャットで生成しました。

サムネイルは Chrome の実行画面です。初期表示では背中が見えたり頭が切れたりするため、撮影時だけ正面側に回し、距離と注視点を調整しました。No.03 の雪だるまが台座から浮く様子や、No.04 の縦向きのマフラーは生成結果のままです。

#### No.03 と No.04 の追加依頼

どちらも最初の回答が外部画像を参照していたため、同じモデルに雪と星を小さな球で描くよう依頼しました。No.03 は追加の物理エンジンを使わずに動くよう再度依頼し、降雪処理だけを置き換えました。

~~~text
外部画像・テクスチャを使わないよう、// 雪パーティクル から snowParticles.start(); までの置き換え部分だけを1つのコードブロックで提示してください。Babylon.js の小さな白い球のインスタンスでドームの中に雪を降らせてください。

このサンプルでは物理エンジンも使えません。PhysicsImpostor なしで、scene.registerBeforeRender で y 座標を更新して降らせる形にしてください。外部画像・テクスチャなしで、先ほどと同じ雪パーティクルの置き換え部分だけを1つのコードブロックで提示してください。
~~~

No.04 は星空を描く関数だけを置き換えました。

~~~text
外部画像・テクスチャと BABYLON.PointsMaterial を使わないように、createStarfield 関数だけを1つのコードブロックで再提示してください。Babylon.js の小さな白い球のインスタンスで星空を表現してください。
~~~

#### プロンプト

既存の Babylon.js 版を参考に、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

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
