## Gemini (Auto) + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 白い胸と足先の猫 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![白い胸と足先の猫](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-auto/babylonjs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Cat No.01

白い胸と足先のある猫です。しっぽを振り、首をかしげます。

#### プロンプト

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
条件は以下とします。
・createScene関数の部分のみ提示ください。
~~~

#### 生成と撮影

Gemini のウェブ版で「自動モード」を選びました。実際に使われたモデルのバージョンは画面上で確認できませんでした。

Gemini が生成した `createScene` 関数をそのまま使い、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは撮影時だけカメラの位置を調整した実行画面です。

### Cat No.02〜05

Gemini のウェブ版で「自動モード」を選び、場面ごとに新しいチャットで生成しました。使用されたモデルのバージョンは画面では確認できませんでした。

外部のモデルや画像は読み込まず、毛並みや小物の模様もコードで描いています。サムネイルは Chrome の実行画面です。デモの初期視点は生成結果のままです。

No.02 は初期視点だと障子で猫が隠れるので、撮影時だけ反対側に回りました。No.03 はかごを上から見下ろし、No.04 は月としっぽ、No.05 は毛糸玉が収まるように視点を調整しました。No.05 の白い毛に黒い点が混じる様子は生成結果のままです。

#### プロンプト

Claude 版の猫と比較できるように、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

- No.02　日なたの縁側で青い座布団に香箱座りをする茶トラ。隣に湯のみと、奥に緑の庭。
- No.03　編みかごで丸くなって眠る三毛猫。閉じた目、体に沿うしっぽ、静かな寝息。
- No.04　満月の夜、屋根の見える塀の上を横向きに歩く黒猫。金色の目、光の当たる輪郭、上向きのしっぽ。
- No.05　段ボール箱から顔と白い前足を出した白黒のハチワレ猫。そばに赤い毛糸玉。

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
場面は「{場面}」
外部モデル、画像、テクスチャを使わず、猫も周囲もすべてコードで立体的に作ってください。猫らしい自然な体形、耳・目・鼻・ひげ・毛並み、照明と接地影にこだわり、正方形の初期画面で猫が大きく見える構図にしてください。ポーズに合う自然なアニメーションを付けてください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~
