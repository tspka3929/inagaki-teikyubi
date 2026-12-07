// 季節のワンポイントイラスト（カラー）
// どの関数も「原点＝中央下」「幅 ±90・高さ 0〜130」の座標に描く
const { PI, cos, sin, abs, pow } = Math;
const rad = (d) => d * PI / 180;

function _paint(c, p, fill, stroke, lw = 1) {
  if (fill) c.setFillColor(fill);
  if (stroke) { c.setStrokeColor(stroke); c.setLineWidth(lw); }
  c.drawPath(p, stroke ? 1 : 0, fill ? 1 : 0);
}
function _poly(c, pts, fill, stroke, lw = 1) {
  const p = c.beginPath();
  p.moveTo(...pts[0]);
  for (const q of pts.slice(1)) p.lineTo(...q);
  p.close();
  _paint(c, p, fill, stroke, lw);
}
function _circ(c, x, y, r, fill, stroke, lw = 1) {
  if (fill) c.setFillColor(fill);
  if (stroke) { c.setStrokeColor(stroke); c.setLineWidth(lw); }
  if (!fill && !stroke) return;
  c.circle(x, y, r, stroke ? 1 : 0, fill ? 1 : 0);
}
function _ell(c, x, y, rx, ry, fill, stroke, lw = 1) {
  if (fill) c.setFillColor(fill);
  if (stroke) { c.setStrokeColor(stroke); c.setLineWidth(lw); }
  c.ellipse(x - rx, y - ry, x + rx, y + ry, stroke ? 1 : 0, fill ? 1 : 0);
}
function _line(c, x1, y1, x2, y2, col, lw = 1, cap = 1) {
  c.setStrokeColor(col); c.setLineWidth(lw); c.setLineCap(cap);
  c.line(x1, y1, x2, y2);
}
function _star(c, x, y, R, r, fill, n = 5, rot = 90) {
  const pts = [];
  for (let k = 0; k < n * 2; k++) {
    const a = rad(rot) + k * PI / n, rr = k % 2 === 0 ? R : r;
    pts.push([x + rr * cos(a), y + rr * sin(a)]);
  }
  _poly(c, pts, fill);
}
function _flower(c, x, y, r, petal, center, n = 5) {
  for (let k = 0; k < n; k++) {
    const a = rad(90 + k * 360 / n);
    _circ(c, x + r * 0.9 * cos(a), y + r * 0.9 * sin(a), r * 0.62, petal);
  }
  _circ(c, x, y, r * 0.42, center);
}
function _dots(c, pts, col = "#9ecbe8", r = 3) {
  for (const [x, y] of pts) _circ(c, x, y, r, col);
}

// ---------------------------------------------------------------- 冬
function tree(c) {
  _dots(c, [[-80, 90], [78, 100], [-62, 118], [66, 60], [-86, 50], [84, 120]]);
  c.setFillColor("#7a4a20"); c.rect(-7, 0, 14, 16, 0, 1);
  for (const [w, y, h] of [[62, 12, 44], [50, 40, 42], [38, 68, 40]]) _poly(c, [[-w, y], [w, y], [0, y + h]], "#2e8b3d");
  _star(c, 0, 112, 15, 6.5, "#f2b705");
  for (const [x, y, col] of [[-26, 26, "#d62828"], [30, 30, "#f2b705"], [-8, 52, "#d62828"],
    [16, 66, "#2a6fdb"], [-14, 84, "#f2b705"], [-42, 18, "#2a6fdb"], [46, 18, "#d62828"], [6, 36, "#2a6fdb"]]) _circ(c, x, y, 5, col);
}

