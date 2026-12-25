Listening Studio v2.3.6.2 (2026.12.26)
======================================

【今回の差し替え方法：重要】
従来のv2.3系が動作するフォルダに、ZIPを解凍した中身をすべて上書き・追加してください。
index.htmlに加えてjp-worker.jsとvendor/piperplus/フォルダが新たに必要です。
以前のlocal-worker.js、vendor/kokoro/、vendor/piper/、既存のlicenses/ファイルは削除しないでください。
このZIPは更新用で、旧版の完全パッケージではありません。
今回の追加ファイルは1ファイル25MiB未満に分割しました。GitHubのWebアップロードで扱えるサイズです。
フォルダ構造を保持し、GitHub Pagesへの反映は必要な利用条件の確認後に行ってください。
公開向けのライセンス整理候補v2.4とは別の改訂です。

【日英混在原稿】
Piper / Kokoroを選択すると、英語は選択エンジン、日本語はPiper Plusで端末内合成します。
音声を共通サンプリング周波数に揃え、指定された待機時間を無音として結合し、WAV/MP3に保存できます。
Web Speech APIを選択した場合も言語別にA/B/Nの音声を設定し、直接読み上げます。

例：
N: 次の会話を聞いてください。
A: What did you do yesterday?
B: I went to the library.
N: Question. 答えを選んでください。

英単語と日本語訳：
N: apple りんご
N: library 図書館

通常は漢字、ひらがな、カタカナを日本語、ラテン文字を英語として判定します。
数字、英字略語、語の読み方を指定したいときはタグで囲みます。
N: [ja]2027[/ja] [en]2027[/en]
N: [ja]AIを活用する[/ja]
タグは読み上げません。同じ行で複数の言語を切り替えられます。
日本語の句点「。」にもピリオド後の無音設定が適用されます。
同じ文の途中で言語が切り替わる場合は、追加の無音を挿入しません。
既存の@pause、@repeat、@end、@split、全範囲・選択範囲、会話・ナレーションを維持。
英語の自動WPM校正を選択したとき、日本語は標準倍率1.00で合成します。
WPMは英語区間のみの実測です。

【モデル一覧：現在のブラウザ実装に対応するもの】
Piper 英語：35モデル（実行環境のパス一覧と配布元マニフェストが一致）
Kokoro 英語：28音声（実行環境の音声一覧と配布元の.binファイルが一致）
Piper Plus 日本語：CSS10、つくよみちゃんの2モデル
Web Speech API：端末が提供する日本語・英語音声をLocal/Onlineで分類し取得
Piperの複数話者モデルは旧ランタイムのspeaker ID 0を使用します。

互換性：
Kokoro-82Mの上流には日本語音声5種類（jf_alpha、jf_gongitsune、jf_nezumi、
jf_tebukuro、jm_kumo）がありますが、同梱kokoro-jsの音素化は英語向けであり、
日本語テキストから正常な音声を得る処理は搭載されていません。
通常のPiper上流にはja_JP-kokoro-medium、ja_JP-hi_fi_captain-mediumがありますが、
Piper 1.7以降の日本語音素化が必要で、現行のブラウザ版とは互換性がありません。
このため、未対応モデルを選択欄に出すのではなくPiper Plusの日本語モデルを使用します。

Piper Plus 0.9.1、G2P 0.5.0、ONNX Runtime Web 1.31.1。
日本語モデルはそれぞれ39,652,717バイト。初回のみ取得してIndexedDBにキャッシュします。
モデルURLは固定リビジョン、ONNXモデルはSHA-256で検証。
日本語辞書WASMは4分割し、読み込み時に復元・照合します。
初回にはインターネット接続が必要です。同一オリジンのキャッシュが残っていれば
外部接続なしの再合成も可能です。ブラウザによるキャッシュ削除後は再取得が必要です。
日本語モデルの選択肢・試聴・読み込みボタンを追加しました。
つくよみちゃん音声の利用時には「Piper Plus:つくよみちゃん」の表記が必要です。
モデルカードの利用条件も確認してください。

詳しい通信説明を折りたたみにまとめました。
Piper・Kokoro・Piper Plusは原稿を外部に送信しません。
Web Speech APIのOnline音声、Geminiは外部サービスを使用します。
Web Speech APIを選択中は音声保存不可です。

【参考・出典】
https://github.com/hexgrad/kokoro/issues/209
https://huggingface.co/rhasspy/piper-voices/tree/main/ja
https://github.com/ayutaz/piper-plus
https://huggingface.co/ayousanz/piper-plus-css10-ja-6lang/tree/bd0d812d4db9182ecdb907ef074becf9e230c17f
https://huggingface.co/ayousanz/piper-plus-tsukuyomi-chan/tree/d15064792c4e4f2ffd66c10ecc2fd5a99ff0e16a
https://docs.github.com/ja/repositories/working-with-files/managing-files/adding-a-file-to-a-repository

既存v2.3系のPiper/Kokoroのファイルは変更していません。
GitHub上の公開ページは変更していません。
