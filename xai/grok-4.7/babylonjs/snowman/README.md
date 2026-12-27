## Grok 4.7 + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### ⛄ 雪だるま · Snowman No.01

「手を振る」を押すと、雪だるまが右腕を大きく振ります。「手を下ろす」を押すと、ゆっくりと小さく揺れる動きに戻ります。ドラッグで視点を回し、ホイールやピンチで拡大・縮小できます。

#### 部品と配色

大きさの異なる3つの球を重ね、テクスチャを使わずに各部品の色を指定しています。

| 部品 | メッシュ | 色 |
| --- | --- | --- |
| 体（下・中・頭） | 球を3つ | `#F4F7FB` |
| 目・ボタン | 小さな球 | `#2C333A` |
| 鼻・腕 | 先を細くした円柱と通常の円柱 | `#F18F26` |
| 帽子 | 円柱を2つ | `#1F3A5F` |
| マフラー | トーラスと直方体 | `#C23B3B` |
| 雪面 | 平面 | `#E7EEF4` |

#### 生成と掲載について

Grok のワークスペースから、[雪だるまの描画処理](history/01/original/src/components/snowman-scene.tsx) と [操作画面](history/01/original/src/routes/index.tsx) を HTML と JavaScript に移植しました。モデル名は前作の猫と同じく、Build Beta の画面表示に基づきます。

Babylon.js は元のプロジェクトと同じ 9.40.0 です。形状、配色、照明、腕の動きはそのままに、最初から目と鼻が見えるようカメラを背面から斜め前に移し、縦長の画面でも全身が収まるようにしました。サムネイルは手を振っているところを、操作画面を隠して撮影しました。

### Snowman No.02〜05

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定し、推論量を `low` に設定しました。場面ごとに新しいセッションで生成しました。

生成した JavaScript は行末の空白を除いてそのまま使いました。外部のモデルや画像は読み込みません。

サムネイルは GPU を使って Chrome で実行した画面です。No.02 は木が雪だるまに重なり、No.03 は背面、No.04 は横からの表示になるため、この3件は撮影時だけカメラを動かしました。No.05 は初期視点のままです。No.02 の腕から小枝が離れているのは生成時のままです。

#### プロンプト

Claude 版や Gemini 版の雪だるまと比較できるように、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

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
