## Grok 4.7 + WebGL 2

### Snowman No.01 · 雪だるまとモミの木

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="雪だるまとモミの木" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/snowman/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/snowman/README.md) · [three.js 版](../../threejs/snowman/README.md) · [ほかの作品](../../../../tag/model/snowman/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

モミの木の隣に、黒いシルクハットと赤いマフラーを付けた雪だるまが立っています。手前のランタンの光が雪だるまの右側を照らします。雪玉と木の足元には輪のような影が出ます。

#### 初回の実行結果と修正

[初回のコード](history/01/original/index.js) では、下段の雪玉の変換行列に `null` が渡り、法線行列の計算でエラーになりました。Grok 4.7 にその1行の修正を依頼しました。実行版では不要な条件分岐を取り除き、元の `trs` 関数で変換行列を作っています。サムネイルは修正後の実行画面です。

### 生成と撮影

GitHub Copilot CLI で Grok 4.7（`grok-4.7`）を指定しました。推論量は `low` です。テーマごとに両モデルへ同じプロンプトを渡し、各作品を別のセッションで生成しました。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。修正後の `index.js` を共通の HTML に組み込みました。サムネイルは Chrome で初期表示を 640 × 640 px で撮影したものです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
雪原に立つ3段の雪だるま。黒いシルクハット、赤いマフラー、石の目と笑った口、にんじんの鼻、枝の両腕、ボタン。近くに雪の積もったモミの木と小さなランタン。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
~~~
