## ChatGPT GPT-6.3 Astra + Babylon.js

### 🐈 同じプロンプトで作った猫5例

画像をクリックすると各回の3Dモデルが開きます。ドラッグで回転、ホイールやピンチで拡大・縮小できます。端末で「視差効果を減らす」などの設定を有効にすると、自動の動きを止めた状態で開きます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![茶トラと毛糸玉](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/cat/history/01/html/index.html) | [![蝶を追うハチワレ](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/cat/history/02/html/index.html) | [![三日月とサバトラ](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/cat/history/03/html/index.html) | [![三毛の招き猫](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/cat/history/04/html/index.html) | [![カップの子猫](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/chatgpt-6.3-astra/babylonjs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

### ChatGPT Prompt

```
ja : Babylon.jsで猫を作るサンプルを教えてください。

en : Please give me a sample to make a cat with Babylon.js.
```

### 5例を比べると

| No. | 場面 | 姿勢と表情 | 動き |
| --- | --- | --- | --- |
| 01 | 茶トラと毛糸玉 | 緑の目を開き、前足をそろえてお座り。額としっぽに縞模様 | しっぽと首をゆっくり揺らす |
| 02 | 蝶を追うハチワレ | 前足を伸ばし、腰を高くして蝶に顔を近づける | 蝶が羽ばたき、猫の頭としっぽが動く |
| 03 | 三日月とサバトラ | 目を閉じ、前足としっぽに顔を寄せて眠る | 寝息に合わせて体が上下し、星が揺れる |
| 04 | 三毛の招き猫 | 笑った目で片方の肉球を見せ、もう片方の前足を魚柄の小判に掛ける | 前足を手前に曲げて招く |
| 05 | カップの子猫 | 青い目とこげ茶の顔。カップの縁に前足を掛け、お皿にしっぽを垂らす | 左右に首をかしげる |

### 作り方と比較の条件

猫の輪郭は楕円体や曲面から作り、毛は表面の法線と毛流れに合わせて細い三角形を並べました。縞やぶちの色は、毛の根元とその下の地肌で同じ関数を使って決めています。外部の画像や3Dモデルは使っていません。

猫の既存作例にある上のプロンプトを共通の出発点に、同じ会話内で5つの場面を制作しました。毛並み、顔、カメラなどの処理を共用し、毛色、ポーズ、小物、動きを個別に設計しています。描画後に画角や部品の位置などを調整しました。独立した5回の試行でランダム性を測定したものではありません。モデル名はシリーズの指定に基づいており、実行時のモデル名は未確認です。

画像は Chrome で自動の動きを止め、初期表示を 256 × 256 px で撮影しました。[Babylon.js Playground](https://playground.babylonjs.com/) では、JavaScript エディターの内容を各回の `index.js` の全文に置き換えて実行してください。
