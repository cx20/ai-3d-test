## Grok 4.7 + WebGL 2（medium）

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/cat/history/01/html/index.html) · [JavaScript と GLSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで、ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

緑の目と鈴のついた首輪がある茶トラの子猫です。足元には白とピンクの縞模様の毛糸玉があります。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。WebGL 2 と GLSL ES 3.00 で描画します。このセッションでは CLI が自動で再試行しました。掲載したコードを生成したセッションについて、CLI が報告した使用量は 24.73 AI クレジットです。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。生成された JavaScript は行末の空白を除いてそのまま使用しています。

[以前の low 版のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/webgl/cat/)

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

通信に時間制限があります。簡潔な作例として、検討は短く、すぐにコード出力を始めてください。読みやすい約150行を目安に、指定した場面と操作を優先してください。
~~~
