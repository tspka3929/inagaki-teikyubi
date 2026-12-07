# 定休日のお知らせ作成

稲垣商店・焼肉 アンドリュウの「定休日のお知らせ」（A4縦のPDF）を作り、
ホームページ（[inagaki-homepage](https://github.com/tspka3929/inagaki-homepage)）の所定フォルダに置く画面です。

**開くURL： https://tspka3929.github.io/inagaki-teikyubi/**

PC・スマホのどちらからでも、このURLを開くだけで使えます（インストールや起動の操作は不要）。
スマホは「ホーム画面に追加」すると、アイコンから開けます。

## 使い方
1. 店舗・年月を選ぶ（最初は **来月**）
2. カレンダーで定休日を **タップ**（取り消しは **ダブルタップ**）
3. プレビューを確認。気に入らなければ **「もう一度考えて」**（イラストと枠のデザインが変わる。「前の案」で戻れる）
4. **「この内容で確定して配置」** を押す → ホームページに公開されます（反映まで1〜2分）

## 置き場所
`inagaki-homepage` の `shops/teikyubi/<店舗>/<年>-<月>.pdf`
- 稲垣商店: `shops/teikyubi/inagaki-shoten/`
- 焼肉 アンドリュウ: `shops/teikyubi/and-ryu/`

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
- `js/github.js` ホームページへの書き込み
- `js/config.js` 店舗名・電話番号・置き場所
- `fonts/ipag.ttf` IPAゴシック（ライセンスは `fonts/IPA-LICENSE.txt`）

PDFの作成には [pdf-lib](https://pdf-lib.js.org/) と [@pdf-lib/fontkit](https://github.com/Hopding/fontkit) を使っています。
