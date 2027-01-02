## Gemini 4 Neon + WebGPU

### Car No.01 · 水色のクーペと横長のテールランプ

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgpu/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="水色のクーペと横長のテールランプ" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/webgpu/car/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

明るい水色のボディに、濃い色の窓と白いホイールを組み合わせたクーペです。横に回すと赤いブレーキキャリパーが見え、後ろには細い赤いテールランプが一本通っています。黒いヘッドライトの枠が車体から張り出す形状は生成時のままです。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。タッチ操作ではピンチでも拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Gemini 4 Neon（`gemini-4-neon`）を指定し、推論量を `medium` に設定しました。通信が一度中断し、CLI が同じモデルで自動再試行しました。CLI が報告したこのセッションの使用量は 38.166675 AI クレジットです。中断したリクエスト単独の使用量は確認できませんでした。

外部ライブラリを使わず、JavaScript と WGSL で描画します。生成された `index.js` は行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
外部ライブラリを一切使わず、生の WebGPU API と WGSL で次の3Dシーンを作ってください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
ウィンドウのリサイズとポインター操作に対応してください。外部通信、Canvas 2D、外部フォントは使わないでください。操作時の描画負荷にも配慮してください。
HTML には画面いっぱいの <canvas id="gpu"></canvas> があり、直後に通常の <script src="index.js"></script> があります。WebGL へのフォールバックは使わず、WebGPU 非対応時には説明を表示してください。WGSL の予約語や型、GPU バッファのアライメントに注意し、シェーダーを含め、単独で動く読みやすい index.js の完成コードのみを1つの javascript コードブロックで出力してください。ツールは使わないでください。
出力が途中で切れないよう、共通処理は関数化し、1回の回答に収まる簡潔な実装にしてください。
~~~
