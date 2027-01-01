## Grok 4.7 + WebGPU（medium）

### Snowman No.01 · 雪だるまとモミの木

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="雪だるまとモミの木" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/snowman/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/snowman/README.md) · [three.js 版](../../threejs/snowman/README.md) · [WebGL 2 版](../../webgl/snowman/README.md) · [ほかの作品](../../../../tag/model/snowman/README.md)

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

3段の雪だるまの足元に、光るランタンとモミの木があります。初期表示では帽子とランタンが見切れるため、撮影時だけ少しズームアウトしました。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。WebGPU と WGSL で描画します。接続が切れたため、新しいセッションで短い実装を依頼しました。掲載したコードを生成したセッションについて、CLI が報告した使用量は 27.51 AI クレジットです。中断したセッションの消費量は含みません。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。生成された JavaScript は行末の空白を除いてそのまま使用しています。

[以前の low 版のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/webgpu/snowman/) · [low 版の修正前のコード](history/01/original/index.js)

### プロンプト

以下は再依頼時のプロンプトです。

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
雪原に立つ3段の雪だるま。黒いシルクハット、赤いマフラー、石の目と笑った口、にんじんの鼻、枝の両腕、ボタン。近くに雪の積もったモミの木と小さなランタン。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

通信の都合上、考察を短くしてすぐ出力し、簡単な基本形状と照明を使った120行程度のコンパクトな実装にしてください。設計の検討は最小限にしてください。
~~~
