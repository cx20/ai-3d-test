## Claude 3 Opus + three.js

画像をクリックするとデモが開きます。ドラッグで回転し、ホイールやピンチ操作で拡大・縮小できます。

| No.01 基本形 | No.02 毛並み | No.03 ブロック | No.04 多面体 | No.05 あみぐるみ |
| :---: | :---: | :---: | :---: | :---: |
| [![基本形](history/01/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/emoji_cat/history/01/html/index.html) | [![毛並み](history/02/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/emoji_cat/history/02/html/index.html) | [![ブロック](history/03/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/emoji_cat/history/03/html/index.html) | [![多面体](history/04/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/emoji_cat/history/04/html/index.html) | [![あみぐるみ](history/05/screenshot/screenshot.jpg)](https://cx20.github.io/ai-3d-test/anthropic/claude-3-opus/threejs/emoji_cat/history/05/html/index.html) |
| [JS](history/01/html/index.js) · [HTML](history/01/html/index.html) | [JS](history/02/html/index.js) · [HTML](history/02/html/index.html) | [JS](history/03/html/index.js) · [HTML](history/03/html/index.html) | [JS](history/04/html/index.js) · [HTML](history/04/html/index.html) | [JS](history/05/html/index.js) · [HTML](history/05/html/index.html) |

### Emoji Cat No.01

オレンジ色の丸い顔に三角の耳が付いています。黒目は白目の球の内側にあり、鼻や口も顔に隠れるため、正面からは白い目だけが見えます。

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

claude.ai のモデル選択画面で「Opus 3」を選び、新規チャットで生成しました。

生成された `index.js` をそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。サムネイルは Chrome の実行画面です。撮影時だけ顔を拡大しました。

生成コードが自分でキャンバスを作ってページに追加するため、HTML 側には空のキャンバスを置いていません。

### Emoji Cat No.02〜05

claude.ai で「Opus 3」を選択し、表現方法ごとに新規チャットで生成しました。見出しは指定した表現方法です。

- **No.02 毛並み**　黄色い平面を毛としてランダムに配置しています。毛が顔の前まで広がり、目や鼻がほとんど隠れます。
- **No.03 ブロック**　大きな立方体に目と鼻が並び、耳や口の大部分は顔の中に隠れています。
- **No.04 多面体**　分割数の少ない球と三角錐で顔と耳を作っています。額の帯と四角い目がつながって見えます。
- **No.05 あみぐるみ**　指定した編み目は生成されず、滑らかな黄色い球になりました。口を作る際に2次元の EllipseCurve を TubeGeometry に渡しているため、コンソールに `Computed radius is NaN` と表示されます。口は描画されませんが、顔の回転や拡大・縮小はできます。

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

生成された JavaScript は行末の空白を除いてそのまま使い、three.js r180 と OrbitControls を読み込む HTML を追加しました。画像は Chrome の実行画面です。No.03〜05 は撮影時だけ正面から拡大しました。No.03 と No.05 は JavaScript がキャンバスを追加するため、HTML 側ではキャンバスを作っていません。
