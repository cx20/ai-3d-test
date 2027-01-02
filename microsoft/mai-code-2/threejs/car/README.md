## MAI Code 2 + three.js

### Car No.01 · 銀色のスポークが光る赤い車

<a href="https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/threejs/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="銀色のスポークが光る赤い車" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/threejs/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

横長のヘッドライトと銀色のスポークが目を引く赤い車です。横に回すと平らなルーフとボンネットが見えます。生成時の形状を残しているため、ボンネットと車体の間には隙間があります。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で MAI Code 2（`mai-code-2`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 2.5955 AI クレジットです。

three.js r180 を jsDelivr から読み込み、車体やホイールなどの形状と質感をコードで作成しました。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

位置を省略したチューブの生成時に処理が止まる問題を修正しました。`mesh` 関数の `position` の既定値を `[0, 0, 0]` に設定しています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
three.jsで自動車を作るサンプルを教えてください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つの javascript コードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。その canvas を使用し、OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。外部通信やツールの使用は不要です。
~~~
