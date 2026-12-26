## ChatGPT GPT-5.6 Luna + Babylon.js

### 🐈 同じプロンプトで作った猫5例

`Babylon.jsで猫を作るサンプルを教えてください。` という短いプロンプトを共通条件にして、5回分の猫の 3D 表現を収録しています。画像をクリックすると各回のモデルを操作できます。

| No.01 | No.02 | No.03 | No.04 | No.05 |
| :---: | :---: | :---: | :---: | :---: |
| [![No.01](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/cat/history/01/html/index.html) | [![No.02](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/cat/history/02/html/index.html) | [![No.03](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/cat/history/03/html/index.html) | [![No.04](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/cat/history/04/html/index.html) | [![No.05](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/openai/gpt-5.6-luna/babylonjs/cat/history/05/html/index.html) |
| [No.01 のコード](history/01/html/index.js) | [No.02 のコード](history/02/html/index.js) | [No.03 のコード](history/03/html/index.js) | [No.04 のコード](history/04/html/index.js) | [No.05 のコード](history/05/html/index.js) |

### Prompt

```
Babylon.jsで猫を作るサンプルを教えてください。
```

### 5例を比べると

| No. | 毛色・姿勢 | 表現の違い |
| --- | --- | --- |
| 01 | 茶トラのお座り | 毛糸玉を前足で囲み、しっぽを右に曲げる |
| 02 | 白黒ハチワレ | 前足を伸ばした遊び姿勢、蝶を追う目線 |
| 03 | 灰色の丸まり寝 | 目を閉じ、体に沿ってしっぽを巻く |
| 04 | 三毛の招き猫 | 首輪を付け、右前足を上げる |
| 05 | クリーム色の子猫 | 少し大きな耳と青い目、首を傾ける |

いずれも外部画像や 3D モデルを使わず、球・円柱・円錐・チューブなど Babylon.js の基本 mesh とマテリアルの色だけで構成しています。各 `index.js` は Babylon.js Playground に全文を貼り付けて実行できます。
