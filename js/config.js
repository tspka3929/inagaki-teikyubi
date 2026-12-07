// 設定（店舗・置き場所）
// 確定したPDFは、ホームページのリポジトリの dir に「年-月.pdf」で置かれます。
// ホームページの「今月の定休日」「来月の定休日」は、この場所のPDFを表示します。
export const HOMEPAGE = {
  owner: "tspka3929",
  repo: "inagaki-homepage",
  branch: "main",
  site: "https://tspka3929.github.io/inagaki-homepage/",
};

export const SHOPS = {
  "inagaki-shoten": {
    label: "稲垣商店",
    name: "稲垣商店",
    tel: "090-6396-2498", // ホームページに載せている番号と同じ
    tel_note: "営業時間内対応",
    dir: "shops/teikyubi/inagaki-shoten",
  },
  "and-ryu": {
    label: "焼肉 アンドリュウ",
    name: "焼肉 アンドリュウ",
    tel: "090-5762-1343",
    tel_note: "営業時間内対応",
    dir: "shops/teikyubi/and-ryu",
  },
};
