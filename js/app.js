// 画面の動き
import { A4, Canvas, Metrics, PdfSink, CanvasSink } from "./draw.js?v=6";
import { render, describe } from "./generator.js?v=6";
import { SHOPS, HOMEPAGE } from "./config.js";
import { token, checkToken, putFiles, listDir, readText } from "./github.js?v=6";
import { FONT_SETS, DEFAULT_FONT_SET, fontUrl } from "./fonts.js?v=3";

const $ = (id) => document.getElementById(id);
const WD = ["日", "月", "火", "水", "木", "金", "土"];
const FONT_PREF = "inagaki-teikyubi-font"; // 店ごとに選んだ文字を覚えておく
const state = { selected: new Set(), variant: 0, noteDirty: false, fontReady: false, timer: null, busy: false };
let fonts = null;      // 今の文字 { set, head: {key,bytes,metrics,family}, body: {…} }
let fontWanted = "";   // 最後に選ばれた組み合わせ（読み込み中に選び直されたとき用）
const fileCache = new Map(); // 文字のファイルごとに1回だけ読み込む
const pad = (n) => String(n).padStart(2, "0");
let loadSeq = 0;      // 作成済みの読み込み（選び直されたら古い読み込みは捨てる）
let existing = false; // 選んでいる年月のPDFがすでにあるか

// ---------------------------------------------------------------- 文字（フォント）の準備
function loadFile(key) {
  if (!fileCache.has(key)) {
    const p = (async () => {
      const r = await fetch(fontUrl(key));
      if (!r.ok) throw new Error("文字（フォント）を読み込めませんでした（" + r.status + "）");
      const bytes = new Uint8Array(await r.arrayBuffer());
      const family = "TK-" + key;
      const face = new FontFace(family, bytes.slice().buffer);
      await face.load();
      document.fonts.add(face);
      return { key, bytes, family, metrics: new Metrics(fontkit.create(bytes)) };
    })();
    p.catch(() => fileCache.delete(key)); // 失敗したら次に選んだときにやり直す
    fileCache.set(key, p);
  }
  return fileCache.get(key);
}

const fontSet = (id) => FONT_SETS.find((f) => f.id === id) || FONT_SETS.find((f) => f.id === DEFAULT_FONT_SET);
function savedFont(shopId) {
  try { return JSON.parse(localStorage.getItem(FONT_PREF) || "{}")[shopId] || DEFAULT_FONT_SET; } catch { return DEFAULT_FONT_SET; }
}
function saveFont(shopId, id) {
  try {
    const all = JSON.parse(localStorage.getItem(FONT_PREF) || "{}");
    all[shopId] = id; localStorage.setItem(FONT_PREF, JSON.stringify(all));
  } catch { /* 保存できなくても使える */ }
}

async function useFont(id) {
  const set = fontSet(id);
  fontWanted = set.id;
  $("font").value = set.id;
  if (fonts && fonts.set.id === set.id) return;
  state.fontReady = false; updateButtons();
  $("msg").hidden = false;
  $("msg").textContent = `「${set.label}」の文字を読み込んでいます…（初めて選んだときだけ、少し時間がかかります）`;
  try {
    const [head, body] = await Promise.all([loadFile(set.head), loadFile(set.body)]);
    if (fontWanted !== set.id) return; // 読み込み中に別の文字が選ばれた
    fonts = { set, head, body };
    state.fontReady = true;
    drawPreview(); updateButtons();
  } catch (e) {
    if (fontWanted !== set.id) return;
    $("msg").hidden = false;
    $("msg").textContent = "文字を読み込めませんでした。通信状態を確かめて、もう一度選んでください。\n" + e.message;
  }
}

// ---------------------------------------------------------------- 入力
function opts() {
  return {
    year: +$("year").value, month: +$("month").value, days: [...state.selected],
    note: $("note").value, name: $("name").value.trim() || SHOPS[$("shop").value].name,
    tel: $("tel").value.trim(), tel_note: $("telnote").value.trim(),
  };
}
const ym = () => ({ y: +$("year").value, m: +$("month").value });
const shop = () => SHOPS[$("shop").value];
const destPath = () => { const { y, m } = ym(); return `${shop().dir}/${y}-${pad(m)}.pdf`; };
const imgPath = () => destPath().replace(/\.pdf$/, ".png"); // ホームページで重ねて表示する画像
const dataPath = () => destPath().replace(/\.pdf$/, ".json"); // 作った内容（次に開いたとき画面に戻すため）

