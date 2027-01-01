## Grok 4.7 + three.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 茶色の猫 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![茶色の猫](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、three.js r180 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 初回 | 3.40 | 描画確認済み |
| No.02 | 再依頼 | 5.23 | 描画確認済み |
| No.03 | 初回 | 13.21 | 描画確認済み |
| No.04 | 初回 | 15.87 | 描画確認済み |
| No.05 | 初回 | 14.67 | 描画確認済み |

#### No.01

丸い体と白い胸のある猫です。横に回すと、しっぽが球を連ねた形になっているのが見えます。

#### No.02

正方形のキャンバスを HTML 側で画面中央に配置しました。撮影時だけカメラを引き、青い座布団と湯のみが見える構図にしました。

#### No.03

撮影時だけ少し上から見下ろし、かごの縁と眠る三毛猫が見えるようにカメラを引きました。

#### No.04

[生成したコード](history/04/medium-original/index.js) は影用のカメラに存在しない `set` を呼び出して停止しました。実行版では Codex が元の引数を順に `left`、`right`、`top`、`bottom` に割り当て、`updateProjectionMatrix()` を呼ぶように修正しました。撮影時だけ黒猫と月が見える視点に調整しました。

#### No.05

箱から白い前足を出した猫です。初期視点では箱と毛糸玉が見切れるため、撮影時だけ視点を変えてカメラを引きました。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/threejs/cat)では、No.01 は grok.com の Build Beta で作成されました。No.02〜05 の推論量は `low` です。

### プロンプト

#### No.01

以前の No.01 の依頼文に「ツールは使用しないでください。」を加えました。

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{場面}` を同じ番号の文に置き換えました。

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

No.02 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~

No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
