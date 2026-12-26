## Claude Opus 4.8 + three.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-opus-4.8/threejs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Emoji Cat No.01

🐱 の顔を横に広い球で表現しています。縦長の黒い目に白い光が入り、左右に3本ずつひげが伸びています。

#### プロンプト

~~~text
three.jsの基本meshを用いて{絵文字}を3Dで表現するサンプルを教えてください。
・まずは{絵文字}をどのように認識しているのか各部品の{形状}や{色}などその特徴を書き出してください。
・その特徴をもとに3Dで表現するようお願いします。
・各部品の{色}は元の絵文字の色を再現してください。
・テクスチャは使わず色を指定してください。

3D表現してほしい{絵文字}は🐱です。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js のコードだけを1つのコードブロックにまとめてください。HTML 側に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で視点を操作でき、ウィンドウサイズの変更にも対応させてください。
~~~

#### 生成と撮影

Claude Code で Claude Opus 4.8（`claude-opus-4-8`）を指定して生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。初期視点のまま撮影しました。

### Emoji Cat No.02〜05

Claude Code で Claude Opus 4.8（`claude-opus-4-8`）を指定し、表現方法ごとに新規セッションで生成しました。見出しは指定した表現方法です。

- **No.02 毛並み**　細い円錐を毛に見立て、目と口の周囲を避けて配置しています。
- **No.03 ブロック**　白いひげが階段状に伸び、ピンクの鼻の下に黒いブロックで口を描いています。
- **No.04 多面体**　顔と目に正二十面体を細分化した形を使い、額の縞は三角錐で表現しています。
- **No.05 あみぐるみ**　顔の周りに編み目を一段ずつ並べ、隙間から見える内側の球を暗くして陰影を付けています。

#### プロンプト

- No.02　毛並み。短いふわふわした毛を顔や耳に生やし、毛の流れを細かいメッシュで表現。
- No.03　ブロック。小さな立方体を積んだ立体的なボクセルアート。顔のパーツも角ばった形。
- No.04　多面体。大きな三角形の面と陰影が見えるローポリの立体。
- No.05　あみぐるみ。太い毛糸で編んだぬいぐるみのように、立体的な編み目を顔一面に並べる。

~~~text
three.js の基本メッシュで絵文字 🐱 の顔だけを3Dで表現してください。
表現方法は「{表現}」
黄色い丸顔、三角の耳、額の縞、黒い目、小さな鼻、ω形の口と左右のひげを、元の絵文字の配色で作ってください。顔の部品は表面に沿って埋まらないように置き、正面から耳とひげの先まで大きく収めてください。外部モデル・画像・テクスチャ・文字描画は使わず、すべて立体の形状と色で表現してください。
three.js r180（ES Modules）で、既存の HTML から読み込む index.js の完成コードのみを1つのコードブロックで提示してください。HTML に空の <canvas> が1つあり、import map で three と three/addons/ は設定済みです。OrbitControls で回転・ズームでき、ウィンドウサイズの変更にも対応させてください。ツールは使用しないでください。
~~~

#### 実行と撮影

生成された JavaScript は行末の空白を除いてそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。画像は Chrome の実行画面です。初期視点のまま撮影しました。
