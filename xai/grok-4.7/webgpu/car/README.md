## Grok 4.7 + WebGPU（medium）

### Car No.01 · 青い車体と光を反射する窓

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="青い車体と光を反射する窓" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/webgpu/car/history/01/html/index.html) · [JavaScript と WGSL](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [PlayCanvas 版](../../playcanvas/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

角を丸めた青い車体に、濃い色の窓と銀色のホイールを合わせた車です。WGSL のレイマーチングで描き、見る角度によって窓の反射が変わります。

WebGPU 対応のブラウザで HTTPS または localhost から開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の依頼は通信が途中で切れ、CLI の自動再試行でも完了しなかったため、同じモデルと推論量で依頼文を短くして再実行しました。CLI が報告した掲載版の使用量は 15.1998 AI クレジットです。中断したセッションの使用量は未確定のため含めていません。

外部ライブラリを使わず、JavaScript と WGSL で描画します。[生成時の JavaScript](history/01/original/index.js) を保存しました。

**実行版での修正（Codex）**

WGSL の予約語 `target` を変数名に使っていたため、`lookAt` に変更しました。窓の材質が車体にも適用されていた判定を修正し、車輪と車体の隙間を詰めました。接地影の `smoothstep` の境界値を昇順にし、視点が地面の下に入らないように回転範囲を制限しました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
短いプログラムの課題です。小さな乗用車1台の3Dデモの index.js を書いてください。WebGPU（canvas id=gpu、通常の script）。ライブラリなし、WGSL で実際に描画。非対応なら説明を表示。たとえばフルスクリーン三角形と短いレイマーチングのフラグメントシェーダーで丸めた箱と円柱を並べる程度。簡潔に。
ボディ、窓、タイヤ4本とホイール、前後ライト、接地影をコードで作る。外部素材・文字なし。最初は斜め前から、正方形・縦長でも全体が収まるように。ドラッグで回転、ホイールでズーム、リサイズ対応。
簡単な方法を一つだけ選び、すぐに書いてください。ツールやファイル調査や説明は不要。追加の計画は不要。計1500トークン程度を目安に。完成した index.js 全文を1つの javascript コードブロックで返してください。
~~~
