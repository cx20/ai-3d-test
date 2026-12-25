## Claude Opus 5.6 + Babylon.js

### 🐈 同じプロンプトから、場面を変えた5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 お座りするキジトラ | No.02 縁側の茶トラ | No.03 まるくなって眠る三毛 | No.04 月夜の塀を歩く黒猫 | No.05 箱に入ったハチワレ |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。プロンプトの自由度が高いため、柄・姿勢・場面を毎回変えています。描画結果を見ながら、顔つきや毛の太さ、部品の位置を数回調整しました。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。体の形と毛並みは起動時に計算するため、表示まで数秒かかることがあります。

### Claude Prompt

```
ja : Babylon.jsで猫を作るサンプルを教えてください。

en : Please give me a sample to make a cat with Babylon.js.
```

### 各サンプルの内容

モデルデータや画像は使わず、すべてコードで形と色を作っています。

| No. | 場面 | 見どころ |
| --- | --- | --- |
| 01 | お座りするキジトラ | 額の M、目尻の線、足としっぽの輪など、部位ごとに縞の向きを変えた柄。隣に猫草の鉢 |
| 02 | 縁側の茶トラ | 前足を胸の下にしまった香箱座り。座布団と湯のみ、奥に庭の植え込み |
| 03 | まるくなって眠る三毛 | 背骨を輪に曲げた寝姿で、寝息に合わせて体が上下する。かごは1目ずつ編んだ形 |
| 04 | 月夜の塀を歩く黒猫 | 骨格と逆運動学（IK）による四足歩行。足が着いている間は、塀とずれないように足先を運ぶ |
| 05 | 箱に入ったハチワレ | 首をかしげて前足を箱に掛ける。段ボールの波形の芯や、毛糸玉も形状で作成 |

### 猫の作り方

1. 骨格に沿って、太さの変わる管と楕円体を距離関数（SDF）で並べ、なめらかに溶け合わせる。
2. 距離が 0 になる面を Surface Nets で取り出し、継ぎ目のない1つの体にする。
3. 体の表面に、部位ごとの毛の流れ・長さ・柄の色で毛を植える。No.01・02・03・05 は約10万本を thin instance で描き、No.04 は約4万本を1つの mesh にまとめて骨に追従させる。
4. 目・鼻・口・耳・ひげは別の部品として作り、顔の表面の奥行きを調べて置く。
