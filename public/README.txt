Listening Studio Public v2.4.1.9 (2026.12.27)
無料・非商用の教材作成・個人学習向け。
ライトグレー（初期値）、ダーク（ハイコントラスト）、ライト（ベージュ基調）の3モード。右上で選択し、ブラウザ内に配色を保持します。原稿編集欄は明るく、保存は青、再生は緑。
初期原稿はSET 1（日本語案内付き）、Piperの話者Aはljspeech (medium)。

■ GitHub Pages に設置
既存の gemini-TTS リポジトリの公開元ルートと同じ場所に、この public フォルダを置きます。
既存 index.html、vendor、学校用ページは上書きしません。
想定 URL: https://asd-tokyo.github.io/gemini-TTS/public/
日本語専用ページ: https://asd-tokyo.github.io/gemini-TTS/public/zen/
GitHub Pages の公開ブランチ／公開元が docs であれば docs/public に置いてください。
note の紹介記事は public/ をリンクしてください。

■ 内容
Piper 4声：Kristin / Norman / 新版Joe / LJ Speech。Kokoro英語28声。
Web Speech API：端末が提供する日本語・英語。Local優先、Onlineは明示選択。
All保存【mp3】、選択範囲保存【mp3】、All再生、選択範囲再生。
WAV保存・WAV→MP3変換、反復・無音・速度・音量・選択範囲集計。
SET1・SET2は一般向けオリジナル原稿、Reading1・2を収録。
日本語：ZEN-TTS 4声（マリン・キッカ・ハシロウ・カイ）＋Piper Plus つくよみちゃん（zs-v1）。初期設定はA=つくよみちゃん、B/N=カイ。メイン画面にA/B/Nの日本語選択、試聴、感情配合を設置。英語Piper/Kokoroと組み合わせて日英混在のWAV・MP3を保存できます。専用ページzen/も従来どおり利用できます。つくよみちゃんは独立サービスで合成し、既存ルートの vendor/piperplus/ を同一オリジンで共有します。重みは固定revisionの配布元から取得し、必須クレジット・禁止事項・継承条件を画面とライセンス文書で表示します。

■ ライセンス
licenses/NOTICE.html の出典・モデルカード・利用条件を維持してください。
音声モデルは供給元からブラウザが取得します。日本語Piper PlusのWASM・辞書・推論ライブラリは既存リポジトリの共用ランタイムを参照します。
ZENのエンジンは利用条件に従い、改変せずアプリへの組み込みとしてバンドル済みです。
ZEN生成音声を公開する場合は指定クレジットを添付し、他の機械学習モデルの学習・蒸留・評価データに使用しないでください。
旧HFC等、権利確認が完了していない音声は入れていません。
英語版の自作コードは、作者の承認に基づきGPL-3.0-or-laterを適用します。LICENSE.txt と LICENSE-SCOPE.txt を維持してください。
このフォルダの追加で既存の学校用ルートの公開条件が変更されることはありません。既存ルートも別途整理してください。

SET 1・Reading 1の冒頭に日本語の案内音声を追加。Reading 1の測定基準原稿には変更なし。
初期画面はPiperとSET 1。SET 1・Reading 1の日本語案内も選択中のエンジンで生成します。ZEN-TTSは独立したzen/bridge.htmlを介してテキストとWAVの標準的なメッセージだけで連携します。ZEN-TTS・Piper Plus つくよみちゃんの音声を含む教材には、それぞれの指定クレジットを添付してください。
