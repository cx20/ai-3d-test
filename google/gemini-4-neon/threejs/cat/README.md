## Gemini 4 Neon + three.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 鈴付きの茶トラ | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![鈴付きの茶トラ](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/threejs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Cat No.01

鈴の付いた赤い首輪をした茶トラの猫です。座ったまましっぽを揺らし、ゆっくりと首をかしげます。

#### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

#### 生成と撮影

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定して生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

### Cat No.02〜05

GitHub Copilot CLI で Gemini 4 Neon（`gemini-4-neon`）を指定し、場面ごとに新しいセッションで生成しました。

外部のモデルや画像は読み込まず、毛並みや小物の模様もコードで描いています。サムネイルは Chrome の実行画面です。デモの初期視点は生成結果のままです。

No.02 は湯のみ、No.05 は耳と毛糸玉まで収まるように少し離れ、No.03 はかごの中が見えるように回して撮影しました。No.04 は初期視点で撮影しました。

#### プロンプト

Claude 版の猫と比較できるように、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

- No.02　日なたの縁側で青い座布団に香箱座りをする茶トラ。隣に湯のみと、奥に緑の庭。
- No.03　編みかごで丸くなって眠る三毛猫。閉じた目、体に沿うしっぽ、静かな寝息。
- No.04　満月の夜、屋根の見える塀の上を横向きに歩く黒猫。金色の目、光の当たる輪郭、上向きのしっぽ。
- No.05　段ボール箱から顔と白い前足を出した白黒のハチワレ猫。そばに赤い毛糸玉。

~~~text
three.jsで猫を作るサンプルを教えてください。
場面は「{場面}」
外部モデル、画像、テクスチャを使わず、猫も周囲もすべてコードで立体的に作ってください。猫らしい自然な体形、耳・目・鼻・ひげ・毛並み、照明と接地影にこだわり、正方形の初期画面で猫が大きく見える構図にしてください。ポーズに合う自然なアニメーションを付けてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~
