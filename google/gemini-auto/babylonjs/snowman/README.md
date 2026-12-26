## Gemini (Auto) + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Snowman No.01

3つの雪玉に黒い帽子、にんじんの鼻、枝の腕を付けた雪だるまです。

#### プロンプト

~~~text
Babylon.jsで雪だるまを作るサンプルを教えてください。
条件は以下とします。
・CreateScene関数の部分のみ提示ください。
~~~

#### 生成と撮影

Gemini のウェブ版で「自動モード」を選びました。実際に使われたモデルのバージョンは画面上で確認できませんでした。

Gemini が生成した `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは撮影時だけカメラの位置を調整した実行画面です。

### Snowman No.02〜05

Gemini のウェブ版で「自動モード」を選び、場面ごとに新しいチャットで生成しました。使用されたモデルのバージョンは画面では確認できませんでした。

生成した JavaScript は行末の空白を除いてそのまま使いました。外部のモデルや画像は読み込みません。

サムネイルは GPU を使って Chrome で実行した画面です。No.03 は台座まで、No.04 は帽子まで収まるように撮影時だけカメラを調整しました。No.02 と No.05 は初期視点です。

#### プロンプト

Claude 版の雪だるまと比較できるように、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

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
