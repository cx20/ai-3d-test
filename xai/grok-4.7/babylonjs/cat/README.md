## Grok 4.7 + Babylon.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 ねこ工房 | No.02 縁側の茶トラ | No.03 かごで眠る三毛猫 | No.04 月夜の黒猫 | No.05 箱のハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![ねこ工房](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/01/html/index.html) | [![縁側の茶トラ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/02/html/index.html) | [![かごで眠る三毛猫](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/03/html/index.html) | [![月夜の黒猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/04/html/index.html) | [![箱のハチワレ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

No.01 の「ねこ工房」では茶トラ、グレー、三毛、黒の毛色を選べます。「お昼寝」と「くるくる」で猫の動きを切り替えられます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、Babylon.js 9.40.0 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 再依頼 | 9.91 | 描画確認済み |
| No.02 | 再依頼 | 12.37 | 描画確認済み |
| No.03 | 初回 | 10.36 | 描画確認済み |
| No.04 | 初回 | 24.61 | 描画確認済み |
| No.05 | 初回 | 13.66 | 描画確認済み |

#### No.01

操作パネルを隠し、茶トラが大きく写る視点で撮影しました。しっぽの先の球や背中の模様が体から離れている箇所は、生成時のままです。

#### No.02

青い座布団に座った茶トラと湯のみです。顔が見えるように撮影時だけカメラを下げました。

#### No.03

初期視点ではかごの縁が画面からはみ出すため、撮影時だけカメラを回して少し引きました。

#### No.04

初期表示では黒猫の頭が見切れるため、撮影時だけ視点を少し変えてカメラを引きました。

#### No.05

初期表示では箱の中の猫を後ろから見る構図です。撮影時だけカメラを正面に回して引きました。頭と胴体の間に隙間があるのは生成時のままです。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/cat)では、No.01 は grok.com の Build Beta で作成されました。No.02〜05 の推論量は `low` です。以前の No.01 の [描画処理](https://github.com/cx20/ai-3d-test/blob/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/cat/history/01/original/src/components/cat-scene.tsx) と [操作画面](https://github.com/cx20/ai-3d-test/blob/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/babylonjs/cat/history/01/original/src/routes/index.tsx) も参照できます。

### プロンプト

#### No.01

以前の No.01 は元の依頼文が残っていないため、作品の見た目と操作パネルの仕様をもとに依頼文を作成しました。

~~~text
Babylon.jsで猫を作るサンプルを教えてください。
「ねこ工房」。球と円柱を組み合わせ、耳・目・鼻・ひげのある茶トラの猫の全身を立体的に作ってください。暗い茶色の背景、床、自然な照明と接地影。初期視点は顔が分かる斜め前から、縦長画面でも全身が収まるようにしてください。外部のモデル・画像・テクスチャは使わないでください。
操作パネルは既存の HTML 側にあります。scene.metadata = { coat: "ginger", sleeping: false, spinning: false } を設定し、ボタンが書き換える各値に描画中も対応してください。coat は ginger（茶トラ）、gray（グレー）、calico（三毛）、black（黒）。自然に頭としっぽを動かし、spinning が true のときは猫をゆっくり回転させ、sleeping が true の間は回転を止めて姿勢を低くし、お昼寝させてください。
Babylon.js 9.40.0 で engine と canvas は定義済み。ArcRotateCamera で操作できる createScene 関数のみ、1つのコードブロックで提示してください。円錐は MeshBuilder.CreateCylinder の diameterTop: 0 で作ってください。ツールは使用しないでください。
~~~

#### No.01 の依頼文の変更

再依頼時は、上の依頼文の末尾に空行を1行入れて次の文を追加しました。

~~~text
通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{場面}` を同じ番号の文に置き換えました。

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

No.02 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~

No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
