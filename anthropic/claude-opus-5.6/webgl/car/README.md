## Claude Opus 5.6 + WebGL 2

### Car No.01 · 赤いセダンと鏡面の床

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/webgl/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="赤いセダンと鏡面の床" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/webgl/car/history/01/html/index.html) · [JavaScript と GLSL ES 3.00](history/01/html/index.js) · [HTML](history/01/html/index.html) · [WebGPU 版](../../webgpu/car/README.md) · [Babylon.js 版](../../babylonjs/car/README.md) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

赤いボディに細いヘッドライトと銀色のホイールを組み合わせたセダンです。視点を低くすると、車体とホイールが床に映り込む様子がよく見えます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Claude Opus 5.6（`claude-opus-5.6`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 66.96476 AI クレジットです。

外部ライブラリや画像、3D モデルを使わず、JavaScript と GLSL ES 3.00 で描画します。生成された `index.js` は行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。サムネイルは初期視点のままです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGL 2 と GLSL ES 3.00 で次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
HTML には画面いっぱいの <canvas id="gl"></canvas> があり、直後に通常の <script src="index.js"></script> があります。シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
