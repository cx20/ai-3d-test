## GPT-6.3 Astra + PlayCanvas

### Car No.01 · メタリックブルーのクーペ

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/playcanvas/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="メタリックブルーのクーペ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/playcanvas/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Rhodonite 版](../../rhodonite/car/README.md) · [Babylon.js 版](../../babylonjs/car/README.md) · [three.js 版](../../threejs/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

長いボンネットと黒いホイールが特徴の2ドアクーペです。ドラッグして視点を移すと、ボンネットからフェンダーにかけて光の映り込みが変わります。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。ダブルクリックで初期視点に戻せます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で GPT-6.3 Astra（`gpt-6.3-astra`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 66.24292 AI クレジットです。

PlayCanvas Engine 2.25.0 を jsDelivr から読み込み、車体やホイールなどの形状と質感をコードで作成しました。生成された `index.js` は行末の空白を除いてそのまま使いました。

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
