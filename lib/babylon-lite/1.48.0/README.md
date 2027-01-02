# Babylon Lite 1.48.0

猫・絵文字の猫・雪だるま・自動車の4テーマ、計10作品で共用する WebGPU 用の ES モジュールです。各作品の HTML が import map で `@babylonjs/lite` を [lite.min.js](lite.min.js) に割り当てます。デモは HTTPS または localhost から開いてください。

## ビルド手順

[api.js](api.js) に、各モデルの生成時に指定した API を列挙しています。ビルドし直す場合は空の作業ディレクトリに api.js をコピーして、次のコマンドを実行します。

```sh
npm install --ignore-scripts --no-audit --no-fund @babylonjs/lite@1.48.0 esbuild@0.28.2
npx esbuild api.js --bundle --format=esm --minify --target=es2022 --outfile=lite.min.js
```

配布するのはビルド済みの共通モジュールです。ライブラリのソースには変更を加えていません。バージョン更新時はパッケージの [LICENSE](LICENSE) と [NOTICE.txt](NOTICE.txt) も一緒に更新してください。

- [Babylon Lite 公式リポジトリ](https://github.com/BabylonJS/Babylon-Lite)
- [@babylonjs/lite 1.48.0](https://www.npmjs.com/package/@babylonjs/lite/v/1.48.0)
