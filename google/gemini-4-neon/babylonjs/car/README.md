## Gemini 4 Neon + Babylon.js

### Car No.01 · 青いスポーツセダン

<a href="https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="青いスポーツセダン" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/google/gemini-4-neon/babylonjs/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

青いボディに明るいシルバーのホイールを組み合わせたセダンです。フロントガラス越しにシートが見え、後ろに回ると横長のテールランプとスポイラーが見えます。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Gemini 4 Neon（`gemini-4-neon`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 44.8074 AI クレジットです。

Babylon.js 9.40.0 を jsDelivr から読み込み、車体やホイールなどの形状と質感をコードで作成しました。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

車体、窓、ルーフの外側が透ける問題を修正しました。断面をつなぐ三角形の頂点順を反転しています。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### プロンプト

~~~text
Babylon.jsで自動車を作るサンプルを教えてください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
Babylon.js 9.40.0 の通常の script で engine と canvas は定義済みです。ArcRotateCamera を canvas に接続し、function createScene() { ... return scene; } のみを1つの javascript コードブロックで提示してください。HTML 側でレンダーループとリサイズを扱います。外部通信やツールの使用は不要です。
~~~
