## Claude Opus 5.6 + Babylon.js

### 🐱 同じプロンプトから、作り方を変えた5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。

| No.01 そのまま立体 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/emoji_cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/emoji_cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/emoji_cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/emoji_cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-5.6/babylonjs/emoji_cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

5例は同じ会話の中で続けて作成しました。どれも同じ特徴と配色から出発し、立体にする方法だけを変えています。描画結果を見ながら、陰影や部品の位置を数回調整しました。各画像は Chromium で初期表示を 256 × 256 px で撮影しています。

[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。`index.js` は ES Module なので、手元で `index.html` を開くときはローカルサーバーが必要です。

### Claude Prompt

```
Babylon.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。
・Babylon.js Playground で動くようにしてください。

3D表現してほしい{絵文字}は🐱です。
```

### 🐱 の特徴

形と配色は Noto Color Emoji の 🐱 を参考にしました。

| 部位 | 形 | 色 |
| --- | --- | --- |
| 顔 | 角の丸い、少し下ぶくれの丸顔 | 黄色 `#FFC022` |
| 耳 | 外側がほぼまっすぐ立つ、先の丸い三角形 | 外は顔と同じ黄色、内側は淡いピンク `#FFD0D2` |
| 額の縞 | 頭のてっぺんから下りる2本の帯。先は丸い | オレンジ `#FF9A30` |
| 目 | 縦長の楕円 | 黒 |
| 鼻と口 | 角の丸い逆三角形の鼻から、ω 形の口が続く | 黒 |
| ひげ | 左右に3本ずつ、短く外へ広がる | 灰色 `#9B9B9B` |

No.02〜05 では、素材に合わせて一部の色を少し濃く、または淡くしています。目の白い光は No.02〜04 で加えたものです。

### 3Dでの表現

| No. | 作り方 |
| --- | --- |
| 01 | 球を角の丸い立体（超楕円体）に変形し、縞は表面に沿うリボン、口とひげは両端の丸いチューブで表現 |
| 02 | 先の細い毛を顔と耳に約3万本植え、鼻から外へ流れる毛並みと縞を1本ごとの向きと色で表現（thin instance） |
| 03 | 🐱 を文字のドット絵で書き、各ドットに顔の丸みに合わせた奥行きをつけて、面取りした立方体を配置（thin instance） |
| 04 | 顔と耳を平らな三角形の面だけで組み、面ごとの明暗で立体感を表現 |
| 05 | 楕円体2つを V 字に並べた編み目を段ごとに配置し、縞は編み目の色替え、鼻と口は刺しゅう風のチューブで表現（thin instance） |