// ---------------------------------------------------------------- 作成済みのお知らせを読み込む
function showExisting(kind, text, link) {
  const e = $("existing");
  e.className = "existing " + kind;
  e.textContent = text;
  if (link) {
    const a = document.createElement("a");
    a.href = link; a.target = "_blank"; a.rel = "noopener"; a.textContent = "公開中のPDFを見る";
    e.append("　", a);
  }
  e.hidden = !text;
}

async function loadExisting() {
  const seq = ++loadSeq;
  const s = shop(), { y, m } = ym(), base = `${y}-${pad(m)}`;
  existing = false;
  showExisting("info", `${y}年${m}月のお知らせが作成済みか確かめています…`);
  try {
    const names = await listDir(s.dir);
    if (seq !== loadSeq) return;
    const pdfUrl = HOMEPAGE.site + `${s.dir}/${base}.pdf`;
    existing = names.has(base + ".pdf");
    if (names.has(base + ".json")) {
      const d = JSON.parse(await readText(`${s.dir}/${base}.json`));
      if (seq !== loadSeq) return;
      applySaved(d);
      showExisting("ok", `作成済みのお知らせ（${y}年${m}月）の内容を表示しています。変えて確定すると上書きされます。`, existing && pdfUrl);
    } else if (existing) {
      showExisting("warn", `${y}年${m}月のPDFは作成済みですが、以前の作り方のため内容を読み込めません。作り直して確定すると上書きされます。`, pdfUrl);
    } else {
      showExisting("info", "");
    }
  } catch (e) {
    if (seq === loadSeq) showExisting("warn", "作成済みかどうかを確かめられませんでした。" + e.message);
  }
  updateButtons();
}

function applySaved(d) {
  state.selected = new Set((d.days || []).map(Number));
  state.variant = Number(d.variant) || 0;
  $("note").value = d.note || ""; state.noteDirty = true;
  if (d.name) $("name").value = d.name;
  $("tel").value = d.tel || ""; $("telnote").value = d.tel_note || "";
  renderCal();
  if (d.font) useFont(d.font);
  schedule();
}

function applyShop() {
  const s = shop();
  $("name").value = s.name; $("tel").value = s.tel; $("telnote").value = s.tel_note || "";
}
function defaultNote() {
  if (state.noteDirty) return;
  $("note").value = +$("month").value === 12 ? "年末は、12/30まで営業" : "";
}

// ---------------------------------------------------------------- カレンダー
function renderCal() {
  const { y, m } = ym();
  const first = new Date(y, m - 1, 1).getDay();
  const lastDay = new Date(y, m, 0).getDate();
  const t = $("cal");
  t.innerHTML = "";
  const head = t.insertRow();
  WD.forEach((w) => { const th = document.createElement("th"); th.textContent = w; head.appendChild(th); });
  let row = t.insertRow();
  for (let i = 0; i < first; i++) row.insertCell();
  for (let d = 1; d <= lastDay; d++) {
    if (row.cells.length === 7) row = t.insertRow();
    const dow = new Date(y, m - 1, d).getDay();
    const td = row.insertCell();
    td.className = dow === 0 ? "sun" : dow === 6 ? "sat" : "";
    const b = document.createElement("div");
    b.className = "cell" + (state.selected.has(d) ? " on" : "");
    b.setAttribute("role", "button");
    b.setAttribute("aria-label", `${m}月${d}日`);
    b.dataset.d = d;
    b.innerHTML = '<span class="n"></span><span class="tag">休</span>';
    b.firstChild.textContent = d;
    b.addEventListener("click", () => tap(d));
    td.appendChild(b);
  }
  renderChips();
}

function tap(d) {
  // タップするたびに「定休日にする／取り消す」を切り替える
  if (state.selected.has(d)) state.selected.delete(d);
  else state.selected.add(d);
  document.querySelector(`.cell[data-d="${d}"]`).classList.toggle("on", state.selected.has(d));
  renderChips();
  schedule();
}

function renderChips() {
  const { y, m } = ym();
  const c = $("chips"); c.innerHTML = "";
  [...state.selected].sort((a, b) => a - b).forEach((d) => {
    const s = document.createElement("span"); s.className = "chip";
    s.textContent = `${d}日（${WD[new Date(y, m - 1, d).getDay()]}）`; c.appendChild(s);
  });
  if (!state.selected.size) { c.textContent = "まだ選ばれていません"; c.style.color = "var(--sub)"; c.style.fontSize = "13px"; }
  else { c.style.color = ""; c.style.fontSize = ""; }
}

// ---------------------------------------------------------------- プレビュー（画面に直接描く）
function schedule() {
  clearTimeout(state.timer);
  state.timer = setTimeout(drawPreview, 120);
  updateButtons();
}

