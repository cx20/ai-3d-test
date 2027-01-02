## Grok 4.7 + Babylon.js（medium）

### Car No.01 · ドーム形の屋根がある青い車

<a href="https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/car/history/01/html/index.html"><img src="history/01/screenshot/screenshot.jpg" alt="ドーム形の屋根がある青い車" width="320" height="320"></a>

[デモを開く](https://cx20.github.io/ai-3d-test/xai/grok-4.7/babylonjs/car/history/01/html/index.html) · [JavaScript](history/01/html/index.js) · [HTML](history/01/html/index.html) · [three.js 版](../../threejs/car/README.md) · [自動車の一覧](../../../../tag/model/car/README.md)

角張った青い車体にドーム形の屋根と丸いフェンダーを組み合わせた車です。視点を下げると、床に映るヘッドライトや車輪が見えます。タイヤの上端がフェンダーからのぞく部分は生成時の形状を残しました。

WebGL 2 対応のブラウザで開いてください。ドラッグで視点を回転し、ホイールで拡大・縮小できます。

### 生成と撮影

GitHub Copilot CLI 1.0.129 で Grok 4.7（`grok-4.7`）を指定し、推論量を `medium` に設定しました。初回は通信が中断したため、コードを短くするよう依頼しました。その回答も途中で切れたので、同じ Grok 4.7 に `box` 関数の定義までのコードを渡し、続きを生成してつなぎました。CLI が報告した続きの生成分は 5.9854 AI クレジットです。中断した2セッションの使用量は確認できていません。

Babylon.js 9.40.0 を jsDelivr から読み込み、車体やホイールなどの形状と質感をコードで作成しました。生成されたコードは行末の空白を除いてそのまま使いました。

Chrome で描画と操作を確認し、初期視点のまま 640 × 640 px で撮影しました。

### 前半の生成時のプロンプト

~~~text
Babylon.jsで自動車を作るサンプルを教えてください。
乗用車を1台、外部のモデル・画像・テクスチャ・文字やロゴを使わず、すべてコードで立体的に作ってください。車種や色、デザインは自由です。実車らしいプロポーションと滑らかなボディの造形、窓ガラス、前後のライト、ホイールの細部、光の反射と接地影を工夫してください。4本のタイヤが車体の左右に正しく収まり、地面に接するようにしてください。360度どこから見ても自動車として自然に見えるようにしてください。
初期視点は斜め前から。正方形の画面に車全体が余白を少し残して大きく収まり、縦長の画面でも見切れないようにしてください。ドラッグで回転、ホイールでズームできるようにしてください。
Babylon.js 9.40.0 の通常の script で engine と canvas は定義済みです。ArcRotateCamera を canvas に接続し、function createScene() { ... return scene; } のみを1つの javascript コードブロックで提示してください。HTML 側でレンダーループとリサイズを扱います。外部通信やツールの使用は不要です。
通信時間に制限があります。簡潔な実装で、全体で100行程度、4500文字以内を目安にしてください。検討は最小限にし、すぐに完成した JavaScript コードブロック1個だけを返してください。前置き・作業予定・解説・ツール使用は不要です。
~~~

### 続きを依頼したときのプロンプト

<details>
<summary>引き継いだコードを含む全文</summary>

~~~text
Babylon.js 9.40.0 で乗用車1台を作る処理の続きを書いてください。以下はあなたが途中まで作成済みの createScene です。engine と canvas は定義済み。box 関数の次の行から return scene; と閉じ括弧まで、残りだけを1つの javascript コードブロックで今すぐ出力してください。既存部分の繰り返し、説明、作業予定、ツール使用、外部素材は不要です。簡潔に40行程度で、前後のライト、窓、丸みのあるボディ、地面に接する左右のタイヤとホイールがある青い車にしてください。正面は +Z です。

function createScene() {
    const B = BABYLON, scene = new B.Scene(engine);
    scene.clearColor = new B.Color4(0.56, 0.66, 0.78, 1);
    scene.ambientColor = new B.Color3(0.16, 0.16, 0.17);
    const cam = new B.ArcRotateCamera("cam", 2.2, 1.12, 7.15, new B.Vector3(0, 0.62, 0.05), scene);
    cam.attachControl(canvas, true);
    cam.fovMode = B.Camera.FOVMODE_HORIZONTAL_FIXED;
    cam.fov = 0.66;
    cam.lowerRadiusLimit = 4.6;
    cam.upperRadiusLimit = 18;
    cam.lowerBetaLimit = 0.12;
    cam.upperBetaLimit = 1.5;
    cam.wheelPrecision = 42;
    cam.minZ = 0.05;
    cam.panningSensibility = 0;
    const hemi = new B.HemisphericLight("hemi", new B.Vector3(0.2, 1, 0.15), scene);
    hemi.intensity = 0.62;
    hemi.groundColor = new B.Color3(0.22, 0.22, 0.24);
    const sun = new B.DirectionalLight("sun", new B.Vector3(-0.4, -1, -0.28), scene);
    sun.position = new B.Vector3(6, 10, 5);
    sun.intensity = 1.15;
    const fill = new B.DirectionalLight("fill", new B.Vector3(0.55, -0.25, 0.7), scene);
    fill.intensity = 0.28;
    fill.diffuse = new B.Color3(0.75, 0.84, 1);
    const sg = new B.ShadowGenerator(1024, sun);
    sg.useBlurExponentialShadowMap = true;
    sg.blurKernel = 24;
    sg.setDarkness(0.38);
    sg.bias = 0.002;
    sg.normalBias = 0.02;
    const ground = B.MeshBuilder.CreateGround("ground", { width: 50, height: 50 }, scene);
    const gMat = new B.StandardMaterial("gMat", scene);
    gMat.diffuseColor = new B.Color3(0.4, 0.42, 0.41);
    gMat.specularColor = new B.Color3(0.05, 0.05, 0.05);
    const mir = new B.MirrorTexture("mir", 256, scene, true);
    mir.mirrorPlane = new B.Plane(0, -1, 0, 0);
    mir.level = 0.28;
    gMat.reflectionTexture = mir;
    ground.material = gMat;
    ground.receiveShadows = true;
    const mat = (d, s, p, e, a) => {
        const m = new B.StandardMaterial("m", scene);
        m.diffuseColor = d;
        m.specularColor = s;
        m.specularPower = p;
        if (e) m.emissiveColor = e;
        if (a != null) m.alpha = a;
        return m;
    };
    const C = (r, g, b) => new B.Color3(r, g, b);
    const paint = mat(C(0.07, 0.2, 0.52), C(0.75, 0.8, 0.9), 72);
    const glass = mat(C(0.03, 0.07, 0.1), C(0.95, 0.98, 1), 96, null, 0.42);
    const rubber = mat(C(0.035, 0.035, 0.04), C(0.02, 0.02, 0.02), 6);
    const chrome = mat(C(0.7, 0.72, 0.74), C(1, 1, 1), 110);
    const dark = mat(C(0.06, 0.06, 0.065), C(0.08, 0.08, 0.08), 12);
    const lamp = mat(C(1, 0.97, 0.86), C(1, 1, 1), 28, C(1, 0.95, 0.72));
    const tail = mat(C(0.5, 0.02, 0.02), C(0.5, 0.15, 0.15), 24, C(0.8, 0.03, 0.02));
    const amber = mat(C(1, 0.42, 0.05), C(0.7, 0.35, 0.1), 20, C(0.55, 0.18, 0));
    glass.backFaceCulling = false;
    const root = new B.TransformNode("car", scene);
    const put = (mesh, mt, x, y, z, rx, ry, rz) => {
        mesh.material = mt;
        mesh.parent = root;
        mesh.position.set(x, y, z);
        if (rx) mesh.rotation.x = rx;
        if (ry) mesh.rotation.y = ry;
        if (rz) mesh.rotation.z = rz;
        if (mt !== glass) sg.addShadowCaster(mesh);
        mir.renderList.push(mesh);
        return mesh;
    };
    const box = (w, h, d, mt, x, y, z, rx) => put(B.MeshBuilder.CreateBox("b", { width: w, height: h, depth: d }, scene), mt, x, y, z, rx);
~~~

</details>
