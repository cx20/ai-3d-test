## Grok 4.7 + Babylon.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 ねこ工房 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![ねこ工房](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### ねこ工房 · Cat No.01

ドラッグで視点を回し、ホイールやピンチで拡大・縮小できます。毛色は「茶トラ」「グレー」「三毛」「黒」の4種類です。「くるくる」で猫が回転し、「お昼寝」を選ぶと回転を止めて姿勢を低くします。

#### 生成と掲載について

Grok の Build Beta で生成した1作品です。モデル名はモード選択画面の「Grok 4.7」表示に基づきます。出力されたワークスペースには実行時のモデル ID が見当たりませんでした。

元の [猫の描画処理](history/01/original/src/components/cat-scene.tsx) と [操作画面](history/01/original/src/routes/index.tsx) を、GitHub Pages で動く HTML と JavaScript に移植しました。Babylon.js は元のプロジェクトと同じ 9.40.0 を使用しています。猫の形状、配色、動きは元のままです。縦長画面では全身が収まるように画角を調整しています。

サムネイルは操作パネルを隠し、茶トラを斜め前から撮影したものです。

### Cat No.02〜05

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定し、推論量を `low` に設定しました。場面ごとに新しいセッションで生成しました。

生成した JavaScript は行末の空白を除いてそのまま使いました。外部のモデルや画像は読み込みません。

サムネイルは GPU を使って Chrome で実行した画面です。4件とも撮影時だけ視点を調整しました。No.02 は猫の顔と庭、No.03 はかごの中、No.04 は月と塀の上を歩く黒猫、No.05 は箱と毛糸玉が見える構図です。

No.04 は生成コードでキャンバスが 760 × 760 ピクセルに固定されています。HTML 側で小さい画面でも正方形のまま収まるようにしました。

#### プロンプト

Claude 版や Gemini 版の猫と比較できるように、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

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
