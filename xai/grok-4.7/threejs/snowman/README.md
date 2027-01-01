## Grok 4.7 + three.js（medium）

画像をクリックするとデモが開きます。ドラッグで視点を回し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/xai/grok-4.7/threejs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。各作品を別のセッションで生成し、three.js r180 で表示します。

サムネイルは Playwright から Chrome を起動し、640 × 640 px で撮影しました。表の AI クレジットは、掲載したコードを生成したセッションについて CLI が報告した使用量です。通信が途切れて使用量を取得できなかった試行分は含みません。

| 作品 | 生成時の試行 | AI クレジット | Chrome での表示 |
| --- | --- | ---: | --- |
| No.01 | 初回 | 5.07 | 描画確認済み |
| No.02 | 初回 | 8.21 | 描画確認済み |
| No.03 | 初回 | 11.43 | 描画確認済み |
| No.04 | 初回 | 7.84 | 描画確認済み |
| No.05 | 初回 | 10.53 | 描画確認済み |

#### No.01

目と口を作る黒い球が頭の中に埋まっていて、正面からも顔の表情は見えません。比較用に生成時の位置を残しています。

#### No.02

正方形のキャンバスを HTML 側で画面中央に配置しました。撮影時だけカメラを引いて帽子の先まで収めました。腕の小枝が離れている箇所は生成時のままです。

#### No.03

ドームの中で雪が舞います。正方形の描画領域を画面中央に配置する実装です。撮影時だけ台座が収まるように少しズームアウトしました。

#### No.04

足元のランタンが雪だるまを照らしています。撮影時だけ少し上から見下ろし、帽子からランタンまで収めました。

#### No.05

朝日の下に親子の雪だるまと小さな雪うさぎがいます。腕の小枝が一部離れている箇所は生成時のままです。

### 以前の作品

[以前のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/threejs/snowman)では、No.01 は grok.com の Build Beta で作成されました。No.02〜05 の推論量は `low` です。

### プロンプト

#### No.01

以前の No.01 の依頼文に「ツールは使用しないでください。」を加えました。

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

#### No.02〜05

各作品の依頼文では、共通のプロンプトの `{場面}` を同じ番号の文に置き換えました。

- No.02　夕方の野原。赤いニット帽と緑のマフラーの3段の雪だるま、隣に雪をかぶったモミの木。
- No.03　スノードーム。木の台座と透明なガラス球の中に、赤いバケツをかぶった雪だるまと舞う雪。
- No.04　星空の夜。紺のシルクハットとオレンジのマフラーの雪だるま、足元に暖かく光るランタン。
- No.05　朝の雪原。背の高い親と小さな子の雪だるまが寄り添い、足元には赤い目の雪うさぎ。

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
場面は「{場面}」
黒い目、にんじんの鼻、枝の腕を付けてください。正方形の画面で顔がよく見え、全体が大きく収まる初期視点にしてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js の完成コードのみを1つのコードブロックで提示してください。HTML に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で回転・ズームでき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

No.02、No.03、No.04、No.05 には接続切れを避けるため、依頼文の末尾に次の段落を追加しました。

~~~text
通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
