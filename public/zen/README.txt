Listening Studio 日本語感情音声
ZEN-TTSを自分のWebアプリに無改変で組み込む許可に基づく独立ページ。
音声合成：ZEN-TTS（https://zenryokukikai.com ）
ZEN-TTS自体は、一般のGPLやMITライセンスで再許諾されません。licenses内の固有ライセンスを参照。
コードはアプリ用バンドルとして収録。モデルファイルの再配布はしません。
取得先: https://github.com/zenryokukikai/zen-tts/tree/16b12ff6a3eec71ab0bcc7054b5901f5ff3b25cc
wrapper.tsはアプリの独自接続部です。
ビルド再現：上記固定revisionの公式ソースを取得し、そのルートにwrapper.tsを
配置します。esbuild --bundle --format=esm --platform=browser --target=es2022
で wrapper.ts を vendor/zen-worker.js に、src/runtime/cpu-worker.ts を
vendor/cpu-worker.js にビルドします。上流のコード・モデルは変更しません。

メイン画面との連携：bridge.htmlは独立したブラウザ内音声サービスです。同一オリジンの親ページから標準MessageChannelで原稿、声、速度、感情を受け取り、WAVを返します。既存worker・上流コード・重みは変更しません。ZEN-TTSを使用した生成物のクレジットはメイン画面にも表示します。