function snowman(c) {
  _dots(c, [[-78, 100], [80, 90], [-64, 40], [70, 30], [-30, 126], [40, 124]]);
  _line(c, -26, 70, -62, 88, "#7a4a20", 3); _line(c, 26, 70, 60, 84, "#7a4a20", 3);
  _circ(c, 0, 32, 32, "#ffffff", "#5a7fa8", 2);
  _circ(c, 0, 76, 23, "#ffffff", "#5a7fa8", 2);
  _circ(c, 0, 112, 17, "#ffffff", "#5a7fa8", 2);
  c.setFillColor("#2b3a55"); c.rect(-16, 124, 32, 5, 0, 1);
  c.rect(-10, 128, 20, 16, 0, 1);
  c.setFillColor("#d62828"); c.rect(-18, 96, 36, 7, 0, 1);
  c.rect(8, 80, 8, 18, 0, 1);
  _circ(c, -6, 115, 2, "#222222"); _circ(c, 6, 115, 2, "#222222");
  _poly(c, [[0, 110], [14, 107], [0, 106]], "#f08a1c");
  for (const y of [80, 66]) _circ(c, 0, y === 66 ? y - 10 : y - 20, 2.6, "#222222");
  for (const y of [40, 26]) _circ(c, 0, y, 2.8, "#222222");
}

function wreath(c) {
  _circ(c, 0, 68, 42, null, "#2e8b3d", 24);
  for (let k = 0; k < 14; k++) {
    const a = rad(k * 360 / 14);
    _circ(c, 42 * cos(a), 68 + 42 * sin(a), 8, k % 2 ? "#3a9d4a" : "#24763a");
  }
  for (const a of [30, 100, 160, 250, 320]) _circ(c, 42 * cos(rad(a)), 68 + 42 * sin(rad(a)), 4.5, "#d62828");
  _poly(c, [[0, 28], [-26, 44], [-26, 12]], "#d62828");
  _poly(c, [[0, 28], [26, 44], [26, 12]], "#d62828");
  _circ(c, 0, 28, 6, "#a81818");
  _dots(c, [[-80, 100], [80, 108], [-76, 36], [78, 44]]);
}

function snowflake(c) {
  function flake(cx, cy, R, lw) {
    for (let k = 0; k < 6; k++) {
      const a = rad(k * 60 + 90);
      _line(c, cx, cy, cx + R * cos(a), cy + R * sin(a), "#5aa7d8", lw);
      for (const t of [0.55, 0.8]) {
        const bx = cx + R * t * cos(a), by = cy + R * t * sin(a);
        for (const s of [-1, 1]) {
          const b = a + s * rad(50);
          _line(c, bx, by, bx + R * 0.25 * cos(b), by + R * 0.25 * sin(b), "#5aa7d8", lw);
        }
      }
    }
  }
  flake(0, 66, 56, 3.5);
  flake(-72, 100, 18, 2); flake(74, 34, 20, 2); flake(70, 108, 12, 1.6);
}

function kagami(c) {
  c.setFillColor("#c03a2b"); c.rect(-58, 0, 116, 10, 0, 1);
  _ell(c, 0, 30, 54, 22, "#ffffff", "#9aa6b2", 2);
  _ell(c, 0, 60, 38, 17, "#ffffff", "#9aa6b2", 2);
  _circ(c, 0, 86, 14, "#f08a1c", "#d0700c", 1.5);
  _poly(c, [[-2, 98], [-18, 112], [-6, 116]], "#2e8b3d");
  _poly(c, [[2, 98], [20, 110], [8, 118]], "#3a9d4a");
  _line(c, -54, 40, -54, 10, "#d62828", 3); _line(c, 54, 40, 54, 10, "#d62828", 3);
  _dots(c, [[-76, 100], [78, 92]], "#f2b705", 4);
}

// ---------------------------------------------------------------- 春
function _branch(c, pts, col = "#7a4a20", lw = 5) {
  const p = c.beginPath();
  p.moveTo(...pts[0]);
  p.curveTo(...pts[1], ...pts[2], ...pts[3]);
  c.setStrokeColor(col); c.setLineWidth(lw); c.setLineCap(1);
  c.drawPath(p, 1, 0);
}

function ume(c) {
  _branch(c, [[-84, 12], [-40, 20], [10, 60], [78, 112]]);
  _line(c, -20, 34, 0, 8, "#7a4a20", 3);
  _line(c, 30, 76, 66, 76, "#7a4a20", 3);
  for (const [x, y, r] of [[-56, 30, 16], [-16, 46, 18], [28, 70, 17], [66, 100, 15], [60, 78, 12], [0, 12, 12]]) _flower(c, x, y, r, "#e9577f", "#f2c230");
  for (const [x, y] of [[-30, 82], [48, 40]]) _circ(c, x, y, 5, "#d63a66");
}

