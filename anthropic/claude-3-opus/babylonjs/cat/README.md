## Claude 3 Opus + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 球と円柱の猫 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![球と円柱の猫](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/babylonjs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Cat No.01

球で作った頭と胴体に、円錐の耳と円柱の脚、しっぽを付けた猫です。初期表示は後ろ姿です。ドラッグして正面に回ると、目と鼻は頭の内側に隠れています。

#### プロンプト

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
条件は以下とします。
・外部のモデルファイルや画像、テクスチャは一切読み込まず、Babylon.js の基本形状を組み合わせて猫の全身をコードだけで生成してください。
・createScene関数の部分のみ提示ください。
~~~

#### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

耳の生成行を同じモデルの追加回答で差し替え、Babylon.js 9.40.0 で実行する HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ視点を斜め前に移し、全身が収まるように拡大しました。

#### 初回の実行結果と追加プロンプト

初回は耳を作る行で `BABYLON.MeshBuilder.CreateCone is not a function` というエラーが発生し、描画が止まりました。同じチャットで次のように依頼しました。

~~~text
Babylon.js 9.40.0 で「BABYLON.MeshBuilder.CreateCone is not a function」というエラーになりました。ほかの部分はそのままで動くように、leftEar を作成する行だけを修正し、差し替え用の1行だけをコードブロックで提示してください。
~~~

初回のコードと追加回答の差分です。

~~~diff
- const leftEar = BABYLON.MeshBuilder.CreateCone("leftEar", {height: earSize, diameter: earSize * 0.7}, scene);
+ const leftEar = BABYLON.CylinderBuilder.CreateCylinder("leftEar", {height: earSize, diameterTop: 0, diameterBottom: earSize * 0.7, tessellation: 16}, scene);
~~~

### Cat No.02〜05

No.02〜05 は claude.ai の「Opus 3」で、同じチャットに1場面ずつ依頼しました。サムネイルは撮影時だけ猫の正面側に回り、距離を調整した Chrome の実行画面です。No.04 は猫が中央を通るフレームを撮影しました。

目や鼻が頭の中に隠れたり、指定した模様が表現されなかったりしています。これらの形状や配色は生成結果のままです。

No.03〜05 には外部画像を読み込む行があったため、同じモデルに次の追加依頼をしました。各素材の `diffuseTexture` 関連行を回答の `diffuseColor` 指定に置き換えました。

~~~text
外部画像を使わないように、三毛猫の basket、黒猫の wall と roof、ハチワレの box について、diffuseTexture 関連行をすべて削除し、代わりに入れる diffuseColor 指定を各1行ずつ、計4行だけ1つのコードブロックで提示してください。
~~~

#### プロンプト

Claude Opus 5.6 と 4.8 の Babylon.js 版に合わせて、次の4場面を指定しました。表の見出しは依頼した場面を示しています。

- No.02　日なたの縁側で青い座布団に香箱座りをする茶トラ。隣に湯のみと、奥に緑の庭。
- No.03　編みかごで丸くなって眠る三毛猫。閉じた目、体に沿うしっぽ、静かな寝息。
- No.04　満月の夜、屋根の見える塀の上を横向きに歩く黒猫。金色の目、光の当たる輪郭、上向きのしっぽ。
- No.05　段ボール箱から顔と白い前足を出した白黒のハチワレ猫。そばに赤い毛糸玉。

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
場面は「{場面}」
外部モデル、画像、テクスチャを使わず、猫も周囲もすべてコードで立体的に作ってください。猫らしい自然な体形、耳・目・鼻・ひげ・毛並み、照明と接地影にこだわり、正方形の初期画面で猫が大きく見える構図にしてください。ポーズに合う自然なアニメーションを付けてください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。
省略のない独立した短い完成コードのみお願いします。
~~~
