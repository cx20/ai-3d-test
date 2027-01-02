## Grok 4.7 + WebGL 2（medium）

### Car No.01 · 角を丸めた青い乗用車

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="角を丸めた青い乗用車" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgl/car/history/01/html/index.html) · [JavaScript と GLSL ES 3.00](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

淡い色の窓と黄色に光るヘッドライトが特徴の青い車です。GLSL のレイマーチングで車体やタイヤを描いています。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の依頼は通信が途中で切れ、CLI の自動再試行でも完了しなかったため、同じモデルと推論量で依頼文を短くして再実行しました。CLI が報告した掲載版の使用量は 10.0784 AI クレジットです。中断したセッションの使用量は未確定のため含めていません。

外部ライブラリを使わず、JavaScript と GLSL ES 3.00 で描画します。生成された `index.js` は行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
短いプログラムの課題です。小さな乗用車1台の3Dデモの index.js を書いてください。WebGL 2（canvas id=gl、通常の script）。ライブラリなし。GLSL ES 3.00 で実際に描画。たとえばフルスクリーン三角形と短いレイマーチングのフラグメントシェーダーで、丸めた箱と円柱を並べる程度。簡潔に。
ボディ、窓、タイヤ4本とホイール、前後ライト、接地影をコードで作る。外部素材・文字なし。最初は斜め前から、正方形・縦長でも全体が収まるように。ドラッグで回転、ホイールでズーム、リサイズ対応。
簡単な方法を一つだけ選び、すぐに書いてください。ツールやファイル調査や説明は不要。追加の計画は不要。計1500トークン程度を目安に。完成した index.js 全文を1つの javascript コードブロックで返してください。
~~~
