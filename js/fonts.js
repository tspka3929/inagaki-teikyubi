// 選べる文字（フォント）の組み合わせ
// どれも SIL Open Font License（無料・商用利用やPDFへの埋め込み可）。
// Google Fonts の公開元（GitHub の google/fonts）から、選んだときに読み込みます。
// 版を固定しているので、公開元が更新されても形は変わりません。
const BASE = "https://raw.githubusercontent.com/google/fonts/4662aa00aa3cbe69de11428b65ead922c2ab9683/ofl/";

export const FONT_FILES = {
  zenMaruBlack: "zenmarugothic/ZenMaruGothic-Black.ttf",
  zenMaruBold: "zenmarugothic/ZenMaruGothic-Bold.ttf",
  roundedXBold: "mplusrounded1c/MPLUSRounded1c-ExtraBold.ttf",
  roundedMedium: "mplusrounded1c/MPLUSRounded1c-Medium.ttf",
  shipporiXBold: "shipporiminchob1/ShipporiMinchoB1-ExtraBold.ttf",
  zenKakuMedium: "zenkakugothicnew/ZenKakuGothicNew-Medium.ttf",
  zenKakuBold: "zenkakugothicnew/ZenKakuGothicNew-Bold.ttf",
  dela: "delagothicone/DelaGothicOne-Regular.ttf",
  klee: "kleeone/KleeOne-SemiBold.ttf",
  oldMinchoBlack: "zenoldmincho/ZenOldMincho-Black.ttf",
  oldMinchoBold: "zenoldmincho/ZenOldMincho-Bold.ttf",
};
export const fontUrl = (key) => BASE + FONT_FILES[key];

// head＝見出し（○月定休日・日付・店名）、body＝本文（それ以外）
export const FONT_SETS = [
  { id: "A", label: "A．やさしい丸ゴシック", head: "zenMaruBlack", body: "zenMaruBold" },
  { id: "B", label: "B．ぽってり丸文字", head: "roundedXBold", body: "roundedMedium" },
  { id: "C", label: "C．上品な明朝＋ゴシック", head: "shipporiXBold", body: "zenKakuMedium" },
  { id: "D", label: "D．力強い極太", head: "dela", body: "zenKakuBold" },
  { id: "E", label: "E．手書き風", head: "klee", body: "zenMaruBold" },
  { id: "F", label: "F．老舗の明朝", head: "oldMinchoBlack", body: "oldMinchoBold" },
];
export const DEFAULT_FONT_SET = "A";
