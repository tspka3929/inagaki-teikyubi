# 定休日のお知らせ作成

稲垣商店・焼肉 アンドリュウの「定休日のお知らせ」（A4縦のPDF）を作り、
ホームページ（[inagaki-homepage](https://github.com/tspka3929/inagaki-homepage)）の所定フォルダに置く画面です。

**開くURL： https://tspka3929.github.io/inagaki-teikyubi/**

PC・スマホのどちらからでも、このURLを開くだけで使えます（インストールや起動の操作は不要）。
スマホは「ホーム画面に追加」すると、アイコンから開けます。

## 使い方
1. 店舗・年月を選ぶ（最初は **来月**）
2. カレンダーで定休日を **タップ**（取り消しは **もう一度タップ**）
3. 「文字」で文字の雰囲気を選ぶ（A〜F。店ごとに、最後に選んだものを覚えます）
4. プレビューを確認。気に入らなければ **「もう一度考えて」**（イラストと枠のデザインが変わる。「前の案」で戻れる）
5. **「この内容で確定して配置」** を押す → ホームページに公開されます（反映まで1〜2分）

## 置き場所
`inagaki-homepage` の `shops/teikyubi/<店舗>/<年>-<月>.pdf`
- 稲垣商店: `shops/teikyubi/inagaki-shoten/`
- 焼肉 アンドリュウ: `shops/teikyubi/and-ryu/`

PDFと一緒に、同じ内容の画像（`<年>-<月>.png`）と、作った内容（`<年>-<月>.json`：定休日・追記・文字・デザイン案など）も置きます。3つは1回の記録（コミット）にまとめて入ります。
①で店舗・年月を選んだとき、その月の内容ファイルがあれば、作った内容を画面に戻して表示します（内容ファイルがない以前のPDFは、作り直すと読み込めるようになります）。ホームページでは、ボタンを押すとこの画像を写真の拡大表示と同じように重ねて表示します（画像の下から「PDFで開く」こともできます）。

同じ年月をもう一度確定すると上書きされます。
ホームページの「今月の定休日」「来月の定休日」は、この場所にあるPDFを表示します。

## 確定できる端末（鍵）
確定（ホームページへの書き込み）には、GitHubの「鍵（Fine-grained personal access token）」が必要です。
鍵は、書き換えてよい端末のブラウザにだけ保存されます（画面の「⑤ この端末で確定できるようにする」から登録）。
鍵がない端末でも、作成とPDFの確認まではできます。

鍵の作り方:
1. GitHub にログインし、Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → **Generate new token**
2. Repository access：**Only select repositories** → **inagaki-homepage**
3. Permissions：**Contents** を **Read and write**
4. 有効期限を決めて作成し、表示された `github_pat_…` を画面⑤に貼って「確かめて登録」

期限が切れたら、同じ手順で作り直して登録し直してください。端末をなくしたときは、GitHub でその鍵を削除すれば使えなくなります。

## ファイル
- `index.html` 画面
- `js/app.js` 画面の動き
- `js/generator.js` お知らせの組版（デザイン3種）
- `js/motifs.js` 季節のイラスト（月ごとに複数）
- `js/draw.js` 描画（PDF用とプレビュー用）
- `js/fonts.js` 選べる文字（A〜F）と読み込み先
- `js/github.js` ホームページへの書き込み
- `js/config.js` 店舗名・電話番号・置き場所
- `fonts/ipag.ttf` IPAゴシック（以前の文字。今は使っていません）

## 文字（フォント）
A〜F の文字は、どれも SIL Open Font License（無料・商用利用やPDFへの埋め込み可）です。
Google Fonts の公開元（GitHub の google/fonts、版を固定）から、選んだときに読み込みます。
初めて選んだときは数MB〜15MBほど読み込むため、少し時間がかかります（2回目からは速くなります）。

| 案 | 見出し（○月定休日・日付・店名） | 本文 |
|---|---|---|
| A．やさしい丸ゴシック | Zen Maru Gothic Black | Zen Maru Gothic Bold |
| B．ぽってり丸文字 | M PLUS Rounded 1c ExtraBold | M PLUS Rounded 1c Medium |
| C．上品な明朝＋ゴシック | Shippori Mincho B1 ExtraBold | Zen Kaku Gothic New Medium |
| D．力強い極太 | Dela Gothic One | Zen Kaku Gothic New Bold |
| E．手書き風 | Klee One SemiBold | Zen Maru Gothic Bold |
| F．老舗の明朝 | Zen Old Mincho Black | Zen Old Mincho Bold |

PDFの作成には [pdf-lib](https://pdf-lib.js.org/) と [@pdf-lib/fontkit](https://github.com/Hopding/fontkit) を使っています。
