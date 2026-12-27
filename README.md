<p align="center"><img src="./ai.svg" alt="藍" height="180"></p>

# 藍（Ai）for Misskey · custom

藍は、Misskey で会話や遊びを楽しめる日本語 Bot です。[syuilo/ai](https://github.com/syuilo/ai) から派生したこのブランチでは、管理者がセリフや学習対象を選べます。覚えた言葉を時々思い出したり、夕方に世界の料理を紹介したりします。

**独自機能を使うには [custom ブランチ](https://github.com/blue0a6m5c/ai/tree/custom) を選んでください。** このフォークの master は本家の更新を追うためのブランチです。

[基本の使い方](torisetu.md) · [語彙学習の詳細](KEYWORD.md) · [設定例](example.json) · [ライセンス](LICENSE)

## できること

| 機能 | 動作 | 必要なもの |
|---|---|---|
| AI 会話 | `@ai aichat 明日の持ち物を一緒に考えて` のようなメンションに返信 | Gemini API キー |
| 日付変更 | 日本時間の午前0時に日付・曜日と今年の残り日数・割合を公開投稿 | 追加設定不要 |
| 今日の夕飯 | TheMealDB の料理を日本語で紹介。画像、材料、手順、出典を添えて投稿 | Gemini API キー |
| 語彙学習 | 指定したタイムラインから固有名詞を抽出し、覚えた言葉を記録 | MeCab と対応辞書 |
| 思い出し投稿 | 覚えた言葉をテンプレートに入れて投稿 | 語彙学習の履歴 |
| セリフのカスタマイズ | 自発投稿の文面やアイテム名を運用者ごとに変更 | 任意のローカル JSON |

## 導入手順

Node.js と npm を用意します。動作確認環境は Node.js 20.20.2、npm 10.8.2 です。以下は新規インストールの手順です。既存の環境では `config.json` を上書きしないでください。

```sh
git clone --branch custom https://github.com/blue0a6m5c/ai.git
cd ai
mkdir -p data private
cp example.json config.json
chmod 600 config.json
npm install
```

### 初回起動前の設定

`config.json` を開き、次の項目を確認します。真偽値は引用符を付けずに `true` または `false` と書きます。

| 項目 | 設定方法 |
|---|---|
| `host` | 接続する Misskey の URL。末尾のスラッシュは省きます。 |
| `i` | Bot アカウントのアクセストークン。画像投稿にはドライブへの書き込み権限も必要です。 |
| `master` | 管理者のユーザー名。使わない場合は項目を削除します。 |
| `memoryDir` | 書き込み可能な記憶データの保存先。設定例では `data`、省略時は作業ディレクトリです。 |
| `mecab` / `mecabDic` | 実行ファイルと辞書の実際のパス。語彙学習を使わない場合は `keywordEnabled` を `false` にします。 |
| `geminiProApiKey` | AI 会話と夕飯機能で共用するキー。使わない場合はダミー値を削除します。 |

> [!IMPORTANT]
> 設定例では `aichatRandomTalkEnabled`、`notingEnabled`、`keywordEnabled` が有効です。自発的な AI 返信、ランダム投稿、語彙学習を始める前にそれぞれの設定を確認してください。ランダム AI 返信を有効にすると、メンションされていない投稿も Gemini に送信される場合があります。

チャートなどの描画機能には日本語フォントを `font.ttf` としてリポジトリ直下に置きます。フォントは同梱していません。`chartEnabled`、`reversiEnabled`、`serverMonitoring` で各機能を切り替えられます。カスタム絵文字の確認には `checkEmojisEnabled`、通知をまとめる場合は `checkEmojisAtOnce` を指定し、サーバー側の権限も確認してください。

### ビルドと確認

```sh
npm run build
node --check built/index.js
node dinner.test.mjs
node time-signal.test.mjs
node keyword.test.mjs
```

**既知の問題**　このブランチでは既存の TypeScript 型エラーにより `npm run build` が異常終了することがあります。検証環境では JavaScript が出力され、上記の構文確認と両テストが通りました。更新時は古い出力との混在を避けるため、別ディレクトリでビルド結果とエラー内容を確認してください。

通常のテストは Misskey に投稿しません。語彙テストは MeCab と NEologd 辞書を使用します。`node dinner.test.mjs --preview` は TheMealDB と Gemini に実際に接続し、投稿処理を模擬します。API の利用量に計上される場合があります。

設定とテスト結果を確認したら、リポジトリ直下で `npm start` を実行します。起動すると実際のアカウントで返信や自動投稿が始まります。

## 機能別の設定

以下の JSON は設定の一部です。必要な項目を既存の `config.json` に追加・変更して Bot を再起動してください。

### Gemini で会話する

`@ai` は実際のアカウント名に置き換えてください。返信に対して約30分以内に返信すると会話を続けられます。モデルは `gemini-3.1-flash-lite` です。従来の `&gemini-flash` と `&gemini-pro` も同じモデルを使います。

```json
{
  "prompt": "藍として、親しみやすい日本語で簡潔に答えてください。",
  "aichatRandomTalkEnabled": false,
  "aichatRandomTalkProbability": 0.01,
  "aichatRandomTalkIntervalMinutes": 720,
  "aichatGroundingWithGoogleSearchAlwaysEnabled": false
}
```

ランダム AI 返信はローカル TL の最新30件から候補を選び、確率と好感度（7以上）などの条件を満たすと返信します。語彙学習の TL 設定は適用されません。`ggg` を含む質問では Google 検索の利用を試みます。利用条件や料金は [Gemini API の料金表](https://ai.google.dev/gemini-api/docs/pricing) を確認してください。

AI 会話では、入力のほか会話履歴、添付ファイル、引用内容などが外部 API に送られる場合があります。運用前に利用者に取り扱いを案内してください。

### 日付変更のお知らせ

毎日午前0時（日本時間）に公開範囲「パブリック」で投稿します。当日を含めて数えるため、大みそかは残り1日です。午前0時台の最初の1分を過ぎて起動した場合、過去のお知らせは投稿しません。初期設定は有効です。停止するには `config.json` で `"timeSignalEnabled": false` を指定して再起動してください。

[kakurega-dev/aira の time-signal](https://github.com/kakurega-dev/aira/tree/c30f46fb2ef45e73938390acc964d95bca5d11da/src/modules/time-signal)（MIT）を参考に実装しました。

### 今日の夕飯

初期状態では無効です。次の例では日本時間の毎日16時30分から、1日1回の公開投稿を試みます。

```json
{
  "dinnerEnabled": true,
  "dinnerHour": 16,
  "dinnerMinute": 30,
  "dinnerWithImage": true,
  "dinnerVisibility": "public",
  "dinnerAvoidDuplicateDays": 90
}
```

> 今日の夕飯こちらをいかがでしょうか？♡
>
> 🍳 **ポークリブのボルシチ（ポーランド）**
>
> 材料・作り方・藍のひとこと
>
> #今日の夕飯 #藍ちゃんレシピ
>
> 出典：[www.bbcgoodfood.com](https://www.bbcgoodfood.com/recipes/pork-rib-bortsch) ｜ [TheMealDB](https://www.themealdb.com/meal/53306)

- [TheMealDB](https://www.themealdb.com/) から料理を抽選し、朝食・前菜・付け合わせ・デザートと、指定期間内に選んだ料理を除外します。
- 写真を取得できない場合は本文だけを投稿します。末尾のリンクはプレビューを抑える MFM `?[表示名](URL)` です。元レシピの URL がない場合は TheMealDB の料理ページを出典にします。
- 公開範囲は `public`、`home`、`followers` から選べます。取得や翻訳に失敗した場合は開始から2時間以内に約5分間隔で再試行します。投稿の成否が不明なときは二重投稿防止のため、その日の再送を控えます。

### TL から言葉を覚えて思い出す

`keywordEnabled` で機能全体を切り替えます。[example.json](example.json) の `keyword` 内で、学習元、抽選、文字数、禁止語、公開範囲などを設定できます。学習元は HTL・LTL・STL・GTL の4種類です。学習にも思い出しにも Gemini は使いません。

次の例ではホーム TL の公開投稿から1時間ごとに学習し、24時間以上前に覚えた言葉を2時間ごとに25%の確率で思い出します。上限は日本時間で1日2件です。

```json
{
  "keywordEnabled": true,
  "keyword": {
    "timeline": "HTL",
    "publicOnly": true,
    "intervalMinutes": 60,
    "limit": 30,
    "recallEnabled": true,
    "recallIntervalMinutes": 120,
    "recallProbability": 0.25,
    "recallMaxPerDay": 2,
    "recallMinAgeHours": 24,
    "recallCooldownDays": 30
  }
}
```

> 東京スカイツリー……以前どこかで聞いたことがあります！

公開範囲の記録がない旧データは、個別に許可した言葉だけが再利用されます。禁止語、許可リスト、テンプレートの書式は [語彙学習の設定ガイド](KEYWORD.md) を参照してください。

### ランダム投稿のセリフを変更する

`notingEnabled` を有効にすると、10分ごとに4%の確率で定型文またはアイテム名を使った文を投稿します。次のファイルは任意です。

| ファイル | 内容 |
|---|---|
| `private/notes.json` | ランダム投稿の全文 |
| `private/itemPrefixes.json` | アイテム名の接頭語 |
| `private/items.json` | アイテムの名詞。占いやアンケートなどでも使用 |

例えば `private/notes.json` に次のように保存します。

```json
[
  "おはようございます！",
  "そろそろお茶にしませんか？"
]
```

各ファイルは UTF-8 の空でない文字列配列です。対応する標準リスト全体を置き換えます。ファイルがない場合や読み込みに失敗した場合は標準のリストを使います。変更後は再起動だけで反映できます。

## Docker Compose で運用する場合

`config.json`、`font.ttf`、`data/` を用意し、`memoryDir` は `data` に設定します。MeCab を使う場合はコンテナ内のパスを指定してください。使わない場合は [docker-compose.yml](docker-compose.yml) の `enable_mecab` を `0`、設定の `keywordEnabled` を `false` にします。

独自のセリフや禁止語を使う場合は、既存の `services.app.volumes` に次の行を追加します。

```yaml
      - './private:/ai/private:ro'
```

```sh
docker compose build
docker compose up -d
docker compose logs -f app
```

## バックアップと公開前の確認

`config.json`、`private/`、`memoryDir` 配下の `memory.json` と `.dinner/` は Git 管理外です。移行前に別途バックアップし、アクセス権を制限してください。独自のバックアップやログをリポジトリ内に置く場合は、コミット対象に含まれていないか確認してください。

```sh
git status --short
git diff --cached --stat
```

## ライセンス

[MIT](LICENSE) · オリジナルは [syuilo/ai](https://github.com/syuilo/ai) です。
