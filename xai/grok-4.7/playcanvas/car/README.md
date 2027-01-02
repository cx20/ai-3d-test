## Grok 4.7 + PlayCanvas（medium）

### Car No.01 · 赤いルーフと半透明の窓

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/playcanvas/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="赤いルーフと半透明の窓" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/playcanvas/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [Babylon.js 版](../../babylonjs/car/README.md) · [Babylon Lite 版](../../babylon-lite/car/README.md) · [three.js 版](../../threejs/car/README.md) · [Rhodonite 版](../../rhodonite/car/README.md) · [WebGL 2 版](../../webgl/car/README.md) · [WebGPU 版](../../webgpu/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

深い赤の車体に、半透明の窓と薄いルーフを重ねた車です。斜めから差す光で、地面にタイヤや車体の影が落ちます。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。最初の依頼は通信が中断し、短くした依頼には作業予定だけが返りました。そこで既存ファイルの参照が不要なことを英語で明記し、改めて完成コードを依頼しました。CLI で確認できた使用量は、作業予定のみの回答が 8.3702、掲載版が 10.3128、合計 18.6830 AI クレジットです。中断したセッションの使用量は未確定のため含めていません。

PlayCanvas Engine 2.25.0 を jsDelivr から読み込み、WebGL 2 で描画します。生成された `index.js` は行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 掲載版のプロンプト

~~~text
Please answer this standalone programming question with exactly one javascript code block. There is NO repository and NO file to inspect or edit. Do not call tools. Do not give a plan.
How do I render a single 3D passenger car from code in PlayCanvas 2.25.0? The HTML already has <canvas id="app"></canvas> and the global pc library loaded. Show the complete inline classic script contents using pc.Application (WebGL 2). Use native primitives and pc.StandardMaterial to make a body, roof, windows, headlights, tail lamps and 4 wheels with rims in contact with the ground, and a contact shadow. No external assets or text. Start with an oblique front view, frame the entire car in square and portrait screens, orbit with pointer drag and zoom with wheel. Handle resizing.
Keep the solution simple and compact, around 70 lines. Output the complete JavaScript now, starting with a code fence.
~~~
