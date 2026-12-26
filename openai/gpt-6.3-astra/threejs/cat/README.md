## GPT-6.3 Astra + three.js

### 🐈 猫のサンプル5例

画像をクリックすると各作品が開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。ダブルクリックすると最初の視点に戻ります。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![鈴を鳴らして](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/01/html/index.html) | [![毛糸玉にロックオン](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/02/html/index.html) | [![お星さまとお昼寝](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/03/html/index.html) | [![ちょうちょ、つかまえた？](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/04/html/index.html) | [![チェリーラテ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

| No. | 作品名 | 見どころ |
| --- | --- | --- |
| 01 | [鈴を鳴らして](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/01/html/index.html) | 緑の蝶ネクタイに金色の鈴をつけた茶トラが、前足をそろえておすわりしています。 |
| 02 | [毛糸玉にロックオン](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/02/html/index.html) | 白黒のハチワレが腰を高く上げて、ピンクの毛糸玉を狙っています。 |
| 03 | [お星さまとお昼寝](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/03/html/index.html) | 紫のクッションで丸くなったサバトラが、星を抱いて眠っています。 |
| 04 | [ちょうちょ、つかまえた？](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/04/html/index.html) | 花の間で仰向けになった三毛猫が、青い蝶に向かって前足を伸ばしています。 |
| 05 | [チェリーラテ](https://cx20.github.io/ai-3d-test/openai/gpt-6.3-astra/threejs/cat/history/05/html/index.html) | ハート柄のカップから顔を出した青い目の子猫。頭にはクリームとさくらんぼがのっています。 |

### 依頼文

```
GPT-6.3 Astra + three.js の猫のサンプルも同様に追加してもらえますか？
https://github.com/cx20/ai-3d-test/blob/main/tag/model/cat/README.md
```

### 制作と比較の条件

GPT-6.3 Astra に、毛色や表情、ポーズが異なる猫5例をまとめて依頼しました。5例は [猫や背景を作る関数](cat-kit.js) と [カメラ操作と描画の処理](viewer.js) を共用しています。作品ごとのポーズや小物、最初の視点は各 `index.js` で指定しています。

three.js r180 と OrbitControls を使用しています。Chrome で試しに描画し、しっぽの模様や瞳の光、毛糸玉の位置、カップの装飾、画角などを調整しました。サムネイルは各作品の初期表示を 640 × 640 px で撮影したものです。

[同じモデルの Babylon.js 版](../../babylonjs/cat/README.md) · [猫の一覧](../../../../tag/model/cat/README.md)
