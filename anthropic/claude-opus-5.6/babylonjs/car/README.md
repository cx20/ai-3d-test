## Claude Opus 5.6 + Babylon.js

### Car No.01 · 紺色のスポーツセダン

<a href="https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="紺色のスポーツセダン" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

細いヘッドライトと横長のグリルを備えた紺色の4ドア車です。車体の断面を補間して曲面を作り、ホイールのスポークやナット、フロントガラス越しに見えるハンドルも立体で表現しています。

ドラッグで車の周囲を見回し、ホイールやピンチ操作で拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Claude Opus 5.6（`claude-opus-5.6`）を指定し、推論量を `medium` に設定しました。CLI が報告したこのセッションの使用量は 96.15376 AI クレジットです。

[生成時の JavaScript](history/01/original/index.js) は、車全体をまとめる `TransformNode` を影の描画対象に指定し、Babylon.js 9.40.0 で `getBoundingInfo is not a function` というエラーが出ました。実行版では Codex が `car.getChildMeshes()` で取得した個々のメッシュを `addShadowCaster` に登録するよう修正しました。造形やカメラ設定は生成時のままです。

Chrome で描画と操作を確認し、640 × 640 px で撮影しました。画像はデモの初期視点です。

### プロンプト

~~~text
Babylon.jsで自動車を作るサンプルを教えてください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
Babylon.js 9.40.0 の通常の script で engine と canvas は定義済みです。ArcRotateCamera を canvas に接続し、function createScene() { ... return scene; } のみを1つの javascript コードブロックで提示してください。HTML 側でレンダーループとリサイズを扱います。外部通信やツールの使用は不要です。
~~~
