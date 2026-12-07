// 描画のしくみ（PDF用とプレビュー画面用で、同じ描き方を使う）
// 座標はPDFと同じ「左下が原点・上が＋」。単位はポイント（A4 = 595.3 × 841.9）。

export const A4 = [595.2755905511812, 841.8897637795277];
export const BLACK = [0, 0, 0];
export const WHITE = [1, 1, 1];
const K = 0.5522847498307936; // 円を4本の曲線で近似するときの係数

export function color(c) {
  if (Array.isArray(c)) return c;
  const n = parseInt(c.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// ---------------------------------------------------------------- 文字幅（フォントの寸法から計算）
export class Metrics {
  constructor(fkFont) { this.f = fkFont; this.cache = new Map(); }
  adv(ch) {
    let w = this.cache.get(ch);
    if (w === undefined) {
      const run = this.f.layout(ch);
      w = run.glyphs.reduce((a, g) => a + g.advanceWidth, 0) / this.f.unitsPerEm;
      this.cache.set(ch, w);
    }
    return w;
  }
  // 1文字の輪郭（フォントの単位、上が＋）を PDF の図形命令 [m/l/c/h, ...数値] の並びで返す
  outline(ch) {
    if (!this.paths) this.paths = new Map();
    let ops = this.paths.get(ch);
    if (ops === undefined) {
      ops = [];
      let x0 = 0, y0 = 0;
      for (const g of this.f.layout(ch).glyphs) {
        for (const { command, args } of g.path.commands) {
          if (command === "moveTo") { ops.push(["m", ...args]); [x0, y0] = args; }
          else if (command === "lineTo") { ops.push(["l", ...args]); [x0, y0] = args; }
          else if (command === "quadraticCurveTo") {
            const [qx, qy, x, y] = args;
            ops.push(["c", x0 + 2 / 3 * (qx - x0), y0 + 2 / 3 * (qy - y0), x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), x, y]);
            x0 = x; y0 = y;
          } else if (command === "bezierCurveTo") { ops.push(["c", ...args]); [x0, y0] = args.slice(4); }
          else if (command === "closePath") ops.push(["h"]);
        }
      }
      this.paths.set(ch, ops);
    }
    return ops;
  }
  width(s, size, space = 0) {
    const chars = [...s];
    return chars.reduce((a, ch) => a + this.adv(ch) * size, 0) + space * Math.max(chars.length - 1, 0);
  }
}

// ---------------------------------------------------------------- 描画の命令（reportlab の canvas と同じ使い方）
class Path {
  constructor() { this.segs = []; }
  moveTo(x, y) { this.segs.push(["m", x, y]); return this; }
  lineTo(x, y) { this.segs.push(["l", x, y]); return this; }
  curveTo(x1, y1, x2, y2, x3, y3) { this.segs.push(["c", x1, y1, x2, y2, x3, y3]); return this; }
  close() { this.segs.push(["h"]); return this; }
}

// 円弧を曲線で表す（角度は度、反時計回り）
function arcSegs(cx, cy, rx, ry, start, extent) {
  const n = Math.max(1, Math.ceil(Math.abs(extent) / 90));
  const step = (extent / n) * Math.PI / 180;
  let a = start * Math.PI / 180;
  const segs = [];
  const p0 = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const b = a + step, t = (4 / 3) * Math.tan(step / 4);
    segs.push(["c",
      cx + rx * (Math.cos(a) - t * Math.sin(a)), cy + ry * (Math.sin(a) + t * Math.cos(a)),
      cx + rx * (Math.cos(b) + t * Math.sin(b)), cy + ry * (Math.sin(b) - t * Math.cos(b)),
      cx + rx * Math.cos(b), cy + ry * Math.sin(b)]);
    a = b;
  }
  return { p0, segs };
}

export class Canvas {
  // metrics: 1つの Metrics、または { head: 見出し用, body: 本文用 }
  constructor(sink, metrics) {
    this.s = sink;
    this.fonts = metrics instanceof Metrics || !metrics ? { head: metrics, body: metrics } : metrics;
  }
  get m() { return this.fonts.body; }
  width(s, size, space = 0, role = "body") { return this.fonts[role].width(s, size, space); }
  saveState() { this.s.save(); }
  restoreState() { this.s.restore(); }
  translate(x, y) { this.s.cm(1, 0, 0, 1, x, y); }
  scale(a, b) { this.s.cm(a, 0, 0, b, 0, 0); }
  rotate(deg) {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    this.s.cm(c, s, -s, c, 0, 0);
  }
  setFillColor(c) { this.s.fill(color(c)); }
  setStrokeColor(c) { this.s.stroke(color(c)); }
  setLineWidth(w) { this.s.lineWidth(w); }
  setLineCap(n) { this.s.lineCap(n); }
  setDash(on, off) { this.s.dash(on === undefined ? [] : [on, off === undefined ? on : off]); }
  beginPath() { return new Path(); }
  drawPath(p, stroke = 1, fill = 0) { this.s.path(p.segs); this.s.paint(!!fill, !!stroke); }
  line(x1, y1, x2, y2) { this.drawPath(new Path().moveTo(x1, y1).lineTo(x2, y2), 1, 0); }
  rect(x, y, w, h, stroke = 1, fill = 0) {
    this.drawPath(new Path().moveTo(x, y).lineTo(x + w, y).lineTo(x + w, y + h).lineTo(x, y + h).close(), stroke, fill);
  }
  roundRect(x, y, w, h, r, stroke = 1, fill = 0) {
    r = Math.min(r, w / 2, h / 2);
    const k = r * K, p = new Path();
    p.moveTo(x + r, y).lineTo(x + w - r, y).curveTo(x + w - r + k, y, x + w, y + r - k, x + w, y + r)
      .lineTo(x + w, y + h - r).curveTo(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)
      .lineTo(x + r, y + h).curveTo(x + r - k, y + h, x, y + h - r + k, x, y + h - r)
      .lineTo(x, y + r).curveTo(x, y + r - k, x + r - k, y, x + r, y).close();
    this.drawPath(p, stroke, fill);
  }
  ellipse(x1, y1, x2, y2, stroke = 1, fill = 0) {
    const { p0, segs } = arcSegs((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 360);
    const p = new Path(); p.moveTo(...p0); p.segs.push(...segs); p.close();
    this.drawPath(p, stroke, fill);
  }
  circle(x, y, r, stroke = 1, fill = 0) { this.ellipse(x - r, y - r, x + r, y + r, stroke, fill); }
  wedge(x1, y1, x2, y2, start, extent, stroke = 1, fill = 0) {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const { p0, segs } = arcSegs(cx, cy, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, start, extent);
    const p = new Path(); p.moveTo(cx, cy).lineTo(...p0); p.segs.push(...segs); p.close();
    this.drawPath(p, stroke, fill);
  }
  // 文字（左端 x・ベースライン y）。mode 0=塗り、2=塗り＋縁取り（太字）
  // role: "head"（見出し）か "body"（本文）
  text(x, y, s, size, space, mode, role = "body") { this.s.text(x, y, s, size, space, mode, this.fonts[role], role); }
}

// ---------------------------------------------------------------- PDF に書き出す
const num = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return (Object.is(r, -0) ? 0 : r).toString();
};

