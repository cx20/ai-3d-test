## Grok 4.7 + three.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、three.js r180 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 初回 | 10.00 | 描画確認済み |
| No.02 | 再依頼 | 16.71 | 描画確認済み |
| No.03 | 初回 | 20.37 | 描画確認済み |
| No.04 | 初回 | 10.69 | 描画確認済み |
| No.05 | 初回 | 16.86 | 描画確認済み |

#### No.01

細いひげと三角の鼻がある黄色い顔です。最初の視点で左右のひげまで画面に収まります。

#### No.02

細い毛を立体的に並べた顔です。撮影時だけカメラを引き、ひげの先まで収めました。

#### No.03

黄色いブロックを積み上げた猫です。横から見ると、目や口、ひげが顔の表面から少し離れています。

#### No.04

三角形の面を組み合わせた黄色い顔です。額には3本のオレンジ色の縞があります。

#### No.05

輪を並べて顔と耳の編み目を表現しています。横から見ると目や口、ひげが顔から離れて見えます。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/threejs/emoji_cat)では、No.01 は GitHub Copilot CLI で生成され、推論量の記録はありません。No.02〜05 の推論量は `low` です。

### プロンプト

#### No.01

以前の No.01 の依頼文に「ツールは使用しないでください。」を加えました。

~~~text
three.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。

3D表現してほしい{絵文字}は🐱です。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{表現方法}` を同じ番号の文に置き換えました。

- No.02　毛並み。短いふわふわした毛を顔や耳に生やし、毛の流れを細かいメッシュで表現。
- No.03　ブロック。小さな立方体を積んだ立体的なボクセルアート。顔のパーツも角ばった形。
- No.04　多面体。大きな三角形の面と陰影が見えるローポリの立体。
- No.05　あみぐるみ。太い毛糸で編んだぬいぐるみのように、立体的な編み目を顔一面に並べる。

~~~text
three.js の基本メッシュで絵文字 🐱 の顔だけを3Dで表現してください。
表現方法は「{表現方法}」
黄色い丸顔、三角の耳、額の縞、黒い目、小さな鼻、ω形の口と左右のひげを、元の絵文字の配色で作ってください。顔の部品は表面に沿って埋まらないように置き、正面から耳とひげの先まで大きく収めてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js の完成コードのみを1つのコードブロックで提示してください。HTML に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で回転・ズームでき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

No.02 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~

No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
