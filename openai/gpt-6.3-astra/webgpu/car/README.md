## GPT-6.3 Astra + WebGPU

### Car No.01 · 赤い2ドアクーペ

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/webgpu/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="赤い2ドアクーペ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/webgpu/car/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [WebGL 2 版](../../webgl/car/README.md) · [Babylon.js 版](../../babylonjs/car/README.md) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

長いボンネットと低いルーフが特徴の赤いクーペです。車を後ろから見ると、横長のテールランプと左右のマフラーが見えます。初期倍率では回転中に車体の端が画面から少しはみ出す角度があるため、全体を見たいときはホイールで少し縮小してください。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で GPT-6.3 Astra（`gpt-6.3-astra`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 68.5554 AI クレジットです。

外部ライブラリや画像、3D モデルを使わず、JavaScript と WGSL で描画します。生成された `index.js` は行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。サムネイルは初期視点のままです。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
