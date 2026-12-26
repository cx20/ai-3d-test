## Claude 3 Opus + three.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 カプセルの猫 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![カプセルの猫](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Cat No.01

胴体はカプセル、頭は球、耳は円錐、脚としっぽは円柱で組み立てています。外部のモデルや画像は使っていません。目、鼻、口は生成されませんでした。

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

#### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
外部のモデルファイルや画像、テクスチャは一切読み込まず、three.js の基本形状を組み合わせて猫の全身をコードだけで生成してください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

#### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ斜め横から全身を拡大し、しっぽが見えるようにしました。

生成コードがキャンバスを作ってページに追加するため、HTML 側には空のキャンバスを置いていません。

### Cat No.02〜05

No.02〜05 は claude.ai の「Opus 3」で、同じチャットに1場面ずつ依頼しました。出力された JavaScript は行末の空白を除いてそのままです。初期サイズが 512 × 512 px に固定されていたため、HTML から読み込み時に resize イベントを送り、生成コードの処理で画面に合わせています。

サムネイルは撮影時だけ視点を調整した Chrome の実行画面です。No.02 は初期視点で頭の上部が切れ、No.05 は箱の縁が顔と重なります。

#### プロンプト

Claude Opus 5.6 と 4.8 の Babylon.js 版に合わせて、次の4場面を指定しました。表の見出しは依頼した場面を示しています。

- No.02　日なたの縁側で青い座布団に香箱座りをする茶トラ。隣に湯のみと、奥に緑の庭。
- No.03　編みかごで丸くなって眠る三毛猫。閉じた目、体に沿うしっぽ、静かな寝息。
- No.04　満月の夜、屋根の見える塀の上を横向きに歩く黒猫。金色の目、光の当たる輪郭、上向きのしっぽ。
- No.05　段ボール箱から顔と白い前足を出した白黒のハチワレ猫。そばに赤い毛糸玉。

~~~text
three.jsで猫を作るサンプルを教えてください。
場面は「{場面}」
外部モデル、画像、テクスチャを使わず、猫も周囲もすべてコードで立体的に作ってください。猫らしい自然な体形、耳・目・鼻・ひげ・毛並み、照明と接地影にこだわり、正方形の初期画面で猫が大きく見える構図にしてください。ポーズに合う自然なアニメーションを付けてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
省略のない独立した短い完成コードのみお願いします。
~~~
