// 定休日のお知らせ（A4縦・文字はモノクロ・ワンポイントだけカラー）を描く
import { A4, BLACK, WHITE } from "./draw.js?v=3";
import { MOTIFS, MONTH_MOTIFS } from "./motifs.js";

const [W, H] = A4;
const WD = "日月火水木金土";
export const LAYOUT_NAMES = ["シンプル枠", "二重枠＋帯タイトル", "上下ライン＋囲み日付"];

export const weekday = (y, m, d) => WD[new Date(y, m - 1, d).getDay()];

// 連続する日は1行にまとめる（例: 17日（火）、18日（水））
export function dateLines(y, m, days, perLine = 2) {
  days = [...new Set(days)].sort((a, b) => a - b);
  const runs = []; let cur = [];
  for (const d of days) {
    if (cur.length && d === cur[cur.length - 1] + 1) cur.push(d);
    else { if (cur.length) runs.push(cur); cur = [d]; }
  }
  if (cur.length) runs.push(cur);
  const lines = [];
  for (const run of runs) {
    for (let i = 0; i < run.length; i += perLine) {
      lines.push(run.slice(i, i + perLine).map((d) => `${d}日（${weekday(y, m, d)}）`).join("、"));
    }
  }
  return lines;
}

export function motifFor(month, variant) {
  const names = MONTH_MOTIFS[month];
  return names[variant % names.length];
}
export function layoutFor(month, variant) {
  const n = MONTH_MOTIFS[month].length;
  return (variant + Math.floor(variant / n)) % 3;
}
export function describe(month, variant) {
  return { motif: MOTIFS[motifFor(month, variant)][0], layout: LAYOUT_NAMES[layoutFor(month, variant)] };
}

class Pen {
  constructor(c) { this.c = c; }
  width(s, size, space = 0, role = "body") { return this.c.width(s, size, space, role); }
  // role: "head"＝見出し用の文字、"body"＝本文用の文字
  // 太字の文字を使うときは輪郭で太らせない（c.fauxBold === false）
  text(cx, y, s, size, space = 0, bold = true, color = BLACK, role = "body") {
    const c = this.c;
    const w = this.width(s, size, space, role);
    const faux = bold && c.fauxBold !== false;
    c.setFillColor(color);
    if (faux) { c.setStrokeColor(color); c.setLineWidth(size * 0.035); }
    c.text(cx - w / 2, y, s, size, space, faux ? 2 : 0, role);
    return w;
  }
  dashed(y, x1 = 75, x2 = null) {
    const c = this.c;
    c.setStrokeColor(BLACK); c.setLineWidth(1); c.setDash(3, 3);
    c.line(x1, y, x2 || W - 75, y);
    c.setDash();
  }
  illustration(key, cx, yBottom, height) {
    const c = this.c, k = height / 140.0;
    c.saveState(); c.translate(cx, yBottom); c.scale(k, k);
    MOTIFS[key][1](c);
    c.restoreState();
  }
}

function fitSize(pen, lines, size, maxW, space, role = "body") {
  const widest = lines.length ? Math.max(...lines.map((s) => pen.width(s, size, space, role))) : 0;
  return widest <= maxW ? size : size * maxW / widest;
}