function sakura(c) {
  _branch(c, [[-86, 20], [-40, 10], [20, 60], [82, 104]]);
  for (const [x, y, r] of [[-58, 22, 15], [-24, 34, 17], [12, 56, 17], [46, 80, 16], [74, 106, 13], [30, 38, 12], [-6, 70, 12]]) _flower(c, x, y, r, "#f7b6c8", "#e0527a");
  for (const [x, y] of [[-40, 100], [-70, 70], [60, 24], [88, 60]]) _ell(c, x, y, 5, 3.4, "#f7b6c8");
}

function tulip(c) {
  for (const [x, h, col] of [[-44, 74, "#e03b3b"], [0, 94, "#f2b705"], [44, 70, "#ee7fb0"]]) {
    _line(c, x, 0, x, h - 14, "#2e8b3d", 4);
    _poly(c, [[x, 8], [x - 26, 52], [x - 8, 34]], "#3a9d4a");
    _poly(c, [[x, 8], [x + 26, 46], [x + 8, 30]], "#2e8b3d");
    _ell(c, x, h - 8, 15, 18, col);
    _poly(c, [[x - 15, h], [x - 10, h + 18], [x - 3, h + 4]], col);
    _poly(c, [[x - 5, h + 4], [x, h + 20], [x + 5, h + 4]], col);
    _poly(c, [[x + 15, h], [x + 10, h + 18], [x + 3, h + 4]], col);
  }
}

function koinobori(c) {
  _line(c, -66, 0, -66, 126, "#7a4a20", 5);
  _circ(c, -66, 128, 7, "#f2b705");
  for (const [y, col, L] of [[104, "#d62828", 110], [74, "#2a6fdb", 100], [46, "#2e8b3d", 92]]) {
    _ell(c, -66 + L / 2 + 6, y, L / 2, 14, col);
    _poly(c, [[-66 + L + 2, y], [-66 + L + 24, y + 13], [-66 + L + 24, y - 13]], col);
    _circ(c, -66 + 18, y + 3, 4, "#ffffff"); _circ(c, -66 + 17, y + 3, 1.8, "#222222");
    for (let k = 0; k < 4; k++) _circ(c, -66 + 46 + k * 14, y - 2, 4, "#ffffff");
  }
}

// ---------------------------------------------------------------- 梅雨・夏
function umbrella(c) {
  ["#d62828", "#ffffff", "#d62828", "#ffffff", "#d62828"].forEach((col, k) => {
    c.setFillColor(col); c.setStrokeColor("#9a1c1c"); c.setLineWidth(1.5);
    c.wedge(-60, 40, 60, 160, 36 * k, 36, 1, 1);
  });
  const p = c.beginPath(); p.moveTo(0, 100);
  p.lineTo(0, 22); p.curveTo(0, 6, 16, 6, 16, 18);
  c.setStrokeColor("#555555"); c.setLineWidth(3.5); c.setLineCap(1);
  c.drawPath(p, 1, 0);
  for (const [x, y] of [[-72, 70], [-50, 30], [70, 78], [52, 36], [84, 40], [-82, 40]]) {
    _poly(c, [[x, y + 9], [x - 4, y], [x + 4, y]], "#4aa3e0");
    _circ(c, x, y, 4, "#4aa3e0");
  }
}

