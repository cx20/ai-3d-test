## GPT-6.3 Astra + Babylon.js

### Car No.01 · 青い4ドアセダン

<a href="https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/babylonjs/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="青い4ドアセダン" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/babylonjs/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

ボンネットからルーフにかけて光が映り込む、鮮やかな青いセダンです。ホイールに近づくと、二股に分かれたスポークの奥に赤いブレーキキャリパーが見えます。ボディの反射とタイヤの接地影をシェーダーで描いています。

ドラッグで車の周囲を見回し、ホイールやピンチ操作で拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で GPT-6.3 Astra（`gpt-6.3-astra`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 70.8824 AI クレジットです。

[生成時の JavaScript](history/01/original/index.js) は、床と接地影を描くフラグメントシェーダーで GLSL の予約語 `cast` を変数名に使っていたため、シェーダーのコンパイルに失敗しました。実行版では Codex が変数の宣言と参照の2か所だけを `castShadow` に変更しました。Babylon.js 9.40.0 で実行できます。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。画像はデモの初期視点です。

### プロンプト

~~~text
Babylon.jsで自動車を作るサンプルを教えてください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
Babylon.js 9.40.0 の通常の script で engine と canvas は定義済みです。ArcRotateCamera を canvas に接続し、function createScene() { ... return scene; } のみを1つの javascript コードブロックで提示してください。HTML 側でレンダーループとリサイズを扱います。外部通信やツールの使用は不要です。
~~~