function drawPreview() {
  if (!state.fontReady) return;
  const cv = $("sheet");
  const px = Math.min(1600, Math.round(cv.clientWidth * (window.devicePixelRatio || 1))) || 800;
  cv.width = px; cv.height = Math.round(px * A4[1] / A4[0]);
  const ctx = cv.getContext("2d");
  const sink = new CanvasSink(ctx, px / A4[0], { head: fonts.head.family, body: fonts.body.family });
  render(textCanvas(sink), opts(), state.variant);
  const info = describe(ym().m, state.variant);
  $("design").textContent = `デザイン案 ${state.variant + 1}　${info.motif}／${info.layout}`;
  $("back").disabled = state.variant === 0;
  if (state.selected.size) $("msg").hidden = true;
  else { $("msg").hidden = false; $("msg").textContent = "カレンダーで定休日を選んでください。"; }
}

// 選んだ文字で描くための Canvas（太字の文字を使うので、輪郭で太らせない）
function textCanvas(sink) {
  const c = new Canvas(sink, { head: fonts.head.metrics, body: fonts.body.metrics });
  c.fauxBold = false;
  return c;
}

// ---------------------------------------------------------------- PDFを作る
async function buildPdf() {
  const { PDFDocument } = PDFLib;
  const o = opts();
  const doc = await PDFDocument.create();
  const page = doc.addPage(A4);
  const sink = new PdfSink(PDFLib, page); // 文字は輪郭の図形として描く（フォントは埋め込まない）
  render(textCanvas(sink), o, state.variant);
  sink.flush();
  doc.setTitle(`${o.name} ${o.month}月定休日のお知らせ`);
  doc.setAuthor(o.name);
  doc.setCreator("定休日のお知らせ作成");
  doc.setProducer("定休日のお知らせ作成");
  const when = new Date(o.year, o.month - 1, 1);
  doc.setCreationDate(when); doc.setModificationDate(when);
  return doc.save();
}