// 文字は「文字の形（輪郭）」をそのまま図形として描く。
// フォントをPDFに埋め込む方式だと、一部の文字（部品を組み合わせて作る文字）が欠けることがあるため。
export class PdfSink {
  constructor(PDFLib, page) {
    this.P = PDFLib; this.page = page; this.ops = [];
  }
  op(name, args = []) { this.ops.push(this.P.PDFOperator.of(name, args)); }
  save() { this.op("q"); }
  restore() { this.op("Q"); }
  cm(a, b, c, d, e, f) { this.op("cm", [a, b, c, d, e, f].map(num)); }
  fill(rgb) { this.op("rg", rgb.map(num)); }
  stroke(rgb) { this.op("RG", rgb.map(num)); }
  lineWidth(w) { this.op("w", [num(w)]); }
  lineCap(n) { this.op("J", [String(n)]); }
  dash(arr) { this.op("d", ["[" + arr.map(num).join(" ") + "]", "0"]); }
  path(segs) {
    for (const s of segs) {
      if (s[0] === "h") this.op("h");
      else this.op(s[0], s.slice(1).map(num));
    }
  }
  paint(fill, stroke) { this.op(fill && stroke ? "B*" : fill ? "f*" : stroke ? "S" : "n"); }
  text(x, y, s, size, space, mode, metrics) {
    const upm = metrics.f.unitsPerEm, k = size / upm;
    let dx = 0;
    for (const ch of s) {
      const g = metrics.outline(ch);
      if (g.length) {
        this.op("q");
        this.cm(k, 0, 0, k, x + dx, y);
        for (const [c, ...a] of g) this.op(c, a.map(num));
        if (mode === 2) { this.op("w", [num(upm * 0.035)]); this.op("B"); } else this.op("f");
        this.op("Q");
      }
      dx += metrics.adv(ch) * size + space;
    }
  }
  flush() { this.page.pushOperators(...this.ops); this.ops = []; }
}

// ---------------------------------------------------------------- プレビュー画面（canvas）に描く
export class CanvasSink {
  // family: 文字の種類の名前1つ、または { head: 見出し用, body: 本文用 }
  constructor(ctx, pxPerPt, family) {
    this.c = ctx;
    this.family = typeof family === "string" ? { head: family, body: family } : family;
    ctx.setTransform(pxPerPt, 0, 0, -pxPerPt, 0, A4[1] * pxPerPt);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, A4[0], A4[1]);
    ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineWidth = 1; ctx.lineCap = "butt"; ctx.setLineDash([]);
  }
  css(rgb) { return `rgb(${rgb.map((v) => Math.round(v * 255)).join(",")})`; }
  save() { this.c.save(); }
  restore() { this.c.restore(); }
  cm(a, b, c, d, e, f) { this.c.transform(a, b, c, d, e, f); }
  fill(rgb) { this.c.fillStyle = this.css(rgb); }
  stroke(rgb) { this.c.strokeStyle = this.css(rgb); }
  lineWidth(w) { this.c.lineWidth = w; }
  lineCap(n) { this.c.lineCap = ["butt", "round", "square"][n] || "butt"; }
  dash(arr) { this.c.setLineDash(arr); }
  path(segs) {
    const c = this.c;
    c.beginPath();
    for (const s of segs) {
      if (s[0] === "m") c.moveTo(s[1], s[2]);
      else if (s[0] === "l") c.lineTo(s[1], s[2]);
      else if (s[0] === "c") c.bezierCurveTo(s[1], s[2], s[3], s[4], s[5], s[6]);
      else c.closePath();
    }
  }
  paint(fill, stroke) {
    if (fill) this.c.fill("evenodd");
    if (stroke) this.c.stroke();
  }
  text(x, y, s, size, space, mode, metrics, role = "body") {
    const c = this.c;
    c.save();
    c.translate(x, y); c.scale(1, -1);
    c.font = `${size}px "${this.family[role]}"`;
    c.textBaseline = "alphabetic";
    let dx = 0;
    for (const ch of s) {
      c.fillText(ch, dx, 0);
      if (mode === 2) c.strokeText(ch, dx, 0);
      dx += metrics.adv(ch) * size + space;
    }
    c.restore();
  }
  flush() {}
}
