## MAI Code 2 + three.js

### Cat No.01 · 縞模様の子猫

<a href="https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/threejs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="縞模様の子猫" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/microsoft/mai-code-2/threejs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/cat/README.md) · [ほかの作品](../../../../tag/model/cat/README.md)

ドラッグで視点を回転し、ホイールやピンチ操作で拡大・縮小できます。

緑の目とクリーム色のお腹を持つ猫です。額と頬に縞があり、曲がったしっぽの先は黒くなっています。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で MAI Code 2（`mai-code-2`）を指定し、推論量を `medium` に設定しました。CLI が報告した使用量は 1.36 AI クレジットです。

生成した JavaScript をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。Chrome で描画と操作を確認し、640 × 640 px で撮影しました。サムネイルは初期視点のまま撮影しました。

### プロンプト

~~~text
three.jsで猫を作るサンプルを教えてください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。

HTML 側にある canvas を document.querySelector("canvas") で取得して使用してください。
主役の全身が画面に収まるようにしてください。正方形の初期画面で正面から表情がよく見え、主役が大きく映る構図にしてください。形状のバランスと質感、柔らかい光と陰影を工夫してください。ドラッグで回転、ホイールでズームできるようにしてください。外部のモデル、画像、テクスチャ、文字描画、通信は使わず、形状と色をコードで作ってください。ツールは使用せず、実行できる JavaScript を1つの javascript コードブロックで提示してください。
~~~
