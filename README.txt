Listening Studio v2.2
=====================

【起動方法】
このZIPを展開し、index.html、local-worker.js、vendor/ フォルダ、
licenses/ フォルダ、.nojekyll 等を同じディレクトリ構造のまま
GitHub Pagesに配置してください。PagesのHTTPS URLからindex.htmlを開きます。
ローカルで確認する場合は展開先でHTTPサーバーを起動し、localhostから開きます。
例：python3 -m http.server 8000 （Pythonがある場合）
file:// での直接起動は端末内TTSのモジュール・ワーカーに対応しないため、
Kokoro/PiperではHTTPSまたはlocalhostを使用してください。

公開ページへの配置・更新はこの納品に含まれません。

【エンジン】
・Kokoro-82M：標準。kokoro-js 1.2.1、量子化ONNX、WASM実行。
  初回にモデル約92 MBと使用する音声データ（1声につき約0.5 MB）を取得。
  端末内で処理するのでAPIキーは不要、サービス側の日次生成回数制限はありません。
・Piper TTS：軽量音声合成の選択肢。低品質/軽量設定の英語音声モデル。
  初回に各声のモデルを取得するため、3声の合計取得量はKokoroより多くなる場合があります。
  実際の既定3音声モデルは各約63 MB。端末内で処理、APIキー不要。
・Gemini TTS：明示的に切り替えた場合のみ、原稿と入力キーをGoogleへ送信。
  キーはアプリで保存しません。提供元のAPIの利用可能性、制限、料金に依存します。
  v2.2は正確な無音と反復再利用を優先し、1発話単位で生成するため、
  Gemini使用時のAPIリクエスト数は旧省リクエスト方式より多くなります。
  リクエスト数は画面に表示。送信確認・毎分制限・再試行制御を維持。
  自動的に他エンジンへ切り替えることはありません。

Kokoro/Piperではモデル取得のためHugging Faceへの接続が必要です。
原稿は音声生成サービスへ送信せず、端末上のモデルに渡します。
取得済みモデルはブラウザのキャッシュ等に保持されますが、容量・削除・
学校ネットワークの制限によって再取得が必要になる場合があります。
端末内TTSの生成時間・メモリ使用量は機器に依存します。

【原稿】
SET 1／SET 2：以前作成した模試対策用の自作会話例。実際の進研模試原文ではありません。
SET 1が初期表示。基本表現・クリアも利用できます。
A: 話者1、B: 話者2、N: ナレーター。3声を個別に選択・A/B交換できます。
# コメント（読み上げない）
@pause 1.5：1.5秒の無音データ。0～60秒、小数可。
@repeat 2 ～ @end：反復区間を2回再生。生成済み音声を再利用。
@split：生成区間を明示的に分割。v2.2では各発話も分割して生成します。
明示的な@pauseを優先。指定なしの場合は通常の発話間隔を使用。
書式認識可能な模試形式は従来の自動無音設定を継承。
WAVでは設定した秒数に相当するゼロサンプルを挿入します。
各TTSが元から持つ発話の前後の間は別に存在することがあります。
MP3ではエンコードの性質によって無音の境界がわずかに変わることがあります。

【速度・保存】
標準は話者別の手動合成倍率（A/B/Nそれぞれ1.00）。0.50〜2.00倍。
音声の再生速度・音程を後処理で変えず、Kokoroのspeedまたは
Piperのモデル既定length_scale÷速度倍率を推論時に指定します。
目標WPM方式は任意。各使用音声について1.00倍で2つの英文を測り、
総語数÷総音声時間から補正倍率を求め、必要時は補正後も2文測定し、
目標値に近い方を採用します。最大4回/声。同じ声の倍率は以後固定し、
原稿途中で再調整しません。生成を中止・再開しても同じ原稿・設定なら
保存した倍率を再利用します。外部サービスでのGeminiは読み上げ指示にWPMを指定。
Kokoro 25声 / Piper 16声。A/B/Nすべての欄で同じ全候補を選べます。
「選択したモデルを読み込む」でモデル本体と音声を原稿生成と独立して事前取得。
試聴ボタンは選択した速度・声で実際に英文を合成し、実測WPMと倍率を表示して自動再生します（制限時は手動）。
画面下部に代表9声（Kokoro4・Piper5）の0.80/1.00/1.20倍の実測参考WPMを表示。
手動方式での想定全体長は、測定済みの声・倍率0.8〜1.2範囲でのみ概算。
目標速度の完全一致は保証しません。Piperは同時に最大3モデルをメモリ保持します。
実測WPMは生成された音声区間の長さに基づく目安で、挿入無音は除外。
モデル内部の無音、発音、省略等は人による試聴が必要です。
WAV（16/24 kHz）、生成WAVからMP3、任意のWAVからMP3変換を維持。
中止後は同じ設定・原稿で生成済み区間を再利用できます。
端末内エンジンはワーカーで実行し、中止でそのワーカーを停止します。

【構成・上流資料】
Kokoro.js 1.2.1（Apache-2.0）
https://github.com/hexgrad/kokoro/tree/main/kokoro.js
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
Transformers.js 3.5.1 および対応ONNX WASM
https://github.com/huggingface/transformers.js/tree/3.5.1
Piper browser runtime: @mintplex-labs/piper-tts-web 1.0.5（パッケージ記載MIT）
https://github.com/Mintplex-Labs/piper-tts-web
https://www.npmjs.com/package/@mintplex-labs/piper-tts-web/v/1.0.5
変更点：声別セッションの独立、速度をlength_scaleに反映、WASMのローカル配置、
単一スレッド動作、音素化エラーの伝播。
@diffusionstudio/piper-wasm 1.0.0（パッケージ記載MIT）
https://github.com/diffusion-studio/piper-wasm
https://github.com/espeak-ng/espeak-ng
Piper models：
https://huggingface.co/diffusionstudio/piper-voices
ONNX Runtime 1.18.0（MIT）
https://github.com/microsoft/onnxruntime/tree/v1.18.0
元のWAV→MP3のLAMEライブラリとそのライセンス表示も維持。
上流ライセンス・ソース参照を同梱。一般配布の前には、利用する各モデルの
モデルカードと第三者ライブラリの配布条件を確認してください。

【第三者ライセンス・出典】
licenses/NOTICE.html を必ず併置し、公開前に確認してください。
Piperの16モデルのカード、パッケージのバージョン・ソース参照、ライセンス文書を収録。
Ryanの学習データはCC BY-NC-SA 4.0です。モデル／学習データ／合成結果の条件を区別し、商用利用は別途確認してください。
GPL対象のeSpeak NG等の再配布に必要な完全な対応ソースは上流の依存コミット未固定のため確認未完了です。
公開時の法的適合性を保証するものではありません。