// ホームページで重ねて表示するための画像（PDFと同じ内容。A4を幅1240pxで）
async function buildPng() {
  const cv = document.createElement("canvas");
  const px = 1240;
  cv.width = px; cv.height = Math.round(px * A4[1] / A4[0]);
  const sink = new CanvasSink(cv.getContext("2d"), px / A4[0], { head: fonts.head.family, body: fonts.body.family });
  render(textCanvas(sink), opts(), state.variant);
  const blob = await new Promise((ok, ng) => cv.toBlob((b) => (b ? ok(b) : ng(new Error("画像を作れませんでした"))), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

async function openPdf() {
  const w = window.open("", "_blank"); // 押した直後に開く（スマホでブロックされないように）
  try {
    const bytes = await buildPdf();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    if (w) w.location.href = url; else location.href = url;
  } catch (e) {
    if (w) w.close();
    showResult("ng", "PDFを作れませんでした。\n" + e.message);
  }
}

// ---------------------------------------------------------------- 確定（ホームページに置く）
function showResult(kind, text, html) {
  const r = $("result");
  r.className = "result " + kind;
  r.textContent = text;
  if (html) r.insertAdjacentHTML("beforeend", html);
}

async function publish() {
  const s = shop(), { y, m } = ym();
  const days = [...state.selected].sort((a, b) => a - b).join("、");
  if (!confirm(`${s.label} ${y}年${m}月の定休日のお知らせを${existing ? "上書きして" : ""}確定します。\n\n定休日: ${days}日\n置き場所: ${HOMEPAGE.repo}/${destPath()}\n\nホームページに公開されます。よろしいですか？`)) return;
  state.busy = true; updateButtons();
  $("publish").textContent = "配置しています…";
  $("result").className = "result";
  try {
    const [pdf, png] = await Promise.all([buildPdf(), buildPng()]);
    const o = opts();
    const data = { version: 1, shop: $("shop").value, year: y, month: m, days: [...state.selected].sort((a, b) => a - b),
      note: o.note, name: o.name, tel: o.tel, tel_note: o.tel_note, font: fonts.set.id, variant: state.variant,
      saved_at: new Date().toISOString() };
    const json = new TextEncoder().encode(JSON.stringify(data, null, 2) + "\n");
    const replaced = existing;
    // PDF・表示用の画像・作った内容を、1回の記録でまとめて置く
    const res = await putFiles([{ path: destPath(), bytes: pdf }, { path: imgPath(), bytes: png }, { path: dataPath(), bytes: json }],
      `${s.label} ${y}年${m}月 定休日のお知らせを${replaced ? "更新" : "追加"}`);
    existing = true;
    showExisting("ok", `作成済みのお知らせ（${y}年${m}月）の内容を表示しています。変えて確定すると上書きされます。`, HOMEPAGE.site + destPath());
    showResult("ok",
      `${replaced ? "上書きして" : ""}配置しました: ${destPath()}（表示用の画像・内容のファイルも）\nホームページには1〜2分ほどで反映されます。\n`,
      `<a href="${HOMEPAGE.site + destPath()}" target="_blank" rel="noopener">公開されるPDF</a>` +
      (res.commitUrl ? `　／　<a href="${res.commitUrl}" target="_blank" rel="noopener">GitHubの記録</a>` : ""));
  } catch (e) {
    showResult("ng", "うまくいきませんでした。\n" + e.message);
  } finally {
    state.busy = false;
    $("publish").textContent = "この内容で確定して配置";
    updateButtons();
  }
}

function updateButtons() {
  const has = token.get() !== "";
  const ready = state.fontReady && state.selected.size > 0 && !state.busy;
  $("publish").disabled = !(ready && has);
  $("openPdf").disabled = !ready;
  $("dest").textContent = `置き場所: ${HOMEPAGE.repo}/${destPath()}` + (has ? "" : "　（確定するには、⑤でこの端末に鍵を登録してください）");
}

// ---------------------------------------------------------------- 鍵（この端末だけに保存）
function renderKey() {
  const has = token.get() !== "";
  const k = $("keystate");
  k.className = "keystate " + (has ? "ok" : "ng");
  k.textContent = has ? "✔ この端末は確定できます（鍵が登録されています）" : "この端末には鍵が登録されていないため、確定はできません（作成と確認はできます）";
  $("tokClear").disabled = !has;
  $("keydetails").open = !has && $("keydetails").open;
  updateButtons();
}

async function saveKey() {
  const v = $("tok").value.trim();
  const msg = $("tokMsg");
  if (!v) { msg.textContent = "鍵を貼り付けてください。"; return; }
  msg.textContent = "確かめています…";
  try {
    await checkToken(v);
    token.set(v);
    $("tok").value = "";
    msg.textContent = "登録しました。この端末から確定できます。";
    renderKey();
  } catch (e) {
    msg.textContent = e.message;
  }
}

function clearKey() {
  if (!confirm("この端末から鍵を消します。消すと、この端末では確定できなくなります。よろしいですか？")) return;
  token.clear();
  $("tokMsg").textContent = "この端末から鍵を消しました。";
  renderKey();
}

// ---------------------------------------------------------------- はじめに
function resetForNewMonth() {
  state.selected.clear(); state.variant = 0;
  $("result").className = "result";
  defaultNote(); renderCal(); schedule();
  loadExisting();
}

function init() {
  for (const [id, s] of Object.entries(SHOPS)) {
    const o = document.createElement("option"); o.value = id; o.textContent = s.label; $("shop").appendChild(o);
  }
  const now = new Date();
  let y = now.getFullYear(), m = now.getMonth() + 2; // 最初は「来月」
  if (m > 12) { m -= 12; y += 1; }
  for (let yy = now.getFullYear() - 1; yy <= now.getFullYear() + 2; yy++) {
    const o = document.createElement("option"); o.value = yy; o.textContent = yy + "年"; $("year").appendChild(o);
  }
  for (let mm = 1; mm <= 12; mm++) {
    const o = document.createElement("option"); o.value = mm; o.textContent = mm + "月"; $("month").appendChild(o);
  }
  $("year").value = y; $("month").value = m;
  $("meta").textContent = `配置先: ${HOMEPAGE.owner}/${HOMEPAGE.repo}（${HOMEPAGE.branch}）`;
  for (const f of FONT_SETS) {
    const o = document.createElement("option"); o.value = f.id; o.textContent = f.label; $("font").appendChild(o);
  }
  applyShop(); defaultNote(); renderCal(); renderKey();

  $("year").addEventListener("change", resetForNewMonth);
  $("month").addEventListener("change", resetForNewMonth);
  $("shop").addEventListener("change", () => { applyShop(); useFont(savedFont($("shop").value)); schedule(); loadExisting(); });
  $("font").addEventListener("change", () => { saveFont($("shop").value, $("font").value); useFont($("font").value); });
  $("note").addEventListener("input", () => { state.noteDirty = true; schedule(); });
  ["name", "tel", "telnote"].forEach((id) => $(id).addEventListener("input", schedule));
  $("think").addEventListener("click", () => { state.variant += 1; schedule(); });
  $("back").addEventListener("click", () => { if (state.variant > 0) { state.variant -= 1; schedule(); } });
  $("publish").addEventListener("click", publish);
  $("openPdf").addEventListener("click", openPdf);
  $("tokSave").addEventListener("click", saveKey);
  $("tokClear").addEventListener("click", clearKey);
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawPreview, 200); });

  useFont(savedFont($("shop").value));
  loadExisting();
}

init();
