## Grok 4.7 + Babylon.js

### ねこ工房 · Cat No.01

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="ねこ工房の茶トラの猫" width="256"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/cat/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html)

ドラッグで視点を回し、ホイールやピンチで拡大・縮小できます。毛色は「茶トラ」「グレー」「三毛」「黒」の4種類です。「くるくる」で猫が回転し、「お昼寝」を選ぶと回転を止めて姿勢を低くします。

### 生成と掲載について

Grok の Build Beta で生成した1作品です。モデル名はモード選択画面の「Grok 4.7」表示に基づきます。出力されたワークスペースには実行時のモデル ID が見当たりませんでした。

元の [猫の描画処理](history/01/original/src/components/cat-scene.tsx) と [操作画面](history/01/original/src/routes/index.tsx) を、GitHub Pages で動く HTML と JavaScript に移植しました。Babylon.js は元のプロジェクトと同じ 9.40.0 を使用しています。猫の形状、配色、動きは元のままです。縦長画面では全身が収まるように画角を調整しています。

サムネイルは操作パネルを隠し、茶トラを斜め前から撮影したものです。
