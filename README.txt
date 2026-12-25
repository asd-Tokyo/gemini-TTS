Listening Studio v2.3.6.4 (2026.12.26)
合成速度・音量の自動調整 / 全音声モデル実測版

■更新
v2.3.6.2以降のフォルダに、付属の index.html を上書き。
local-worker.js、jp-worker.js、vendor/、licenses/ は従来のまま使用。
v2.3.6.1以前の場合は、先にv2.3.6.2の日英混在対応ファイル一式を配置。

■Piper初期値
A：en_US-hfc_female-medium
B：en_US-hfc_male-medium
N：en_US-norman-medium

■合成速度・音量の指定方法
1. 話者別の速度・音量倍率（標準）
   速度0.50〜2.00倍、英語・日本語それぞれの話者音量0〜200%。
2. 目標WPM/音量から自動調整
   目標WPM 60〜240、目標実効音量 −36〜−10 dBFS（標準−22）。
   Reading 1の実測値で初期速度倍率を推定し、Reading 1の2文で
   測定・補正する。0.50〜2.00倍の範囲で目標に近い倍率を採用。
   日本語は速度1.00倍。発話間の設定無音は従来どおり。
   速度倍率に対する音量は合成後に測定する。話者・言語ごとに
   全発話区間のPCMの実効値を集計して一定倍率を適用。
   −1 dBFSのピーク上限を適用し、指定音量・実測WPM・RMS・倍率を
   生成結果で確認できる。目標音量のみの変更はPCMをキャッシュから再利用。
   試聴・全範囲/選択範囲の保存・読み上げ・WAV→MP3に対応。

Web Speech APIは話者別の速度・音量指定（0〜100%）。
Geminiは従来どおり目標WPM指示と手動音量設定。

■測定
Reading 1「A Visit to the Library」本文69語、6文。
各文を合成速度1.00倍、音量100%で合成し、24kHz 16bit mono PCMを集計。
設定によって挿入する無音は除外。各モデル由来の音声区間はそのまま集計。
WPM = 69 × 60 × 24000 / サンプル数
RMS dBFS = 20 log10(sqrt(全PCMサンプルの二乗平均) / 32768)
ピーク dBFS = 20 log10(最大絶対値 / 32768)
Piper 35モデル、Kokoro 28音声（複数話者Piperはspeaker 0）。
HTML末尾、CSV、JSONに実測値一覧を収録。
計測環境 WASM：Chromium 151、同梱ランタイム。
計測環境 CPU：同じKokoro q8モデル、声ベクトル、同梱ランタイムから取り出した
実際の米英音素列・トークンIDをONNX Runtime CPU 1.32.0で推論。
Kokoroモデル：onnx-community/Kokoro-82M-v1.0-ONNX
revision 1939ad2a8e416c0acfeecc08a694d14ef25f2231
onnx/model_quantized.onnx
sha256 fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478

従来のエンジン・原稿・モデル一覧・ライセンスを維持。
