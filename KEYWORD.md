# TLの語彙学習と思い出し投稿

config.json の keywordEnabled が全体のスイッチです。keyword 内の設定例は example.json を参照してください。設定を変更したら Bot を再起動します。学習と思い出しは独立した抽選で、各回最大1件です。Gemini は使いません。

|設定|意味|
|---|---|
|timeline|HTL ホーム、LTL ローカル、STL ソーシャル、GTL グローバル。サーバー側の利用制限に従います。|
|intervalMinutes / limit|学習の間隔（1～35000分）と取得件数（1～100件）|
|learnProbability|各回の実行確率。0～1で指定し、0なら新規学習を休止します。|
|publicOnly|true は公開だけ。false はホーム公開も対象にし、その単語の学習通知は最大でもホーム公開です。フォロワー限定、ダイレクト、ローカル限定、CW、自分の投稿は常に除外します。|
|excludeBots / excludeReplies / excludeRenotes|Bot、返信、引用をそれぞれ除外します。|
|excludePeople / stripLinks|MeCab の人名分類を除外し、解析前にURL・メンション・ハッシュタグを除去します。誤分類や取りこぼしはあり得ます。|
|minLength / maxLength|対象の文字数（1～100）。思い出しにも適用します。|
|redraw / preferLong|既知語を先に除外して抽選する設定と、長い候補を優先する設定です。|
|announce / visibility|学習時の投稿有無と公開範囲。false なら記録だけ行います。思い出しは別に制御します。|
|recallEnabled / recallVisibility|思い出しの有効化と公開範囲。公開範囲はどちらも public、home、followers から選べます。|
|recallIntervalMinutes / recallProbability|思い出しの抽選間隔（1～35000分）と確率（0～1）。学習と重ならないよう起動から30秒ずらします。|
|recallMaxPerDay|思い出しの1日上限（1～1440件、日本時間で日付を判定）|
|recallMinAgeHours / recallCooldownDays|学習からの最低経過時間と同じ単語の再使用までの日数。0で待機なし。|
|blacklistFile / approvedFile / templatesFile|private/ 内のJSONファイル名。空文字はそれぞれ禁止語なし、過去語の許可なし、標準テンプレート。|

## 非公開リスト

ファイル名には半角英数字、ハイフン、下線と拡張子 .json を使います。UTF-8で保存してください。指定ファイルは各回の開始時に再読込します。不正ならその回を中止します。起動時に不正だった場合は修正後に再起動してください。

- keywordBlacklist.json に禁止語を文字列配列で記載します。例は `["除外語","じょがいご"]`。表記と読みを正規化して部分一致で除外します。過去の投稿は削除しません。
- keywordApproved.json は公開範囲の記録がない旧データのうち、確認済みの語だけを完全一致で許可します。例は `["東京スカイツリー"]`。既存の記録にない語は追加されません。ホーム公開由来の新しい語は許可できません。
- keywordTemplates.json の例を以下に示します。各配列から1件を抽選します。{word} は必須です。{reading} は読みがない場合に単語そのものを使います。

```json
{
  "learned": ["({word}..... {reading}..... 覚えました)"],
  "recalled": ["{word}……以前どこかで聞いたことがあります！", "今日はなんだか、{word}のことが気になります……"]
}
```

履歴と日次カウントは memory.json に保存します。private/ と一緒に非公開でバックアップしてください。テストはビルド後に node keyword.test.mjs で実行できます。設定済みの MeCab と NEologd を使い、Misskey には送信しません。
