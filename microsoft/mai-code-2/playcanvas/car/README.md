## MAI Code 2 + PlayCanvas

### Car No.01 · 四角いヘッドライトの赤い車

<a href="https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/playcanvas/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="四角いヘッドライトの赤い車" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/playcanvas/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

濃い赤のボディと青みがかった窓に、白いヘッドライトと小さなオレンジ色のランプを組み合わせた車です。車体を回すと、床に落ちる影や窓の反射が見えます。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で MAI Code 2（`mai-code-2`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 2.98285 AI クレジットです。

PlayCanvas Engine 2.25.0 を jsDelivr から読み込み、WebGL 2 で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

縦長画面で車体が見切れ、下に白い余白が残る問題を修正しました。車体の断面と窓のつなぎ目、ライトやバンパーの位置、ホイールの寸法を調整しました。タイヤと窓などの面の向きを直し、車輪の下に小さな影を加えて環境光を調整しました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
PlayCanvas Engine 2.25.0 のスタンドアロン版で次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
HTML には画面いっぱいの <canvas id="app"></canvas> と、PlayCanvas Engine 2.25.0 の通常版スクリプト（グローバル変数 pc）があり、続けて <script src="index.js"></script> を読み込みます。pc.Application を使い、WebGL 2 で動くようにしてください。PlayCanvas 以外のライブラリやエディタには依存しないでください。単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
