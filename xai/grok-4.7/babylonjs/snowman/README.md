## Grok 4.7 + Babylon.js

### ⛄ 雪だるま · Snowman No.01

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" width="256" alt="紺色の帽子と赤いマフラーを着けて手を振る雪だるま"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/snowman/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

「手を振る」を押すと、雪だるまが右腕を大きく振ります。「手を下ろす」を押すと、ゆっくりと小さく揺れる動きに戻ります。ドラッグで視点を回し、ホイールやピンチで拡大・縮小できます。

### 部品と配色

大きさの異なる3つの球を重ね、テクスチャを使わずに各部品の色を指定しています。

| 部品 | メッシュ | 色 |
| --- | --- | --- |
| 体（下・中・頭） | 球を3つ | `#F4F7FB` |
| 目・ボタン | 小さな球 | `#2C333A` |
| 鼻・腕 | 先を細くした円柱と通常の円柱 | `#F18F26` |
| 帽子 | 円柱を2つ | `#1F3A5F` |
| マフラー | トーラスと直方体 | `#C23B3B` |
| 雪面 | 平面 | `#E7EEF4` |

### 生成と掲載について

Grok のワークスペースから、[雪だるまの描画処理](history/01/original/src/components/snowman-scene.tsx) と [操作画面](history/01/original/src/routes/index.tsx) を HTML と JavaScript に移植しました。モデル名は前作の猫と同じく、Build Beta の画面表示に基づきます。

Babylon.js は元のプロジェクトと同じ 9.40.0 です。形状、配色、照明、腕の動きはそのままに、最初から目と鼻が見えるようカメラを背面から斜め前に移し、縦長の画面でも全身が収まるようにしました。サムネイルは手を振っているところを、操作画面を隠して撮影しました。