// opts: year, month, days, name, tel, tel_note, note
export function render(c, opts, variant = 0) {
  const y = opts.year, m = opts.month;
  const days = [...new Set(opts.days)].sort((a, b) => a - b);
  const name = opts.name || "", tel = opts.tel || "", telNote = opts.tel_note || "";
  const noteLines = (opts.note || "").split(/\r?\n/).filter((s) => s.trim()).slice(0, 3);
  const lay = layoutFor(m, variant);
  const motif = motifFor(m, variant);
  const pen = new Pen(c);
  const cx = W / 2;
  let top, bottom;

  // --- 枠
  if (lay === 0) {
    c.setStrokeColor(BLACK); c.setLineWidth(1.5); c.rect(30, 34, W - 60, H - 64);
    top = H - 30; bottom = 34;
  } else if (lay === 1) {
    c.setStrokeColor(BLACK); c.setLineWidth(4); c.rect(26, 30, W - 52, H - 56);
    c.setLineWidth(0.8); c.rect(36, 40, W - 72, H - 76);
    top = H - 40; bottom = 40;
  } else {
    c.setFillColor(BLACK);
    c.rect(30, H - 52, W - 60, 14, 0, 1);
    c.rect(30, 40, W - 60, 14, 0, 1);
    top = H - 52; bottom = 54;
  }

  const lines = dateLines(y, m, days);
  const n = Math.max(lines.length, 1);

  // --- ブロックの高さ（s=1 のとき）
  const blocks = [["header", 34], ["title", 74], ["illus", 150], ["sep", 30],
    ["dates", n * 40 + 52 + (lay === 2 ? 14 : 0)], ["sep", 30]];
  if (noteLines.length) blocks.push(["note", 40 + 34 * noteLines.length + 20]);
  blocks.push(["shop", 66]);
  if (tel) blocks.push(["tel", 30 + (telNote ? 26 : 0)]);

  const avail = top - bottom - 44;
  const base = blocks.reduce((a, [, h]) => a + h, 0);
  const s = Math.min(1.0, avail / base);
  const extra = s < 1 ? 0 : Math.min((avail - base) / blocks.length, 26);
  let yCur = top - 22;
  const maxW = W - 150;
  const dateSize = lines.length ? fitSize(pen, lines, 26 * s, maxW, 2, "head") : 26 * s;

  for (const [kind, h0] of blocks) {
    const h = h0 * s + extra, y0 = yCur, mid = y0 - h / 2;

    if (kind === "header") {
      pen.text(cx, y0 - h * 0.62, "― お知らせ ―", 15 * s, 3);

    } else if (kind === "title") {
      const title = `${m}月定休日`, size = 46 * s;
      if (lay === 1) {
        const bw = pen.width(title, size, 5, "head") + 70 * s;
        c.setFillColor(BLACK);
        c.roundRect(cx - bw / 2, y0 - h + 6 * s, bw, h - 12 * s, 12, 0, 1);
        pen.text(cx, mid - size * 0.34, title, size, 5, true, WHITE, "head");
      } else {
        pen.text(cx, mid - size * 0.2, title, size, 5, true, BLACK, "head");
        c.setStrokeColor(BLACK);
        c.setLineWidth(lay === 0 ? 2.2 : 1.2);
        const half = 175 * s + 20;
        c.line(cx - half, y0 - h + 8 * s, cx + half, y0 - h + 8 * s);
      }

    } else if (kind === "illus") {
      pen.illustration(motif, cx, y0 - h + 7 * s, Math.max(h - 14 * s, 40));

    } else if (kind === "sep") {
      if (lay === 0) pen.dashed(mid);
      else if (lay === 1) {
        c.setStrokeColor(BLACK); c.setLineWidth(1.2); c.line(75, mid, W - 75, mid);
        c.setLineWidth(0.5); c.line(75, mid - 3, W - 75, mid - 3);
      } // lay === 2 は線なし（囲みで区切る）

    } else if (kind === "dates") {
      if (lay === 2) {
        c.setStrokeColor(BLACK); c.setLineWidth(2.5);
        c.roundRect(70, y0 - h + 4 * s, W - 140, h - 8 * s, 14);
      }
      const step = 40 * s + extra * 0.1;
      const innerTop = y0 - (lay === 2 ? 14 * s : 4 * s);
      let yy = innerTop - 26 * s;
      for (const line of (lines.length ? lines : ["（日付が選ばれていません）"])) {
        pen.text(cx, yy, line, dateSize, 2, true, BLACK, "head");
        yy -= step;
      }
      pen.text(cx, yy - 2 * s, "お休みさせて頂きます。", 22 * s, 2);

    } else if (kind === "note") {
      const bw = W - 170;
      c.setStrokeColor(BLACK); c.setLineWidth(2);
      c.roundRect(cx - bw / 2, y0 - h + 10 * s, bw, h - 20 * s, 10);
      const size = fitSize(pen, noteLines, 28 * s, bw - 36, 2);
      let yy = y0 - 10 * s - (h - 20 * s) / 2 + (noteLines.length - 1) * 17 * s - size * 0.32;
      for (const line of noteLines) { pen.text(cx, yy, line, size, 2); yy -= 34 * s; }

    } else if (kind === "shop") {
      const size = fitSize(pen, [name], 40 * s, W - 140, 6, "head");
      pen.text(cx, y0 - h * 0.7, name, size, 6, true, BLACK, "head");

    } else if (kind === "tel") {
      pen.text(cx, y0 - 22 * s, `TEL：${tel}`, 17 * s, 2);
      if (telNote) pen.text(cx, y0 - 22 * s - 24 * s, `（${telNote}）`, 12 * s, 1, false);
    }
    yCur -= h;
  }
  pen.text(cx, lay !== 2 ? 20 : 24, `${name} ${m}月定休日のお知らせ`, 8, 0, false);
}
