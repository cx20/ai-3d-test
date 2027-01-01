## Grok 4.7 + PlayCanvas（medium）

### Cat No.01 · 茶トラの子猫と毛糸玉

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/playcanvas/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="茶トラの子猫と毛糸玉" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/playcanvas/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [three.js 版](../../threejs/cat/README.md) · [WebGL 2 版](../../webgl/cat/README.md) · [WebGPU 版](../../webgpu/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

WebGL 2 対応のブラウザで開いてください。ドラッグすると視点が回転し、ホイールで拡大・縮小できます。

緑の目と金色の鈴のある茶トラと、水玉模様の毛糸玉です。足先としっぽの一部は離れて見えます。毛糸玉が収まるように撮影時だけ少しズームアウトしました。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。PlayCanvas Engine 2.25.0 の WebGL 2 バックエンドで描画します。このセッションでは CLI が自動で再試行しました。掲載したコードを生成したセッションについて、CLI が報告した使用量は 22.67 AI クレジットです。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。生成された JavaScript は行末の空白を除いてそのまま使用しています。

[以前の low 版のコード・画像と生成記録](https://github.com/cx20/ai-3d-test/tree/3d84f6abf42ea151e52013196bf9714603ab48b4/xai/grok-4.7/playcanvas/cat/)

### プロンプト

~~~text
PlayCanvas Engine 2.25.0 のスタンドアロン版で次の3Dシーンを作ってください。
お座りする茶トラの子猫の全身。白い胸と足先、緑の目、立体的な耳、ひげ、縞模様、体の横に曲がるしっぽ、赤い首輪の金の鈴。足元に毛糸玉。
形状・質感・照明・陰影・構図を工夫し、見栄えのよい完成作品にしてください。すべてコードで作り、外部のモデル・画像・フォントや Canvas 2D、文字描画、通信は使わないでください。どの方向からも立体として見えるようにしてください。
初期視点は顔がよく見え、正方形の画面に全体が大きく収まるように。ポインターのドラッグで視点を回転、ホイールでズームでき、ウィンドウのリサイズと縦長の画面にも対応してください。
HTML には画面いっぱいの <canvas id="app"></canvas> と、PlayCanvas Engine 2.25.0 の通常版スクリプト（グローバル変数 pc）があり、続けて <script src="index.js"></script> を読み込みます。pc.Application を使い、WebGL 2 で動くようにしてください。PlayCanvas 以外のライブラリやエディタには依存しないでください。単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。

接続が途中で切れるため、検討は短くし、すぐにコード出力を開始してください。短時間で出力を完了できるコンパクトな実装にしてください。
~~~