function furin(c) {
  _line(c, 0, 118, 0, 100, "#d62828", 3);
  _circ(c, 0, 120, 5, null, "#d62828", 2);
  const p = c.beginPath(); p.moveTo(-42, 52);
  p.curveTo(-42, 112, 42, 112, 42, 52); p.close();
  _paint(c, p, "#bfe6f5", "#3a8fb7", 2.5);
  _ell(c, 0, 52, 44, 7, "#9ed5ea", "#3a8fb7", 2.5);
  for (const x of [-24, 0, 24]) _line(c, x, 70, x, 94, "#ffffff", 2.5);
  _line(c, 0, 52, 0, 34, "#555555", 1.6);
  _circ(c, 0, 34, 3.5, "#555555");
  c.setFillColor("#f7c6d0"); c.setStrokeColor("#d6708a"); c.setLineWidth(1.5);
  c.rect(-12, -2, 24, 34, 1, 1);
  _line(c, -6, 20, 6, 20, "#d6708a", 1.5); _line(c, -6, 10, 6, 10, "#d6708a", 1.5);
  _dots(c, [[-74, 80], [76, 96], [-66, 30], [70, 40]], "#bfe6f5", 4);
}

function himawari(c) {
  _line(c, 0, 0, 0, 74, "#2e8b3d", 6);
  _poly(c, [[0, 24], [-46, 44], [-20, 20]], "#3a9d4a");
  _poly(c, [[0, 34], [46, 56], [20, 30]], "#2e8b3d");
  const cx = 0, cy = 92;
  for (let k = 0; k < 16; k++) {
    c.saveState(); c.translate(cx, cy); c.rotate(k * 360 / 16);
    _ell(c, 38, 0, 15, 7, "#f6c21c"); c.restoreState();
  }
  for (let k = 0; k < 16; k++) {
    c.saveState(); c.translate(cx, cy); c.rotate(k * 360 / 16 + 11);
    _ell(c, 33, 0, 13, 6, "#f2a900"); c.restoreState();
  }
  _circ(c, cx, cy, 21, "#7a4a20");
  _circ(c, cx, cy, 13, "#5a3416");
}

function suika(c) {
  const cx = 0, cy = 64;
  c.setFillColor("#2e8b3d"); c.wedge(cx - 74, cy - 74, cx + 74, cy + 74, 180, 180, 0, 1);
  c.setFillColor("#f4f1d0"); c.wedge(cx - 66, cy - 66, cx + 66, cy + 66, 180, 180, 0, 1);
  c.setFillColor("#e8333f"); c.wedge(cx - 60, cy - 60, cx + 60, cy + 60, 180, 180, 0, 1);
  c.setFillColor("#e8333f"); c.rect(-60, cy - 1, 120, 2, 0, 1);
  for (const [x, y] of [[-34, 38], [-12, 22], [14, 30], [36, 40], [-4, 44], [-44, 52], [24, 52]]) {
    c.saveState(); c.translate(x, y); c.rotate(-25);
    _ell(c, 0, 0, 2.6, 4.4, "#2a1a12"); c.restoreState();
  }
  _dots(c, [[-80, 100], [82, 96]], "#f2b705", 4);
}

// ---------------------------------------------------------------- 秋
function tsukimi(c) {
  _circ(c, 44, 96, 30, "#f6d661"); _circ(c, 36, 104, 6, "#efc844"); _circ(c, 54, 88, 4, "#efc844");
  for (const [dx, dy, h, cur] of [[-74, 0, 100, 12], [-58, 0, 84, -10], [-86, 0, 76, -14]]) {
    const p = c.beginPath(); p.moveTo(dx, dy); p.curveTo(dx, h * 0.5, dx + cur, h * 0.8, dx + cur * 2, h);
    c.setStrokeColor("#c9a35a"); c.setLineWidth(3); c.setLineCap(1); c.drawPath(p, 1, 0);
    _ell(c, dx + cur * 2, h + 3, 3.4, 10, "#e7d3a0");
  }
  c.setFillColor("#b5774a"); c.rect(-34, 0, 68, 9, 0, 1);
  [4, 3, 2, 1].forEach((n, row) => {
    const y = 21 + row * 17;
    for (let i = 0; i < n; i++) _circ(c, (i - (n - 1) / 2) * 19, y, 9, "#ffffff", "#c8b49a", 1.2);
  });
}

