Listening Studio Public v2.4.2.1 (2026.12.27)
無料・非商用の教材作成・個人学習向け。
ライトグレー（初期値）、ダーク（ハイコントラスト）、ライト（ベージュ基調）の3モード。右上で選択し、ブラウザ内に配色を保持します。原稿編集欄は明るく、保存は青、再生は緑。
初期原稿はSET 1（日本語案内付き）、PiperはA=新版HFC Female、B=新版HFC Male、N=新版Joe（すべてmedium）。

■ 内容
Piper 6声：新版HFC Female / 新版HFC Male（非商用）、Kristin / Norman / 新版Joe / LJ Speech。Kokoro英語28声。
Web Speech API：端末が提供する日本語・英語。Local優先、Onlineは明示選択。
All保存【mp3】、選択範囲保存【mp3】、All再生、選択範囲再生。
WAV保存・WAV→MP3変換、反復・無音・速度・音量・選択範囲集計。
SET1・SET2は一般向けオリジナル原稿、Reading1・2を収録。
日本語：Piper HFC 男女（日本語試験版・非商用）、ZEN-TTS 4声（マリン・キッカ・ハシロウ・カイ）、Piper Plus つくよみちゃん（zs-v1）。初期設定はA=つくよみちゃん、B/N=HFC男性。メイン画面にA/B/Nの日本語選択、試聴、感情配合を設置。英語Piper/Kokoroと組み合わせて日英混在のWAV・MP3を保存できます。専用ページzen/も従来どおり利用できます。つくよみちゃんは独立サービスで合成し、既存ルートの vendor/piperplus/ を同一オリジンで共有します。重みは固定revisionの配布元から取得し、必須クレジット・禁止事項・継承条件を画面とライセンス文書で表示します。

日本語HFC：生徒版と同じ固定revision 6992629d6fdfcf57cbf19cae34e747a532a390f6。NICT Hi-Fi-CAPTAIN（CC BY-NC-SA 4.0）、基礎 Hi-Fi TTS reader 92（NVIDIA・Cori Samuel、CC BY 4.0）。モデル重みは無改変で配布元から直接取得。生成音声の公開・配布時は出典を表示し、非商用に限定します。詳細・モデルカード：licenses/NOTICE.html#hfc-ja。追加の個別許諾は未取得。

■ ライセンス
licenses/NOTICE.html の出典・モデルカード・利用条件を維持してください。
音声モデルは供給元からブラウザが取得します。日本語Piper PlusのWASM・辞書・推論ライブラリは既存リポジトリの共用ランタイムを参照します。
ZENのエンジンは利用条件に従い、改変せずアプリへの組み込みとしてバンドル済みです。
ZEN生成音声を公開する場合は指定クレジットを添付し、他の機械学習モデルの学習・蒸留・評価データに使用しないでください。
HFC男女はLessacを基礎にしない再学習版の固定revisionを採用。Hi-Fi-CAPTAIN（NICT）の学習データはCC BY-NC-SA 4.0（表示・非商用・継承）。生成音声も非商用の教材・個人学習用途に限定し、公開・配布時は出典を表示してください。モデルの重みは供給元から直接取得し、個別の追加許諾を得たものではありません。NICTの原配布ページはメンテナンス中（2026-12-27確認）。詳細・学習系統・モデルカードはlicenses/NOTICE.html#hfcを参照。旧HFC・旧Joeは使用しません。
英語版の自作コードは、作者の承認に基づきGPL-3.0-or-laterを適用します。LICENSE.txt と LICENSE-SCOPE.txt を維持してください。
このフォルダの追加で既存の学校用ルートの公開条件が変更されることはありません。既存ルートも別途整理してください。

SET 1・Reading 1の冒頭に日本語の案内音声を追加。Reading 1の測定基準原稿には変更なし。
初期画面はPiperとSET 1。SET 1・Reading 1の日本語案内も選択中のエンジンで生成します。ZEN-TTSは独立したzen/bridge.htmlを介してテキストとWAVの標準的なメッセージだけで連携します。ZEN-TTS・Piper Plus つくよみちゃん・Piper HFCの音声を含む教材には、それぞれの指定クレジットを添付してください。
