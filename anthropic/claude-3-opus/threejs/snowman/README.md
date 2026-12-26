## Claude 3 Opus + three.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 3つの雪玉 | No.02 夕方のモミの木 | No.03 スノードーム | No.04 星夜のランタン | No.05 親子と雪うさぎ |
| :---: | :---: | :---: | :---: | :---: |
| [![3つの雪玉](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/01/html/index.html) | [![夕方のモミの木](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/02/html/index.html) | [![スノードーム](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/03/html/index.html) | [![星夜のランタン](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/04/html/index.html) | [![親子と雪うさぎ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/snowman/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Snowman No.01

灰色の背景に、大小3つの白い球を積み重ねた雪だるまです。顔や腕などのパーツはありません。

#### プロンプト

~~~text
three.jsで雪だるまを作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

#### 生成と撮影

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

生成コードが `#myCanvas` を参照するため、HTML のキャンバスに `id="myCanvas"` を指定しています。

### Snowman No.02〜05

No.02〜05 は claude.ai で「Opus 3」を選び、場面ごとに新規チャットで生成しました。

サムネイルは Chrome の実行画面です。No.02 と No.04 は初期表示では頭が画面外にあるため、撮影時だけ視点を上げてズームアウトしました。No.04 の目やマフラーが雪玉に隠れる様子も生成結果のままです。

No.03 と No.04 は初期サイズが 500 × 500 px に固定されていたため、HTML からロード時に `resize` イベントを送り、生成コードの処理で画面に合わせています。

#### No.02 の追加依頼

雪だるまとモミの木の雪に同じ変数名が使われ、起動できませんでした。同じモデルに次のように依頼し、回答の2行を使いました。続く2行の参照も `treeSnowMesh` に揃えました。

~~~text
snowMaterial が重複宣言されて SyntaxError になります。モミの木の雪に使う2回目の const snowMaterial とその次の const snowMesh の2行だけを、変数名の重複がないようにして1つのコードブロックで再提示してください。
~~~

#### プロンプト

既存の Babylon.js 版を参考に、次の4場面を指定しました。各回のプロンプトでは、下の `{場面}` に対応する文を入れています。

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