function momiji(c) {
  function leaf(x, y, R, col, rot) {
    const pts = [];
    for (let k = 0; k < 20; k++) {
      const a = rad(90 + k * 18);
      const lobe = abs(cos(a * 2.5 - rad(90) * 2.5));
      const rr = R * (0.46 + 0.54 * pow(lobe, 0.7)) * (k % 2 === 0 ? 1.0 : 0.84);
      pts.push([rr * cos(a), rr * sin(a)]);
    }
    c.saveState(); c.translate(x, y); c.rotate(rot);
    _poly(c, pts, col);
    _line(c, 0, -R * 0.35, 0, -R * 0.78, "#8a3a12", 3);
    for (const a of [90, 18, 162]) {
      const r = rad(a);
      _line(c, 0, -R * 0.1, R * 0.55 * cos(r), R * 0.55 * sin(r) - R * 0.1, "#a8321a", 1.2);
    }
    c.restoreState();
  }
  leaf(-30, 78, 52, "#d6401e", 8);
  leaf(46, 46, 34, "#f08a1c", -24);
  leaf(60, 108, 22, "#e7b01c", 30);
}

function kabocha(c) {
  _ell(c, -30, 38, 38, 32, "#e07a10", "#b85f08", 1.5);
  _ell(c, 30, 38, 38, 32, "#e07a10", "#b85f08", 1.5);
  _ell(c, 0, 38, 36, 34, "#f08a1c", "#b85f08", 1.5);
  _ell(c, 0, 38, 15, 34, "#f79a2c");
  c.setFillColor("#6b8a2c"); c.rect(-5, 68, 10, 20, 0, 1);
  const p = c.beginPath(); p.moveTo(6, 78); p.curveTo(40, 100, 70, 80, 60, 108);
  c.setStrokeColor("#3a9d4a"); c.setLineWidth(2.5); c.drawPath(p, 1, 0);
  _poly(c, [[40, 92], [62, 100], [50, 80]], "#3a9d4a");
  _dots(c, [[-80, 90], [80, 20]], "#f2b705", 4);
}

function ichou(c) {
  function leaf(x, y, s, rot, col) {
    c.saveState(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.setFillColor(col); c.setStrokeColor("#c99a10"); c.setLineWidth(1.5);
    c.wedge(-80, -76, 80, 84, 45, 90, 1, 1);
    _poly(c, [[0, 50], [-5, 90], [5, 90]], "#ffffff");
    for (const a of [-24, 0, 24]) {
      const r = rad(90 + a);
      _line(c, 0, 8, 62 * cos(r), 4 + 62 * sin(r), "#d9a92a", 1.2);
    }
    _line(c, 0, 6, 0, -14, "#8a6a1c", 3);
    c.restoreState();
  }
  leaf(-24, 30, 1.25, 12, "#f2c230");
  leaf(52, 24, 0.8, -26, "#f6d861");
  _dots(c, [[-80, 100], [80, 108], [74, 70]], "#f2c230", 4);
}

export const MOTIFS = {
  tree: ["クリスマスツリー", tree], snowman: ["雪だるま", snowman], wreath: ["リース", wreath],
  snowflake: ["雪の結晶", snowflake], kagami: ["鏡餅", kagami], ume: ["梅", ume],
  sakura: ["桜", sakura], tulip: ["チューリップ", tulip], koinobori: ["こいのぼり", koinobori],
  umbrella: ["傘", umbrella], furin: ["風鈴", furin], himawari: ["ひまわり", himawari],
  suika: ["すいか", suika], tsukimi: ["お月見", tsukimi], momiji: ["もみじ", momiji],
  kabocha: ["かぼちゃ", kabocha], ichou: ["いちょう", ichou],
};

export const MONTH_MOTIFS = {
  1: ["kagami", "ume", "snowflake"], 2: ["ume", "snowflake"],
  3: ["sakura", "tulip"], 4: ["sakura", "tulip"], 5: ["koinobori", "tulip"],
  6: ["umbrella", "furin"], 7: ["furin", "himawari", "suika"], 8: ["himawari", "suika", "furin"],
  9: ["tsukimi", "momiji"], 10: ["momiji", "kabocha"], 11: ["ichou", "momiji", "kabocha"],
  12: ["tree", "snowman", "wreath", "snowflake"],
};
